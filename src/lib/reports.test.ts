import { describe, expect, it } from 'vitest';
import { analyzePortfolio } from './costEngine';
import { generateReportId } from './db';
import { sendReportEmail, type ResendLikeClient } from './email';
import { WORKLOAD_PRESETS } from './presets';
import {
  createReportRequestSchema,
  priceDropAlertSchema,
  reportIdSchema,
  toPublicReport,
} from './reportSchemas';

const SAMPLE_WORKLOADS = WORKLOAD_PRESETS[0].lines;

describe('reports, schemas, PII stripping & email fallback (zero live DB/network)', () => {
  it('1. createReportRequestSchema validates clean workloads, normalizes empty strings, and rejects invalid inputs', () => {
    const valid = createReportRequestSchema.safeParse({
      workloads: SAMPLE_WORKLOADS,
      currency: 'USD',
      fxConfig: {
        currency: 'USD',
        usdInrRate: 92.31,
        forexMarkupPct: 3.5,
        gstOnMarkupPct: 18,
      },
      email: '',
      company: '   ',
      role: '  ',
      monthlySpendBand: '',
      wantsIntro: false,
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBeUndefined();
      expect(valid.data.company).toBeUndefined();
      expect(valid.data.role).toBeUndefined();
      expect(valid.data.monthlySpendBand).toBeUndefined();
    }

    const withLeadFields = createReportRequestSchema.safeParse({
      workloads: SAMPLE_WORKLOADS,
      currency: 'USD',
      role: 'Eng Lead / Founder',
      monthlySpendBand: '5000_25000',
    });
    expect(withLeadFields.success).toBe(true);
    if (withLeadFields.success) {
      expect(withLeadFields.data.role).toBe('Eng Lead / Founder');
      expect(withLeadFields.data.monthlySpendBand).toBe('5000_25000');
    }

    const tooLongRole = createReportRequestSchema.safeParse({
      workloads: SAMPLE_WORKLOADS,
      currency: 'USD',
      role: 'x'.repeat(101),
    });
    expect(tooLongRole.success).toBe(false);

    const invalidBand = createReportRequestSchema.safeParse({
      workloads: SAMPLE_WORKLOADS,
      currency: 'USD',
      monthlySpendBand: 'infinite',
    });
    expect(invalidBand.success).toBe(false);

    const badEmail = createReportRequestSchema.safeParse({
      workloads: SAMPLE_WORKLOADS,
      currency: 'USD',
      email: 'not-an-email',
    });
    expect(badEmail.success).toBe(false);

    const tooManyLines = createReportRequestSchema.safeParse({
      workloads: Array.from({ length: 21 }, (_, idx) => ({
        ...SAMPLE_WORKLOADS[0],
        id: `line-${idx}`,
      })),
      currency: 'USD',
    });
    expect(tooManyLines.success).toBe(false);

    expect(reportIdSchema.safeParse('bad!id').success).toBe(false);
    expect(reportIdSchema.safeParse('short').success).toBe(false);
  });

  it('2. server-side analyzePortfolio recomputation ignores spoofed client totals', () => {
    const spoofedPayload = {
      workloads: SAMPLE_WORKLOADS,
      currency: 'USD' as const,
      monthlyBaselineUsd: 999_999_999,
      monthlySavingsUsd: 888_888_888,
      analysis: { fake: true },
    };

    const parsed = createReportRequestSchema.parse(spoofedPayload);
    expect('monthlyBaselineUsd' in parsed).toBe(false);
    expect('monthlySavingsUsd' in parsed).toBe(false);
    expect('analysis' in parsed).toBe(false);

    const recomputed = analyzePortfolio(parsed.workloads);
    expect(recomputed.currentMonthlyCost).not.toBe(999_999_999);
    expect(recomputed.monthlySavings).toBeGreaterThan(1000);
  });

  it('3. toPublicReport strips email, company, role, monthlySpendBand, and wantsIntro completely', () => {
    const analysis = analyzePortfolio(SAMPLE_WORKLOADS);
    const publicReport = toPublicReport({
      id: 'AbCdEf123456',
      createdAt: new Date('2026-12-19T12:00:00Z'),
      currency: 'USD',
      fxConfig: { currency: 'USD' },
      workloads: SAMPLE_WORKLOADS,
      analysis,
      monthlyBaselineUsd: analysis.currentMonthlyCost,
      monthlySavingsUsd: analysis.monthlySavings,
      email: 'founder@acme.com',
      company: 'Acme Corp',
      role: 'CTO',
      monthlySpendBand: '5000_25000',
      wantsIntro: true,
    });

    expect('email' in publicReport).toBe(false);
    expect('company' in publicReport).toBe(false);
    expect('role' in publicReport).toBe(false);
    expect('monthlySpendBand' in publicReport).toBe(false);
    expect('wantsIntro' in publicReport).toBe(false);
    expect(publicReport.id).toBe('AbCdEf123456');
    expect(publicReport.createdAt).toBe('2026-12-19T12:00:00.000Z');
  });

  it('4. sendReportEmail returns sandbox_skipped on missing key and on Resend 403 domain restriction', async () => {
    const missingKeyResult = await sendReportEmail(
      {
        reportId: 'AbCdEf123456',
        toEmail: 'user@example.com',
        shareUrl: 'https://spendlens.example/r/AbCdEf123456',
        monthlyBaselineUsd: 23600,
        monthlySavingsUsd: 20000,
        currencyConfig: { currency: 'USD' },
      },
      { apiKey: '' },
    );
    expect(missingKeyResult.status).toBe('sandbox_skipped');
    expect(missingKeyResult.reason).toBe('MISSING_API_KEY');

    const mock403Client: ResendLikeClient = {
      emails: {
        send: async () => ({
          data: null,
          error: {
            statusCode: 403,
            name: 'validation_error',
            message:
              'You can only send testing emails to your own email address. Please verify a domain.',
          },
        }),
      },
    };

    const restrictedResult = await sendReportEmail(
      {
        reportId: 'AbCdEf123456',
        toEmail: 'user@example.com',
        shareUrl: 'https://spendlens.example/r/AbCdEf123456',
        monthlyBaselineUsd: 23600,
        monthlySavingsUsd: 20000,
        currencyConfig: { currency: 'USD' },
      },
      { apiKey: 're_test_placeholder', client: mock403Client },
    );
    expect(restrictedResult.status).toBe('sandbox_skipped');
    expect(restrictedResult.reason).toBe('DOMAIN_UNVERIFIED');
  });

  it('5. priceDropAlertSchema rejects invalid emails / negative baseline and accepts valid alert payloads', () => {
    expect(
      priceDropAlertSchema.safeParse({
        email: 'invalid',
        monthlyBaselineUsd: 35,
      }).success,
    ).toBe(false);

    expect(
      priceDropAlertSchema.safeParse({
        email: 'dev@leanapp.io',
        monthlyBaselineUsd: -5,
      }).success,
    ).toBe(false);

    const validAlert = priceDropAlertSchema.safeParse({
      email: 'dev@leanapp.io',
      reportId: 'AbCdEf123456',
      monthlyBaselineUsd: 39.75,
      notes: 'Notify if gpt-6-luna or deepseek-flash drops.',
    });
    expect(validAlert.success).toBe(true);
  });

  it('6. generateReportId produces unique URL-safe 12-char IDs matching reportIdSchema', () => {
    const ids = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const id = generateReportId();
      expect(id).toHaveLength(12);
      expect(reportIdSchema.safeParse(id).success).toBe(true);
      ids.add(id);
    }
    expect(ids.size).toBe(100);
  });
});
