# TokenTrim — LLM Cost Optimizer (Meterline Assignment)

TokenTrim is a free SaaS web application built for Meterline that helps engineering teams and startups cut their monthly Large Language Model (LLM) API bills without sacrificing output quality. Users can describe their AI workloads in plain English or enter metrics manually, review inferred values, run a deterministic sequential cost engine across six providers, and save or share privacy-safe public reports.

> **Current Build Status:** Phases 1–5 implemented and verified locally (`typecheck`, `lint`, `vitest`, `next build`). Live external services (Supabase, OpenAI, Resend) activate once environment variables are provided; CI/CD (`ci.yml`), Vercel deployment, and remaining entrepreneurial docs are upcoming.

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
| `NEXT_PUBLIC_APP_URL` | Recommended | Base URL used for public report links, canonical tags, OG images, and Resend email links (e.g. `http://localhost:3000`). |
| `OPENAI_API_KEY` | Optional for AI intake | Server-side key for `POST /api/intake`. Manual entry works without it. |
| `OPENAI_MODEL` | Optional | Allow-listed extraction model (defaults to `gpt-4o-mini`). |
| `DAILY_LLM_BUDGET_USD` | Optional | Daily AI intake spend cap in USD (defaults to `5.00`). |
| `RATE_LIMIT_MAX_REQUESTS` | Optional | Max `/api/intake` requests per IP window (defaults to `20`). |
| `RATE_LIMIT_WINDOW_SECONDS` | Optional | IP rate-limit window in seconds (defaults to `3600`). |
| `SUPABASE_URL` | Required for saving reports/leads | Server-side Supabase project URL (never exposed to browser). |
| `SUPABASE_SERVICE_ROLE_KEY` | Required for saving reports/leads | Server-side Supabase service role key (never exposed to browser). |
| `RESEND_API_KEY` | Optional for report emails | Transactional email API key. Saving reports still works without it. |
| `RESEND_FROM_EMAIL` | Optional | Verified Resend sender identity (e.g. `TokenTrim <reports@yourdomain.com>`). |

### 3. Supabase Database Migration

Apply the SQL migration in `supabase/migrations/20261211000001_initial_schema.sql` using the Supabase SQL Editor or Supabase CLI (`supabase db push`). It creates:
- `reports`, `workloads`, `leads`, `price_alert_subscriptions`, `daily_llm_usage`, and `ip_rate_limits`
- UUID primary keys, foreign key cascades, unique constraints, check constraints, indexes, and strict Row Level Security (RLS) policies denying direct `anon`/`authenticated` reads.

### 4. Run locally & test

```bash
npm run dev        # Start local Next.js server on http://localhost:3000
npm run typecheck  # TypeScript strict check
npm run lint       # ESLint check
npm test           # Run Vitest suite (uses mocked LLM, Supabase, and Resend)
npm run build      # Production build verification
```

## Key Technical Decisions

1. **AI Strictly Isolated to Intake:** Plain-English extraction runs only in `POST /api/intake` (`gpt-4o-mini` structured JSON + Zod validation). All pricing, downgrades, caching, batching, routing, and savings calculations run in deterministic TypeScript (`src/lib/engine/cost-engine.ts`).
2. **Sequential Pipeline Prevents Double-Counting:** Optimization levers execute in a strict telescoping sequence (`Baseline -> Model Downgrade -> Prompt Caching -> Batch Processing -> Smart Routing -> Hypothetical 20% Meterline Discount`).
3. **Server-Side Cost Recalculation:** `POST /api/reports` and `POST /api/leads` never trust client-submitted totals; the server validates workloads and recalculates everything through `optimizeWorkloads()`.
4. **Privacy-Safe Public Reports (`/report/[id]`):** Public retrieval projects rows through `publicReportDtoSchema`, stripping email addresses, company names, lead records, and internal UUIDs before rendering or generating dynamic Open Graph images.
5. **Graceful External Service Fallbacks:** Missing `OPENAI_API_KEY` falls back cleanly to manual entry; missing `RESEND_API_KEY` or email delivery failure still saves the report and surfaces the shareable `/report/[id]` link honestly without pretending an email was sent.
