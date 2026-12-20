import { getModelById } from './pricingCatalog';
import type {
  EffortLevel,
  LineAnalysis,
  OptimizationLeverId,
  QualityRequirement,
  QualityTier,
  WorkloadLine,
} from './types';

export const EFFORT_STYLES: Record<EffortLevel, string> = {
  low: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  medium: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  high: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
};

export const TIER_LABELS: Record<QualityTier, string> = {
  frontier: 'Frontier',
  good_enough: 'Good Enough',
  cheapest_that_works: 'Cheapest That Works',
};

export const QUALITY_REQ_LABELS: Record<QualityRequirement, string> = {
  must_stay_frontier: 'Must stay frontier',
  good_enough: 'Good enough is fine',
  cheapest_that_works: 'Cheapest that works',
};

export const LEVER_LABELS: Record<OptimizationLeverId, string> = {
  downgrade: 'model downgrade',
  routing: 'smart routing',
  caching: 'prompt caching',
  batch: 'batch / off-peak pricing',
  committed: 'committed capacity',
};

export function getLineEffort(analysis: LineAnalysis): EffortLevel {
  const rank: Record<EffortLevel, number> = { low: 1, medium: 2, high: 3 };
  let highest: EffortLevel = 'low';
  for (const lever of Object.values(analysis.levers)) {
    if (lever.applied && rank[lever.effort] > rank[highest]) {
      highest = lever.effort;
    }
  }
  return highest;
}

export function buildRecommendationReason(
  analysis: LineAnalysis,
  sourceLine: WorkloadLine | undefined,
): string {
  const taskLabel = sourceLine?.taskType ?? 'this task';
  const qualityLabel = sourceLine
    ? QUALITY_REQ_LABELS[sourceLine.qualityRequirement]
    : 'your quality bar';

  const selfServeLevers: OptimizationLeverId[] = [
    'downgrade',
    'routing',
    'caching',
    'batch',
  ];
  let topLever: OptimizationLeverId = 'committed';
  let topAmount = -1;
  for (const id of selfServeLevers) {
    const val = analysis.levers[id].monthlySavingsUsd;
    if (val > topAmount) {
      topAmount = val;
      topLever = id;
    }
  }

  if (analysis.currentModelId === analysis.targetModelId) {
    if (topAmount <= 1e-6) {
      return `Kept ${analysis.currentModelName} because it is already the lowest-cost active model qualifying for "${qualityLabel}" on ${taskLabel}, leaving only optional committed-capacity savings.`;
    }
    return `Kept ${analysis.currentModelName} as the lowest-cost active model qualifying for "${qualityLabel}" on ${taskLabel}, with ${LEVER_LABELS[topLever]} driving the primary cost reduction.`;
  }

  return `Switching from ${analysis.currentModelName} to ${analysis.targetModelName} satisfies "${qualityLabel}" for ${taskLabel} while ${LEVER_LABELS[topLever]} delivers the largest share of your monthly savings.`;
}

export function lineInvolvesDeepSeek(analysis: LineAnalysis): boolean {
  const candidateIds = [
    analysis.currentModelId,
    analysis.targetModelId,
    ...(analysis.routerModelId ? [analysis.routerModelId] : []),
    ...analysis.topThreeOptions.map((opt) => opt.modelId),
  ];
  return candidateIds.some((id) => getModelById(id)?.provider === 'deepseek');
}

/**
 * Validates `NEXT_PUBLIC_APP_URL` as http:// or https:// with trailing slashes stripped.
 * Returns null if unset or invalid.
 */
export function getConfiguredAppOrigin(): string | null {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!raw) {
    return null;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin.replace(/\/+$/, '');
    }
  } catch {
    return null;
  }
  return null;
}
