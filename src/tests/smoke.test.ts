import { describe, expect, it } from "vitest";
import { workloadInputSchema, leadCaptureSchema } from "@/lib/validation/workload";

describe("Phase 1 foundation schemas", () => {
  it("validates a well-formed workload entry", () => {
    const result = workloadInputSchema.safeParse({
      id: "wl-1",
      name: "Customer Support Chatbot",
      provider: "openai",
      modelId: "gpt-4o",
      monthlyRequests: 40000,
      avgInputTokens: 1500,
      avgOutputTokens: 400,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixPct: 60,
      batchEligiblePct: 0,
    });

    expect(result.success).toBe(true);
  });

  it("rejects out-of-range percentages and negative token counts", () => {
    const result = workloadInputSchema.safeParse({
      id: "wl-bad",
      name: "Invalid Job",
      provider: "anthropic",
      modelId: "claude-sonnet-4",
      monthlyRequests: 1000,
      avgInputTokens: -10,
      avgOutputTokens: 200,
      taskType: "classification",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixPct: 120,
      batchEligiblePct: 50,
    });

    expect(result.success).toBe(false);
  });

  it("validates email capture payload with optional metadata", () => {
    const valid = leadCaptureSchema.safeParse({
      email: "eng@acme.dev",
      companyName: "",
      role: "Staff Engineer",
      monthlySpendBand: "2500_to_10000",
    });

    expect(valid.success).toBe(true);
  });
});

