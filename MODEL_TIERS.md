# Model Quality Tiers — TokenTrim (LLM Cost Optimizer)

TokenTrim **never** recommends a cheaper model on price alone. Every model in `src/lib/pricing/model-catalog.ts` is assigned a task-specific quality rank (`Tier 3 = Frontier`, `Tier 2 = Strong Mid-tier`, `Tier 1 = Economy / Fast`) for each of the six supported task types.

## Quality Requirement Mapping

- **Must stay frontier (`must_stay_frontier`):** Only `Tier 3` models qualify.
- **Good enough is fine (`good_enough`):** `Tier 2` and `Tier 3` models qualify.
- **Cheapest that works (`cheapest_that_works`):** `Tier 1`, `Tier 2`, and `Tier 3` models qualify.

## Primary Evidence Sources

- **LMArena / LMSYS Chatbot Arena Leaderboards:** https://lmarena.ai/ (human-preference Elo across chat, coding, and instruction following)
- **Artificial Analysis Quality & Throughput Benchmarks:** https://artificialanalysis.ai/ (intelligence index, latency, and price-performance comparisons)
- **SWE-bench Coding Leaderboards:** https://www.swebench.com/ (agentic software engineering and multi-file patch synthesis)
- **Official Provider Documentation & Model Cards:**
  - OpenAI: https://openai.com/api/pricing/
  - Anthropic: https://www.claude.com/pricing
  - Google Gemini: https://ai.google.dev/gemini-api/docs/pricing
  - Mistral: https://mistral.ai/pricing
  - DeepSeek: https://api-docs.deepseek.com/quick_start/pricing
  - Groq: https://groq.com/pricing

---

## Tier Matrix by Task Type

### 1. Chat / Conversational Support (`chat`)

| Model | Provider | Quality Tier | Rationale & Evidence |
| :--- | :--- | :--- | :--- |
| GPT-5, GPT-4.1, GPT-4o | OpenAI | Tier 3 (Frontier) | Top LMArena conversational quality and tone consistency (https://lmarena.ai/). |
| Claude Opus 5.5, Sonnet 5.5 | Anthropic | Tier 3 (Frontier) | High human preference scores in dialogue and nuanced instruction following (https://www.claude.com/pricing). |
| Gemini 2.5 Pro | Google | Tier 3 (Frontier) | Frontier conversational reasoning across 1M context (https://ai.google.dev/gemini-api/docs/pricing). |
| DeepSeek V4 Pro | DeepSeek | Tier 3 (Frontier) | Frontier-class reasoning and general chat quality (https://api-docs.deepseek.com/quick_start/pricing). |
| GPT-5 mini, GPT-4.1 mini | OpenAI | Tier 2 (Mid-tier) | Strong production support-bot reliability; slightly shallower nuance than Tier 3 (https://artificialanalysis.ai/). |
| Claude Haiku 5.5 | Anthropic | Tier 2 (Mid-tier) | Fast, coherent customer-facing dialogue for bounded support workflows (https://www.claude.com/pricing). |
| Gemini 2.5 Flash | Google | Tier 2 (Mid-tier) | Balanced speed and conversational fidelity (https://ai.google.dev/gemini-api/docs/pricing). |
| Mistral Large 3, Medium 3.5 | Mistral | Tier 2 (Mid-tier) | Strong European/multilingual chat; judgment call placing Large 3 at Tier 2 for English-first nuance vs. GPT-5/Claude 5.5. |
| DeepSeek V4.1 Flash | DeepSeek | Tier 2 (Mid-tier) | Reliable mid-tier chat; Peak rate evaluated at Tier 2. |
| Llama 3.3 70B, GPT-OSS 120B | Groq | Tier 2 (Mid-tier) | Production-capable open-weight chat with ultra-low latency (https://groq.com/pricing). |
| GPT-5 nano, Gemini 2.5 Flash-Lite, Mistral Small 4, DeepSeek Flash Off-Peak, Llama 3.1 8B | Various | Tier 1 (Economy) | Best reserved for scripted responses, routing, or simple FAQ lookups. |

### 2. Classification / Extraction (`classification`)

*Judgment note:* Structured JSON classification and entity extraction saturate earlier than open-ended reasoning. Modern mid-tier models (`gpt-5-mini`, `gpt-4.1-mini`, `gemini-2.5-flash`, `mistral-large-3`) routinely match frontier accuracy on fixed schemas, so they earn **Tier 3** here while small models (`gpt-5-nano`, `claude-haiku-5-5`, `gemini-2.5-flash-lite`, `mistral-small-4`) earn **Tier 2** (safe for `"good_enough"`). `llama-3.1-8b-instant` remains **Tier 1** because 8B models show higher schema drift on complex nested JSON.

### 3. Summarisation (`summarization`)

- **Tier 3:** GPT-5, GPT-4.1, GPT-4o, Claude Opus 5.5, Claude Sonnet 5.5, Gemini 2.5 Pro, Mistral Large 3, DeepSeek V4 Pro (long-context synthesis fidelity).
- **Tier 2:** GPT-5 mini, GPT-4.1 mini, Claude Haiku 5.5, Gemini 2.5 Flash, Mistral Medium 3.5, DeepSeek V4.1 Flash (Peak & Off-Peak), Llama 3.3 70B, GPT-OSS 120B.
- **Tier 1:** GPT-5 nano, Gemini 2.5 Flash-Lite, Mistral Small 4, Llama 3.1 8B Instant (best for short single-document abstracts).

### 4. Code Generation (`code_generation`)

*Judgment note:* Multi-file patch generation and debugging show steep quality cliffs on SWE-bench (https://www.swebench.com/). Small models (`claude-haiku-5-5`, `gpt-5-nano`, `gemini-2.5-flash-lite`, `mistral-small-4`, `llama-3.1-8b-instant`) are strictly **Tier 1**—only recommended when the user explicitly selects `"cheapest_that_works"`.
- **Tier 3:** GPT-5, GPT-4.1, GPT-4o, Claude Opus 5.5, Claude Sonnet 5.5, Gemini 2.5 Pro, DeepSeek V4 Pro.
- **Tier 2:** GPT-5 mini, GPT-4.1 mini, Gemini 2.5 Flash, Mistral Large 3, Mistral Medium 3.5, DeepSeek V4.1 Flash, Llama 3.3 70B, GPT-OSS 120B.

### 5. RAG / Q&A (`rag_qa`)

- **Tier 3:** GPT-5, GPT-4.1, GPT-4o, Claude Opus 5.5, Claude Sonnet 5.5, Gemini 2.5 Pro, Mistral Large 3, DeepSeek V4 Pro (strong grounded citation adherence).
- **Tier 2:** GPT-5 mini, GPT-4.1 mini, Claude Haiku 5.5, Gemini 2.5 Flash, Mistral Medium 3.5, DeepSeek V4.1 Flash, Llama 3.3 70B, GPT-OSS 120B.
- **Tier 1:** GPT-5 nano, Gemini 2.5 Flash-Lite, Mistral Small 4, DeepSeek Flash Off-Peak, Llama 3.1 8B Instant.

### 6. Agentic / Multi-step (`agentic`)

*Judgment note:* Tool calling, error recovery, and multi-turn planning compound small per-step error rates exponentially. We keep **Tier 3** limited to top proprietary and frontier reasoning models (GPT-5, GPT-4.1, GPT-4o, Claude Opus 5.5, Claude Sonnet 5.5, Gemini 2.5 Pro, DeepSeek V4 Pro), and classify `claude-haiku-5-5` as **Tier 1** for multi-step agent loops so `"good_enough"` workflows don't silently fail tool schemas.

---

## Uncertainty & Human Judgment Notes

1. **Task-specific variance:** A model placed in Tier 2 may outperform a Tier 3 model on narrow, few-shot domain tasks after prompt tuning, or underperform on zero-shot edge cases. Teams should spot-check 50–100 production traces before switching.
2. **DeepSeek Off-Peak tiering:** `deepseek-flash-offpeak` shares weights with `deepseek-flash` but is placed at Tier 1 for latency-sensitive workflows (`chat`, `rag_qa`, `agentic`) because off-peak UTC scheduling introduces operational constraints.
3. **Mistral pricing inversion:** On Mistral's published 2026 pricing snapshot, `mistral-large-3` ($0.50/$1.50) is priced lower than `mistral-medium-3-5` ($1.50/$7.50); our engine preserves exact published prices rather than fabricating an artificial price hierarchy.

