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

export type QualityTierRank = 1 | 2 | 3; // 3 = Frontier, 2 = Strong Mid-tier, 1 = Fast / Economy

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
  discountFraction: number; // e.g. 0.50 for 50% off
  turnaroundHours: number;
  notes: string;
}

export interface ModelSpec {
  id: string;
  provider: ProviderId;
  displayName: string;
  sizeTier: ModelSizeTier;
  inputPer1MTokensUsd: number;
  outputPer1MTokensUsd: number;
  contextWindowTokens: number;
  caching: CachePricingSpec;
  batch: BatchPricingSpec;
  pricingSourceUrl: string;
  lastVerifiedDate: string; // YYYY-MM-DD
  qualityTierByTask: Record<TaskType, QualityTierRank>;
  strengths: string;
  tradeOffs: string;
}

export interface WorkloadInput {
  id: string;
  name: string;
  provider: ProviderId;
  modelId: string;
  monthlyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixPct: number; // 0 to 100
  batchEligiblePct: number; // 0 to 100
}

export interface LeverBreakdown {
  baselineMonthlyUsd: number;
  downgradeSavingsUsd: number;
  cachingSavingsUsd: number;
  batchSavingsUsd: number;
  routingSavingsUsd: number;
  afterRoutingMonthlyUsd: number;
  committedCapacitySavingsUsd: number; // Hypothetical 20% Meterline assumption
  finalOptimizedMonthlyUsd: number;
}

export interface ModelAlternativeOption {
  modelId: string;
  displayName: string;
  provider: ProviderId;
  inputPer1MTokensUsd: number;
  outputPer1MTokensUsd: number;
  qualityTier: QualityTierRank;
  projectedMonthlyUsd: number;
  advantages: string;
  tradeOffs: string;
}

export interface WorkloadOptimizationResult {
  workloadId: string;
  workloadName: string;
  currentProvider: ProviderId;
  currentModelId: string;
  currentModelName: string;
  recommendedModelId: string;
  recommendedModelName: string;
  recommendedProvider: ProviderId;
  breakdown: LeverBreakdown;
  totalMonthlySavingsUsd: number;
  totalAnnualSavingsUsd: number;
  reductionPct: number;
  explanation: string;
  assumptions: string[];
  topAlternatives: ModelAlternativeOption[];
}

export interface OptimizationSummary {
  currentMonthlyUsd: number;
  optimizedMonthlyUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  reductionPct: number;
  leverTotals: {
    downgradeSavingsUsd: number;
    cachingSavingsUsd: number;
    batchSavingsUsd: number;
    routingSavingsUsd: number;
    committedCapacitySavingsUsd: number;
  };
  workloads: WorkloadOptimizationResult[];
}

