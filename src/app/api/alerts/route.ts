import { NextRequest, NextResponse } from "next/server";
import {
  DatabaseNotConfiguredError,
  getReportsStore,
} from "@/lib/db/reports-repository";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";
import { priceAlertSubmissionSchema } from "@/lib/validation/reports";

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

  const parsed = priceAlertSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid alert subscription.",
      },
      { status: 400 }
    );
  }

  const ip = extractClientIp(request.headers);
  const rate = await checkRateLimit({ ip, routeKey: "api:alerts", maxRequests: 15 });
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        message: "Too many requests from this IP. Please try again later.",
      },
      { status: 429 }
    );
  }

  try {
    const result = await getReportsStore().upsertPriceAlert({
      email: parsed.data.email,
      modelsWatched: parsed.data.modelsWatched,
      publicSlug: parsed.data.publicSlug,
      consentAccepted: parsed.data.consentAccepted,
    });

    return NextResponse.json(
      {
        ok: true,
        duplicateSubscription: result.duplicateSubscription,
        status: result.status,
        message: result.duplicateSubscription
          ? "Your pricing-change notification preferences were updated (early-access list)."
          : "Subscribed to our pricing-change notification early-access list.",
      },
      { status: result.duplicateSubscription ? 200 : 201 }
    );
  } catch (err: unknown) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        {
          ok: false,
          code: "DB_NOT_CONFIGURED",
          message:
            "Saving alert subscriptions requires Supabase configuration (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY).",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        code: "ALERT_SAVE_FAILED",
        message: "Unable to record your alert subscription right now.",
      },
      { status: 500 }
    );
  }
}

