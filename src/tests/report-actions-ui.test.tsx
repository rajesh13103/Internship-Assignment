import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ReportActionsPanel } from "@/components/results/report-actions-panel";
import { optimizeWorkloads } from "@/lib/engine/cost-engine";
import type { WorkloadInput } from "@/lib/engine/types";

const HIGH_SAVINGS_WORKLOAD: WorkloadInput[] = [
  {
    id: "wl-high",
    name: "Support Chatbot",
    provider: "openai",
    modelId: "gpt-4o",
    monthlyRequests: 100000,
    avgInputTokens: 2500,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 60,
    batchEligiblePct: 0,
  },
];

const LOW_SAVINGS_WORKLOAD: WorkloadInput[] = [
  {
    id: "wl-low",
    name: "Webhook Classifier",
    provider: "groq",
    modelId: "llama-3.1-8b-instant",
    monthlyRequests: 10000,
    avgInputTokens: 300,
    avgOutputTokens: 20,
    taskType: "classification",
    qualityRequirement: "cheapest_that_works",
    repeatedPrefixPct: 0,
    batchEligiblePct: 0,
  },
];

describe("ReportActionsPanel UI interactions", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("saves a shareable public report link when clicking Save Report Link", async () => {
    const summary = optimizeWorkloads(HIGH_SAVINGS_WORKLOAD);

    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            ok: true,
            publicSlug: "abc123XyZ789",
            reportUrl: "http://localhost:3000/report/abc123XyZ789",
          }),
          { status: 201, headers: { "Content-Type": "application/json" } }
        )
      )
    );

    render(<ReportActionsPanel workloads={HIGH_SAVINGS_WORKLOAD} summary={summary} />);

    fireEvent.click(screen.getByRole("button", { name: /save report link/i }));

    await waitFor(() => {
      expect(screen.getByText(/public report link ready/i)).toBeInTheDocument();
    });
    expect(
      screen.getByText("http://localhost:3000/report/abc123XyZ789")
    ).toBeInTheDocument();
  });

  it("validates consent and surfaces honest notification when Resend is skipped", async () => {
    const summary = optimizeWorkloads(HIGH_SAVINGS_WORKLOAD);

    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            ok: true,
            publicSlug: "savedSlug456",
            reportUrl: "http://localhost:3000/report/savedSlug456",
            emailStatus: "skipped",
            message:
              "Report saved! Transactional email is not configured on this server, so no email was sent—use your saved shareable link below.",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
    );

    render(<ReportActionsPanel workloads={HIGH_SAVINGS_WORKLOAD} summary={summary} />);

    // Missing consent check blocks submission
    fireEvent.change(screen.getByLabelText(/work or personal email/i), {
      target: { value: "lead@acme.dev" },
    });
    fireEvent.click(screen.getByRole("button", { name: /email me this report/i }));
    expect(screen.getByText(/please check the consent box/i)).toBeInTheDocument();

    // Check consent and submit
    fireEvent.click(
      screen.getByRole("checkbox", { name: /i agree to store my workload report/i })
    );
    fireEvent.click(screen.getByRole("button", { name: /email me this report/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/transactional email is not configured on this server/i)
      ).toBeInTheDocument();
    });
  });

  it("shows honest price-change notification interest form when monthly savings < $50", async () => {
    const summary = optimizeWorkloads(LOW_SAVINGS_WORKLOAD);
    expect(summary.monthlySavingsUsd).toBeLessThan(50);

    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            ok: true,
            duplicateSubscription: false,
            status: "early_access",
            message: "Subscribed to our pricing-change notification early-access list.",
          }),
          { status: 201, headers: { "Content-Type": "application/json" } }
        )
      )
    );

    render(<ReportActionsPanel workloads={LOW_SAVINGS_WORKLOAD} summary={summary} />);

    expect(
      screen.getByText(/your current ai setup is already relatively efficient/i)
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/email for pricing-change notifications/i), {
      target: { value: "alerts@acme.dev" },
    });
    fireEvent.click(
      screen.getByRole("checkbox", { name: /early-access price-change notification/i })
    );
    fireEvent.click(
      screen.getByRole("button", { name: /notify me when prices drop/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/subscribed to our pricing-change notification early-access list/i)
      ).toBeInTheDocument();
    });
  });
});

