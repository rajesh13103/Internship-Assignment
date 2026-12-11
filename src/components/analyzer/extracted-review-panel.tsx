"use client";

import * as React from "react";
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NotificationBanner } from "@/components/ui/notification";
import { Select } from "@/components/ui/select";
import {
  getModelById,
  getModelsByProvider,
} from "@/lib/pricing/model-catalog";
import {
  PROVIDER_LIST,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
} from "@/lib/pricing/providers";
import { workloadArraySchema } from "@/lib/validation/workload";
import type {
  ExtractedWorkloadDraft,
  WorkloadFieldKey,
} from "@/lib/validation/intake";
import type {
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadInput,
} from "@/lib/engine/types";
import { cn } from "@/lib/utils";

export interface ExtractedReviewPanelProps {
  initialDrafts: ExtractedWorkloadDraft[];
  summaryNote: string;
  onConfirm: (confirmedWorkloads: WorkloadInput[]) => void;
  onCancelToManual: () => void;
}

interface EditableDraft extends ExtractedWorkloadDraft {
  id: string;
}

function FieldOriginBadge({
  field,
  isMissing,
  inferredFields,
}: {
  field: WorkloadFieldKey;
  isMissing: boolean;
  inferredFields: WorkloadFieldKey[];
}) {
  if (isMissing) {
    return (
      <Badge variant="rose" className="text-[10px] px-2 py-0">
        Missing · Required
      </Badge>
    );
  }
  if (inferredFields.includes(field)) {
    return (
      <Badge variant="amber" className="text-[10px] px-2 py-0">
        AI inferred
      </Badge>
    );
  }
  return (
    <Badge variant="neutral" className="text-[10px] px-2 py-0">
      User provided
    </Badge>
  );
}

export function ExtractedReviewPanel({
  initialDrafts,
  summaryNote,
  onConfirm,
  onCancelToManual,
}: ExtractedReviewPanelProps) {
  const [drafts, setDrafts] = React.useState<EditableDraft[]>(() =>
    initialDrafts.map((d, idx) => ({
      ...d,
      id: `ai-wl-${Date.now()}-${idx}`,
    }))
  );
  const [validationError, setValidationError] = React.useState<string | null>(null);

  const updateDraft = (index: number, patch: Partial<EditableDraft>) => {
    setDrafts((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const next = { ...item, ...patch };
        // Remove edited fields from inferred/missing lists once user manually changes them
        const editedKeys = Object.keys(patch) as WorkloadFieldKey[];
        return {
          ...next,
          inferredFields: next.inferredFields.filter((f) => !editedKeys.includes(f)),
          missingFields: next.missingFields.filter((f) => !editedKeys.includes(f)),
        };
      })
    );
    setValidationError(null);
  };

  const handleAddDraft = () => {
    setDrafts((prev) => [
      ...prev,
      {
        id: `ai-wl-${Date.now()}-${prev.length + 1}`,
        name: `Workload ${prev.length + 1}`,
        provider: "openai",
        modelId: "gpt-4o",
        candidateModelIds: [],
        monthlyRequests: 10000,
        avgInputTokens: 1000,
        avgOutputTokens: 300,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 0,
        batchEligiblePct: 0,
        inferredFields: [],
        missingFields: [],
        confidence: "high",
        inferenceNotes: "Added manually during review.",
      },
    ]);
  };

  const handleRemoveDraft = (index: number) => {
    if (drafts.length <= 1) return;
    setDrafts((prev) => prev.filter((_, i) => i !== index));
  };

  const hasMissingRequired = drafts.some(
    (d) =>
      d.provider === null ||
      d.modelId === null ||
      d.monthlyRequests === null ||
      d.avgInputTokens === null ||
      d.avgOutputTokens === null ||
      d.repeatedPrefixPct === null ||
      d.batchEligiblePct === null
  );

  const handleConfirmSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasMissingRequired) {
      setValidationError(
        "Please fill in or select all missing required fields highlighted in red before calculating."
      );
      return;
    }

    const candidates: WorkloadInput[] = drafts.map((d) => ({
      id: d.id,
      name: d.name,
      provider: d.provider as ProviderId,
      modelId: d.modelId as string,
      monthlyRequests: d.monthlyRequests as number,
      avgInputTokens: d.avgInputTokens as number,
      avgOutputTokens: d.avgOutputTokens as number,
      taskType: d.taskType,
      qualityRequirement: d.qualityRequirement,
      repeatedPrefixPct: d.repeatedPrefixPct as number,
      batchEligiblePct: d.batchEligiblePct as number,
    }));

    const parsed = workloadArraySchema.safeParse(candidates);
    if (!parsed.success) {
      setValidationError(
        parsed.error.issues[0]?.message ??
          "Please verify all numeric ranges (0–100% and positive token/request counts)."
      );
      return;
    }

    onConfirm(parsed.data);
  };

  return (
    <form onSubmit={handleConfirmSubmit} className="space-y-6">
      <NotificationBanner
        tone="warning"
        title="Review required before cost calculation"
      >
        <p>
          AI-generated estimates may be inaccurate. Review your workload details before
          calculating costs.
        </p>
        {summaryNote && <p className="mt-1 text-xs opacity-85">{summaryNote}</p>}
      </NotificationBanner>

      {validationError && (
        <NotificationBanner tone="error" title="Incomplete or invalid fields">
          {validationError}
        </NotificationBanner>
      )}

      <div className="space-y-4">
        {drafts.map((draft, index) => {
          const providerModels = draft.provider
            ? getModelsByProvider(draft.provider)
            : [];

          return (
            <Card key={draft.id} className="border-slate-800 bg-[#0B1221]">
              <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="teal">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    Extracted Workload #{index + 1}
                  </Badge>
                  <Badge
                    variant={
                      draft.confidence === "high"
                        ? "emerald"
                        : draft.confidence === "medium"
                          ? "amber"
                          : "rose"
                    }
                  >
                    Confidence: {draft.confidence}
                  </Badge>
                </div>

                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  disabled={drafts.length <= 1}
                  onClick={() => handleRemoveDraft(index)}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove
                </Button>
              </CardHeader>

              <CardContent className="space-y-4 pt-5">
                {draft.inferenceNotes && (
                  <p className="rounded-xl border border-slate-800 bg-[#070B14] px-3.5 py-2.5 text-xs text-slate-300">
                    <strong className="text-teal-300">Extraction note:</strong>{" "}
                    {draft.inferenceNotes}
                  </p>
                )}

                {/* Candidate model quick-pick for ambiguous names (e.g. "GPT-4-class") */}
                {draft.modelId === null && draft.candidateModelIds.length > 0 && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-amber-200">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      Ambiguous model reference — choose an exact catalog model:
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {draft.candidateModelIds.map((candId) => {
                        const spec = getModelById(candId);
                        if (!spec) return null;
                        return (
                          <button
                            key={candId}
                            type="button"
                            onClick={() =>
                              updateDraft(index, {
                                provider: spec.provider,
                                modelId: spec.id,
                              })
                            }
                            className="rounded-lg border border-amber-400/40 bg-slate-900 px-3 py-1.5 text-xs font-medium text-amber-100 transition hover:border-teal-400 hover:text-teal-200 cursor-pointer"
                          >
                            {spec.displayName} (${spec.inputPer1MTokensUsd}/$
                            {spec.outputPer1MTokensUsd})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {/* Name */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-300">
                        Workload name
                      </span>
                      <FieldOriginBadge
                        field="name"
                        isMissing={false}
                        inferredFields={draft.inferredFields}
                      />
                    </div>
                    <Input
                      aria-label={`Extracted workload ${index + 1} name`}
                      value={draft.name}
                      onChange={(e) => updateDraft(index, { name: e.target.value })}
                    />
                  </div>

                  {/* Provider */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-300">Provider</span>
                      <FieldOriginBadge
                        field="provider"
                        isMissing={draft.provider === null}
                        inferredFields={draft.inferredFields}
                      />
                    </div>
                    <Select
                      aria-label={`Extracted workload ${index + 1} provider`}
                      value={draft.provider ?? ""}
                      className={cn(
                        draft.provider === null && "border-rose-500/70",
                        draft.inferredFields.includes("provider") && "border-amber-500/50"
                      )}
                      onChange={(e) => {
                        const val = e.target.value as ProviderId | "";
                        if (!val) {
                          updateDraft(index, { provider: null, modelId: null });
                          return;
                        }
                        const models = getModelsByProvider(val);
                        updateDraft(index, {
                          provider: val,
                          modelId: models[0]?.id ?? null,
                        });
                      }}
                      options={[
                        { value: "", label: "Select provider (required)..." },
                        ...PROVIDER_LIST.map((p) => ({ value: p.id, label: p.name })),
                      ]}
                    />
                  </div>

                  {/* Model */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-300">Model</span>
                      <FieldOriginBadge
                        field="modelId"
                        isMissing={draft.modelId === null}
                        inferredFields={draft.inferredFields}
                      />
                    </div>
                    <Select
                      aria-label={`Extracted workload ${index + 1} model`}
                      value={draft.modelId ?? ""}
                      disabled={!draft.provider}
                      className={cn(
                        draft.modelId === null && "border-rose-500/70",
                        draft.inferredFields.includes("modelId") && "border-amber-500/50"
                      )}
                      onChange={(e) =>
                        updateDraft(index, {
                          modelId: e.target.value === "" ? null : e.target.value,
                        })
                      }
                      options={[
                        {
                          value: "",
                          label: draft.provider
                            ? "Select exact model (required)..."
                            : "Select provider first",
                        },
                        ...providerModels.map((m) => ({
                          value: m.id,
                          label: `${m.displayName} ($${m.inputPer1MTokensUsd}/$${m.outputPer1MTokensUsd})`,
                        })),
                      ]}
                    />
                  </div>

                  {/* Monthly Requests */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-300">
                        Monthly requests
                      </span>
                      <FieldOriginBadge
                        field="monthlyRequests"
                        isMissing={draft.monthlyRequests === null}
                        inferredFields={draft.inferredFields}
                      />
                    </div>
                    <Input
                      aria-label={`Extracted workload ${index + 1} monthly requests`}
                      type="number"
                      min={1}
                      placeholder="Enter monthly requests"
                      value={draft.monthlyRequests ?? ""}
                      className={cn(
                        draft.monthlyRequests === null && "border-rose-500/70",
                        draft.inferredFields.includes("monthlyRequests") &&
                          "border-amber-500/50"
                      )}
                      onChange={(e) =>
                        updateDraft(index, {
                          monthlyRequests:
                            e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                    />
                  </div>

                  {/* Avg Input Tokens */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-300">
                        Avg input tokens
                      </span>
                      <FieldOriginBadge
                        field="avgInputTokens"
                        isMissing={draft.avgInputTokens === null}
                        inferredFields={draft.inferredFields}
                      />
                    </div>
                    <Input
                      aria-label={`Extracted workload ${index + 1} avg input tokens`}
                      type="number"
                      min={1}
                      placeholder="e.g. 1500"
                      value={draft.avgInputTokens ?? ""}
                      className={cn(
                        draft.avgInputTokens === null && "border-rose-500/70",
                        draft.inferredFields.includes("avgInputTokens") &&
                          "border-amber-500/50"
                      )}
                      onChange={(e) =>
                        updateDraft(index, {
                          avgInputTokens:
                            e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                    />
                  </div>

                  {/* Avg Output Tokens */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-300">
                        Avg output tokens
                      </span>
                      <FieldOriginBadge
                        field="avgOutputTokens"
                        isMissing={draft.avgOutputTokens === null}
                        inferredFields={draft.inferredFields}
                      />
                    </div>
                    <Input
                      aria-label={`Extracted workload ${index + 1} avg output tokens`}
                      type="number"
                      min={1}
                      placeholder="e.g. 400"
                      value={draft.avgOutputTokens ?? ""}
                      className={cn(
                        draft.avgOutputTokens === null && "border-rose-500/70",
                        draft.inferredFields.includes("avgOutputTokens") &&
                          "border-amber-500/50"
                      )}
                      onChange={(e) =>
                        updateDraft(index, {
                          avgOutputTokens:
                            e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                    />
                  </div>

                  {/* Task Type */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-300">Task type</span>
                      <FieldOriginBadge
                        field="taskType"
                        isMissing={false}
                        inferredFields={draft.inferredFields}
                      />
                    </div>
                    <Select
                      aria-label={`Extracted workload ${index + 1} task type`}
                      value={draft.taskType}
                      onChange={(e) =>
                        updateDraft(index, { taskType: e.target.value as TaskType })
                      }
                      options={Object.entries(TASK_TYPE_LABELS).map(([value, label]) => ({
                        value,
                        label,
                      }))}
                    />
                  </div>

                  {/* Quality Requirement */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-300">
                        Quality requirement
                      </span>
                      <FieldOriginBadge
                        field="qualityRequirement"
                        isMissing={false}
                        inferredFields={draft.inferredFields}
                      />
                    </div>
                    <Select
                      aria-label={`Extracted workload ${index + 1} quality requirement`}
                      value={draft.qualityRequirement}
                      onChange={(e) =>
                        updateDraft(index, {
                          qualityRequirement: e.target.value as QualityRequirement,
                        })
                      }
                      options={Object.entries(QUALITY_REQUIREMENT_LABELS).map(
                        ([value, meta]) => ({
                          value,
                          label: meta.label,
                        })
                      )}
                    />
                  </div>

                  {/* Repeated Prefix % & Batch % */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-medium text-slate-300">
                          Prefix %
                        </span>
                        <FieldOriginBadge
                          field="repeatedPrefixPct"
                          isMissing={draft.repeatedPrefixPct === null}
                          inferredFields={draft.inferredFields}
                        />
                      </div>
                      <Input
                        aria-label={`Extracted workload ${index + 1} repeated prefix percentage`}
                        type="number"
                        min={0}
                        max={100}
                        placeholder="0-100"
                        value={draft.repeatedPrefixPct ?? ""}
                        className={cn(
                          draft.repeatedPrefixPct === null && "border-rose-500/70",
                          draft.inferredFields.includes("repeatedPrefixPct") &&
                            "border-amber-500/50"
                        )}
                        onChange={(e) =>
                          updateDraft(index, {
                            repeatedPrefixPct:
                              e.target.value === "" ? null : Number(e.target.value),
                          })
                        }
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-medium text-slate-300">
                          Batch %
                        </span>
                        <FieldOriginBadge
                          field="batchEligiblePct"
                          isMissing={draft.batchEligiblePct === null}
                          inferredFields={draft.inferredFields}
                        />
                      </div>
                      <Input
                        aria-label={`Extracted workload ${index + 1} batch eligible percentage`}
                        type="number"
                        min={0}
                        max={100}
                        placeholder="0-100"
                        value={draft.batchEligiblePct ?? ""}
                        className={cn(
                          draft.batchEligiblePct === null && "border-rose-500/70",
                          draft.inferredFields.includes("batchEligiblePct") &&
                            "border-amber-500/50"
                        )}
                        onChange={(e) =>
                          updateDraft(index, {
                            batchEligiblePct:
                              e.target.value === "" ? null : Number(e.target.value),
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-800/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="outline" size="md" onClick={handleAddDraft}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Workload Line
          </Button>
          <Button type="button" variant="ghost" size="md" onClick={onCancelToManual}>
            Edit in Manual Form
          </Button>
        </div>

        <Button type="submit" variant="primary" size="lg">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Confirm &amp; Calculate Costs
          <Calculator className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </form>
  );
}

