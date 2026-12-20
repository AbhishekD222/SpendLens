import crypto from 'node:crypto';
import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { toPublicReport, type PublicReport } from './reportSchemas';
import type {
  DisplayCurrencyConfig,
  PortfolioAnalysis,
  WorkloadLine,
} from './types';

export type EmailDeliveryStatus =
  | 'not_requested'
  | 'sent'
  | 'sandbox_skipped'
  | 'failed';

let cachedUrl: string | null = null;
let cachedSql: NeonQueryFunction<false, false> | null = null;

export function isDbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getSql(): NeonQueryFunction<false, false> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error('DATABASE_URL is not configured.');
  }
  if (!cachedSql || cachedUrl !== url) {
    cachedUrl = url;
    cachedSql = neon(url);
  }
  return cachedSql;
}

/**
 * Generates an unguessable 12-character URL-safe report ID (72 bits of entropy).
 */
export function generateReportId(): string {
  return crypto.randomBytes(9).toString('base64url');
}

export interface InsertReportInput {
  id: string;
  currency: 'USD' | 'INR';
  fxConfig: DisplayCurrencyConfig | null;
  workloads: WorkloadLine[];
  analysis: PortfolioAnalysis;
  monthlyBaselineUsd: number;
  monthlySavingsUsd: number;
  email: string | null;
  company: string | null;
  role: string | null;
  monthlySpendBand: string | null;
  wantsIntro: boolean;
  emailStatus: EmailDeliveryStatus;
}

export async function insertReport(input: InsertReportInput): Promise<{
  id: string;
  createdAt: string;
}> {
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO saved_reports (
      id,
      currency,
      fx_config_json,
      workloads_json,
      analysis_json,
      monthly_baseline_usd,
      monthly_savings_usd,
      email,
      company,
      role,
      monthly_spend_band,
      wants_intro,
      email_status
    )
    VALUES (
      ${input.id},
      ${input.currency},
      ${input.fxConfig ? JSON.stringify(input.fxConfig) : null}::jsonb,
      ${JSON.stringify(input.workloads)}::jsonb,
      ${JSON.stringify(input.analysis)}::jsonb,
      ${input.monthlyBaselineUsd},
      ${input.monthlySavingsUsd},
      ${input.email},
      ${input.company},
      ${input.role},
      ${input.monthlySpendBand},
      ${input.wantsIntro},
      ${input.emailStatus}
    )
    RETURNING id, created_at
  `) as Array<{ id: string; created_at: string | Date }>;

  const row = rows[0];
  return {
    id: row.id,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

/**
 * Explicitly selects ONLY non-PII columns for public report reads.
 * Never selects `email`, `company`, or `wants_intro`.
 */
export async function getPublicReportById(
  id: string,
): Promise<PublicReport | null> {
  const sql = getSql();
  const rows = (await sql`
    SELECT
      id,
      created_at,
      currency,
      fx_config_json,
      workloads_json,
      analysis_json,
      monthly_baseline_usd,
      monthly_savings_usd
    FROM saved_reports
    WHERE id = ${id}
    LIMIT 1
  `) as Array<{
    id: string;
    created_at: string | Date;
    currency: 'USD' | 'INR';
    fx_config_json: DisplayCurrencyConfig | null;
    workloads_json: WorkloadLine[];
    analysis_json: PortfolioAnalysis;
    monthly_baseline_usd: number;
    monthly_savings_usd: number;
  }>;

  const row = rows[0];
  if (!row) {
    return null;
  }

  return toPublicReport({
    id: row.id,
    createdAt: row.created_at,
    currency: row.currency,
    fxConfig: row.fx_config_json,
    workloads: row.workloads_json,
    analysis: row.analysis_json,
    monthlyBaselineUsd: Number(row.monthly_baseline_usd),
    monthlySavingsUsd: Number(row.monthly_savings_usd),
  });
}

export async function updateReportEmailStatus(
  id: string,
  emailStatus: EmailDeliveryStatus,
): Promise<void> {
  const sql = getSql();
  await sql`
    UPDATE saved_reports
    SET email_status = ${emailStatus}
    WHERE id = ${id}
  `;
}

export type InsertPriceDropAlertResult =
  | { ok: true; alreadySubscribed: boolean }
  | { ok: false; reason: 'REPORT_NOT_FOUND' };

export async function insertPriceDropAlert(input: {
  email: string;
  reportId: string | null;
  monthlyBaselineUsd: number | null;
  notes: string | null;
}): Promise<InsertPriceDropAlertResult> {
  const sql = getSql();
  try {
    const rows = (await sql`
      INSERT INTO price_drop_alerts (
        email,
        report_id,
        monthly_baseline_usd,
        notes
      )
      VALUES (
        ${input.email},
        ${input.reportId},
        ${input.monthlyBaselineUsd},
        ${input.notes}
      )
      ON CONFLICT DO NOTHING
      RETURNING id
    `) as Array<{ id: number }>;

    if (rows.length === 0) {
      return { ok: true, alreadySubscribed: true };
    }
    return { ok: true, alreadySubscribed: false };
  } catch (err) {
    const pgCode =
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      typeof (err as { code?: unknown }).code === 'string'
        ? (err as { code: string }).code
        : null;
    if (pgCode === '23503') {
      return { ok: false, reason: 'REPORT_NOT_FOUND' };
    }
    if (pgCode === '23505') {
      return { ok: true, alreadySubscribed: true };
    }
    throw err;
  }
}
