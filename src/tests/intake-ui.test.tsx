import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AnalyzePage from "@/app/analyze/page";
import * as costEngine from "@/lib/engine/cost-engine";

describe("Phase 4 plain-English AI intake UI workflow", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("12. keeps manual workflow functional when AI returns 503 and preserves user description", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            ok: false,
            code: "AI_NOT_CONFIGURED",
            message: "AI intake is unavailable because no server LLM API key is configured.",
          }),
          { status: 503, headers: { "Content-Type": "application/json" } }
        )
      )
    );

    render(<AnalyzePage />);

    // Switch to Option A (AI)
    fireEvent.click(screen.getByRole("tab", { name: /option a/i }));

    const textarea = screen.getByLabelText(/your llm workload description/i);
    fireEvent.change(textarea, {
      target: { value: "We run 40,000 chats a month on GPT-4o with a long prompt." },
    });

    fireEvent.click(screen.getByRole("button", { name: /analyze workload/i }));

    await waitFor(() => {
      expect(screen.getByText(/no server llm api key is configured/i)).toBeInTheDocument();
    });

    // Preserves description
    expect(textarea).toHaveValue(
      "We run 40,000 chats a month on GPT-4o with a long prompt."
    );

    // Fallback to manual entry works
    fireEvent.click(screen.getByRole("button", { name: /continue with manual entry/i }));
    expect(screen.getByText("Workload #1")).toBeInTheDocument();
  });

  it("13 & 14. displays review screen with inferred badges, allows editing, and calls cost engine only after user confirmation", async () => {
    const optimizeSpy = vi.spyOn(costEngine, "optimizeWorkloads");

    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            ok: true,
            data: {
              workloads: [
                {
                  name: "Support Bot",
                  provider: "openai",
                  modelId: null,
                  candidateModelIds: ["gpt-4o", "gpt-4.1"],
                  monthlyRequests: 40000,
                  avgInputTokens: 2500,
                  avgOutputTokens: 500,
                  taskType: "chat",
                  qualityRequirement: "good_enough",
                  repeatedPrefixPct: 60,
                  batchEligiblePct: 0,
                  inferredFields: ["qualityRequirement", "repeatedPrefixPct"],
                  missingFields: ["modelId"],
                  confidence: "medium",
                  inferenceNotes: "GPT-4-class is ambiguous; choose exact model.",
                },
              ],
              summaryNote: "1 workload extracted.",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
    );

    render(<AnalyzePage />);

    fireEvent.click(screen.getByRole("tab", { name: /option a/i }));
    fireEvent.change(screen.getByLabelText(/your llm workload description/i), {
      target: {
        value:
          "We operate a customer support chatbot using GPT-4-class models with 40,000 requests/month.",
      },
    });

    fireEvent.click(screen.getByRole("button", { name: /analyze workload/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/ai-generated estimates may be inaccurate/i)
      ).toBeInTheDocument();
    });

    // Cost engine MUST NOT have been called before confirmation!
    expect(optimizeSpy).not.toHaveBeenCalled();

    // Shows AI inferred and Missing indicators
    expect(screen.getAllByText(/ai inferred/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/missing · required/i)).toBeInTheDocument();

    // Attempting to confirm while modelId is null should block calculation
    fireEvent.click(screen.getByRole("button", { name: /confirm & calculate costs/i }));
    expect(optimizeSpy).not.toHaveBeenCalled();

    // Pick candidate model GPT-4o and edit repeated prefix %
    fireEvent.click(screen.getByRole("button", { name: /gpt-4o/i }));
    const prefixInput = screen.getByLabelText(
      /extracted workload 1 repeated prefix percentage/i
    );
    fireEvent.change(prefixInput, { target: { value: "70" } });

    // Confirm and verify deterministic cost engine runs now
    fireEvent.click(screen.getByRole("button", { name: /confirm & calculate costs/i }));
    expect(optimizeSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/per-workload breakdown/i)).toBeInTheDocument();
  });
});

