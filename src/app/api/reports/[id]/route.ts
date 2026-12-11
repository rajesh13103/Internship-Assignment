import { NextRequest, NextResponse } from "next/server";
import { getReportsStore } from "@/lib/db/reports-repository";
import { publicSlugSchema } from "@/lib/validation/reports";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const parsedSlug = publicSlugSchema.safeParse(id);

  if (!parsedSlug.success) {
    return NextResponse.json(
      { ok: false, code: "INVALID_REPORT_ID", message: "Invalid public report ID." },
      { status: 400 }
    );
  }

  const report = await getReportsStore().getPublicReportBySlug(parsedSlug.data);
  if (!report) {
    return NextResponse.json(
      { ok: false, code: "NOT_FOUND", message: "Report not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, report }, { status: 200 });
}

