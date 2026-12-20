import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { WaterfallBreakdown } from '@/components/WaterfallBreakdown';
import {
  formatMoneyFromUsd,
  sanitizeCurrencyConfig,
} from '@/lib/currencyFormat';
import {
  DEEPSEEK_OFF_PEAK_NOTE_IST,
  PRICING_LAST_CHECKED,
} from '@/lib/pricingCatalog';
import {
  EFFORT_STYLES,
  buildRecommendationReason,
  getConfiguredAppOrigin,
  getLineEffort,
  lineInvolvesDeepSeek,
} from '@/lib/reportPresentation';
import type { DisplayCurrencyConfig } from '@/lib/types';
import { loadPublicReport } from './reportLoader';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const result = await loadPublicReport(id);
  const appOrigin = getConfiguredAppOrigin();
  const canonicalUrl = appOrigin ? `${appOrigin}/r/${id}` : undefined;

  if (result.status !== 'ok') {
    return {
      title: 'Saved Audit Report — SpendLens',
      description:
        'Deterministic LLM API cost audit and 5-step savings waterfall by SpendLens.',
      openGraph: {
        type: 'website',
        ...(canonicalUrl ? { url: canonicalUrl } : {}),
        title: 'SpendLens LLM Cost Audit',
        description:
          'Deterministic LLM API cost audit and 5-step savings waterfall.',
      },
      twitter: {
        card: 'summary_large_image',
      },
    };
  }

  const { report } = result;
  const displayConfig: DisplayCurrencyConfig = sanitizeCurrencyConfig(
    report.fxConfig ?? { currency: report.currency },
  );
  const savingsLabel = formatMoneyFromUsd(
    report.monthlySavingsUsd,
    displayConfig,
  );
  const baselineLabel = formatMoneyFromUsd(
    report.monthlyBaselineUsd,
    displayConfig,
  );

  const title = `Save ${savingsLabel}/mo — SpendLens LLM Cost Audit`;
  const description = `Deterministic audit across ${report.workloads.length} workload${report.workloads.length === 1 ? '' : 's'} (baseline ${baselineLabel}/mo) with a 5-step non-overlapping savings waterfall.`;

  return {
    title,
    description,
    openGraph: {
      type: 'website',
      ...(canonicalUrl ? { url: canonicalUrl } : {}),
      title,
      description,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

async function ReportContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await loadPublicReport(id);

  if (result.status === 'invalid' || result.status === 'not_found') {
    notFound();
  }

  if (result.status === 'db_disabled' || result.status === 'db_error') {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-6 text-center">
          <span className="inline-flex h-6 items-center rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2 font-mono text-[11px] font-semibold text-emerald-400">
            SpendLens
          </span>
          <h1 className="mt-4 text-xl font-semibold text-zinc-100">
            {result.status === 'db_disabled'
              ? 'Saved Reports Unavailable'
              : 'Could Not Load Report'}
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            {result.status === 'db_disabled'
              ? 'Database persistence is not configured on this deployment.'
              : 'A temporary database error prevented loading this audit report. Please try again shortly.'}
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              Run Your Own Audit
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { report } = result;
  const displayConfig: DisplayCurrencyConfig = sanitizeCurrencyConfig(
    report.fxConfig ?? { currency: report.currency },
  );
  const { analysis } = report;
  const workloadsById = new Map(
    report.workloads.map((line) => [line.id, line]),
  );

  const createdDate = new Date(report.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

  const savingsPct =
    analysis.currentMonthlyCost > 0
      ? (analysis.monthlySavings / analysis.currentMonthlyCost) * 100
      : 0;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-6 items-center rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2 font-mono text-[11px] font-semibold text-emerald-400">
              SpendLens
            </span>
            <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 font-mono text-[11px] text-zinc-300">
              Saved Audit · {createdDate}
            </span>
            <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 font-mono text-[11px] text-zinc-300">
              {displayConfig.currency}
            </span>
          </div>
          <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
            LLM Cost Audit Report
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Read-only deterministic audit across {report.workloads.length}{' '}
            workload{report.workloads.length === 1 ? '' : 's'} · Pricing checked{' '}
            {analysis.pricingLastChecked || PRICING_LAST_CHECKED}
          </p>
        </div>

        <Link
          href="/"
          className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
        >
          Run Your Own Audit
        </Link>
      </header>

      {/* Headline KPI Summary */}
      <section
        aria-label="Audit savings summary"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <p className="text-xs text-zinc-400">Baseline Monthly Spend</p>
          <p className="mt-1 font-mono text-xl font-semibold text-zinc-100">
            {formatMoneyFromUsd(analysis.currentMonthlyCost, displayConfig)}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <p className="text-xs text-zinc-400">Self-Serve Optimized (1–4)</p>
          <p className="mt-1 font-mono text-xl font-semibold text-zinc-100">
            {formatMoneyFromUsd(
              analysis.selfServeOptimizedMonthlyCost,
              displayConfig,
            )}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <p className="text-xs text-zinc-400">
            With Committed 20% (Step 5)
          </p>
          <p className="mt-1 font-mono text-xl font-semibold text-emerald-400">
            {formatMoneyFromUsd(analysis.optimizedMonthlyCost, displayConfig)}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4">
          <p className="text-xs text-emerald-300">Modeled Monthly Savings</p>
          <p className="mt-1 font-mono text-xl font-bold text-emerald-400">
            {formatMoneyFromUsd(analysis.monthlySavings, displayConfig)}
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-emerald-300/90">
            {savingsPct.toFixed(1)}% off ·{' '}
            {formatMoneyFromUsd(analysis.annualSavings, displayConfig)}/yr
          </p>
        </div>
      </section>

      {/* Reusable 5-Step Savings Waterfall */}
      <WaterfallBreakdown
        portfolio={analysis}
        currencyConfig={displayConfig}
      />

      {/* Per-Workload Read-Only Breakdown */}
      <section aria-labelledby="shared-lines-heading" className="space-y-3">
        <h2
          id="shared-lines-heading"
          className="text-sm font-semibold tracking-tight text-zinc-100"
        >
          Per-Workload Recommendations
        </h2>

        {analysis.lines.map((lineAnalysis) => {
          const sourceLine = workloadsById.get(lineAnalysis.lineId);
          const effort = getLineEffort(lineAnalysis);
          const reason = buildRecommendationReason(lineAnalysis, sourceLine);
          const showDeepSeekIst = lineInvolvesDeepSeek(lineAnalysis);

          return (
            <article
              key={lineAnalysis.lineId}
              className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-zinc-100">
                      {lineAnalysis.lineName}
                    </h3>
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase ${EFFORT_STYLES[effort]}`}
                    >
                      {effort} effort
                    </span>
                  </div>
                  <p className="font-mono text-xs text-zinc-400">
                    {lineAnalysis.currentModelName} →{' '}
                    <span className="text-emerald-400">
                      {lineAnalysis.targetModelName}
                    </span>
                    {lineAnalysis.routerModelName && (
                      <span className="text-teal-300">
                        {' '}
                        (+ {Math.round(lineAnalysis.routedShare * 100)}% routed
                        to {lineAnalysis.routerModelName})
                      </span>
                    )}
                  </p>
                </div>

                <div className="text-right font-mono text-xs">
                  <div className="text-zinc-400">
                    {formatMoneyFromUsd(
                      lineAnalysis.currentMonthlyCost,
                      displayConfig,
                    )}{' '}
                    →{' '}
                    <span className="font-semibold text-emerald-400">
                      {formatMoneyFromUsd(
                        lineAnalysis.optimizedMonthlyCost,
                        displayConfig,
                      )}
                    </span>
                  </div>
                  <div className="text-[11px] text-emerald-300">
                    Saves{' '}
                    {formatMoneyFromUsd(
                      lineAnalysis.monthlySavings,
                      displayConfig,
                    )}
                    /mo
                  </div>
                </div>
              </div>

              <p className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-xs text-zinc-200">
                {reason}
              </p>

              {(lineAnalysis.warnings.length > 0 || showDeepSeekIst) && (
                <div className="space-y-1.5">
                  {lineAnalysis.warnings.map((warning) => (
                    <div
                      key={`${warning.code}:${warning.modelId}`}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs ${
                        warning.severity === 'warning'
                          ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                          : 'border-sky-500/40 bg-sky-500/10 text-sky-200'
                      }`}
                    >
                      {warning.message}
                    </div>
                  ))}
                  {showDeepSeekIst && (
                    <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1.5 text-xs text-cyan-200">
                      DeepSeek schedule: {DEEPSEEK_OFF_PEAK_NOTE_IST}
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-800 pt-5 text-xs text-zinc-400">
        <p>
          Estimates based on verified published pricing; see{' '}
          <code className="font-mono text-zinc-300">PRICING_SOURCES.md</code>{' '}
          for assumptions.
        </p>
        <Link
          href="/"
          className="rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-1.5 font-medium text-zinc-200 transition hover:border-zinc-500 hover:text-zinc-50"
        >
          Run Your Own Audit →
        </Link>
      </footer>
    </div>
  );
}

export default function SharedReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="flex-1 bg-zinc-950 text-zinc-100">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6 text-sm text-zinc-400">
              Loading saved audit report...
            </div>
          </div>
        }
      >
        <ReportContent params={params} />
      </Suspense>
    </main>
  );
}
