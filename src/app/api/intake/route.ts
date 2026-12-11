import { NextRequest, NextResponse } from "next/server";
import { runPlainEnglishIntake } from "@/lib/ai/intake-service";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";
import { intakeRequestSchema } from "@/lib/validation/intake";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code: "INVALID_REQUEST",
        message: "Request body must be valid JSON.",
      },
      { status: 400 }
    );
  }

  const parsed = intakeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid workload description.",
      },
      { status: 400 }
    );
  }

  const ip = extractClientIp(request.headers);
  const rateLimit = await checkRateLimit({
    ip,
    routeKey: "api:intake",
  });

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        message:
          "Too many AI extraction requests from this IP. Please wait before retrying, or use manual entry below.",
      },
      {
        status: 429,
        headers: {
          "X-RateLimit-Limit": String(rateLimit.limit),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(rateLimit.resetAtEpochSeconds),
        },
      }
    );
  }

  const result = await runPlainEnglishIntake(parsed.data.description);
  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        code: result.code,
        message: result.message,
      },
      { status: result.status }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      data: result.data,
      meta: {
        modelUsed: result.modelUsed,
      },
    },
    {
      status: 200,
      headers: {
        "X-RateLimit-Limit": String(rateLimit.limit),
        "X-RateLimit-Remaining": String(rateLimit.remaining),
      },
    }
  );
}

