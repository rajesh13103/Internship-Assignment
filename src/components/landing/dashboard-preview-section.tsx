import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";
import { buttonVariants } from "@/components/ui/button";

const SAMPLE_WORKLOADS = [
  {
    name: "Customer Support Chatbot",
    volume: "40k chats/mo · 2.4k in / 450 out",
    current: "GPT-4o ($540/mo)",
    recommended: "GPT-4o mini + 60% Prompt Cache ($68/mo)",
    savings: "$472/mo",
  },
  {
    name: "Nightly Ticket Classification",
    volume: "200k tickets/mo · 900 in / 40 out",
    current: "Claude Sonnet 4 ($564/mo)",
    recommended: "DeepSeek Chat + 24h Batch ($39/mo)",
    savings: "$525/mo",
  },
  {
    name: "Internal Code Review & Docs",
    volume: "35k runs/mo · 8k in / 1.2k out",
    current: "Claude Opus-class ($3,716/mo)",
    recommended: "Smart Route + Cache + Batch ($1,383/mo)",
    savings: "$2,333/mo",
  },
];

export function DashboardPreviewSection() {
  return (
    <section className="border-b border-slate-800/70 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Sample Output"
          title="Clear, shareable numbers engineers actually trust"
          description="See current spend, optimized spend, annual projection, and per-workload recommendations on a single screen."
        />

        <Card className="mt-12 overflow-hidden border-slate-800 bg-[#0A1120] p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
            <div className="flex items-center gap-2 text-xs text-amber-300">
              <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Illustrative Sample Data — Figures below demonstrate output structure, not
                real customer results.
              </span>
            </div>
            <Badge variant="amber">Illustrative Demo</Badge>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-[#070B14] p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Current Monthly Expenditure
              </p>
              <p className="mt-2 font-mono text-3xl font-semibold text-slate-100">
                $4,820
              </p>
              <p className="mt-1 text-xs text-slate-400">Across 3 illustrative workloads</p>
            </div>

            <div className="rounded-xl border border-teal-500/35 bg-teal-500/5 p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-teal-300">
                Optimized Monthly Expenditure
              </p>
              <p className="mt-2 font-mono text-3xl font-semibold text-teal-300">
                $1,490
              </p>
              <p className="mt-1 text-xs text-teal-400/80">
                Includes sequential model, cache, batch &amp; routing levers
              </p>
            </div>

            <div className="rounded-xl border border-cyan-500/35 bg-cyan-500/5 p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-cyan-300">
                Potential Annual Savings
              </p>
              <p className="mt-2 font-mono text-3xl font-semibold text-cyan-300">
                $39,960
              </p>
              <p className="mt-1 text-xs text-cyan-400/80">
                $3,330/mo · 69.1% reduction (pre-committed discount)
              </p>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto rounded-xl border border-slate-800 bg-[#070B14]">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Workload</th>
                  <th className="px-4 py-3 font-medium">Current</th>
                  <th className="px-4 py-3 font-medium">Recommended Change</th>
                  <th className="px-4 py-3 text-right font-medium">Est. Savings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {SAMPLE_WORKLOADS.map((row) => (
                  <tr key={row.name} className="hover:bg-slate-900/40">
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-100">{row.name}</p>
                      <p className="text-xs text-slate-400">{row.volume}</p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-300">
                      {row.current}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-teal-300">
                      {row.recommended}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold text-cyan-300">
                      {row.savings}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <p className="text-xs text-slate-400">
              Your actual savings depend on your token counts, quality constraints, and batch
              eligibility.
            </p>
            <Link
              href="/analyze"
              className={buttonVariants({ variant: "primary", size: "md" })}
            >
              Calculate My Real Numbers
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </Card>
      </div>
    </section>
  );
}

