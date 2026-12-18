import type { WorkloadLine } from './types';

export interface WorkloadPreset {
  id: string;
  label: string;
  tagline: string;
  demoDisclaimer: string;
  lines: WorkloadLine[];
}

/**
 * Sample demo workloads for one-click exploration.
 * These are illustrative demo fixtures, not real customer data.
 */
export const WORKLOAD_PRESETS: readonly WorkloadPreset[] = [
  {
    id: 'frontier-heavy-saas',
    label: 'Frontier-Heavy SaaS',
    tagline: 'Sample demo: high-volume frontier models (> $1,000/mo savings)',
    demoDisclaimer: 'Sample demo workload (illustrative, not customer data)',
    lines: [
      {
        id: 'preset-saas-chat',
        name: 'In-App Support Copilot',
        provider: 'openai',
        modelId: 'gpt-6.3-astra',
        requestsPerMonth: 500_000,
        avgInputTokens: 2_000,
        avgOutputTokens: 500,
        taskType: 'chat',
        qualityRequirement: 'good_enough',
        repeatedPrefixShare: 0.7,
        deferrableShare: 0.3,
      },
      {
        id: 'preset-saas-code',
        name: 'PR Review & Code Assistant',
        provider: 'anthropic',
        modelId: 'claude-opus-5-5',
        requestsPerMonth: 200_000,
        avgInputTokens: 3_000,
        avgOutputTokens: 800,
        taskType: 'code generation',
        qualityRequirement: 'must_stay_frontier',
        repeatedPrefixShare: 0.8,
        deferrableShare: 0.1,
      },
    ],
  },
  {
    id: 'already-lean-budget',
    label: 'Already Lean Budget App',
    tagline: 'Sample demo: compact stack (< $50/mo savings)',
    demoDisclaimer: 'Sample demo workload (illustrative, not customer data)',
    lines: [
      {
        id: 'preset-lean-classify',
        name: 'Ticket Tagging Pipeline',
        provider: 'openai',
        modelId: 'gpt-6-luna',
        requestsPerMonth: 150_000,
        avgInputTokens: 600,
        avgOutputTokens: 150,
        taskType: 'classification/extraction',
        qualityRequirement: 'cheapest_that_works',
        repeatedPrefixShare: 0.6,
        deferrableShare: 0.4,
      },
      {
        id: 'preset-lean-code',
        name: 'SQL Snippet Helper',
        provider: 'deepseek',
        modelId: 'deepseek-flash',
        requestsPerMonth: 50_000,
        avgInputTokens: 500,
        avgOutputTokens: 200,
        taskType: 'code generation',
        qualityRequirement: 'good_enough',
        repeatedPrefixShare: 0.5,
        deferrableShare: 0.2,
      },
    ],
  },
  {
    id: 'legacy-audit',
    label: 'Legacy Audit',
    tagline: 'Sample demo: includes retired Magistral Medium for audit',
    demoDisclaimer: 'Sample demo workload (illustrative, not customer data)',
    lines: [
      {
        id: 'preset-legacy-mistral',
        name: 'Nightly Contract Summariser',
        provider: 'mistral',
        modelId: 'magistral-medium',
        requestsPerMonth: 250_000,
        avgInputTokens: 1_500,
        avgOutputTokens: 400,
        taskType: 'summarisation',
        qualityRequirement: 'good_enough',
        repeatedPrefixShare: 0.4,
        deferrableShare: 0.3,
      },
      {
        id: 'preset-legacy-rag',
        name: 'Compliance Knowledge Search',
        provider: 'anthropic',
        modelId: 'claude-sonnet-5-5',
        requestsPerMonth: 150_000,
        avgInputTokens: 1_200,
        avgOutputTokens: 300,
        taskType: 'RAG/Q&A',
        qualityRequirement: 'must_stay_frontier',
        repeatedPrefixShare: 0.6,
        deferrableShare: 0.1,
      },
    ],
  },
];

export const DEFAULT_WORKLOAD_LINES: WorkloadLine[] =
  WORKLOAD_PRESETS[0].lines.map((line) => ({ ...line }));
