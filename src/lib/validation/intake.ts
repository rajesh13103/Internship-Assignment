import { z } from "zod";
import { MODEL_CATALOG } from "@/lib/pricing/model-catalog";
import {
  providerIdSchema,
  qualityRequirementSchema,
  taskTypeSchema,
} from "@/lib/validation/workload";

export const MAX_INTAKE_DESCRIPTION_LENGTH = 2000;
export const MIN_INTAKE_DESCRIPTION_LENGTH = 10;

export const VALID_MODEL_IDS = new Set(MODEL_CATALOG.map((m) => m.id));

export const workloadFieldKeySchema = z.enum([
  "name",
  "provider",
  "modelId",
  "monthlyRequests",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixPct",
  "batchEligiblePct",
]);

export type WorkloadFieldKey = z.infer<typeof workloadFieldKeySchema>;

export const intakeRequestSchema = z.object({
  description: z
    .string({ invalid_type_error: "Workload description must be text" })
    .trim()
    .min(
      MIN_INTAKE_DESCRIPTION_LENGTH,
      `Please enter at least ${MIN_INTAKE_DESCRIPTION_LENGTH} characters describing your workload.`
    )
    .max(
      MAX_INTAKE_DESCRIPTION_LENGTH,
      `Description must be ${MAX_INTAKE_DESCRIPTION_LENGTH.toLocaleString()} characters or less.`
    ),
});

export const extractedWorkloadDraftSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    provider: providerIdSchema.nullable(),
    modelId: z.string().trim().min(1).nullable(),
    candidateModelIds: z.array(z.string().trim().min(1)).max(5).default([]),
    monthlyRequests: z
      .number()
      .int()
      .min(1)
      .max(1_000_000_000)
      .nullable(),
    avgInputTokens: z.number().int().min(1).max(2_000_000).nullable(),
    avgOutputTokens: z.number().int().min(1).max(500_000).nullable(),
    taskType: taskTypeSchema,
    qualityRequirement: qualityRequirementSchema,
    repeatedPrefixPct: z.number().min(0).max(100).nullable(),
    batchEligiblePct: z.number().min(0).max(100).nullable(),
    inferredFields: z.array(workloadFieldKeySchema).default([]),
    missingFields: z.array(workloadFieldKeySchema).default([]),
    confidence: z.enum(["high", "medium", "low"]),
    inferenceNotes: z.string().trim().max(400).default(""),
  })
  .superRefine((draft, ctx) => {
    if (draft.modelId !== null) {
      if (!VALID_MODEL_IDS.has(draft.modelId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["modelId"],
          message: `Unknown or unsupported modelId "${draft.modelId}".`,
        });
        return;
      }
      const catalogModel = MODEL_CATALOG.find((m) => m.id === draft.modelId);
      if (catalogModel && draft.provider !== null && catalogModel.provider !== draft.provider) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["modelId"],
          message: `Model "${draft.modelId}" does not belong to provider "${draft.provider}".`,
        });
      }
    }

    for (const candidateId of draft.candidateModelIds) {
      if (!VALID_MODEL_IDS.has(candidateId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["candidateModelIds"],
          message: `Unknown candidateModelId "${candidateId}".`,
        });
      }
    }
  });

export type ExtractedWorkloadDraft = z.infer<typeof extractedWorkloadDraftSchema>;

export const intakeExtractionResponseSchema = z.object({
  workloads: z.array(extractedWorkloadDraftSchema).min(1).max(20),
  summaryNote: z.string().trim().max(300).default(""),
});

export type IntakeExtractionResponse = z.infer<typeof intakeExtractionResponseSchema>;

