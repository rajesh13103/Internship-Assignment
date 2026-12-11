import { createClient } from "@supabase/supabase-js";

export const DEFAULT_DAILY_LLM_BUDGET_USD = 5.0;

/**
 * Restricted allow-list of cost-efficient extraction models with published rates per 1M tokens.
 */
export const EXTRACTION_MODEL_RATES_PER_1M: Record<
  string,
  { inputUsd: number; outputUsd: number }
> = {
  "gpt-4o-mini": { inputUsd: 0.15, outputUsd: 0.6 },
  "gpt-4.1-mini": { inputUsd: 0.4, outputUsd: 1.6 },
  "gpt-4.1-nano": { inputUsd: 0.1, outputUsd: 0.4 },
  "gpt-5-mini": { inputUsd: 0.25, outputUsd: 2.0 },
  "gpt-5-nano": { inputUsd: 0.05, outputUsd: 0.4 },
};

export interface SpendGuardStatus {
  allowed: boolean;
  spentTodayUsd: number;
  dailyBudgetUsd: number;
  backingStore: "supabase" | "memory";
}

const memoryDailySpend = new Map<string, number>();

export function resetInMemorySpendGuard(): void {
  memoryDailySpend.clear();
}

export function getTodayUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getDailyBudgetLimitUsd(): number {
  const parsed = Number(process.env.DAILY_LLM_BUDGET_USD ?? DEFAULT_DAILY_LLM_BUDGET_USD);
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_DAILY_LLM_BUDGET_USD;
  return Math.min(parsed, DEFAULT_DAILY_LLM_BUDGET_USD);
}

export function computeExtractionCallCostUsd(
  model: string,
  promptTokens: number,
  completionTokens: number
): number {
  const rates = EXTRACTION_MODEL_RATES_PER_1M[model] ?? EXTRACTION_MODEL_RATES_PER_1M["gpt-4o-mini"];
  const inputUsd = (Math.max(0, promptTokens) / 1_000_000) * rates.inputUsd;
  const outputUsd = (Math.max(0, completionTokens) / 1_000_000) * rates.outputUsd;
  return inputUsd + outputUsd;
}

function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function checkDailyLlmBudget(
  estimatedMaxCallUsd: number
): Promise<SpendGuardStatus> {
  const dailyBudgetUsd = getDailyBudgetLimitUsd();
  const dateKey = getTodayUtcDateKey();

  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("daily_llm_usage")
        .select("spent_usd")
        .eq("usage_date", dateKey)
        .maybeSingle();

      if (!error) {
        const spentTodayUsd = Number(data?.spent_usd ?? 0);
        return {
          allowed: spentTodayUsd + estimatedMaxCallUsd <= dailyBudgetUsd,
          spentTodayUsd,
          dailyBudgetUsd,
          backingStore: "supabase",
        };
      }
    } catch {
      // Fall back to in-memory tracker if Supabase table isn't ready
    }
  }

  const spentTodayUsd = memoryDailySpend.get(dateKey) ?? 0;
  return {
    allowed: spentTodayUsd + estimatedMaxCallUsd <= dailyBudgetUsd,
    spentTodayUsd,
    dailyBudgetUsd,
    backingStore: "memory",
  };
}

export async function recordLlmSpendUsd(costUsd: number): Promise<void> {
  if (!Number.isFinite(costUsd) || costUsd <= 0) return;
  const dateKey = getTodayUtcDateKey();

  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const { data } = await supabase
        .from("daily_llm_usage")
        .select("spent_usd, request_count")
        .eq("usage_date", dateKey)
        .maybeSingle();

      const nextSpent = Number(data?.spent_usd ?? 0) + costUsd;
      const nextCount = Number(data?.request_count ?? 0) + 1;

      const { error } = await supabase.from("daily_llm_usage").upsert(
        {
          usage_date: dateKey,
          spent_usd: nextSpent,
          request_count: nextCount,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "usage_date" }
      );

      if (!error) return;
    } catch {
      // Fall back to memory
    }
  }

  const prev = memoryDailySpend.get(dateKey) ?? 0;
  memoryDailySpend.set(dateKey, prev + costUsd);
}

