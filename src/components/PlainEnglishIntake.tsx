'use client';

import { useState } from 'react';
import { MAX_INTAKE_INPUT_CHARS } from '@/lib/intakeGuard';
import { getModelsByProvider } from '@/lib/pricingCatalog';
import { workloadLineSchema } from '@/lib/schemas';
import {
  PROVIDER_OPTIONS,
  QUALITY_OPTIONS,
  TASK_TYPE_OPTIONS,
  formatModelOptionLabel,
  getDefaultActiveModelForProvider,
} from '@/lib/workloadUiHelpers';
import type {
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from '@/lib/types';

interface IntakeDraftLine extends WorkloadLine {
  inferredFields: string[];
  confidenceNote?: string;
  requestsPerMonthStr: string;
  avgInputTokensStr: string;
  avgOutputTokensStr: string;
}

interface IntakeDraftBundle {
  lines: IntakeDraftLine[];
  summaryNote?: string;
}

interface PlainEnglishIntakeProps {
  currentLineCount: number;
  onReplaceLines: (lines: WorkloadLine[]) => void;
  onAppendLines: (lines: WorkloadLine[]) => void;
}

const EXAMPLE_PLACEHOLDER =
  'We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.';

function InferredBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-1.5 rounded border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-300">
      Inferred
    </span>
  );
}

function toWorkloadLine(draft: IntakeDraftLine): WorkloadLine {
  return {
    id: draft.id,
    name: draft.name,
    provider: draft.provider,
    modelId: draft.modelId,
    requestsPerMonth:
      draft.requestsPerMonthStr.trim() === ''
        ? Number.NaN
        : Number(draft.requestsPerMonthStr),
    avgInputTokens:
      draft.avgInputTokensStr.trim() === ''
        ? Number.NaN
        : Number(draft.avgInputTokensStr),
    avgOutputTokens:
      draft.avgOutputTokensStr.trim() === ''
        ? Number.NaN
        : Number(draft.avgOutputTokensStr),
    taskType: draft.taskType,
    qualityRequirement: draft.qualityRequirement,
    repeatedPrefixShare: draft.repeatedPrefixShare,
    deferrableShare: draft.deferrableShare,
  };
}

function getDraftLineErrors(draft: IntakeDraftLine): Record<string, string> {
  const parsed = workloadLineSchema.safeParse(toWorkloadLine(draft));
  if (parsed.success) return {};
  const errors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0] ?? 'line');
    if (!errors[key]) {
      errors[key] = issue.message;
    }
  }
  return errors;
}

export function PlainEnglishIntake({
  currentLineCount,
  onReplaceLines,
  onAppendLines,
}: PlainEnglishIntakeProps) {
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [fallbackError, setFallbackError] = useState<string | null>(null);
  const [draftBundle, setDraftBundle] = useState<IntakeDraftBundle | null>(
    null,
  );

  const trimmedLength = text.trim().length;
  const overLimit = trimmedLength > MAX_INTAKE_INPUT_CHARS;

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (trimmedLength === 0) {
      setFallbackError(
        'Enter a brief plain-English workload description above, or fill out the manual form below.',
      );
      return;
    }
    if (overLimit) {
      setFallbackError(
        `Please shorten your description to ${MAX_INTAKE_INPUT_CHARS} characters or fewer.`,
      );
      return;
    }

    setIsLoading(true);
    setFallbackError(null);
    setStatusMessage('Extracting structured workload fields...');

    try {
      const response = await fetch('/api/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });

      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          typeof payload === 'object' &&
          payload !== null &&
          'error' in payload &&
          typeof (payload as { error?: { message?: unknown } }).error
            ?.message === 'string'
            ? (payload as { error: { message: string } }).error.message
            : 'Plain-English extraction failed. Please continue using the manual form below.';
        setFallbackError(message);
        setStatusMessage(message);
        return;
      }

      if (
        typeof payload !== 'object' ||
        payload === null ||
        !('lines' in payload) ||
        !Array.isArray((payload as { lines?: unknown }).lines)
      ) {
        setFallbackError(
          'Received an unexpected response format. Please continue using the manual form below.',
        );
        return;
      }

      const rawData = payload as {
        lines: Array<
          WorkloadLine & {
            inferredFields?: string[];
            confidenceNote?: string;
          }
        >;
        summaryNote?: string;
      };

      const draftLines: IntakeDraftLine[] = rawData.lines.map((line) => ({
        ...line,
        inferredFields: Array.isArray(line.inferredFields)
          ? line.inferredFields
          : [],
        requestsPerMonthStr: String(line.requestsPerMonth),
        avgInputTokensStr: String(line.avgInputTokens),
        avgOutputTokensStr: String(line.avgOutputTokens),
      }));

      setDraftBundle({
        lines: draftLines,
        summaryNote: rawData.summaryNote,
      });
      setStatusMessage(
        `Extracted ${draftLines.length} draft workload line${draftLines.length === 1 ? '' : 's'}. Review and confirm before calculating.`,
      );
    } catch {
      const msg =
        'Network error reaching the AI intake endpoint. Please continue with the manual form below.';
      setFallbackError(msg);
      setStatusMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const updateDraftLine = (
    lineId: string,
    updater: (prev: IntakeDraftLine) => IntakeDraftLine,
  ) => {
    setDraftBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        lines: prev.lines.map((line) =>
          line.id === lineId ? updater(line) : line,
        ),
      };
    });
  };

  const validatedDraftLines: WorkloadLine[] | null = (() => {
    if (!draftBundle || draftBundle.lines.length === 0) return null;
    const result: WorkloadLine[] = [];
    for (const draft of draftBundle.lines) {
      const parsed = workloadLineSchema.safeParse(toWorkloadLine(draft));
      if (!parsed.success) return null;
      result.push(parsed.data);
    }
    return result;
  })();

  const remainingSlots = Math.max(0, 20 - currentLineCount);
  const appendExceedsMax =
    draftBundle !== null &&
    currentLineCount + draftBundle.lines.length > 20;

  return (
    <section
      aria-labelledby="plain-english-intake-heading"
      className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2
            id="plain-english-intake-heading"
            className="text-base font-semibold tracking-tight text-zinc-100"
          >
            Describe Your Workload in Plain English
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Optional AI intake · Extracted fields are staged for your review
            before any cost math runs
          </p>
        </div>
      </div>

      <form onSubmit={handleExtract} className="space-y-2.5">
        <div>
          <label htmlFor="plain-english-input" className="sr-only">
            Describe your workload in plain English
          </label>
          <textarea
            id="plain-english-input"
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={EXAMPLE_PLACEHOLDER}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs leading-relaxed text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => {
                setText(EXAMPLE_PLACEHOLDER);
                setFallbackError(null);
              }}
              className="text-zinc-400 underline decoration-zinc-700 underline-offset-2 transition hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              Use example prompt
            </button>
            <span
              className={`font-mono ${
                overLimit ? 'text-rose-400' : 'text-zinc-400'
              }`}
            >
              {text.length} / {MAX_INTAKE_INPUT_CHARS}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={isLoading || overLimit}
            className="rounded-lg bg-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            {isLoading ? 'Extracting...' : 'Extract Workload'}
          </button>

          <span aria-live="polite" className="sr-only">
            {statusMessage}
          </span>
          {!fallbackError && !isLoading && statusMessage && (
            <span className="text-xs text-zinc-400">{statusMessage}</span>
          )}
        </div>
      </form>

      {fallbackError && (
        <div
          role="alert"
          className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
        >
          {fallbackError}
        </div>
      )}

      {draftBundle && (
        <div
          aria-label="Review and edit extracted workload draft"
          className="space-y-3 rounded-xl border border-emerald-500/40 bg-zinc-950/90 p-3.5"
        >
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-800 pb-2.5">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Review &amp; Edit Draft ({draftBundle.lines.length} line
                {draftBundle.lines.length === 1 ? '' : 's'})
              </h3>
              <p className="mt-0.5 text-[11px] text-zinc-400">
                Totals will not update until you confirm Replace or Append.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDraftBundle(null);
                setStatusMessage('Draft discarded.');
              }}
              className="rounded border border-zinc-700 px-2 py-1 text-[11px] font-medium text-zinc-300 transition hover:border-zinc-500 hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              Discard Draft
            </button>
          </div>

          {draftBundle.summaryNote && (
            <p className="rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-1.5 text-[11px] text-zinc-300">
              {draftBundle.summaryNote}
            </p>
          )}

          <div className="space-y-3">
            {draftBundle.lines.map((draft, idx) => {
              const inferred = new Set(draft.inferredFields);
              const errors = getDraftLineErrors(draft);
              const providerModels = getModelsByProvider(draft.provider);

              return (
                <div
                  key={draft.id}
                  className="space-y-2.5 rounded-lg border border-zinc-800 bg-zinc-900/60 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-zinc-400">
                      Draft #{idx + 1}
                    </span>
                    {draft.confidenceNote && (
                      <span className="text-[11px] text-amber-300">
                        {draft.confidenceNote}
                      </span>
                    )}
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`draft-${draft.id}-name`}
                        className="mb-1 block text-[11px] font-medium text-zinc-300"
                      >
                        Name
                        <InferredBadge show={inferred.has('name')} />
                      </label>
                      <input
                        id={`draft-${draft.id}-name`}
                        type="text"
                        value={draft.name}
                        onChange={(e) =>
                          updateDraftLine(draft.id, (prev) => ({
                            ...prev,
                            name: e.target.value,
                          }))
                        }
                        className="w-full rounded border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                      />
                      {errors.name && (
                        <p className="mt-1 text-[11px] text-rose-400">
                          {errors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={`draft-${draft.id}-provider`}
                        className="mb-1 block text-[11px] font-medium text-zinc-300"
                      >
                        Provider
                        <InferredBadge show={inferred.has('provider')} />
                      </label>
                      <select
                        id={`draft-${draft.id}-provider`}
                        value={draft.provider}
                        onChange={(e) => {
                          const nextProvider = e.target.value as ProviderId;
                          const defaultModel =
                            getDefaultActiveModelForProvider(nextProvider);
                          updateDraftLine(draft.id, (prev) => ({
                            ...prev,
                            provider: nextProvider,
                            modelId: defaultModel,
                          }));
                        }}
                        className="w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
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
                        htmlFor={`draft-${draft.id}-model`}
                        className="mb-1 block text-[11px] font-medium text-zinc-300"
                      >
                        Model
                        <InferredBadge show={inferred.has('modelId')} />
                      </label>
                      <select
                        id={`draft-${draft.id}-model`}
                        value={draft.modelId}
                        onChange={(e) =>
                          updateDraftLine(draft.id, (prev) => ({
                            ...prev,
                            modelId: e.target.value,
                          }))
                        }
                        className="w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                      >
                        {providerModels.map((m) => (
                          <option key={m.id} value={m.id}>
                            {formatModelOptionLabel(m)}
                          </option>
                        ))}
                      </select>
                      {errors.modelId && (
                        <p className="mt-1 text-[11px] text-rose-400">
                          {errors.modelId}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={`draft-${draft.id}-task`}
                        className="mb-1 block text-[11px] font-medium text-zinc-300"
                      >
                        Task Type
                        <InferredBadge show={inferred.has('taskType')} />
                      </label>
                      <select
                        id={`draft-${draft.id}-task`}
                        value={draft.taskType}
                        onChange={(e) =>
                          updateDraftLine(draft.id, (prev) => ({
                            ...prev,
                            taskType: e.target.value as TaskType,
                          }))
                        }
                        className="w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                      >
                        {TASK_TYPE_OPTIONS.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`draft-${draft.id}-quality`}
                        className="mb-1 block text-[11px] font-medium text-zinc-300"
                      >
                        Quality Bar
                        <InferredBadge
                          show={inferred.has('qualityRequirement')}
                        />
                      </label>
                      <select
                        id={`draft-${draft.id}-quality`}
                        value={draft.qualityRequirement}
                        onChange={(e) =>
                          updateDraftLine(draft.id, (prev) => ({
                            ...prev,
                            qualityRequirement: e.target
                              .value as QualityRequirement,
                          }))
                        }
                        className="w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                      >
                        {QUALITY_OPTIONS.map((q) => (
                          <option key={q.value} value={q.value}>
                            {q.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <div>
                      <label
                        htmlFor={`draft-${draft.id}-requests`}
                        className="mb-1 block text-[11px] font-medium text-zinc-300"
                      >
                        Requests/mo
                        <InferredBadge
                          show={inferred.has('requestsPerMonth')}
                        />
                      </label>
                      <input
                        id={`draft-${draft.id}-requests`}
                        type="number"
                        inputMode="numeric"
                        value={draft.requestsPerMonthStr}
                        onChange={(e) =>
                          updateDraftLine(draft.id, (prev) => ({
                            ...prev,
                            requestsPerMonthStr: e.target.value,
                          }))
                        }
                        className="w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                      />
                      {errors.requestsPerMonth && (
                        <p className="mt-1 text-[11px] text-rose-400">
                          {errors.requestsPerMonth}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={`draft-${draft.id}-in-tokens`}
                        className="mb-1 block text-[11px] font-medium text-zinc-300"
                      >
                        Avg In Tokens
                        <InferredBadge show={inferred.has('avgInputTokens')} />
                      </label>
                      <input
                        id={`draft-${draft.id}-in-tokens`}
                        type="number"
                        inputMode="numeric"
                        value={draft.avgInputTokensStr}
                        onChange={(e) =>
                          updateDraftLine(draft.id, (prev) => ({
                            ...prev,
                            avgInputTokensStr: e.target.value,
                          }))
                        }
                        className="w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                      />
                      {errors.avgInputTokens && (
                        <p className="mt-1 text-[11px] text-rose-400">
                          {errors.avgInputTokens}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={`draft-${draft.id}-out-tokens`}
                        className="mb-1 block text-[11px] font-medium text-zinc-300"
                      >
                        Avg Out Tokens
                        <InferredBadge
                          show={inferred.has('avgOutputTokens')}
                        />
                      </label>
                      <input
                        id={`draft-${draft.id}-out-tokens`}
                        type="number"
                        inputMode="numeric"
                        value={draft.avgOutputTokensStr}
                        onChange={(e) =>
                          updateDraftLine(draft.id, (prev) => ({
                            ...prev,
                            avgOutputTokensStr: e.target.value,
                          }))
                        }
                        className="w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                      />
                      {errors.avgOutputTokens && (
                        <p className="mt-1 text-[11px] text-rose-400">
                          {errors.avgOutputTokens}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <div className="mb-1 flex items-center justify-between text-[11px]">
                        <label
                          htmlFor={`draft-${draft.id}-prefix`}
                          className="font-medium text-zinc-300"
                        >
                          Prefix Share
                          <InferredBadge
                            show={inferred.has('repeatedPrefixShare')}
                          />
                        </label>
                        <span className="font-mono text-emerald-400">
                          {Math.round(draft.repeatedPrefixShare * 100)}%
                        </span>
                      </div>
                      <input
                        id={`draft-${draft.id}-prefix`}
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={Math.round(draft.repeatedPrefixShare * 100)}
                        onChange={(e) =>
                          updateDraftLine(draft.id, (prev) => ({
                            ...prev,
                            repeatedPrefixShare: Number(e.target.value) / 100,
                          }))
                        }
                        className="h-2 w-full cursor-pointer accent-emerald-500"
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between text-[11px]">
                        <label
                          htmlFor={`draft-${draft.id}-defer`}
                          className="font-medium text-zinc-300"
                        >
                          Deferrable Share
                          <InferredBadge
                            show={inferred.has('deferrableShare')}
                          />
                        </label>
                        <span className="font-mono text-emerald-400">
                          {Math.round(draft.deferrableShare * 100)}%
                        </span>
                      </div>
                      <input
                        id={`draft-${draft.id}-defer`}
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={Math.round(draft.deferrableShare * 100)}
                        onChange={(e) =>
                          updateDraftLine(draft.id, (prev) => ({
                            ...prev,
                            deferrableShare: Number(e.target.value) / 100,
                          }))
                        }
                        className="h-2 w-full cursor-pointer accent-emerald-500"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {appendExceedsMax && (
            <p className="rounded border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
              Only {remainingSlots} line slot{remainingSlots === 1 ? '' : 's'}{' '}
              remaining (20 max). Delete lines below or use Replace Current
              Lines.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              disabled={validatedDraftLines === null}
              onClick={() => {
                if (!validatedDraftLines) return;
                onReplaceLines(validatedDraftLines);
                setDraftBundle(null);
                setStatusMessage('Applied draft workloads (replaced lines).');
              }}
              className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              Replace Current Lines
            </button>

            <button
              type="button"
              disabled={validatedDraftLines === null || appendExceedsMax}
              onClick={() => {
                if (!validatedDraftLines || appendExceedsMax) return;
                onAppendLines(validatedDraftLines);
                setDraftBundle(null);
                setStatusMessage('Appended draft workloads to calculator.');
              }}
              className="rounded-lg border border-emerald-500/50 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              Append to Current Lines ({remainingSlots} left)
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
