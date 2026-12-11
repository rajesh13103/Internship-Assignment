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
        RL[IP Rate Limiter - Hashed IP]
        CAP[$5/Day LLM Spend Guard]
    end

    API_IN --> VAL_REQ --> RL --> CAP
    CAP -->|Under Cap| LLM[OpenAI gpt-4o-mini JSON Output]
    CAP -->|Cap Hit / Timeout / No Key| FB[Manual Entry Fallback + Preserved Text]
    LLM --> ZOD[Zod Schema + Catalog Model ID Verification]
    ZOD -->|Editable Draft| REV[ExtractedReviewPanel]
    REV -->|User Confirms| FORM

    FORM -->|Zod Validation| ENG[Deterministic Cost Engine]
    ENG --> CAT[(Model Pricing Catalog & Quality Tiers)]
    ENG --> DASH[ResultsDashboard + Recharts SavingsChart]

    DASH -->|Save Report| API_REP[/api/reports POST/]
    DASH -->|Optional Email Capture| API_LEAD[/api/leads POST/]
    DASH -->|Low-Savings Alert Signup| API_ALT[/api/alerts POST/]

    API_REP -->|Recalculate Server-Side| DB[(Supabase PostgreSQL + RLS)]
    API_LEAD -->|Save + Deduplicate| DB
    API_LEAD -->|Send Link| EMAIL[Resend HTML Email]
    API_ALT -->|Early-Access Interest| DB

    DB -->|publicReportDtoSchema Sanitizer| PUB[/report/id + Dynamic OG Image/]
```

## 2. Database Schema & Privacy Model (`supabase/migrations/20261211000001_initial_schema.sql`)

Six PostgreSQL tables with UUID primary keys, foreign key cascades, check constraints, and Row Level Security (RLS) enabled on every table:

1. **`reports`:** Stores `public_slug` (12-char cryptographic base64url slug), `submission_hash` (idempotency deduplication), calculated monthly/annual spend & savings totals, `optimization_breakdown` JSONB, and `expires_at` (365-day retention).
2. **`workloads`:** Stores normalized workload parameters and `optimization_result` JSONB linked via `report_id` (`ON DELETE CASCADE`).
3. **`leads`:** Stores `email` (lowercased/trimmed), optional `company_name`, `role`, `monthly_spend_band`, `consent_accepted`, and `email_delivery_status` (`pending` | `sent` | `skipped` | `failed`) with `unique (report_id, email)`.
4. **`price_alert_subscriptions`:** Stores notification-interest signups for low-savings (`<$50/mo`) stacks (`unique (email)`), explicitly labeled as early-access interest rather than active live price-polling.
5. **`daily_llm_usage`:** Shared persistent UTC daily spend ledger enforcing the `$5.00/day` AI extraction cap.
6. **`ip_rate_limits`:** Stores sliding-window request counts keyed by SHA-256 hashed IP addresses (`hashClientIp`) so raw PII IPs are not persisted.

### Privacy & Security Decisions
- **Least-Privilege Access:** RLS denies direct `anon`/`authenticated` table access. Only server-side Next.js API routes and Server Components access Supabase via `SUPABASE_SERVICE_ROLE_KEY`.
- **Server-Side Recalculation:** `POST /api/reports` and `POST /api/leads` accept raw workloads and recompute all numbers server-side using `optimizeWorkloads()`, ignoring any client totals.
- **Public DTO Filtering (`sanitizeToPublicReportDto`):** `/report/[id]`, `GET /api/reports/[id]`, and `/report/[id]/opengraph-image` strictly validate `publicSlug` (`^[A-Za-z0-9_-]{8,32}$`) and project only non-PII fields through `publicReportDtoSchema`. Email addresses, company names, leads, and internal database UUIDs never cross the public API boundary.

## 3. Transactional Email & Failure Behavior (`src/lib/email/resend.ts`)

- **Resend Integration:** Sends responsive dark-themed HTML report summaries with Meterline branding and the public `/report/[id]` link.
- **Deduplication:** Repeated submissions for the same `(report_id, email)` pair with `email_delivery_status = 'sent'` return `emailStatus: 'already_sent'` without sending duplicate emails.
- **Failure & Unconfigured Handling:**
  - If `RESEND_API_KEY` is missing, the report and lead are still saved in Supabase, `email_delivery_status` is set to `'skipped'`, and the UI notifies the user honestly while surfacing the shareable `/report/[id]` URL.
  - If Resend returns an error, `email_delivery_status` is recorded as `'failed'`, and the report link remains immediately usable.

## 4. Public Shareable Reports & Dynamic Open Graph Cards

- **`/report/[id]` (`src/app/report/[id]/page.tsx`):** Server-rendered public view reusing `ResultsDashboard` with a creation date, privacy confirmation notice, and one-click URL copy button. Invalid or missing slugs render `not-found.tsx` and safe non-indexing metadata.
- **`/report/[id]/opengraph-image.tsx`:** Uses `next/og` `ImageResponse` (`1200x630` PNG) displaying Meterline branding, monthly savings, annual savings, and percentage reduction—with zero personal information.

## 5. LLM Cost, Abuse Controls & Honest Limitations

- **Intake Guardrails:** `2,000`-char input cap, `1,200` `max_tokens`, `12s` timeout, allow-listed extraction model (`gpt-4o-mini`), IP rate limits, and `$5.00/day` budget check.
- **Limitations:**
  - When `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` are not configured locally, saving reports returns a controlled `503 DB_NOT_CONFIGURED` error, and the AI spend guard/rate limiter falls back to process-local memory.
  - Price-change alert signups record user interest in PostgreSQL; automated background price-change polling and outbound alert cron jobs are outside Phase 5 scope.
