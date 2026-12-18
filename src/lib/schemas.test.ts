import { describe, expect, it } from 'vitest';
import { intakeResponseSchema, workloadLineSchema } from './schemas';

describe('schemas', () => {
  it('1. accepts valid AI intake JSON payload with inferredFields and strips unknown keys', () => {
    const payload = {
      lines: [
        {
          id: 'w-1',
          name: 'Customer Support Triage',
          provider: 'openai',
          modelId: 'gpt-6.3-astra',
          requestsPerMonth: 250000,
          avgInputTokens: 1200,
          avgOutputTokens: 180,
          taskType: 'classification/extraction',
          qualityRequirement: 'good_enough',
          repeatedPrefixShare: 0.75,
          deferrableShare: 0.25,
          inferredFields: ['repeatedPrefixShare', 'deferrableShare'],
          confidenceNote: 'Estimated prefix share from system prompt length.',
          extraMaliciousField: 'should-be-stripped',
        },
      ],
      summaryNote: 'Parsed 1 workload from plain English.',
      unexpectedRootField: 123,
    };

    const parsed = intakeResponseSchema.parse(payload);
    expect(parsed.lines).toHaveLength(1);
    expect(parsed.lines[0].inferredFields).toEqual([
      'repeatedPrefixShare',
      'deferrableShare',
    ]);
    expect('extraMaliciousField' in parsed.lines[0]).toBe(false);
    expect('unexpectedRootField' in parsed).toBe(false);
  });

  it('2. rejects mismatched provider and modelId', () => {
    const mismatched = {
      id: 'w-2',
      name: 'Mismatched Line',
      provider: 'openai',
      modelId: 'claude-opus-5-5',
      requestsPerMonth: 10000,
      avgInputTokens: 500,
      avgOutputTokens: 200,
      taskType: 'chat',
      qualityRequirement: 'must_stay_frontier',
      repeatedPrefixShare: 0.5,
      deferrableShare: 0,
    };

    const result = workloadLineSchema.safeParse(mismatched);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toContain('modelId');
    }
  });

  it('3. rejects negative tokens, zero requests, or out-of-range ratios', () => {
    const base = {
      id: 'w-3',
      name: 'Invalid Numerics',
      provider: 'anthropic',
      modelId: 'claude-sonnet-5-5',
      requestsPerMonth: 1000,
      avgInputTokens: 500,
      avgOutputTokens: 100,
      taskType: 'summarisation',
      qualityRequirement: 'good_enough',
      repeatedPrefixShare: 0.4,
      deferrableShare: 0.2,
    };

    expect(
      workloadLineSchema.safeParse({ ...base, avgOutputTokens: -10 }).success,
    ).toBe(false);
    expect(
      workloadLineSchema.safeParse({ ...base, requestsPerMonth: 0 }).success,
    ).toBe(false);
    expect(
      workloadLineSchema.safeParse({ ...base, repeatedPrefixShare: 1.2 })
        .success,
    ).toBe(false);
  });

  it('4. rejects missing required fields and invalid enum values', () => {
    const missingFields = {
      lines: [
        {
          id: 'w-4',
          provider: 'google',
          modelId: 'gemini-4-neon',
          requestsPerMonth: 1000,
        },
      ],
    };
    expect(intakeResponseSchema.safeParse(missingFields).success).toBe(false);

    const invalidTaskType = {
      id: 'w-5',
      name: 'Bad Enum',
      provider: 'google',
      modelId: 'gemini-4-neon',
      requestsPerMonth: 1000,
      avgInputTokens: 500,
      avgOutputTokens: 200,
      taskType: 'image_generation',
      qualityRequirement: 'must_stay_frontier',
      repeatedPrefixShare: 0.2,
      deferrableShare: 0,
    };
    expect(workloadLineSchema.safeParse(invalidTaskType).success).toBe(false);
  });
});
