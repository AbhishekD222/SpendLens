import { NextResponse } from 'next/server';
import { insertPriceDropAlert, isDbConfigured } from '@/lib/db';
import { priceDropAlertSchema } from '@/lib/reportSchemas';
import { alertsRateLimiter, extractClientIp } from '@/lib/routeHelpers';

const MAX_ALERT_BODY_BYTES = 16_384;

function errorResponse(
  status: number,
  code:
    | 'INVALID_JSON'
    | 'INVALID_INPUT'
    | 'RATE_LIMITED'
    | 'DB_DISABLED'
    | 'REPORT_NOT_FOUND'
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
    if (Number.isFinite(parsedLen) && parsedLen > MAX_ALERT_BODY_BYTES) {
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

  if (rawBody.length > MAX_ALERT_BODY_BYTES) {
    return errorResponse(400, 'INVALID_INPUT', 'Request payload is too large.');
  }

  let bodyJson: unknown;
  try {
    bodyJson = JSON.parse(rawBody);
  } catch {
    return errorResponse(400, 'INVALID_JSON', 'Invalid JSON request body.');
  }

  const parsed = priceDropAlertSchema.safeParse(bodyJson);
  if (!parsed.success) {
    return errorResponse(
      400,
      'INVALID_INPUT',
      parsed.error.issues[0]?.message ?? 'Invalid price-drop alert payload.',
    );
  }

  const clientIp = extractClientIp(request);
  const rateCheck = alertsRateLimiter.checkAndConsumeIpRateLimit(clientIp);
  if (!rateCheck.allowed) {
    return errorResponse(
      429,
      'RATE_LIMITED',
      `Too many alert requests. Please wait ${rateCheck.retryAfterSeconds}s and try again.`,
      { 'Retry-After': String(rateCheck.retryAfterSeconds) },
    );
  }

  if (!isDbConfigured()) {
    return errorResponse(
      503,
      'DB_DISABLED',
      'Price-drop alerts are not configured on this server (DATABASE_URL missing).',
    );
  }

  const { email, reportId, monthlyBaselineUsd, notes } = parsed.data;

  try {
    const result = await insertPriceDropAlert({
      email,
      reportId: reportId ?? null,
      monthlyBaselineUsd: monthlyBaselineUsd ?? null,
      notes: notes ?? null,
    });

    if (!result.ok) {
      return errorResponse(
        404,
        'REPORT_NOT_FOUND',
        'Referenced report does not exist.',
      );
    }

    return NextResponse.json(
      { ok: true, alreadySubscribed: result.alreadySubscribed },
      { status: result.alreadySubscribed ? 200 : 201 },
    );
  } catch (err) {
    const errRecord =
      typeof err === 'object' && err !== null
        ? (err as { code?: unknown; name?: unknown; message?: unknown })
        : null;
    console.error('[api/alerts]', {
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
      'Could not save price-drop alert right now. Please try again shortly.',
    );
  }
}
