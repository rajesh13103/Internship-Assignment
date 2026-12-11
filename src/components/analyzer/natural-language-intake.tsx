"use client";

import * as React from "react";
import { AlertCircle, Eraser, Sparkles, Wand2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { NotificationBanner } from "@/components/ui/notification";
import { Skeleton } from "@/components/ui/spinner";
import {
  MAX_INTAKE_DESCRIPTION_LENGTH,
  MIN_INTAKE_DESCRIPTION_LENGTH,
  type IntakeExtractionResponse,
} from "@/lib/validation/intake";

const EXAMPLE_DESCRIPTIONS = [
  {
    label: "Support bot + nightly ticket tagger",
    text: "We operate a customer support chatbot using GPT-4-class models. We receive approximately 40,000 requests every month. Each request contains around 2,500 input tokens and generates 500 output tokens. We also run a nightly ticket classification job with 200,000 requests. Most chatbot requests use the same long system prompt.",
  },
  {
    label: "Claude coding agent + Gemini RAG",
    text: "Our engineering team runs Claude Opus 5.5 for an internal code generation agent handling 12,000 runs/month averaging 6,000 input tokens and 1,500 output tokens. We also power a customer docs Q&A search on Gemini 2.5 Pro with 80,000 queries/month, ~3,000 input tokens (mostly repeated docs prefix), and 350 output tokens.",
  },
  {
    label: "Incomplete description (shows missing fields)",
    text: "We run a customer onboarding assistant on Claude and an internal email summarizer every night.",
  },
];

export interface NaturalLanguageIntakeProps {
  description: string;
  onDescriptionChange: (value: string) => void;
  onExtracted: (result: IntakeExtractionResponse) => void;
  onSwitchToManual: () => void;
}

export function NaturalLanguageIntake({
  description,
  onDescriptionChange,
  onExtracted,
  onSwitchToManual,
}: NaturalLanguageIntakeProps) {
  const [loading, setLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const trimmedLength = description.trim().length;
  const isTooLong = description.length > MAX_INTAKE_DESCRIPTION_LENGTH;
  const isTooShort = trimmedLength < MIN_INTAKE_DESCRIPTION_LENGTH;

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (trimmedLength === 0) {
      setErrorMessage("Please describe your AI workload before analyzing.");
      return;
    }
    if (isTooShort) {
      setErrorMessage(
        `Please write at least ${MIN_INTAKE_DESCRIPTION_LENGTH} characters so we can identify your workloads.`
      );
      return;
    }
    if (isTooLong) {
      setErrorMessage(
        `Description exceeds ${MAX_INTAKE_DESCRIPTION_LENGTH.toLocaleString()} characters.`
      );
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });

      const payload = (await response.json()) as
        | { ok: true; data: IntakeExtractionResponse }
        | { ok: false; message?: string };

      if (!response.ok || !payload.ok) {
        setErrorMessage(
          !payload.ok && payload.message
            ? payload.message
            : "Unable to extract workload details right now. Please try manual entry."
        );
        return;
      }

      onExtracted(payload.data);
    } catch {
      setErrorMessage(
        "Network error reaching the AI intake endpoint. Your description is preserved—please retry or switch to manual entry."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-slate-800 bg-[#0B1221]/95">
      <CardHeader className="border-b border-slate-800/80 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge variant="teal">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Option A · AI-Assisted Extraction
            </Badge>
          </div>
          <span className="font-mono text-xs text-slate-400">
            {description.length} / {MAX_INTAKE_DESCRIPTION_LENGTH.toLocaleString()} chars
          </span>
        </div>
        <CardTitle className="mt-2">Describe your AI workload in plain English</CardTitle>
        <CardDescription>
          We extract structured workload fields for you to review and edit. Cost math is
          never performed by the LLM—it runs only after you confirm the numbers.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        {/* Example prompt pills */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-400">Try an example description:</p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_DESCRIPTIONS.map((ex) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => {
                  onDescriptionChange(ex.text);
                  setErrorMessage(null);
                }}
                className="rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-300 transition hover:border-teal-500/50 hover:text-teal-200 cursor-pointer"
              >
                {ex.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAnalyze} className="space-y-4">
          <Textarea
            label="Your LLM workload description"
            rows={5}
            maxLength={MAX_INTAKE_DESCRIPTION_LENGTH + 100}
            value={description}
            onChange={(e) => {
              onDescriptionChange(e.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder="Tell us how your application uses AI APIs. For example, we process 50,000 customer support conversations per month using GPT models..."
            error={
              isTooLong
                ? `Maximum ${MAX_INTAKE_DESCRIPTION_LENGTH.toLocaleString()} characters exceeded.`
                : undefined
            }
          />

          {loading && (
            <div
              role="status"
              aria-live="polite"
              className="space-y-2 rounded-xl border border-teal-500/25 bg-teal-500/5 p-4"
            >
              <p className="text-xs font-medium text-teal-300">
                Extracting structured workloads and flagging inferred values...
              </p>
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          )}

          {errorMessage && (
            <NotificationBanner tone="error" title="AI intake fallback">
              <p>{errorMessage}</p>
              <button
                type="button"
                onClick={onSwitchToManual}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-300 underline underline-offset-4 hover:text-teal-200 cursor-pointer"
              >
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Continue with Manual Entry instead
              </button>
            </NotificationBanner>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  onDescriptionChange("");
                  setErrorMessage(null);
                }}
                disabled={loading || description.length === 0}
              >
                <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onSwitchToManual}
              >
                Switch to Manual Entry
              </Button>
            </div>

            <Button type="submit" variant="primary" size="lg" loading={loading}>
              <Wand2 className="h-4 w-4" aria-hidden="true" />
              Analyze Workload
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

