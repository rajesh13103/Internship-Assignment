import { describe, expect, it } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import HomePage from "@/app/page";

describe("Phase 2 landing page & design system", () => {
  it("renders hero headline, primary CTA, and supported providers", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", { name: /stop overpaying for ai apis\./i })
    ).toBeInTheDocument();

    const ctaLinks = screen.getAllByRole("link", { name: /analyze my ai costs/i });
    expect(ctaLinks.length).toBeGreaterThanOrEqual(1);
    expect(ctaLinks[0]).toHaveAttribute("href", "/analyze");

    expect(screen.getByText("OpenAI")).toBeInTheDocument();
    expect(screen.getByText("Anthropic")).toBeInTheDocument();
    expect(screen.getByText("Google Gemini")).toBeInTheDocument();
    expect(screen.getByText("Mistral")).toBeInTheDocument();
    expect(screen.getByText("DeepSeek")).toBeInTheDocument();
    expect(screen.getByText("Groq / Together")).toBeInTheDocument();
  });

  it("toggles FAQ accordion items accessibly", () => {
    render(<HomePage />);

    const secondFaq = screen.getByRole("button", { name: /is this tool free\?/i });
    expect(secondFaq).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(secondFaq);
    expect(secondFaq).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByText(/completely free to use with no account/i)
    ).toBeVisible();
  });
});

