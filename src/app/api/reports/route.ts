import { NextRequest, NextResponse } from "next/server";
import {
  DatabaseNotConfiguredError,
  getReportsStore,
} from "@/lib/db/reports-repository";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";
import { resolveAppBaseUrl } from "@/lib/utils";
import { saveReportRequestSchema } from "@/lib/validation/reports";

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

  const parsed = saveReportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid workload payload.",
      },
      { status: 400 }
    );
  }

  const ip = extractClientIp(request.headers);
  const rate = await checkRateLimit({ ip, routeKey: "api:reports", maxRequests: 30 });
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        message: "Too many report save requests. Please try again shortly.",
      },
      { status: 429 }
    );
  }

  try {
    const saved = await getReportsStore().saveReport({
      workloads: parsed.data.workloads,
      idempotencyKey: parsed.data.idempotencyKey,
    });

    const reportPath = `/report/${saved.publicSlug}`;
    const reportUrl = `${resolveAppBaseUrl(request.nextUrl.origin)}${reportPath}`;

    return NextResponse.json(
      {
        ok: true,
        publicSlug: saved.publicSlug,
        reportPath,
        reportUrl,
        deduplicated: saved.deduplicated,
        createdAt: saved.createdAt,
        summary: saved.summary,
      },
      { status: saved.deduplicated ? 200 : 201 }
    );
  } catch (err: unknown) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        {
          ok: false,
          code: "DB_NOT_CONFIGURED",
          message:
            "Saving reports requires Supabase configuration (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY).",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        code: "SAVE_FAILED",
        message: "Unable to save your report right now. Please try again.",
      },
      { status: 500 }
    );
  }
}

