import { MODEL_CATALOG } from "@/lib/pricing/model-catalog";
import type { ModelPricingSpec, ProviderId } from "@/lib/pricing/types";

const REQUIRED_PROVIDERS: ProviderId[] = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
];

export function validateCatalogIntegrity(
  catalog: ModelPricingSpec[] = MODEL_CATALOG
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const seenIds = new Set<string>();

  for (const provider of REQUIRED_PROVIDERS) {
    const providerModels = catalog.filter((m) => m.provider === provider);
    if (providerModels.length === 0) {
      errors.push(`Missing models for required provider: ${provider}`);
      continue;
    }
    const tiers = new Set(providerModels.map((m) => m.sizeTier));
    for (const tier of ["flagship", "mid", "small"] as const) {
      if (!tiers.has(tier)) {
        errors.push(`Provider ${provider} is missing ${tier} tier model`);
      }
    }
  }

  for (const model of catalog) {
    if (seenIds.has(model.id)) {
      errors.push(`Duplicate model ID: ${model.id}`);
    }
    seenIds.add(model.id);

    if (model.inputPer1MTokensUsd < 0 || model.outputPer1MTokensUsd < 0) {
      errors.push(`Negative pricing on model: ${model.id}`);
    }
    if (!model.pricingSourceUrl.startsWith("https://")) {
      errors.push(`Invalid source URL on model: ${model.id}`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(model.lastVerifiedDate)) {
      errors.push(`Invalid lastVerifiedDate on model: ${model.id}`);
    }
    if (model.batch.supported && (model.batch.discountFraction <= 0 || model.batch.discountFraction >= 1)) {
      errors.push(`Invalid batch discountFraction on model: ${model.id}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

