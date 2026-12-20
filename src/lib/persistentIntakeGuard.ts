import crypto from 'node:crypto';
import { getSql, isDbConfigured } from './db';
import {
  ESTIMATED_MAX_CALL_COST_USD,
  MAX_DAILY_LLM_SPEND_USD,
  RATE_LIMIT_PER_IP_PER_DAY,
  RATE_LIMIT_PER_IP_PER_MINUTE,
  computeActualUsageCostUsd,
  defaultIntakeGuard,
  type RateLimitResult,
  type SpendReservationResult,
  type TokenUsageForReconcile,
} from './intakeGuard';

export class SpendCapPersistenceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SpendCapPersistenceError';
  }
}

interface PersistentReservationHandle {
  mode: 'memory' | 'postgres';
  reservationId: string;
  utcDay?: string;
  amountUsd: number;
}

function hashClientIp(ip: string): string {
  const normalized = ip.trim() || 'unknown';
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export async function checkPersistentIpRateLimit(
  ip: string,
): Promise<RateLimitResult> {
  if (!isDbConfigured()) {
    return defaultIntakeGuard.checkAndConsumeIpRateLimit(ip);
  }

  const ipHash = hashClientIp(ip);
  const sql = getSql();

  try {
    // Prune stale IP records older than 24 hours.
    await sql`
      DELETE FROM intake_ip_events
      WHERE created_at < NOW() - INTERVAL '24 hours'
    `;

    const rows = (await sql`
      SELECT created_at
      FROM intake_ip_events
      WHERE ip_hash = ${ipHash}
        AND created_at >= NOW() - INTERVAL '24 hours'
      ORDER BY created_at ASC
    `) as Array<{ created_at: string | Date }>;

    const nowMs = Date.now();
    const minuteCutoff = nowMs - 60_000;
    const dayStamps = rows.map((r) =>
      r.created_at instanceof Date
        ? r.created_at.getTime()
        : new Date(r.created_at).getTime(),
    );
    const minuteStamps = dayStamps.filter((ts) => ts > minuteCutoff);

    if (minuteStamps.length >= RATE_LIMIT_PER_IP_PER_MINUTE) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((minuteStamps[0] + 60_000 - nowMs) / 1000),
      );
      return { allowed: false, retryAfterSeconds, reason: 'minute' };
    }

    if (dayStamps.length >= RATE_LIMIT_PER_IP_PER_DAY) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((dayStamps[0] + 86_400_000 - nowMs) / 1000),
      );
      return { allowed: false, retryAfterSeconds, reason: 'day' };
    }

    await sql`
      INSERT INTO intake_ip_events (ip_hash)
      VALUES (${ipHash})
    `;

    return { allowed: true, retryAfterSeconds: 0 };
  } catch {
    throw new SpendCapPersistenceError(
      'Unable to verify persistent rate limit state.',
    );
  }
}

export async function reservePersistentDailySpend(): Promise<{
  result: SpendReservationResult;
  handle: PersistentReservationHandle | null;
}> {
  if (!isDbConfigured()) {
    const result = defaultIntakeGuard.reserveDailySpend();
    return {
      result,
      handle:
        result.allowed && result.reservationId
          ? {
              mode: 'memory',
              reservationId: result.reservationId,
              amountUsd: ESTIMATED_MAX_CALL_COST_USD,
            }
          : null,
    };
  }

  const sql = getSql();
  try {
    const rows = (await sql`
      INSERT INTO intake_daily_spend (
        utc_date,
        reserved_usd,
        updated_at
      )
      VALUES (
        (NOW() AT TIME ZONE 'UTC')::date,
        ${ESTIMATED_MAX_CALL_COST_USD},
        NOW()
      )
      ON CONFLICT (utc_date) DO UPDATE
      SET reserved_usd = intake_daily_spend.reserved_usd + EXCLUDED.reserved_usd,
          updated_at = NOW()
      WHERE intake_daily_spend.reserved_usd + EXCLUDED.reserved_usd <= ${MAX_DAILY_LLM_SPEND_USD} + 1e-12
      RETURNING utc_date::text AS utc_date, reserved_usd
    `) as Array<{
      utc_date: string;
      reserved_usd: string | number;
    }>;

    const row = rows[0];
    if (!row) {
      return {
        result: {
          allowed: false,
          reservationId: null,
          remainingUsd: 0,
        },
        handle: null,
      };
    }

    const reservationId = `${row.utc_date}:${crypto.randomUUID().slice(0, 8)}`;
    const remainingUsd = Math.max(
      0,
      MAX_DAILY_LLM_SPEND_USD - Number(row.reserved_usd),
    );

    return {
      result: {
        allowed: true,
        reservationId,
        remainingUsd,
      },
      handle: {
        mode: 'postgres',
        reservationId,
        utcDay: row.utc_date,
        amountUsd: ESTIMATED_MAX_CALL_COST_USD,
      },
    };
  } catch {
    // Fail closed if DATABASE_URL is configured but Postgres is unreachable.
    throw new SpendCapPersistenceError(
      'Unable to verify persistent daily spend cap.',
    );
  }
}

export async function releasePersistentSpendReservation(
  handle: PersistentReservationHandle,
): Promise<void> {
  if (handle.mode === 'memory') {
    defaultIntakeGuard.releaseSpendReservation(handle.reservationId);
    return;
  }
  if (!handle.utcDay) {
    return;
  }
  const sql = getSql();
  try {
    await sql`
      UPDATE intake_daily_spend
      SET reserved_usd = GREATEST(0, reserved_usd - ${handle.amountUsd}),
          updated_at = NOW()
      WHERE utc_date = ${handle.utcDay}::date
    `;
  } catch {
    // Ignore cleanup errors on pre-dispatch release.
  }
}

export async function reconcilePersistentSpendReservation(
  handle: PersistentReservationHandle,
  usage?: TokenUsageForReconcile | null,
): Promise<void> {
  if (handle.mode === 'memory') {
    defaultIntakeGuard.reconcileSpendReservation(handle.reservationId, usage);
    return;
  }
  if (!handle.utcDay) {
    return;
  }

  const hasUsageCounts =
    usage !== null &&
    usage !== undefined &&
    (typeof usage.inputTokens === 'number' ||
      typeof usage.outputTokens === 'number' ||
      typeof usage.thoughtTokens === 'number');

  const actualCost = hasUsageCounts
    ? computeActualUsageCostUsd(usage)
    : handle.amountUsd;
  const delta = actualCost - handle.amountUsd;

  const sql = getSql();
  try {
    await sql`
      UPDATE intake_daily_spend
      SET reserved_usd = GREATEST(0, reserved_usd + ${delta}),
          updated_at = NOW()
      WHERE utc_date = ${handle.utcDay}::date
    `;
  } catch {
    // Reservation stays in reserved_usd if reconciliation fails so cap cannot be bypassed.
  }
}
