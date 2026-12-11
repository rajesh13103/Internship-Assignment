# TokenTrim — LLM Cost Optimizer (Meterline Assignment)

TokenTrim is a free SaaS web application built for Meterline that helps engineering teams and startups cut their monthly Large Language Model (LLM) API bills without sacrificing output quality. Users can describe their AI workloads in plain English or enter metrics manually, review inferred values, and run a deterministic sequential cost engine across six providers.

> **Current Build Status:** Phases 1–4 implemented and verified locally (`typecheck`, `lint`, `vitest`, `next build`). Phases 5–12 (Supabase persistence, Resend emails, public shareable reports, CI/CD, and deployment) are upcoming.

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `OPENAI_API_KEY` | Optional for AI intake | Server-side key for `/api/intake`. Manual entry works without it. |
| `OPENAI_MODEL` | Optional | Allow-listed extraction model (defaults to `gpt-4o-mini`). |
| `DAILY_LLM_BUDGET_USD` | Optional | Daily intake budget cap in USD (defaults to `5.00`). |
| `RATE_LIMIT_MAX_REQUESTS` | Optional | Max `/api/intake` requests per IP window (defaults to `20`). |
| `RATE_LIMIT_WINDOW_SECONDS` | Optional | IP rate-limit window in seconds (defaults to `3600`). |
| `SUPABASE_URL` | Optional (for shared rate/budget store & Phase 7) | Server-side Supabase project URL. |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Server-side Supabase service role key (never exposed to browser). |
| `RESEND_API_KEY` | Phase 8 | Transactional email key for sending saved report links. |

### 3. Run locally & test

```bash
npm run dev        # Start local Next.js server on http://localhost:3000
npm run typecheck  # TypeScript strict check
npm run lint       # ESLint check
npm test           # Run Vitest unit & UI test suite (no paid LLM calls)
npm run build      # Production build verification
```

## Key Technical Decisions

1. **AI Strictly Isolated to Intake:** Plain-English extraction runs only in `POST /api/intake` (`gpt-4o-mini` structured JSON + Zod validation). All pricing, downgrades, caching, batching, routing, and savings calculations run in deterministic TypeScript (`src/lib/engine/cost-engine.ts`).
2. **Sequential Pipeline Prevents Double-Counting:** Optimization levers execute in a strict telescoping sequence (`Baseline -> Model Downgrade -> Prompt Caching -> Batch Processing -> Smart Routing -> Hypothetical 20% Meterline Discount`) so caching is never calculated on a replaced model and batch traffic is never double-counted by routing.
3. **Nullable Extraction Schema Over Silent Guessing:** If a user's plain-English prompt omits request counts or uses ambiguous model names (e.g., `"GPT-4-class"`), the extractor returns `null` + `candidateModelIds` and requires human confirmation before running cost math.
4. **Honest Product Thresholds:** High-savings workloads (`>$1,000/mo`) highlight Meterline committed capacity; already-lean setups (`<$50/mo`) tell users honestly instead of manufacturing fake savings.
5. **Manual Fallback Always Available:** Missing API keys, timeouts, invalid AI JSON, or `$5/day` budget exhaustion return controlled HTTP errors while preserving the user's input and keeping manual calculation 100% functional.
