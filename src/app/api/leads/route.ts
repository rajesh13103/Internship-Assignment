import { NextRequest, NextResponse } from "next/server";
import {
  DatabaseNotConfiguredError,
  getReportsStore,
} from "@/lib/db/reports-repository";
import { getEmailSender } from "@/lib/email/resend";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";
import { resolveAppBaseUrl } from "@/lib/utils";
import { leadSubmissionSchema } from "@/lib/validation/reports";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_REQUEST", message: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const parsed = leadSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid lead submission.",
      },
      { status: 400 }
    );
  }

  const ip = extractClientIp(request.headers);
  const rate = await checkRateLimit({ ip, routeKey: "api:leads", maxRequests: 15 });
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        message: "Too many submissions from this IP. Please wait before trying again.",
      },
      { status: 429 }
    );
  }

  const store = getReportsStore();

  try {
    let publicSlug = parsed.data.publicSlug;
    let summary = publicSlug
      ? (await store.getPublicReportBySlug(publicSlug))?.summary
      : undefined;

    if (!publicSlug && parsed.data.workloads) {
      const saved = await store.saveReport({
        workloads: parsed.data.workloads,
        idempotencyKey: parsed.data.idempotencyKey,
      });
      publicSlug = saved.publicSlug;
      summary = saved.summary;
    }

    if (!publicSlug || !summary) {
      return NextResponse.json(
        {
          ok: false,
          code: "REPORT_NOT_FOUND",
          message: "Could not locate or save the associated optimization report.",
        },
        { status: 404 }
      );
    }

    const lead = await store.upsertLeadForReport({
      publicSlug,
      email: parsed.data.email,
      companyName: parsed.data.companyName,
      role: parsed.data.role,
      monthlySpendBand: parsed.data.monthlySpendBand,
      consentAccepted: parsed.data.consentAccepted,
    });

    if (!lead) {
      return NextResponse.json(
        { ok: false, code: "REPORT_NOT_FOUND", message: "Report not found." },
        { status: 404 }
      );
    }

    const reportPath = `/report/${publicSlug}`;
    const reportUrl = `${resolveAppBaseUrl(request.nextUrl.origin)}${reportPath}`;

    // Avoid sending duplicate emails if already delivered for this (report, email) pair
    if (lead.duplicateLead && lead.emailDeliveryStatus === "sent") {
      return NextResponse.json(
        {
          ok: true,
          publicSlug,
          reportPath,
          reportUrl,
          duplicateLead: true,
          emailStatus: "already_sent",
          message:
            "This report was already saved and emailed to your address. You can also open the shareable link below.",
        },
        { status: 200 }
      );
    }

    const emailResult = await getEmailSender().sendReportReady({
      toEmail: parsed.data.email,
      reportUrl,
      currentMonthlyUsd: summary.currentMonthlyUsd,
      optimizedMonthlyUsd: summary.optimizedMonthlyUsd,
      monthlySavingsUsd: summary.monthlySavingsUsd,
      annualSavingsUsd: summary.annualSavingsUsd,
      reductionPct: summary.reductionPct,
    });

    await store.updateLeadEmailStatus(lead.leadId, emailResult.status);

    let message = "Report saved and emailed to your inbox.";
    if (emailResult.status === "skipped") {
      message =
        "Report saved! Transactional email is not configured on this server, so no email was sent—use your saved shareable link below.";
    } else if (emailResult.status === "failed") {
      message =
        "Your report was saved, but email delivery failed. You can still copy and share your report link directly below.";
    }

    return NextResponse.json(
      {
        ok: true,
        publicSlug,
        reportPath,
        reportUrl,
        duplicateLead: lead.duplicateLead,
        emailStatus: emailResult.status,
        message,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        {
          ok: false,
          code: "DB_NOT_CONFIGURED",
          message:
            "Saving leads and reports requires Supabase configuration (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY).",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        code: "LEAD_SAVE_FAILED",
        message: "Failed to save your report or contact details. Please try again.",
      },
      { status: 500 }
    );
  }
}

