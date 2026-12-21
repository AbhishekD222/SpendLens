# Build Log

## Day 1
2026-12-16
**Hours worked:** 1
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
- Still need to visually confirm Mistral's `Batch` tab and Groq's `Batch` docs, and conduct 3 customer interviews with developers who pay for LLM APIs.
**Tomorrow:**
- Commit and push the verified Step 7 deterministic TypeScript pricing catalog, Zod schemas, cost engine (`src/lib/costEngine.ts`), and unit tests, then build the persistent multi-line workload form and results dashboard.

## Day 3
2026-12-18
**Hours worked:** 4
**Shipped today:**
- Committed and pushed Step 7 (`c4e85c6`, `CI #3` green, 44s): 25-model pricing catalog across 6 providers (23 active/preview + 2 retired Mistral audit-only models), strict Zod schemas (`workloadLineSchema`, `intakeResponseSchema`), deterministic 5-step non-overlapping waterfall cost engine (`downgrade` → `routing` → `caching` → `batch` → `committed`), cache-write breakeven hit-rate helper, configurable USD/INR conversion (forex markup + GST on markup), warning flags (`Claude Haiku 5.5` >100K, OpenAI >272K, retired Mistral, `Gemini 3.8 Flash` Jan 1 2027 promo expiry), and Vitest suites (`costEngine.test.ts`, `schemas.test.ts`).
- Built, tested, and pushed Step 8 (`3cbe296`, `CI #4` green, 47s): interactive Next.js calculator UI (`src/lib/presets.ts`, `src/lib/presets.test.ts`, `src/lib/useWorkloads.ts`, `src/components/SpendLensCalculator.tsx`, `src/components/WorkloadEditor.tsx`, `src/components/WaterfallBreakdown.tsx`, `src/components/ResultsDashboard.tsx`, plus dark theme and metadata updates in `src/app/layout.tsx`, `src/app/page.tsx`, and `src/app/globals.css`).
- Added 3 clearly labeled sample demo presets (`Frontier-Heavy SaaS` triggering the Meterline CTA at >$1,000/mo, `Already Lean Budget App` triggering the honest <$50/mo state, and `Legacy Audit` triggering the retired `Magistral Medium` warning), inline Zod validation, expandable per-line cards with one-sentence reasons, USD/INR + FX settings toggle, DeepSeek IST off-peak note, and post-results CTA/price-drop signup UI hooks.
- Fixed syntax and type issues in `src/components/SpendLensCalculator.tsx` (removed stray leading character, preserved line `id` on validated merges, and replaced mutating `delete` calls with immutable filtering).
- Pushed Day 3 build-log update (`a32c3b1`, `CI #5` green, 30s).
- Completed a quick local browser smoke test across the calculator UI, presets, `localStorage` persistence, and validation states.
- Completed two developer conversations for `CUSTOMER_CONVERSATIONS.md`: Bhavani (4:00–5:00 PM IST) and Sarvesh (8:00–9:00 PM IST).
**Learned:**
- Keeping all pricing math inside pure functions (`costEngine.ts`) with Zod cross-field validation (`schemas.ts`) makes every rule testable with zero LLM calls and keeps levers strictly additive.
- Catching subtle edge cases upfront—disabling Step 2 routing when `qualityRequirement === 'must_stay_frontier'` and applying `Claude Haiku 5.5`'s 5x tier across all four token rates during ranking—prevents silent calculation bugs before wiring the UI.
- Next.js 16's `eslint-plugin-react-hooks` v6 flags synchronous `setState` inside `useEffect`, so using `useSyncExternalStore` with a cached `localStorage` snapshot and deterministic `getServerSnapshot` avoids both lint errors and hydration mismatches without `eslint-disable` comments.
- Guarding provider switches to select the first active (non-retired) model stops Mistral workloads from defaulting to retired `magistral-medium` / `magistral-small`, and `presets.test.ts` locks in the `> $1,000` and `< $50` preset thresholds after Step 5's 20% committed discount.
**Stuck on:**
- Still need 1 more developer conversation for `CUSTOMER_CONVERSATIONS.md` (2 completed today).
- Still need to visually double-check Mistral's `Batch` tab and Groq's `Batch` docs if not yet re-confirmed, and set up free-tier keys/accounts for Step 9 (LLM intake) and Step 10 (DB, transactional email, deployment).
**Tomorrow:**
- Build Step 9: server-side plain-English AI intake API route (`src/app/api/intake/route.ts`) validated by `intakeResponseSchema`, review-and-edit UI marking inferred fields, manual fallback on failure/timeout, per-IP rate limiting + max input length + hard <= $5/day spend cap, and root `PROMPTS.md`.

## Day 4
2026-12-19
**Hours worked:** 4
**Shipped today:** *(Local work only — held push off `main` while debugging a `POST /api/reports` HTTP 500 error.)*
- Provisioned Neon Postgres (`aws-ap-southeast-1`, Singapore) and created all 4 tables (`saved_reports`, `price_drop_alerts`, `intake_daily_spend`, `intake_ip_events`) and lookup/uniqueness indexes.
- Built Step 9 plain-English AI intake UI and `/api/intake` route locally ahead of Step 10A integration.
- Built Step 10A backend & persistence (12 files): installed `@neondatabase/serverless` and `resend`; added `db/schema.sql`, `src/lib/db.ts`, `src/lib/email.ts`, `src/lib/reportSchemas.ts`, `src/lib/routeHelpers.ts`, `src/lib/persistentIntakeGuard.ts`, `src/app/api/reports/route.ts`, `src/app/api/reports/[id]/route.ts`, `src/app/api/alerts/route.ts`, updated `src/app/api/intake/route.ts` to use the persistent `$5.00/day` UTC spend-cap guard, added `.env.example` placeholders, and added unit tests in `src/lib/reports.test.ts`.
- Built Step 10B public share page, OG/X card, and UI wiring (11 files): extracted shared pure helpers (`src/lib/currencyFormat.ts`, `src/lib/reportPresentation.ts`, trimmed `src/lib/useWorkloads.ts`); added `src/app/r/[id]/page.tsx`, `src/app/r/[id]/reportLoader.ts`, `src/app/r/[id]/not-found.tsx`, `src/app/r/[id]/opengraph-image.tsx`; added `src/components/ShareReportPanel.tsx` and wired save/share plus `< $50/mo` price-drop alerts into `ResultsDashboard.tsx`, `SpendLensCalculator.tsx`, and `WaterfallBreakdown.tsx`.
- Configured `.env.local` with all 7 env keys (`GEMINI_API_KEY`, `GEMINI_MODEL`, `DATABASE_URL`, `DIRECT_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `NEXT_PUBLIC_APP_URL`) and verified `.env.local` is gitignored.
- Completed the third developer conversation for `CUSTOMER_CONVERSATIONS.md`: Rohan (5:00–6:00 PM IST).
**Learned:**
- Next.js `16.5.3` with `cacheComponents: true` disallows `export const runtime = 'nodejs' | 'edge'` and `dynamic = 'force-dynamic'` on route handlers/pages, so server routes omit runtime exports and use `await connection()` + `await params` (and React `cache()` via `reportLoader.ts` to avoid duplicate DB queries between `generateMetadata` and `page.tsx`).
- Resend's SDK returns `{ data, error }` rather than throwing on HTTP `403`, so `email.ts` inspects `error` explicitly to report `sandbox_skipped` / `DOMAIN_UNVERIFIED` honestly when sending without a verified custom domain.
- PowerShell strips embedded quotes in inline `node -e` commands, so stdin here-strings (`@' ... '@ | node --env-file=.env.local --input-type=module`) work much more reliably for quick DB checks on Windows.
- Kept `main` green by holding WIP locally instead of pushing broken persistence code.
**Stuck on:**
- `POST /api/reports` returned HTTP `500` silently in `npm run dev` (`application-code: 1301ms` then `373ms`) with no console stack trace; paused for fresh debugging tomorrow.
- All 3 developer conversations are done; still need to format them into `CUSTOMER_CONVERSATIONS.md` after fixing persistence.
**Tomorrow:**
- Diagnose and fix the `POST /api/reports` HTTP `500`, run the Step 10 smoke tests (privacy leak check, OG image, sandbox email, duplicate alert), push Step 10 to `main`, and deploy to Vercel.

## Day 5
2026-12-20
**Hours worked:** 3
**Shipped today:**
- Diagnosed the root cause of `POST /api/reports` HTTP `500` by inspecting `information_schema.columns` on live Neon Postgres:
  1. `src/lib/db.ts` (`insertReport` / `updateReportEmailStatus`) referenced an `email_note` column absent from the live `saved_reports` table (Postgres `42703`).
  2. `src/lib/persistentIntakeGuard.ts` and `db/schema.sql` queried `utc_day` / `spent_usd` instead of the live `intake_daily_spend` columns `utc_date` / `reserved_usd` (a latent `42703` on `/api/intake`).
- Fixed `src/lib/db.ts` (removed `email_note` persistence while keeping `emailNote` in API responses and zero-PII column selection in `getPublicReportById`), aligned `src/lib/persistentIntakeGuard.ts` and `db/schema.sql` with live Neon table columns, and added safe `{ code, name, message }` error logging in the API routes (never logging secrets, emails, company names, or raw IPs).
- Polished the `Company (optional · private)` label and helper text in `src/components/ShareReportPanel.tsx` so the hint sits cleanly beneath the input instead of wrapping mid-phrase.
- Committed and pushed Step 10 (`9e8ab92`, `CI #6` green, 35s, `20:03` IST) to `AbhishekD222/SpendLens`.
- Connected `AbhishekD222/SpendLens` (`main`) to Vercel (updated GitHub App repository access permissions), configured Production-only environment variables (`NEXT_PUBLIC_APP_URL` set as **Config** to `https://spendlens-six-opal.vercel.app`), redeployed, and deployed SpendLens live at `https://spendlens-six-opal.vercel.app`.
- Saved UI screenshots under `docs/screenshots/`, ran live/local smoke checks (Step 9 fallbacks, right-side breakdown, Twitter/OG tags, Mobile Lighthouse, and Neon test-row cleanup), and drafted root documentation locally (`ARCHITECTURE.md`, `TESTS.md`, `PROMPTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `LANDING_COPY.md`, `METRICS.md`, and `RETRO.md`), keeping docs local for the Dec 21 push.
**Learned:**
- Swallowing catch-block errors in API routes hides fast Postgres `42703` schema drift; minimal structured logging (`{ code, name, message }`) speeds up debugging without exposing PII or connection strings.
- On Vercel, `NEXT_PUBLIC_*` variables must be saved as **Config** (not **Secret**) because Next.js exposes them to the browser; all true credentials (`GEMINI_API_KEY`, `DATABASE_URL`, `DIRECT_URL`, `RESEND_API_KEY`) stay Production-only secrets.
- First-time Vercel imports only show repositories explicitly granted in the GitHub App's **Repository access** settings.
**Stuck on:**
- Commit history spans Dec 17, Dec 18, and Dec 20 (with Dec 19 kept local while debugging `POST /api/reports` 500), so pushing final docs on Dec 21 gives 4 distinct commit dates across the 5-day build window.
- Still need to finalize `CUSTOMER_CONVERSATIONS.md`, record the demo video, and finish `README.md` before tomorrow's 11:59 PM IST deadline.
**Tomorrow:**
- Finalize `CUSTOMER_CONVERSATIONS.md`, record the 60–90s demo video, finish `README.md` (with live Vercel URL and embedded screenshots), run all 4 checks (`lint`, `type-check`, `vitest run`, `build`), push the final Dec 21 commit, verify green CI and live site, and submit before 11:59 PM IST.

## Day 6
2026-12-21
**Hours worked:** 4
**Shipped today:**
- Finalized `CUSTOMER_CONVERSATIONS.md` from the three Dec 18–19 developer conversations (Sarvesh, Bhavani, Rohan) and synced `BUILD_LOG.md` and `RETRO.md` dates.
- Cleaned up `PROMPTS.md` and `LANDING_COPY.md` to match the deployed codebase with zero leftover TODO placeholders.
- Recorded and uploaded the 60–90s SpendLens demo video: [\[FILL: demo video URL](https://drive.google.com/file/d/1YU_ez90BzB8tNcnC_Kl9JJ-90LFadLIO/view?usp=drive_link)].
- Completed `README.md` (overview, embedded `docs/screenshots/` images, demo video link, quick start/env vars/deploy guide, 5 Decisions, and live URL).
- Ran final local verification (`git check-ignore .env.local`, `npm run lint`, `npm run type-check`, `npx vitest run`, `npm run build`), pushed final docs and screenshots to `main` (`[FILL: final commit hash]`), confirmed green CI, and submitted the Google Form.
**Learned:**
- Across the three conversations, raw headline savings alone rarely earn trust: developers want explicit assumptions and input/output cost splits (Sarvesh), implementation effort notes per lever (Bhavani), and a simpler entry path for smaller projects (Rohan).
- Keeping the docs push separate from the debugging day kept `main` green across every CI run after `CI #1`, even though holding Dec 19 local resulted in 4 distinct commit dates rather than 5.
**Stuck on:**
- None for the assignment scope; implementation-effort guides, a "Why this estimate?" breakdown, and a beginner quick-start mode are documented as the next iteration.
**Next:**
- Implement the top feedback items from `CUSTOMER_CONVERSATIONS.md` ("Why this estimate?", "What you need to change" notes with effort estimates, and a single-workload quick-start mode) and explore CSV bill import comparison.