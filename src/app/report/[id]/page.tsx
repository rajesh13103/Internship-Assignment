import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight, Calendar, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { ResultsDashboard } from "@/components/results/results-dashboard";
import { CopyReportLinkButton } from "@/components/report/copy-report-link-button";
import { getReportsStore } from "@/lib/db/reports-repository";
import { publicSlugSchema } from "@/lib/validation/reports";
import { formatPreciseCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

function getSiteOrigin(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "") ||
    "http://localhost:3000"
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const parsed = publicSlugSchema.safeParse(id);
  const origin = getSiteOrigin();

  if (!parsed.success) {
    return {
      title: "Report Not Found",
      description: "This LLM cost optimization report is unavailable.",
      robots: { index: false, follow: false },
    };
  }

  const report = await getReportsStore().getPublicReportBySlug(parsed.data);
  if (!report) {
    return {
      title: "Report Not Found",
      description: "This LLM cost optimization report is unavailable.",
      robots: { index: false, follow: false },
    };
  }

  const monthly = formatPreciseCurrency(report.summary.monthlySavingsUsd);
  const annual = formatPreciseCurrency(report.summary.annualSavingsUsd);
  const pct = report.summary.reductionPct.toFixed(1);

  const title = `Save ${monthly}/mo (-${pct}%) — LLM Cost Optimization Report`;
  const description = `Deterministic LLM cost analysis across ${report.summary.workloads.length} workload(s): projected annual savings of ${annual}/yr.`;
  const canonicalUrl = `${origin}/report/${report.publicSlug}`;
  const ogImageUrl = `${origin}/report/${report.publicSlug}/opengraph-image`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: "article",
      siteName: "TokenTrim by Meterline",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `TokenTrim report showing ${monthly}/mo savings`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function PublicReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const parsed = publicSlugSchema.safeParse(id);

  if (!parsed.success) {
    notFound();
  }

  const report = await getReportsStore().getPublicReportBySlug(parsed.data);
  if (!report) {
    notFound();
  }

  const origin = getSiteOrigin();
  const publicUrl = `${origin}/report/${report.publicSlug}`;
  const createdDate = new Date(report.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="flex min-h-screen flex-col bg-[#070B14] text-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-6 lg:flex-row lg:items-end">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge variant="teal">Public Optimization Report</Badge>
              <Badge variant="neutral">
                <Calendar className="h-3 w-3" aria-hidden="true" />
                Generated {createdDate}
              </Badge>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
              LLM Cost Optimization Report
            </h1>
            <p className="mt-2 flex items-center gap-2 text-xs text-slate-400 sm:text-sm">
              <ShieldCheck className="h-4 w-4 shrink-0 text-teal-400" aria-hidden="true" />
              Privacy-safe view: email addresses, company names, and lead records are
              excluded from public report links.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <CopyReportLinkButton url={publicUrl} />
            <Link
              href="/analyze"
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              Analyze Your Own Stack
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <ResultsDashboard summary={report.summary} />
      </main>

      <Footer />
    </div>
  );
}

