import { MODEL_CATALOG } from "@/lib/pricing/model-catalog";
import { QUALITY_REQUIREMENT_LABELS } from "@/lib/pricing/providers";
import type {
  LeverBreakdown,
  ModelAlternativeOption,
  ModelPricingSpec,
  OptimizationSummary,
  QualityRequirement,
  QualityTierRank,
  TaskType,
  WorkloadInput,
  WorkloadOptimizationResult,
} from "@/lib/engine/types";

/**
 * Explicit conservative assumptions used by the deterministic engine.
 * Every assumption is exposed in the per-workload output and Methodology page.
 */
export const CACHE_HIT_RATE_ASSUMPTION = 0.9; // 90% cache hits, 10% TTL misses/writes
export const METERLINE_COMMITTED_DISCOUNT_FRACTION = 0.2; // Hypothetical flat 20% assignment assumption

/**
 * Easy-request share routed to a Tier 1 economy model when quality allows ("good_enough").
 * Chosen conservatively based on typical production query complexity distributions.
 */
export const SMART_ROUTING_EASY_SPLIT_BY_TASK: Record<TaskType, number> = {
  classification: 0.5,
  chat: 0.4,
  rag_qa: 0.35,
  summarization: 0.3,
  code_generation: 0.2,
  agentic: 0.15,
};

export type CostEngineErrorCode = "UNKNOWN_MODEL" | "INVALID_INPUT";

export class CostEngineError extends Error {
  readonly code: CostEngineErrorCode;

  constructor(code: CostEngineErrorCode, message: string) {
    super(message);
    this.name = "CostEngineError";
    this.code = code;
  }
}

/**
 * Computes raw monthly input, output, and total USD spend for a given model and workload.
 * Keeps full floating-point precision during intermediate calculations.
 */
export function calculateModelMonthlyCost(
  model: ModelPricingSpec,
  monthlyRequests: number,
  avgInputTokens: number,
  avgOutputTokens: number
): { inputUsd: number; outputUsd: number; totalUsd: number } {
  const monthlyInputTokens = monthlyRequests * avgInputTokens;
  const monthlyOutputTokens = monthlyRequests * avgOutputTokens;

  const inputUsd = (monthlyInputTokens / 1_000_000) * model.inputPer1MTokensUsd;
  const outputUsd = (monthlyOutputTokens / 1_000_000) * model.outputPer1MTokensUsd;

  return {
    inputUsd,
    outputUsd,
    totalUsd: inputUsd + outputUsd,
  };
}

function validateWorkloadNumbers(workload: WorkloadInput): void {
  if (
    !Number.isFinite(workload.monthlyRequests) ||
    workload.monthlyRequests < 0 ||
    !Number.isFinite(workload.avgInputTokens) ||
    workload.avgInputTokens < 0 ||
    !Number.isFinite(workload.avgOutputTokens) ||
    workload.avgOutputTokens < 0
  ) {
    throw new CostEngineError(
      "INVALID_INPUT",
      `Workload "${workload.name}" contains negative or non-finite request/token numbers.`
    );
  }
  if (
    !Number.isFinite(workload.repeatedPrefixPct) ||
    workload.repeatedPrefixPct < 0 ||
    workload.repeatedPrefixPct > 100 ||
    !Number.isFinite(workload.batchEligiblePct) ||
    workload.batchEligiblePct < 0 ||
    workload.batchEligiblePct > 100
  ) {
    throw new CostEngineError(
      "INVALID_INPUT",
      `Workload "${workload.name}" percentages must be between 0 and 100.`
    );
  }
}

export function getRequiredQualityTier(req: QualityRequirement): QualityTierRank {
  return QUALITY_REQUIREMENT_LABELS[req].minTier;
}

/**
 * Deterministic sequential cost optimization for a single workload.
 *
 * Order of operations (prevents double-counting):
 * 1. Baseline spend on the user's current model.
 * 2. Quality-constrained model downgrade -> selects `recommendedModel`.
 * 3. Prompt caching on `recommendedModel` ONLY (never on a replaced model).
 * 4. Batch processing on `recommendedModel` post-caching cost, proportional to `batchEligiblePct`.
 * 5. Smart routing on remaining NON-BATCH interactive traffic (`1 - batchShare`).
 * 6. Hypothetical Meterline 20% committed-capacity discount applied ONCE to remaining spend.
 */
export function optimizeWorkload(
  workload: WorkloadInput,
  catalog: ModelPricingSpec[] = MODEL_CATALOG
): WorkloadOptimizationResult {
  validateWorkloadNumbers(workload);

  const currentModel = catalog.find((m) => m.id === workload.modelId);
  if (!currentModel) {
    throw new CostEngineError(
      "UNKNOWN_MODEL",
      `Model "${workload.modelId}" was not found in the pricing catalog.`
    );
  }

  const monthlyInputTokens = workload.monthlyRequests * workload.avgInputTokens;
  const monthlyOutputTokens = workload.monthlyRequests * workload.avgOutputTokens;
  const currentQualityTier = currentModel.qualityTierByTask[workload.taskType];

  // Handle zero-request edge case cleanly without division by zero
  if (workload.monthlyRequests === 0) {
    const zeroBreakdown: LeverBreakdown = {
      baselineInputUsd: 0,
      baselineOutputUsd: 0,
      baselineMonthlyUsd: 0,
      annualBaselineUsd: 0,
      afterDowngradeMonthlyUsd: 0,
      downgradeSavingsUsd: 0,
      afterCachingMonthlyUsd: 0,
      cachingSavingsUsd: 0,
      afterBatchMonthlyUsd: 0,
      batchSavingsUsd: 0,
      afterRoutingMonthlyUsd: 0,
      routingSavingsUsd: 0,
      preCommittedMonthlyUsd: 0,
      preCommittedSavingsUsd: 0,
      committedCapacitySavingsUsd: 0,
      finalOptimizedMonthlyUsd: 0,
    };

    return {
      workloadId: workload.id,
      workloadName: workload.name,
      monthlyRequests: 0,
      monthlyInputTokens: 0,
      monthlyOutputTokens: 0,
      taskType: workload.taskType,
      qualityRequirement: workload.qualityRequirement,
      currentProvider: currentModel.provider,
      currentModelId: currentModel.id,
      currentModelName: currentModel.displayName,
      currentQualityTier,
      recommendedProvider: currentModel.provider,
      recommendedModelId: currentModel.id,
      recommendedModelName: currentModel.displayName,
      recommendedQualityTier: currentQualityTier,
      downgradeFound: false,
      cachingEligible: false,
      batchSupported: currentModel.batch.supported,
      routingAppliedSplitPct: 0,
      routingTargetModelName: null,
      breakdown: zeroBreakdown,
      totalMonthlySavingsUsd: 0,
      totalAnnualSavingsUsd: 0,
      reductionPct: 0,
      preCommittedReductionPct: 0,
      explanation: "Monthly request volume is 0, so baseline and optimized costs are $0.00.",
      assumptions: [],
      topAlternatives: [],
    };
  }

  // ---------------------------------------------------------------------------
  // Step 1: Current Baseline
  // ---------------------------------------------------------------------------
  const baseline = calculateModelMonthlyCost(
    currentModel,
    workload.monthlyRequests,
    workload.avgInputTokens,
    workload.avgOutputTokens
  );
  const baselineMonthlyUsd = baseline.totalUsd;
  const annualBaselineUsd = baselineMonthlyUsd * 12;

  // ---------------------------------------------------------------------------
  // Step 2: Quality-Constrained Model Downgrade
  // ---------------------------------------------------------------------------
  const minRequiredTier = getRequiredQualityTier(workload.qualityRequirement);
  const qualifyingCandidates = catalog
    .filter((candidate) => candidate.qualityTierByTask[workload.taskType] >= minRequiredTier)
    .map((candidate) => {
      const cost = calculateModelMonthlyCost(
        candidate,
        workload.monthlyRequests,
        workload.avgInputTokens,
        workload.avgOutputTokens
      );
      return {
        model: candidate,
        projectedMonthlyUsd: cost.totalUsd,
      };
    })
    .sort((a, b) => a.projectedMonthlyUsd - b.projectedMonthlyUsd);

  const cheapestCandidate = qualifyingCandidates[0];
  const downgradeFound =
    Boolean(cheapestCandidate) &&
    cheapestCandidate.model.id !== currentModel.id &&
    cheapestCandidate.projectedMonthlyUsd < baselineMonthlyUsd;

  const selectedModel = downgradeFound ? cheapestCandidate.model : currentModel;
  const selectedBaselineCost = downgradeFound
    ? cheapestCandidate.projectedMonthlyUsd
    : baselineMonthlyUsd;

  const downgradeSavingsUsd = Math.max(0, baselineMonthlyUsd - selectedBaselineCost);
  const afterDowngradeMonthlyUsd = baselineMonthlyUsd - downgradeSavingsUsd;

  // Top 3 suitable model alternatives (strictly meeting quality requirement)
  const topAlternatives: ModelAlternativeOption[] = qualifyingCandidates
    .filter((c) => c.model.id !== currentModel.id)
    .slice(0, 3)
    .map((c) => ({
      modelId: c.model.id,
      displayName: c.model.displayName,
      provider: c.model.provider,
      providerName: c.model.providerName,
      inputPer1MTokensUsd: c.model.inputPer1MTokensUsd,
      outputPer1MTokensUsd: c.model.outputPer1MTokensUsd,
      qualityTier: c.model.qualityTierByTask[workload.taskType],
      projectedMonthlyUsd: c.projectedMonthlyUsd,
      monthlySavingsVsCurrentUsd: baselineMonthlyUsd - c.projectedMonthlyUsd,
      advantages: c.model.strengths,
      tradeOffs: c.model.tradeOffs,
    }));

  // ---------------------------------------------------------------------------
  // Step 3: Prompt Caching (strictly on `selectedModel`)
  // ---------------------------------------------------------------------------
  const assumptions: string[] = [];
  const repeatedPrefixTokensPerReq =
    workload.avgInputTokens * (workload.repeatedPrefixPct / 100);

  let cachingEligible = false;
  let cachingSavingsUsd = 0;

  if (workload.repeatedPrefixPct > 0) {
    if (!selectedModel.caching.supported) {
      assumptions.push(
        `Prompt caching is unsupported for ${selectedModel.displayName}; $0 caching savings applied.`
      );
    } else if (repeatedPrefixTokensPerReq < selectedModel.caching.minPrefixTokens) {
      assumptions.push(
        `Repeated prefix (~${Math.round(repeatedPrefixTokensPerReq)} tokens/req) is below ${selectedModel.displayName}'s ${selectedModel.caching.minPrefixTokens.toLocaleString()}-token caching minimum.`
      );
    } else {
      cachingEligible = true;
      const monthlyCachedPrefixTokens =
        workload.monthlyRequests * repeatedPrefixTokensPerReq;
      const standardPrefixCost =
        (monthlyCachedPrefixTokens / 1_000_000) * selectedModel.inputPer1MTokensUsd;

      const hitTokens = monthlyCachedPrefixTokens * CACHE_HIT_RATE_ASSUMPTION;
      const writeTokens = monthlyCachedPrefixTokens * (1 - CACHE_HIT_RATE_ASSUMPTION);
      const cachedPrefixCost =
        (hitTokens / 1_000_000) * selectedModel.caching.readCostPer1MTokensUsd +
        (writeTokens / 1_000_000) * selectedModel.caching.writeCostPer1MTokensUsd;

      cachingSavingsUsd = Math.min(
        afterDowngradeMonthlyUsd,
        Math.max(0, standardPrefixCost - cachedPrefixCost)
      );

      assumptions.push(
        `Prompt caching on ${selectedModel.displayName} assumes a 90% cache hit rate ($${selectedModel.caching.readCostPer1MTokensUsd}/1M read) and 10% cache writes/refreshes ($${selectedModel.caching.writeCostPer1MTokensUsd}/1M write).`
      );
    }
  }

  const afterCachingMonthlyUsd = afterDowngradeMonthlyUsd - cachingSavingsUsd;

  // ---------------------------------------------------------------------------
  // Step 4: Batch Processing (strictly on `afterCachingMonthlyUsd`)
  // ---------------------------------------------------------------------------
  let batchSavingsUsd = 0;
  const batchShare = workload.batchEligiblePct / 100;

  if (workload.batchEligiblePct > 0) {
    if (!selectedModel.batch.supported) {
      assumptions.push(
        `Native 24h Batch API is unavailable for ${selectedModel.displayName}; $0 batch savings applied.`
      );
    } else {
      batchSavingsUsd = Math.min(
        afterCachingMonthlyUsd,
        afterCachingMonthlyUsd * batchShare * selectedModel.batch.discountFraction
      );
      assumptions.push(
        `Batch discount (${Math.round(selectedModel.batch.discountFraction * 100)}% off) applied to ${workload.batchEligiblePct}% batch-eligible traffic on post-cache spend.`
      );
    }
  }

  const afterBatchMonthlyUsd = afterCachingMonthlyUsd - batchSavingsUsd;

  // ---------------------------------------------------------------------------
  // Step 5: Smart Routing (strictly on remaining non-batch traffic)
  // ---------------------------------------------------------------------------
  let routingSavingsUsd = 0;
  let routingAppliedSplitPct = 0;
  let routingTargetModelName: string | null = null;

  // Do not route away from Tier 3 if user explicitly demanded "must_stay_frontier"
  if (workload.qualityRequirement === "good_enough") {
    const easySplit = SMART_ROUTING_EASY_SPLIT_BY_TASK[workload.taskType];
    const nonBatchFraction = selectedModel.batch.supported ? 1 - batchShare : 1;
    const routedFraction = nonBatchFraction * easySplit;

    if (routedFraction > 0) {
      // Pick cheapest Tier 1+ model strictly cheaper than `selectedModel`
      const economyCandidates = catalog
        .filter((m) => m.qualityTierByTask[workload.taskType] >= 1)
        .map((m) => ({
          model: m,
          cost: calculateModelMonthlyCost(
            m,
            workload.monthlyRequests,
            workload.avgInputTokens,
            workload.avgOutputTokens
          ).totalUsd,
        }))
        .sort((a, b) => a.cost - b.cost);

      const economyModel = economyCandidates[0];
      if (
        economyModel &&
        economyModel.model.id !== selectedModel.id &&
        economyModel.cost < afterCachingMonthlyUsd
      ) {
        const currentSliceSpend = afterCachingMonthlyUsd * routedFraction;
        const targetSliceSpend = economyModel.cost * routedFraction;
        routingSavingsUsd = Math.min(
          afterBatchMonthlyUsd,
          Math.max(0, currentSliceSpend - targetSliceSpend)
        );

        if (routingSavingsUsd > 0) {
          routingAppliedSplitPct = Math.round(routedFraction * 1000) / 10;
          routingTargetModelName = economyModel.model.displayName;
          assumptions.push(
            `Smart routing sends ${Math.round(easySplit * 100)}% of non-batch requests (${routingAppliedSplitPct}% of total traffic) to ${economyModel.model.displayName}, keeping complex requests on ${selectedModel.displayName}.`
          );
        }
      }
    }
  } else if (workload.qualityRequirement === "must_stay_frontier") {
    assumptions.push(
      `Smart routing to economy models skipped to honor your "Must stay frontier" quality constraint.`
    );
  }

  const afterRoutingMonthlyUsd = afterBatchMonthlyUsd - routingSavingsUsd;

  // ---------------------------------------------------------------------------
  // Step 6: Meterline Committed Capacity (Hypothetical Flat 20% Assumption)
  // ---------------------------------------------------------------------------
  const preCommittedMonthlyUsd = afterRoutingMonthlyUsd;
  const preCommittedSavingsUsd = Math.max(0, baselineMonthlyUsd - preCommittedMonthlyUsd);
  const committedCapacitySavingsUsd =
    preCommittedMonthlyUsd * METERLINE_COMMITTED_DISCOUNT_FRACTION;
  const finalOptimizedMonthlyUsd = Math.max(
    0,
    preCommittedMonthlyUsd - committedCapacitySavingsUsd
  );

  assumptions.push(
    `Meterline committed-capacity savings reflect an assumed flat 20% discount off remaining eligible spend (assignment assumption, not a binding commercial offer).`
  );

  const totalMonthlySavingsUsd = Math.min(
    baselineMonthlyUsd,
    Math.max(0, baselineMonthlyUsd - finalOptimizedMonthlyUsd)
  );
  const totalAnnualSavingsUsd = totalMonthlySavingsUsd * 12;
  const reductionPct =
    baselineMonthlyUsd > 0 ? (totalMonthlySavingsUsd / baselineMonthlyUsd) * 100 : 0;
  const preCommittedReductionPct =
    baselineMonthlyUsd > 0 ? (preCommittedSavingsUsd / baselineMonthlyUsd) * 100 : 0;

  const explanation = buildWorkloadExplanation({
    currentModel,
    selectedModel,
    downgradeFound,
    cachingSavingsUsd,
    batchSavingsUsd,
    routingSavingsUsd,
    routingTargetModelName,
    qualityRequirement: workload.qualityRequirement,
  });

  return {
    workloadId: workload.id,
    workloadName: workload.name,
    monthlyRequests: workload.monthlyRequests,
    monthlyInputTokens,
    monthlyOutputTokens,
    taskType: workload.taskType,
    qualityRequirement: workload.qualityRequirement,
    currentProvider: currentModel.provider,
    currentModelId: currentModel.id,
    currentModelName: currentModel.displayName,
    currentQualityTier,
    recommendedProvider: selectedModel.provider,
    recommendedModelId: selectedModel.id,
    recommendedModelName: selectedModel.displayName,
    recommendedQualityTier: selectedModel.qualityTierByTask[workload.taskType],
    downgradeFound,
    cachingEligible,
    batchSupported: selectedModel.batch.supported,
    routingAppliedSplitPct,
    routingTargetModelName,
    breakdown: {
      baselineInputUsd: baseline.inputUsd,
      baselineOutputUsd: baseline.outputUsd,
      baselineMonthlyUsd,
      annualBaselineUsd,
      afterDowngradeMonthlyUsd,
      downgradeSavingsUsd,
      afterCachingMonthlyUsd,
      cachingSavingsUsd,
      afterBatchMonthlyUsd,
      batchSavingsUsd,
      afterRoutingMonthlyUsd,
      routingSavingsUsd,
      preCommittedMonthlyUsd,
      preCommittedSavingsUsd,
      committedCapacitySavingsUsd,
      finalOptimizedMonthlyUsd,
    },
    totalMonthlySavingsUsd,
    totalAnnualSavingsUsd,
    reductionPct,
    preCommittedReductionPct,
    explanation,
    assumptions,
    topAlternatives,
  };
}

function buildWorkloadExplanation({
  currentModel,
  selectedModel,
  downgradeFound,
  cachingSavingsUsd,
  batchSavingsUsd,
  routingSavingsUsd,
  routingTargetModelName,
  qualityRequirement,
}: {
  currentModel: ModelPricingSpec;
  selectedModel: ModelPricingSpec;
  downgradeFound: boolean;
  cachingSavingsUsd: number;
  batchSavingsUsd: number;
  routingSavingsUsd: number;
  routingTargetModelName: string | null;
  qualityRequirement: QualityRequirement;
}): string {
  const actions: string[] = [];

  if (downgradeFound) {
    actions.push(`switch from ${currentModel.displayName} to ${selectedModel.displayName}`);
  }
  if (cachingSavingsUsd > 0) {
    actions.push("enable prompt caching on repeated prefixes");
  }
  if (batchSavingsUsd > 0) {
    actions.push("move eligible async traffic to 24h Batch API");
  }
  if (routingSavingsUsd > 0 && routingTargetModelName) {
    actions.push(`route easy queries to ${routingTargetModelName}`);
  }

  if (actions.length === 0) {
    if (qualityRequirement === "must_stay_frontier") {
      return `${currentModel.displayName} is already the lowest-cost frontier option for this workload under your quality constraint.`;
    }
    return `${currentModel.displayName} is already cost-efficient for this workload; no further model or API-level reductions apply.`;
  }

  const joined =
    actions.length === 1
      ? actions[0]
      : `${actions.slice(0, -1).join(", ")} and ${actions[actions.length - 1]}`;

  return `Recommended action: ${joined}.`;
}

/**
 * Aggregates deterministic optimization across multiple workload lines.
 */
export function optimizeWorkloads(
  workloads: WorkloadInput[],
  catalog: ModelPricingSpec[] = MODEL_CATALOG
): OptimizationSummary {
  if (workloads.length === 0) {
    return {
      currentMonthlyUsd: 0,
      currentAnnualUsd: 0,
      preCommittedMonthlyUsd: 0,
      preCommittedSavingsUsd: 0,
      preCommittedReductionPct: 0,
      optimizedMonthlyUsd: 0,
      monthlySavingsUsd: 0,
      annualSavingsUsd: 0,
      reductionPct: 0,
      leverTotals: {
        downgradeSavingsUsd: 0,
        cachingSavingsUsd: 0,
        batchSavingsUsd: 0,
        routingSavingsUsd: 0,
        committedCapacitySavingsUsd: 0,
      },
      workloads: [],
    };
  }

  const results = workloads.map((wl) => optimizeWorkload(wl, catalog));

  let currentMonthlyUsd = 0;
  let preCommittedMonthlyUsd = 0;
  let optimizedMonthlyUsd = 0;
  let downgradeSavingsUsd = 0;
  let cachingSavingsUsd = 0;
  let batchSavingsUsd = 0;
  let routingSavingsUsd = 0;
  let committedCapacitySavingsUsd = 0;

  for (const r of results) {
    currentMonthlyUsd += r.breakdown.baselineMonthlyUsd;
    preCommittedMonthlyUsd += r.breakdown.preCommittedMonthlyUsd;
    optimizedMonthlyUsd += r.breakdown.finalOptimizedMonthlyUsd;
    downgradeSavingsUsd += r.breakdown.downgradeSavingsUsd;
    cachingSavingsUsd += r.breakdown.cachingSavingsUsd;
    batchSavingsUsd += r.breakdown.batchSavingsUsd;
    routingSavingsUsd += r.breakdown.routingSavingsUsd;
    committedCapacitySavingsUsd += r.breakdown.committedCapacitySavingsUsd;
  }

  const monthlySavingsUsd = Math.max(0, currentMonthlyUsd - optimizedMonthlyUsd);
  const preCommittedSavingsUsd = Math.max(0, currentMonthlyUsd - preCommittedMonthlyUsd);

  return {
    currentMonthlyUsd,
    currentAnnualUsd: currentMonthlyUsd * 12,
    preCommittedMonthlyUsd,
    preCommittedSavingsUsd,
    preCommittedReductionPct:
      currentMonthlyUsd > 0 ? (preCommittedSavingsUsd / currentMonthlyUsd) * 100 : 0,
    optimizedMonthlyUsd,
    monthlySavingsUsd,
    annualSavingsUsd: monthlySavingsUsd * 12,
    reductionPct: currentMonthlyUsd > 0 ? (monthlySavingsUsd / currentMonthlyUsd) * 100 : 0,
    leverTotals: {
      downgradeSavingsUsd,
      cachingSavingsUsd,
      batchSavingsUsd,
      routingSavingsUsd,
      committedCapacitySavingsUsd,
    },
    workloads: results,
  };
}

