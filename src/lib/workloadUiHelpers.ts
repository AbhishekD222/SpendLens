import { getModelsByProvider } from './pricingCatalog';
import type {
  ModelPricing,
  ProviderId,
  QualityRequirement,
  TaskType,
} from './types';

export const PROVIDER_OPTIONS: { id: ProviderId; label: string }[] = [
  { id: 'openai', label: 'OpenAI' },
  { id: 'anthropic', label: 'Anthropic' },
  { id: 'google', label: 'Google (Gemini)' },
  { id: 'deepseek', label: 'DeepSeek' },
  { id: 'mistral', label: 'Mistral' },
  { id: 'groq', label: 'Groq (Open-Weight)' },
];

export const TASK_TYPE_OPTIONS: { value: TaskType; label: string }[] = [
  { value: 'chat', label: 'Chat' },
  {
    value: 'classification/extraction',
    label: 'Classification / Extraction',
  },
  { value: 'summarisation', label: 'Summarisation' },
  { value: 'code generation', label: 'Code Generation' },
  { value: 'RAG/Q&A', label: 'RAG / Q&A' },
  { value: 'agentic/multi-step', label: 'Agentic / Multi-Step' },
];

export const QUALITY_OPTIONS: { value: QualityRequirement; label: string }[] = [
  { value: 'must_stay_frontier', label: 'Must stay frontier' },
  { value: 'good_enough', label: 'Good enough is fine' },
  { value: 'cheapest_that_works', label: 'Cheapest that works' },
];

export function formatModelOptionLabel(model: ModelPricing): string {
  const rateHint = `$${model.inputPer1M.toFixed(2)}/$${model.outputPer1M.toFixed(2)}`;
  if (model.status === 'retired') {
    return `${model.displayName} (${rateHint}) — Retired — Audit Only`;
  }
  if (model.status === 'preview') {
    return `${model.displayName} (${rateHint}) — Preview — No SLA`;
  }
  return `${model.displayName} (${rateHint})`;
}

export function getDefaultActiveModelForProvider(provider: ProviderId): string {
  const models = getModelsByProvider(provider);
  const firstActive = models.find((model) => model.status === 'active');
  const firstNonRetired = models.find((model) => model.status !== 'retired');
  return (firstActive ?? firstNonRetired ?? models[0]).id;
}
