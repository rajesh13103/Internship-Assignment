import Link from "next/link";
import { ArrowRight, CheckCircle2, Play, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

export function HeroSection() {
  return (
    <section
      id="product"
      className="relative overflow-hidden border-b border-slate-800/70 pt-14 pb-20 sm:pt-20 sm:pb-24"
    >
      {/* Subtle radial glow (pure CSS gradient, no expensive blur filter pass) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-[radial-gradient(ellipse_65%_55%_at_50%_0%,rgba(20,184,166,0.16),rgba(34,211,238,0.06)_45%,transparent_75%)]"
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10">
        {/* Left copy */}
        <div className="lg:col-span-6">
          <Badge variant="teal" className="mb-5">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Free LLM API Cost Analyzer · No Login Required
          </Badge>

          <h1 className="text-4xl font-semibold tracking-tight text-slate-50 sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
            Stop Overpaying for{" "}
            <span className="bg-gradient-to-r from-teal-300 via-cyan-300 to-teal-400 bg-clip-text text-transparent">
              AI APIs.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Find cheaper models, optimize token usage, and reduce your LLM spending with
            intelligent cost analysis.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/analyze"
              prefetch={false}
              className={buttonVariants({ variant: "primary", size: "lg" })}
            >
              Analyze My AI Costs
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="#how-it-works"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Explore How It Works
            </Link>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-xs text-slate-400 sm:text-sm">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-teal-400" aria-hidden="true" />
              Deterministic math — zero AI guesswork
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-teal-400" aria-hidden="true" />
              6+ providers &amp; verified list pricing
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-teal-400" aria-hidden="true" />
              Email asked only after results
            </li>
          </ul>
        </div>

        {/* Right custom CSS/SVG illustrative preview */}
        <div className="lg:col-span-6">
          <div className="relative rounded-2xl border border-slate-800 bg-[#0B1221]/95 p-5 shadow-[0_24px_70px_-20px_rgba(0,0,0,0.85)] sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-teal-400/70" />
                <span className="ml-2 font-mono text-xs text-slate-400">
                  tokentrim.report / preview
                </span>
              </div>
              <Badge variant="amber">Illustrative Example</Badge>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-800/90 bg-[#070B14] p-3.5">
                <p className="text-[11px] font-medium text-slate-400">Current Spend</p>
                <p className="mt-1 font-mono text-lg font-semibold text-slate-200 sm:text-xl">
                  $4,820
                  <span className="text-xs font-normal text-slate-400">/mo</span>
                </p>
              </div>
              <div className="rounded-xl border border-teal-500/30 bg-teal-500/5 p-3.5">
                <p className="text-[11px] font-medium text-teal-300">Optimized</p>
                <p className="mt-1 font-mono text-lg font-semibold text-teal-300 sm:text-xl">
                  $1,490
                  <span className="text-xs font-normal text-teal-400/70">/mo</span>
                </p>
              </div>
              <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-3.5">
                <p className="text-[11px] font-medium text-cyan-300">Annual Savings</p>
                <p className="mt-1 font-mono text-lg font-semibold text-cyan-300 sm:text-xl">
                  $39,960
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Sequential Optimization Breakdown</span>
                <span className="font-mono text-teal-300">-69.1% total</span>
              </div>

              {[
                { label: "Model Downgrade", value: "-$1,940/mo", width: "78%", color: "bg-teal-400" },
                { label: "Prompt Caching", value: "-$620/mo", width: "44%", color: "bg-cyan-400" },
                { label: "Batch Processing (24h)", value: "-$410/mo", width: "31%", color: "bg-emerald-400" },
                { label: "Smart Complexity Routing", value: "-$360/mo", width: "26%", color: "bg-sky-400" },
              ].map((bar) => (
                <div key={bar.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">{bar.label}</span>
                    <span className="font-mono text-slate-200">{bar.value}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
                    <div
                      className={`h-full rounded-full ${bar.color}`}
                      style={{ width: bar.width }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-800/80 bg-[#070B14] px-3.5 py-2.5 text-xs text-slate-400">
              <span>Sample: 40k support chats + 200k ticket tags/mo</span>
              <Link
                href="/analyze"
                className="font-medium text-teal-300 hover:text-teal-200"
              >
                Run yours &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

