import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";

const PROVIDERS = [
  {
    name: "OpenAI",
    tag: "Flagship · Mid · Mini",
    models: "GPT-4o, GPT-4.1, GPT-4o mini, o3-mini",
    accent: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  },
  {
    name: "Anthropic",
    tag: "Opus · Sonnet · Haiku",
    models: "Claude Opus 4, Sonnet 4, Haiku 3.5",
    accent: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  },
  {
    name: "Google Gemini",
    tag: "Pro · Flash · Flash-Lite",
    models: "Gemini 2.5 Pro, 2.5 Flash, 2.0 Flash-Lite",
    accent: "text-sky-300 border-sky-500/30 bg-sky-500/10",
  },
  {
    name: "Mistral",
    tag: "Large · Medium · Small",
    models: "Mistral Large, Medium, Small",
    accent: "text-orange-300 border-orange-500/30 bg-orange-500/10",
  },
  {
    name: "DeepSeek",
    tag: "Reasoner · Chat",
    models: "DeepSeek R1, DeepSeek V3 Chat",
    accent: "text-indigo-300 border-indigo-500/30 bg-indigo-500/10",
  },
  {
    name: "Groq / Together",
    tag: "Hosted Open-Weight",
    models: "Llama 3.3 70B, Llama 3.1 8B, Qwen",
    accent: "text-teal-300 border-teal-500/30 bg-teal-500/10",
  },
];

export function ProvidersSection() {
  return (
    <section id="providers" className="border-b border-slate-800/70 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Multi-Provider Coverage"
          title="Compare across six leading model ecosystems"
          description="Every provider includes flagship, mid-tier, and smallest models with verified official per-1M-token list, cache, and batch rates."
        />

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PROVIDERS.map((provider) => (
            <Card
              key={provider.name}
              className="flex flex-col justify-between p-5 hover:border-slate-700"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-100">
                    {provider.name}
                  </h3>
                  <p className="mt-1 font-mono text-xs text-slate-400">
                    {provider.models}
                  </p>
                </div>
                <Badge className={provider.accent}>{provider.tag}</Badge>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

