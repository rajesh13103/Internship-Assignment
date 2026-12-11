import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import AnalyzePage from "@/app/analyze/page";

describe("Phase 3 /analyze page & interactive workflow", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("allows adding/removing workload lines and validating bad numeric inputs", () => {
    render(<AnalyzePage />);

    // Starts with 1 workload card
    expect(screen.getByText("Workload #1")).toBeInTheDocument();

    // Add a second workload
    fireEvent.click(screen.getByRole("button", { name: /add another workload/i }));
    expect(screen.getByText("Workload #2")).toBeInTheDocument();

    // Set invalid negative requests on Workload #1 and submit
    const reqInputs = screen.getAllByLabelText(/monthly requests/i);
    fireEvent.change(reqInputs[0], { target: { value: "-5" } });

    fireEvent.click(screen.getByRole("button", { name: /calculate cost & savings/i }));
    expect(
      screen.getByText(/please fix the highlighted workload fields/i)
    ).toBeInTheDocument();

    // Remove second workload
    fireEvent.click(screen.getByRole("button", { name: /remove workload 2/i }));
    expect(screen.queryByText("Workload #2")).not.toBeInTheDocument();
  });

  it("renders high-savings Meterline callout when preset savings exceed $1,000/mo", () => {
    render(<AnalyzePage />);

    fireEvent.click(
      screen.getByRole("button", { name: /support bot \+ nightly ticket tagger/i })
    );

    expect(
      screen.getByText(/high savings opportunity \(> \$1,000\/mo\)/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/current monthly spend/i)).toBeInTheDocument();
    expect(screen.getByText(/per-workload breakdown/i)).toBeInTheDocument();
  });

  it("renders honest already-lean banner when savings are under $50/mo", () => {
    render(<AnalyzePage />);

    fireEvent.click(
      screen.getByRole("button", { name: /already efficient stack/i })
    );

    expect(
      screen.getByText(/your setup is already lean \(under \$50\/mo total savings\)/i)
    ).toBeInTheDocument();
  });
});

