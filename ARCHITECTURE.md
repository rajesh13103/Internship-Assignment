# Architecture — TokenTrim (LLM Cost Optimizer)

## 1. System Overview

TokenTrim is a full-stack Next.js (App Router) application designed around a strict separation between **AI-assisted intake** and **deterministic financial modeling**:

- **AI is used in exactly one place:** converting unstructured plain-English workload descriptions into a structured JSON draft via a server-side endpoint (`/api/intake`).
- **All monetary calculations, model recommendations, and savings breakdowns are 100% deterministic TypeScript** (`src/lib/engine/`). An LLM never decides or estimates dollar savings.

```mermaid
flowchart TD
    U[Visitor Browser] -->|1. Plain-English Text| API_IN[/api/intake POST/]
    U -->|Or Manual Entry| FORM[Workload Form + localStorage]

    subgraph Guardrails [Server-Side AI Guardrails]
        RL[IP Rate Limiter]
        CAP[$5/Day LLM Spend Guard]
    end

    API_IN --> RL --> CAP
    CAP -->|Under Cap| LLM[OpenAI Structured JSON Output]
    CAP -->|Cap Hit / Timeout| FB[Manual Entry Fallback]
    LLM --> ZOD[Zod Schema Validation + Inferred Flagging]
    ZOD -->|Editable Draft| FORM

    FORM -->|User Confirms Inputs| ENG[Deterministic Cost Engine]
    ENG --> CAT[(Verified Model Catalog & Quality Tiers)]
    ENG --> DASH[Results Dashboard + Recharts]

    DASH -->|Optional Email Capture| API_REP[/api/reports POST/]
    API_REP --> DB[(Supabase PostgreSQL)]
    API_REP --> EMAIL[Resend Transactional Email]
    DB -->|Stripped Public DTO| PUB[/report/id + Dynamic OG Image/]
```

## 2. Data Flow: Plain-English Input to Final Report

1. **Intake (Optional AI Assist):** User describes their LLM usage in natural language (e.g., *"40k support chats/month on GPT-4 with a long system prompt"*). `/api/intake` enforces input length limits, checks IP rate limits, and verifies the $5/day global LLM spend budget before calling the configured OpenAI model with `response_format` JSON schema.
2. **Validation & Human Review:** The server validates the LLM output with Zod, marks which fields were inferred vs. explicitly stated, and returns the editable draft to the UI. Missing critical values are flagged for the user to confirm. If the AI call fails, times out, or exceeds budget, the UI falls back cleanly to the manual form.
3. **Deterministic Optimization Pipeline:** Once the user confirms workload parameters, the TypeScript engine runs a sequential, non-double-counting pipeline per workload:
   1. Baseline monthly spend (`requests * tokens * published $/1M`).
   2. Quality-constrained model downgrade (within user's `qualityRequirement` and `taskType`).
   3. Eligible prompt caching savings on the selected model's actual cache write/read rules and minimum token threshold.
   4. Eligible batch processing savings on non-realtime traffic for models/providers supporting batch discounts.
   5. Smart routing savings on remaining non-batch traffic using an explicit complexity split.
   6. Hypothetical Meterline 20% committed-capacity discount applied to remaining eligible list-price spend (explicitly labeled as an assignment assumption).
4. **Results & Lead Capture:** The dashboard displays headline metrics, per-workload explanations, top 3 model alternatives, and a lever breakdown chart without requiring login. Entering an email saves the report in Supabase PostgreSQL, triggers a Resend email with the unique URL, and unlocks `/report/[id]` with email and company name stripped from the public response.

## 3. Technology Choices

- **Next.js App Router + TypeScript:** Single codebase for React UI, server-side API routes, dynamic metadata, and `ImageResponse` Open Graph image generation, ensuring secrets (`OPENAI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`) never enter the client bundle.
- **Tailwind CSS + Accessible Primitives:** Fast iteration on a bespoke dark-navy/teal developer aesthetic without prebuilt dashboard templates.
- **Zod:** Single source of truth for runtime validation of user forms, API payloads, and structured LLM JSON outputs.
- **Supabase PostgreSQL:** Relational storage for `reports`, `workloads`, `leads`, `price_alert_subscriptions`, and `daily_llm_usage` with server-side DTO filtering for public routes.
- **Vitest + React Testing Library:** Fast deterministic unit and validation testing in CI.

## 4. LLM Cost and Latency Controls

- **Hard $5/Day Budget Cap:** Every `/api/intake` call estimates max worst-case cost before execution and records actual token usage against the daily UTC budget in storage. Once `$5.00` is reached, AI intake returns `503` with a clear message while manual entry remains 100% functional.
- **Bounded Inputs & Timeouts:** Natural-language input is capped at 2,000 characters; `max_tokens` is strictly bounded; server-side `AbortController` enforces a 12-second timeout.
- **IP Rate Limiting:** Prevents single-visitor abuse on both `/api/intake` and `/api/reports`.

## 5. Scaling to 10,000 Reports per Day

At 10,000 reports/day (~7 reports/minute average, ~30–50/minute peak):
1. **Cost Engine:** Runs in-memory in <2ms per request; can run client-side or on edge functions with zero DB load.
2. **Database & Rate Limiting:** Move in-memory rate limits to Upstash Redis / Vercel KV; index `reports(slug)` and partition or archive `daily_llm_usage`.
3. **LLM Intake Caching:** Hash normalized plain-English descriptions in Redis so identical/example prompts return cached structured drafts without hitting OpenAI.
4. **OG Images & Public Reports:** Cache `/report/[id]` and `/report/[id]/opengraph-image` at the CDN edge (`Cache-Control: public, s-maxage=86400`) since saved reports are immutable snapshots.

