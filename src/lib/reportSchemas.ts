import { z } from 'zod';
import { workloadLineSchema } from './schemas';
import type {
  DisplayCurrencyConfig,
  PortfolioAnalysis,
  WorkloadLine,
} from './types';

export const reportIdSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{8,24}$/, 'Invalid report ID format.');

function emptyStringToUndefined(val: unknown): unknown {
  if (typeof val === 'string' && val.trim() === '') {
    return undefined;
  }
  return val;
}

export const fxConfigSchema = z.object({
  currency: z.enum(['USD', 'INR']),
  usdInrRate: z.number().finite().positive().max(10_000).optional(),
  forexMarkupPct: z.number().finite().min(0).max(100).optional(),
  gstOnMarkupPct: z.number().finite().min(0).max(100).optional(),
});

export const monthlySpendBandSchema = z.enum([
  'under_100',
  '100_1000',
  '1000_5000',
  '5000_25000',
  '25000_plus',
]);

export const createReportRequestSchema = z.object({
  workloads: z.array(workloadLineSchema).min(1).max(20),
  currency: z.enum(['USD', 'INR']),
  fxConfig: fxConfigSchema.optional(),
  email: z.preprocess(
    emptyStringToUndefined,
    z.string().trim().email('Please enter a valid email address.').max(254).optional(),
  ),
  company: z.preprocess(
    emptyStringToUndefined,
    z.string().trim().max(120, 'Company name must be 120 characters or fewer.').optional(),
  ),
  role: z.preprocess(
    emptyStringToUndefined,
    z.string().trim().max(100, 'Role must be 100 characters or fewer.').optional(),
  ),
  monthlySpendBand: z.preprocess(
    emptyStringToUndefined,
    monthlySpendBandSchema.optional(),
  ),
  wantsIntro: z.boolean().optional().default(false),
});

export const priceDropAlertSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(254),
  reportId: z.preprocess(emptyStringToUndefined, reportIdSchema.optional()),
  monthlyBaselineUsd: z.number().finite().min(0).max(1_000_000_000).optional(),
  notes: z.preprocess(
    emptyStringToUndefined,
    z.string().trim().max(300, 'Notes must be 300 characters or fewer.').optional(),
  ),
});

export const publicReportSchema = z.object({
  id: reportIdSchema,
  createdAt: z.string(),
  currency: z.enum(['USD', 'INR']),
  fxConfig: fxConfigSchema.nullable(),
  workloads: z.array(workloadLineSchema).min(1).max(20),
  analysis: z.custom<PortfolioAnalysis>(
    (val) => typeof val === 'object' && val !== null && 'lines' in val,
  ),
  monthlyBaselineUsd: z.number().finite(),
  monthlySavingsUsd: z.number().finite(),
});

export type CreateReportRequest = z.infer<typeof createReportRequestSchema>;
export type PriceDropAlertRequest = z.infer<typeof priceDropAlertSchema>;
export type PublicReport = z.infer<typeof publicReportSchema>;

export interface RawReportRecordLike {
  id: string;
  createdAt: string | Date;
  currency: 'USD' | 'INR';
  fxConfig?: DisplayCurrencyConfig | null;
  workloads: WorkloadLine[];
  analysis: PortfolioAnalysis;
  monthlyBaselineUsd: number;
  monthlySavingsUsd: number;
  // Potential PII fields intentionally excluded from PublicReport output:
  email?: string | null;
  company?: string | null;
  role?: string | null;
  monthlySpendBand?: string | null;
  wantsIntro?: boolean;
}

/**
 * Explicitly maps a report record to a PII-free `PublicReport` object.
 * Never passes through `email`, `company`, `role`, `monthlySpendBand`, or `wantsIntro`.
 */
export function toPublicReport(record: RawReportRecordLike): PublicReport {
  return {
    id: record.id,
    createdAt:
      record.createdAt instanceof Date
        ? record.createdAt.toISOString()
        : record.createdAt,
    currency: record.currency,
    fxConfig: record.fxConfig ?? null,
    workloads: record.workloads,
    analysis: record.analysis,
    monthlyBaselineUsd: record.monthlyBaselineUsd,
    monthlySavingsUsd: record.monthlySavingsUsd,
  };
}
