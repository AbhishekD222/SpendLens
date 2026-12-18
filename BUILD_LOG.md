# Build Log

## Day 1
2026-12-16
**Hours worked:** 0
**Shipped today:** No code shipped; received/reviewed the assignment brief and planned to start setup the next day.
**Learned:** Automated screening checks exact root filenames, 6 daily build-log entries, 5+ commit days, and green CI before human review.
**Stuck on:** Didn't begin repo setup yet.
**Tomorrow:** Initialize the Next.js repo, set up CI, document verified 6-provider pricing and model tiers, and start outreach for 3 customer interviews.

## Day 2
2026-12-17
**Hours worked:** 5
**Shipped today:**
- Defined SpendLens (Meterline LLM Cost Optimizer) scope, core constraints, and deterministic cost-engine architecture.
- Initialized the Next.js repository (`46b3987`) and verified `package.json` scripts (`lint`, `type-check`, `test`).
- Configured `GEMINI.md` project rules and constraints.
- Added GitHub Actions CI workflow (`.github/workflows/ci.yml`) and minimal Vitest sanity test (`src/lib/sanity.test.ts`); verified `npm run lint`, `npm run type-check`, and `npm test` all pass.
- Documented verified 6-provider API pricing, caching, batch, and deprecation rules in `PRICING_SOURCES.md`.
- Documented the 25-model inventory, verified benchmark scores, hierarchical eligibility rules, and 6-task tier placements in `MODEL_TIERS.md`.
- Created the public GitHub repo (`AbhishekD222/SpendLens`) and pushed Commit `3620a94`.
- Fixed the `CI #1` type-check failure (`TS2304: Cannot find name 'LayoutProps'`) by updating `package.json` `"type-check"` to `"next typegen && tsc --noEmit"` (`06920e2`) and verified `CI #2` turned green (30s).
- Confirmed exact underscore naming for remaining root docs (`UNIT_ECONOMICS.md`, `CUSTOMER_CONVERSATIONS.md`, `LANDING_COPY.md`).
- Generated, accepted, and locally verified Step 7 files late in the day (`src/lib/types.ts`, `src/lib/pricingCatalog.ts`, `src/lib/schemas.ts`, `src/lib/costEngine.ts`, `src/lib/costEngine.test.ts`, `src/lib/schemas.test.ts`); held push until Dec 18 for clean daily commit spacing.
**Learned:**
- Checking live official pricing pages caught real billing nuances: OpenAI switches to Long context rates above 272K input tokens, Anthropic `Claude Haiku 5.5` jumps 5x above 100K tokens, DeepSeek consolidated to `deepseek-v4-pro` and `deepseek-flash` with off-peak UTC hours instead of a separate Batch API, and Groq's Batch discount does not stack with prompt caching.
- Comparing benchmarks directly showed `deepseek-flash` (AA Index 41) outscoring the older `deepseek-v4-pro` (AA Index 23) at less than 1/4 the peak input price, while legacy Mistral `Magistral` models are retired and Groq's Llama 3.1 8B / 3.3 70B now show Contact Sales.
- Fresh GitHub Actions runners don't have gitignored `.next/types/`, so `create-next-app`'s generated `LayoutProps` type breaks `tsc --noEmit` unless `next typegen` runs first.
**Stuck on:**
- Cross-checking split pricing views across providers (OpenAI `Standard` vs. `Batch/Flex`, Google Model Garden vs. AI Studio promo and upcoming Jan 2027 updates, and Mistral/Groq caching vs. batch availability) took extra time to verify cleanly.
- Still need to visually confirm Mistral's `Batch` tab and Groq's `Batch` docs, and conduct 3 real customer interviews with developers who pay for LLM APIs.
**Tomorrow:**
- Commit and push the verified Step 7 deterministic TypeScript pricing catalog, Zod schemas, cost engine (`src/lib/costEngine.ts`), and unit tests, then build the persistent multi-line workload form and results dashboard.

## Day 3
2026-12-18
**Hours worked:** [X]
**Shipped today:**
- Committed and pushed Step 7 (`src/lib/types.ts`, `src/lib/pricingCatalog.ts`, `src/lib/schemas.ts`, `src/lib/costEngine.ts`, `src/lib/costEngine.test.ts`, `src/lib/schemas.test.ts`) to lock in Commit Day #2.
- Delivered the 25-model catalog across 6 providers (23 active/preview + 2 retired Mistral audit-only models), strict Zod validation schemas (`workloadLineSchema` and `intakeResponseSchema`), pure 5-step non-overlapping waterfall cost engine (`downgrade` → `routing` → `caching` → `batch` → `committed`), cache-write breakeven hit-rate helper, configurable USD/INR conversion with forex markup and GST, warning flags (`Claude Haiku 5.5` >100K, OpenAI >272K, retired Mistral, `Gemini 3.8 Flash` Jan 1 2027 promo expiry), and automated Vitest test suites.
**Learned:**
- Keeping all pricing math inside pure functions (`costEngine.ts`) with Zod cross-field validation (`schemas.ts`) makes every rule testable with zero LLM calls and keeps levers strictly additive.
- Catching subtle edge cases upfront—disabling Step 2 routing when `qualityRequirement === 'must_stay_frontier'` and applying `Claude Haiku 5.5`'s 5x tier across all four token rates during ranking—prevents silent calculation bugs before wiring the UI.
**Stuck on:**
- Still need to secure 3 real interviews from API-paying developers for `CUSTOMER_CONVERSATIONS.md` (no synthetic/AI-generated quotes).
- Still need to double-check Mistral's `Batch` tab and Groq's `Batch` docs if any pricing details remain to confirm visually.
**Tomorrow:**
- Build and wire the Step 8 interactive calculator UI (`localStorage` persistence, demo presets, multi-line workload editor, 5-step waterfall breakdown, USD/INR + forex/GST toggle, DeepSeek IST off-peak note, warning badges, and Meterline / already-efficient conditional states), then plan the AI plain-English intake API route.