-- =============================================================================
-- TokenTrim (Meterline LLM Cost Optimizer) — Initial Supabase PostgreSQL Schema
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. reports
-- -----------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  public_slug text not null unique check (public_slug ~ '^[A-Za-z0-9_-]{8,32}$'),
  submission_hash text unique,
  current_monthly_usd numeric(14, 4) not null check (current_monthly_usd >= 0),
  pre_committed_monthly_usd numeric(14, 4) not null check (pre_committed_monthly_usd >= 0),
  optimized_monthly_usd numeric(14, 4) not null check (optimized_monthly_usd >= 0),
  monthly_savings_usd numeric(14, 4) not null check (monthly_savings_usd >= 0),
  annual_savings_usd numeric(14, 4) not null check (annual_savings_usd >= 0),
  savings_pct numeric(6, 2) not null check (savings_pct >= 0 and savings_pct <= 100),
  optimization_breakdown jsonb not null,
  retention_days integer not null default 365 check (retention_days > 0),
  expires_at timestamptz not null default (now() + interval '365 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reports_public_slug on public.reports (public_slug);
create index if not exists idx_reports_created_at on public.reports (created_at desc);

-- -----------------------------------------------------------------------------
-- 2. workloads
-- -----------------------------------------------------------------------------
create table if not exists public.workloads (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  workload_name text not null,
  provider text not null check (provider in ('openai', 'anthropic', 'google', 'mistral', 'deepseek', 'groq')),
  model_id text not null,
  monthly_requests bigint not null check (monthly_requests >= 0),
  avg_input_tokens integer not null check (avg_input_tokens >= 0),
  avg_output_tokens integer not null check (avg_output_tokens >= 0),
  task_type text not null check (task_type in ('chat', 'classification', 'summarization', 'code_generation', 'rag_qa', 'agentic')),
  quality_requirement text not null check (quality_requirement in ('must_stay_frontier', 'good_enough', 'cheapest_that_works')),
  repeated_prefix_pct numeric(5, 2) not null check (repeated_prefix_pct >= 0 and repeated_prefix_pct <= 100),
  batch_eligible_pct numeric(5, 2) not null check (batch_eligible_pct >= 0 and batch_eligible_pct <= 100),
  optimization_result jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_workloads_report_id on public.workloads (report_id);

-- -----------------------------------------------------------------------------
-- 3. leads (never exposed through public report endpoints)
-- -----------------------------------------------------------------------------
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  email text not null,
  company_name text,
  role text,
  monthly_spend_band text check (monthly_spend_band in ('under_500', '500_to_2500', '2500_to_10000', 'over_10000', '')),
  consent_accepted boolean not null default false check (consent_accepted = true),
  email_delivery_status text not null default 'pending' check (email_delivery_status in ('pending', 'sent', 'skipped', 'failed')),
  email_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_leads_report_email unique (report_id, email)
);

create index if not exists idx_leads_report_id on public.leads (report_id);
create index if not exists idx_leads_email on public.leads (email);

-- -----------------------------------------------------------------------------
-- 4. price_alert_subscriptions
-- -----------------------------------------------------------------------------
create table if not exists public.price_alert_subscriptions (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  report_id uuid references public.reports (id) on delete set null,
  models_watched jsonb not null default '[]'::jsonb,
  consent_accepted boolean not null default false check (consent_accepted = true),
  subscription_status text not null default 'early_access' check (subscription_status in ('early_access', 'active', 'unsubscribed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_price_alerts_email on public.price_alert_subscriptions (email);

-- -----------------------------------------------------------------------------
-- 5. daily_llm_usage ($5/day LLM spend guard)
-- -----------------------------------------------------------------------------
create table if not exists public.daily_llm_usage (
  usage_date date primary key,
  spent_usd numeric(12, 6) not null default 0 check (spent_usd >= 0),
  request_count integer not null default 0 check (request_count >= 0),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 6. ip_rate_limits (stores hashed IP identifiers only)
-- -----------------------------------------------------------------------------
create table if not exists public.ip_rate_limits (
  id uuid primary key default gen_random_uuid(),
  bucket_key text not null,
  ip_address text not null,
  route_key text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_ip_rate_limits_bucket_created
  on public.ip_rate_limits (bucket_key, created_at desc);

-- -----------------------------------------------------------------------------
-- Row Level Security (Least-Privilege: deny direct anon/authenticated access)
-- All application reads/writes flow through server-side API routes using service_role
-- with strict Zod validation and public DTO projection.
-- -----------------------------------------------------------------------------
alter table public.reports enable row level security;
alter table public.workloads enable row level security;
alter table public.leads enable row level security;
alter table public.price_alert_subscriptions enable row level security;
alter table public.daily_llm_usage enable row level security;
alter table public.ip_rate_limits enable row level security;

