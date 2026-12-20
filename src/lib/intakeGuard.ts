export const MAX_INTAKE_INPUT_CHARS = 1500;
export const RATE_LIMIT_PER_IP_PER_MINUTE = 6;
export const RATE_LIMIT_PER_IP_PER_DAY = 20;
export const MAX_DAILY_LLM_SPEND_USD = 5.0;

/**
 * Conservative pre-flight reservation per intake call based on
 * gemini-3.5-flash-lite paid rates ($0.30/1M input, $2.50/1M output incl. thinking tokens).
 */
export const ESTIMATED_MAX_CALL_COST_USD = 0.01;
export const INTAKE_INPUT_COST_PER_1M_USD = 0.3;
export const INTAKE_OUTPUT_COST_PER_1M_USD = 2.5;

const ONE_MINUTE_MS = 60_000;
const ONE_DAY_MS = 86_400_000;

export interface InputValidationResult {
  valid: boolean;
  trimmed: string;
  error?: string;
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  reason?: 'minute' | 'day';
}

export interface SpendReservationResult {
  allowed: boolean;
  reservationId: string | null;
  remainingUsd: number;
}

export interface TokenUsageForReconcile {
  inputTokens?: number;
  outputTokens?: number;
  thoughtTokens?: number;
}

export interface IntakeGuard {
  checkAndConsumeIpRateLimit: (ip: string, nowMs?: number) => RateLimitResult;
  reserveDailySpend: (nowMs?: number) => SpendReservationResult;
  releaseSpendReservation: (reservationId: string) => void;
  reconcileSpendReservation: (
    reservationId: string,
    usage?: TokenUsageForReconcile | null,
  ) => number;
  getSpendSnapshot: (nowMs?: number) => {
    utcDay: string;
    spentUsd: number;
    reservedUsd: number;
    remainingUsd: number;
  };
}

export function validateIntakeInput(rawText: unknown): InputValidationResult {
  if (typeof rawText !== 'string') {
    return {
      valid: false,
      trimmed: '',
      error: 'Workload description must be a non-empty text string.',
    };
  }
  const trimmed = rawText.trim();
  if (trimmed.length === 0) {
    return {
      valid: false,
      trimmed: '',
      error: 'Please enter a short description of your LLM workload.',
    };
  }
  if (trimmed.length > MAX_INTAKE_INPUT_CHARS) {
    return {
      valid: false,
      trimmed,
      error: `Description exceeds ${MAX_INTAKE_INPUT_CHARS} characters (${trimmed.length} entered).`,
    };
  }
  return { valid: true, trimmed };
}

export function computeActualUsageCostUsd(
  usage: TokenUsageForReconcile,
): number {
  const inputTokens =
    typeof usage.inputTokens === 'number' &&
    Number.isFinite(usage.inputTokens) &&
    usage.inputTokens > 0
      ? usage.inputTokens
      : 0;
  const outputTokens =
    typeof usage.outputTokens === 'number' &&
    Number.isFinite(usage.outputTokens) &&
    usage.outputTokens > 0
      ? usage.outputTokens
      : 0;
  const thoughtTokens =
    typeof usage.thoughtTokens === 'number' &&
    Number.isFinite(usage.thoughtTokens) &&
    usage.thoughtTokens > 0
      ? usage.thoughtTokens
      : 0;

  return (
    (inputTokens / 1_000_000) * INTAKE_INPUT_COST_PER_1M_USD +
    ((outputTokens + thoughtTokens) / 1_000_000) * INTAKE_OUTPUT_COST_PER_1M_USD
  );
}

function getUtcDayKey(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

/**
 * Creates an in-memory intake rate limiter & daily UTC spend cap tracker.
 *
 * NOTE: In-memory counters reset on serverless cold starts and are not shared
 * across multiple instances. In Step 10 / production, back this with persistent
 * storage (e.g., Upstash Redis / Postgres) and platform-level WAF rate limiting.
 */
export function createIntakeGuard(
  nowFn: () => number = () => Date.now(),
): IntakeGuard {
  const ipTimestamps = new Map<string, number[]>();
  let currentUtcDay = getUtcDayKey(nowFn());
  let spentUsd = 0;
  let reservedUsd = 0;
  let reservationSeq = 0;
  const activeReservations = new Map<
    string,
    { utcDay: string; amountUsd: number }
  >();

  function rollDayIfNeeded(nowMs: number): void {
    const dayKey = getUtcDayKey(nowMs);
    if (dayKey !== currentUtcDay) {
      currentUtcDay = dayKey;
      spentUsd = 0;
      reservedUsd = 0;
      activeReservations.clear();
    }
  }

  function pruneExpiredIpEntries(nowMs: number): void {
    const dayCutoff = nowMs - ONE_DAY_MS;
    for (const [ipKey, stamps] of ipTimestamps.entries()) {
      const validStamps = stamps.filter((ts) => ts > dayCutoff);
      if (validStamps.length === 0) {
        ipTimestamps.delete(ipKey);
      } else if (validStamps.length !== stamps.length) {
        ipTimestamps.set(ipKey, validStamps);
      }
    }
  }

  function checkAndConsumeIpRateLimit(
    ip: string,
    nowMs: number = nowFn(),
  ): RateLimitResult {
    const normalizedIp = ip.trim() || 'unknown';
    pruneExpiredIpEntries(nowMs);

    const dayCutoff = nowMs - ONE_DAY_MS;
    const minuteCutoff = nowMs - ONE_MINUTE_MS;
    const recentDay = (ipTimestamps.get(normalizedIp) ?? []).filter(
      (ts) => ts > dayCutoff,
    );
    const recentMinute = recentDay.filter((ts) => ts > minuteCutoff);

    if (recentMinute.length >= RATE_LIMIT_PER_IP_PER_MINUTE) {
      const oldestMinute = recentMinute[0];
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldestMinute + ONE_MINUTE_MS - nowMs) / 1000),
      );
      return { allowed: false, retryAfterSeconds, reason: 'minute' };
    }

    if (recentDay.length >= RATE_LIMIT_PER_IP_PER_DAY) {
      const oldestDay = recentDay[0];
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldestDay + ONE_DAY_MS - nowMs) / 1000),
      );
      return { allowed: false, retryAfterSeconds, reason: 'day' };
    }

    recentDay.push(nowMs);
    ipTimestamps.set(normalizedIp, recentDay);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  function reserveDailySpend(
    nowMs: number = nowFn(),
  ): SpendReservationResult {
    rollDayIfNeeded(nowMs);
    const committed = spentUsd + reservedUsd;
    if (
      committed + ESTIMATED_MAX_CALL_COST_USD >
      MAX_DAILY_LLM_SPEND_USD + 1e-12
    ) {
      return {
        allowed: false,
        reservationId: null,
        remainingUsd: Math.max(0, MAX_DAILY_LLM_SPEND_USD - committed),
      };
    }

    reservationSeq += 1;
    const reservationId = `${currentUtcDay}:${reservationSeq}`;
    reservedUsd += ESTIMATED_MAX_CALL_COST_USD;
    activeReservations.set(reservationId, {
      utcDay: currentUtcDay,
      amountUsd: ESTIMATED_MAX_CALL_COST_USD,
    });

    return {
      allowed: true,
      reservationId,
      remainingUsd: Math.max(
        0,
        MAX_DAILY_LLM_SPEND_USD - (spentUsd + reservedUsd),
      ),
    };
  }

  function releaseSpendReservation(reservationId: string): void {
    const entry = activeReservations.get(reservationId);
    if (!entry) {
      return;
    }
    activeReservations.delete(reservationId);
    if (entry.utcDay === currentUtcDay) {
      reservedUsd = Math.max(0, reservedUsd - entry.amountUsd);
    }
  }

  function reconcileSpendReservation(
    reservationId: string,
    usage?: TokenUsageForReconcile | null,
  ): number {
    const entry = activeReservations.get(reservationId);
    if (!entry) {
      return 0;
    }
    activeReservations.delete(reservationId);

    const hasUsageCounts =
      usage !== null &&
      usage !== undefined &&
      (typeof usage.inputTokens === 'number' ||
        typeof usage.outputTokens === 'number' ||
        typeof usage.thoughtTokens === 'number');

    const actualCost = hasUsageCounts
      ? computeActualUsageCostUsd(usage)
      : entry.amountUsd;

    if (entry.utcDay === currentUtcDay) {
      reservedUsd = Math.max(0, reservedUsd - entry.amountUsd);
      spentUsd += actualCost;
    }
    return actualCost;
  }

  function getSpendSnapshot(nowMs: number = nowFn()) {
    rollDayIfNeeded(nowMs);
    return {
      utcDay: currentUtcDay,
      spentUsd,
      reservedUsd,
      remainingUsd: Math.max(
        0,
        MAX_DAILY_LLM_SPEND_USD - (spentUsd + reservedUsd),
      ),
    };
  }

  return {
    checkAndConsumeIpRateLimit,
    reserveDailySpend,
    releaseSpendReservation,
    reconcileSpendReservation,
    getSpendSnapshot,
  };
}

export const defaultIntakeGuard = createIntakeGuard();
