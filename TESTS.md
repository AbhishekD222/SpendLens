# SpendLens Automated Test Suite

All unit tests run deterministically in Node via Vitest with **zero live LLM calls, zero live database connections, and zero external email/network requests**, so CI runs cleanly without API keys or secrets.

---

## Run Commands

```bash
# Run all automated unit tests (preferred CI command)
npm test
# or directly:
npx vitest run

# Full verification suite (lint, Next.js typegen + tsc, Vitest, production build)
npm run lint
npm run type-check
npx vitest run
npm run build
```

---

## Test Inventory (6 Files, 32 Tests)

### 1. `src/lib/sanity.test.ts` (1 test)
- **`runs assertions properly`**: Baseline sanity check verifying the Vitest runner executes assertions cleanly.

### 2. `src/lib/costEngine.test.ts` (11 tests) — Deterministic Cost Math & Waterfall Proofs
Covers `src/lib/costEngine.ts` and `src/lib/pricingCatalog.ts`:
1. **`1. computes exact current monthly cost and input/output split for gpt-6.3-astra`**: Verifies manual math (`2M` requests × `1,500` input / `250` output tokens on `gpt-6.3-astra` = `$24,000` input + `$20,000` output = `$44,000/mo`).
2. **`2. enforces strict non-double-counting waterfall sum and computes caching on post-downgrade target model`** *(non-double-counting proof)*: Runs a multi-line portfolio (`gpt-6.3-astra` chat + `claude-fable-5-2` frontier code generation) and proves:
   - `Math.abs(currentMonthlyCost - (downgrade + routing + caching + batch + committed) - optimizedMonthlyCost) < 1e-6`.
   - Prompt caching is calculated on the post-downgrade target model rather than inflated on the replaced `gpt-6.3-astra` frontier model.
3. **`3. enforces must_stay_frontier (with routing = 0) and cheapest_that_works quality requirements`**: Verifies `must_stay_frontier` keeps a frontier model and sets Step 2 `routing = 0`, while `cheapest_that_works` picks the cheapest eligible model (`ministral-3-3b`).
4. **`4. enforces Groq non-stacking batch vs caching and $0 batch for preview qwen/qwen3.8-27b`**: Verifies `openai/gpt-oss-120b` (`batchStacksWithCache: false`) caps combined cache + batch at 50% (`$165` on `$330` base, never stacking 50% on top of cached cost), and `qwen/qwen3.8-27b` (`status: 'preview'`, `batchSupported: false`) receives `$0` batch savings and displays `"Preview — no production SLA"`.
5. **`5. applies Claude Haiku 5.5 5x long-context tier (>100K input tokens) across all 4 rates during ranking and math`**: Verifies `avgInputTokens > 100_000` triggers the 5x rate tier across input/output/cacheRead/cacheWrite during both base cost and target ranking (`deepseek-flash` beats 5x Haiku) and emits `haiku_long_context_5x`.
6. **`6. emits OpenAI long-context warning when avgInputTokens > 272,000`**: Verifies `openai_long_context_272k` warning flag emission.
7. **`7. audits retired Mistral model (magistral-medium), emits deprecation warning, and excludes retired models from targets`**: Verifies retired models remain auditable, emit `retired_model`, and never appear in `targetModelId` or `topThreeOptions`.
8. **`8. sets isAlreadyEfficient when monthlySavings < 50 and showMeterlineCta when monthlySavings > 1000`**: Verifies both portfolio threshold flags.
9. **`9. computes exact cache breakeven hit rate and handles null/zero edge cases`**: Verifies `computeCacheBreakevenHitRate` for Anthropic Sonnet 5.5 (`0.50 / 2.40 ≈ 0.2083`), `0` when write surcharge is absent or `<= baseInput`, and `null` when caching is unsupported or `effectiveWrite <= cacheRead`.
10. **`10. converts USD amounts to INR with 3.5% forex markup + 18% GST on markup (+4.13%)`**: Verifies `convertUsdAmount` for `'USD'` passthrough and `'INR'` conversion (`92.31 * 1.0413`).
11. **`11. emits Gemini 3.8 Flash promo-expiry warning and Ministral 3 (3B) small-model trade-off note`**: Verifies `gemini_promo_expiry` warning and small-model trade-off note on `code generation`.

### 3. `src/lib/schemas.test.ts` (4 tests) — Workload & Intake Schema Validation
Covers `src/lib/schemas.ts`:
1. **`1. accepts valid AI intake JSON payload with inferredFields and strips unknown keys`**: Confirms `intakeResponseSchema` parses valid payloads and strips unexpected keys at both root and line levels.
2. **`2. rejects mismatched provider and modelId`**: Confirms `provider: 'openai'` + `modelId: 'claude-opus-5-5'` fails on `modelId`.
3. **`3. rejects negative tokens, zero requests, or out-of-range ratios`**: Confirms `avgOutputTokens < 0`, `requestsPerMonth = 0`, and `repeatedPrefixShare > 1` are rejected.
4. **`4. rejects missing required fields and invalid enum values`**: Confirms incomplete payloads and invalid `taskType` enums are rejected.

### 4. `src/lib/presets.test.ts` (4 tests) — Demo Preset Integrity & Thresholds
Covers `src/lib/presets.ts`:
1. **`validates all preset lines against workloadLineSchema`**: Validates all 3 presets against `workloadLineSchema`.
2. **`Frontier-Heavy SaaS triggers showMeterlineCta (monthlySavings > 1000)`**.
3. **`Already Lean Budget App triggers isAlreadyEfficient (monthlySavings < 50)`**.
4. **`Legacy Audit emits retired_model warning flag for magistral-medium`**.

### 5. `src/lib/intake.test.ts` (6 tests) — LLM Output Validation & Abuse Guards
Covers `src/lib/schemas.ts` (`intakeResponseSchema`) and `src/lib/intakeGuard.ts` (injectable clock, zero live LLM calls):
1. **`1. accepts valid structured LLM JSON with inferredFields and confidenceNote`** *(LLM output validation)*: Confirms valid multi-line extraction output passes `intakeResponseSchema`.
2. **`2. rejects empty lines, missing required fields, and invalid enums`** *(LLM output validation)*: Confirms `lines: []` (gibberish/non-workload signal), incomplete objects, and unknown `taskType` enums fail cleanly.
3. **`3. rejects unknown modelId or mismatched provider/modelId semantically`** *(LLM output validation)*: Confirms hallucinated models (`gpt-99-turbo`) and wrong provider/model pairs fail semantic catalog validation.
4. **`4. rejects empty or > 1500 character input strings`**: Verifies `validateIntakeInput` boundary at `MAX_INTAKE_INPUT_CHARS = 1500`.
5. **`5. enforces per-IP minute and day rate limits and resets as time advances`**: Verifies `RATE_LIMIT_PER_IP_PER_MINUTE = 6`, `RATE_LIMIT_PER_IP_PER_DAY = 20`, `retryAfterSeconds`, and sliding-window resets.
6. **`6. enforces global $5.00/day UTC spend cap, reconciles usage, and resets on next UTC day`**: Verifies `computeActualUsageCostUsd` (`$0.30/1M` in, `$2.50/1M` out + thinking), pre-dispatch release, 500-call `$5.00` cap saturation, and UTC midnight reset.

### 6. `src/lib/reports.test.ts` (6 tests) — Report Schemas, PII Stripping & Email Fallbacks
Covers `src/lib/reportSchemas.ts`, `src/lib/db.ts` (`generateReportId`), and `src/lib/email.ts`:
1. **`1. createReportRequestSchema validates clean workloads, normalizes empty strings, and rejects invalid inputs`**: Covers `email`, `company`, `role` (`<= 100`), `monthlySpendBand` enum, `> 20` lines, and `reportIdSchema`.
2. **`2. server-side analyzePortfolio recomputation ignores spoofed client totals`**: Verifies spoofed `monthlyBaselineUsd`, `monthlySavingsUsd`, and `analysis` fields are stripped and recomputed deterministically.
3. **`3. toPublicReport strips email, company, role, monthlySpendBand, and wantsIntro completely`**: Proves PII/private lead fields never appear in public report objects.
4. **`4. sendReportEmail returns sandbox_skipped on missing key and on Resend 403 domain restriction`**: Verifies honest `sandbox_skipped` (`MISSING_API_KEY`, `DOMAIN_UNVERIFIED`) without throwing or faking `sent`.
5. **`5. priceDropAlertSchema rejects invalid emails / negative baseline and accepts valid alert payloads`**.
6. **`6. generateReportId produces unique URL-safe 12-char IDs matching reportIdSchema`**: Verifies 100 generated 12-char `base64url` IDs are unique and schema-valid.
