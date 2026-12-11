import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import {
  buildSubmissionHash,
  createSupabaseReportsStore,
  sanitizeToPublicReportDto,
  setReportsStoreForTests,
  type ReportsStore,
} from "@/lib/db/reports-repository";
import {
  createResendEmailSender,
  setEmailSenderForTests,
  type EmailSender,
} from "@/lib/email/resend";
import { optimizeWorkloads } from "@/lib/engine/cost-engine";
import type { WorkloadInput } from "@/lib/engine/types";
import { resetInMemoryRateLimiter } from "@/lib/security/rate-limit";
import { POST as saveReportPost } from "@/app/api/reports/route";
import { GET as getPublicReportGet } from "@/app/api/reports/[id]/route";
import { POST as submitLeadPost } from "@/app/api/leads/route";
import { POST as submitAlertPost } from "@/app/api/alerts/route";
import { generateMetadata } from "@/app/report/[id]/page";
import ReportOpenGraphImage from "@/app/report/[id]/opengraph-image";

const SAMPLE_WORKLOADS: WorkloadInput[] = [
  {
    id: "wl-1",
    name: "Support Bot",
    provider: "openai",
    modelId: "gpt-4o",
    monthlyRequests: 40000,
    avgInputTokens: 2000,
    avgOutputTokens: 400,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 50,
    batchEligiblePct: 0,
  },
];

function createInMemoryMockStore(): {
  store: ReportsStore;
  reportsBySlug: Map<
    string,
    {
      internalId: string;
      publicSlug: string;
      submissionHash: string;
      workloads: WorkloadInput[];
      summary: ReturnType<typeof optimizeWorkloads>;
      createdAt: string;
    }
  >;
  leads: Array<{
    leadId: string;
    reportId: string;
    email: string;
    companyName?: string;
    emailDeliveryStatus: "pending" | "sent" | "skipped" | "failed";
  }>;
  alerts: Map<string, { id: string; modelsWatched: string[] }>;
} {
  const reportsBySlug = new Map<
    string,
    {
      internalId: string;
      publicSlug: string;
      submissionHash: string;
      workloads: WorkloadInput[];
      summary: ReturnType<typeof optimizeWorkloads>;
      createdAt: string;
    }
  >();
  const leads: Array<{
    leadId: string;
    reportId: string;
    email: string;
    companyName?: string;
    emailDeliveryStatus: "pending" | "sent" | "skipped" | "failed";
  }> = [];
  const alerts = new Map<string, { id: string; modelsWatched: string[] }>();

  let seq = 1;

  const store: ReportsStore = {
    async saveReport({ workloads, idempotencyKey }) {
      const hash = buildSubmissionHash(workloads, idempotencyKey);
      for (const existing of reportsBySlug.values()) {
        if (existing.submissionHash === hash) {
          return {
            reportId: existing.internalId,
            publicSlug: existing.publicSlug,
            deduplicated: true,
            createdAt: existing.createdAt,
            summary: existing.summary,
          };
        }
      }

      const summary = optimizeWorkloads(workloads);
      const internalId = `00000000-0000-0000-0000-00000000000${seq++}`;
      const publicSlug = `repMock${seq}AbCdEf`;
      const createdAt = "2026-12-11T16:00:00.000Z";

      reportsBySlug.set(publicSlug, {
        internalId,
        publicSlug,
        submissionHash: hash,
        workloads,
        summary,
        createdAt,
      });

      return {
        reportId: internalId,
        publicSlug,
        deduplicated: false,
        createdAt,
        summary,
      };
    },

    async getPublicReportBySlug(slug) {
      const row = reportsBySlug.get(slug);
      if (!row) return null;

      return sanitizeToPublicReportDto({
        public_slug: row.publicSlug,
        created_at: row.createdAt,
        expires_at: "2027-12-11T16:00:00.000Z",
        current_monthly_usd: row.summary.currentMonthlyUsd,
        pre_committed_monthly_usd: row.summary.preCommittedMonthlyUsd,
        optimized_monthly_usd: row.summary.optimizedMonthlyUsd,
        monthly_savings_usd: row.summary.monthlySavingsUsd,
        annual_savings_usd: row.summary.annualSavingsUsd,
        savings_pct: Number(row.summary.reductionPct.toFixed(2)),
        optimization_breakdown: {
          currentAnnualUsd: row.summary.currentAnnualUsd,
          preCommittedSavingsUsd: row.summary.preCommittedSavingsUsd,
          preCommittedReductionPct: row.summary.preCommittedReductionPct,
          leverTotals: row.summary.leverTotals,
        },
        workloads: row.summary.workloads,
      });
    },

    async upsertLeadForReport({
      publicSlug,
      email,
      companyName,
    }) {
      const report = reportsBySlug.get(publicSlug);
      if (!report) return null;

      const normalized = email.trim().toLowerCase();
      const existing = leads.find(
        (l) => l.reportId === report.internalId && l.email === normalized
      );
      if (existing) {
        return {
          leadId: existing.leadId,
          reportId: report.internalId,
          publicSlug,
          duplicateLead: true,
          emailDeliveryStatus: existing.emailDeliveryStatus,
        };
      }

      const leadId = `lead-${leads.length + 1}`;
      leads.push({
        leadId,
        reportId: report.internalId,
        email: normalized,
        companyName,
        emailDeliveryStatus: "pending",
      });

      return {
        leadId,
        reportId: report.internalId,
        publicSlug,
        duplicateLead: false,
        emailDeliveryStatus: "pending",
      };
    },

    async updateLeadEmailStatus(leadId, status) {
      const lead = leads.find((l) => l.leadId === leadId);
      if (lead) {
        lead.emailDeliveryStatus = status;
      }
    },

    async upsertPriceAlert({ email, modelsWatched }) {
      const normalized = email.trim().toLowerCase();
      const existing = alerts.get(normalized);
      if (existing) {
        existing.modelsWatched = modelsWatched;
        return {
          subscriptionId: existing.id,
          duplicateSubscription: true,
          status: "early_access",
        };
      }
      const id = `alert-${alerts.size + 1}`;
      alerts.set(normalized, { id, modelsWatched });
      return {
        subscriptionId: id,
        duplicateSubscription: false,
        status: "early_access",
      };
    },
  };

  return { store, reportsBySlug, leads, alerts };
}

function makeJsonRequest(url: string, body: unknown, method = "POST"): NextRequest {
  return new NextRequest(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": "198.51.100.42",
    },
    body: JSON.stringify(body),
  });
}

describe("Phase 5 persistence, lead capture, email, and public reports", () => {
  let mockContext: ReturnType<typeof createInMemoryMockStore>;
  let sentEmailsCount = 0;

  beforeEach(() => {
    resetInMemoryRateLimiter();
    sentEmailsCount = 0;
    mockContext = createInMemoryMockStore();
    setReportsStoreForTests(mockContext.store);
    setEmailSenderForTests({
      async sendReportReady() {
        sentEmailsCount += 1;
        return { status: "sent", messageId: `msg-${sentEmailsCount}` };
      },
    });
  });

  afterEach(() => {
    setReportsStoreForTests(createSupabaseReportsStore());
    setEmailSenderForTests(createResendEmailSender());
  });

  it("1, 2 & 3. creates report, recalculates costs server-side, and persists workloads", async () => {
    const res = await saveReportPost(
      makeJsonRequest("http://localhost:3000/api/reports", {
        workloads: SAMPLE_WORKLOADS,
        idempotencyKey: "req-unique-1",
      })
    );

    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.publicSlug).toMatch(/^[A-Za-z0-9_-]{8,32}$/);

    const expectedSummary = optimizeWorkloads(SAMPLE_WORKLOADS);
    expect(json.summary.currentMonthlyUsd).toBeCloseTo(
      expectedSummary.currentMonthlyUsd,
      6
    );
    expect(json.summary.monthlySavingsUsd).toBeCloseTo(
      expectedSummary.monthlySavingsUsd,
      6
    );
    expect(mockContext.reportsBySlug.get(json.publicSlug)?.workloads).toHaveLength(1);
  });

  it("4. deduplicates accidental repeated report submissions", async () => {
    const first = await saveReportPost(
      makeJsonRequest("http://localhost:3000/api/reports", {
        workloads: SAMPLE_WORKLOADS,
        idempotencyKey: "dup-key-123",
      })
    );
    const second = await saveReportPost(
      makeJsonRequest("http://localhost:3000/api/reports", {
        workloads: SAMPLE_WORKLOADS,
        idempotencyKey: "dup-key-123",
      })
    );

    const j1 = await first.json();
    const j2 = await second.json();

    expect(first.status).toBe(201);
    expect(second.status).toBe(200);
    expect(j2.deduplicated).toBe(true);
    expect(j2.publicSlug).toBe(j1.publicSlug);
    expect(mockContext.reportsBySlug.size).toBe(1);
  });

  it("5. rejects invalid workloads and unsupported model IDs on save", async () => {
    const res = await saveReportPost(
      makeJsonRequest("http://localhost:3000/api/reports", {
        workloads: [
          {
            ...SAMPLE_WORKLOADS[0],
            modelId: "invented-model-id",
            monthlyRequests: -5,
          },
        ],
      })
    );

    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.ok).toBe(false);
  });

  it("6 & 7. validates & normalizes lead emails and prevents duplicate email sends", async () => {
    const badRes = await submitLeadPost(
      makeJsonRequest("http://localhost:3000/api/leads", {
        email: "not-an-email",
        consentAccepted: true,
        workloads: SAMPLE_WORKLOADS,
      })
    );
    expect(badRes.status).toBe(400);

    const first = await submitLeadPost(
      makeJsonRequest("http://localhost:3000/api/leads", {
        email: "  CTO@Acme.DEV ",
        companyName: "Secret Startup Inc",
        consentAccepted: true,
        workloads: SAMPLE_WORKLOADS,
        idempotencyKey: "lead-rep-1",
      })
    );
    expect(first.status).toBe(200);
    const firstJson = await first.json();
    expect(firstJson.emailStatus).toBe("sent");
    expect(sentEmailsCount).toBe(1);
    expect(mockContext.leads[0].email).toBe("cto@acme.dev");

    // Second submission for same report & email must NOT send a duplicate email
    const second = await submitLeadPost(
      makeJsonRequest("http://localhost:3000/api/leads", {
        email: "cto@acme.dev",
        companyName: "Secret Startup Inc",
        consentAccepted: true,
        publicSlug: firstJson.publicSlug,
      })
    );
    const secondJson = await second.json();
    expect(second.status).toBe(200);
    expect(secondJson.duplicateLead).toBe(true);
    expect(secondJson.emailStatus).toBe("already_sent");
    expect(sentEmailsCount).toBe(1);
  });

  it("8. validates price-alert subscriptions and handles duplicates", async () => {
    const invalid = await submitAlertPost(
      makeJsonRequest("http://localhost:3000/api/alerts", {
        email: "dev@example.com",
        modelsWatched: ["llama-3.1-8b-instant"],
        consentAccepted: false,
      })
    );
    expect(invalid.status).toBe(400);

    const created = await submitAlertPost(
      makeJsonRequest("http://localhost:3000/api/alerts", {
        email: "DEV@Example.com",
        modelsWatched: ["llama-3.1-8b-instant"],
        consentAccepted: true,
      })
    );
    expect(created.status).toBe(201);

    const updated = await submitAlertPost(
      makeJsonRequest("http://localhost:3000/api/alerts", {
        email: "dev@example.com",
        modelsWatched: ["llama-3.1-8b-instant", "gpt-5-nano"],
        consentAccepted: true,
      })
    );
    expect(updated.status).toBe(200);
    const updatedJson = await updated.json();
    expect(updatedJson.duplicateSubscription).toBe(true);
  });

  it("9. saves report honestly even when RESEND_API_KEY is missing", async () => {
    const prevKey = process.env.RESEND_API_KEY;
    delete process.env.RESEND_API_KEY;
    setEmailSenderForTests(createResendEmailSender());

    const res = await submitLeadPost(
      makeJsonRequest("http://localhost:3000/api/leads", {
        email: "founder@example.com",
        consentAccepted: true,
        workloads: SAMPLE_WORKLOADS,
      })
    );

    if (prevKey) process.env.RESEND_API_KEY = prevKey;

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.emailStatus).toBe("skipped");
    expect(json.publicSlug).toBeTruthy();
  });

  it("10. preserves saved report when Resend delivery fails", async () => {
    const failingSender: EmailSender = {
      async sendReportReady() {
        return { status: "failed", error: "Simulated Resend 502" };
      },
    };
    setEmailSenderForTests(failingSender);

    const res = await submitLeadPost(
      makeJsonRequest("http://localhost:3000/api/leads", {
        email: "founder@example.com",
        consentAccepted: true,
        workloads: SAMPLE_WORKLOADS,
      })
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.emailStatus).toBe("failed");
    expect(json.publicSlug).toBeTruthy();
  });

  it("11 & 12. retrieves public report and strips email, company name, and internal UUID", async () => {
    const leadRes = await submitLeadPost(
      makeJsonRequest("http://localhost:3000/api/leads", {
        email: "private-user@secretcorp.io",
        companyName: "SecretCorp LLC",
        consentAccepted: true,
        workloads: SAMPLE_WORKLOADS,
      })
    );
    const { publicSlug } = await leadRes.json();

    const getRes = await getPublicReportGet(
      new NextRequest(`http://localhost:3000/api/reports/${publicSlug}`),
      { params: Promise.resolve({ id: publicSlug }) }
    );

    expect(getRes.status).toBe(200);
    const payload = await getRes.json();
    const serialized = JSON.stringify(payload);

    expect(serialized).not.toContain("private-user@secretcorp.io");
    expect(serialized).not.toContain("SecretCorp LLC");
    expect(serialized).not.toContain("00000000-0000-0000-0000");
    expect(payload.report.publicSlug).toBe(publicSlug);
  });

  it("13. rejects invalid public report IDs and returns 404 for unknown reports", async () => {
    const invalidRes = await getPublicReportGet(
      new NextRequest("http://localhost:3000/api/reports/bad!slug"),
      { params: Promise.resolve({ id: "bad!slug" }) }
    );
    expect(invalidRes.status).toBe(400);

    const missingRes = await getPublicReportGet(
      new NextRequest("http://localhost:3000/api/reports/ValidSlug123"),
      { params: Promise.resolve({ id: "ValidSlug123" }) }
    );
    expect(missingRes.status).toBe(404);
  });

  it("14. generates Open Graph metadata and ImageResponse without leaking PII", async () => {
    const leadRes = await submitLeadPost(
      makeJsonRequest("http://localhost:3000/api/leads", {
        email: "hidden@private.ai",
        companyName: "Stealth Co",
        consentAccepted: true,
        workloads: SAMPLE_WORKLOADS,
      })
    );
    const { publicSlug } = await leadRes.json();

    const meta = await generateMetadata({
      params: Promise.resolve({ id: publicSlug }),
    });
    const metaJson = JSON.stringify(meta);

    expect(String(meta.title)).toContain("/mo");
    expect(meta.twitter).toBeDefined();
    expect(meta.openGraph).toBeDefined();
    expect(metaJson).not.toContain("hidden@private.ai");
    expect(metaJson).not.toContain("Stealth Co");

    const ogImg = await ReportOpenGraphImage({
      params: Promise.resolve({ id: publicSlug }),
    });
    expect(ogImg.headers.get("content-type")).toContain("image/png");

    // Invalid slug metadata must not expose misleading figures
    const notFoundMeta = await generateMetadata({
      params: Promise.resolve({ id: "missingSlug99" }),
    });
    expect(String(notFoundMeta.title)).toContain("Report Not Found");
  });

  it("15. returns 503 controlled error when Supabase credentials are unconfigured", async () => {
    const prevUrl = process.env.SUPABASE_URL;
    const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    setReportsStoreForTests(createSupabaseReportsStore());

    const res = await saveReportPost(
      makeJsonRequest("http://localhost:3000/api/reports", {
        workloads: SAMPLE_WORKLOADS,
      })
    );

    if (prevUrl) process.env.SUPABASE_URL = prevUrl;
    if (prevKey) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;

    expect(res.status).toBe(503);
    const json = await res.json();
    expect(json.code).toBe("DB_NOT_CONFIGURED");
  });
});

