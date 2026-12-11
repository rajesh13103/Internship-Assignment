import Link from "next/link";
import { ArrowLeft, Calculator, Sparkles } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

export const metadata = {
  title: "Workload Analyzer",
  description: "Analyze your LLM workloads and uncover deterministic cost savings.",
};

export default function AnalyzePlaceholderPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#070B14] text-slate-50">
      <Navbar />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-16 sm:px-6">
        <Badge variant="teal" className="mb-4 w-fit">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Workload Analyzer Route Ready
        </Badge>

        <h1 className="text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
          LLM Workload Analyzer
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          This route is wired for the upcoming Phase 3 (dynamic multi-workload form) and
          Phase 4 (plain-English AI intake) implementations.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-teal-500/10 text-teal-300">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </div>
              <CardTitle className="text-base">Plain-English Intake (Phase 4)</CardTitle>
              <CardDescription>
                Describe your bots, batch jobs, and prompt lengths in natural language with
                Zod-validated structured extraction and manual review.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-slate-400">
              Protected by IP rate limiting and a hard $5/day LLM spend cap.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-300">
                <Calculator className="h-4 w-4" aria-hidden="true" />
              </div>
              <CardTitle className="text-base">Multi-Workload Form (Phase 3)</CardTitle>
              <CardDescription>
                Add multiple workloads across 6 providers, configure repeated prefix % and
                24h batch eligibility, and persist drafts across reloads.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-slate-400">
              Feeds directly into the deterministic Phase 5 cost engine.
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className={buttonVariants({ variant: "secondary", size: "md" })}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Landing Page
          </Link>
          <Link href="/methodology" className={buttonVariants({ variant: "outline", size: "md" })}>
            Review Calculation Methodology
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}

