import type {
  ProviderId,
  ProviderMetadata,
  QualityRequirement,
  QualityTierRank,
  TaskType,
} from "@/lib/pricing/types";

export const PROVIDERS: Record<ProviderId, ProviderMetadata> = {
  openai: {
    id: "openai",
    name: "OpenAI",
    shortDescription: "GPT-5 and GPT-4.1 / GPT-4o model families",
    officialPricingUrl: "https://openai.com/api/pricing/",
  },
  anthropic: {
    id: "anthropic",
    name: "Anthropic",
    shortDescription: "Claude 5.5 Opus, Sonnet, and Haiku",
    officialPricingUrl: "https://www.claude.com/pricing",
  },
  google: {
    id: "google",
    name: "Google Gemini",
    shortDescription: "Gemini 2.5 Pro, Flash, and Flash-Lite",
    officialPricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  mistral: {
    id: "mistral",
    name: "Mistral",
    shortDescription: "Mistral Large 3, Medium 3.5, and Small 4",
    officialPricingUrl: "https://mistral.ai/pricing",
  },
  deepseek: {
    id: "deepseek",
    name: "DeepSeek",
    shortDescription: "DeepSeek V4 Pro and V4.1 Flash",
    officialPricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  },
  groq: {
    id: "groq",
    name: "Groq (Hosted Open-Weight)",
    shortDescription: "Hosted Llama 3.3, Llama 3.1, and GPT-OSS 120B",
    officialPricingUrl: "https://groq.com/pricing",
  },
};

export const PROVIDER_LIST: ProviderMetadata[] = Object.values(PROVIDERS);

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: "Chat / Conversational Support",
  classification: "Classification / Extraction",
  summarization: "Summarisation",
  code_generation: "Code Generation",
  rag_qa: "RAG / Q&A",
  agentic: "Agentic / Multi-step",
};

export const QUALITY_REQUIREMENT_LABELS: Record<
  QualityRequirement,
  { label: string; description: string; minTier: QualityTierRank }
> = {
  must_stay_frontier: {
    label: "Must stay frontier",
    description: "Restricts recommendations to Tier 3 frontier models only.",
    minTier: 3,
  },
  good_enough: {
    label: "Good enough is fine",
    description: "Allows strong Tier 2 mid-tier models and Tier 3 models.",
    minTier: 2,
  },
  cheapest_that_works: {
    label: "Cheapest that works",
    description: "Allows Tier 1 economy models through Tier 3 models.",
    minTier: 1,
  },
};

export const QUALITY_TIER_LABELS: Record<QualityTierRank, string> = {
  3: "Tier 3 · Frontier",
  2: "Tier 2 · Mid-tier",
  1: "Tier 1 · Economy",
};

