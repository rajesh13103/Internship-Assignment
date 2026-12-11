import { describe, expect, it } from "vitest";
import {
  CostEngineError,
  calculateModelMonthlyCost,
  optimizeWorkload,
  optimizeWorkloads,
} from "@/lib/engine/cost-engine";
import type { ModelPricingSpec, WorkloadInput } from "@/lib/engine/types";

/**
 * Controlled fixture catalog with exact round numbers for deterministic math verification.
 */
const FIXTURE_CATALOG: ModelPricingSpec[] = [
  {
    id: "fixture-frontier",
    provider: "openai",
    providerName: "Fixture OpenAI",
    displayName: "Fixture Frontier",
    sizeTier: "flagship",
    inputPer1MTokensUsd: 10.0,
    outputPer1MTokensUsd: 30.0,
    contextWindowTokens: 128_000,
    caching: {
      supported: true,
      minPrefixTokens: 1024,
      writeCostPer1MTokensUsd: 10.0,
      readCostPer1MTokensUsd: 1.0,
      ttlDescription: "Automatic",
      notes: "90% read discount",
    },
    batch: {
      supported: true,
      discountFraction: 0.5,
      turnaroundHours: 24,
      notes: "50% batch discount",
    },
    pricingSourceUrl: "https://example.com/frontier",
    lastVerifiedDate: "2026-12-11",
    pricingLimitations: "Fixture",
    qualityTierByTask: {
      chat: 3,
      classification: 3,
      summarization: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic: 3,
    },
    strengths: "Frontier accuracy",
    tradeOffs: "Expensive",
  },
  {
    id: "fixture-mid",
    provider: "anthropic",
    providerName: "Fixture Anthropic",
    displayName: "Fixture Mid",
    sizeTier: "mid",
    inputPer1MTokensUsd: 2.0,
    outputPer1MTokensUsd: 6.0,
    contextWindowTokens: 200_000,
    caching: {
      supported: true,
      minPrefixTokens: 1024,
      writeCostPer1MTokensUsd: 2.5, // 1.25x write
      readCostPer1MTokensUsd: 0.2, // 0.1x read
      ttlDescription: "5-min TTL",
      notes: "1.25x write, 0.1x read",
    },
    batch: {
      supported: true,
      discountFraction: 0.5,
      turnaroundHours: 24,
      notes: "50% batch discount",
    },
    pricingSourceUrl: "https://example.com/mid",
    lastVerifiedDate: "2026-12-11",
    pricingLimitations: "Fixture",
    qualityTierByTask: {
      chat: 2,
      classification: 2,
      summarization: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic: 2,
    },
    strengths: "Good balance",
    tradeOffs: "Not frontier",
  },
  {
    id: "fixture-economy",
    provider: "groq",
    providerName: "Fixture Groq",
    displayName: "Fixture Economy",
    sizeTier: "small",
    inputPer1MTokensUsd: 0.2,
    outputPer1MTokensUsd: 0.4,
    contextWindowTokens: 128_000,
    caching: {
      supported: false,
      minPrefixTokens: 0,
      writeCostPer1MTokensUsd: 0.2,
      readCostPer1MTokensUsd: 0.2,
      ttlDescription: "Unsupported",
      notes: "No caching",
    },
    batch: {
      supported: true,
      discountFraction: 0.5,
      turnaroundHours: 24,
      notes: "50% batch discount",
    },
    pricingSourceUrl: "https://example.com/economy",
    lastVerifiedDate: "2026-12-11",
    pricingLimitations: "Fixture",
    qualityTierByTask: {
      chat: 1,
      classification: 1,
      summarization: 1,
      code_generation: 1,
      rag_qa: 1,
      agentic: 1,
    },
    strengths: "Ultra cheap",
    tradeOffs: "Simple tasks only",
  },
  {
    id: "fixture-no-batch",
    provider: "deepseek",
    providerName: "Fixture DeepSeek",
    displayName: "Fixture No-Batch Mid",
    sizeTier: "mid",
    inputPer1MTokensUsd: 1.0,
    outputPer1MTokensUsd: 2.0,
    contextWindowTokens: 128_000,
    caching: {
      supported: true,
      minPrefixTokens: 64,
      writeCostPer1MTokensUsd: 1.0,
      readCostPer1MTokensUsd: 0.1,
      ttlDescription: "Automatic",
      notes: "90% read discount",
    },
    batch: {
      supported: false,
      discountFraction: 0,
      turnaroundHours: 0,
      notes: "Batch API unavailable",
    },
    pricingSourceUrl: "https://example.com/nobatch",
    lastVerifiedDate: "2026-12-11",
    pricingLimitations: "No batch API",
    qualityTierByTask: {
      chat: 2,
      classification: 2,
      summarization: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic: 2,
    },
    strengths: "Cheap tokens",
    tradeOffs: "No native batch",
  },
];

function makeWorkload(overrides: Partial<WorkloadInput> = {}): WorkloadInput {
  return {
    id: "wl-test",
    name: "Test Workload",
    provider: "openai",
    modelId: "fixture-frontier",
    monthlyRequests: 1000,
    avgInputTokens: 2000,
    avgOutputTokens: 1000,
    taskType: "chat",
    qualityRequirement: "must_stay_frontier",
    repeatedPrefixPct: 0,
    batchEligiblePct: 0,
    ...overrides,
  };
}

describe("Deterministic Cost Engine", () => {
  it("1. computes basic input and output token costs accurately", () => {
    // 1,000 req * 2,000 in = 2M input tokens @ $10/1M = $20
    // 1,000 req * 1,000 out = 1M output tokens @ $30/1M = $30
    const cost = calculateModelMonthlyCost(FIXTURE_CATALOG[0], 1000, 2000, 1000);
    expect(cost.inputUsd).toBeCloseTo(20, 6);
    expect(cost.outputUsd).toBeCloseTo(30, 6);
    expect(cost.totalUsd).toBeCloseTo(50, 6);
  });

  it("2. aggregates multiple workload line totals accurately", () => {
    const summary = optimizeWorkloads(
      [
        makeWorkload({ id: "w1", modelId: "fixture-frontier" }), // $50 baseline
        makeWorkload({
          id: "w2",
          provider: "groq",
          modelId: "fixture-economy",
          monthlyRequests: 10_000,
          avgInputTokens: 1000,
          avgOutputTokens: 1000,
          qualityRequirement: "cheapest_that_works",
        }), // 10M in * $0.20 + 10M out * $0.40 = $2 + $4 = $6 baseline
      ],
      FIXTURE_CATALOG
    );

    expect(summary.workloads).toHaveLength(2);
    expect(summary.currentMonthlyUsd).toBeCloseTo(56, 6);
    expect(summary.currentAnnualUsd).toBeCloseTo(56 * 12, 6);
    expect(summary.monthlySavingsUsd).toBeCloseTo(
      summary.currentMonthlyUsd - summary.optimizedMonthlyUsd,
      6
    );
  });

  it("3. handles zero monthly requests safely without NaN", () => {
    const result = optimizeWorkload(
      makeWorkload({ monthlyRequests: 0 }),
      FIXTURE_CATALOG
    );
    expect(result.breakdown.baselineMonthlyUsd).toBe(0);
    expect(result.breakdown.finalOptimizedMonthlyUsd).toBe(0);
    expect(result.totalMonthlySavingsUsd).toBe(0);
    expect(result.reductionPct).toBe(0);
  });

  it("4. throws CostEngineError for unknown models or invalid negative inputs", () => {
    expect(() =>
      optimizeWorkload(makeWorkload({ modelId: "non-existent-model" }), FIXTURE_CATALOG)
    ).toThrow(CostEngineError);

    expect(() =>
      optimizeWorkload(makeWorkload({ avgInputTokens: -50 }), FIXTURE_CATALOG)
    ).toThrow(CostEngineError);

    expect(() =>
      optimizeWorkload(makeWorkload({ repeatedPrefixPct: 125 }), FIXTURE_CATALOG)
    ).toThrow(CostEngineError);
  });

  it("5. respects quality requirement on model downgrade and reports honestly if none qualifies", () => {
    // Only fixture-frontier is Tier 3, so must_stay_frontier yields $0 downgrade
    const frontierOnly = optimizeWorkload(
      makeWorkload({ qualityRequirement: "must_stay_frontier" }),
      FIXTURE_CATALOG
    );
    expect(frontierOnly.downgradeFound).toBe(false);
    expect(frontierOnly.recommendedModelId).toBe("fixture-frontier");
    expect(frontierOnly.breakdown.downgradeSavingsUsd).toBe(0);

    // "good_enough" allows Tier 2 (fixture-no-batch at $1/$2 -> 2M*$1 + 1M*$2 = $4)
    const goodEnough = optimizeWorkload(
      makeWorkload({ qualityRequirement: "good_enough" }),
      FIXTURE_CATALOG
    );
    expect(goodEnough.downgradeFound).toBe(true);
    expect(goodEnough.recommendedModelId).toBe("fixture-no-batch");
    expect(goodEnough.breakdown.downgradeSavingsUsd).toBeCloseTo(50 - 4, 6);
  });

  it("6. calculates prompt caching using 90% hit / 10% write and enforces minimum token threshold", () => {
    // 1,000 req * 4,000 in * 50% prefix = 2,000 tokens/req (>= 1024 min) -> 2M prefix tokens/mo
    // Standard input = 4M * $10 = $40; Output = 1M * $30 = $30 -> Baseline = $70
    // Prefix standard cost = 2M * $10 = $20
    // Cached prefix cost = 90% * 2M * $1 + 10% * 2M * $10 = $1.80 + $2.00 = $3.80
    // Expected caching savings = $20 - $3.80 = $16.20
    const cached = optimizeWorkload(
      makeWorkload({
        avgInputTokens: 4000,
        repeatedPrefixPct: 50,
        qualityRequirement: "must_stay_frontier",
      }),
      FIXTURE_CATALOG
    );
    expect(cached.cachingEligible).toBe(true);
    expect(cached.breakdown.cachingSavingsUsd).toBeCloseTo(16.2, 6);

    // Below 1,024-token threshold: 1,000 input * 50% = 500 tokens < 1,024 -> $0 caching
    const tooShort = optimizeWorkload(
      makeWorkload({
        avgInputTokens: 1000,
        repeatedPrefixPct: 50,
        qualityRequirement: "must_stay_frontier",
      }),
      FIXTURE_CATALOG
    );
    expect(tooShort.cachingEligible).toBe(false);
    expect(tooShort.breakdown.cachingSavingsUsd).toBe(0);
  });

  it("7. calculates batch pricing proportionally to batchEligiblePct", () => {
    // Baseline $50, 40% batch eligible at 50% discount -> $50 * 0.40 * 0.50 = $10
    const batched = optimizeWorkload(
      makeWorkload({
        batchEligiblePct: 40,
        qualityRequirement: "must_stay_frontier",
      }),
      FIXTURE_CATALOG
    );
    expect(batched.breakdown.batchSavingsUsd).toBeCloseTo(10, 6);
    expect(batched.breakdown.afterBatchMonthlyUsd).toBeCloseTo(40, 6);
  });

  it("8. calculates smart routing on remaining non-batch traffic and skips for must_stay_frontier", () => {
    // Remove fixture-no-batch so "good_enough" selects fixture-mid ($2/$6 -> $10 baseline for 2M in + 1M out)
    const threeModelCatalog = FIXTURE_CATALOG.filter((m) => m.id !== "fixture-no-batch");

    // 50% batch eligible -> remaining non-batch = 50%
    // Chat easy split = 40% -> routed fraction = 50% * 40% = 20%
    // fixture-mid after cache = $10; batch saves $10 * 50% * 50% = $2.50 -> afterBatch = $7.50
    // fixture-economy baseline = 2M*$0.20 + 1M*$0.40 = $0.80
    // Routing savings = ($10 - $0.80) * 0.20 = $9.20 * 0.20 = $1.84
    const routed = optimizeWorkload(
      makeWorkload({
        qualityRequirement: "good_enough",
        batchEligiblePct: 50,
        taskType: "chat",
      }),
      threeModelCatalog
    );
    expect(routed.recommendedModelId).toBe("fixture-mid");
    expect(routed.routingAppliedSplitPct).toBeCloseTo(20, 1);
    expect(routed.breakdown.routingSavingsUsd).toBeCloseTo(1.84, 6);

    // must_stay_frontier must NOT route to economy model
    const strict = optimizeWorkload(
      makeWorkload({ qualityRequirement: "must_stay_frontier" }),
      threeModelCatalog
    );
    expect(strict.breakdown.routingSavingsUsd).toBe(0);
  });

  it("9. applies Meterline flat 20% committed-capacity assumption once on remaining spend", () => {
    // Baseline $50, no other levers -> preCommitted = $50 -> 20% = $10 -> final = $40
    const result = optimizeWorkload(
      makeWorkload({ qualityRequirement: "must_stay_frontier" }),
      FIXTURE_CATALOG
    );
    expect(result.breakdown.preCommittedMonthlyUsd).toBeCloseTo(50, 6);
    expect(result.breakdown.committedCapacitySavingsUsd).toBeCloseTo(10, 6);
    expect(result.breakdown.finalOptimizedMonthlyUsd).toBeCloseTo(40, 6);
  });

  it("10. prevents double-counting across sequential levers (telescoping sum invariant)", () => {
    // Downgrade from fixture-frontier ($70) -> fixture-mid ($10 on 4k in / 1k out: 4M*$2 + 1M*$6 = $8+$6=$14)
    // Wait: let's verify exact sequential math with fixture-frontier -> fixture-mid:
    const threeModelCatalog = FIXTURE_CATALOG.filter((m) => m.id !== "fixture-no-batch");
    const result = optimizeWorkload(
      makeWorkload({
        avgInputTokens: 4000,
        avgOutputTokens: 1000,
        repeatedPrefixPct: 50, // 2000 tokens >= 1024 min
        batchEligiblePct: 50,
        qualityRequirement: "good_enough",
        taskType: "chat",
      }),
      threeModelCatalog
    );

    const b = result.breakdown;
    // Caching must run on fixture-mid ($2/$6, write $2.50, read $0.20), NOT fixture-frontier ($10/$30)
    // 2M prefix tokens on fixture-mid: standard = $4.00; cached = 0.9*2*$0.20 + 0.1*2*$2.50 = $0.36 + $0.50 = $0.86
    // Caching savings MUST equal $4.00 - $0.86 = $3.14 (not $16.20 from frontier!)
    expect(b.cachingSavingsUsd).toBeCloseTo(3.14, 6);

    // Batch runs on afterCaching ($14 - $3.14 = $10.86), NOT $14: 50% * 50% = $2.715
    expect(b.batchSavingsUsd).toBeCloseTo(10.86 * 0.25, 6);

    // Telescoping invariant: sum of all 5 levers === baseline - finalOptimized
    const sumOfLevers =
      b.downgradeSavingsUsd +
      b.cachingSavingsUsd +
      b.batchSavingsUsd +
      b.routingSavingsUsd +
      b.committedCapacitySavingsUsd;

    expect(sumOfLevers).toBeCloseTo(b.baselineMonthlyUsd - b.finalOptimizedMonthlyUsd, 6);
  });

  it("11. guarantees total savings never exceed baseline cost", () => {
    const extreme = optimizeWorkload(
      makeWorkload({
        monthlyRequests: 500_000,
        avgInputTokens: 10_000,
        avgOutputTokens: 5_000,
        repeatedPrefixPct: 100,
        batchEligiblePct: 100,
        qualityRequirement: "cheapest_that_works",
      }),
      FIXTURE_CATALOG
    );

    expect(extreme.breakdown.finalOptimizedMonthlyUsd).toBeGreaterThanOrEqual(0);
    expect(extreme.totalMonthlySavingsUsd).toBeLessThanOrEqual(
      extreme.breakdown.baselineMonthlyUsd
    );
    expect(extreme.reductionPct).toBeLessThanOrEqual(100);
  });

  it("12. handles unsupported caching and unsupported batch features honestly ($0 savings)", () => {
    // fixture-economy has caching.supported = false
    const noCache = optimizeWorkload(
      makeWorkload({
        provider: "groq",
        modelId: "fixture-economy",
        avgInputTokens: 4000,
        repeatedPrefixPct: 80,
        qualityRequirement: "cheapest_that_works",
      }),
      FIXTURE_CATALOG
    );
    expect(noCache.cachingEligible).toBe(false);
    expect(noCache.breakdown.cachingSavingsUsd).toBe(0);

    // fixture-no-batch has batch.supported = false
    const noBatch = optimizeWorkload(
      makeWorkload({
        provider: "deepseek",
        modelId: "fixture-no-batch",
        batchEligiblePct: 100,
        qualityRequirement: "good_enough",
      }),
      FIXTURE_CATALOG
    );
    expect(noBatch.batchSupported).toBe(false);
    expect(noBatch.breakdown.batchSavingsUsd).toBe(0);
  });
});

