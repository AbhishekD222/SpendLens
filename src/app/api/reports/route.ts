import { NextResponse } from 'next/server';
import { analyzePortfolio } from '@/lib/costEngine';
import {
  generateReportId,
  insertReport,
  isDbConfigured,
  updateReportEmailStatus,
  type EmailDeliveryStatus,
} from '@/lib/db';
import { sendReportEmail } from '@/lib/email';
import { createReportRequestSchema } from '@/lib/reportSchemas';
import {
  extractClientIp,
  reportsRateLimiter,
  resolveShareOrigin,
} from '@/lib/routeHelpers';
import type { DisplayCurrencyConfig } from '@/lib/types';

const MAX_REPORT_BODY_BYTES = 65_536;

function errorResponse(
  status: number,
  code:
    | 'INVALID_JSON'
    | 'INVALID_INPUT'
    | 'RATE_LIMITED'
    | 'DB_DISABLED'
    | 'DB_ERROR',
  message: string,
  headers?: Record<string, string>,
) {
  return NextResponse.json({ error: { code, message } }, { status, headers });
}

export async function POST(request: Request) {
  const contentLength = request.headers.get('content-length');
  if (contentLength) {
    const parsedLen = Number(contentLength);
    if (Number.isFinite(parsedLen) && parsedLen > MAX_REPORT_BODY_BYTES) {
      return errorResponse(
        400,
        'INVALID_INPUT',
        'Request payload is too large.',
      );
    }
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return errorResponse(400, 'INVALID_JSON', 'Could not read request body.');
  }

  if (rawBody.length > MAX_REPORT_BODY_BYTES) {
    return errorResponse(400, 'INVALID_INPUT', 'Request payload is too large.');
  }

  let bodyJson: unknown;
  try {
    bodyJson = JSON.parse(rawBody);
  } catch {
    return errorResponse(400, 'INVALID_JSON', 'Invalid JSON request body.');
  }

  const parsed = createReportRequestSchema.safeParse(bodyJson);
  if (!parsed.success) {
    return errorResponse(
      400,
      'INVALID_INPUT',
      parsed.error.issues[0]?.message ?? 'Invalid report payload.',
    );
  }

  const clientIp = extractClientIp(request);
  const rateCheck = reportsRateLimiter.checkAndConsumeIpRateLimit(clientIp);
  if (!rateCheck.allowed) {
    return errorResponse(
      429,
      'RATE_LIMITED',
      `Too many save requests. Please wait ${rateCheck.retryAfterSeconds}s and try again.`,
      { 'Retry-After': String(rateCheck.retryAfterSeconds) },
    );
  }

  if (!isDbConfigured()) {
    return errorResponse(
      503,
      'DB_DISABLED',
      'Report saving is not configured on this server (DATABASE_URL missing).',
    );
  }

  const {
    workloads,
    currency,
    fxConfig,
    email,
    company,
    role,
    monthlySpendBand,
    wantsIntro,
  } = parsed.data;

  // Always recompute deterministically on the server; never trust client totals.
  const analysis = analyzePortfolio(workloads);
  const resolvedFxConfig: DisplayCurrencyConfig = fxConfig
    ? { ...fxConfig, currency }
    : { currency };

  const reportId = generateReportId();
  const origin = resolveShareOrigin(request);
  const shareUrl = new URL(`/r/${reportId}`, origin).toString();

  try {
    await insertReport({
      id: reportId,
      currency,
      fxConfig: resolvedFxConfig,
      workloads,
      analysis,
      monthlyBaselineUsd: analysis.currentMonthlyCost,
      monthlySavingsUsd: analysis.monthlySavings,
      email: email ?? null,
      company: company ?? null,
      role: role ?? null,
      monthlySpendBand: monthlySpendBand ?? null,
      wantsIntro,
      emailStatus: 'not_requested',
    });
  } catch (err) {
    const errRecord =
      typeof err === 'object' && err !== null
        ? (err as { code?: unknown; name?: unknown; message?: unknown })
        : null;
    console.error('[api/reports]', {
      code: typeof errRecord?.code === 'string' ? errRecord.code : null,
      name:
        typeof errRecord?.name === 'string' ? errRecord.name : 'UnknownError',
      message:
        typeof errRecord?.message === 'string'
          ? errRecord.message.slice(0, 200)
          : 'Insert failed',
    });
    return errorResponse(
      500,
      'DB_ERROR',
      'Could not save your report right now. Please try again shortly.',
    );
  }

  let emailStatus: EmailDeliveryStatus = 'not_requested';
  let emailNote: string | undefined;

  if (email) {
    const emailResult = await sendReportEmail({
      reportId,
      toEmail: email,
      shareUrl,
      monthlyBaselineUsd: analysis.currentMonthlyCost,
      monthlySavingsUsd: analysis.monthlySavings,
      currencyConfig: resolvedFxConfig,
    });
    emailStatus = emailResult.status;
    emailNote = emailResult.message;

    try {
      await updateReportEmailStatus(reportId, emailStatus);
    } catch (err) {
      const errRecord =
        typeof err === 'object' && err !== null
          ? (err as { code?: unknown; name?: unknown; message?: unknown })
          : null;
      console.error('[api/reports]', {
        code: typeof errRecord?.code === 'string' ? errRecord.code : null,
        name:
          typeof errRecord?.name === 'string'
            ? errRecord.name
            : 'UnknownError',
        message:
          typeof errRecord?.message === 'string'
            ? errRecord.message.slice(0, 200)
            : 'Email status update failed',
      });
    }
  }

  return NextResponse.json(
    {
      id: reportId,
      shareUrl,
      emailStatus,
      ...(emailNote ? { emailNote } : {}),
    },
    { status: 201 },
  );
}
