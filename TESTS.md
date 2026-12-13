# Automated Tests — TokenTrim (LLM Cost Optimizer)

## How to Run

```bash
# Run all automated tests once
npm test

# Watch mode during local development
npm run test:watch

# Run a single test file
npx vitest run src/tests/reports-persistence.test.ts
```

---

## Test Suite Inventory

| Test File | Purpose & Coverage |
| :--- | :--- |
| `src/tests/smoke.test.ts` | Validates Phase 1 shared Zod workload & lead capture schemas (valid payloads, out-of-range percentages, negative tokens). |
| `src/tests/pricing-catalog.test.ts` | Verifies `validateCatalogIntegrity()` across all 6 required providers (`openai`, `anthropic`, `google`, `mistral`, `deepseek`, `groq`), confirming each includes `flagship`, `mid`, and `small` models with valid HTTPS sources and dates. |
| `src/tests/cost-engine.test.ts` | **12 deterministic cost-engine tests** using controlled numeric fixtures: input/output token math, multi-workload totals, zero requests, unknown model & negative input errors, quality-constrained downgrades, prompt caching 90/10 hit/write + minimum token floor, batch discount proportionality, smart routing on non-batch traffic only + `must_stay_frontier` guard, Meterline 20% committed capacity applied once, sequential non-double-counting telescoping invariant, savings capped at baseline, and unsupported caching/batch handling. |
| `src/tests/landing.test.tsx` | Verifies Phase 2 landing page hero copy, primary CTA `/analyze` link, all 6 provider cards, and accessible FAQ accordion expansion. |
| `src/tests/analyze-page.test.tsx` | Tests Phase 3 `/analyze` manual workflow: adding/removing workload lines, inline Zod validation errors on invalid inputs, high-savings (`>$1,000/mo`) Meterline callout, and honest low-savings (`<$50/mo`) state. |
| `src/tests/intake-validation.test.ts` | **11 Phase 4 AI-intake & security tests** (with mocked LLM client, zero paid API calls): valid structured output, malformed JSON (`422`), null provider/missing requests, hallucinated/unknown `modelId` rejection, percentage validation, empty & >2,000-char description rejection, timeout fallback (`504`), missing API key fallback (`503`), `$5/day` spend cap exhaustion, and IP rate limiting. |
| `src/tests/intake-ui.test.tsx` | **Phase 4 UI workflow tests** (with mocked `fetch` to `/api/intake`): description preservation & manual fallback on 503 error, `AI inferred` & `Missing · Required` badges in `ExtractedReviewPanel`, ambiguous candidate model selection, field editing, and proof that `optimizeWorkloads()` is not called until user confirmation. |
| `src/tests/reports-persistence.test.ts` | **11 test cases covering all 15 Phase 5 requirements** (with mocked `ReportsStore` and `EmailSender`, zero live DB writes or emails): report creation, server-side cost recalculation, workload persistence, duplicate report deduplication, invalid workload rejection, lead email normalization & validation, duplicate lead/email prevention, price-alert validation & duplicate handling, missing `RESEND_API_KEY` graceful skip, failed Resend delivery fallback, public report retrieval, PII stripping (email, company, internal UUID), invalid/missing report slug 400/404 handling, dynamic Open Graph metadata & `ImageResponse` PNG generation, and unconfigured Supabase `503` guard. |
| `src/tests/report-actions-ui.test.tsx` | **3 React Testing Library UI tests** for `ReportActionsPanel`: saving a shareable public report link, lead capture consent validation + Resend `skipped` fallback notice, and low-savings (`<$50/mo`) price-alert early-access subscription flow. |
