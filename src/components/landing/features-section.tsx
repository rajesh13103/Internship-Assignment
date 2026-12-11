import { ArrowDownRight, Cpu, DatabaseZap, GitBranch, Layers, Percent } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";

const LEVERS = [
  {
    icon: ArrowDownRight,
    badge: "Lever 1",
    title: "Model Downgrading",
    description:
      "Identifies cheaper models within your required quality tier (frontier, good-enough, or cheapest-that-works) per task type, backed by public benchmarks.",
  },
  {
    icon: DatabaseZap,
    badge: "Lever 2",
    title: "Prompt Caching",
    description:
      "Models actual provider cache-read and cache-write pricing, minimum prefix token thresholds, and eligibility—never assuming 100% cache hit magic.",
  },
  {
    icon: Layers,
    badge: "Lever 3",
    title: "Batch Processing",
    description:
      "Applies official asynchronous 24-hour batch discounts strictly to the percentage of requests you mark as non-latency-sensitive.",
  },
  {
    icon: GitBranch,
    badge: "Lever 4",
    title: "Smart Routing",
    description:
      "Estimates savings when straightforward queries route to an economy model while complex edge cases stay on your primary model, with explicit split assumptions.",
  },
  {
    icon: Percent,
    badge: "Lever 5",
    title: "Committed Capacity",
    description:
      "Shows the incremental impact of Meterline's assumed flat 20% committed-capacity discount on remaining eligible list-price spend (clearly labeled as hypothetical).",
  },
  {
    icon: Cpu,
    badge: "Zero Double-Counting",
    title: "Sequential Pipeline",
    description:
      "Each lever runs strictly on the remaining spend from the previous step, preventing inflated, stacked percentages.",
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="border-b border-slate-800/70 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Optimization Engine"
          title="Five cost levers—modeled sequentially without double-counting"
          description="Every optimization check respects provider-specific rules and states its exact assumptions."
        />

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {LEVERS.map((lever) => {
            const Icon = lever.icon;
            return (
              <Card
                key={lever.title}
                className="flex flex-col justify-between hover:border-teal-500/40 hover:bg-[#10192D]/90"
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <Badge variant="neutral">{lever.badge}</Badge>
                  </div>
                  <CardTitle className="mt-3">{lever.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-slate-400">
                    {lever.description}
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

