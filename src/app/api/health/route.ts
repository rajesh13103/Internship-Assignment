import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "tokentrim-llm-cost-optimizer",
    version: "0.1.0",
    timestamp: new Date().toISOString(),
  });
}

