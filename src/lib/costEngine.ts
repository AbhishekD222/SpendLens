import {
  DEFAULT_USD_INR_RATE,
  PRICING_LAST_CHECKED,
  getEligibleTargetModels,
  getModelById,
} from './pricingCatalog';
import type {
  CacheBreakeven,
  DisplayCurrencyConfig,
  EffortLevel,
  LeverContribution,
  LineAnalysis,
  ModelOption,
  ModelPricing,
  OptimizationLeverId,
  PortfolioAnalysis,
  QualityTier,
  TaskType,
  WarningFlag,
  WorkloadLine,
} from './types';

/**
 * Steady-state cache hit ratio applied to `repeatedPrefixShare`.
 * The remaining `(1 - CACHE_HIT_RATE)` (10%) pays the cache write fee when applicable,
 * or the model's base input rate when there is no separate write fee.
 */
export const CACHE_HIT_RATE = 0.9;

/**
 * Flat 20% Meterline committed capacity discount applied last (Step 5)
 * and reported separately from self-serve savings (Steps 1-4).
 */
export const METERLINE_COMMITTED_DISCOUNT = 0.2;

/**
 * Share of requests eligible to route from the target model to a cheaper small model
 * for routine/boilerplate turns when `qualityRequirement !== 'must_stay_frontier'`.
 */
export const ROUTING_EASY_SHARE_BY_TASK: Record<TaskType, number> = {
  // High volume of simple deterministic labels, regex-like extraction, and straightforward JSON parsing.
  'classification/extraction': 0.4,
  // Greetings, FAQ turns, and short acknowledgements can be handled by compact models.
  chat: 0.3,
  // Short or single-document summaries often require minimal reasoning depth.
  summarisation: 0.3,
  // Factoid lookups over clean retrieved chunks need less reasoning than synthesis turns.
  'RAG/Q&A': 0.3,
  // Boilerplate tests, types, and simple edits are fewer than complex multi-file logic.
  'code generation': 0.2,
  // Most agentic steps carry tool-use state; only simple routing/formatting steps offload safely.
  'agentic/multi-step': 0.2,
};

export const LEVER_ORDER_EXPLANATION: string[] = [
  '1. Model Downgrade runs first on full token volume so subsequent savings are never inflated against an overpriced frontier model.',
  '2. Smart Routing runs second (only for Good Enough and Cheapest That Works) to shift easy/boilerplate turns to the cheapest active small model before caching and batching.',
  '3. Prompt Caching runs third on the post-downgrade + post-routing traffic mix using each model’s actual cache read/write rates at a 90% steady-state hit ratio.',
  '4. Batch / Off-Peak Pricing runs fourth on the deferrable share of post-caching spend, enforcing non-stacking caps for Groq and Mistral and time-shift discounts for DeepSeek.',
  '5. Committed Capacity runs fifth as a flat 20% discount on remaining self-serve spend and is reported separately from self-serve optimizations.',
];

interface EffectiveRates {
  inputPer1M: number;
  outputPer1M: number;
  cacheReadPer1M: number | null;
  cacheWritePer1M: number | null;
  haikuLongTierApplied: boolean;
}

const TIER_RANK: Record<QualityTier, number> = {
  frontier: 3,
  good_enough: 2,
  cheapest_that_works: 1,
};

function getEffectiveRates(
  model: ModelPricing,
  avgInputTokens: number,
): EffectiveRates {
  if (
    model.haikuLongContextTier &&
    avgInputTokens > model.haikuLongContextTier.thresholdTokens
  ) {
    return {
      inputPer1M: model.haikuLongContextTier.inputPer1M,
      outputPer1M: model.haikuLongContextTier.outputPer1M,
      cacheReadPer1M: model.haikuLongContextTier.cacheReadPer1M,
      cacheWritePer1M: model.haikuLongContextTier.cacheWritePer1M,
      haikuLongTierApplied: true,
    };
  }
  return {
    inputPer1M: model.inputPer1M,
    outputPer1M: model.outputPer1M,
    cacheReadPer1M: model.cacheReadPer1M,
    cacheWritePer1M: model.cacheWritePer1M,
    haikuLongTierApplied: false,
  };
}

function getMonthlyTokenMillions(line: WorkloadLine): {
  inputM: number;
  outputM: number;
} {
  return {
    inputM: (line.requestsPerMonth * line.avgInputTokens) / 1_000_000,
    outputM: (line.requestsPerMonth * line.avgOutputTokens) / 1_000_000,
  };
}

function computeBaseCostBreakdown(
  model: ModelPricing,
  line: WorkloadLine,
): { inputCost: number; outputCost: number; totalCost: number } {
  const rates = getEffectiveRates(model, line.avgInputTokens);
  const { inputM, outputM } = getMonthlyTokenMillions(line);
  const inputCost = inputM * rates.inputPer1M;
  const outputCost = outputM * rates.outputPer1M;
  return {
    inputCost,
    outputCost,
    totalCost: inputCost + outputCost,
  };
}

function computeModelCachingSavings(
  model: ModelPricing,
  line: WorkloadLine,
): number {
  if (line.repeatedPrefixShare <= 0) {
    return 0;
  }
  const rates = getEffectiveRates(model, line.avgInputTokens);
  if (rates.cacheReadPer1M === null) {
    return 0;
  }
  const { inputM } = getMonthlyTokenMillions(line);
  const rawInputCost = inputM * rates.inputPer1M;
  const nonRepeatedShare = 1 - line.repeatedPrefixShare;
  const hitShare = line.repeatedPrefixShare * CACHE_HIT_RATE;
  const missShare = line.repeatedPrefixShare * (1 - CACHE_HIT_RATE);
  const missRate = rates.cacheWritePer1M ?? rates.inputPer1M;

  const cachedInputCost =
    inputM *
    (nonRepeatedShare * rates.inputPer1M +
      hitShare * rates.cacheReadPer1M +
      missShare * missRate);

  return Math.max(0, rawInputCost - cachedInputCost);
}

function computeModelBatchSavings(
  model: ModelPricing,
  line: WorkloadLine,
  baseCost: number,
  postCacheCost: number,
): number {
  if (!model.batchSupported || line.deferrableShare <= 0) {
    return 0;
  }
  const postCacheSlice = line.deferrableShare * postCacheCost;
  if (model.batchStacksWithCache) {
    return postCacheSlice * 0.5;
  }
  // Non-stacking providers (Groq, Mistral): compare post-caching slice against flat 50% batch slice.
  const rawBatchSlice = line.deferrableShare * baseCost * 0.5;
  return Math.max(0, postCacheSlice - rawBatchSlice);
}

function sortModelsCheapestFirst(
  models: ModelPricing[],
  line: WorkloadLine,
  costFn: (model: ModelPricing) => number,
): ModelPricing[] {
  return [...models].sort((a, b) => {
    const costDiff = costFn(a) - costFn(b);
    if (Math.abs(costDiff) > 1e-9) {
      return costDiff;
    }
    // Prefer active production models over preview when costs tie.
    if (a.status !== b.status) {
      if (a.status === 'active') return -1;
      if (b.status === 'active') return 1;
    }
    // Prefer higher quality tier on cost ties.
    const tierA = a.tiersByTask[line.taskType];
    const tierB = b.tiersByTask[line.taskType];
    const rankA = tierA ? TIER_RANK[tierA] : 0;
    const rankB = tierB ? TIER_RANK[tierB] : 0;
    if (rankA !== rankB) {
      return rankB - rankA;
    }
    return a.id.localeCompare(b.id);
  });
}

function buildOptionTradeOff(
  model: ModelPricing,
  line: WorkloadLine,
  rates: EffectiveRates,
): string {
  const notes: string[] = [];
  if (model.status === 'preview') {
    notes.push('Preview — no production SLA');
  }
  if (
    model.id === 'ministral-3-3b' &&
    (line.taskType === 'code generation' ||
      line.taskType === 'agentic/multi-step')
  ) {
    notes.push(
      'Ultra-compact 3B model — verify output quality on complex code or multi-step agentic tasks',
    );
  }
  if (rates.haikuLongTierApplied) {
    notes.push('5x long-context tier active (>100K input tokens)');
  }
  if (model.isTimeShiftBatch) {
    notes.push('Off-peak scheduling saves 50% (no separate Batch API)');
  }
  if (model.id === 'gemini-3.8-flash') {
    notes.push('Promo rate ends Dec 31, 2026 (doubles Jan 1, 2027)');
  }
  if (!model.batchSupported && line.deferrableShare > 0) {
    notes.push('Batch API not supported for this preview model');
  } else if (
    model.batchSupported &&
    !model.batchStacksWithCache &&
    line.deferrableShare > 0 &&
    line.repeatedPrefixShare > 0 &&
    rates.cacheReadPer1M !== null
  ) {
    notes.push('Batch discount does not stack with prompt caching');
  }
  if (notes.length === 0) {
    const tier = model.tiersByTask[line.taskType];
    if (tier === 'frontier') {
      notes.push('Frontier quality tier for this task');
    } else if (tier === 'good_enough') {
      notes.push('Balanced mid-tier quality and cost');
    } else {
      notes.push('Lowest-cost tier suitable for routine workloads');
    }
  }
  return notes.join('; ');
}

function collectLineWarnings(
  line: WorkloadLine,
  currentModel: ModelPricing,
  targetModel: ModelPricing,
  routerModel: ModelPricing | null,
  topThreeOptions: ModelOption[],
): WarningFlag[] {
  const warnings: WarningFlag[] = [];
  const seen = new Set<string>();

  const involvedIds = new Set<string>([
    currentModel.id,
    targetModel.id,
    ...(routerModel ? [routerModel.id] : []),
    ...topThreeOptions.map((opt) => opt.modelId),
  ]);

  const addWarning = (flag: WarningFlag) => {
    const key = `${flag.code}:${flag.modelId}`;
    if (!seen.has(key)) {
      seen.add(key);
      warnings.push(flag);
    }
  };

  if (currentModel.status === 'retired') {
    const replacementHint =
      currentModel.id === 'magistral-small'
        ? 'Mistral Small 4'
        : 'Mistral Large 4';
    addWarning({
      code: 'retired_model',
      severity: 'warning',
      modelId: currentModel.id,
      message: `${currentModel.displayName} is deprecated/retired and excluded from recommendations; audit recommends migrating to ${replacementHint} or a qualified active alternative.`,
    });
  }

  if (line.avgInputTokens > 100_000 && involvedIds.has('claude-haiku-5-5')) {
    addWarning({
      code: 'haiku_long_context_5x',
      severity: 'warning',
      modelId: 'claude-haiku-5-5',
      message:
        'Claude Haiku 5.5 prompts exceed 100,000 input tokens: 5x pricing tier ($0.50/$2.50 per 1M, 5x cache rates) is applied automatically.',
    });
  }

  if (line.avgInputTokens > 272_000) {
    const openAiInvolved = [
      currentModel,
      targetModel,
      ...(routerModel ? [routerModel] : []),
    ].find((m) => m.provider === 'openai');
    const openAiTopOption = topThreeOptions.find(
      (opt) => opt.provider === 'openai',
    );
    const flaggedModelId = openAiInvolved?.id ?? openAiTopOption?.modelId;
    if (flaggedModelId) {
      addWarning({
        code: 'openai_long_context_272k',
        severity: 'warning',
        modelId: flaggedModelId,
        message:
          'Prompt exceeds 272,000 input tokens: OpenAI Long context rates apply to the entire request; Short-context rates used here are a conservative underestimate.',
      });
    }
  }

  if (involvedIds.has('gemini-3.8-flash')) {
    addWarning({
      code: 'gemini_promo_expiry',
      severity: 'info',
      modelId: 'gemini-3.8-flash',
      message:
        'Gemini 3.8 Flash promotional pricing ($0.75/$3.75 per 1M) expires Dec 31, 2026 and doubles to $1.50/$7.50 starting Jan 1, 2027.',
    });
  }

  return warnings;
}

/**
 * Computes minimum steady-state cache hit ratio required for prompt caching
 * to break even against base input pricing.
 */
export function computeCacheBreakevenHitRate(
  baseInputPer1M: number,
  cacheWritePer1M: number | null,
  cacheReadPer1M: number | null,
): number | null {
  if (cacheReadPer1M === null) {
    return null;
  }
  const effectiveWrite = cacheWritePer1M ?? baseInputPer1M;
  if (effectiveWrite <= cacheReadPer1M) {
    return null;
  }
  if (cacheWritePer1M === null || cacheWritePer1M <= baseInputPer1M) {
    return 0;
  }
  const raw =
    (cacheWritePer1M - baseInputPer1M) / (cacheWritePer1M - cacheReadPer1M);
  return Math.min(1, Math.max(0, raw));
}

/**
 * Converts a USD amount into USD or INR using the configurable rate, forex markup, and GST on markup.
 */
export function convertUsdAmount(
  usd: number,
  config: DisplayCurrencyConfig,
): number {
  if (config.currency === 'USD') {
    return usd;
  }
  const rate = config.usdInrRate ?? DEFAULT_USD_INR_RATE;
  const forexMarkupPct = config.forexMarkupPct ?? 3.5;
  const gstOnMarkupPct = config.gstOnMarkupPct ?? 18;
  const multiplier =
    1 + (forexMarkupPct / 100) * (1 + gstOnMarkupPct / 100);
  return usd * rate * multiplier;
}

function makeLever(
  lever: OptimizationLeverId,
  label: string,
  effort: EffortLevel,
  monthlySavingsUsd: number,
  currentMonthlyCost: number,
  detail: string,
): LeverContribution {
  return {
    lever,
    label,
    effort,
    monthlySavingsUsd,
    percentOfCurrent:
      currentMonthlyCost > 0
        ? (monthlySavingsUsd / currentMonthlyCost) * 100
        : 0,
    applied: monthlySavingsUsd > 1e-9,
    detail,
  };
}

/**
 * Computes a single model's monthly self-serve cost (base + caching + batch, before committed capacity).
 */
export function computeSelfServeModelCost(
  model: ModelPricing,
  line: WorkloadLine,
): {
  baseCost: number;
  cacheSavings: number;
  batchSavings: number;
  selfServeCost: number;
} {
  const baseCost = computeBaseCostBreakdown(model, line).totalCost;
  const cacheSavings = computeModelCachingSavings(model, line);
  const postCache = baseCost - cacheSavings;
  const batchSavings = computeModelBatchSavings(
    model,
    line,
    baseCost,
    postCache,
  );
  return {
    baseCost,
    cacheSavings,
    batchSavings,
    selfServeCost: postCache - batchSavings,
  };
}

export function analyzeWorkloadLine(line: WorkloadLine): LineAnalysis {
  const currentModel = getModelById(line.modelId);
  if (!currentModel) {
    throw new Error(`Unknown model "${line.modelId}" in pricing catalog.`);
  }

  const currentBreakdown = computeBaseCostBreakdown(currentModel, line);
  const currentMonthlyCost = currentBreakdown.totalCost;

  // Step 1: Model Downgrade
  const eligibleModels = getEligibleTargetModels(
    line.taskType,
    line.qualityRequirement,
  );
  if (eligibleModels.length === 0) {
    throw new Error(
      `No eligible models found for task "${line.taskType}" and requirement "${line.qualityRequirement}".`,
    );
  }

  const sortedByBase = sortModelsCheapestFirst(
    eligibleModels,
    line,
    (model) => computeBaseCostBreakdown(model, line).totalCost,
  );
  const cheapestEligible = sortedByBase[0];
  const cheapestEligibleCost = computeBaseCostBreakdown(
    cheapestEligible,
    line,
  ).totalCost;

  let targetModel: ModelPricing;
  let downgradeSavings: number;

  if (currentModel.status === 'retired') {
    targetModel = cheapestEligible;
    downgradeSavings = currentMonthlyCost - cheapestEligibleCost;
  } else if (currentMonthlyCost <= cheapestEligibleCost + 1e-12) {
    targetModel = currentModel;
    downgradeSavings = 0;
  } else {
    targetModel = cheapestEligible;
    downgradeSavings = currentMonthlyCost - cheapestEligibleCost;
  }

  const targetBaseCost = computeBaseCostBreakdown(targetModel, line).totalCost;
  const postDowngradeCost = currentMonthlyCost - downgradeSavings;

  // Step 2: Smart Routing (disabled for must_stay_frontier)
  let routedShare = 0;
  let routerModel: ModelPricing | null = null;
  let routingSavings = 0;

  if (line.qualityRequirement !== 'must_stay_frontier') {
    const easyShare = ROUTING_EASY_SHARE_BY_TASK[line.taskType];
    const smallCandidates = getEligibleTargetModels(
      line.taskType,
      'cheapest_that_works',
    );
    const cheapestSmall = sortModelsCheapestFirst(
      smallCandidates,
      line,
      (model) => computeBaseCostBreakdown(model, line).totalCost,
    )[0];
    const cheapestSmallCost = computeBaseCostBreakdown(
      cheapestSmall,
      line,
    ).totalCost;

    if (
      cheapestSmall.id !== targetModel.id &&
      cheapestSmallCost < targetBaseCost - 1e-12
    ) {
      routedShare = easyShare;
      routerModel = cheapestSmall;
      routingSavings = routedShare * (targetBaseCost - cheapestSmallCost);
    }
  }

  const primaryShare = 1 - routedShare;
  const postRoutingCost = postDowngradeCost - routingSavings;

  // Step 3: Prompt Caching on post-downgrade + post-routing traffic mix
  const primaryCacheSavings = computeModelCachingSavings(targetModel, line);
  const routerCacheSavings = routerModel
    ? computeModelCachingSavings(routerModel, line)
    : 0;
  const cachingSavings =
    primaryShare * primaryCacheSavings + routedShare * routerCacheSavings;

  const targetPostCacheCost = targetBaseCost - primaryCacheSavings;
  const routerBaseCost = routerModel
    ? computeBaseCostBreakdown(routerModel, line).totalCost
    : 0;
  const routerPostCacheCost = routerModel
    ? routerBaseCost - routerCacheSavings
    : 0;
  const postCachingCost = postRoutingCost - cachingSavings;

  const targetRates = getEffectiveRates(targetModel, line.avgInputTokens);
  const breakevenRate = computeCacheBreakevenHitRate(
    targetRates.inputPer1M,
    targetRates.cacheWritePer1M,
    targetRates.cacheReadPer1M,
  );
  const cacheBreakeven: CacheBreakeven = {
    modelId: targetModel.id,
    minHitRate: breakevenRate,
    supported: breakevenRate !== null,
    note:
      breakevenRate === null
        ? `${targetModel.displayName} does not publish cached-input pricing.`
        : breakevenRate === 0
          ? `${targetModel.displayName} has no separate cache write surcharge (any cache hit saves immediately).`
          : `${targetModel.displayName} breaks even above ${(breakevenRate * 100).toFixed(1)}% steady-state cache hit rate.`,
  };

  // Step 4: Batch / Off-Peak Pricing on deferrableShare of post-caching traffic mix
  const primaryBatchSavings = computeModelBatchSavings(
    targetModel,
    line,
    targetBaseCost,
    targetPostCacheCost,
  );
  const routerBatchSavings = routerModel
    ? computeModelBatchSavings(
        routerModel,
        line,
        routerBaseCost,
        routerPostCacheCost,
      )
    : 0;
  const batchSavings =
    primaryShare * primaryBatchSavings + routedShare * routerBatchSavings;

  const selfServeOptimizedMonthlyCost = postCachingCost - batchSavings;

  const batchLegsTimeShift =
    (primaryBatchSavings > 0 ? targetModel.isTimeShiftBatch : true) &&
    (routerBatchSavings > 0 && routerModel
      ? routerModel.isTimeShiftBatch
      : true) &&
    (primaryBatchSavings > 0 || routerBatchSavings > 0);
  const batchEffort: EffortLevel = batchLegsTimeShift ? 'medium' : 'high';

  // Step 5: Committed Capacity (flat 20% off remaining self-serve cost)
  const committedSavings =
    selfServeOptimizedMonthlyCost * METERLINE_COMMITTED_DISCOUNT;
  const optimizedMonthlyCost =
    selfServeOptimizedMonthlyCost - committedSavings;

  const monthlySavings = currentMonthlyCost - optimizedMonthlyCost;
  const annualSavings = monthlySavings * 12;

  // Top 3 distinct active/preview eligible models ranked by self-serve cost (caching + batch)
  const scoredOptions = eligibleModels.map((candidate) => {
    const rates = getEffectiveRates(candidate, line.avgInputTokens);
    const { selfServeCost } = computeSelfServeModelCost(candidate, line);
    const tier = candidate.tiersByTask[line.taskType] ?? 'cheapest_that_works';

    return {
      candidate,
      rates,
      selfServeCost,
      tier,
    };
  });

  scoredOptions.sort((a, b) => {
    const diff = a.selfServeCost - b.selfServeCost;
    if (Math.abs(diff) > 1e-9) {
      return diff;
    }
    if (a.candidate.status !== b.candidate.status) {
      if (a.candidate.status === 'active') return -1;
      if (b.candidate.status === 'active') return 1;
    }
    const rankDiff = TIER_RANK[b.tier] - TIER_RANK[a.tier];
    if (rankDiff !== 0) {
      return rankDiff;
    }
    return a.candidate.id.localeCompare(b.candidate.id);
  });

  const topThreeOptions: ModelOption[] = scoredOptions
    .slice(0, 3)
    .map(({ candidate, rates, selfServeCost, tier }) => ({
      modelId: candidate.id,
      displayName: candidate.displayName,
      provider: candidate.provider,
      status: candidate.status,
      qualityTier: tier,
      selfServeMonthlyCostUsd: selfServeCost,
      inputPer1M: rates.inputPer1M,
      outputPer1M: rates.outputPer1M,
      priceSummary: `$${rates.inputPer1M.toFixed(2)} in / $${rates.outputPer1M.toFixed(2)} out per 1M`,
      tradeOff: buildOptionTradeOff(candidate, line, rates),
      benchmarkNote: candidate.benchmarkNote,
    }));

  const warnings = collectLineWarnings(
    line,
    currentModel,
    targetModel,
    routerModel,
    topThreeOptions,
  );

  const levers: Record<OptimizationLeverId, LeverContribution> = {
    downgrade: makeLever(
      'downgrade',
      'Model Downgrade',
      'low',
      downgradeSavings,
      currentMonthlyCost,
      targetModel.id === currentModel.id
        ? `Kept ${currentModel.displayName} (already lowest-cost eligible model).`
        : `Switch from ${currentModel.displayName} to ${targetModel.displayName}.`,
    ),
    routing: makeLever(
      'routing',
      'Smart Routing',
      'medium',
      routingSavings,
      currentMonthlyCost,
      line.qualityRequirement === 'must_stay_frontier'
        ? 'Skipped to preserve frontier-only quality requirement.'
        : routerModel
          ? `Route ${Math.round(routedShare * 100)}% easy turns to ${routerModel.displayName}.`
          : `No cheaper active small model than ${targetModel.displayName}.`,
    ),
    caching: makeLever(
      'caching',
      'Prompt Caching',
      'low',
      cachingSavings,
      currentMonthlyCost,
      cachingSavings > 0
        ? `90% steady-state hit rate on ${Math.round(line.repeatedPrefixShare * 100)}% repeated prefix.`
        : 'No caching savings applicable (zero repeated prefix or unsupported).',
    ),
    batch: makeLever(
      'batch',
      batchEffort === 'medium' ? 'Off-Peak Scheduling' : 'Batch API',
      batchEffort,
      batchSavings,
      currentMonthlyCost,
      batchSavings > 0
        ? `Applied on ${Math.round(line.deferrableShare * 100)}% deferrable traffic.`
        : 'No batch savings applicable (zero deferrable share, unsupported, or non-stacking cache beat batch).',
    ),
    committed: makeLever(
      'committed',
      'Committed Capacity (Meterline)',
      'low',
      committedSavings,
      currentMonthlyCost,
      'Flat 20% committed-capacity discount applied to remaining self-serve spend.',
    ),
  };

  return {
    lineId: line.id,
    lineName: line.name,
    currentModelId: currentModel.id,
    currentModelName: currentModel.displayName,
    targetModelId: targetModel.id,
    targetModelName: targetModel.displayName,
    routerModelId: routerModel?.id ?? null,
    routerModelName: routerModel?.displayName ?? null,
    routedShare,
    currentMonthlyCost,
    inputMonthlyCost: currentBreakdown.inputCost,
    outputMonthlyCost: currentBreakdown.outputCost,
    selfServeOptimizedMonthlyCost,
    optimizedMonthlyCost,
    monthlySavings,
    annualSavings,
    levers,
    cacheBreakeven,
    topThreeOptions,
    warnings,
  };
}

export function analyzePortfolio(lines: WorkloadLine[]): PortfolioAnalysis {
  const lineAnalyses = lines.map(analyzeWorkloadLine);

  const leverTotals: Record<OptimizationLeverId, number> = {
    downgrade: 0,
    routing: 0,
    caching: 0,
    batch: 0,
    committed: 0,
  };

  let currentMonthlyCost = 0;
  let selfServeOptimizedMonthlyCost = 0;
  let optimizedMonthlyCost = 0;

  const warningMap = new Map<string, WarningFlag>();

  for (const item of lineAnalyses) {
    currentMonthlyCost += item.currentMonthlyCost;
    selfServeOptimizedMonthlyCost += item.selfServeOptimizedMonthlyCost;
    optimizedMonthlyCost += item.optimizedMonthlyCost;
    leverTotals.downgrade += item.levers.downgrade.monthlySavingsUsd;
    leverTotals.routing += item.levers.routing.monthlySavingsUsd;
    leverTotals.caching += item.levers.caching.monthlySavingsUsd;
    leverTotals.batch += item.levers.batch.monthlySavingsUsd;
    leverTotals.committed += item.levers.committed.monthlySavingsUsd;

    for (const warning of item.warnings) {
      const key = `${warning.code}:${warning.modelId}`;
      if (!warningMap.has(key)) {
        warningMap.set(key, warning);
      }
    }
  }

  const monthlySavings = currentMonthlyCost - optimizedMonthlyCost;
  const annualSavings = monthlySavings * 12;

  return {
    lines: lineAnalyses,
    currentMonthlyCost,
    selfServeOptimizedMonthlyCost,
    optimizedMonthlyCost,
    monthlySavings,
    annualSavings,
    leverTotals,
    leverOrderExplanation: LEVER_ORDER_EXPLANATION,
    warnings: Array.from(warningMap.values()),
    showMeterlineCta: monthlySavings > 1000,
    isAlreadyEfficient: monthlySavings < 50,
    pricingLastChecked: PRICING_LAST_CHECKED,
  };
}
