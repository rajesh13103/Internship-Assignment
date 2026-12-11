# Automated Tests — TokenTrim (LLM Cost Optimizer)

## How to Run

```bash
# Run all automated tests once
npm test

# Watch mode during local development
npm run test:watch

# Run a single test file
npx vitest run src/tests/cost-engine.test.ts
```

---

## Test Suite Inventory

| Test File | Purpose & Coverage |
| :--- | :--- |
| `src/tests/smoke.test.ts` | Validates Phase 1 shared Zod workload & lead capture schemas (valid payloads, out-of-range percentages, negative tokens). |
| `src/tests/pricing-catalog.test.ts` | Verifies `validateCatalogIntegrity()` across all 6 required providers (`openai`, `anthropic`, `google`, `mistral`, `deepseek`, `groq`), confirming each includes `flagship`, `mid`, and `small` models with valid HTTPS sources and dates. |
| `src/tests/cost-engine.test.ts` | **12 deterministic cost-engine tests** using controlled numeric fixtures: (1) input/output token math, (2) multi-workload totals, (3) zero requests, (4) unknown model & negative input errors, (5) quality-constrained downgrades, (6) prompt caching 90/10 hit/write + minimum token floor, (7) batch discount proportionality, (8) smart routing on non-batch traffic only + `must_stay_frontier` guard, (9) Meterline 20% committed capacity applied once, (10) sequential non-double-counting telescoping invariant, (11) savings capped at baseline, (12) unsupported caching/batch handling. |
| `src/tests/landing.test.tsx` | Verifies Phase 2 landing page hero copy, primary CTA `/analyze` link, all 6 provider cards, and accessible FAQ accordion expansion. |
| `src/tests/analyze-page.test.tsx` | Tests Phase 3 `/analyze` manual workflow: adding/removing workload lines, inline Zod validation errors on invalid inputs, high-savings (`>$1,000/mo`) Meterline callout, and honest low-savings (`<$50/mo`) state. |
| `src/tests/intake-validation.test.ts` | **11 Phase 4 AI-intake & security tests** (with mocked LLM client, zero paid API calls): valid structured output, malformed JSON (`422`), null provider/missing requests, hallucinated/unknown `modelId` rejection, percentage validation, empty & >2,000-char description rejection, timeout fallback (`504`), missing API key fallback (`503`), `$5/day` spend cap exhaustion, and IP rate limiting. |
| `src/tests/intake-ui.test.tsx` | **Phase 4 UI workflow tests** (with mocked `fetch` to `/api/intake`): verifies description preservation & manual fallback on 503 error, `AI inferred` & `Missing · Required` badges in `ExtractedReviewPanel`, ambiguous candidate model selection, field editing, and proof that `optimizeWorkloads()` is **not** called until the user clicks `Confirm & Calculate Costs`. |

