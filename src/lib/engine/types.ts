import type {
  ModelPricingSpec,
  ProviderId,
  QualityRequirement,
  QualityTierRank,
  TaskType,
} from "@/lib/pricing/types";

export type {
  ModelPricingSpec,
  ProviderId,
  QualityRequirement,
  QualityTierRank,
  TaskType,
};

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
  baselineInputUsd: number;
  baselineOutputUsd: number;
  baselineMonthlyUsd: number;
  annualBaselineUsd: number;

  // Step 2: Model Downgrade
  afterDowngradeMonthlyUsd: number;
  downgradeSavingsUsd: number;

  // Step 3: Prompt Caching (on recommended/selected model)
  afterCachingMonthlyUsd: number;
  cachingSavingsUsd: number;

  // Step 4: Batch Processing (on remaining post-cache cost)
  afterBatchMonthlyUsd: number;
  batchSavingsUsd: number;

  // Step 5: Smart Routing (on remaining non-batch traffic)
  afterRoutingMonthlyUsd: number;
  routingSavingsUsd: number;

  // Pre-committed API-only totals (before Meterline 20% assumption)
  preCommittedMonthlyUsd: number;
  preCommittedSavingsUsd: number;

  // Step 6: Meterline Committed Capacity (flat 20% hypothetical assumption)
  committedCapacitySavingsUsd: number;
  finalOptimizedMonthlyUsd: number;
}

export interface ModelAlternativeOption {
  modelId: string;
  displayName: string;
  provider: ProviderId;
  providerName: string;
  inputPer1MTokensUsd: number;
  outputPer1MTokensUsd: number;
  qualityTier: QualityTierRank;
  projectedMonthlyUsd: number;
  monthlySavingsVsCurrentUsd: number;
  advantages: string;
  tradeOffs: string;
}

export interface WorkloadOptimizationResult {
  workloadId: string;
  workloadName: string;
  monthlyRequests: number;
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;

  currentProvider: ProviderId;
  currentModelId: string;
  currentModelName: string;
  currentQualityTier: QualityTierRank;

  recommendedProvider: ProviderId;
  recommendedModelId: string;
  recommendedModelName: string;
  recommendedQualityTier: QualityTierRank;
  downgradeFound: boolean;

  cachingEligible: boolean;
  batchSupported: boolean;
  routingAppliedSplitPct: number;
  routingTargetModelName: string | null;

  breakdown: LeverBreakdown;
  totalMonthlySavingsUsd: number;
  totalAnnualSavingsUsd: number;
  reductionPct: number;
  preCommittedReductionPct: number;

  explanation: string;
  assumptions: string[];
  topAlternatives: ModelAlternativeOption[];
}

export interface OptimizationSummary {
  currentMonthlyUsd: number;
  currentAnnualUsd: number;
  preCommittedMonthlyUsd: number;
  preCommittedSavingsUsd: number;
  preCommittedReductionPct: number;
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
