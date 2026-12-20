import { ImageResponse } from 'next/og';
import {
  formatOgMoneyFromUsd,
  sanitizeCurrencyConfig,
} from '@/lib/currencyFormat';
import type { DisplayCurrencyConfig } from '@/lib/types';
import { loadPublicReport } from './reportLoader';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'SpendLens LLM Cost Audit Summary';

function renderFallbackImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#09090b',
          color: '#f4f4f5',
          padding: '64px',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div
            style={{
              display: 'flex',
              padding: '8px 16px',
              borderRadius: '8px',
              border: '1px solid rgba(16, 185, 129, 0.45)',
              backgroundColor: 'rgba(16, 185, 129, 0.12)',
              color: '#34d399',
              fontSize: '22px',
              fontWeight: 700,
            }}
          >
            SpendLens
          </div>
          <div style={{ display: 'flex', color: '#a1a1aa', fontSize: '20px' }}>
            by Meterline
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              display: 'flex',
              fontSize: '58px',
              fontWeight: 700,
              color: '#fafafa',
              lineHeight: 1.15,
            }}
          >
            Deterministic LLM Cost Audit
          </div>
          <div style={{ display: 'flex', fontSize: '28px', color: '#a1a1aa' }}>
            25 models · 6 providers · 5-step non-overlapping savings waterfall
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid #27272a',
            paddingTop: '24px',
            color: '#71717a',
            fontSize: '22px',
          }}
        >
          <div style={{ display: 'flex' }}>spendlens</div>
          <div style={{ display: 'flex' }}>Zero-LLM deterministic math</div>
        </div>
      </div>
    ),
    { ...size },
  );
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await loadPublicReport(id);

  if (result.status !== 'ok') {
    return renderFallbackImage();
  }

  const { report } = result;
  const displayConfig: DisplayCurrencyConfig = sanitizeCurrencyConfig(
    report.fxConfig ?? { currency: report.currency },
  );
  const { analysis } = report;

  const monthlySavingsStr = formatOgMoneyFromUsd(
    analysis.monthlySavings,
    displayConfig,
  );
  const annualSavingsStr = formatOgMoneyFromUsd(
    analysis.annualSavings,
    displayConfig,
  );
  const baselineStr = formatOgMoneyFromUsd(
    analysis.currentMonthlyCost,
    displayConfig,
  );
  const optimizedStr = formatOgMoneyFromUsd(
    analysis.optimizedMonthlyCost,
    displayConfig,
  );
  const pctOff =
    analysis.currentMonthlyCost > 0
      ? Math.round((analysis.monthlySavings / analysis.currentMonthlyCost) * 100)
      : 0;
  const workloadLabel = `${report.workloads.length} workload${report.workloads.length === 1 ? '' : 's'} audited`;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#09090b',
          color: '#f4f4f5',
          padding: '60px',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                display: 'flex',
                padding: '8px 16px',
                borderRadius: '8px',
                border: '1px solid rgba(16, 185, 129, 0.45)',
                backgroundColor: 'rgba(16, 185, 129, 0.12)',
                color: '#34d399',
                fontSize: '22px',
                fontWeight: 700,
              }}
            >
              SpendLens
            </div>
            <div style={{ display: 'flex', color: '#a1a1aa', fontSize: '20px' }}>
              LLM Cost Audit
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              padding: '8px 16px',
              borderRadius: '999px',
              border: '1px solid #27272a',
              backgroundColor: '#18181b',
              color: '#d4d4d8',
              fontSize: '20px',
            }}
          >
            {workloadLabel}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div
            style={{
              display: 'flex',
              fontSize: '64px',
              fontWeight: 700,
              color: '#34d399',
              lineHeight: 1.1,
            }}
          >
            Save {monthlySavingsStr}/mo
          </div>
          <div style={{ display: 'flex', fontSize: '28px', color: '#d4d4d8' }}>
            {pctOff}% modeled reduction ({annualSavingsStr}/yr annualized)
          </div>
        </div>

        <div style={{ display: 'flex', gap: '24px' }}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              flex: 1,
              padding: '22px 26px',
              borderRadius: '12px',
              border: '1px solid #27272a',
              backgroundColor: '#18181b',
              gap: '6px',
            }}
          >
            <div style={{ display: 'flex', color: '#a1a1aa', fontSize: '18px' }}>
              Baseline Monthly Spend
            </div>
            <div
              style={{
                display: 'flex',
                color: '#fafafa',
                fontSize: '34px',
                fontWeight: 700,
              }}
            >
              {baselineStr}/mo
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              flex: 1,
              padding: '22px 26px',
              borderRadius: '12px',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              backgroundColor: 'rgba(6, 78, 59, 0.25)',
              gap: '6px',
            }}
          >
            <div style={{ display: 'flex', color: '#6ee7b7', fontSize: '18px' }}>
              Optimized Monthly Spend
            </div>
            <div
              style={{
                display: 'flex',
                color: '#34d399',
                fontSize: '34px',
                fontWeight: 700,
              }}
            >
              {optimizedStr}/mo
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid #27272a',
            paddingTop: '20px',
            color: '#71717a',
            fontSize: '20px',
          }}
        >
          <div style={{ display: 'flex' }}>spendlens</div>
          <div style={{ display: 'flex' }}>5-step non-overlapping waterfall</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
