# Landing Page Copy — TokenTrim (LLM Cost Optimizer)

## Hero Headline (5 words — max 10)
Stop Overpaying for AI APIs.

## Subheadline (16 words — max 25)
Find cheaper models, optimize token usage, and reduce your LLM spending with intelligent cost analysis.

## Primary CTA Copy
Analyze My AI Costs

## Secondary CTA Copy
Explore How It Works

## Social Proof Block (Mocked — Explicitly Labeled)
> **[MOCKED SOCIAL PROOF FOR ASSIGNMENT LANDING COPY REVIEW — NOT REAL CUSTOMER QUOTES]**
>
> - *"We thought GPT-4o was non-negotiable until TokenTrim showed 78% of our traffic was simple JSON classification."* — **Mocked Lead Engineer, Series A SaaS**
> - *"Prompt caching + batch pricing cut our nightly summarization run from \$1,900/mo to under \$400/mo."* — **Mocked CTO, Developer Tools Startup**
> - *(Note: On the live landing page, we intentionally omit customer testimonials and label the sample dashboard clearly as Illustrative Demo Data.)*

## Five FAQ Questions

### 1. How does the LLM Cost Optimizer work?
You describe your workload in plain English or enter request volumes, token averages, and quality needs directly. An AI parser turns plain-English text into an editable draft, and our deterministic TypeScript engine evaluates model downgrades, prompt caching, batch pricing, smart routing, and Meterline committed capacity sequentially without double-counting.

### 2. Is this tool free?
Yes. TokenTrim is 100% free to use with no login required. You see your full breakdown before ever being asked for an email address.

### 3. How accurate is this?
Token pricing, cache rates, and batch discounts are sourced directly from official provider pricing pages (documented in `PRICING_SOURCES.md`). Assumptions for smart routing splits and Meterline's hypothetical 20% committed-capacity discount are stated explicitly alongside every line item.

### 4. Is my data stored?
Draft workload inputs stay in your browser (`localStorage`) until you explicitly save a report with your email. Saved reports store workload configurations and calculations in PostgreSQL, and email addresses and company names are always stripped from public `/report/[id]` URLs.

### 5. Does this tool support multiple AI providers?
Yes. It covers flagship, mid-tier, and smallest models across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and hosted open-weight models via Groq / Together.

