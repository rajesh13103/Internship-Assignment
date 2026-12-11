import { ImageResponse } from "next/og";
import { getReportsStore } from "@/lib/db/reports-repository";
import { publicSlugSchema } from "@/lib/validation/reports";
import { formatPreciseCurrency } from "@/lib/utils";

export const runtime = "nodejs";
export const alt = "TokenTrim by Meterline — LLM Cost Optimization Report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function ReportOpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const parsed = publicSlugSchema.safeParse(id);
  const report = parsed.success
    ? await getReportsStore().getPublicReportBySlug(parsed.data)
    : null;

  if (!report) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: "#070B14",
            color: "#F8FAFC",
            fontFamily: "sans-serif",
            padding: "60px",
          }}
        >
          <div style={{ fontSize: 24, color: "#2DD4BF", marginBottom: 16 }}>
            TokenTrim by Meterline
          </div>
          <div style={{ fontSize: 48, fontWeight: 700 }}>Report Not Found</div>
          <div style={{ fontSize: 22, color: "#94A3B8", marginTop: 16 }}>
            Run your own deterministic LLM cost audit at tokentrim
          </div>
        </div>
      ),
      size
    );
  }

  const monthlySavings = formatPreciseCurrency(report.summary.monthlySavingsUsd);
  const annualSavings = formatPreciseCurrency(report.summary.annualSavingsUsd);
  const currentSpend = formatPreciseCurrency(report.summary.currentMonthlyUsd);
  const optimizedSpend = formatPreciseCurrency(report.summary.optimizedMonthlyUsd);
  const pct = report.summary.reductionPct.toFixed(1);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#070B14",
          backgroundImage:
            "radial-gradient(circle at 80% 15%, rgba(20,184,166,0.22), transparent 55%)",
          color: "#F8FAFC",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                backgroundColor: "rgba(20,184,166,0.18)",
                border: "1px solid rgba(45,212,191,0.45)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#2DD4BF",
                fontSize: 22,
                fontWeight: 700,
              }}
            >
              M
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 24, fontWeight: 700, color: "#F8FAFC" }}>
                TokenTrim by Meterline
              </span>
              <span style={{ fontSize: 16, color: "#2DD4BF" }}>
                Deterministic LLM Cost Optimization Report
              </span>
            </div>
          </div>

          <div
            style={{
              padding: "10px 18px",
              borderRadius: 999,
              border: "1px solid rgba(34,211,238,0.4)",
              backgroundColor: "rgba(34,211,238,0.12)",
              color: "#67E8F9",
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            -{pct}% Estimated Reduction
          </div>
        </div>

        {/* Center savings callout */}
        <div style={{ display: "flex", gap: 28, marginTop: 24 }}>
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              backgroundColor: "#0D1424",
              border: "1px solid rgba(45,212,191,0.4)",
              borderRadius: 20,
              padding: "32px 36px",
            }}
          >
            <span style={{ fontSize: 18, color: "#94A3B8", textTransform: "uppercase" }}>
              Projected Monthly Savings
            </span>
            <span
              style={{
                fontSize: 64,
                fontWeight: 800,
                color: "#2DD4BF",
                marginTop: 10,
              }}
            >
              {monthlySavings}
              <span style={{ fontSize: 28, color: "#94A3B8", fontWeight: 500 }}>/mo</span>
            </span>
          </div>

          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              backgroundColor: "#0D1424",
              border: "1px solid rgba(34,211,238,0.35)",
              borderRadius: 20,
              padding: "32px 36px",
            }}
          >
            <span style={{ fontSize: 18, color: "#94A3B8", textTransform: "uppercase" }}>
              Projected Annual Savings
            </span>
            <span
              style={{
                fontSize: 64,
                fontWeight: 800,
                color: "#22D3EE",
                marginTop: 10,
              }}
            >
              {annualSavings}
              <span style={{ fontSize: 28, color: "#94A3B8", fontWeight: 500 }}>/yr</span>
            </span>
          </div>
        </div>

        {/* Bottom stats bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(148,163,184,0.2)",
            paddingTop: 22,
            fontSize: 20,
            color: "#CBD5E1",
          }}
        >
          <span>
            Spend shift: {currentSpend}/mo → {optimizedSpend}/mo
          </span>
          <span style={{ color: "#94A3B8" }}>
            {report.summary.workloads.length} workload(s) · Privacy-safe public report
          </span>
        </div>
      </div>
    ),
    size
  );
}

