'use client';

import { useState } from 'react';
import { sanitizeCurrencyConfig } from '@/lib/currencyFormat';
import type { DisplayCurrencyConfig, WorkloadLine } from '@/lib/types';

export interface SavedReportSnapshot {
  id: string;
  shareUrl: string;
  emailStatus: 'not_requested' | 'sent' | 'sandbox_skipped' | 'failed';
  emailNote?: string;
  snapshotKey: string;
}

interface ShareReportPanelProps {
  workloads: WorkloadLine[];
  currencyConfig: DisplayCurrencyConfig;
  monthlySavingsUsd: number;
  snapshotKey: string;
  savedReport: SavedReportSnapshot | null;
  onReportSaved: (saved: SavedReportSnapshot) => void;
  wantsIntro: boolean;
  onWantsIntroChange: (next: boolean) => void;
  panelRef?: React.RefObject<HTMLElement | null>;
}

function formatEmailStatusMessage(
  status: SavedReportSnapshot['emailStatus'],
): string {
  switch (status) {
    case 'sent':
      return 'Report link emailed.';
    case 'sandbox_skipped':
      return 'Share link created! Email sending is currently in sandbox or unconfigured mode (custom sender domain required for external recipients). Use your link directly above.';
    case 'failed':
      return 'Share link created, though email delivery failed. Copy your link directly above.';
    case 'not_requested':
    default:
      return 'Shareable link created.';
  }
}

const SPEND_BAND_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'Select monthly LLM spend...' },
  { value: 'under_100', label: 'Under $100/mo' },
  { value: '100_1000', label: '$100–$1,000/mo' },
  { value: '1000_5000', label: '$1,000–$5,000/mo' },
  { value: '5000_25000', label: '$5,000–$25,000/mo' },
  { value: '25000_plus', label: '$25,000+/mo' },
];

export function ShareReportPanel({
  workloads,
  currencyConfig,
  monthlySavingsUsd,
  snapshotKey,
  savedReport,
  onReportSaved,
  wantsIntro,
  onWantsIntroChange,
  panelRef,
}: ShareReportPanelProps) {
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [monthlySpendBand, setMonthlySpendBand] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'blocked'>(
    'idle',
  );

  // Threshold strictly enforced in USD (>= $1,000/mo), never INR display value.
  const showMeterlineIntroOption = monthlySavingsUsd >= 1000;
  const isStaleSnapshot =
    savedReport !== null && savedReport.snapshotKey !== snapshotKey;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMessage(null);
    setCopyState('idle');

    const trimmedEmail = email.trim();
    const trimmedCompany = company.trim();
    const trimmedRole = role.trim();
    const safeFx = sanitizeCurrencyConfig(currencyConfig);

    try {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workloads,
          currency: safeFx.currency,
          fxConfig: safeFx,
          ...(trimmedEmail ? { email: trimmedEmail } : {}),
          ...(trimmedCompany ? { company: trimmedCompany } : {}),
          ...(trimmedRole ? { role: trimmedRole } : {}),
          ...(monthlySpendBand ? { monthlySpendBand } : {}),
          wantsIntro: showMeterlineIntroOption ? wantsIntro : false,
        }),
      });

      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const apiError =
          typeof payload === 'object' &&
          payload !== null &&
          'error' in payload &&
          typeof (payload as { error?: { message?: unknown } }).error
            ?.message === 'string'
            ? (payload as { error: { message: string } }).error.message
            : 'Could not save this report right now. Please try again.';
        setErrorMessage(apiError);
        return;
      }

      if (
        typeof payload !== 'object' ||
        payload === null ||
        !('id' in payload) ||
        !('shareUrl' in payload)
      ) {
        setErrorMessage('Received an unexpected response from /api/reports.');
        return;
      }

      const data = payload as {
        id: string;
        shareUrl: string;
        emailStatus?: SavedReportSnapshot['emailStatus'];
        emailNote?: string;
      };

      onReportSaved({
        id: data.id,
        shareUrl: data.shareUrl,
        emailStatus: data.emailStatus ?? 'not_requested',
        emailNote: data.emailNote,
        snapshotKey,
      });
    } catch {
      setErrorMessage(
        'Network error while saving your report. Please check your connection and try again.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyLink = async () => {
    if (!savedReport) return;
    try {
      if (
        typeof navigator === 'undefined' ||
        !navigator.clipboard ||
        typeof navigator.clipboard.writeText !== 'function'
      ) {
        setCopyState('blocked');
        return;
      }
      await navigator.clipboard.writeText(savedReport.shareUrl);
      setCopyState('copied');
    } catch {
      setCopyState('blocked');
    }
  };

  return (
    <section
      ref={panelRef}
      id="share-report-panel"
      aria-labelledby="share-report-heading"
      className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5"
    >
      <div>
        <h3
          id="share-report-heading"
          className="text-sm font-semibold tracking-tight text-zinc-100"
        >
          Save &amp; Share Audit Report
        </h3>
        <p className="mt-0.5 text-xs text-zinc-400">
          Generate an anonymous shareable{' '}
          <code className="font-mono text-zinc-300">/r/[id]</code> link, or
          optionally email a copy to your inbox.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="share-report-email"
              className="mb-1 block text-xs font-medium text-zinc-300"
            >
              Work email{' '}
              <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <input
              id="share-report-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label
              htmlFor="share-report-company"
              className="mb-1 block text-xs font-medium text-zinc-300"
            >
              Company{' '}
              <span className="font-normal text-zinc-400">
                (optional · private)
              </span>
            </label>
            <input
              id="share-report-company"
              type="text"
              maxLength={120}
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Acme Corp"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            <p className="mt-1 text-[11px] text-zinc-400">
              Not shown on public /r/[id] link
            </p>
          </div>

          <div>
            <label
              htmlFor="share-report-role"
              className="mb-1 block text-xs font-medium text-zinc-300"
            >
              Role{' '}
              <span className="font-normal text-zinc-400">
                (optional · private)
              </span>
            </label>
            <input
              id="share-report-role"
              type="text"
              maxLength={100}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Eng Lead / Founder"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            <p className="mt-1 text-[11px] text-zinc-400">
              Not shown on public /r/[id] link
            </p>
          </div>

          <div>
            <label
              htmlFor="share-report-spend-band"
              className="mb-1 block text-xs font-medium text-zinc-300"
            >
              Monthly LLM spend{' '}
              <span className="font-normal text-zinc-400">
                (optional · private)
              </span>
            </label>
            <select
              id="share-report-spend-band"
              value={monthlySpendBand}
              onChange={(e) => setMonthlySpendBand(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              {SPEND_BAND_OPTIONS.map((option) => (
                <option key={option.value || 'empty'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-zinc-400">
              Not shown on public /r/[id] link
            </p>
          </div>
        </div>

        {showMeterlineIntroOption && (
          <div className="flex items-center gap-2">
            <input
              id="share-report-wants-intro"
              type="checkbox"
              checked={wantsIntro}
              onChange={(e) => onWantsIntroChange(e.target.checked)}
              className="h-4 w-4 rounded border-zinc-600 bg-zinc-950 accent-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            />
            <label
              htmlFor="share-report-wants-intro"
              className="text-xs text-zinc-200"
            >
              I&apos;d like a Meterline intro (qualifies for 20% committed
              capacity tier)
            </label>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            {isSaving
              ? 'Saving...'
              : email.trim()
                ? 'Save & Email Shareable Link'
                : 'Save & Get Shareable Link'}
          </button>

          <span aria-live="polite" className="sr-only">
            {isSaving
              ? 'Saving audit report...'
              : errorMessage ??
                (savedReport
                  ? formatEmailStatusMessage(savedReport.emailStatus)
                  : '')}
          </span>
        </div>
      </form>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
        >
          {errorMessage}
        </div>
      )}

      {savedReport && (
        <div className="space-y-2.5 rounded-xl border border-emerald-500/40 bg-zinc-950/90 p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-emerald-300">
              {formatEmailStatusMessage(savedReport.emailStatus)}
            </span>
            {isStaleSnapshot && (
              <span className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-200">
                Workloads/currency changed since save — click Save again to
                update link
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label htmlFor="saved-share-url" className="sr-only">
              Shareable report URL
            </label>
            <input
              id="saved-share-url"
              type="text"
              readOnly
              value={savedReport.shareUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 font-mono text-[11px] text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-500 hover:text-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                {copyState === 'copied' ? 'Copied!' : 'Copy Link'}
              </button>
              <a
                href={savedReport.shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-emerald-500/50 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                Open Report
              </a>
            </div>
          </div>

          {copyState === 'blocked' && (
            <p className="text-[11px] text-amber-300">
              Clipboard access was blocked by the browser — please copy the link
              directly from the box above.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
