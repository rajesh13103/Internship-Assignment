"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Info,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NotificationBanner } from "@/components/ui/notification";
import { QUALITY_TIER_LABELS, TASK_TYPE_LABELS } from "@/lib/pricing/providers";
import { formatCompactNumber, formatPreciseCurrency } from "@/lib/utils";
import type { OptimizationSummary } from "@/lib/engine/types";

const SavingsChart = dynamic(
  () => import("@/components/results/savings-chart").then((mod) => mod.SavingsChart),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden="true"
        className="h-80 w-full animate-pulse rounded-2xl border border-slate-800 bg-[#0B1221]"
      />
    ),
  }
);

export interface ResultsDashboardProps {
  summary: OptimizationSummary;
}

export function ResultsDashboard({ summary }: ResultsDashboardProps) {
  const isHighSavings = summary.monthlySavingsUsd > 1000;
  const isAlreadyEfficient = summary.monthlySavingsUsd < 50;

  return (
    <section aria-label="Cost optimization results" className="space-y-8">
      {/* Product Judgment Callout */}
      {isHighSavings && (
        <NotificationBanner tone="success" title="High Savings Opportunity (> $1,000/mo)">
          You could save{" "}
          <strong className="font-mono text-emerald-200">
            {formatPreciseCurrency(summary.preCommittedSavingsUsd)}/mo
          </strong>{" "}
          from model, caching, batch, and routing optimizations alone—and up to{" "}
          <strong className="font-mono text-emerald-200">
            {formatPreciseCurrency(summary.monthlySavingsUsd)}/mo
          </strong>{" "}
          with Meterline&apos;s assumed 20% committed-capacity discount on remaining eligible
          spend. At this volume, committed capacity + automated routing yields compounding
          runway gains.
        </NotificationBanner>
      )}

      {isAlreadyEfficient && (
        <NotificationBanner
          tone="info"
          title="Your setup is already lean (under $50/mo total savings)"
        >
          We will not manufacture fake savings. Your current volume and model choices are
          already close to the efficiency floor—most remaining reduction comes from the
          hypothetical 20% committed-capacity assumption rather than architectural waste.
        </NotificationBanner>
      )}

      {/* Headline Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-[#0B1221]">
          <CardHeader className="pb-1">
            <CardDescription>Current Monthly Spend</CardDescription>
            <CardTitle className="font-mono text-2xl text-slate-100 sm:text-3xl">
              {formatPreciseCurrency(summary.currentMonthlyUsd)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-400">
            {formatPreciseCurrency(summary.currentAnnualUsd)}/yr at current list rates
          </CardContent>
        </Card>

        <Card className="border-teal-500/35 bg-teal-500/5">
          <CardHeader className="pb-1">
            <CardDescription className="text-teal-300">
              Optimized Monthly Spend
            </CardDescription>
            <CardTitle className="font-mono text-2xl text-teal-300 sm:text-3xl">
              {formatPreciseCurrency(summary.optimizedMonthlyUsd)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-teal-200/80">
            {formatPreciseCurrency(summary.preCommittedMonthlyUsd)}/mo before Meterline 20%
          </CardContent>
        </Card>

        <Card className="border-cyan-500/35 bg-cyan-500/5">
          <CardHeader className="pb-1">
            <CardDescription className="text-cyan-300">Monthly Savings</CardDescription>
            <CardTitle className="font-mono text-2xl text-cyan-300 sm:text-3xl">
              {formatPreciseCurrency(summary.monthlySavingsUsd)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-cyan-200/80">
            {summary.reductionPct.toFixed(1)}% total reduction (
            {summary.preCommittedReductionPct.toFixed(1)}% API-only)
          </CardContent>
        </Card>

        <Card className="bg-[#0B1221]">
          <CardHeader className="pb-1">
            <CardDescription>Annual Projected Savings</CardDescription>
            <CardTitle className="font-mono text-2xl text-emerald-300 sm:text-3xl">
              {formatPreciseCurrency(summary.annualSavingsUsd)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-400">
            12-month projection at steady volume
          </CardContent>
        </Card>
      </div>

      {/* Sequential Optimization Chart */}
      <SavingsChart summary={summary} />

      {/* Per-Workload Breakdown Table */}
      <Card className="border-slate-800 bg-[#0B1221]">
        <CardHeader>
          <CardTitle>Per-Workload Breakdown</CardTitle>
          <CardDescription>
            Traceable baseline, recommended model change, and sequential optimization
            outcome for each workload.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#070B14]">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Workload</th>
                  <th className="px-4 py-3 font-medium">Current model</th>
                  <th className="px-4 py-3 font-medium">Recommended model</th>
                  <th className="px-4 py-3 text-right font-medium">Current cost</th>
                  <th className="px-4 py-3 text-right font-medium">Optimized cost</th>
                  <th className="px-4 py-3 text-right font-medium">Savings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {summary.workloads.map((wl) => (
                  <tr key={wl.workloadId} className="hover:bg-slate-900/40">
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-100">{wl.workloadName}</p>
                      <p className="text-xs text-slate-400">
                        {formatCompactNumber(wl.monthlyRequests)} req/mo ·{" "}
                        {TASK_TYPE_LABELS[wl.taskType]}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-300">
                      <span className="font-medium text-slate-100">
                        {wl.currentModelName}
                      </span>
                      <span className="block text-slate-400">
                        {QUALITY_TIER_LABELS[wl.currentQualityTier]}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="font-medium text-teal-300">
                        {wl.recommendedModelName}
                      </span>
                      <span className="block text-slate-400">
                        {wl.downgradeFound
                          ? `Downgrade (${QUALITY_TIER_LABELS[wl.recommendedQualityTier]})`
                          : "Keep current model"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-200">
                      {formatPreciseCurrency(wl.breakdown.baselineMonthlyUsd)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-teal-300">
                      {formatPreciseCurrency(wl.breakdown.finalOptimizedMonthlyUsd)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold text-cyan-300">
                      {formatPreciseCurrency(wl.totalMonthlySavingsUsd)}
                      <span className="block text-[11px] font-normal text-slate-400">
                        -{wl.reductionPct.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Detailed Per-Workload Cards + Top 3 Alternatives */}
          <div className="space-y-6">
            {summary.workloads.map((wl) => (
              <div
                key={wl.workloadId}
                className="rounded-2xl border border-slate-800 bg-[#070B14] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-100">
                        {wl.workloadName}
                      </h3>
                      <Badge variant={wl.downgradeFound ? "teal" : "neutral"}>
                        {wl.downgradeFound ? "Model Downgrade Found" : "Model Retained"}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-300">{wl.explanation}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-lg font-semibold text-cyan-300">
                      Save {formatPreciseCurrency(wl.totalMonthlySavingsUsd)}/mo
                    </p>
                    <p className="text-xs text-slate-400">
                      ({formatPreciseCurrency(wl.totalAnnualSavingsUsd)}/yr)
                    </p>
                  </div>
                </div>

                {/* Step-by-step lever ledger */}
                <div className="mt-4 grid gap-2 text-xs sm:grid-cols-3 lg:grid-cols-6">
                  {[
                    {
                      label: "Baseline",
                      value: formatPreciseCurrency(wl.breakdown.baselineMonthlyUsd),
                      tone: "text-slate-200",
                    },
                    {
                      label: "1. Downgrade",
                      value: `-${formatPreciseCurrency(wl.breakdown.downgradeSavingsUsd)}`,
                      tone: "text-teal-300",
                    },
                    {
                      label: "2. Caching",
                      value: `-${formatPreciseCurrency(wl.breakdown.cachingSavingsUsd)}`,
                      tone: "text-cyan-300",
                    },
                    {
                      label: "3. Batch",
                      value: `-${formatPreciseCurrency(wl.breakdown.batchSavingsUsd)}`,
                      tone: "text-emerald-300",
                    },
                    {
                      label: "4. Routing",
                      value: `-${formatPreciseCurrency(wl.breakdown.routingSavingsUsd)}`,
                      tone: "text-sky-300",
                    },
                    {
                      label: "5. Meterline 20%",
                      value: `-${formatPreciseCurrency(wl.breakdown.committedCapacitySavingsUsd)}`,
                      tone: "text-amber-300",
                    },
                  ].map((step) => (
                    <div
                      key={step.label}
                      className="rounded-lg border border-slate-800/80 bg-[#0D1424] px-3 py-2"
                    >
                      <span className="block text-[11px] text-slate-400">
                        {step.label}
                      </span>
                      <span className={`font-mono text-xs font-semibold ${step.tone}`}>
                        {step.value}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Assumptions for this workload */}
                {wl.assumptions.length > 0 && (
                  <ul className="mt-4 space-y-1.5 text-xs text-slate-400">
                    {wl.assumptions.map((note) => (
                      <li key={note} className="flex items-start gap-2">
                        <Info
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400"
                          aria-hidden="true"
                        />
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Top 3 Suitable Model Alternatives */}
                <div className="mt-5 border-t border-slate-800/80 pt-4">
                  <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                    <TrendingDown className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
                    Top Suitable Model Alternatives (Meeting Quality Requirement)
                  </h4>

                  {wl.topAlternatives.length === 0 ? (
                    <p className="flex items-center gap-2 text-xs text-slate-400">
                      <AlertCircle className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      No alternative models meet your selected quality tier for this task.
                    </p>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-3">
                      {wl.topAlternatives.map((alt) => {
                        const isCheaper = alt.monthlySavingsVsCurrentUsd > 0;
                        return (
                          <div
                            key={alt.modelId}
                            className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0D1424] p-3.5"
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="text-sm font-semibold text-slate-100">
                                    {alt.displayName}
                                  </p>
                                  <p className="text-[11px] text-slate-400">
                                    {alt.providerName}
                                  </p>
                                </div>
                                <Badge variant={isCheaper ? "teal" : "neutral"}>
                                  {QUALITY_TIER_LABELS[alt.qualityTier]}
                                </Badge>
                              </div>

                              <p className="mt-2 font-mono text-xs text-slate-300">
                                ${alt.inputPer1MTokensUsd}/1M in · $
                                {alt.outputPer1MTokensUsd}/1M out
                              </p>

                              <p className="mt-2 text-xs text-slate-300">
                                <span className="font-medium text-teal-300">Pro:</span>{" "}
                                {alt.advantages}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">
                                <span className="font-medium text-amber-300">
                                  Trade-off:
                                </span>{" "}
                                {alt.tradeOffs}
                              </p>
                            </div>

                            <div className="mt-3 flex items-center justify-between border-t border-slate-800/70 pt-2.5 text-xs">
                              <span className="font-mono text-slate-200">
                                {formatPreciseCurrency(alt.projectedMonthlyUsd)}/mo
                              </span>
                              <span
                                className={
                                  isCheaper
                                    ? "font-mono font-semibold text-emerald-300"
                                    : "font-mono text-slate-400"
                                }
                              >
                                {isCheaper
                                  ? `-${formatPreciseCurrency(alt.monthlySavingsVsCurrentUsd)}`
                                  : `+${formatPreciseCurrency(Math.abs(alt.monthlySavingsVsCurrentUsd))}`}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Transparent Assumptions & Limitations Footer */}
      <Card className="border-slate-800/80 bg-[#0B1221]">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-teal-300" aria-hidden="true" />
            <CardTitle className="text-base">
              Calculation Assumptions &amp; Limitations
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-2 text-xs leading-relaxed text-slate-400 sm:grid-cols-2">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-400" />
              <span>
                Pricing is a manually verified snapshot checked on 2026-12-11 from official
                provider pricing pages (see <code className="text-slate-300">PRICING_SOURCES.md</code>).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-400" />
              <span>
                Prompt caching assumes a 90% cache hit rate and 10% cache writes/refreshes,
                applied only when repeated prefixes exceed the model&apos;s minimum token floor.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-400" />
              <span>
                Batch discounts apply strictly to models exposing a native Batch API and only
                on post-caching spend for the batch-eligible share.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>
                Meterline&apos;s 20% committed-capacity reduction is a hypothetical assignment
                assumption applied once to remaining eligible spend.
              </span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </section>
  );
}

