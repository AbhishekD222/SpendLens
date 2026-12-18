import { z } from 'zod';
import { getModelById } from './pricingCatalog';

export const providerIdSchema = z.enum([
  'openai',
  'anthropic',
  'google',
  'deepseek',
  'mistral',
  'groq',
]);

export const taskTypeSchema = z.enum([
  'chat',
  'classification/extraction',
  'summarisation',
  'code generation',
  'RAG/Q&A',
  'agentic/multi-step',
]);

export const qualityRequirementSchema = z.enum([
  'must_stay_frontier',
  'good_enough',
  'cheapest_that_works',
]);

const workloadLineFields = {
  id: z.string().trim().min(1),
  name: z.string().trim().min(1),
  provider: providerIdSchema,
  modelId: z.string().trim().min(1),
  requestsPerMonth: z.number().int().min(1),
  avgInputTokens: z.number().finite().min(1),
  avgOutputTokens: z.number().finite().min(0),
  taskType: taskTypeSchema,
  qualityRequirement: qualityRequirementSchema,
  repeatedPrefixShare: z.number().finite().min(0).max(1),
  deferrableShare: z.number().finite().min(0).max(1),
};

function validateCatalogModelRefinement(
  val: { provider: string; modelId: string },
  ctx: z.RefinementCtx,
): void {
  const model = getModelById(val.modelId);
  if (!model) {
    ctx.addIssue({
      code: 'custom',
      path: ['modelId'],
      message: `Unknown modelId "${val.modelId}" in pricing catalog.`,
    });
    return;
  }
  if (model.provider !== val.provider) {
    ctx.addIssue({
      code: 'custom',
      path: ['modelId'],
      message: `Model "${val.modelId}" belongs to provider "${model.provider}", not "${val.provider}".`,
    });
  }
}

export const workloadLineSchema = z
  .object(workloadLineFields)
  .superRefine(validateCatalogModelRefinement);

export const intakeWorkloadLineSchema = z
  .object({
    ...workloadLineFields,
    inferredFields: z.array(z.string().trim().min(1)),
    confidenceNote: z.string().trim().min(1).optional(),
  })
  .superRefine(validateCatalogModelRefinement);

export const intakeResponseSchema = z.object({
  lines: z.array(intakeWorkloadLineSchema).min(1).max(20),
  summaryNote: z.string().trim().min(1).optional(),
});

export type WorkloadLineInput = z.infer<typeof workloadLineSchema>;
export type IntakeResponse = z.infer<typeof intakeResponseSchema>;
