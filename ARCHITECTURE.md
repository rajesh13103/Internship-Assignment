# Architecture — TokenTrim (LLM Cost Optimizer)

## 1. System Overview

TokenTrim is a full-stack Next.js (App Router) application designed around a strict separation between **AI-assisted intake** and **deterministic financial modeling**:

- **AI is used in exactly one place:** converting unstructured plain-English workload descriptions into an editable JSON draft via `POST /api/intake` (`src/lib/ai/intake-service.ts`).
- **All monetary calculations, model recommendations, and savings breakdowns are 100% deterministic TypeScript** (`src/lib/engine/cost-engine.ts`). An LLM never decides or estimates dollar savings.

```mermaid
flowchart TD
    U[Visitor Browser] -->|Option A: Plain-English Text| API_IN[/api/intake POST/]
    U -->|Option B: Manual Entry| FORM[WorkloadForm + localStorage]

    subgraph Guardrails [Server-Side AI Guardrails]
        VAL_REQ[Zod Length/Input Check]
        RL[IP Rate Limiter]
        CAP[$5/Day LLM Spend Guard]
    end

    API_IN --> VAL_REQ --> RL --> CAP
    CAP -->|Under Cap| LLM[OpenAI gpt-4o-mini JSON Output]
    CAP -->|Cap Hit / Timeout / No Key| FB[Manual Entry Fallback + Preserved Text]
    LLM --> ZOD[Zod Schema + Catalog Model ID Verification]
    ZOD -->|Editable Draft + Inferred/Missing Flags| REV[ExtractedReviewPanel]
    REV -->|User Confirms Inputs| FORM

    FORM -->|Zod Validation + Submit| ENG[Deterministic Cost Engine]
    ENG --> CAT[(Model Pricing Catalog & Quality Tiers)]
    ENG --> DASH[ResultsDashboard + Recharts SavingsChart]
```

## 2. Workload Form & Plain-English Intake Architecture

- **Option A (`NaturalLanguageIntake` + `ExtractedReviewPanel`):** Collects up to 2,000 characters, calls `/api/intake`, and renders an explicit review step where `User provided`, `AI inferred`, and `Missing · Required` fields are visually separated. Ambiguous model references (e.g., `"GPT-4-class"`) surface clickable catalog matches instead of silently guessing.
- **Option B (`WorkloadForm` + `WorkloadRow`):** Always accessible without AI, persists drafts in `localStorage` (`tokentrim_workloads_v1`), and validates with `workloadArraySchema`.
- **Confirmation Gate:** The deterministic engine `optimizeWorkloads()` is invoked **only** after the user explicitly submits `WorkloadForm` or clicks **Confirm & Calculate Costs** in `ExtractedReviewPanel`.

## 3. Model Pricing Catalog & Update Strategy

- **Centralized Catalog:** `src/lib/pricing/model-catalog.ts` stores verified models across 6 providers (`openai`, `anthropic`, `google`, `mistral`, `deepseek`, `groq`), covering `flagship`, `mid`, and `small` tiers for every provider.
- **Pricing Update Strategy:** The catalog is a manually audited snapshot (checked `2026-12-11`, documented in `PRICING_SOURCES.md`). Updating prices requires updating `model-catalog.ts`, `lastVerifiedDate`, and `PRICING_SOURCES.md`, then running `npm test`. Unsupported features (e.g., Groq Llama prompt caching, DeepSeek native Batch API) are explicitly flagged `supported: false`.

## 4. Cost Engine Architecture & Double-Counting Prevention

`src/lib/engine/cost-engine.ts` executes a **strictly sequential telescoping pipeline** per workload:

1. **Current Baseline:** `(requests * avgInputTokens / 1e6 * inputPrice) + (requests * avgOutputTokens / 1e6 * outputPrice)`.
2. **Model Downgrade:** Picks the cheapest model meeting the user's `qualityRequirement` for the `taskType`. All downstream levers run on this selected model—never on the replaced model.
3. **Prompt Caching:** Applied on the selected model only when `caching.supported === true` and `repeatedPrefixTokens >= minPrefixTokens`, assuming a 90% cache hit / 10% write refresh split.
4. **Batch Processing:** Applied strictly to `afterCachingMonthlyUsd * batchEligiblePct * discountFraction` when `batch.supported === true`.
5. **Smart Routing:** Applied only when `qualityRequirement === "good_enough"`, routing a task-specific easy share (`15%–50%`) strictly from remaining **non-batch** traffic (`1 - batchShare`).
6. **Meterline Committed Capacity:** Applies the assignment's hypothetical flat 20% discount once to `afterRoutingMonthlyUsd`, displayed separately from API-only savings.

## 5. LLM Cost, Abuse Controls & Honest Limitations

- **Server-Side Only:** `OPENAI_API_KEY` is read exclusively inside `src/lib/ai/intake-service.ts`.
- **Input & Output Bounds:** Descriptions are capped at `2,000` characters (`intakeRequestSchema`); `max_tokens` is capped at `1,200`; `AbortController` enforces a `12s` timeout; model selection is locked to an allow-list (`gpt-4o-mini` default).
- **IP Rate Limiting (`src/lib/security/rate-limit.ts`):** Limits `/api/intake` requests per IP window (default 20/hour).
- **Daily $5.00 Spend Cap (`src/lib/security/spend-guard.ts`):** Estimates worst-case cost pre-flight and records actual token spend against the UTC daily ledger. When `$5.00` is reached, AI intake returns `503` while manual entry remains fully usable.
- **Honest Storage & Enforcement Limitations:** When `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are configured, `daily_llm_usage` and `ip_rate_limits` persist in shared PostgreSQL across serverless instances. Without Supabase configured (local dev), the guard falls back to process-local memory, which resets on cold starts/redeploys and cannot enforce a global cap across multiple serverless workers. In addition, concurrent in-flight requests right at `$4.99` can slightly overshoot `$5.00` unless backed by an atomic database increment RPC or provider-level hard spend limit in the OpenAI billing dashboard.

## 6. Scaling to 10,000 Reports per Day

- Cost engine executes in-memory in <2ms per request.
- Move IP rate limiting and normalized prompt-extraction caching to Redis / Vercel KV.
- Store saved reports in Supabase PostgreSQL (Phase 7) and edge-cache immutable `/report/[id]` and OG image responses.
