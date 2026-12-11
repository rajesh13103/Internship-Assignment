# Pricing Sources — TokenTrim (LLM Cost Optimizer)

All pricing figures in `src/lib/pricing/model-catalog.ts` represent a **manually verified snapshot** checked on **2026-12-11**. TokenTrim does not claim live real-time price syncing. Every rate is USD per 1,000,000 tokens.

---

## OpenAI

- **GPT-4o (`gpt-4o`, Flagship Legacy)**
  - Input price: `$2.50` per 1M tokens
  - Output price: `$10.00` per 1M tokens
  - Prompt caching: Supported — write `$2.50` / read `$1.25` per 1M tokens (min 1,024 tokens, automatic)
  - Batch pricing: Supported — 50% discount (`$1.25` in / `$5.00` out, 24h SLA)
  - Official URL: https://openai.com/api/pricing/
  - Checked: 2026-12-11

- **GPT-4.1 (`gpt-4.1`, Flagship)**
  - Input price: `$2.00` per 1M tokens
  - Output price: `$8.00` per 1M tokens
  - Prompt caching: Supported — write `$2.00` / read `$0.50` per 1M tokens (min 1,024 tokens, automatic)
  - Batch pricing: Supported — 50% discount (24h SLA)
  - Official URL: https://openai.com/api/pricing/
  - Checked: 2026-12-11

- **GPT-5 (`gpt-5`, Flagship)**
  - Input price: `$1.25` per 1M tokens
  - Output price: `$10.00` per 1M tokens
  - Prompt caching: Supported — write `$1.25` / read `$0.125` per 1M tokens (min 1,024 tokens, automatic)
  - Batch pricing: Supported — 50% discount (24h SLA)
  - Official URL: https://openai.com/api/pricing/
  - Checked: 2026-12-11

- **GPT-5 mini (`gpt-5-mini`, Mid-tier)**
  - Input price: `$0.25` per 1M tokens
  - Output price: `$2.00` per 1M tokens
  - Prompt caching: Supported — write `$0.25` / read `$0.025` per 1M tokens (min 1,024 tokens, automatic)
  - Batch pricing: Supported — 50% discount (`$0.125` in / `$1.00` out, 24h SLA)
  - Official URL: https://openai.com/api/pricing/
  - Checked: 2026-12-11

- **GPT-4.1 mini (`gpt-4.1-mini`, Mid-tier)**
  - Input price: `$0.40` per 1M tokens
  - Output price: `$1.60` per 1M tokens
  - Prompt caching: Supported — write `$0.40` / read `$0.10` per 1M tokens (min 1,024 tokens, automatic)
  - Batch pricing: Supported — 50% discount (`$0.20` in / `$0.80` out, 24h SLA)
  - Official URL: https://openai.com/api/pricing/
  - Checked: 2026-12-11

- **GPT-5 nano (`gpt-5-nano`, Small)**
  - Input price: `$0.05` per 1M tokens
  - Output price: `$0.40` per 1M tokens
  - Prompt caching: Supported — write `$0.05` / read `$0.005` per 1M tokens (min 1,024 tokens, automatic)
  - Batch pricing: Supported — 50% discount (24h SLA)
  - Official URL: https://openai.com/api/pricing/
  - Checked: 2026-12-11

---

## Anthropic

- **Claude Opus 5.5 (`claude-opus-5-5`, Flagship)**
  - Input price: `$4.00` per 1M tokens
  - Output price: `$20.00` per 1M tokens
  - Prompt caching: Supported — write `$5.00` (1.25x, 5-min TTL) / read `$0.20` (0.05x) per 1M tokens (min 1,024 tokens)
  - Batch pricing: Supported — Message Batches API 50% discount (stacks with caching)
  - Official URL: https://www.claude.com/pricing
  - Checked: 2026-12-11

- **Claude Sonnet 5.5 (`claude-sonnet-5-5`, Mid-tier)**
  - Input price: `$2.00` per 1M tokens
  - Output price: `$10.00` per 1M tokens
  - Prompt caching: Supported — write `$2.50` (1.25x, 5-min TTL) / read `$0.10` (0.05x) per 1M tokens (min 1,024 tokens)
  - Batch pricing: Supported — Message Batches API 50% discount
  - Official URL: https://www.claude.com/pricing
  - Checked: 2026-12-11

- **Claude Haiku 5.5 (`claude-haiku-5-5`, Small)**
  - Input price: `$0.10` per 1M tokens (prompts <= 100k tokens; `$0.50` above 100k)
  - Output price: `$0.50` per 1M tokens (`$2.50` above 100k)
  - Prompt caching: Supported — write `$0.125` (1.25x, 5-min TTL) / read `$0.01` (0.10x) per 1M tokens (min 1,024 tokens)
  - Batch pricing: Supported — Message Batches API 50% discount
  - Official URL: https://www.claude.com/pricing
  - Checked: 2026-12-11

---

## Google Gemini

- **Gemini 2.5 Pro (`gemini-2.5-pro`, Flagship)**
  - Input price: `$1.25` per 1M tokens (prompts <= 200k; `$2.50` above 200k)
  - Output price: `$10.00` per 1M tokens (`$15.00` above 200k)
  - Prompt caching: Supported — implicit caching 90% discount, write `$1.25` / read `$0.125` per 1M tokens (min 2,048 tokens)
  - Batch pricing: Supported — Gemini Batch API 50% discount
  - Official URL: https://ai.google.dev/gemini-api/docs/pricing
  - Checked: 2026-12-11

- **Gemini 2.5 Flash (`gemini-2.5-flash`, Mid-tier)**
  - Input price: `$0.30` per 1M tokens
  - Output price: `$2.50` per 1M tokens
  - Prompt caching: Supported — implicit caching 90% discount, write `$0.30` / read `$0.03` per 1M tokens (min 2,048 tokens)
  - Batch pricing: Supported — Gemini Batch API 50% discount
  - Official URL: https://ai.google.dev/gemini-api/docs/pricing
  - Checked: 2026-12-11

- **Gemini 2.5 Flash-Lite (`gemini-2.5-flash-lite`, Small)**
  - Input price: `$0.10` per 1M tokens
  - Output price: `$0.40` per 1M tokens
  - Prompt caching: Supported — implicit caching 90% discount, write `$0.10` / read `$0.01` per 1M tokens (min 2,048 tokens)
  - Batch pricing: Supported — Gemini Batch API 50% discount
  - Official URL: https://ai.google.dev/gemini-api/docs/pricing
  - Checked: 2026-12-11

---

## Mistral

- **Mistral Large 3 (`mistral-large-3`, Flagship)**
  - Input price: `$0.50` per 1M tokens
  - Output price: `$1.50` per 1M tokens
  - Prompt caching: Supported — write `$0.50` (no write fee) / read `$0.05` (10%) per 1M tokens (64-token blocks)
  - Batch pricing: Supported — 50% discount (`$0.25` in / `$0.75` out, 24h SLA)
  - Official URL: https://mistral.ai/pricing
  - Checked: 2026-12-11

- **Mistral Medium 3.5 (`mistral-medium-3-5`, Mid-tier)**
  - Input price: `$1.50` per 1M tokens
  - Output price: `$7.50` per 1M tokens
  - Prompt caching: Supported — write `$1.50` / read `$0.15` per 1M tokens (64-token blocks)
  - Batch pricing: Supported — 50% discount (`$0.75` in / `$3.75` out, 24h SLA)
  - Official URL: https://mistral.ai/pricing
  - Checked: 2026-12-11

- **Mistral Small 4 (`mistral-small-4`, Small)**
  - Input price: `$0.15` per 1M tokens
  - Output price: `$0.60` per 1M tokens
  - Prompt caching: Supported — write `$0.15` / read `$0.015` per 1M tokens (64-token blocks)
  - Batch pricing: Supported — 50% discount (`$0.075` in / `$0.30` out, 24h SLA)
  - Official URL: https://mistral.ai/pricing
  - Checked: 2026-12-11

---

## DeepSeek

- **DeepSeek V4 Pro (`deepseek-v4-pro`, Flagship — Peak Schedule)**
  - Input price (cache miss): `$1.32` per 1M tokens
  - Output price: `$3.96` per 1M tokens
  - Prompt caching: Supported — automatic disk cache, write `$1.32` / read `$0.044` per 1M tokens
  - Batch pricing: Unsupported natively (uses 50% off-peak hourly schedule instead of a 24h Batch API)
  - Official URL: https://api-docs.deepseek.com/quick_start/pricing
  - Checked: 2026-12-11

- **DeepSeek V4.1 Flash (`deepseek-flash`, Mid-tier — Peak Schedule)**
  - Input price (cache miss): `$0.30` per 1M tokens
  - Output price: `$1.20` per 1M tokens
  - Prompt caching: Supported — automatic disk cache, write `$0.30` / read `$0.006` per 1M tokens
  - Batch pricing: Unsupported natively (50% off-peak hourly schedule available)
  - Official URL: https://api-docs.deepseek.com/quick_start/pricing
  - Checked: 2026-12-11

- **DeepSeek V4.1 Flash Off-Peak (`deepseek-flash-offpeak`, Small / Scheduled Tier)**
  - Input price (cache miss): `$0.15` per 1M tokens
  - Output price: `$0.60` per 1M tokens
  - Prompt caching: Supported — automatic disk cache, write `$0.15` / read `$0.003` per 1M tokens
  - Batch pricing: Unsupported natively (price already reflects off-peak UTC scheduling)
  - Official URL: https://api-docs.deepseek.com/quick_start/pricing
  - Checked: 2026-12-11

---

## Groq (Hosted Open-Weight)

- **Llama 3.3 70B Versatile (`llama-3.3-70b-versatile`, Flagship Open-Weight)**
  - Input price: `$0.59` per 1M tokens
  - Output price: `$0.79` per 1M tokens
  - Prompt caching: Unsupported on Groq for Llama 3.3 70B
  - Batch pricing: Supported — 50% discount (`$0.295` in / `$0.395` out, 24h–7d async window)
  - Official URL: https://groq.com/pricing
  - Checked: 2026-12-11

- **GPT-OSS 120B (`gpt-oss-120b`, Mid-tier Hosted Open-Weight)**
  - Input price: `$0.15` per 1M tokens
  - Output price: `$0.60` per 1M tokens
  - Prompt caching: Supported — automatic 50% cached read (`$0.075` per 1M tokens, min 1,024 tokens)
  - Batch pricing: Supported — 50% discount
  - Official URL: https://groq.com/pricing
  - Checked: 2026-12-11

- **Llama 3.1 8B Instant (`llama-3.1-8b-instant`, Small Open-Weight)**
  - Input price: `$0.05` per 1M tokens
  - Output price: `$0.08` per 1M tokens
  - Prompt caching: Unsupported on Groq for Llama 3.1 8B
  - Batch pricing: Supported — 50% discount (`$0.025` in / `$0.04` out)
  - Official URL: https://groq.com/pricing
  - Checked: 2026-12-11

