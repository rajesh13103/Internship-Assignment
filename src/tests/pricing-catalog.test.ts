import { describe, expect, it } from "vitest";
import { MODEL_CATALOG, getModelsByProvider } from "@/lib/pricing/model-catalog";
import { validateCatalogIntegrity } from "@/lib/pricing/pricing-validation";

describe("Model pricing catalog integrity", () => {
  it("passes full catalog validation across all 6 required providers", () => {
    const result = validateCatalogIntegrity(MODEL_CATALOG);
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it("provides flagship, mid, and small models for each provider", () => {
    for (const provider of [
      "openai",
      "anthropic",
      "google",
      "mistral",
      "deepseek",
      "groq",
    ] as const) {
      const models = getModelsByProvider(provider);
      expect(models.length).toBeGreaterThanOrEqual(3);
      const tiers = new Set(models.map((m) => m.sizeTier));
      expect(tiers.has("flagship")).toBe(true);
      expect(tiers.has("mid")).toBe(true);
      expect(tiers.has("small")).toBe(true);
    }
  });
});

