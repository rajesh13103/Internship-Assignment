"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { SectionHeading } from "@/components/ui/section-heading";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    question: "How does the LLM Cost Optimizer work?",
    answer:
      "You describe your workload in plain English (or fill in the structured form directly). An AI extraction step drafts structured fields for you to review and confirm. Then our deterministic TypeScript cost engine calculates your current spend and evaluates sequential savings across model downgrades, prompt caching, 24-hour batch pricing, smart routing, and Meterline committed capacity.",
  },
  {
    question: "Is this tool free?",
    answer:
      "Yes. TokenTrim is completely free to use with no account or credit card required. You can inspect your complete breakdown immediately and only enter an email if you want to save or receive a copy of your report.",
  },
  {
    question: "How accurate are the savings estimates?",
    answer:
      "Per-token rates come directly from official provider pricing pages, and caching/batch calculations follow each provider's published minimums and discount rules. Smart routing and committed-capacity figures depend on stated assumptions (such as traffic complexity splits and Meterline's assumed 20% discount), which are shown transparently alongside every line item.",
  },
  {
    question: "Is my workload data stored?",
    answer:
      "Your form entries stay in your browser unless you choose to save a report. If you enter your email to save and share a report, only your workload configuration and cost breakdown are stored—and email addresses and company names are always stripped from public report URLs.",
  },
  {
    question: "Does this tool support multiple AI providers?",
    answer:
      "Yes. We support flagship, mid-tier, and economy models across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and hosted open-weight models via Groq / Together.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = React.useState<number | null>(0);

  return (
    <section id="faq" className="border-b border-slate-800/70 py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="FAQ"
          title="Common questions"
          description="Straight answers about how we calculate costs, handle data, and keep recommendations honest."
        />

        <div className="mt-10 space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `faq-panel-${idx}`;
            return (
              <div
                key={faq.question}
                className="overflow-hidden rounded-xl border border-slate-800 bg-[#0D1424]"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-slate-100 transition hover:bg-slate-800/40 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-teal-400 sm:text-base cursor-pointer"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200",
                      isOpen && "rotate-180 text-teal-300"
                    )}
                    aria-hidden="true"
                  />
                </button>
                <div
                  id={panelId}
                  hidden={!isOpen}
                  className="border-t border-slate-800/70 px-5 py-4 text-sm leading-relaxed text-slate-400"
                >
                  {faq.answer}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

