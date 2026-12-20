import { Resend } from 'resend';
import { convertUsdAmount } from './costEngine';
import { PRICING_LAST_CHECKED } from './pricingCatalog';
import type { EmailDeliveryStatus } from './db';
import type { DisplayCurrencyConfig } from './types';

export interface SendReportEmailInput {
  reportId: string;
  toEmail: string;
  shareUrl: string;
  monthlyBaselineUsd: number;
  monthlySavingsUsd: number;
  currencyConfig: DisplayCurrencyConfig;
}

export interface SendReportEmailResult {
  status: EmailDeliveryStatus;
  reason?: 'MISSING_API_KEY' | 'DOMAIN_UNVERIFIED' | 'RESEND_ERROR' | 'NETWORK_ERROR';
  message: string;
  messageId?: string;
}

export interface ResendLikeClient {
  emails: {
    send: (
      payload: {
        from: string;
        to: string[];
        subject: string;
        html: string;
        text: string;
      },
      options?: { idempotencyKey?: string },
    ) => Promise<{
      data: { id: string } | null;
      error: {
        message?: string;
        name?: string;
        statusCode?: number | null;
      } | null;
    }>;
  };
}

function formatAmount(
  usd: number,
  config: DisplayCurrencyConfig,
): string {
  const converted = convertUsdAmount(usd, config);
  if (config.currency === 'INR') {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(converted);
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(converted);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isDomainRestrictionError(error: {
  statusCode?: number | null;
  name?: string;
  message?: string;
}): boolean {
  if (error.statusCode === 403) {
    return true;
  }
  const msg = (error.message ?? '').toLowerCase();
  return (
    msg.includes('verify a domain') ||
    msg.includes('testing emails') ||
    msg.includes('domain is not verified') ||
    msg.includes('only send testing emails to your own email')
  );
}

export async function sendReportEmail(
  input: SendReportEmailInput,
  options?: {
    apiKey?: string;
    fromAddress?: string;
    client?: ResendLikeClient;
  },
): Promise<SendReportEmailResult> {
  const apiKey = options?.apiKey ?? process.env.RESEND_API_KEY?.trim();
  if (!apiKey && !options?.client) {
    return {
      status: 'sandbox_skipped',
      reason: 'MISSING_API_KEY',
      message:
        'Email delivery skipped (RESEND_API_KEY not configured). Your shareable report link is ready.',
    };
  }

  const from =
    options?.fromAddress ??
    (process.env.EMAIL_FROM?.trim() || 'onboarding@resend.dev');

  const baselineFormatted = formatAmount(
    input.monthlyBaselineUsd,
    input.currencyConfig,
  );
  const savingsFormatted = formatAmount(
    input.monthlySavingsUsd,
    input.currencyConfig,
  );

  const subject = `Your SpendLens LLM Cost Audit (${savingsFormatted}/mo modeled savings)`;

  const text = [
    'SpendLens LLM Cost Audit Summary',
    '',
    `Current Monthly Baseline: ${baselineFormatted}/mo`,
    `Modeled Monthly Savings: ${savingsFormatted}/mo`,
    `Shareable Report Link: ${input.shareUrl}`,
    '',
    `Disclaimer: Savings estimates are deterministic calculations based on published provider pricing checked ${PRICING_LAST_CHECKED}.`,
  ].join('\n');

  const safeUrl = escapeHtml(input.shareUrl);
  const safeBaseline = escapeHtml(baselineFormatted);
  const safeSavings = escapeHtml(savingsFormatted);
  const safeChecked = escapeHtml(PRICING_LAST_CHECKED);

  const html = [
    '<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#18181b;">',
    '<h2 style="margin:0 0 12px;font-size:20px;">SpendLens LLM Cost Audit</h2>',
    `<p style="margin:0 0 8px;"><strong>Current Monthly Baseline:</strong> ${safeBaseline}/mo</p>`,
    `<p style="margin:0 0 16px;"><strong>Modeled Monthly Savings:</strong> ${safeSavings}/mo</p>`,
    `<p style="margin:0 0 20px;"><a href="${safeUrl}" style="display:inline-block;background:#10b981;color:#09090b;font-weight:600;text-decoration:none;padding:10px 16px;border-radius:8px;">Open Shareable Report</a></p>`,
    `<p style="margin:0 0 8px;font-size:13px;color:#52525b;">Direct link: <a href="${safeUrl}">${safeUrl}</a></p>`,
    `<p style="margin:16px 0 0;font-size:12px;color:#71717a;">Disclaimer: Estimates are deterministic calculations based on published provider pricing checked ${safeChecked}.</p>`,
    '</div>',
  ].join('');

  try {
    const client: ResendLikeClient =
      options?.client ?? (new Resend(apiKey) as unknown as ResendLikeClient);

    const { data, error } = await client.emails.send(
      {
        from,
        to: [input.toEmail],
        subject,
        html,
        text,
      },
      { idempotencyKey: `report/${input.reportId}` },
    );

    if (error) {
      if (isDomainRestrictionError(error)) {
        return {
          status: 'sandbox_skipped',
          reason: 'DOMAIN_UNVERIFIED',
          message:
            'Resend sandbox/domain verification restricted sending to this recipient; your report is saved and ready via the share link.',
        };
      }
      return {
        status: 'failed',
        reason: 'RESEND_ERROR',
        message:
          'Could not deliver the email right now, but your shareable report link is saved.',
      };
    }

    return {
      status: 'sent',
      message: 'Report summary emailed.',
      messageId: data?.id,
    };
  } catch {
    return {
      status: 'failed',
      reason: 'NETWORK_ERROR',
      message:
        'Email service error occurred, but your shareable report link is saved.',
    };
  }
}
