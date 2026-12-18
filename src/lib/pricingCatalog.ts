import type {
  ModelPricing,
  ProviderId,
  QualityRequirement,
  QualityTier,
  TaskType,
} from './types';

export const PRICING_LAST_CHECKED = '2026-12-17';

/** Configurable USD -> INR reference exchange rate as of PRICING_LAST_CHECKED. */
export const DEFAULT_USD_INR_RATE = 92.31;

export const DEEPSEEK_OFF_PEAK_NOTE_IST =
  'Off-peak (50% off) outside 6:30–9:30 AM and 11:30 AM–3:30 PM IST, Mon–Fri (excluding Chinese public holidays).';

const TIER_ALL_FRONTIER: Record<TaskType, QualityTier> = {
  chat: 'frontier',
  'classification/extraction': 'frontier',
  summarisation: 'frontier',
  'code generation': 'frontier',
  'RAG/Q&A': 'frontier',
  'agentic/multi-step': 'frontier',
};

const TIER_ALL_CHEAPEST: Record<TaskType, QualityTier> = {
  chat: 'cheapest_that_works',
  'classification/extraction': 'cheapest_that_works',
  summarisation: 'cheapest_that_works',
  'code generation': 'cheapest_that_works',
  'RAG/Q&A': 'cheapest_that_works',
  'agentic/multi-step': 'cheapest_that_works',
};

const TIER_RETIRED: Record<TaskType, QualityTier | null> = {
  chat: null,
  'classification/extraction': null,
  summarisation: null,
  'code generation': null,
  'RAG/Q&A': null,
  'agentic/multi-step': null,
};

export const MODEL_CATALOG: readonly ModelPricing[] = [
  // ── OpenAI (4 active) ───────────────────────────────────────────────────────
  {
    id: 'gpt-6.3-astra',
    displayName: 'GPT-6.3 Astra',
    provider: 'openai',
    status: 'active',
    inputPer1M: 8.0,
    outputPer1M: 40.0,
    cacheReadPer1M: 0.4,
    cacheWritePer1M: 10.0,
    batchSupported: true,
    batchStacksWithCache: true,
    isTimeShiftBatch: false,
    longContextWarningThreshold: 272_000,
    tiersByTask: TIER_ALL_FRONTIER,
    benchmarkNote:
      'Agent Arena 1,340 (#3 Max) | Work Index 1,328 (#3) | Agent Coding 1,376 (#3) | Text Chat 1,549 (#1) | Text Coding 1,581 (#1) | AA Index 64',
    sourceUrl: 'https://developers.openai.com/api/docs/pricing',
  },
  {
    id: 'gpt-6.2-sol',
    displayName: 'GPT-6.2 Sol',
    provider: 'openai',
    status: 'active',
    inputPer1M: 2.0,
    outputPer1M: 10.0,
    cacheReadPer1M: 0.1,
    cacheWritePer1M: 2.5,
    batchSupported: true,
    batchStacksWithCache: true,
    isTimeShiftBatch: false,
    longContextWarningThreshold: 272_000,
    tiersByTask: {
      chat: 'good_enough',
      'classification/extraction': 'frontier',
      summarisation: 'frontier',
      'RAG/Q&A': 'frontier',
      'code generation': 'good_enough',
      'agentic/multi-step': 'good_enough',
    },
    benchmarkNote:
      'Artificial Analysis Intelligence Index 57 max / 52 med / 41 low',
    sourceUrl: 'https://developers.openai.com/api/docs/pricing',
  },
  {
    id: 'gpt-6.1-terra',
    displayName: 'GPT-6.1 Terra',
    provider: 'openai',
    status: 'active',
    inputPer1M: 1.0,
    outputPer1M: 5.0,
    cacheReadPer1M: 0.05,
    cacheWritePer1M: 1.25,
    batchSupported: true,
    batchStacksWithCache: true,
    isTimeShiftBatch: false,
    longContextWarningThreshold: 272_000,
    tiersByTask: {
      chat: 'good_enough',
      'classification/extraction': 'frontier',
      summarisation: 'good_enough',
      'RAG/Q&A': 'good_enough',
      'code generation': 'good_enough',
      'agentic/multi-step': 'good_enough',
    },
    benchmarkNote: 'Agent Arena 1,236 (#12 Max) | AA Index 51',
    sourceUrl: 'https://developers.openai.com/api/docs/pricing',
  },
  {
    id: 'gpt-6-luna',
    displayName: 'GPT-6 Luna',
    provider: 'openai',
    status: 'active',
    inputPer1M: 0.1,
    outputPer1M: 0.5,
    cacheReadPer1M: 0.01,
    cacheWritePer1M: 0.125,
    batchSupported: true,
    batchStacksWithCache: true,
    isTimeShiftBatch: false,
    longContextWarningThreshold: 272_000,
    tiersByTask: {
      chat: 'cheapest_that_works',
      'classification/extraction': 'good_enough',
      summarisation: 'good_enough',
      'RAG/Q&A': 'cheapest_that_works',
      'code generation': 'cheapest_that_works',
      'agentic/multi-step': 'cheapest_that_works',
    },
    benchmarkNote:
      'Agent Arena 1,008 (#63 Low, Pareto frontier cheapest anchor) | AA Index 28 max / 10 low',
    sourceUrl: 'https://developers.openai.com/api/docs/pricing',
  },

  // ── Anthropic (4 active) ────────────────────────────────────────────────────
  {
    id: 'claude-fable-5-2',
    displayName: 'Claude Fable 5.2',
    provider: 'anthropic',
    status: 'active',
    inputPer1M: 8.0,
    outputPer1M: 40.0,
    cacheReadPer1M: 0.2,
    cacheWritePer1M: 10.0,
    batchSupported: true,
    batchStacksWithCache: true,
    isTimeShiftBatch: false,
    tiersByTask: TIER_ALL_FRONTIER,
    benchmarkNote:
      'Agent Arena 1,433 (#1 Max) | Work Index 1,428 (#1) | Agent Coding 1,472 (#1) | Text Chat 1,507 (#6) | AA Index 65',
    sourceUrl: 'https://platform.claude.com/docs/en/about-claude/pricing',
  },
  {
    id: 'claude-opus-5-5',
    displayName: 'Claude Opus 5.5',
    provider: 'anthropic',
    status: 'active',
    inputPer1M: 4.0,
    outputPer1M: 20.0,
    cacheReadPer1M: 0.2,
    cacheWritePer1M: 5.0,
    batchSupported: true,
    batchStacksWithCache: true,
    isTimeShiftBatch: false,
    tiersByTask: TIER_ALL_FRONTIER,
    benchmarkNote:
      'Agent Arena 1,361 (#2 Max) / 1,281 (#6 High) | Work Index 1,342 (#2) | Agent Coding 1,396 (#2) | Text Chat 1,504 (#7) | Text Coding 1,543 (#13) | AA Index 59',
    sourceUrl: 'https://platform.claude.com/docs/en/about-claude/pricing',
  },
  {
    id: 'claude-sonnet-5-5',
    displayName: 'Claude Sonnet 5.5',
    provider: 'anthropic',
    status: 'active',
    inputPer1M: 2.0,
    outputPer1M: 10.0,
    cacheReadPer1M: 0.1,
    cacheWritePer1M: 2.5,
    batchSupported: true,
    batchStacksWithCache: true,
    isTimeShiftBatch: false,
    tiersByTask: {
      chat: 'good_enough',
      'classification/extraction': 'frontier',
      summarisation: 'frontier',
      'RAG/Q&A': 'frontier',
      'code generation': 'good_enough',
      'agentic/multi-step': 'good_enough',
    },
    benchmarkNote: 'Agent Arena 1,277 (#7 Max) | AA Index 55',
    sourceUrl: 'https://platform.claude.com/docs/en/about-claude/pricing',
  },
  {
    id: 'claude-haiku-5-5',
    displayName: 'Claude Haiku 5.5',
    provider: 'anthropic',
    status: 'active',
    inputPer1M: 0.1,
    outputPer1M: 0.5,
    cacheReadPer1M: 0.01,
    cacheWritePer1M: 0.125,
    batchSupported: true,
    batchStacksWithCache: true,
    isTimeShiftBatch: false,
    haikuLongContextTier: {
      thresholdTokens: 100_000,
      inputPer1M: 0.5,
      outputPer1M: 2.5,
      cacheReadPer1M: 0.05,
      cacheWritePer1M: 0.625,
    },
    tiersByTask: {
      chat: 'good_enough',
      'classification/extraction': 'good_enough',
      summarisation: 'good_enough',
      'RAG/Q&A': 'good_enough',
      'code generation': 'cheapest_that_works',
      'agentic/multi-step': 'cheapest_that_works',
    },
    benchmarkNote: 'AA Index 37 max / 19 low',
    sourceUrl: 'https://platform.claude.com/docs/en/about-claude/pricing',
  },

  // ── Google (Gemini) (5 active) ──────────────────────────────────────────────
  {
    id: 'gemini-4-carbon',
    displayName: 'Gemini 4 Carbon',
    provider: 'google',
    status: 'active',
    inputPer1M: 4.0,
    outputPer1M: 20.0,
    cacheReadPer1M: 0.2,
    cacheWritePer1M: null,
    batchSupported: true,
    batchStacksWithCache: true,
    isTimeShiftBatch: false,
    tiersByTask: TIER_ALL_FRONTIER,
    benchmarkNote:
      'Agent Arena 1,310 (#5 High) | Text Chat 1,528 (#2) | Text Coding 1,557 (#3) | AA Index 60',
    sourceUrl: 'https://cloud.google.com/model-garden/pricing',
  },
  {
    id: 'gemini-4-neon',
    displayName: 'Gemini 4 Neon',
    provider: 'google',
    status: 'active',
    inputPer1M: 3.0,
    outputPer1M: 15.0,
    cacheReadPer1M: 0.15,
    cacheWritePer1M: null,
    batchSupported: true,
    batchStacksWithCache: true,
    isTimeShiftBatch: false,
    tiersByTask: TIER_ALL_FRONTIER,
    benchmarkNote:
      'Agent Arena 1,331 (#4 xHigh) | Text Chat 1,511 (#5) | Text Coding 1,553 (#4) | AA Index 62',
    sourceUrl: 'https://cloud.google.com/model-garden/pricing',
  },
  {
    id: 'gemini-4-hydrogen',
    displayName: 'Gemini 4 Hydrogen',
    provider: 'google',
    status: 'active',
    inputPer1M: 1.5,
    outputPer1M: 7.5,
    cacheReadPer1M: 0.075,
    cacheWritePer1M: null,
    batchSupported: true,
    batchStacksWithCache: true,
    isTimeShiftBatch: false,
    tiersByTask: {
      chat: 'frontier',
      'classification/extraction': 'frontier',
      summarisation: 'frontier',
      'RAG/Q&A': 'frontier',
      'code generation': 'good_enough',
      'agentic/multi-step': 'good_enough',
    },
    benchmarkNote:
      'Agent Arena 1,267 (#10 xHigh) | Text Chat 1,495 ($0.05/task) | AA Index 54',
    sourceUrl: 'https://cloud.google.com/model-garden/pricing',
  },
  {
    id: 'gemini-3.8-flash',
    displayName: 'Gemini 3.8 Flash',
    provider: 'google',
    status: 'active',
    inputPer1M: 0.75,
    outputPer1M: 3.75,
    cacheReadPer1M: 0.075,
    cacheWritePer1M: null,
    batchSupported: true,
    batchStacksWithCache: true,
    isTimeShiftBatch: false,
    tiersByTask: {
      chat: 'good_enough',
      'classification/extraction': 'good_enough',
      summarisation: 'good_enough',
      'RAG/Q&A': 'good_enough',
      'code generation': 'cheapest_that_works',
      'agentic/multi-step': 'cheapest_that_works',
    },
    benchmarkNote:
      'Text Chat 1,496 ($0.01/task, Daily Driver) | AA Index 31 high / 30 med / 22 low',
    sourceUrl: 'https://aistudio.google.com/docs/pricing',
  },
  {
    id: 'gemini-3.5-flash-lite',
    displayName: 'Gemini 3.5 Flash-Lite',
    provider: 'google',
    status: 'active',
    inputPer1M: 0.3,
    outputPer1M: 2.5,
    cacheReadPer1M: 0.03,
    cacheWritePer1M: null,
    batchSupported: true,
    batchStacksWithCache: true,
    isTimeShiftBatch: false,
    tiersByTask: TIER_ALL_CHEAPEST,
    benchmarkNote: 'AA Index 12',
    sourceUrl: 'https://aistudio.google.com/docs/models/gemini-3.5-flash-lite',
  },

  // ── DeepSeek (2 active) ─────────────────────────────────────────────────────
  {
    id: 'deepseek-v4-pro',
    displayName: 'deepseek-v4-pro',
    provider: 'deepseek',
    status: 'active',
    inputPer1M: 1.32,
    outputPer1M: 3.96,
    cacheReadPer1M: 0.044,
    cacheWritePer1M: null,
    batchSupported: true,
    batchStacksWithCache: true,
    isTimeShiftBatch: true,
    tiersByTask: {
      chat: 'good_enough',
      'classification/extraction': 'good_enough',
      summarisation: 'good_enough',
      'RAG/Q&A': 'good_enough',
      'code generation': 'cheapest_that_works',
      'agentic/multi-step': 'cheapest_that_works',
    },
    benchmarkNote:
      'Text Chat 1,458 | AA Index 23 max ($1.77/task, non-reasoning 13)',
    sourceUrl: 'https://api-docs.deepseek.com/quick_start/pricing/',
  },
  {
    id: 'deepseek-flash',
    displayName: 'deepseek-flash',
    provider: 'deepseek',
    status: 'active',
    inputPer1M: 0.3,
    outputPer1M: 1.2,
    cacheReadPer1M: 0.006,
    cacheWritePer1M: null,
    batchSupported: true,
    batchStacksWithCache: true,
    isTimeShiftBatch: true,
    tiersByTask: {
      chat: 'good_enough',
      'classification/extraction': 'good_enough',
      summarisation: 'good_enough',
      'RAG/Q&A': 'good_enough',
      'code generation': 'good_enough',
      'agentic/multi-step': 'good_enough',
    },
    benchmarkNote:
      'Agent Arena Pareto frontier (#17 WebDev Max) | Text Chat 1,436 | Text Coding 1,484 | AA Index 41 max ($0.86/task)',
    sourceUrl: 'https://api-docs.deepseek.com/quick_start/pricing/',
  },

  // ── Mistral (5 active + 2 retired) ──────────────────────────────────────────
  {
    id: 'mistral-large-4',
    displayName: 'Mistral Large 4',
    provider: 'mistral',
    status: 'active',
    inputPer1M: 0.7,
    outputPer1M: 2.1,
    cacheReadPer1M: 0.07,
    cacheWritePer1M: null,
    batchSupported: true,
    batchStacksWithCache: false,
    isTimeShiftBatch: false,
    tiersByTask: {
      chat: 'good_enough',
      'classification/extraction': 'good_enough',
      summarisation: 'good_enough',
      'RAG/Q&A': 'good_enough',
      'code generation': 'cheapest_that_works',
      'agentic/multi-step': 'cheapest_that_works',
    },
    benchmarkNote:
      'Agent Arena 1,013 (#62/79, $0.41/task) | AA Index 26 high ($2.06/task, 1M ctx)',
    sourceUrl: 'https://docs.mistral.ai/inference/pricing',
  },
  {
    id: 'mistral-small-4',
    displayName: 'Mistral Small 4',
    provider: 'mistral',
    status: 'active',
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchSupported: true,
    batchStacksWithCache: false,
    isTimeShiftBatch: false,
    tiersByTask: TIER_ALL_CHEAPEST,
    benchmarkNote: 'AA Index 4 reasoning ($0.0399/task, 256K ctx)',
    sourceUrl: 'https://docs.mistral.ai/inference/pricing',
  },
  {
    id: 'ministral-3-14b',
    displayName: 'Ministral 3 (14B)',
    provider: 'mistral',
    status: 'active',
    inputPer1M: 0.2,
    outputPer1M: 0.2,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchSupported: true,
    batchStacksWithCache: false,
    isTimeShiftBatch: false,
    tiersByTask: TIER_ALL_CHEAPEST,
    benchmarkNote:
      'Not scored on AA index (256K ctx, cited to https://mistral.ai/news/mistral-3/)',
    sourceUrl: 'https://docs.mistral.ai/inference/pricing',
  },
  {
    id: 'ministral-3-8b',
    displayName: 'Ministral 3 (8B)',
    provider: 'mistral',
    status: 'active',
    inputPer1M: 0.15,
    outputPer1M: 0.15,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchSupported: true,
    batchStacksWithCache: false,
    isTimeShiftBatch: false,
    tiersByTask: TIER_ALL_CHEAPEST,
    benchmarkNote:
      'Not scored on AA index (256K ctx, cited to https://mistral.ai/news/mistral-3/)',
    sourceUrl: 'https://docs.mistral.ai/inference/pricing',
  },
  {
    id: 'ministral-3-3b',
    displayName: 'Ministral 3 (3B)',
    provider: 'mistral',
    status: 'active',
    inputPer1M: 0.1,
    outputPer1M: 0.1,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchSupported: true,
    batchStacksWithCache: false,
    isTimeShiftBatch: false,
    tiersByTask: TIER_ALL_CHEAPEST,
    benchmarkNote:
      'Not scored on AA index (256K ctx, cited to https://mistral.ai/news/mistral-3/)',
    sourceUrl: 'https://docs.mistral.ai/inference/pricing',
  },
  {
    id: 'magistral-medium',
    displayName: 'Magistral Medium',
    provider: 'mistral',
    status: 'retired',
    inputPer1M: 2.0,
    outputPer1M: 5.0,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchSupported: true,
    batchStacksWithCache: false,
    isTimeShiftBatch: false,
    tiersByTask: TIER_RETIRED,
    benchmarkNote:
      'Deprecated/retired (magistral-medium-2509 deprecated 2026-05-22 / retired 2026-07-31 -> Mistral Medium 3.5 / Mistral Large 4; Mistral Medium 3.5 deprecated 2026-10-31 / retires 2027-04-30 -> Mistral Large 4)',
    sourceUrl: 'https://docs.mistral.ai/models',
  },
  {
    id: 'magistral-small',
    displayName: 'Magistral Small',
    provider: 'mistral',
    status: 'retired',
    inputPer1M: 0.5,
    outputPer1M: 1.5,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchSupported: true,
    batchStacksWithCache: false,
    isTimeShiftBatch: false,
    tiersByTask: TIER_RETIRED,
    benchmarkNote:
      'Deprecated/retired (magistral-small-2509 deprecated 2026-04-30 / retired 2026-07-31 -> Mistral Small 4)',
    sourceUrl: 'https://docs.mistral.ai/models',
  },

  // ── Groq (Hosted Open-Weight Models: 1 preview + 2 active) ──────────────────
  {
    id: 'qwen/qwen3.8-27b',
    displayName: 'qwen/qwen3.8-27b',
    provider: 'groq',
    status: 'preview',
    inputPer1M: 0.8,
    outputPer1M: 4.0,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchSupported: false,
    batchStacksWithCache: false,
    isTimeShiftBatch: false,
    tiersByTask: {
      chat: 'good_enough',
      'classification/extraction': 'good_enough',
      summarisation: 'good_enough',
      'RAG/Q&A': 'good_enough',
      'code generation': 'good_enough',
      'agentic/multi-step': 'cheapest_that_works',
    },
    benchmarkNote:
      'Preview (no production SLA) | GPQA Diamond 89.2%, LiveCodeBench v6 90.3%, SWE-bench Pro 61.7%, Terminal-Bench 2.1 73.0%, IFBench 79.5%',
    sourceUrl: 'https://console.groq.com/docs/model/qwen/qwen3.8-27b',
  },
  {
    id: 'openai/gpt-oss-120b',
    displayName: 'openai/gpt-oss-120b',
    provider: 'groq',
    status: 'active',
    inputPer1M: 0.33,
    outputPer1M: 0.71,
    cacheReadPer1M: 0.17,
    cacheWritePer1M: null,
    batchSupported: true,
    batchStacksWithCache: false,
    isTimeShiftBatch: false,
    tiersByTask: TIER_ALL_CHEAPEST,
    benchmarkNote: '500 T/SEC, $0.33/$0.71 | AA Intelligence Index 4 (high)',
    sourceUrl: 'https://console.groq.com/docs/models',
  },
  {
    id: 'openai/gpt-oss-20b',
    displayName: 'openai/gpt-oss-20b',
    provider: 'groq',
    status: 'active',
    inputPer1M: 0.17,
    outputPer1M: 0.36,
    cacheReadPer1M: 0.09,
    cacheWritePer1M: null,
    batchSupported: true,
    batchStacksWithCache: false,
    isTimeShiftBatch: false,
    tiersByTask: TIER_ALL_CHEAPEST,
    benchmarkNote:
      'MMLU 85.3%, SWE-Bench Verified 60.7%, AIME 2025 98.7%, MMMLU 75.7%',
    sourceUrl: 'https://console.groq.com/docs/model/openai/gpt-oss-20b',
  },
];

const MODEL_BY_ID = new Map<string, ModelPricing>(
  MODEL_CATALOG.map((model) => [model.id, model]),
);

export function getModelById(modelId: string): ModelPricing | undefined {
  return MODEL_BY_ID.get(modelId);
}

export function getModelsByProvider(provider: ProviderId): ModelPricing[] {
  return MODEL_CATALOG.filter((model) => model.provider === provider);
}

function tierQualifies(
  modelTier: QualityTier | null,
  qualityReq: QualityRequirement,
): boolean {
  if (modelTier === null) {
    return false;
  }
  if (qualityReq === 'must_stay_frontier') {
    return modelTier === 'frontier';
  }
  if (qualityReq === 'good_enough') {
    return modelTier === 'frontier' || modelTier === 'good_enough';
  }
  return true;
}

/**
 * Returns recommendable target models for `(taskType, qualityReq)`.
 * Excludes only `status === 'retired'` models; keeps `'active'` and `'preview'` models per MODEL_TIERS.md.
 */
export function getEligibleTargetModels(
  taskType: TaskType,
  qualityReq: QualityRequirement,
): ModelPricing[] {
  return MODEL_CATALOG.filter(
    (model) =>
      model.status !== 'retired' &&
      tierQualifies(model.tiersByTask[taskType], qualityReq),
  );
}
