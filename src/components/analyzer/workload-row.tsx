"use client";

import * as React from "react";
import { Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tooltip } from "@/components/ui/tooltip";
import {
  getDefaultModelForProvider,
  getModelsByProvider,
} from "@/lib/pricing/model-catalog";
import {
  PROVIDER_LIST,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
} from "@/lib/pricing/providers";
import type {
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadInput,
} from "@/lib/engine/types";

export interface WorkloadRowProps {
  workload: WorkloadInput;
  index: number;
  canRemove: boolean;
  errors: Record<string, string>;
  onChange: (updated: WorkloadInput) => void;
  onRemove: () => void;
}

export function WorkloadRow({
  workload,
  index,
  canRemove,
  errors,
  onChange,
  onRemove,
}: WorkloadRowProps) {
  const providerModels = React.useMemo(
    () => getModelsByProvider(workload.provider),
    [workload.provider]
  );

  const selectedModel = React.useMemo(
    () => providerModels.find((m) => m.id === workload.modelId) ?? providerModels[0],
    [providerModels, workload.modelId]
  );

  const handleProviderChange = (nextProvider: ProviderId) => {
    const defaultModel = getDefaultModelForProvider(nextProvider);
    onChange({
      ...workload,
      provider: nextProvider,
      modelId: defaultModel.id,
    });
  };

  const handleNumericChange = (
    field:
      | "monthlyRequests"
      | "avgInputTokens"
      | "avgOutputTokens"
      | "repeatedPrefixPct"
      | "batchEligiblePct",
    raw: string
  ) => {
    const parsed = raw === "" ? 0 : Number(raw);
    if (Number.isNaN(parsed)) return;
    onChange({
      ...workload,
      [field]: parsed,
    });
  };

  return (
    <Card className="border-slate-800 bg-[#0B1221]/95">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-2.5">
          <Badge variant="teal">Workload #{index + 1}</Badge>
          {selectedModel && (
            <span className="font-mono text-xs text-slate-400">
              ${selectedModel.inputPer1MTokensUsd}/1M in · ${selectedModel.outputPer1MTokensUsd}/1M out
            </span>
          )}
        </div>
        <Button
          type="button"
          variant="danger"
          size="sm"
          disabled={!canRemove}
          onClick={onRemove}
          aria-label={`Remove workload ${index + 1}`}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Remove
        </Button>
      </CardHeader>

      <CardContent className="pt-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Input
            label="Workload name"
            value={workload.name}
            onChange={(e) => onChange({ ...workload, name: e.target.value })}
            placeholder="e.g. Customer Support Chatbot"
            error={errors.name}
          />

          <Select
            label="Current AI provider"
            value={workload.provider}
            onChange={(e) => handleProviderChange(e.target.value as ProviderId)}
            error={errors.provider}
            options={PROVIDER_LIST.map((p) => ({ value: p.id, label: p.name }))}
          />

          <Select
            label="Current AI model"
            value={workload.modelId}
            onChange={(e) => onChange({ ...workload, modelId: e.target.value })}
            error={errors.modelId}
            options={providerModels.map((m) => ({
              value: m.id,
              label: `${m.displayName} (${m.sizeTier}) — $${m.inputPer1MTokensUsd}/$${m.outputPer1MTokensUsd}`,
            }))}
          />

          <Input
            label="Monthly requests"
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            value={workload.monthlyRequests}
            onChange={(e) => handleNumericChange("monthlyRequests", e.target.value)}
            error={errors.monthlyRequests}
            helperText="Total API calls per month"
          />

          <Input
            label="Avg input tokens / request"
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            value={workload.avgInputTokens}
            onChange={(e) => handleNumericChange("avgInputTokens", e.target.value)}
            error={errors.avgInputTokens}
            helperText="System prompt + context + user message"
          />

          <Input
            label="Avg output tokens / request"
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            value={workload.avgOutputTokens}
            onChange={(e) => handleNumericChange("avgOutputTokens", e.target.value)}
            error={errors.avgOutputTokens}
            helperText="Generated response length (~750 words = 1,000 tokens)"
          />

          <Select
            label="Task type"
            value={workload.taskType}
            onChange={(e) =>
              onChange({ ...workload, taskType: e.target.value as TaskType })
            }
            error={errors.taskType}
            options={Object.entries(TASK_TYPE_LABELS).map(([value, label]) => ({
              value,
              label,
            }))}
          />

          <Select
            label="Quality requirement"
            value={workload.qualityRequirement}
            onChange={(e) =>
              onChange({
                ...workload,
                qualityRequirement: e.target.value as QualityRequirement,
              })
            }
            error={errors.qualityRequirement}
            helperText={QUALITY_REQUIREMENT_LABELS[workload.qualityRequirement].description}
            options={Object.entries(QUALITY_REQUIREMENT_LABELS).map(([value, meta]) => ({
              value,
              label: meta.label,
            }))}
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="mb-1.5 flex items-center gap-1.5">
                <label
                  htmlFor={`prefix-${workload.id}`}
                  className="text-xs font-medium text-slate-300"
                >
                  Repeated prefix %
                </label>
                <Tooltip content="Share of input tokens that stay identical across requests (system prompt, few-shot examples, tool schemas). Used for prompt caching eligibility." />
              </div>
              <Input
                id={`prefix-${workload.id}`}
                type="number"
                min={0}
                max={100}
                step={1}
                inputMode="numeric"
                value={workload.repeatedPrefixPct}
                onChange={(e) =>
                  handleNumericChange("repeatedPrefixPct", e.target.value)
                }
                error={errors.repeatedPrefixPct}
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center gap-1.5">
                <label
                  htmlFor={`batch-${workload.id}`}
                  className="text-xs font-medium text-slate-300"
                >
                  Batch eligible %
                </label>
                <Tooltip content="Share of requests that can wait up to 24 hours for async batch API pricing (50% discount on supported providers)." />
              </div>
              <Input
                id={`batch-${workload.id}`}
                type="number"
                min={0}
                max={100}
                step={1}
                inputMode="numeric"
                value={workload.batchEligiblePct}
                onChange={(e) => handleNumericChange("batchEligiblePct", e.target.value)}
                error={errors.batchEligiblePct}
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

