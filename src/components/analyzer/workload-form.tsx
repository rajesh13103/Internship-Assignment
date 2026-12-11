"use client";

import * as React from "react";
import { Calculator, Plus, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NotificationBanner } from "@/components/ui/notification";
import { WorkloadRow } from "@/components/analyzer/workload-row";
import { createEmptyWorkload, SAMPLE_WORKLOAD_PRESETS } from "@/lib/pricing/presets";
import { workloadArraySchema } from "@/lib/validation/workload";
import type { WorkloadInput } from "@/lib/engine/types";

const STORAGE_KEY = "tokentrim_workloads_v1";

export interface WorkloadFormProps {
  externalWorkloads?: WorkloadInput[] | null;
  onAnalyze: (workloads: WorkloadInput[]) => void;
  onResetResults: () => void;
}

export function WorkloadForm({
  externalWorkloads,
  onAnalyze,
  onResetResults,
}: WorkloadFormProps) {
  const [workloads, setWorkloads] = React.useState<WorkloadInput[]>(() => [
    createEmptyWorkload(1),
  ]);
  const [hydrated, setHydrated] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<
    Record<string, Record<string, string>>
  >({});
  const [formError, setFormError] = React.useState<string | null>(null);

  // Sync confirmed AI-extracted workloads into the manual form when provided
  React.useEffect(() => {
    if (externalWorkloads && externalWorkloads.length > 0) {
      setWorkloads(externalWorkloads);
      setFieldErrors({});
      setFormError(null);
    }
  }, [externalWorkloads]);

  // Restore saved draft from localStorage after mount to avoid hydration mismatch
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const validated = workloadArraySchema.safeParse(parsed);
        if (validated.success) {
          setWorkloads(validated.data);
        }
      }
    } catch {
      // Ignore corrupt localStorage payloads
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist draft across page reloads
  React.useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workloads));
    } catch {
      // Ignore storage quota errors
    }
  }, [workloads, hydrated]);

  const handleRowChange = (index: number, updated: WorkloadInput) => {
    setWorkloads((prev) => prev.map((item, i) => (i === index ? updated : item)));
    setFieldErrors((prev) => {
      if (!prev[updated.id]) return prev;
      const copy = { ...prev };
      delete copy[updated.id];
      return copy;
    });
    setFormError(null);
  };

  const handleAddRow = () => {
    if (workloads.length >= 20) {
      setFormError("Maximum of 20 workload entries per analysis.");
      return;
    }
    setWorkloads((prev) => [...prev, createEmptyWorkload(prev.length + 1)]);
  };

  const handleRemoveRow = (index: number) => {
    if (workloads.length <= 1) return;
    setWorkloads((prev) => prev.filter((_, i) => i !== index));
    setFormError(null);
  };

  const handleLoadPreset = (presetWorkloads: WorkloadInput[]) => {
    const cloned = presetWorkloads.map((w, idx) => ({
      ...w,
      id: `${w.id}-${Date.now()}-${idx}`,
    }));
    setWorkloads(cloned);
    setFieldErrors({});
    setFormError(null);
    onAnalyze(cloned);
  };

  const handleReset = () => {
    const fresh = [createEmptyWorkload(1)];
    setWorkloads(fresh);
    setFieldErrors({});
    setFormError(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    onResetResults();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = workloadArraySchema.safeParse(workloads);

    if (!parsed.success) {
      const nextErrors: Record<string, Record<string, string>> = {};
      for (const issue of parsed.error.issues) {
        const rowIndex = issue.path[0];
        const fieldName = issue.path[1];
        if (typeof rowIndex === "number" && typeof fieldName === "string") {
          const rowId = workloads[rowIndex]?.id;
          if (rowId) {
            nextErrors[rowId] = nextErrors[rowId] ?? {};
            nextErrors[rowId][fieldName] = issue.message;
          }
        }
      }
      setFieldErrors(nextErrors);
      setFormError("Please fix the highlighted workload fields before calculating.");
      return;
    }

    setFieldErrors({});
    setFormError(null);
    onAnalyze(parsed.data);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Quick presets bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-[#0D1424] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-300 sm:text-sm">
          <Sparkles className="h-4 w-4 shrink-0 text-teal-300" aria-hidden="true" />
          <span>Try a realistic preset or configure your own workloads below:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_WORKLOAD_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => handleLoadPreset(preset.workloads)}
              title={preset.description}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      {formError && (
        <NotificationBanner tone="error" title="Validation error">
          {formError}
        </NotificationBanner>
      )}

      {/* Workload cards */}
      <div className="space-y-4">
        {workloads.map((wl, index) => (
          <WorkloadRow
            key={wl.id}
            workload={wl}
            index={index}
            canRemove={workloads.length > 1}
            errors={fieldErrors[wl.id] ?? {}}
            onChange={(updated) => handleRowChange(index, updated)}
            onRemove={() => handleRemoveRow(index)}
          />
        ))}
      </div>

      {/* Form actions */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-800/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" size="md" onClick={handleAddRow}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Another Workload
          </Button>
          <Button type="button" variant="ghost" size="md" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset Form
          </Button>
        </div>

        <Button type="submit" variant="primary" size="lg">
          <Calculator className="h-4 w-4" aria-hidden="true" />
          Calculate Cost &amp; Savings
        </Button>
      </div>
    </form>
  );
}

