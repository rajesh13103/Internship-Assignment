"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  BookmarkCheck,
  Check,
  Copy,
  ExternalLink,
  Mail,
  Shield,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { NotificationBanner } from "@/components/ui/notification";
import type { OptimizationSummary, WorkloadInput } from "@/lib/engine/types";

export interface ReportActionsPanelProps {
  workloads: WorkloadInput[];
  summary: OptimizationSummary;
}

export function ReportActionsPanel({
  workloads,
  summary,
}: ReportActionsPanelProps) {
  const isLowSavings = summary.monthlySavingsUsd < 50;

  // Deterministic per-analysis key so repeated clicks don't duplicate reports
  const [idempotencyKey] = React.useState(
    () => `rep-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );

  // Save report state
  const [savingReport, setSavingReport] = React.useState(false);
  const [savedSlug, setSavedSlug] = React.useState<string | null>(null);
  const [savedUrl, setSavedUrl] = React.useState<string | null>(null);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  // Lead capture form state
  const [leadEmail, setLeadEmail] = React.useState("");
  const [companyName, setCompanyName] = React.useState("");
  const [role, setRole] = React.useState("");
  const [spendBand, setSpendBand] = React.useState("");
  const [leadConsent, setLeadConsent] = React.useState(false);
  const [submittingLead, setSubmittingLead] = React.useState(false);
  const [leadFeedback, setLeadFeedback] = React.useState<{
    tone: "success" | "warning" | "error" | "info";
    message: string;
  } | null>(null);

  // Price alert signup state (for low-savings / already-efficient setups)
  const [alertEmail, setAlertEmail] = React.useState("");
  const [alertConsent, setAlertConsent] = React.useState(false);
  const [submittingAlert, setSubmittingAlert] = React.useState(false);
  const [alertFeedback, setAlertFeedback] = React.useState<{
    tone: "success" | "error" | "info";
    message: string;
  } | null>(null);

  const modelsWatched = React.useMemo(
    () => Array.from(new Set(workloads.map((w) => w.modelId))),
    [workloads]
  );

  const handleSaveReport = async () => {
    setSavingReport(true);
    setSaveError(null);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workloads, idempotencyKey }),
      });
      const payload = (await response.json()) as
        | { ok: true; publicSlug: string; reportUrl: string }
        | { ok: false; message?: string };

      if (!response.ok || !payload.ok) {
        setSaveError(
          !payload.ok && payload.message
            ? payload.message
            : "Unable to save report right now."
        );
        return;
      }

      setSavedSlug(payload.publicSlug);
      setSavedUrl(payload.reportUrl);
    } catch {
      setSaveError("Network error while saving your report.");
    } finally {
      setSavingReport(false);
    }
  };

  const handleCopyUrl = async () => {
    if (!savedUrl) return;
    try {
      await navigator.clipboard.writeText(savedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadFeedback(null);

    if (!leadEmail.trim()) {
      setLeadFeedback({ tone: "error", message: "Please enter an email address." });
      return;
    }
    if (!leadConsent) {
      setLeadFeedback({
        tone: "error",
        message: "Please check the consent box to save and receive your report.",
      });
      return;
    }

    setSubmittingLead(true);
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: leadEmail,
          companyName,
          role,
          monthlySpendBand: spendBand,
          consentAccepted: true,
          ...(savedSlug ? { publicSlug: savedSlug } : { workloads, idempotencyKey }),
        }),
      });

      const payload = (await response.json()) as
        | {
            ok: true;
            publicSlug: string;
            reportUrl: string;
            emailStatus: string;
            message: string;
          }
        | { ok: false; message?: string };

      if (!response.ok || !payload.ok) {
        setLeadFeedback({
          tone: "error",
          message:
            !payload.ok && payload.message
              ? payload.message
              : "Failed to save your report.",
        });
        return;
      }

      setSavedSlug(payload.publicSlug);
      setSavedUrl(payload.reportUrl);

      setLeadFeedback({
        tone:
          payload.emailStatus === "sent" || payload.emailStatus === "already_sent"
            ? "success"
            : "warning",
        message: payload.message,
      });
    } catch {
      setLeadFeedback({
        tone: "error",
        message: "Network error submitting your report request.",
      });
    } finally {
      setSubmittingLead(false);
    }
  };

  const handleAlertSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertFeedback(null);

    if (!alertEmail.trim()) {
      setAlertFeedback({ tone: "error", message: "Please enter your email address." });
      return;
    }
    if (!alertConsent) {
      setAlertFeedback({
        tone: "error",
        message: "Please confirm consent to join the pricing-change alert list.",
      });
      return;
    }

    setSubmittingAlert(true);
    try {
      const response = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: alertEmail,
          modelsWatched,
          publicSlug: savedSlug ?? undefined,
          consentAccepted: true,
        }),
      });

      const payload = (await response.json()) as
        | { ok: true; message: string }
        | { ok: false; message?: string };

      if (!response.ok || !payload.ok) {
        setAlertFeedback({
          tone: "error",
          message:
            !payload.ok && payload.message
              ? payload.message
              : "Unable to record your alert subscription.",
        });
        return;
      }

      setAlertFeedback({
        tone: "success",
        message: payload.message,
      });
    } catch {
      setAlertFeedback({
        tone: "error",
        message: "Network error recording your alert subscription.",
      });
    } finally {
      setSubmittingAlert(false);
    }
  };

  return (
    <section aria-label="Save and share optimization report" className="space-y-6">
      {/* Quick Save & Shareable Link Card */}
      <Card className="border-slate-800 bg-[#0B1221]">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="teal" className="mb-2">
              <BookmarkCheck className="h-3 w-3" aria-hidden="true" />
              Shareable Public Report
            </Badge>
            <CardTitle>Save &amp; share this breakdown</CardTitle>
            <CardDescription>
              Generates a privacy-safe public URL showing models, volumes, and savings—with
              your email and company name permanently excluded.
            </CardDescription>
          </div>
          {!savedSlug && (
            <Button
              type="button"
              variant="secondary"
              size="md"
              loading={savingReport}
              onClick={handleSaveReport}
            >
              Save Report Link
            </Button>
          )}
        </CardHeader>

        {(saveError || savedUrl) && (
          <CardContent className="space-y-3 pt-0">
            {saveError && (
              <NotificationBanner tone="error" title="Could not save report">
                {saveError}
              </NotificationBanner>
            )}

            {savedUrl && savedSlug && (
              <div className="flex flex-col gap-3 rounded-xl border border-teal-500/35 bg-teal-500/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-teal-300">
                    Public report link ready
                  </p>
                  <p className="truncate font-mono text-xs text-slate-200 sm:text-sm">
                    {savedUrl}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyUrl}
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy URL
                      </>
                    )}
                  </Button>
                  <Link
                    href={`/report/${savedSlug}`}
                    className={buttonVariants({ variant: "primary", size: "sm" })}
                  >
                    Open Report
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {/* Low-Savings Price Alert Signup OR Standard Lead Email Capture */}
      <div className={isLowSavings ? "grid gap-6 lg:grid-cols-2" : ""}>
        <Card className="border-slate-800 bg-[#0B1221]">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-teal-300" aria-hidden="true" />
              <CardTitle>Get your AI Cost Optimization Report</CardTitle>
            </div>
            <CardDescription>
              Save your results and receive a copy of your optimization opportunities.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleLeadSubmit} noValidate className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Work or personal email *"
                  type="email"
                  required
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  placeholder="you@company.com"
                />
                <Input
                  label="Company name (optional)"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Acme AI"
                />
                <Input
                  label="Role (optional)"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Staff Engineer / CTO"
                />
                <Select
                  label="Monthly LLM spend range (optional)"
                  value={spendBand}
                  onChange={(e) => setSpendBand(e.target.value)}
                  options={[
                    { value: "", label: "Prefer not to say" },
                    { value: "under_500", label: "Under $500 / month" },
                    { value: "500_to_2500", label: "$500 – $2,500 / month" },
                    { value: "2500_to_10000", label: "$2,500 – $10,000 / month" },
                    { value: "over_10000", label: "Over $10,000 / month" },
                  ]}
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={leadConsent}
                  onChange={(e) => setLeadConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-700 bg-slate-900 text-teal-500 focus:ring-teal-500"
                />
                <span>
                  I agree to store my workload report and receive this report link by
                  email. (Your email and company name will never appear on public report
                  URLs.)
                </span>
              </label>

              {leadFeedback && (
                <NotificationBanner tone={leadFeedback.tone}>
                  {leadFeedback.message}
                </NotificationBanner>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Shield className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
                  Optional — your results above remain visible without signing up.
                </span>
                <Button type="submit" variant="primary" size="md" loading={submittingLead}>
                  Email Me This Report
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {isLowSavings && (
          <Card className="border-cyan-500/30 bg-[#0B1221]">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <CardTitle>Price-Change Notification Interest</CardTitle>
              </div>
              <CardDescription>
                Your current AI setup is already relatively efficient. We won&apos;t
                recommend unnecessary changes. Subscribe to receive an alert when
                supported model pricing changes.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleAlertSubmit} noValidate className="space-y-4">
                <div className="rounded-xl border border-slate-800 bg-[#070B14] px-3.5 py-2.5 text-xs text-slate-400">
                  <span className="font-medium text-slate-300">Models in your stack:</span>{" "}
                  <span className="font-mono text-cyan-300">
                    {modelsWatched.join(", ")}
                  </span>
                </div>

                <Input
                  label="Email for pricing-change notifications *"
                  type="email"
                  required
                  value={alertEmail}
                  onChange={(e) => setAlertEmail(e.target.value)}
                  placeholder="you@company.com"
                />

                <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alertConsent}
                    onChange={(e) => setAlertConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-700 bg-slate-900 text-teal-500 focus:ring-teal-500"
                  />
                  <span>
                    Join the early-access price-change notification list. (Note: automated
                    background price polling is not yet active; this records your
                    notification interest.)
                  </span>
                </label>

                {alertFeedback && (
                  <NotificationBanner tone={alertFeedback.tone}>
                    {alertFeedback.message}
                  </NotificationBanner>
                )}

                <Button
                  type="submit"
                  variant="outline"
                  size="md"
                  loading={submittingAlert}
                  className="w-full"
                >
                  Notify Me When Prices Drop
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </section>
  );
}

