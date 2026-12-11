import { AlertTriangle, Repeat, Split } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";

const PROBLEMS = [
  {
    icon: AlertTriangle,
    title: "Frontier models doing routine work",
    description:
      "Most engineering teams pick one flagship model at launch and route every classification, extraction, and tagging job through it—paying 10x–30x more than required.",
  },
  {
    icon: Repeat,
    title: "Un-cached repeated prompts",
    description:
      "Long system instructions, tool schemas, and shared RAG context are billed at full input token rates on every request when provider prompt caching sits unused.",
  },
  {
    icon: Split,
    title: "Missing batch & routing discounts",
    description:
      "Nightly summarization and async pipelines pay real-time prices instead of 50% batch tiers, while easy user queries never get routed to fast economy models.",
  },
];

export function ProblemSection() {
  return (
    <section className="border-b border-slate-800/70 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="The Problem"
          title="Why LLM API bills quietly compound every month"
          description="Nobody on a shipping product team has time to audit six provider pricing pages, cache minimums, and task benchmarks."
        />

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {PROBLEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.title}
                className="hover:border-slate-700/90 hover:bg-[#10192D]/90"
              >
                <CardHeader>
                  <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10 text-amber-300">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <CardTitle>{item.title}</CardTitle>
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

