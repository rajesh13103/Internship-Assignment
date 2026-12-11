export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export type ModelSizeTier = "flagship" | "mid" | "small";

export type TaskType =
  | "chat"
  | "classification"
  | "summarization"
  | "code_generation"
  | "rag_qa"
  | "agentic";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

/**
 * 3 = Frontier (highest reasoning / coding / agentic capability)
 * 2 = Strong Mid-tier (production-grade balance of quality and cost)
 * 1 = Economy / Fast (optimized for high-volume simple tasks)
 */
export type QualityTierRank = 1 | 2 | 3;

export interface ProviderMetadata {
  id: ProviderId;
  name: string;
  shortDescription: string;
  officialPricingUrl: string;
}

export interface CachePricingSpec {
  supported: boolean;
  minPrefixTokens: number;
  writeCostPer1MTokensUsd: number;
  readCostPer1MTokensUsd: number;
  ttlDescription: string;
  notes: string;
}

export interface BatchPricingSpec {
  supported: boolean;
  discountFraction: number;
  turnaroundHours: number;
  notes: string;
}

export interface ModelPricingSpec {
  id: string;
  provider: ProviderId;
  providerName: string;
  displayName: string;
  sizeTier: ModelSizeTier;
  inputPer1MTokensUsd: number;
  outputPer1MTokensUsd: number;
  contextWindowTokens: number;
  caching: CachePricingSpec;
  batch: BatchPricingSpec;
  pricingSourceUrl: string;
  lastVerifiedDate: string; // YYYY-MM-DD
  pricingLimitations: string;
  qualityTierByTask: Record<TaskType, QualityTierRank>;
  strengths: string;
  tradeOffs: string;
}

