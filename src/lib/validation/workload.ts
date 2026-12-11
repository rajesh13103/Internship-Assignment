import { z } from "zod";

export const providerIdSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
]);

export const taskTypeSchema = z.enum([
  "chat",
  "classification",
  "summarization",
  "code_generation",
  "rag_qa",
  "agentic",
]);

export const qualityRequirementSchema = z.enum([
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
]);

export const workloadInputSchema = z.object({
  id: z.string().min(1, "Workload ID is required"),
  name: z
    .string()
    .trim()
    .min(2, "Workload name must be at least 2 characters")
    .max(100, "Workload name must be 100 characters or less"),
  provider: providerIdSchema,
  modelId: z.string().min(1, "Model selection is required"),
  monthlyRequests: z
    .number({ invalid_type_error: "Monthly requests must be a number" })
    .int("Monthly requests must be a whole number")
    .min(1, "Monthly requests must be at least 1")
    .max(1_000_000_000, "Monthly requests cannot exceed 1 billion"),
  avgInputTokens: z
    .number({ invalid_type_error: "Input tokens must be a number" })
    .int("Input tokens must be a whole number")
    .min(1, "Average input tokens must be at least 1")
    .max(2_000_000, "Average input tokens cannot exceed 2,000,000"),
  avgOutputTokens: z
    .number({ invalid_type_error: "Output tokens must be a number" })
    .int("Output tokens must be a whole number")
    .min(1, "Average output tokens must be at least 1")
    .max(500_000, "Average output tokens cannot exceed 500,000"),
  taskType: taskTypeSchema,
  qualityRequirement: qualityRequirementSchema,
  repeatedPrefixPct: z
    .number({ invalid_type_error: "Repeated prefix % must be a number" })
    .min(0, "Repeated prefix % must be between 0 and 100")
    .max(100, "Repeated prefix % must be between 0 and 100"),
  batchEligiblePct: z
    .number({ invalid_type_error: "Batch-eligible % must be a number" })
    .min(0, "Batch-eligible % must be between 0 and 100")
    .max(100, "Batch-eligible % must be between 0 and 100"),
});

export const workloadArraySchema = z
  .array(workloadInputSchema)
  .min(1, "Add at least one workload to analyze")
  .max(20, "Maximum of 20 workloads per analysis");

export const leadCaptureSchema = z.object({
  email: z.string().trim().email("Please enter a valid work or personal email"),
  companyName: z.string().trim().max(120).optional().or(z.literal("")),
  role: z.string().trim().max(80).optional().or(z.literal("")),
  monthlySpendBand: z
    .enum(["under_500", "500_to_2500", "2500_to_10000", "over_10000", ""])
    .optional(),
});

export const priceAlertSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  modelsWatched: z.array(z.string().min(1)).min(1).max(20),
});

