'use client';

import { useMemo, useState } from 'react';
import { analyzePortfolio } from '@/lib/costEngine';
import { WORKLOAD_PRESETS } from '@/lib/presets';
import { workloadLineSchema } from '@/lib/schemas';
import { useWorkloads } from '@/lib/useWorkloads';
import type { WorkloadLine } from '@/lib/types';
import { PlainEnglishIntake } from './PlainEnglishIntake';
import { ResultsDashboard } from './ResultsDashboard';
import {
  WorkloadEditor,
  type DraftFieldKey,
  type LineDraftOverrides,
} from './WorkloadEditor';

function buildDraftId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `line-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `line-${Date.now()}`;
}

function parseDraftNumber(raw: string): number {
  const trimmed = raw.trim();
  return trimmed === '' ? Number.NaN : Number(trimmed);
}

function omitLineOverride(
  prev: LineDraftOverrides,
  lineId: string,
): LineDraftOverrides {
  if (!(lineId in prev)) return prev;
  return Object.fromEntries(
    Object.entries(prev).filter(([key]) => key !== lineId),
  );
}

export function SpendLensCalculator() {
  const {
    lines,
    setLines,
    currencyConfig,
    setCurrencyConfig,
    resetToDefault,
  } = useWorkloads();

  const [draftOverrides, setDraftOverrides] = useState<LineDraftOverrides>({});

  const hasInvalidDrafts = Object.values(draftOverrides).some(
    (lineOverrides) =>
      lineOverrides !== undefined && Object.keys(lineOverrides).length > 0,
  );

  const portfolio = useMemo(() => analyzePortfolio(lines), [lines]);

  const linesById = useMemo(
    () => new Map(lines.map((line) => [line.id, line])),
    [lines],
  );

  const handleUpdateLine = (
    lineId: string,
    nextCandidate: WorkloadLine,
    draftPatch?: Partial<Record<DraftFieldKey, string>>,
  ) => {
    const existingOverrides = draftOverrides[lineId] ?? {};
    const mergedOverrides = draftPatch
      ? { ...existingOverrides, ...draftPatch }
      : existingOverrides;

    const fullCandidate: WorkloadLine = {
      ...nextCandidate,
      name:
        mergedOverrides.name !== undefined && draftPatch?.name === undefined
          ? mergedOverrides.name
          : nextCandidate.name,
      requestsPerMonth:
        mergedOverrides.requestsPerMonth !== undefined &&
          draftPatch?.requestsPerMonth === undefined
          ? parseDraftNumber(mergedOverrides.requestsPerMonth)
          : nextCandidate.requestsPerMonth,
      avgInputTokens:
        mergedOverrides.avgInputTokens !== undefined &&
          draftPatch?.avgInputTokens === undefined
          ? parseDraftNumber(mergedOverrides.avgInputTokens)
          : nextCandidate.avgInputTokens,
      avgOutputTokens:
        mergedOverrides.avgOutputTokens !== undefined &&
          draftPatch?.avgOutputTokens === undefined
          ? parseDraftNumber(mergedOverrides.avgOutputTokens)
          : nextCandidate.avgOutputTokens,
    };

    const parsed = workloadLineSchema.safeParse(fullCandidate);
    if (parsed.success) {
      const validatedLine: WorkloadLine = {
        ...fullCandidate,
        ...parsed.data,
        id: lineId,
      };
      setDraftOverrides((prev) => omitLineOverride(prev, lineId));
      setLines(
        lines.map((item) => (item.id === lineId ? validatedLine : item)),
      );
      return;
    }

    // Store raw draft fields so invalid/cleared inputs stay editable without cursor snap or NaN totals
    if (draftPatch) {
      setDraftOverrides((prev) => ({
        ...prev,
        [lineId]: { ...prev[lineId], ...draftPatch },
      }));
      return;
    }

    // Non-draft fields (selects/sliders) can always persist if the rest of the base line is valid
    const baseValid = workloadLineSchema.safeParse(nextCandidate);
    if (baseValid.success) {
      const validatedBase: WorkloadLine = {
        ...nextCandidate,
        ...baseValid.data,
        id: lineId,
      };
      setLines(
        lines.map((item) => (item.id === lineId ? validatedBase : item)),
      );
    }
  };

  const handleAddLine = () => {
    if (lines.length >= 20) return;
    const newLine: WorkloadLine = {
      id: buildDraftId(),
      name: `Workload ${lines.length + 1}`,
      provider: 'openai',
      modelId: 'gpt-6.2-sol',
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 300,
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      repeatedPrefixShare: 0.4,
      deferrableShare: 0.2,
    };
    setLines([...lines, newLine]);
  };

  const handleDuplicateLine = (lineId: string) => {
    if (lines.length >= 20) return;
    const target = lines.find((line) => line.id === lineId);
    if (!target) return;
    const duplicate: WorkloadLine = {
      ...target,
      id: buildDraftId(),
      name: `${target.name} (Copy)`,
    };
    setLines([...lines, duplicate]);
  };

  const handleDeleteLine = (lineId: string) => {
    if (lines.length <= 1) return;
    setDraftOverrides((prev) => omitLineOverride(prev, lineId));
    setLines(lines.filter((line) => line.id !== lineId));
  };

  const handleLoadPreset = (presetId: string) => {
    const preset = WORKLOAD_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    setDraftOverrides({});
    setLines(preset.lines.map((line) => ({ ...line })));
  };

  const handleResetToSample = () => {
    setDraftOverrides({});
    resetToDefault();
  };

  const handleReplaceFromIntake = (nextLines: WorkloadLine[]) => {
    setDraftOverrides({});
    setLines(nextLines.slice(0, 20));
  };

  const handleAppendFromIntake = (nextLines: WorkloadLine[]) => {
    if (lines.length + nextLines.length > 20) return;
    setLines([...lines, ...nextLines]);
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <header className="mb-6 flex flex-col gap-2 border-b border-zinc-800 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-6 items-center rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2 font-mono text-[11px] font-semibold text-emerald-400">
              SpendLens
            </span>
            <span className="text-xs text-zinc-400">
              by Meterline · Deterministic LLM Cost Optimizer
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
            Audit Your LLM API Spend
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-400">
            Compare 25 models across 6 providers using verified benchmarks and a
            strict 5-step non-overlapping waterfall.
          </p>
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <PlainEnglishIntake
            currentLineCount={lines.length}
            onReplaceLines={handleReplaceFromIntake}
            onAppendLines={handleAppendFromIntake}
          />
          <WorkloadEditor
            lines={lines}
            draftOverrides={draftOverrides}
            onUpdateLine={handleUpdateLine}
            onAddLine={handleAddLine}
            onDuplicateLine={handleDuplicateLine}
            onDeleteLine={handleDeleteLine}
            onLoadPreset={handleLoadPreset}
            onResetToSample={handleResetToSample}
          />
        </div>

        <div className="lg:col-span-7">
          <ResultsDashboard
            workloads={lines}
            portfolio={portfolio}
            linesById={linesById}
            currencyConfig={currencyConfig}
            onChangeCurrencyConfig={setCurrencyConfig}
            hasInvalidDrafts={hasInvalidDrafts}
          />
        </div>
      </div>
    </div>
  );
}