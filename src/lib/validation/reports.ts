import { z } from "zod";
import { MODEL_CATALOG } from "@/lib/pricing/model-catalog";
import { workloadArraySchema } from "@/lib/validation/workload";

const VALID_MODEL_IDS = new Set(MODEL_CATALOG.map((m) => m.id));

export const publicSlugSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{8,32}$/, "Invalid report identifier format.");

export const saveReportRequestSchema = z
  .object({
    workloads: workloadArraySchema,
    idempotencyKey: z.string().trim().min(4).max(128).optional(),
  })
  .superRefine((payload, ctx) => {
    payload.workloads.forEach((wl, idx) => {
      if (!VALID_MODEL_IDS.has(wl.modelId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["workloads", idx, "modelId"],
          message: `Unsupported modelId "${wl.modelId}".`,
        });
      }
    });
  });

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export const leadSubmissionSchema = z
  .object({
    email: z.string().trim().email("Please enter a valid email address").transform(normalizeEmail),
    companyName: z.string().trim().max(120).optional().or(z.literal("")),
    role: z.string().trim().max(80).optional().or(z.literal("")),
    monthlySpendBand: z
      .enum(["under_500", "500_to_2500", "2500_to_10000", "over_10000", ""])
      .optional(),
    consentAccepted: z.literal(true, {
      errorMap: () => ({
        message: "Please confirm consent to save and receive your report.",
      }),
    }),
    publicSlug: publicSlugSchema.optional(),
    workloads: workloadArraySchema.optional(),
    idempotencyKey: z.string().trim().min(4).max(128).optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.publicSlug && (!data.workloads || data.workloads.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["workloads"],
        message: "Either a saved report slug or valid workloads must be provided.",
      });
    }
    if (data.workloads) {
      data.workloads.forEach((wl, idx) => {
        if (!VALID_MODEL_IDS.has(wl.modelId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["workloads", idx, "modelId"],
            message: `Unsupported modelId "${wl.modelId}".`,
          });
        }
      });
    }
  });

export const priceAlertSubmissionSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").transform(normalizeEmail),
  modelsWatched: z
    .array(z.string().trim().min(1))
    .min(1, "Select at least one model to watch")
    .max(20),
  publicSlug: publicSlugSchema.optional(),
  consentAccepted: z.literal(true, {
    errorMap: () => ({
      message: "Please confirm consent to join the pricing-change notification list.",
    }),
  }),
});

const qualityTierRankSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);

const publicWorkloadResultSchema = z.object({
  workloadId: z.string(),
  workloadName: z.string(),
  monthlyRequests: z.number(),
  monthlyInputTokens: z.number(),
  monthlyOutputTokens: z.number(),
  taskType: z.enum([
    "chat",
    "classification",
    "summarization",
    "code_generation",
    "rag_qa",
    "agentic",
  ]),
  qualityRequirement: z.enum([
    "must_stay_frontier",
    "good_enough",
    "cheapest_that_works",
  ]),
  currentProvider: z.enum([
    "openai",
    "anthropic",
    "google",
    "mistral",
    "deepseek",
    "groq",
  ]),
  currentModelId: z.string(),
  currentModelName: z.string(),
  currentQualityTier: qualityTierRankSchema,
  recommendedProvider: z.enum([
    "openai",
    "anthropic",
    "google",
    "mistral",
    "deepseek",
    "groq",
  ]),
  recommendedModelId: z.string(),
  recommendedModelName: z.string(),
  recommendedQualityTier: qualityTierRankSchema,
  downgradeFound: z.boolean(),
  cachingEligible: z.boolean(),
  batchSupported: z.boolean(),
  routingAppliedSplitPct: z.number(),
  routingTargetModelName: z.string().nullable(),
  breakdown: z.object({
    baselineInputUsd: z.number(),
    baselineOutputUsd: z.number(),
    baselineMonthlyUsd: z.number(),
    annualBaselineUsd: z.number(),
    afterDowngradeMonthlyUsd: z.number(),
    downgradeSavingsUsd: z.number(),
    afterCachingMonthlyUsd: z.number(),
    cachingSavingsUsd: z.number(),
    afterBatchMonthlyUsd: z.number(),
    batchSavingsUsd: z.number(),
    afterRoutingMonthlyUsd: z.number(),
    routingSavingsUsd: z.number(),
    preCommittedMonthlyUsd: z.number(),
    preCommittedSavingsUsd: z.number(),
    committedCapacitySavingsUsd: z.number(),
    finalOptimizedMonthlyUsd: z.number(),
  }),
  totalMonthlySavingsUsd: z.number(),
  totalAnnualSavingsUsd: z.number(),
  reductionPct: z.number(),
  preCommittedReductionPct: z.number(),
  explanation: z.string(),
  assumptions: z.array(z.string()),
  topAlternatives: z.array(
    z.object({
      modelId: z.string(),
      displayName: z.string(),
      provider: z.enum([
        "openai",
        "anthropic",
        "google",
        "mistral",
        "deepseek",
        "groq",
      ]),
      providerName: z.string(),
      inputPer1MTokensUsd: z.number(),
      outputPer1MTokensUsd: z.number(),
      qualityTier: qualityTierRankSchema,
      projectedMonthlyUsd: z.number(),
      monthlySavingsVsCurrentUsd: z.number(),
      advantages: z.string(),
      tradeOffs: z.string(),
    })
  ),
});

/**
 * Strict public-safe DTO schema — explicitly strips email, companyName, internal UUIDs,
 * and lead fields so PII can never leak on /report/[id] or OG cards.
 */
export const publicReportDtoSchema = z.object({
  publicSlug: publicSlugSchema,
  createdAt: z.string(),
  expiresAt: z.string().nullable(),
  summary: z.object({
    currentMonthlyUsd: z.number(),
    currentAnnualUsd: z.number(),
    preCommittedMonthlyUsd: z.number(),
    preCommittedSavingsUsd: z.number(),
    preCommittedReductionPct: z.number(),
    optimizedMonthlyUsd: z.number(),
    monthlySavingsUsd: z.number(),
    annualSavingsUsd: z.number(),
    reductionPct: z.number(),
    leverTotals: z.object({
      downgradeSavingsUsd: z.number(),
      cachingSavingsUsd: z.number(),
      batchSavingsUsd: z.number(),
      routingSavingsUsd: z.number(),
      committedCapacitySavingsUsd: z.number(),
    }),
    workloads: z.array(publicWorkloadResultSchema),
  }),
});

export type PublicReportDto = z.infer<typeof publicReportDtoSchema>;
