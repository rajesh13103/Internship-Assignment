import Link from "next/link";
import { ArrowRight, Lock, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

export const metadata = {
  title: "Pricing Methodology & Privacy",
  description:
    "How TokenTrim calculates deterministic LLM savings without double-counting and protects user privacy.",
};

const PIPELINE_STEPS = [
  {
    step: "1. Current Baseline",
    detail:
      "Monthly spend = (requests * avg_input_tokens * input_price / 1e6) + (requests * avg_output_tokens * output_price / 1e6).",
  },
  {
    step: "2. Model Downgrade",
    detail:
      "Selects the lowest-cost model whose task-specific quality tier meets your requirement (must_stay_frontier, good_enough, or cheapest_that_works).",
  },
  {
    step: "3. Prompt Caching",
    detail:
      "Applies the selected model's actual cache-read and cache-write rates only if the repeated prefix meets the provider's minimum cacheable token threshold.",
  },
  {
    step: "4. Batch Processing",
    detail:
      "Applies provider-published 24-hour async batch discounts strictly to the batch-eligible traffic share, on models that support batch APIs.",
  },
  {
    step: "5. Smart Routing",
    detail:
      "On remaining non-batch traffic, routes straightforward queries to a qualifying economy model using an explicitly stated split.",
  },
  {
    step: "6. Meterline Committed Capacity (Hypothetical)",
    detail:
      "Applies the assignment's assumed flat 20% discount to remaining eligible list-price spend, clearly separated as a hypothetical offer.",
  },
];

export default function MethodologyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#070B14] text-slate-50">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-16 sm:px-6">
        <Badge variant="teal" className="mb-4">
          Methodology &amp; Privacy
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
          How TokenTrim calculates savings—and protects your data
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
          Every figure produced by TokenTrim comes from deterministic TypeScript formulas
          grounded in published provider pricing pages. An LLM is used solely for optional
          plain-English intake parsing and never touches cost arithmetic.
        </p>

        <section id="pipeline" className="mt-12 space-y-4">
          <h2 className="text-xl font-semibold text-slate-100">
            Sequential Optimization Pipeline (No Double-Counting)
          </h2>
          <p className="text-sm text-slate-400">
            Optimization levers interact—for instance, prompt caching savings on an
            expensive model you just replaced are not real savings. Each step operates on
            the remaining spend after the previous step:
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            {PIPELINE_STEPS.map((item) => (
              <Card key={item.step}>
                <CardHeader>
                  <CardTitle className="text-base text-teal-300">{item.step}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-slate-300">{item.detail}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section id="privacy" className="mt-14 space-y-4">
          <h2 className="text-xl font-semibold text-slate-100">
            Privacy &amp; Data Handling
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader className="flex-row items-center gap-2.5 space-y-0">
                <Lock className="h-5 w-5 text-teal-300" aria-hidden="true" />
                <CardTitle className="text-base">No Login, Browser-Local Drafts</CardTitle>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-slate-400">
                You can analyze workloads and view complete savings results without creating
                an account. Form inputs stay in your browser unless you opt to save a report.
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-center gap-2.5 space-y-0">
                <ShieldCheck className="h-5 w-5 text-cyan-300" aria-hidden="true" />
                <CardTitle className="text-base">Sanitized Public Report URLs</CardTitle>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-slate-400">
                When you save a report via email, your email address and company name are
                filtered out server-side and never appear on public share links.
              </CardContent>
            </Card>
          </div>
        </section>

        <div className="mt-12">
          <Link href="/analyze" className={buttonVariants({ variant: "primary", size: "lg" })}>
            Analyze My AI Costs
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}

