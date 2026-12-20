'use client';

import { useRef, useState } from 'react';
import {
  DEFAULT_FOREX_MARKUP_PCT,
  DEFAULT_GST_ON_MARKUP_PCT,
  formatMoneyFromUsd,
  sanitizeCurrencyConfig,
} from '@/lib/currencyFormat';
import {
  DEEPSEEK_OFF_PEAK_NOTE_IST,
  DEFAULT_USD_INR_RATE,
  PRICING_LAST_CHECKED,
} from '@/lib/pricingCatalog';
import {
  EFFORT_STYLES,
  TIER_LABELS,
  buildRecommendationReason,
  getLineEffort,
  lineInvolvesDeepSeek,
} from '@/lib/reportPresentation';
import type {
  DisplayCurrencyConfig,
  PortfolioAnalysis,
  WarningFlag,
  WorkloadLine,
} from '@/lib/types';
import {
  ShareReportPanel,
  type SavedReportSnapshot,
} from './ShareReportPanel';
import { WaterfallBreakdown } from './WaterfallBreakdown';

interface ResultsDashboardProps {
  workloads: WorkloadLine[];
  portfolio: PortfolioAnalysis;
  linesById: ReadonlyMap<string, WorkloadLine>;
  currencyConfig: DisplayCurrencyConfig;
  onChangeCurrencyConfig: (next: DisplayCurrencyConfig) => void;
  hasInvalidDrafts: boolean;
}

function WarningBadge({ warning }: { warning: WarningFlag }) {
  const styles =
    warning.severity === 'warning'
      ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
      : 'border-sky-500/40 bg-sky-500/10 text-sky-200';
  return (
    <div className={`rounded-lg border px-2.5 py-1.5 text-xs ${styles}`}>
      {warning.message}
    </div>
  );
}

export function ResultsDashboard({
  workloads,
  portfolio,
  linesById,
  currencyConfig,
  onChangeCurrencyConfig,
  hasInvalidDrafts,
}: ResultsDashboardProps) {
  const [fxOpen, setFxOpen] = useState(false);
  const [fxDrafts, setFxDrafts] = useState<{
    usdInrRate?: string;
    forexMarkupPct?: string;
    gstOnMarkupPct?: string;
  }>({});
  const [expandedLineIds, setExpandedLineIds] = useState<
    Record<string, boolean>
  >({});
  const [savedReport, setSavedReport] = useState<SavedReportSnapshot | null>(
    null,
  );
  const [wantsIntro, setWantsIntro] = useState(false);
  const [alertEmail, setAlertEmail] = useState('');
  const [alertSubmitting, setAlertSubmitting] = useState(false);
  const [alertFeedback, setAlertFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const sharePanelRef = useRef<HTMLElement | null>(null);

  const snapshotKey = JSON.stringify({
    workloads,
    currencyConfig: sanitizeCurrencyConfig(currencyConfig),
  });

  const currentSavedReportId =
    savedReport && savedReport.snapshotKey === snapshotKey
      ? savedReport.id
      : undefined;

  const handlePriceAlertSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = alertEmail.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setAlertFeedback({
        type: 'error',
        message: 'Please enter a valid email address.',
      });
      return;
    }

    setAlertSubmitting(true);
    setAlertFeedback(null);

    try {
      const response = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmed,
          ...(currentSavedReportId ? { reportId: currentSavedReportId } : {}),
          monthlyBaselineUsd: portfolio.currentMonthlyCost,
        }),
      });

      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const msg =
          typeof payload === 'object' &&
          payload !== null &&
          'error' in payload &&
          typeof (payload as { error?: { message?: unknown } }).error
            ?.message === 'string'
            ? (payload as { error: { message: string } }).error.message
            : 'Could not subscribe to price-drop alerts right now.';
        setAlertFeedback({ type: 'error', message: msg });
        return;
      }

      const alreadySubscribed =
        typeof payload === 'object' &&
        payload !== null &&
        'alreadySubscribed' in payload &&
        (payload as { alreadySubscribed?: unknown }).alreadySubscribed === true;

      setAlertFeedback({
        type: 'success',
        message: alreadySubscribed
          ? 'You are already subscribed to price-drop alerts for this stack.'
          : 'Subscribed! We will notify you if provider rates drop for these models.',
      });
    } catch {
      setAlertFeedback({
        type: 'error',
        message: 'Network error subscribing to price-drop alerts.',
      });
    } finally {
      setAlertSubmitting(false);
    }
  };

  const toggleExpanded = (lineId: string) => {
    setExpandedLineIds((prev) => ({
      ...prev,
      [lineId]: !(prev[lineId] ?? true),
    }));
  };

  const rateValue =
    fxDrafts.usdInrRate ??
    String(currencyConfig.usdInrRate ?? DEFAULT_USD_INR_RATE);
  const markupValue =
    fxDrafts.forexMarkupPct ??
    String(currencyConfig.forexMarkupPct ?? DEFAULT_FOREX_MARKUP_PCT);
  const gstValue =
    fxDrafts.gstOnMarkupPct ??
    String(currencyConfig.gstOnMarkupPct ?? DEFAULT_GST_ON_MARKUP_PCT);

  const rateNum = Number(rateValue);
  const rateError =
    rateValue.trim() === '' || !Number.isFinite(rateNum) || rateNum <= 0
      ? `Enter a positive rate (using ${DEFAULT_USD_INR_RATE} fallback).`
      : null;

  const markupNum = Number(markupValue);
  const markupError =
    markupValue.trim() === '' ||
    !Number.isFinite(markupNum) ||
    markupNum < 0 ||
    markupNum > 100
      ? `Enter 0–100% (using ${DEFAULT_FOREX_MARKUP_PCT}% fallback).`
      : null;

  const gstNum = Number(gstValue);
  const gstError =
    gstValue.trim() === '' ||
    !Number.isFinite(gstNum) ||
    gstNum < 0 ||
    gstNum > 100
      ? `Enter 0–100% (using ${DEFAULT_GST_ON_MARKUP_PCT}% fallback).`
      : null;

  const savingsPct =
    portfolio.currentMonthlyCost > 0
      ? (portfolio.monthlySavings / portfolio.currentMonthlyCost) * 100
      : 0;

  return (
    <section
      aria-labelledby="results-dashboard-heading"
      className="space-y-5"
    >
      {/* Header Controls */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="results-dashboard-heading"
              className="text-base font-semibold tracking-tight text-zinc-100"
            >
              Optimization Analysis
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              100% deterministic TypeScript · Zero LLM calls in cost math
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-zinc-700 bg-zinc-950 px-2.5 py-1 font-mono text-[11px] text-zinc-300">
              Pricing checked: {PRICING_LAST_CHECKED}
            </span>

            <div
              className="inline-flex rounded-lg border border-zinc-700 bg-zinc-950 p-0.5"
              role="group"
              aria-label="Display currency"
            >
              <button
                type="button"
                onClick={() =>
                  onChangeCurrencyConfig({
                    ...currencyConfig,
                    currency: 'USD',
                  })
                }
                aria-pressed={currencyConfig.currency === 'USD'}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                  currencyConfig.currency === 'USD'
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'text-zinc-300 hover:text-zinc-100'
                }`}
              >
                USD
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeCurrencyConfig({
                    ...currencyConfig,
                    currency: 'INR',
                  })
                }
                aria-pressed={currencyConfig.currency === 'INR'}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                  currencyConfig.currency === 'INR'
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'text-zinc-300 hover:text-zinc-100'
                }`}
              >
                INR
              </button>
            </div>

            <button
              type="button"
              onClick={() => setFxOpen((prev) => !prev)}
              aria-expanded={fxOpen}
              aria-controls="fx-settings-panel"
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-zinc-500 hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              FX Settings
            </button>
          </div>
        </div>

        {fxOpen && (
          <div
            id="fx-settings-panel"
            className="mt-4 grid gap-3 border-t border-zinc-800 pt-4 sm:grid-cols-3"
          >
            <div>
              <label
                htmlFor="fx-usd-inr-rate"
                className="mb-1 block text-xs font-medium text-zinc-300"
              >
                USD / INR Rate
              </label>
              <input
                id="fx-usd-inr-rate"
                type="number"
                inputMode="decimal"
                step="0.01"
                value={rateValue}
                onChange={(e) => {
                  const raw = e.target.value;
                  const num = Number(raw);
                  if (raw.trim() !== '' && Number.isFinite(num) && num > 0) {
                    setFxDrafts((prev) => {
                      const next = { ...prev };
                      delete next.usdInrRate;
                      return next;
                    });
                    onChangeCurrencyConfig({
                      ...currencyConfig,
                      usdInrRate: num,
                    });
                  } else {
                    setFxDrafts((prev) => ({ ...prev, usdInrRate: raw }));
                  }
                }}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
              {rateError && (
                <p className="mt-1 text-[11px] text-amber-400">{rateError}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="fx-markup-pct"
                className="mb-1 block text-xs font-medium text-zinc-300"
              >
                Forex Markup (%)
              </label>
              <input
                id="fx-markup-pct"
                type="number"
                inputMode="decimal"
                step="0.1"
                value={markupValue}
                onChange={(e) => {
                  const raw = e.target.value;
                  const num = Number(raw);
                  if (
                    raw.trim() !== '' &&
                    Number.isFinite(num) &&
                    num >= 0 &&
                    num <= 100
                  ) {
                    setFxDrafts((prev) => {
                      const next = { ...prev };
                      delete next.forexMarkupPct;
                      return next;
                    });
                    onChangeCurrencyConfig({
                      ...currencyConfig,
                      forexMarkupPct: num,
                    });
                  } else {
                    setFxDrafts((prev) => ({ ...prev, forexMarkupPct: raw }));
                  }
                }}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
              {markupError && (
                <p className="mt-1 text-[11px] text-amber-400">{markupError}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="fx-gst-pct"
                className="mb-1 block text-xs font-medium text-zinc-300"
              >
                GST on Markup (%)
              </label>
              <input
                id="fx-gst-pct"
                type="number"
                inputMode="decimal"
                step="1"
                value={gstValue}
                onChange={(e) => {
                  const raw = e.target.value;
                  const num = Number(raw);
                  if (
                    raw.trim() !== '' &&
                    Number.isFinite(num) &&
                    num >= 0 &&
                    num <= 100
                  ) {
                    setFxDrafts((prev) => {
                      const next = { ...prev };
                      delete next.gstOnMarkupPct;
                      return next;
                    });
                    onChangeCurrencyConfig({
                      ...currencyConfig,
                      gstOnMarkupPct: num,
                    });
                  } else {
                    setFxDrafts((prev) => ({ ...prev, gstOnMarkupPct: raw }));
                  }
                }}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
              {gstError && (
                <p className="mt-1 text-[11px] text-amber-400">{gstError}</p>
              )}
            </div>
          </div>
        )}

        {hasInvalidDrafts && (
          <p
            role="status"
            className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200"
          >
            Fix highlighted fields to refresh totals — showing last valid
            portfolio snapshot.
          </p>
        )}
      </div>

      {/* 5 Summary KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <p className="text-xs text-zinc-400">Current Monthly Spend</p>
          <p className="mt-1 font-mono text-xl font-semibold text-zinc-100">
            {formatMoneyFromUsd(portfolio.currentMonthlyCost, currencyConfig)}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <p className="text-xs text-zinc-400">Self-Serve Optimized (1–4)</p>
          <p className="mt-1 font-mono text-xl font-semibold text-zinc-100">
            {formatMoneyFromUsd(
              portfolio.selfServeOptimizedMonthlyCost,
              currencyConfig,
            )}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <p className="text-xs text-zinc-400">
            With Meterline Committed 20% (5)
          </p>
          <p className="mt-1 font-mono text-xl font-semibold text-emerald-400">
            {formatMoneyFromUsd(portfolio.optimizedMonthlyCost, currencyConfig)}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 sm:col-span-1 lg:col-span-2">
          <p className="text-xs text-emerald-300">Net Monthly Savings</p>
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <p className="font-mono text-2xl font-bold text-emerald-400">
              {formatMoneyFromUsd(portfolio.monthlySavings, currencyConfig)}
            </p>
            <span className="font-mono text-xs text-emerald-300/90">
              ({savingsPct.toFixed(1)}% off)
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4">
          <p className="text-xs text-emerald-300">Annualized Savings</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-400">
            {formatMoneyFromUsd(portfolio.annualSavings, currencyConfig)}
          </p>
        </div>
      </div>

      {/* 5-Step Savings Waterfall */}
      <WaterfallBreakdown
        portfolio={portfolio}
        currencyConfig={currencyConfig}
      />

      {/* Post-Results Conditional CTA / Already-Efficient State */}
      {portfolio.showMeterlineCta && (
        <section
          aria-labelledby="meterline-cta-heading"
          className="rounded-xl border border-emerald-500/40 bg-gradient-to-br from-emerald-950/40 to-zinc-900/80 p-4 sm:p-5"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <h3
                id="meterline-cta-heading"
                className="text-sm font-semibold text-emerald-300"
              >
                Unlock the 20% Committed Capacity Tier with Meterline
              </h3>
              <p className="text-xs leading-relaxed text-zinc-300">
                Your workload qualifies for{' '}
                <span className="font-mono font-semibold text-emerald-300">
                  {formatMoneyFromUsd(
                    portfolio.leverTotals.committed,
                    currencyConfig,
                  )}
                  /mo
                </span>{' '}
                in additional Step 5 committed capacity savings on top of
                self-serve optimizations.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setWantsIntro(true);
                sharePanelRef.current?.scrollIntoView({ behavior: 'smooth' });
                const emailInput = document.getElementById(
                  'share-report-email',
                ) as HTMLInputElement | null;
                emailInput?.focus();
              }}
              className="shrink-0 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              Book a call with Meterline
            </button>
          </div>
        </section>
      )}

      {portfolio.isAlreadyEfficient && (
        <section
          aria-labelledby="already-efficient-heading"
          className="space-y-3 rounded-xl border border-zinc-700 bg-zinc-900/80 p-4 sm:p-5"
        >
          <div className="space-y-1">
            <h3
              id="already-efficient-heading"
              className="text-sm font-semibold text-zinc-100"
            >
              Already efficient — don&apos;t bother switching
            </h3>
            <p className="text-xs leading-relaxed text-zinc-400">
              Total modeled savings are under $50/mo, so SpendLens won&apos;t
              invent migration work. Want an alert if provider rates drop for
              these models?
            </p>
          </div>

          <form
            onSubmit={handlePriceAlertSubmit}
            className="flex flex-col gap-2 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <label
                htmlFor="price-drop-alert-email"
                className="mb-1 block text-xs font-medium text-zinc-300"
              >
                Email for price-drop alerts
              </label>
              <input
                id="price-drop-alert-email"
                type="email"
                required
                value={alertEmail}
                onChange={(e) => setAlertEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <button
              type="submit"
              disabled={alertSubmitting}
              className="shrink-0 rounded-lg border border-zinc-600 bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:border-zinc-400 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              {alertSubmitting
                ? 'Subscribing...'
                : 'Tell me when prices drop for my stack'}
            </button>
          </form>

          <span aria-live="polite" className="sr-only">
            {alertFeedback?.message ?? ''}
          </span>

          {alertFeedback && (
            <p
              role={alertFeedback.type === 'error' ? 'alert' : 'status'}
              className={`rounded-lg border px-3 py-2 text-xs ${
                alertFeedback.type === 'error'
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              }`}
            >
              {alertFeedback.message}
            </p>
          )}
        </section>
      )}

      {/* Save & Share / Email Report Panel */}
      <ShareReportPanel
        panelRef={sharePanelRef}
        workloads={workloads}
        currencyConfig={currencyConfig}
        monthlySavingsUsd={portfolio.monthlySavings}
        snapshotKey={snapshotKey}
        savedReport={savedReport}
        onReportSaved={setSavedReport}
        wantsIntro={wantsIntro}
        onWantsIntroChange={setWantsIntro}
      />

      {/* Portfolio-Wide Warnings Summary */}
      {portfolio.warnings.length > 0 && (
        <div className="space-y-2" aria-label="Portfolio warnings">
          {portfolio.warnings.map((warning) => (
            <WarningBadge
              key={`${warning.code}:${warning.modelId}`}
              warning={warning}
            />
          ))}
        </div>
      )}

      {/* Per-Line Expandable Breakdown Cards */}
      <section aria-labelledby="per-line-heading" className="space-y-3">
        <h3
          id="per-line-heading"
          className="text-sm font-semibold tracking-tight text-zinc-100"
        >
          Per-Workload Breakdown
        </h3>

        {portfolio.lines.map((analysis) => {
          const isExpanded = expandedLineIds[analysis.lineId] ?? true;
          const panelId = `line-panel-${analysis.lineId}`;
          const sourceLine = linesById.get(analysis.lineId);
          const effort = getLineEffort(analysis);
          const reason = buildRecommendationReason(analysis, sourceLine);
          const showDeepSeekIst = lineInvolvesDeepSeek(analysis);
          const inputDominates =
            analysis.inputMonthlyCost > analysis.outputMonthlyCost;
          const outputDominates =
            analysis.outputMonthlyCost > analysis.inputMonthlyCost;

          return (
            <article
              key={analysis.lineId}
              className="rounded-xl border border-zinc-800 bg-zinc-900/60"
            >
              <button
                type="button"
                onClick={() => toggleExpanded(analysis.lineId)}
                aria-expanded={isExpanded}
                aria-controls={panelId}
                className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-left transition hover:bg-zinc-900/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-zinc-100">
                      {analysis.lineName}
                    </span>
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase ${EFFORT_STYLES[effort]}`}
                    >
                      {effort} effort
                    </span>
                  </div>
                  <p className="font-mono text-xs text-zinc-400">
                    {analysis.currentModelName} →{' '}
                    <span className="text-emerald-400">
                      {analysis.targetModelName}
                    </span>
                    {analysis.routerModelName && (
                      <span className="text-teal-300">
                        {' '}
                        (+ {Math.round(analysis.routedShare * 100)}% routed to{' '}
                        {analysis.routerModelName})
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-4 font-mono text-xs">
                  <div className="text-right">
                    <div className="text-zinc-400">
                      {formatMoneyFromUsd(
                        analysis.currentMonthlyCost,
                        currencyConfig,
                      )}{' '}
                      →{' '}
                      <span className="font-semibold text-emerald-400">
                        {formatMoneyFromUsd(
                          analysis.optimizedMonthlyCost,
                          currencyConfig,
                        )}
                      </span>
                    </div>
                    <div className="text-[11px] text-emerald-300">
                      Saves{' '}
                      {formatMoneyFromUsd(
                        analysis.monthlySavings,
                        currencyConfig,
                      )}
                      /mo
                    </div>
                  </div>
                  <span className="text-zinc-400" aria-hidden="true">
                    {isExpanded ? '▾' : '▸'}
                  </span>
                </div>
              </button>

              {isExpanded && (
                <div
                  id={panelId}
                  className="space-y-4 border-t border-zinc-800 p-4 text-xs"
                >
                  {/* One-sentence recommendation reason */}
                  <p className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-zinc-200">
                    {reason}
                  </p>

                  {/* Input vs Output cost split & Cache breakeven */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-zinc-300">
                          Input vs. Output Cost Split
                        </span>
                        <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                          {inputDominates
                            ? 'Input dominates'
                            : outputDominates
                              ? 'Output dominates'
                              : 'Balanced'}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between font-mono text-zinc-400">
                        <span>
                          Input:{' '}
                          <strong className="text-zinc-100">
                            {formatMoneyFromUsd(
                              analysis.inputMonthlyCost,
                              currencyConfig,
                            )}
                          </strong>
                        </span>
                        <span>
                          Output:{' '}
                          <strong className="text-zinc-100">
                            {formatMoneyFromUsd(
                              analysis.outputMonthlyCost,
                              currencyConfig,
                            )}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
                      <span className="font-medium text-zinc-300">
                        Cache-Write Breakeven Hit Rate
                      </span>
                      <p className="mt-1.5 font-mono text-zinc-100">
                        {analysis.cacheBreakeven.minHitRate === null
                          ? 'N/A (not published)'
                          : `${(analysis.cacheBreakeven.minHitRate * 100).toFixed(1)}% min hit rate`}
                      </p>
                      <p className="mt-0.5 text-[11px] text-zinc-400">
                        {analysis.cacheBreakeven.note}
                      </p>
                    </div>
                  </div>

                  {/* Line-level Warnings & DeepSeek IST Off-Peak Note */}
                  {(analysis.warnings.length > 0 || showDeepSeekIst) && (
                    <div className="space-y-2">
                      {analysis.warnings.map((warning) => (
                        <WarningBadge
                          key={`${warning.code}:${warning.modelId}`}
                          warning={warning}
                        />
                      ))}
                      {showDeepSeekIst && (
                        <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1.5 text-xs text-cyan-200">
                          DeepSeek schedule: {DEEPSEEK_OFF_PEAK_NOTE_IST}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Top 3 Eligible Options */}
                  <div>
                    <p className="mb-2 font-medium text-zinc-300">
                      Top 3 Eligible Models (Self-Serve Monthly Cost)
                    </p>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      {analysis.topThreeOptions.map((opt, optIdx) => (
                        <div
                          key={opt.modelId}
                          className={`rounded-lg border p-3 ${
                            optIdx === 0
                              ? 'border-emerald-500/50 bg-emerald-950/15'
                              : 'border-zinc-800 bg-zinc-950/60'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-zinc-100">
                              {opt.displayName}
                            </span>
                            <span className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-[10px] text-zinc-300">
                              {TIER_LABELS[opt.qualityTier]}
                            </span>
                          </div>
                          <p className="mt-1 font-mono text-sm font-semibold text-emerald-400">
                            {formatMoneyFromUsd(
                              opt.selfServeMonthlyCostUsd,
                              currencyConfig,
                            )}
                            <span className="text-[11px] font-normal text-zinc-400">
                              /mo
                            </span>
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-zinc-400">
                            {opt.priceSummary}
                          </p>
                          <p className="mt-1.5 text-[11px] leading-snug text-zinc-300">
                            {opt.tradeOff}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </section>
    </section>
  );
}
