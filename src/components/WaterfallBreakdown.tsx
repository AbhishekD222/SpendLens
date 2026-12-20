'use client';

import { ROUTING_EASY_SHARE_BY_TASK } from '@/lib/costEngine';
import { formatMoneyFromUsd } from '@/lib/currencyFormat';
import type {
  DisplayCurrencyConfig,
  EffortLevel,
  OptimizationLeverId,
  PortfolioAnalysis,
  TaskType,
} from '@/lib/types';

interface WaterfallBreakdownProps {
  portfolio: PortfolioAnalysis;
  currencyConfig: DisplayCurrencyConfig;
}

const LEVER_META: {
  id: OptimizationLeverId;
  step: string;
  label: string;
  barClass: string;
  defaultEffort: EffortLevel;
}[] = [
  {
    id: 'downgrade',
    step: 'Step 1',
    label: 'Model Downgrade',
    barClass: 'bg-emerald-500',
    defaultEffort: 'low',
  },
  {
    id: 'routing',
    step: 'Step 2',
    label: 'Smart Routing',
    barClass: 'bg-teal-400',
    defaultEffort: 'medium',
  },
  {
    id: 'caching',
    step: 'Step 3',
    label: 'Prompt Caching',
    barClass: 'bg-cyan-400',
    defaultEffort: 'low',
  },
  {
    id: 'batch',
    step: 'Step 4',
    label: 'Batch / Off-Peak',
    barClass: 'bg-sky-400',
    defaultEffort: 'high',
  },
  {
    id: 'committed',
    step: 'Step 5',
    label: 'Committed Capacity (20%)',
    barClass: 'bg-violet-400',
    defaultEffort: 'low',
  },
];

const EFFORT_BADGE_STYLES: Record<EffortLevel, string> = {
  low: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  medium: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  high: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
};

const TASK_LABELS: Record<TaskType, string> = {
  chat: 'Chat',
  'classification/extraction': 'Classification / Extraction',
  summarisation: 'Summarisation',
  'RAG/Q&A': 'RAG / Q&A',
  'code generation': 'Code Generation',
  'agentic/multi-step': 'Agentic / Multi-Step',
};

export function WaterfallBreakdown({
  portfolio,
  currencyConfig,
}: WaterfallBreakdownProps) {
  const { currentMonthlyCost, leverTotals, leverOrderExplanation } = portfolio;

  const batchEffort: EffortLevel = portfolio.lines.some(
    (line) =>
      line.levers.batch.applied && line.levers.batch.effort === 'high',
  )
    ? 'high'
    : portfolio.lines.some((line) => line.levers.batch.applied)
      ? 'medium'
      : 'high';

  return (
    <section
      aria-labelledby="waterfall-heading"
      className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3
            id="waterfall-heading"
            className="text-sm font-semibold tracking-tight text-zinc-100"
          >
            5-Step Non-Overlapping Savings Waterfall
          </h3>
          <p className="mt-0.5 text-xs text-zinc-400">
            Each lever compounds strictly on the spend remaining from the prior
            step.
          </p>
        </div>
        <span className="font-mono text-xs text-zinc-400">
          Baseline: {formatMoneyFromUsd(currentMonthlyCost, currencyConfig)}/mo
        </span>
      </div>

      <div className="space-y-3">
        {LEVER_META.map((meta) => {
          const amountUsd = leverTotals[meta.id];
          const pct =
            currentMonthlyCost > 0
              ? Math.min(
                  100,
                  Math.max(0, (amountUsd / currentMonthlyCost) * 100),
                )
              : 0;
          const effort = meta.id === 'batch' ? batchEffort : meta.defaultEffort;

          return (
            <div key={meta.id} className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-zinc-400">
                    {meta.step}
                  </span>
                  <span className="font-medium text-zinc-200">
                    {meta.label}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase ${EFFORT_BADGE_STYLES[effort]}`}
                  >
                    {effort} effort
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono">
                  <span className="text-zinc-400">{pct.toFixed(1)}%</span>
                  <span className="font-semibold text-zinc-100">
                    -{formatMoneyFromUsd(amountUsd, currencyConfig)}
                  </span>
                </div>
              </div>
              <div
                className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-950"
                role="progressbar"
                aria-label={`${meta.label} savings percentage`}
                aria-valuenow={Math.round(pct)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${meta.barClass}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-lg border border-zinc-800 bg-zinc-950/80 p-3 text-xs text-zinc-300">
        <p className="font-semibold text-zinc-100">
          Why these steps are ordered &amp; never double-counted
        </p>
        <p className="mt-1 text-zinc-400">
          Committed capacity is modeled as a flat 20% discount off remaining
          self-serve spend after Steps 1–4 rather than original list price, so
          total savings always equal the exact sum of the 5 bars.
        </p>
        <ul className="mt-2 space-y-1 text-zinc-400">
          {leverOrderExplanation.map((explanation) => (
            <li key={explanation}>{explanation}</li>
          ))}
        </ul>

        <div className="mt-3 border-t border-zinc-800 pt-2.5">
          <p className="font-medium text-zinc-200">
            Assumed Smart Routing split by task (Steps 2, skipped on
            &ldquo;Must stay frontier&rdquo;):
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-400">
            Routine/boilerplate turns (greetings, simple JSON extraction, short
            summaries, factoid lookups) route to the cheapest active small model
            for that task.
          </p>
          <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {(Object.keys(ROUTING_EASY_SHARE_BY_TASK) as TaskType[]).map(
              (task) => (
                <div
                  key={task}
                  className="flex items-center justify-between rounded border border-zinc-800 bg-zinc-900/70 px-2 py-1 text-[11px]"
                >
                  <span className="truncate text-zinc-300">
                    {TASK_LABELS[task]}
                  </span>
                  <span className="ml-2 font-mono text-teal-300">
                    {Math.round(ROUTING_EASY_SHARE_BY_TASK[task] * 100)}%
                  </span>
                </div>
              ),
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
