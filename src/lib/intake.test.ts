import { describe, expect, it } from 'vitest';
import {
  ESTIMATED_MAX_CALL_COST_USD,
  MAX_DAILY_LLM_SPEND_USD,
  MAX_INTAKE_INPUT_CHARS,
  RATE_LIMIT_PER_IP_PER_DAY,
  RATE_LIMIT_PER_IP_PER_MINUTE,
  computeActualUsageCostUsd,
  createIntakeGuard,
  validateIntakeInput,
} from './intakeGuard';
import { intakeResponseSchema } from './schemas';

describe('intake validation & guards (zero live LLM calls)', () => {
  it('1. accepts valid structured LLM JSON with inferredFields and confidenceNote', () => {
    const validPayload = {
      lines: [
        {
          id: 'draft-1',
          name: 'Customer Support Bot',
          provider: 'openai',
          modelId: 'gpt-6.3-astra',
          requestsPerMonth: 40_000,
          avgInputTokens: 2_500,
          avgOutputTokens: 350,
          taskType: 'chat',
          qualityRequirement: 'good_enough',
          repeatedPrefixShare: 0.75,
          deferrableShare: 0,
          inferredFields: [
            'modelId',
            'avgInputTokens',
            'avgOutputTokens',
            'qualityRequirement',
            'repeatedPrefixShare',
            'deferrableShare',
          ],
          confidenceNote:
            'Mapped "GPT-4-class" to gpt-6.3-astra and assumed 2.5K input tokens for long system prompt.',
        },
        {
          id: 'draft-2',
          name: 'Nightly Ticket Tagger',
          provider: 'openai',
          modelId: 'gpt-6-luna',
          requestsPerMonth: 200_000,
          avgInputTokens: 600,
          avgOutputTokens: 50,
          taskType: 'classification/extraction',
          qualityRequirement: 'cheapest_that_works',
          repeatedPrefixShare: 0.5,
          deferrableShare: 1.0,
          inferredFields: [
            'provider',
            'modelId',
            'avgInputTokens',
            'avgOutputTokens',
            'qualityRequirement',
            'repeatedPrefixShare',
            'deferrableShare',
          ],
          confidenceNote: 'Nightly job modeled as 100% deferrable.',
        },
      ],
      summaryNote: 'Estimated token lengths and prefix shares from plain English.',
    };

    const parsed = intakeResponseSchema.safeParse(validPayload);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.lines).toHaveLength(2);
      expect(parsed.data.lines[0].inferredFields).toContain('modelId');
    }
  });

  it('2. rejects empty lines, missing required fields, and invalid enums', () => {
    expect(intakeResponseSchema.safeParse({ lines: [] }).success).toBe(false);

    expect(
      intakeResponseSchema.safeParse({
        lines: [{ id: '1', name: 'Incomplete' }],
      }).success,
    ).toBe(false);

    expect(
      intakeResponseSchema.safeParse({
        lines: [
          {
            id: '1',
            name: 'Invalid Task',
            provider: 'openai',
            modelId: 'gpt-6.3-astra',
            requestsPerMonth: 1000,
            avgInputTokens: 500,
            avgOutputTokens: 100,
            taskType: 'video-editing',
            qualityRequirement: 'good_enough',
            repeatedPrefixShare: 0.5,
            deferrableShare: 0,
            inferredFields: [],
          },
        ],
      }).success,
    ).toBe(false);
  });

  it('3. rejects unknown modelId or mismatched provider/modelId semantically', () => {
    const unknownModel = intakeResponseSchema.safeParse({
      lines: [
        {
          id: '1',
          name: 'Hallucinated Model',
          provider: 'openai',
          modelId: 'gpt-99-turbo',
          requestsPerMonth: 1000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: 'chat',
          qualityRequirement: 'good_enough',
          repeatedPrefixShare: 0.5,
          deferrableShare: 0,
          inferredFields: ['modelId'],
        },
      ],
    });
    expect(unknownModel.success).toBe(false);

    const mismatchedProvider = intakeResponseSchema.safeParse({
      lines: [
        {
          id: '1',
          name: 'Wrong Provider',
          provider: 'anthropic',
          modelId: 'gpt-6.3-astra',
          requestsPerMonth: 1000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: 'chat',
          qualityRequirement: 'good_enough',
          repeatedPrefixShare: 0.5,
          deferrableShare: 0,
          inferredFields: ['provider'],
        },
      ],
    });
    expect(mismatchedProvider.success).toBe(false);
  });

  it('4. rejects empty or > 1500 character input strings', () => {
    expect(validateIntakeInput('').valid).toBe(false);
    expect(validateIntakeInput('   \n\t  ').valid).toBe(false);
    expect(validateIntakeInput(null).valid).toBe(false);

    const exactlyMax = 'a'.repeat(MAX_INTAKE_INPUT_CHARS);
    expect(validateIntakeInput(exactlyMax).valid).toBe(true);

    const overMax = 'a'.repeat(MAX_INTAKE_INPUT_CHARS + 1);
    expect(validateIntakeInput(overMax).valid).toBe(false);
  });

  it('5. enforces per-IP minute and day rate limits and resets as time advances', () => {
    let now = Date.UTC(2026, 11, 18, 10, 0, 0);
    const guard = createIntakeGuard(() => now);

    // Exhaust 1-minute window (6 requests)
    for (let i = 0; i < RATE_LIMIT_PER_IP_PER_MINUTE; i++) {
      expect(guard.checkAndConsumeIpRateLimit('203.0.113.10').allowed).toBe(
        true,
      );
    }
    const blockedMinute = guard.checkAndConsumeIpRateLimit('203.0.113.10');
    expect(blockedMinute.allowed).toBe(false);
    expect(blockedMinute.reason).toBe('minute');
    expect(blockedMinute.retryAfterSeconds).toBeGreaterThan(0);

    // Advance 61 seconds -> minute window resets
    now += 61_000;
    expect(guard.checkAndConsumeIpRateLimit('203.0.113.10').allowed).toBe(
      true,
    );

    // Exhaust 24-hour window (20 total requests across spaced minutes)
    for (let i = 7; i < RATE_LIMIT_PER_IP_PER_DAY; i++) {
      now += 65_000;
      expect(guard.checkAndConsumeIpRateLimit('203.0.113.10').allowed).toBe(
        true,
      );
    }
    now += 65_000;
    const blockedDay = guard.checkAndConsumeIpRateLimit('203.0.113.10');
    expect(blockedDay.allowed).toBe(false);
    expect(blockedDay.reason).toBe('day');

    // Advance 24h+ -> day window resets cleanly
    now += 86_400_000;
    expect(guard.checkAndConsumeIpRateLimit('203.0.113.10').allowed).toBe(
      true,
    );
  });

  it('6. enforces global $5.00/day UTC spend cap, reconciles usage, and resets on next UTC day', () => {
    let now = Date.UTC(2026, 11, 18, 23, 50, 0);
    const guard = createIntakeGuard(() => now);

    // Verify conservative usage cost calculation ($0.30/1M in, $2.50/1M out + thought)
    const exactCost = computeActualUsageCostUsd({
      inputTokens: 1_000,
      outputTokens: 600,
      thoughtTokens: 400,
    });
    // 1000 * 0.30/1M + 1000 * 2.50/1M = $0.0003 + $0.0025 = $0.0028
    expect(exactCost).toBeCloseTo(0.0028, 8);

    // Pre-dispatch release returns reservation cleanly
    const preDispatch = guard.reserveDailySpend();
    expect(preDispatch.allowed).toBe(true);
    guard.releaseSpendReservation(preDispatch.reservationId!);
    expect(guard.getSpendSnapshot().reservedUsd).toBe(0);
    expect(guard.getSpendSnapshot().spentUsd).toBe(0);

    // Reconcile 500 calls keeping conservative $0.01 (e.g., timeouts/no-usage post-dispatch) -> $5.00 spent
    const maxCallsAtConservative = Math.round(
      MAX_DAILY_LLM_SPEND_USD / ESTIMATED_MAX_CALL_COST_USD,
    );
    for (let i = 0; i < maxCallsAtConservative; i++) {
      const res = guard.reserveDailySpend();
      expect(res.allowed).toBe(true);
      guard.reconcileSpendReservation(res.reservationId!, null);
    }

    expect(guard.getSpendSnapshot().spentUsd).toBeCloseTo(
      MAX_DAILY_LLM_SPEND_USD,
      6,
    );
    const blocked = guard.reserveDailySpend();
    expect(blocked.allowed).toBe(false);
    expect(blocked.reservationId).toBeNull();

    // Roll into next UTC day -> budget resets to $5.00 remaining
    now = Date.UTC(2026, 11, 19, 0, 1, 0);
    const nextDay = guard.reserveDailySpend();
    expect(nextDay.allowed).toBe(true);
    expect(guard.getSpendSnapshot().utcDay).toBe('2026-12-19');
  });
});
