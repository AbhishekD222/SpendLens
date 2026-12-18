export type ProviderId =
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'deepseek'
  | 'mistral'
  | 'groq';

export type TaskType =
  | 'chat'
  | 'classification/extraction'
  | 'summarisation'
  | 'code generation'
  | 'RAG/Q&A'
  | 'agentic/multi-step';

export type QualityRequirement =
  | 'must_stay_frontier'
  | 'good_enough'
  | 'cheapest_that_works';

export type QualityTier = 'frontier' | 'good_enough' | 'cheapest_that_works';

export type EffortLevel = 'low' | 'medium' | 'high';

export type ModelStatus = 'active' | 'preview' | 'retired';

export type OptimizationLeverId =
  | 'downgrade'
  | 'routing'
  | 'caching'
  | 'batch'
  | 'committed';

export interface HaikuLongContextTier {
  thresholdTokens: number;
  inputPer1M: number;
  outputPer1M: number;
  cacheReadPer1M: number;
  cacheWritePer1M: number;
}

export interface ModelPricing {
  id: string;
  displayName: string;
  provider: ProviderId;
  status: ModelStatus;
  inputPer1M: number;
  outputPer1M: number;
  cacheReadPer1M: number | null;
  cacheWritePer1M: number | null;
  batchSupported: boolean;
  batchStacksWithCache: boolean;
  isTimeShiftBatch: boolean;
  haikuLongContextTier?: HaikuLongContextTier;
  longContextWarningThreshold?: number;
  tiersByTask: Record<TaskType, QualityTier | null>;
  benchmarkNote: string;
  sourceUrl: string;
}

export interface WorkloadLine {
  id: string;
  name: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixShare: number;
  deferrableShare: number;
}

export interface LeverContribution {
  lever: OptimizationLeverId;
  label: string;
  effort: EffortLevel;
  monthlySavingsUsd: number;
  percentOfCurrent: number;
  applied: boolean;
  detail: string;
}

export interface ModelOption {
  modelId: string;
  displayName: string;
  provider: ProviderId;
  status: ModelStatus;
  qualityTier: QualityTier;
  selfServeMonthlyCostUsd: number;
  inputPer1M: number;
  outputPer1M: number;
  priceSummary: string;
  tradeOff: string;
  benchmarkNote: string;
}

export interface WarningFlag {
  code:
    | 'haiku_long_context_5x'
    | 'openai_long_context_272k'
    | 'retired_model'
    | 'gemini_promo_expiry';
  severity: 'info' | 'warning';
  modelId: string;
  message: string;
}

export interface CacheBreakeven {
  modelId: string;
  minHitRate: number | null;
  supported: boolean;
  note: string;
}

export interface LineAnalysis {
  lineId: string;
  lineName: string;
  currentModelId: string;
  currentModelName: string;
  targetModelId: string;
  targetModelName: string;
  routerModelId: string | null;
  routerModelName: string | null;
  routedShare: number;
  currentMonthlyCost: number;
  inputMonthlyCost: number;
  outputMonthlyCost: number;
  selfServeOptimizedMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  levers: Record<OptimizationLeverId, LeverContribution>;
  cacheBreakeven: CacheBreakeven;
  topThreeOptions: ModelOption[];
  warnings: WarningFlag[];
}

export interface PortfolioAnalysis {
  lines: LineAnalysis[];
  currentMonthlyCost: number;
  selfServeOptimizedMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  leverTotals: Record<OptimizationLeverId, number>;
  leverOrderExplanation: string[];
  warnings: WarningFlag[];
  showMeterlineCta: boolean;
  isAlreadyEfficient: boolean;
  pricingLastChecked: string;
}

export interface DisplayCurrencyConfig {
  currency: 'USD' | 'INR';
  usdInrRate?: number;
  forexMarkupPct?: number;
  gstOnMarkupPct?: number;
}
