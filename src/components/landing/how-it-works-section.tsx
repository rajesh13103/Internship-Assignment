import { Calculator, FileText, TrendingDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";

const STEPS = [
  {
    step: "01",
    icon: FileText,
    title: "Describe your AI workload",
    description:
      "Type your setup in plain English—or enter exact monthly requests, token lengths, repeated prefix %, and batch eligibility directly. Review and edit every inferred field.",
  },
  {
    step: "02",
    icon: Calculator,
    title: "Analyze costs & optimization opportunities",
    description:
      "Our deterministic TypeScript engine evaluates your baseline against verified official pricing and applies each lever sequentially without double-counting.",
  },
  {
    step: "03",
    icon: TrendingDown,
    title: "Discover potential savings",
    description:
      "Inspect per-workload model alternatives, quality trade-offs, and a lever-by-lever savings chart. Save or share a privacy-safe public report URL.",
  },
];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="border-b border-slate-800/70 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="How It Works"
          title="From plain-English usage to an auditable savings plan in 60 seconds"
          description="AI handles the tedious form-filling; deterministic code handles every dollar and token calculation."
        />

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.step}
                className="relative overflow-hidden hover:border-teal-500/40"
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-teal-500/30 bg-teal-500/10 text-teal-300">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-400">
                      STEP {item.step}
                    </span>
                  </div>
                  <CardTitle className="mt-3">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-slate-400">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

