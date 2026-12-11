import type { WorkloadInput } from "@/lib/engine/types";

export function createEmptyWorkload(index: number): WorkloadInput {
  return {
    id: `wl-${Date.now()}-${index}`,
    name: `Workload ${index}`,
    provider: "openai",
    modelId: "gpt-4o",
    monthlyRequests: 25000,
    avgInputTokens: 1200,
    avgOutputTokens: 350,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 40,
    batchEligiblePct: 0,
  };
}

export const SAMPLE_WORKLOAD_PRESETS: {
  id: string;
  label: string;
  description: string;
  workloads: WorkloadInput[];
}[] = [
  {
    id: "saas-support-and-tickets",
    label: "Support Bot + Nightly Ticket Tagger",
    description: "High-savings example: 40k support chats on GPT-4o + 200k ticket classifications on Claude Opus 5.5",
    workloads: [
      {
        id: "preset-support-bot",
        name: "Customer Support Chatbot",
        provider: "openai",
        modelId: "gpt-4o",
        monthlyRequests: 40000,
        avgInputTokens: 2400,
        avgOutputTokens: 450,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 65,
        batchEligiblePct: 0,
      },
      {
        id: "preset-ticket-tagger",
        name: "Nightly Ticket Classification",
        provider: "anthropic",
        modelId: "claude-opus-5-5",
        monthlyRequests: 200000,
        avgInputTokens: 900,
        avgOutputTokens: 40,
        taskType: "classification",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixPct: 50,
        batchEligiblePct: 100,
      },
    ],
  },
  {
    id: "already-efficient",
    label: "Already Efficient Stack (<$50 savings)",
    description: "Small volume already running on an economy model to demonstrate honest low-savings output",
    workloads: [
      {
        id: "preset-efficient-1",
        name: "Lightweight Webhook Classifier",
        provider: "groq",
        modelId: "llama-3.1-8b-instant",
        monthlyRequests: 15000,
        avgInputTokens: 400,
        avgOutputTokens: 30,
        taskType: "classification",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixPct: 0,
        batchEligiblePct: 0,
      },
    ],
  },
];

