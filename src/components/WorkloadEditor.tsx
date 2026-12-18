'use client';

import { getModelsByProvider } from '@/lib/pricingCatalog';
import { WORKLOAD_PRESETS } from '@/lib/presets';
import { workloadLineSchema } from '@/lib/schemas';
import type {
  ModelPricing,
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from '@/lib/types';

export type DraftFieldKey =
  | 'name'
  | 'requestsPerMonth'
  | 'avgInputTokens'
  | 'avgOutputTokens';

export type LineDraftOverrides = Record<
  string,
  Partial<Record<DraftFieldKey, string>>
>;

interface WorkloadEditorProps {
  lines: WorkloadLine[];
  draftOverrides: LineDraftOverrides;
  onUpdateLine: (
    lineId: string,
    nextCandidate: WorkloadLine,
    draftPatch?: Partial<Record<DraftFieldKey, string>>,
  ) => void;
  onAddLine: () => void;
  onDuplicateLine: (lineId: string) => void;
  onDeleteLine: (lineId: string) => void;
  onLoadPreset: (presetId: string) => void;
  onResetToSample: () => void;
}

const PROVIDER_OPTIONS: { id: ProviderId; label: string }[] = [
  { id: 'openai', label: 'OpenAI' },
  { id: 'anthropic', label: 'Anthropic' },
  { id: 'google', label: 'Google (Gemini)' },
  { id: 'deepseek', label: 'DeepSeek' },
  { id: 'mistral', label: 'Mistral' },
  { id: 'groq', label: 'Groq (Open-Weight)' },
];

const TASK_TYPE_OPTIONS: { value: TaskType; label: string }[] = [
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

const QUALITY_OPTIONS: { value: QualityRequirement; label: string }[] = [
  { value: 'must_stay_frontier', label: 'Must stay frontier' },
  { value: 'good_enough', label: 'Good enough is fine' },
  { value: 'cheapest_that_works', label: 'Cheapest that works' },
];

function formatModelOptionLabel(model: ModelPricing): string {
  const rateHint = `$${model.inputPer1M.toFixed(2)}/$${model.outputPer1M.toFixed(2)}`;
  if (model.status === 'retired') {
    return `${model.displayName} (${rateHint}) — Retired — Audit Only`;
  }
  if (model.status === 'preview') {
    return `${model.displayName} (${rateHint}) — Preview — No SLA`;
  }
  return `${model.displayName} (${rateHint})`;
}

function getDefaultActiveModelForProvider(provider: ProviderId): string {
  const models = getModelsByProvider(provider);
  const firstActive = models.find((model) => model.status === 'active');
  const firstNonRetired = models.find((model) => model.status !== 'retired');
  return (firstActive ?? firstNonRetired ?? models[0]).id;
}

function getValidationErrors(
  line: WorkloadLine,
  overrides: Partial<Record<DraftFieldKey, string>> | undefined,
): Record<string, string> {
  const candidate = {
    ...line,
    name: overrides?.name !== undefined ? overrides.name : line.name,
    requestsPerMonth:
      overrides?.requestsPerMonth !== undefined
        ? overrides.requestsPerMonth.trim() === ''
          ? Number.NaN
          : Number(overrides.requestsPerMonth)
        : line.requestsPerMonth,
    avgInputTokens:
      overrides?.avgInputTokens !== undefined
        ? overrides.avgInputTokens.trim() === ''
          ? Number.NaN
          : Number(overrides.avgInputTokens)
        : line.avgInputTokens,
    avgOutputTokens:
      overrides?.avgOutputTokens !== undefined
        ? overrides.avgOutputTokens.trim() === ''
          ? Number.NaN
          : Number(overrides.avgOutputTokens)
        : line.avgOutputTokens,
  };

  const parsed = workloadLineSchema.safeParse(candidate);
  if (parsed.success) {
    return {};
  }

  const errors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const field = String(issue.path[0] ?? 'line');
    if (!errors[field]) {
      errors[field] = issue.message;
    }
  }
  return errors;
}

export function WorkloadEditor({
  lines,
  draftOverrides,
  onUpdateLine,
  onAddLine,
  onDuplicateLine,
  onDeleteLine,
  onLoadPreset,
  onResetToSample,
}: WorkloadEditorProps) {
  const canAdd = lines.length < 20;
  const canDelete = lines.length > 1;

  return (
    <section
      aria-labelledby="workload-editor-heading"
      className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5"
    >
      <div className="flex flex-col gap-3 border-b border-zinc-800 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2
              id="workload-editor-heading"
              className="text-base font-semibold tracking-tight text-zinc-100"
            >
              Workload Inputs
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              {lines.length} of 20 lines · Saved locally in your browser
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onResetToSample}
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-500 hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              Reset to Sample
            </button>
            <button
              type="button"
              onClick={onAddLine}
              disabled={!canAdd}
              className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              + Add Workload
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800/90 bg-zinc-950/70 p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
              Sample Demo Workloads
            </span>
            <span className="text-[11px] text-zinc-400">
              Illustrative presets only — not real customer data
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {WORKLOAD_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onLoadPreset(preset.id)}
                className="flex flex-col items-start rounded-lg border border-zinc-800 bg-zinc-900/80 p-2.5 text-left transition hover:border-emerald-500/60 hover:bg-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                <span className="text-xs font-semibold text-zinc-100">
                  {preset.label}
                </span>
                <span className="mt-0.5 text-[11px] leading-snug text-zinc-400">
                  {preset.tagline}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {lines.map((line, index) => {
          const overrides = draftOverrides[line.id];
          const errors = getValidationErrors(line, overrides);
          const hasErrors = Object.keys(errors).length > 0;
          const providerModels = getModelsByProvider(line.provider);

          const nameValue = overrides?.name ?? line.name;
          const requestsValue =
            overrides?.requestsPerMonth ?? String(line.requestsPerMonth);
          const inputTokensValue =
            overrides?.avgInputTokens ?? String(line.avgInputTokens);
          const outputTokensValue =
            overrides?.avgOutputTokens ?? String(line.avgOutputTokens);

          const nameId = `line-${line.id}-name`;
          const providerId = `line-${line.id}-provider`;
          const modelIdField = `line-${line.id}-model`;
          const taskId = `line-${line.id}-task`;
          const qualityId = `line-${line.id}-quality`;
          const requestsId = `line-${line.id}-requests`;
          const inputTokensId = `line-${line.id}-input-tokens`;
          const outputTokensId = `line-${line.id}-output-tokens`;
          const prefixId = `line-${line.id}-prefix`;
          const deferrableId = `line-${line.id}-deferrable`;

          return (
            <article
              key={line.id}
              className={`rounded-xl border p-4 transition ${
                hasErrors
                  ? 'border-rose-500/70 bg-rose-950/15'
                  : 'border-zinc-800 bg-zinc-950/70'
              }`}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs text-zinc-400">
                  Line #{index + 1}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onDuplicateLine(line.id)}
                    disabled={!canAdd}
                    className="rounded border border-zinc-700 px-2 py-1 text-[11px] font-medium text-zinc-300 transition hover:border-zinc-500 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteLine(line.id)}
                    disabled={!canDelete}
                    className="rounded border border-zinc-700 px-2 py-1 text-[11px] font-medium text-rose-300 transition hover:border-rose-500/60 hover:bg-rose-950/40 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
                  >
                    Delete
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor={nameId}
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    Feature / Workload Name
                  </label>
                  <input
                    id={nameId}
                    type="text"
                    value={nameValue}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      onUpdateLine(
                        line.id,
                        { ...line, name: nextName },
                        { name: nextName },
                      );
                    }}
                    placeholder="e.g. Support Triage Bot"
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs text-rose-400">{errors.name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={providerId}
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    Provider
                  </label>
                  <select
                    id={providerId}
                    value={line.provider}
                    onChange={(e) => {
                      const nextProvider = e.target.value as ProviderId;
                      const defaultModelId =
                        getDefaultActiveModelForProvider(nextProvider);
                      onUpdateLine(line.id, {
                        ...line,
                        provider: nextProvider,
                        modelId: defaultModelId,
                      });
                    }}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    {PROVIDER_OPTIONS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={modelIdField}
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    Current Model
                  </label>
                  <select
                    id={modelIdField}
                    value={line.modelId}
                    onChange={(e) =>
                      onUpdateLine(line.id, {
                        ...line,
                        modelId: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    {providerModels.map((model) => (
                      <option key={model.id} value={model.id}>
                        {formatModelOptionLabel(model)}
                      </option>
                    ))}
                  </select>
                  {errors.modelId && (
                    <p className="mt-1 text-xs text-rose-400">
                      {errors.modelId}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={taskId}
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    Task Type
                  </label>
                  <select
                    id={taskId}
                    value={line.taskType}
                    onChange={(e) =>
                      onUpdateLine(line.id, {
                        ...line,
                        taskType: e.target.value as TaskType,
                      })
                    }
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    {TASK_TYPE_OPTIONS.map((task) => (
                      <option key={task.value} value={task.value}>
                        {task.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={qualityId}
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    Quality Requirement
                  </label>
                  <select
                    id={qualityId}
                    value={line.qualityRequirement}
                    onChange={(e) =>
                      onUpdateLine(line.id, {
                        ...line,
                        qualityRequirement: e.target
                          .value as QualityRequirement,
                      })
                    }
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    {QUALITY_OPTIONS.map((q) => (
                      <option key={q.value} value={q.value}>
                        {q.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor={requestsId}
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    Requests / Month
                  </label>
                  <input
                    id={requestsId}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    value={requestsValue}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const parsedNum =
                        raw.trim() === '' ? Number.NaN : Number(raw);
                      onUpdateLine(
                        line.id,
                        { ...line, requestsPerMonth: parsedNum },
                        { requestsPerMonth: raw },
                      );
                    }}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 font-mono text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  {errors.requestsPerMonth && (
                    <p className="mt-1 text-xs text-rose-400">
                      {errors.requestsPerMonth}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={inputTokensId}
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    Avg Input Tokens
                  </label>
                  <input
                    id={inputTokensId}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    value={inputTokensValue}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const parsedNum =
                        raw.trim() === '' ? Number.NaN : Number(raw);
                      onUpdateLine(
                        line.id,
                        { ...line, avgInputTokens: parsedNum },
                        { avgInputTokens: raw },
                      );
                    }}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 font-mono text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  {errors.avgInputTokens && (
                    <p className="mt-1 text-xs text-rose-400">
                      {errors.avgInputTokens}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={outputTokensId}
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    Avg Output Tokens
                  </label>
                  <input
                    id={outputTokensId}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={outputTokensValue}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const parsedNum =
                        raw.trim() === '' ? Number.NaN : Number(raw);
                      onUpdateLine(
                        line.id,
                        { ...line, avgOutputTokens: parsedNum },
                        { avgOutputTokens: raw },
                      );
                    }}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 font-mono text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  {errors.avgOutputTokens && (
                    <p className="mt-1 text-xs text-rose-400">
                      {errors.avgOutputTokens}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <label
                      htmlFor={prefixId}
                      className="font-medium text-zinc-300"
                    >
                      Repeated Prefix Share
                    </label>
                    <span className="font-mono text-emerald-400">
                      {Math.round(line.repeatedPrefixShare * 100)}%
                    </span>
                  </div>
                  <input
                    id={prefixId}
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(line.repeatedPrefixShare * 100)}
                    onChange={(e) =>
                      onUpdateLine(line.id, {
                        ...line,
                        repeatedPrefixShare: Number(e.target.value) / 100,
                      })
                    }
                    className="h-2 w-full cursor-pointer accent-emerald-500"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <label
                      htmlFor={deferrableId}
                      className="font-medium text-zinc-300"
                    >
                      Deferrable / Async Share
                    </label>
                    <span className="font-mono text-emerald-400">
                      {Math.round(line.deferrableShare * 100)}%
                    </span>
                  </div>
                  <input
                    id={deferrableId}
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(line.deferrableShare * 100)}
                    onChange={(e) =>
                      onUpdateLine(line.id, {
                        ...line,
                        deferrableShare: Number(e.target.value) / 100,
                      })
                    }
                    className="h-2 w-full cursor-pointer accent-emerald-500"
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
