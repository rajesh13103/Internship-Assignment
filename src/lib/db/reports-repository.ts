import { createHash, randomBytes } from "crypto";
import { optimizeWorkloads } from "@/lib/engine/cost-engine";
import type {
  OptimizationSummary,
  WorkloadInput,
  WorkloadOptimizationResult,
} from "@/lib/engine/types";
import { getSupabaseServerClient } from "@/lib/db/supabase";
import {
  normalizeEmail,
  publicReportDtoSchema,
  publicSlugSchema,
  type PublicReportDto,
} from "@/lib/validation/reports";

export interface SavedReportRecord {
  reportId: string;
  publicSlug: string;
  deduplicated: boolean;
  createdAt: string;
  summary: OptimizationSummary;
}

export interface LeadRecordResult {
  leadId: string;
  reportId: string;
  publicSlug: string;
  duplicateLead: boolean;
  emailDeliveryStatus: "pending" | "sent" | "skipped" | "failed";
}

export interface PriceAlertResult {
  subscriptionId: string;
  duplicateSubscription: boolean;
  status: "early_access" | "active";
}

export interface ReportsStore {
  saveReport(params: {
    workloads: WorkloadInput[];
    idempotencyKey?: string;
  }): Promise<SavedReportRecord>;
  getPublicReportBySlug(slug: string): Promise<PublicReportDto | null>;
  upsertLeadForReport(params: {
    publicSlug: string;
    email: string;
    companyName?: string;
    role?: string;
    monthlySpendBand?: string;
    consentAccepted: boolean;
  }): Promise<LeadRecordResult | null>;
  updateLeadEmailStatus(
    leadId: string,
    status: "sent" | "skipped" | "failed"
  ): Promise<void>;
  upsertPriceAlert(params: {
    email: string;
    modelsWatched: string[];
    publicSlug?: string;
    consentAccepted: boolean;
  }): Promise<PriceAlertResult>;
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "Supabase database is not configured on the server. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

export function generatePublicSlug(): string {
  // 9 random bytes -> 12 URL-safe base64url chars (no ambiguous punctuation)
  return randomBytes(9).toString("base64url");
}

export function buildSubmissionHash(
  workloads: WorkloadInput[],
  idempotencyKey?: string
): string {
  const canonical = idempotencyKey
    ? `idem:${idempotencyKey}`
    : JSON.stringify(
        workloads.map((w) => ({
          name: w.name.trim(),
          provider: w.provider,
          modelId: w.modelId,
          monthlyRequests: w.monthlyRequests,
          avgInputTokens: w.avgInputTokens,
          avgOutputTokens: w.avgOutputTokens,
          taskType: w.taskType,
          qualityRequirement: w.qualityRequirement,
          repeatedPrefixPct: w.repeatedPrefixPct,
          batchEligiblePct: w.batchEligiblePct,
        }))
      ) +
      ":" +
      new Date().toISOString().slice(0, 10);

  return createHash("sha256").update(canonical).digest("hex");
}

/**
 * Projects raw database rows into a strict PublicReportDto.
 * Explicitly strips email, companyName, leads, and internal database UUIDs.
 */
export function sanitizeToPublicReportDto(raw: {
  public_slug: string;
  created_at: string;
  expires_at?: string | null;
  current_monthly_usd: number | string;
  pre_committed_monthly_usd: number | string;
  optimized_monthly_usd: number | string;
  monthly_savings_usd: number | string;
  annual_savings_usd: number | string;
  savings_pct: number | string;
  optimization_breakdown: {
    currentAnnualUsd?: number;
    preCommittedSavingsUsd?: number;
    preCommittedReductionPct?: number;
    leverTotals: OptimizationSummary["leverTotals"];
  };
  workloads: WorkloadOptimizationResult[];
}): PublicReportDto {
  const currentMonthlyUsd = Number(raw.current_monthly_usd);
  const preCommittedMonthlyUsd = Number(raw.pre_committed_monthly_usd);
  const optimizedMonthlyUsd = Number(raw.optimized_monthly_usd);
  const monthlySavingsUsd = Number(raw.monthly_savings_usd);
  const annualSavingsUsd = Number(raw.annual_savings_usd);
  const reductionPct = Number(raw.savings_pct);

  const preCommittedSavingsUsd =
    raw.optimization_breakdown.preCommittedSavingsUsd ??
    Math.max(0, currentMonthlyUsd - preCommittedMonthlyUsd);

  const dto: PublicReportDto = {
    publicSlug: raw.public_slug,
    createdAt: raw.created_at,
    expiresAt: raw.expires_at ?? null,
    summary: {
      currentMonthlyUsd,
      currentAnnualUsd:
        raw.optimization_breakdown.currentAnnualUsd ?? currentMonthlyUsd * 12,
      preCommittedMonthlyUsd,
      preCommittedSavingsUsd,
      preCommittedReductionPct:
        raw.optimization_breakdown.preCommittedReductionPct ??
        (currentMonthlyUsd > 0
          ? (preCommittedSavingsUsd / currentMonthlyUsd) * 100
          : 0),
      optimizedMonthlyUsd,
      monthlySavingsUsd,
      annualSavingsUsd,
      reductionPct,
      leverTotals: raw.optimization_breakdown.leverTotals,
      workloads: raw.workloads,
    },
  };

  return publicReportDtoSchema.parse(dto);
}

export function createSupabaseReportsStore(): ReportsStore {
  return {
    async saveReport({ workloads, idempotencyKey }) {
      const supabase = getSupabaseServerClient();
      if (!supabase) throw new DatabaseNotConfiguredError();

      // Always recalculate deterministically on the server — never trust client totals
      const summary = optimizeWorkloads(workloads);
      const submissionHash = buildSubmissionHash(workloads, idempotencyKey);

      // Deduplicate accidental repeated submissions
      const { data: existing } = await supabase
        .from("reports")
        .select("id, public_slug, created_at")
        .eq("submission_hash", submissionHash)
        .maybeSingle();

      if (existing) {
        return {
          reportId: existing.id as string,
          publicSlug: existing.public_slug as string,
          deduplicated: true,
          createdAt: existing.created_at as string,
          summary,
        };
      }

      const publicSlug = generatePublicSlug();
      const { data: insertedReport, error: reportError } = await supabase
        .from("reports")
        .insert({
          public_slug: publicSlug,
          submission_hash: submissionHash,
          current_monthly_usd: summary.currentMonthlyUsd,
          pre_committed_monthly_usd: summary.preCommittedMonthlyUsd,
          optimized_monthly_usd: summary.optimizedMonthlyUsd,
          monthly_savings_usd: summary.monthlySavingsUsd,
          annual_savings_usd: summary.annualSavingsUsd,
          savings_pct: Number(summary.reductionPct.toFixed(2)),
          optimization_breakdown: {
            currentAnnualUsd: summary.currentAnnualUsd,
            preCommittedSavingsUsd: summary.preCommittedSavingsUsd,
            preCommittedReductionPct: summary.preCommittedReductionPct,
            leverTotals: summary.leverTotals,
          },
        })
        .select("id, public_slug, created_at")
        .single();

      if (reportError || !insertedReport) {
        throw new Error(reportError?.message ?? "Failed to persist report.");
      }

      const reportId = insertedReport.id as string;

      const workloadRows = workloads.map((wl, idx) => ({
        report_id: reportId,
        workload_name: wl.name,
        provider: wl.provider,
        model_id: wl.modelId,
        monthly_requests: wl.monthlyRequests,
        avg_input_tokens: wl.avgInputTokens,
        avg_output_tokens: wl.avgOutputTokens,
        task_type: wl.taskType,
        quality_requirement: wl.qualityRequirement,
        repeated_prefix_pct: wl.repeatedPrefixPct,
        batch_eligible_pct: wl.batchEligiblePct,
        optimization_result: summary.workloads[idx],
      }));

      const { error: workloadsError } = await supabase
        .from("workloads")
        .insert(workloadRows);

      if (workloadsError) {
        // Compensating rollback to avoid orphaned report without workloads
        await supabase.from("reports").delete().eq("id", reportId);
        throw new Error(workloadsError.message);
      }

      return {
        reportId,
        publicSlug: insertedReport.public_slug as string,
        deduplicated: false,
        createdAt: insertedReport.created_at as string,
        summary,
      };
    },

    async getPublicReportBySlug(slug) {
      const validSlug = publicSlugSchema.safeParse(slug);
      if (!validSlug.success) return null;

      const supabase = getSupabaseServerClient();
      if (!supabase) return null;

      // Never select leads or internal private fields on public retrieval
      const { data: reportRow, error: reportError } = await supabase
        .from("reports")
        .select(
          "id, public_slug, created_at, expires_at, current_monthly_usd, pre_committed_monthly_usd, optimized_monthly_usd, monthly_savings_usd, annual_savings_usd, savings_pct, optimization_breakdown"
        )
        .eq("public_slug", validSlug.data)
        .maybeSingle();

      if (reportError || !reportRow) return null;

      const { data: workloadRows, error: workloadError } = await supabase
        .from("workloads")
        .select("optimization_result")
        .eq("report_id", reportRow.id)
        .order("created_at", { ascending: true });

      if (workloadError || !workloadRows) return null;

      const workloads = workloadRows.map(
        (row) => row.optimization_result as WorkloadOptimizationResult
      );

      return sanitizeToPublicReportDto({
        public_slug: reportRow.public_slug as string,
        created_at: reportRow.created_at as string,
        expires_at: (reportRow.expires_at as string | null) ?? null,
        current_monthly_usd: reportRow.current_monthly_usd as number | string,
        pre_committed_monthly_usd: reportRow.pre_committed_monthly_usd as number | string,
        optimized_monthly_usd: reportRow.optimized_monthly_usd as number | string,
        monthly_savings_usd: reportRow.monthly_savings_usd as number | string,
        annual_savings_usd: reportRow.annual_savings_usd as number | string,
        savings_pct: reportRow.savings_pct as number | string,
        optimization_breakdown: reportRow.optimization_breakdown as {
          currentAnnualUsd?: number;
          preCommittedSavingsUsd?: number;
          preCommittedReductionPct?: number;
          leverTotals: OptimizationSummary["leverTotals"];
        },
        workloads,
      });
    },

    async upsertLeadForReport({
      publicSlug,
      email,
      companyName,
      role,
      monthlySpendBand,
      consentAccepted,
    }) {
      const validSlug = publicSlugSchema.safeParse(publicSlug);
      if (!validSlug.success) return null;

      const supabase = getSupabaseServerClient();
      if (!supabase) throw new DatabaseNotConfiguredError();

      const { data: reportRow } = await supabase
        .from("reports")
        .select("id, public_slug")
        .eq("public_slug", validSlug.data)
        .maybeSingle();

      if (!reportRow) return null;

      const normalized = normalizeEmail(email);
      const reportId = reportRow.id as string;

      const { data: existingLead } = await supabase
        .from("leads")
        .select("id, email_delivery_status")
        .eq("report_id", reportId)
        .eq("email", normalized)
        .maybeSingle();

      if (existingLead) {
        return {
          leadId: existingLead.id as string,
          reportId,
          publicSlug: reportRow.public_slug as string,
          duplicateLead: true,
          emailDeliveryStatus:
            (existingLead.email_delivery_status as LeadRecordResult["emailDeliveryStatus"]) ??
            "pending",
        };
      }

      const { data: insertedLead, error: leadError } = await supabase
        .from("leads")
        .insert({
          report_id: reportId,
          email: normalized,
          company_name: companyName?.trim() || null,
          role: role?.trim() || null,
          monthly_spend_band: monthlySpendBand || null,
          consent_accepted: consentAccepted,
          email_delivery_status: "pending",
        })
        .select("id, email_delivery_status")
        .single();

      if (leadError || !insertedLead) {
        throw new Error(leadError?.message ?? "Failed to record lead.");
      }

      return {
        leadId: insertedLead.id as string,
        reportId,
        publicSlug: reportRow.public_slug as string,
        duplicateLead: false,
        emailDeliveryStatus: "pending",
      };
    },

    async updateLeadEmailStatus(leadId, status) {
      const supabase = getSupabaseServerClient();
      if (!supabase) return;

      await supabase
        .from("leads")
        .update({
          email_delivery_status: status,
          email_sent_at: status === "sent" ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", leadId);
    },

    async upsertPriceAlert({ email, modelsWatched, publicSlug, consentAccepted }) {
      const supabase = getSupabaseServerClient();
      if (!supabase) throw new DatabaseNotConfiguredError();

      const normalized = normalizeEmail(email);

      let reportId: string | null = null;
      if (publicSlug) {
        const { data: reportRow } = await supabase
          .from("reports")
          .select("id")
          .eq("public_slug", publicSlug)
          .maybeSingle();
        reportId = (reportRow?.id as string | undefined) ?? null;
      }

      const { data: existing } = await supabase
        .from("price_alert_subscriptions")
        .select("id, subscription_status")
        .eq("email", normalized)
        .maybeSingle();

      if (existing) {
        await supabase
          .from("price_alert_subscriptions")
          .update({
            models_watched: modelsWatched,
            report_id: reportId,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id);

        return {
          subscriptionId: existing.id as string,
          duplicateSubscription: true,
          status: "early_access",
        };
      }

      const { data: inserted, error } = await supabase
        .from("price_alert_subscriptions")
        .insert({
          email: normalized,
          report_id: reportId,
          models_watched: modelsWatched,
          consent_accepted: consentAccepted,
          subscription_status: "early_access",
        })
        .select("id")
        .single();

      if (error || !inserted) {
        throw new Error(error?.message ?? "Failed to subscribe to pricing alerts.");
      }

      return {
        subscriptionId: inserted.id as string,
        duplicateSubscription: false,
        status: "early_access",
      };
    },
  };
}

let activeReportsStore: ReportsStore = createSupabaseReportsStore();

export function getReportsStore(): ReportsStore {
  return activeReportsStore;
}

/**
 * Test-only hook to inject a mocked ReportsStore without touching Supabase.
 */
export function setReportsStoreForTests(store: ReportsStore): void {
  activeReportsStore = store;
}

