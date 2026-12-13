# TokenTrim — LLM Cost Optimizer (Meterline Assignment)

TokenTrim is a free SaaS web application built for Meterline that helps engineering teams and startups cut their monthly Large Language Model (LLM) API bills without sacrificing output quality. Users can describe their AI workloads in plain English or enter metrics manually, review inferred values, run a deterministic sequential cost engine across six providers, and save or share privacy-safe public reports.

- **Deployed Website:** `[Pending live Vercel deployment — add production URL after deploying]`
- **Demo Video:** `[Pending recording — add Loom/YouTube walkthrough URL]`
- **GitHub Repository:** https://github.com/rajesh13103/Internship-Assignment

## Screenshots

> `[Capture and commit at least 3 screenshots after deploying to Vercel:]`
> 1. `docs/screenshots/01-landing.png` — Landing page hero & illustrative preview
> 2. `docs/screenshots/02-analyzer-intake.png` — Plain-English AI intake & review confirmation screen
> 3. `docs/screenshots/03-results-report.png` — Results dashboard, sequential lever chart, and public `/report/[id]` view

---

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

Apply `supabase/migrations/20261211000001_initial_schema.sql` in the Supabase SQL Editor or via Supabase CLI (`supabase db push`) to create `reports`, `workloads`, `leads`, `price_alert_subscriptions`, `daily_llm_usage`, and `ip_rate_limits` with Row Level Security enabled.

### 4. Local Development & Verification

```bash
npm run dev        # Start local Next.js server on http://localhost:3000
npm run typecheck  # TypeScript strict check
npm run lint       # ESLint check
npm test           # Run Vitest suite (uses mocked LLM, Supabase, and Resend)
npm run build      # Production build verification
```

### 5. Deploy to Vercel

1. Import the GitHub repository into Vercel with root directory set cleanly (repository root).
2. Add the environment variables above in **Vercel → Project Settings → Environment Variables** (setting `NEXT_PUBLIC_APP_URL` to your `https://<your-app>.vercel.app` domain).
3. Deploy `main`; verify `/api/health`, `/analyze`, and `/report/[id]` live, then run Lighthouse Mobile (`Performance >= 85`, `Accessibility >= 90`, `Best Practices >= 90`).

---

## Decisions (5 Key Technical Trade-Offs)

1. **AI Strictly Isolated to Plain-English Intake:** Using `gpt-4o-mini` solely inside `POST /api/intake` with Zod validation keeps all monetary math 100% deterministic in TypeScript (`src/lib/engine/cost-engine.ts`). We traded slightly more TypeScript modeling code for auditability, zero hallucinated savings, and effortless unit testing.
2. **Sequential Telescoping Pipeline Over Independent Multipliers:** Instead of applying caching, batching, and routing independently to the original baseline, every lever operates strictly on remaining post-previous-lever spend (`Baseline → Downgrade → Caching → Batch → Routing → Hypothetical 20% Meterline Discount`). This prevents inflated savings claims (such as caching a flagship model you just recommended replacing).
3. **Nullable Extraction Schema + Mandatory Human Review Gate:** Early prompt iterations guessed missing token counts silently. Switching to nullable fields + `candidateModelIds` for ambiguous names (`"GPT-4-class"`) forces users to confirm or edit inferred values in `ExtractedReviewPanel` before running calculations, trading one extra click for far higher output trust.
4. **Curated Pricing Snapshot Over Live Price Scraping:** `src/lib/pricing/model-catalog.ts` uses an audited snapshot (`2026-12-11`, sourced in `PRICING_SOURCES.md`) instead of fragile HTML scraping of 6 provider sites. This avoids broken deployments if a vendor changes DOM layout, at the cost of manual snapshot updates when prices change.
5. **Server-Side Supabase Access + Strict Public DTO Projection:** Enabling RLS on all tables to block `anon` reads and routing writes/reads through Next.js API routes with `publicReportDtoSchema` ensures `email`, `companyName`, and internal UUIDs can never leak onto `/report/[id]` or Open Graph cards.
