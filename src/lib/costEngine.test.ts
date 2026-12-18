import { describe, expect, it } from 'vitest';
import {
  CACHE_HIT_RATE,
  analyzePortfolio,
  analyzeWorkloadLine,
  computeCacheBreakevenHitRate,
  computeSelfServeModelCost,
  convertUsdAmount,
} from './costEngine';
import { getEligibleTargetModels, getModelById } from './pricingCatalog';
import type { WorkloadLine } from './types';

function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: 'line-1',
    name: 'Test Workload',
    provider: 'openai',
    modelId: 'gpt-6.3-astra',
    requestsPerMonth: 1_000_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 500,
    taskType: 'chat',
    qualityRequirement: 'good_enough',
    repeatedPrefixShare: 0.5,
    deferrableShare: 0.2,
    ...overrides,
  };
}

describe('costEngine', () => {
  it('1. computes exact current monthly cost and input/output split for gpt-6.3-astra', () => {
    const line = makeLine({
      provider: 'openai',
      modelId: 'gpt-6.3-astra',
      requestsPerMonth: 2_000_000, // 2M requests
      avgInputTokens: 1_500, // 3,000M input tokens -> 3,000 * $8.00 = $24,000
      avgOutputTokens: 250, // 500M output tokens -> 500 * $40.00 = $20,000
    });

    const result = analyzeWorkloadLine(line);
    expect(result.inputMonthlyCost).toBeCloseTo(24_000, 6);
    expect(result.outputMonthlyCost).toBeCloseTo(20_000, 6);
    expect(result.currentMonthlyCost).toBeCloseTo(44_000, 6);
  });

  it('2. enforces strict non-double-counting waterfall sum and computes caching on post-downgrade target model', () => {
    const lines: WorkloadLine[] = [
      makeLine({
        id: 'chat-line',
        provider: 'openai',
        modelId: 'gpt-6.3-astra',
        requestsPerMonth: 1_000_000,
        avgInputTokens: 2_000,
        avgOutputTokens: 500,
        taskType: 'chat',
        qualityRequirement: 'good_enough',
        repeatedPrefixShare: 0.8,
        deferrableShare: 0.5,
      }),
      makeLine({
        id: 'code-line',
        provider: 'anthropic',
        modelId: 'claude-fable-5-2',
        requestsPerMonth: 200_000,
        avgInputTokens: 4_000,
        avgOutputTokens: 1_000,
        taskType: 'code generation',
        qualityRequirement: 'must_stay_frontier',
        repeatedPrefixShare: 0.6,
        deferrableShare: 0.1,
      }),
    ];

    const portfolio = analyzePortfolio(lines);
    const sumOfLevers =
      portfolio.leverTotals.downgrade +
      portfolio.leverTotals.routing +
      portfolio.leverTotals.caching +
      portfolio.leverTotals.batch +
      portfolio.leverTotals.committed;

    expect(
      Math.abs(
        portfolio.currentMonthlyCost -
          sumOfLevers -
          portfolio.optimizedMonthlyCost,
      ),
    ).toBeLessThan(1e-6);

    // Caching on chat-line must be computed on post-downgrade target model (much smaller than caching on gpt-6.3-astra)
    const chatAnalysis = portfolio.lines[0];
    const oldModelMaxCacheSavings =
      ((1_000_000 * 2_000) / 1_000_000) *
      0.8 *
      (8.0 - (CACHE_HIT_RATE * 0.4 + (1 - CACHE_HIT_RATE) * 10.0));
    expect(chatAnalysis.targetModelId).not.toBe('gpt-6.3-astra');
    expect(chatAnalysis.levers.caching.monthlySavingsUsd).toBeLessThan(
      oldModelMaxCacheSavings,
    );
  });

  it('3. enforces must_stay_frontier (with routing = 0) and cheapest_that_works quality requirements', () => {
    const frontierLine = makeLine({
      provider: 'anthropic',
      modelId: 'claude-fable-5-2',
      taskType: 'code generation',
      qualityRequirement: 'must_stay_frontier',
    });
    const frontierResult = analyzeWorkloadLine(frontierLine);
    const targetFrontier = getModelById(frontierResult.targetModelId);

    expect(targetFrontier?.tiersByTask['code generation']).toBe('frontier');
    expect(frontierResult.levers.routing.monthlySavingsUsd).toBe(0);
    expect(frontierResult.routerModelId).toBeNull();

    const cheapestLine = makeLine({
      provider: 'openai',
      modelId: 'gpt-6.3-astra',
      taskType: 'classification/extraction',
      qualityRequirement: 'cheapest_that_works',
    });
    const cheapestResult = analyzeWorkloadLine(cheapestLine);
    const eligible = getEligibleTargetModels(
      'classification/extraction',
      'cheapest_that_works',
    );
    expect(eligible.some((m) => m.id === cheapestResult.targetModelId)).toBe(
      true,
    );
    expect(cheapestResult.targetModelId).toBe('ministral-3-3b');
  });

  it('4. enforces Groq non-stacking batch vs caching and $0 batch for preview qwen/qwen3.8-27b', () => {
    const ossModel = getModelById('openai/gpt-oss-120b')!;
    const ossLine = makeLine({
      provider: 'groq',
      modelId: 'openai/gpt-oss-120b',
      requestsPerMonth: 1_000_000,
      avgInputTokens: 1_000, // 1,000M in -> $330 base
      avgOutputTokens: 0,
      taskType: 'chat',
      qualityRequirement: 'cheapest_that_works',
      repeatedPrefixShare: 1.0,
      deferrableShare: 1.0,
    });
    // Base = $330. Cache (90% hit @ $0.17 + 10% miss @ $0.33) = $186 (cache savings = $144).
    // Flat 50% batch = $165. Because batchStacksWithCache is false, batch saves only $186 - $165 = $21,
    // so combined self-serve cost is $165 (exact 50% cap, never 50% off $186 = $93).
    const ossCost = computeSelfServeModelCost(ossModel, ossLine);
    expect(ossCost.baseCost).toBeCloseTo(330, 6);
    expect(ossCost.cacheSavings).toBeCloseTo(144, 6);
    expect(ossCost.batchSavings).toBeCloseTo(21, 6);
    expect(ossCost.selfServeCost).toBeCloseTo(165, 6);

    const qwenModel = getModelById('qwen/qwen3.8-27b')!;
    const groqPreviewLine = makeLine({
      provider: 'groq',
      modelId: 'qwen/qwen3.8-27b',
      requestsPerMonth: 1_000_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 500,
      taskType: 'code generation',
      qualityRequirement: 'good_enough',
      repeatedPrefixShare: 0.9,
      deferrableShare: 1.0,
    });
    const qwenCost = computeSelfServeModelCost(qwenModel, groqPreviewLine);
    expect(qwenCost.batchSavings).toBe(0);

    // Synchronous, uncached code generation ('good_enough') places qwen/qwen3.8-27b (#2 after deepseek-flash) in topThreeOptions
    const syncPreviewResult = analyzeWorkloadLine({
      ...groqPreviewLine,
      repeatedPrefixShare: 0,
      deferrableShare: 0,
    });
    const qwenTopOption = syncPreviewResult.topThreeOptions.find(
      (opt) => opt.modelId === 'qwen/qwen3.8-27b',
    );
    expect(qwenTopOption).toBeDefined();
    expect(qwenTopOption?.tradeOff).toContain('Preview — no production SLA');
  });

  it('5. applies Claude Haiku 5.5 5x long-context tier (>100K input tokens) across all 4 rates during ranking and math', () => {
    const line = makeLine({
      provider: 'anthropic',
      modelId: 'claude-haiku-5-5',
      requestsPerMonth: 1_000,
      avgInputTokens: 150_000, // > 100,000 -> 5x ($0.50 in / $2.50 out / $0.05 read / $0.625 write)
      avgOutputTokens: 1_000,
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      repeatedPrefixShare: 0.8,
      deferrableShare: 0,
    });

    const result = analyzeWorkloadLine(line);
    // 1,000 * 150,000 = 150M input tokens @ $0.50 = $75.00
    // 1,000 * 1,000 = 1M output tokens @ $2.50 = $2.50
    expect(result.inputMonthlyCost).toBeCloseTo(75.0, 6);
    expect(result.outputMonthlyCost).toBeCloseTo(2.5, 6);
    expect(result.currentMonthlyCost).toBeCloseTo(77.5, 6);

    // Because Haiku 5.5 jumped 5x ($0.50/$2.50), deepseek-flash ($0.30/$1.20) is now cheaper in good_enough tier!
    expect(result.targetModelId).toBe('deepseek-flash');
    expect(
      result.warnings.some((w) => w.code === 'haiku_long_context_5x'),
    ).toBe(true);
  });

  it('6. emits OpenAI long-context warning when avgInputTokens > 272,000', () => {
    const line = makeLine({
      provider: 'openai',
      modelId: 'gpt-6.2-sol',
      requestsPerMonth: 1_000,
      avgInputTokens: 300_000,
      avgOutputTokens: 500,
      taskType: 'chat',
      qualityRequirement: 'good_enough',
    });

    const result = analyzeWorkloadLine(line);
    expect(
      result.warnings.some((w) => w.code === 'openai_long_context_272k'),
    ).toBe(true);
  });

  it('7. audits retired Mistral model (magistral-medium), emits deprecation warning, and excludes retired models from targets', () => {
    const line = makeLine({
      provider: 'mistral',
      modelId: 'magistral-medium',
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 500,
      taskType: 'chat',
      qualityRequirement: 'good_enough',
    });

    const result = analyzeWorkloadLine(line);
    expect(result.warnings.some((w) => w.code === 'retired_model')).toBe(
      true,
    );
    expect(result.targetModelId).not.toBe('magistral-medium');
    expect(result.targetModelId).not.toBe('magistral-small');
    expect(
      result.topThreeOptions.every(
        (opt) =>
          opt.modelId !== 'magistral-medium' &&
          opt.modelId !== 'magistral-small',
      ),
    ).toBe(true);
  });

  it('8. sets isAlreadyEfficient when monthlySavings < 50 and showMeterlineCta when monthlySavings > 1000', () => {
    const efficientPortfolio = analyzePortfolio([
      makeLine({
        provider: 'mistral',
        modelId: 'ministral-3-3b',
        requestsPerMonth: 10_000,
        avgInputTokens: 500,
        avgOutputTokens: 100,
        taskType: 'chat',
        qualityRequirement: 'cheapest_that_works',
        repeatedPrefixShare: 0,
        deferrableShare: 0,
      }),
    ]);
    expect(efficientPortfolio.monthlySavings).toBeLessThan(50);
    expect(efficientPortfolio.isAlreadyEfficient).toBe(true);
    expect(efficientPortfolio.showMeterlineCta).toBe(false);

    const highSavingsPortfolio = analyzePortfolio([
      makeLine({
        provider: 'openai',
        modelId: 'gpt-6.3-astra',
        requestsPerMonth: 500_000,
        avgInputTokens: 2_000,
        avgOutputTokens: 500,
        taskType: 'chat',
        qualityRequirement: 'good_enough',
      }),
    ]);
    expect(highSavingsPortfolio.monthlySavings).toBeGreaterThan(1000);
    expect(highSavingsPortfolio.showMeterlineCta).toBe(true);
    expect(highSavingsPortfolio.isAlreadyEfficient).toBe(false);
  });

  it('9. computes exact cache breakeven hit rate and handles null/zero edge cases', () => {
    // Anthropic Sonnet 5.5: base $2.00, 5m write $2.50, read $0.10 -> (2.50 - 2.00) / (2.50 - 0.10) = 0.50 / 2.40 ≈ 0.208333
    const sonnetBreakeven = computeCacheBreakevenHitRate(2.0, 2.5, 0.1);
    expect(sonnetBreakeven).not.toBeNull();
    expect(sonnetBreakeven!).toBeCloseTo(0.5 / 2.4, 6);

    // No separate write surcharge -> 0
    expect(computeCacheBreakevenHitRate(0.3, null, 0.006)).toBe(0);

    // Write <= base input -> 0
    expect(computeCacheBreakevenHitRate(2.0, 1.5, 0.1)).toBe(0);

    // Caching unsupported -> null
    expect(computeCacheBreakevenHitRate(0.15, null, null)).toBeNull();

    // Non-economical read rate (effectiveWrite <= cacheRead) -> null
    expect(computeCacheBreakevenHitRate(2.0, 2.5, 3.0)).toBeNull();
    expect(computeCacheBreakevenHitRate(2.0, null, 2.0)).toBeNull();
  });

  it('10. converts USD amounts to INR with 3.5% forex markup + 18% GST on markup (+4.13%)', () => {
    expect(convertUsdAmount(100, { currency: 'USD' })).toBe(100);

    const inr = convertUsdAmount(100, { currency: 'INR' });
    // 100 * 92.31 * (1 + 0.035 * 1.18) = 100 * 92.31 * 1.0413 = 9612.2403
    expect(inr).toBeCloseTo(100 * 92.31 * 1.0413, 6);
  });

  it('11. emits Gemini 3.8 Flash promo-expiry warning and Ministral 3 (3B) small-model trade-off note', () => {
    const geminiLine = makeLine({
      provider: 'google',
      modelId: 'gemini-3.8-flash',
      taskType: 'chat',
      qualityRequirement: 'good_enough',
    });
    const geminiResult = analyzeWorkloadLine(geminiLine);
    expect(
      geminiResult.warnings.some((w) => w.code === 'gemini_promo_expiry'),
    ).toBe(true);

    const codeCheapestLine = makeLine({
      provider: 'openai',
      modelId: 'gpt-6.3-astra',
      taskType: 'code generation',
      qualityRequirement: 'cheapest_that_works',
    });
    const codeResult = analyzeWorkloadLine(codeCheapestLine);
    const ministralOpt = codeResult.topThreeOptions.find(
      (opt) => opt.modelId === 'ministral-3-3b',
    );
    expect(ministralOpt).toBeDefined();
    expect(ministralOpt?.tradeOff).toContain('Ultra-compact 3B model');
  });
});
