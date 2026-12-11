import Link from "next/link";
import { BookOpen, Calculator, EyeOff, UserCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";

const PILLARS = [
  {
    icon: BookOpen,
    title: "Transparent pricing references",
    description:
      "Every rate in our catalog traces back to an official provider pricing URL with a recorded verification date.",
  },
  {
    icon: Calculator,
    title: "Deterministic cost calculations",
    description:
      "We never ask an LLM to guess or compute your savings. All arithmetic runs in audited, unit-tested TypeScript.",
  },
  {
    icon: UserCheck,
    title: "User-controlled confirmation",
    description:
      "When you use plain-English intake, inferred values are explicitly marked so you can review and adjust them before calculation.",
  },
  {
    icon: EyeOff,
    title: "Privacy-conscious public reports",
    description:
      "No account is required to see results. If you save a report by email, your email and company name are never shown on the public URL.",
  },
];

export function TrustSection() {
  return (
    <section className="border-b border-slate-800/70 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Trust & Transparency"
          title="Built for skeptical engineers, not hype"
          description="If your workload is already efficient (under $50/month in savings), we tell you honestly instead of manufacturing fake savings."
        />

        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="hover:border-slate-700">
                <CardHeader className="flex-row items-center gap-3 space-y-0">
                  <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-teal-500/30 bg-teal-500/10 text-teal-300">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <CardTitle className="text-base">{item.title}</CardTitle>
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

        <div className="mt-8 text-center">
          <Link
            href="/methodology"
            className="text-sm font-medium text-teal-300 underline decoration-teal-500/40 underline-offset-4 transition hover:text-teal-200"
          >
            Read the full calculation &amp; privacy methodology &rarr;
          </Link>
        </div>
      </div>
    </section>
  );
}

