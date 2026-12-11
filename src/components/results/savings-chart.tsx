"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatPreciseCurrency } from "@/lib/utils";
import type { OptimizationSummary } from "@/lib/engine/types";

export interface SavingsChartProps {
  summary: OptimizationSummary;
}

interface ChartDatum {
  name: string;
  savingsUsd: number;
  color: string;
  note: string;
}

export function SavingsChart({ summary }: SavingsChartProps) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const data: ChartDatum[] = [
    {
      name: "Downgrade",
      savingsUsd: Number(summary.leverTotals.downgradeSavingsUsd.toFixed(2)),
      color: "#14b8a6",
      note: "Quality-compatible model switch",
    },
    {
      name: "Caching",
      savingsUsd: Number(summary.leverTotals.cachingSavingsUsd.toFixed(2)),
      color: "#22d3ee",
      note: "Applied on selected model only",
    },
    {
      name: "Batch",
      savingsUsd: Number(summary.leverTotals.batchSavingsUsd.toFixed(2)),
      color: "#34d399",
      note: "Applied on post-cache eligible traffic",
    },
    {
      name: "Routing",
      savingsUsd: Number(summary.leverTotals.routingSavingsUsd.toFixed(2)),
      color: "#38bdf8",
      note: "Applied on remaining non-batch traffic",
    },
  ];

  const hasAnySavings =
    data.some((d) => d.savingsUsd > 0) ||
    summary.leverTotals.committedCapacitySavingsUsd > 0;

  return (
    <Card className="border-slate-800 bg-[#0B1221]">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>Sequential Savings Contribution by Lever</CardTitle>
          <CardDescription>
            Each bar shows incremental monthly USD saved after the preceding lever—never
            independently stacked on the original baseline.
          </CardDescription>
        </div>
        <Badge variant="teal">No Double-Counting</Badge>
      </CardHeader>

      <CardContent>
        {!hasAnySavings ? (
          <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#070B14] px-4 text-center text-sm text-slate-400">
            No additional savings levers triggered for the current configuration.
          </div>
        ) : (
          <div className="h-64 min-h-[256px] w-full min-w-[240px]" aria-label="Sequential savings bar chart">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={240} minHeight={240}>
                <BarChart
                  data={data}
                  margin={{ top: 12, right: 16, left: 4, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis
                    dataKey="name"
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                    tickFormatter={(val: number) => `$${val}`}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(148,163,184,0.08)" }}
                    contentStyle={{
                      backgroundColor: "#070B14",
                      borderColor: "rgba(51,65,85,0.9)",
                      borderRadius: "0.75rem",
                      color: "#f8fafc",
                      fontSize: "12px",
                    }}
                    formatter={(value) => [
                      `${formatPreciseCurrency(Number(value ?? 0))}/mo`,
                      "Incremental Savings",
                    ]}
                  />
                  <Bar dataKey="savingsUsd" radius={[8, 8, 0, 0]} maxBarSize={64}>
                    {data.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full animate-pulse rounded-xl bg-slate-900/60" />
            )}
          </div>
        )}

        <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-slate-800/90 bg-[#070B14] p-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-medium text-slate-300">
              Separately Identified: Meterline Committed Capacity (Hypothetical 20% Off)
            </p>
            <p className="text-xs text-slate-400">
              Applied once to remaining eligible post-routing spend ({formatPreciseCurrency(summary.preCommittedMonthlyUsd)}/mo).
              Assignment assumption, not a verified commercial offer.
            </p>
          </div>
          <span className="shrink-0 font-mono text-base font-semibold text-amber-300">
            +{formatPreciseCurrency(summary.leverTotals.committedCapacitySavingsUsd)}/mo
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

