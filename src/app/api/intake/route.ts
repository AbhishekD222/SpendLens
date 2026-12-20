import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';
import {
  validateIntakeInput,
  type TokenUsageForReconcile,
} from '@/lib/intakeGuard';
import {
  SpendCapPersistenceError,
  checkPersistentIpRateLimit,
  reconcilePersistentSpendReservation,
  releasePersistentSpendReservation,
  reservePersistentDailySpend,
} from '@/lib/persistentIntakeGuard';
import {
  INTAKE_RESPONSE_JSON_SCHEMA,
  INTAKE_SYSTEM_PROMPT,
} from '@/lib/intakePrompt';
import { intakeResponseSchema } from '@/lib/schemas';

const MAX_REQUEST_BODY_BYTES = 16_384;
const REQUEST_TIMEOUT_MS = 12_000;

function extractClientIp(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const firstHop = forwardedFor.split(',')[0]?.trim();
    if (firstHop) return firstHop;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown';
}

function buildUniqueDraftLineId(index: number): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `ai-${crypto.randomUUID().slice(0, 8)}-${index + 1}`;
  }
  return `ai-${Date.now()}-${index + 1}`;
}

function errorResponse(
  status: number,
  code:
    | 'INVALID_JSON'
    | 'INVALID_INPUT'
    | 'AI_DISABLED'
    | 'RATE_LIMITED'
    | 'DAILY_CAP_REACHED'
    | 'AI_TIMEOUT'
    | 'AI_UNAVAILABLE'
    | 'INVALID_AI_OUTPUT',
  message: string,
  headers?: Record<string, string>,
) {
  return NextResponse.json({ error: { code, message } }, { status, headers });
}

export async function POST(request: Request) {
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const parsedLength = Number(contentLengthHeader);
    if (Number.isFinite(parsedLength) && parsedLength > MAX_REQUEST_BODY_BYTES) {
      return errorResponse(
        400,
        'INVALID_INPUT',
        'Request payload is too large. Please shorten your description and try again.',
      );
    }
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return errorResponse(
      400,
      'INVALID_JSON',
      'Could not read request body. Please use the manual form below.',
    );
  }

  if (rawBody.length > MAX_REQUEST_BODY_BYTES) {
    return errorResponse(
      400,
      'INVALID_INPUT',
      'Request payload is too large. Please shorten your description and try again.',
    );
  }

  let bodyJson: unknown;
  try {
    bodyJson = JSON.parse(rawBody);
  } catch {
    return errorResponse(
      400,
      'INVALID_JSON',
      'Invalid JSON request body. Please continue using the manual form below.',
    );
  }

  const rawText =
    typeof bodyJson === 'object' && bodyJson !== null && 'text' in bodyJson
      ? (bodyJson as { text?: unknown }).text
      : undefined;

  // Check 2: Validate input text length before checking API key or limits
  const inputValidation = validateIntakeInput(rawText);
  if (!inputValidation.valid) {
    return errorResponse(
      400,
      'INVALID_INPUT',
      inputValidation.error ?? 'Invalid workload description.',
    );
  }

  // Check 3: Missing API key check
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return errorResponse(
      503,
      'AI_DISABLED',
      'Plain-English AI extraction is not configured on this server. Please enter your workload in the manual form below.',
    );
  }

  // Check 4: Per-IP rate limit check (Postgres-backed when DATABASE_URL is configured)
  const clientIp = extractClientIp(request);
  let rateCheck;
  try {
    rateCheck = await checkPersistentIpRateLimit(clientIp);
  } catch (err) {
    if (err instanceof SpendCapPersistenceError) {
      return errorResponse(
        503,
        'AI_UNAVAILABLE',
        'AI intake safety checks are temporarily unavailable. Please continue with the manual form below.',
      );
    }
    throw err;
  }

  if (!rateCheck.allowed) {
    return errorResponse(
      429,
      'RATE_LIMITED',
      `Too many AI extraction requests (${rateCheck.reason} limit). Please wait ${rateCheck.retryAfterSeconds}s or use the manual form below.`,
      { 'Retry-After': String(rateCheck.retryAfterSeconds) },
    );
  }

  // Check 5: Global daily $5.00 UTC spend cap reservation (fail-closed if DB unavailable)
  let reservationBundle;
  try {
    reservationBundle = await reservePersistentDailySpend();
  } catch (err) {
    if (err instanceof SpendCapPersistenceError) {
      return errorResponse(
        503,
        'AI_UNAVAILABLE',
        'AI intake spend-cap check is temporarily unavailable. Please continue with the manual form below.',
      );
    }
    throw err;
  }

  if (
    !reservationBundle.result.allowed ||
    !reservationBundle.handle
  ) {
    return errorResponse(
      429,
      'DAILY_CAP_REACHED',
      'Daily AI intake budget ($5.00/day) has been reached. Please continue with the manual form below.',
    );
  }

  const reservationHandle = reservationBundle.handle;

  const modelName =
    process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';

  let dispatched = false;
  let reconciledUsage: TokenUsageForReconcile | null = null;
  const abortController = new AbortController();
  let timedOut = false;
  const timeoutHandle = setTimeout(() => {
    timedOut = true;
    abortController.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    const ai = new GoogleGenAI({ apiKey });

    dispatched = true;
    const interaction = await ai.interactions.create(
      {
        model: modelName,
        input: inputValidation.trimmed,
        store: false,
        system_instruction: INTAKE_SYSTEM_PROMPT,
        generation_config: {
          max_output_tokens: 2048,
          thinking_level: 'minimal',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: INTAKE_RESPONSE_JSON_SCHEMA,
        },
      },
      {
        timeout_ms: REQUEST_TIMEOUT_MS,
        retries: {
          strategy: 'attempt-count-backoff',
          maxRetries: 1,
          backoff: {
            initialInterval: 300,
            maxInterval: 1000,
            exponent: 2,
            maxElapsedTime: 2500,
          },
        },
        signal: abortController.signal,
      },
    );

    if (interaction.usage) {
      reconciledUsage = {
        inputTokens:
          interaction.usage.total_input_tokens ??
          interaction.usage.initial_input_tokens,
        outputTokens: interaction.usage.total_output_tokens,
        thoughtTokens: interaction.usage.total_thought_tokens,
      };
    }

    const outputText = interaction.output_text?.trim();
    if (!outputText) {
      return errorResponse(
        422,
        'INVALID_AI_OUTPUT',
        'AI extraction returned an empty response. Please continue with the manual form below.',
      );
    }

    let parsedOutput: unknown;
    try {
      parsedOutput = JSON.parse(outputText);
    } catch {
      return errorResponse(
        422,
        'INVALID_AI_OUTPUT',
        'AI extraction returned malformed JSON. Please continue with the manual form below.',
      );
    }

    const validated = intakeResponseSchema.safeParse(parsedOutput);
    if (!validated.success) {
      console.error('[intake] schema validation failed', {
        issuesCount: validated.error.issues.length,
        firstPath: validated.error.issues[0]?.path.join('.') ?? 'unknown',
      });
      return errorResponse(
        422,
        'INVALID_AI_OUTPUT',
        'Could not extract a valid workload from that description. Please refine it or use the manual form below.',
      );
    }

    const sanitizedLines = validated.data.lines.map((line, index) => ({
      ...line,
      id: buildUniqueDraftLineId(index),
    }));

    return NextResponse.json({
      lines: sanitizedLines,
      summaryNote: validated.data.summaryNote,
    });
  } catch (err) {
    const errRecord =
      typeof err === 'object' && err !== null
        ? (err as {
            name?: unknown;
            status?: unknown;
            statusCode?: unknown;
            code?: unknown;
          })
        : null;
    console.error(
      `[intake] provider call failed: ${JSON.stringify({
        name: typeof errRecord?.name === 'string' ? errRecord.name : 'UnknownError',
        status:
          typeof errRecord?.status === 'number'
            ? errRecord.status
            : typeof errRecord?.statusCode === 'number'
              ? errRecord.statusCode
              : null,
        code: typeof errRecord?.code === 'string' ? errRecord.code : null,
        timedOut,
      })}`,
    );
    if (
      timedOut ||
      abortController.signal.aborted ||
      (err instanceof Error && err.name === 'AbortError')
    ) {
      return errorResponse(
        504,
        'AI_TIMEOUT',
        'AI extraction timed out after 12 seconds. Please continue with the manual form below.',
      );
    }
    return errorResponse(
      502,
      'AI_UNAVAILABLE',
      'AI extraction is temporarily unavailable. Please continue with the manual form below.',
    );
  } finally {
    clearTimeout(timeoutHandle);
    if (!dispatched) {
      await releasePersistentSpendReservation(reservationHandle);
    } else {
      await reconcilePersistentSpendReservation(
        reservationHandle,
        reconciledUsage,
      );
    }
  }
}
