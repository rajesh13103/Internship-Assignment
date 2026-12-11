"use client";

import * as React from "react";
import Link from "next/link";
import { Calculator, FileEdit, Sparkles } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { NaturalLanguageIntake } from "@/components/analyzer/natural-language-intake";
import { ExtractedReviewPanel } from "@/components/analyzer/extracted-review-panel";
import { WorkloadForm } from "@/components/analyzer/workload-form";
import { ResultsDashboard } from "@/components/results/results-dashboard";
import { ReportActionsPanel } from "@/components/results/report-actions-panel";
import { optimizeWorkloads } from "@/lib/engine/cost-engine";
import type { OptimizationSummary, WorkloadInput } from "@/lib/engine/types";
import type { IntakeExtractionResponse } from "@/lib/validation/intake";
import { cn } from "@/lib/utils";

type InputMode = "ai" | "manual";

export default function AnalyzePage() {
  const [mode, setMode] = React.useState<InputMode>("manual");
  const [description, setDescription] = React.useState("");
  const [extraction, setExtraction] = React.useState<IntakeExtractionResponse | null>(
    null
  );
  const [confirmedExternalWorkloads, setConfirmedExternalWorkloads] =
    React.useState<WorkloadInput[] | null>(null);
  const [analyzedWorkloads, setAnalyzedWorkloads] = React.useState<WorkloadInput[]>([]);
  const [summary, setSummary] = React.useState<OptimizationSummary | null>(null);
  const resultsRef = React.useRef<HTMLDivElement>(null);

  const handleAnalyze = (workloads: WorkloadInput[]) => {
    const result = optimizeWorkloads(workloads);
    setAnalyzedWorkloads(workloads);
    setSummary(result);

    requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const handleConfirmExtracted = (confirmed: WorkloadInput[]) => {
    setConfirmedExternalWorkloads(confirmed);
    setExtraction(null);
    setMode("manual");
    handleAnalyze(confirmed);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#070B14] text-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-6 sm:flex-row sm:items-end">
          <div>
            <Badge variant="teal" className="mb-3">
              <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
              Deterministic Cost Optimizer
            </Badge>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
              Analyze your LLM workloads
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
              Describe your AI usage in plain English or enter workload metrics directly.
              Every dollar calculation runs deterministically in TypeScript after you
              confirm your inputs.
            </p>
          </div>
          <Link
            href="/methodology"
            className="shrink-0 text-xs font-medium text-teal-300 underline decoration-teal-500/40 underline-offset-4 hover:text-teal-200 sm:text-sm"
          >
            View pricing sources &amp; math &rarr;
          </Link>
        </div>

        {/* Mode Switcher: Option A (AI Intake) vs Option B (Manual Entry) */}
        <div
          role="tablist"
          aria-label="Workload input mode"
          className="mb-6 inline-flex rounded-xl border border-slate-800 bg-[#0B1221] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "ai"}
            onClick={() => setMode("ai")}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition sm:text-sm cursor-pointer",
              mode === "ai"
                ? "bg-teal-500 text-slate-950 font-semibold shadow-sm"
                : "text-slate-300 hover:text-white"
            )}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Option A · Describe Workload (AI)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "manual"}
            onClick={() => {
              setMode("manual");
              setExtraction(null);
            }}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition sm:text-sm cursor-pointer",
              mode === "manual"
                ? "bg-teal-500 text-slate-950 font-semibold shadow-sm"
                : "text-slate-300 hover:text-white"
            )}
          >
            <FileEdit className="h-4 w-4" aria-hidden="true" />
            Option B · Manual Entry
          </button>
        </div>

        {/* Input Section */}
        {mode === "ai" ? (
          extraction ? (
            <ExtractedReviewPanel
              initialDrafts={extraction.workloads}
              summaryNote={extraction.summaryNote}
              onConfirm={handleConfirmExtracted}
              onCancelToManual={() => {
                setExtraction(null);
                setMode("manual");
              }}
            />
          ) : (
            <NaturalLanguageIntake
              description={description}
              onDescriptionChange={setDescription}
              onExtracted={(data) => setExtraction(data)}
              onSwitchToManual={() => setMode("manual")}
            />
          )
        ) : (
          <WorkloadForm
            externalWorkloads={confirmedExternalWorkloads}
            onAnalyze={handleAnalyze}
            onResetResults={() => {
              setSummary(null);
              setAnalyzedWorkloads([]);
              setConfirmedExternalWorkloads(null);
            }}
          />
        )}

        <div ref={resultsRef} className="mt-12 space-y-10">
          {summary && (
            <>
              <ResultsDashboard summary={summary} />
              <ReportActionsPanel
                workloads={analyzedWorkloads}
                summary={summary}
              />
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
