import { beforeEach, describe, expect, it } from "vitest";
import {
  intakeExtractionResponseSchema,
  intakeRequestSchema,
} from "@/lib/validation/intake";
import {
  runPlainEnglishIntake,
  type LlmCompletionClient,
} from "@/lib/ai/intake-service";
import {
  recordLlmSpendUsd,
  resetInMemorySpendGuard,
} from "@/lib/security/spend-guard";
import {
  checkRateLimit,
  resetInMemoryRateLimiter,
} from "@/lib/security/rate-limit";

describe("Phase 4 AI intake validation & server service", () => {
  beforeEach(() => {
    resetInMemorySpendGuard();
    resetInMemoryRateLimiter();
  });

  it("1. accepts valid structured extraction output with inferred metadata", () => {
    const valid = intakeExtractionResponseSchema.safeParse({
      workloads: [
        {
          name: "Customer Support Chatbot",
          provider: "openai",
          modelId: "gpt-4o",
          candidateModelIds: [],
          monthlyRequests: 40000,
          avgInputTokens: 2500,
          avgOutputTokens: 500,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 60,
          batchEligiblePct: 0,
          inferredFields: ["qualityRequirement", "repeatedPrefixPct", "batchEligiblePct"],
          missingFields: [],
          confidence: "medium",
          inferenceNotes: "Repeated prefix inferred from long system prompt mention.",
        },
      ],
      summaryNote: "Extracted 1 workload.",
    });

    expect(valid.success).toBe(true);
  });

  it("2. rejects malformed JSON from mocked LLM response", async () => {
    const badJsonClient: LlmCompletionClient = {
      async extractJson() {
        return {
          rawText: "{ not valid json !!!",
          promptTokens: 500,
          completionTokens: 100,
        };
      },
    };

    const result = await runPlainEnglishIntake(
      "We run 40,000 support chats/month on GPT-4o.",
      { llmClient: badJsonClient }
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("INVALID_AI_OUTPUT");
      expect(result.status).toBe(422);
    }
  });

  it("3. accepts null provider when unknown and flags missingFields", () => {
    const missingProvider = intakeExtractionResponseSchema.safeParse({
      workloads: [
        {
          name: "Nightly Summarizer",
          provider: null,
          modelId: null,
          candidateModelIds: [],
          monthlyRequests: 10000,
          avgInputTokens: 1200,
          avgOutputTokens: 200,
          taskType: "summarization",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 0,
          batchEligiblePct: 100,
          inferredFields: ["batchEligiblePct"],
          missingFields: ["provider", "modelId"],
          confidence: "low",
          inferenceNotes: "Provider not specified.",
        },
      ],
      summaryNote: "Missing provider.",
    });

    expect(missingProvider.success).toBe(true);
  });

  it("4. rejects unknown or hallucinated model IDs", () => {
    const unknownModel = intakeExtractionResponseSchema.safeParse({
      workloads: [
        {
          name: "Chat Bot",
          provider: "openai",
          modelId: "gpt-99-ultra-fake",
          candidateModelIds: [],
          monthlyRequests: 5000,
          avgInputTokens: 1000,
          avgOutputTokens: 300,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 0,
          batchEligiblePct: 0,
          inferredFields: [],
          missingFields: [],
          confidence: "high",
          inferenceNotes: "",
        },
      ],
      summaryNote: "",
    });

    expect(unknownModel.success).toBe(false);
  });

  it("5 & 6. preserves null monthlyRequests and inferred-field metadata", () => {
    const partial = intakeExtractionResponseSchema.safeParse({
      workloads: [
        {
          name: "Docs Q&A",
          provider: "anthropic",
          modelId: null,
          candidateModelIds: ["claude-sonnet-5-5", "claude-haiku-5-5"],
          monthlyRequests: null,
          avgInputTokens: null,
          avgOutputTokens: null,
          taskType: "rag_qa",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 50,
          batchEligiblePct: 0,
          inferredFields: ["taskType", "qualityRequirement", "repeatedPrefixPct"],
          missingFields: ["modelId", "monthlyRequests", "avgInputTokens", "avgOutputTokens"],
          confidence: "low",
          inferenceNotes: "Volumes not stated in user prompt.",
        },
      ],
      summaryNote: "Needs user volume input.",
    });

    expect(partial.success).toBe(true);
    if (partial.success) {
      expect(partial.data.workloads[0].inferredFields).toContain("repeatedPrefixPct");
      expect(partial.data.workloads[0].monthlyRequests).toBeNull();
    }
  });

  it("7. rejects out-of-range percentages (> 100 or < 0)", () => {
    const badPct = intakeExtractionResponseSchema.safeParse({
      workloads: [
        {
          name: "Bad Percentage",
          provider: "openai",
          modelId: "gpt-4o",
          candidateModelIds: [],
          monthlyRequests: 1000,
          avgInputTokens: 1000,
          avgOutputTokens: 200,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 150,
          batchEligiblePct: 0,
          inferredFields: [],
          missingFields: [],
          confidence: "high",
          inferenceNotes: "",
        },
      ],
      summaryNote: "",
    });

    expect(badPct.success).toBe(false);
  });

  it("8 & 9. validates empty description and max input length limit (2000 chars)", () => {
    expect(intakeRequestSchema.safeParse({ description: "" }).success).toBe(false);
    expect(intakeRequestSchema.safeParse({ description: "short" }).success).toBe(false);
    expect(
      intakeRequestSchema.safeParse({ description: "a".repeat(2001) }).success
    ).toBe(false);
    expect(
      intakeRequestSchema.safeParse({
        description: "We run 20,000 support chats a month on GPT-4o.",
      }).success
    ).toBe(true);
  });

  it("10. handles AI timeout cleanly with TIMEOUT fallback error", async () => {
    const timeoutClient: LlmCompletionClient = {
      async extractJson() {
        const err = new Error("Request aborted due to timeout");
        err.name = "AbortError";
        throw err;
      },
    };

    const result = await runPlainEnglishIntake(
      "We process 40,000 chats monthly using GPT-4o.",
      { llmClient: timeoutClient }
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("TIMEOUT");
      expect(result.status).toBe(504);
    }
  });

  it("11. returns controlled AI_NOT_CONFIGURED fallback when OPENAI_API_KEY is missing", async () => {
    const result = await runPlainEnglishIntake(
      "We process 40,000 chats monthly using GPT-4o.",
      { apiKeyOverride: null }
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("AI_NOT_CONFIGURED");
      expect(result.status).toBe(503);
    }
  });

  it("blocks additional AI calls once the $5/day spend cap is exhausted", async () => {
    await recordLlmSpendUsd(5.0);

    const mockClient: LlmCompletionClient = {
      async extractJson() {
        return {
          rawText: "{}",
          promptTokens: 100,
          completionTokens: 100,
        };
      },
    };

    const result = await runPlainEnglishIntake(
      "We run 50,000 monthly requests on Claude Sonnet.",
      { llmClient: mockClient }
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("BUDGET_EXHAUSTED");
      expect(result.status).toBe(503);
    }
  });

  it("enforces IP rate limits per window", async () => {
    const first = await checkRateLimit({
      ip: "203.0.113.9",
      routeKey: "api:intake",
      maxRequests: 2,
      windowSeconds: 60,
    });
    const second = await checkRateLimit({
      ip: "203.0.113.9",
      routeKey: "api:intake",
      maxRequests: 2,
      windowSeconds: 60,
    });
    const third = await checkRateLimit({
      ip: "203.0.113.9",
      routeKey: "api:intake",
      maxRequests: 2,
      windowSeconds: 60,
    });

    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(third.allowed).toBe(false);
  });
});

