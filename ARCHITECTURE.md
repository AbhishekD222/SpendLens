# SpendLens Architecture

SpendLens (by Meterline) is a deterministic LLM cost-auditing and optimization web application built on Next.js App Router. It separates optional plain-English AI intake from 100% deterministic TypeScript cost math, persists shareable audit snapshots in Neon Postgres, and optionally delivers summary emails via Resend.

---

## System Architecture

```mermaid
flowchart LR
  User["Browser UI (SpendLensCalculator)"] -->|"Plain-English text"| IntakeAPI["POST /api/intake"]
  User -->|"Manual edits & presets"| Engine["Deterministic Engine (costEngine.ts + pricingCatalog.ts)"]
  User -->|"Save / Share / Lead"| ReportsAPI["POST /api/reports"]
  User -->|"Low-savings alert"| AlertsAPI["POST /api/alerts"]

  IntakeAPI -->|"Rate limit + $5/day UTC cap"| Guard["persistentIntakeGuard.ts / intakeGuard.ts"]
  IntakeAPI -->|"store: false, JSON schema"| Gemini["Google GenAI Interactions API (gemini-3.5-flash-lite)"]
  IntakeAPI -->|"Zod + catalog check"| Schemas["schemas.ts (intakeResponseSchema)"]
  Schemas -->|"Editable draft (review gate)"| User

  ReportsAPI -->|"Zod + server recompute"| Engine
  ReportsAPI -->|"INSERT saved_reports"| Neon[("Neon Postgres")]
  ReportsAPI -->|"Optional email summary"| Resend["Resend API (email.ts)"]
  AlertsAPI -->|"INSERT price_drop_alerts"| Neon
  Guard -->|"intake_daily_spend + intake_ip_events"| Neon

  Visitor["Public / Social Link"] -->|"GET /r/[id]"| PublicPage["Public Report Page (src/app/r/[id]/page.tsx)"]
  Visitor -->|"GET /r/[id]/opengraph-image"| OgImage["Dynamic OG Image (opengraph-image.tsx)"]
  Visitor -->|"GET /api/reports/[id]"| PublicApi["GET /api/reports/[id]"]

  PublicPage -->|"Non-PII SELECT (cache + connection)"| Neon
  OgImage -->|"Non-PII SELECT (ImageResponse)"| Neon
  PublicApi -->|"Non-PII SELECT"| Neon
```

---

## End-to-End Data Flow (Plain-English Input to Shareable Report)

1. **Plain-English Intake (`src/components/PlainEnglishIntake.tsx` -> `src/app/api/intake/route.ts`):**
   - The user enters a description (`1..1,500` chars) and clicks **Extract Workload**.
   - `POST /api/intake` checks body size (`<= 16,384` bytes), validates input length, checks `GEMINI_API_KEY`, enforces per-IP rate limits, and reserves `$0.01` against the global `$5.00/day` UTC spend cap.
   - It calls `ai.interactions.create` (`gemini-3.5-flash-lite`, `store: false`, `thinking_level: 'minimal'`, `max_output_tokens: 2048`, `response_format` JSON schema) with a 12-second `AbortController` timeout and 1 bounded retry (`maxElapsedTime: 2500`).
   - The raw `output_text` is parsed with `JSON.parse` and validated via `intakeResponseSchema` (`src/lib/schemas.ts`), which also enforces `getModelById` existence and `provider` ownership.
2. **Review-Before-Calculate Gate (`src/components/PlainEnglishIntake.tsx`):**
   - Extracted lines are staged in an editable **Review & Edit Draft** panel with visible `Inferred` badges on fields listed in `inferredFields`.
   - Nothing modifies calculator state or executes `analyzePortfolio` until the user clicks **Replace Current Lines** or **Append to Current Lines** (guarded at 20 lines max).
3. **Deterministic Cost Engine (`src/lib/costEngine.ts` + `src/lib/pricingCatalog.ts`):**
   - `SpendLensCalculator` (`src/components/SpendLensCalculator.tsx`) persists valid `WorkloadLine[]` and `DisplayCurrencyConfig` to `localStorage` via hydration-safe `useSyncExternalStore` (`src/lib/useWorkloads.ts`).
   - `analyzePortfolio(lines)` computes baseline input/output token spend and applies a strict 5-step non-overlapping waterfall:
     1. `downgrade` (cheapest active/preview model qualifying for `(taskType, qualityRequirement)`)
     2. `routing` (`ROUTING_EASY_SHARE_BY_TASK` to cheapest small model, skipped for `must_stay_frontier`)
     3. `caching` (`CACHE_HIT_RATE = 0.90` on `repeatedPrefixShare` across the post-downgrade + post-routing mix)
     4. `batch` (50% on `deferrableShare` when stacking, or capped at 50% vs. raw cost when `!batchStacksWithCache` on Groq/Mistral; `$0` for preview `qwen/qwen3.8-27b`)
     5. `committed` (`METERLINE_COMMITTED_DISCOUNT = 0.20` on remaining self-serve spend)
   - Results render in `ResultsDashboard.tsx` and `WaterfallBreakdown.tsx` (with USD/INR conversion via `convertUsdAmount` in `src/lib/currencyFormat.ts`).
4. **Save, Email & Public Share (`src/components/ShareReportPanel.tsx` -> `/api/reports` -> `/r/[id]`):**
   - Clicking **Save & Get Shareable Link** (or **Save & Email Shareable Link**) posts `{ workloads, currency, fxConfig, email?, company?, role?, monthlySpendBand?, wantsIntro }` to `POST /api/reports`.
   - The server validates via `createReportRequestSchema`, **recomputes `analyzePortfolio(workloads)` server-side** (ignoring any client-supplied totals), generates a 12-char `base64url` ID (`generateReportId()`), inserts into `saved_reports`, and optionally emails the `/r/[id]` link via `sendReportEmail` (`src/lib/email.ts`) with idempotency key `report/${reportId}`.
   - Public visitors open `/r/[id]` (`src/app/r/[id]/page.tsx`) and crawlers fetch `/r/[id]/opengraph-image` (`src/app/r/[id]/opengraph-image.tsx`). Both use `loadPublicReport` (`cache()` + `connection()` + `getPublicReportById`), which explicitly selects only non-PII columns (`id`, `created_at`, `currency`, `fx_config_json`, `workloads_json`, `analysis_json`, `monthly_baseline_usd`, `monthly_savings_usd`) and never reads or renders `email`, `company`, `role`, `monthly_spend_band`, or `wants_intro`.

---

## Why This Stack

| Technology | Version / Role | Rationale |
|---|---|---|
| **Next.js (App Router)** | `16.5.3` (`cacheComponents: true`) | Unifies the interactive client calculator, server API routes (`/api/*`), Partial Prerendered public report pages (`/r/[id]`), and dynamic OG image generation (`next/og`) in one codebase. |
| **TypeScript (strict)** | `^5` (`strict: true`) | Catches union/pricing/schema mismatches at compile time via `next typegen && tsc --noEmit`. |
| **Tailwind CSS** | `4.3.3` | Utility-first dark developer UI (`src/app/globals.css`) with zero runtime CSS overhead. |
| **Zod** | `^4.6.7` | Single source of truth for request/response validation (`schemas.ts`, `reportSchemas.ts`), `localStorage` sanitization, and unknown-key stripping. |
| **Google GenAI SDK** | `@google/genai@^3.11.1` (`gemini-3.5-flash-lite`) | Supports the stateless Interactions API (`store: false`, `thinking_level: 'minimal'`, `response_format` JSON schema) for low-latency, low-cost intake extraction. |
| **Neon Serverless Postgres** | `@neondatabase/serverless@^1.2.2` | HTTP-based serverless SQL (`neon()` tagged templates) for `saved_reports`, `price_drop_alerts`, `intake_daily_spend`, and `intake_ip_events`, with zero connection-pool boilerplate. |
| **Resend** | `^6.50.0` | Clean email API with built-in idempotency keys (`report/${reportId}`) and structured `{ data, error }` handling for sandbox/domain-verification fallbacks. |
| **Vitest** | `^5.1.2` | Fast ESM unit testing for deterministic cost math, Zod schemas, presets, intake guards, and report/email helpers with zero live network/DB dependencies. |

---

## Bounding LLM Cost and Latency

Enforced in `src/lib/intakeGuard.ts`, `src/lib/persistentIntakeGuard.ts`, and `src/app/api/intake/route.ts`:

- **Timeout & Retry Budget:** `REQUEST_TIMEOUT_MS = 12_000` (12s `AbortController` + `timeout_ms`) with at most 1 bounded retry (`maxElapsedTime: 2500`) and `clearTimeout` in `finally`. `max_output_tokens: 2048` and `thinking_level: 'minimal'` bound output token latency and cost.
- **Payload & Input Length Caps:** Rejects bodies `> 16,384` bytes (`Content-Length` + `rawBody.length`) and trimmed inputs empty or `> 1,500` characters (`MAX_INTAKE_INPUT_CHARS = 1500`) with HTTP `400` before touching rate limits, spend caps, or the Gemini API.
- **Per-IP Rate Limiting:** `RATE_LIMIT_PER_IP_PER_MINUTE = 6` and `RATE_LIMIT_PER_IP_PER_DAY = 20` per IP. When `DATABASE_URL` is configured, events are hashed with SHA-256 and stored in `intake_ip_events` (pruning rows older than 24h); otherwise `defaultIntakeGuard` enforces the same windows in memory. Blocked calls return `429 RATE_LIMITED` with a `Retry-After` header.
- **Hard `<= $5.00/day` UTC Spend Cap (`MAX_DAILY_LLM_SPEND_USD = 5.0`):**
  - Before calling Gemini, `reservePersistentDailySpend()` atomically reserves `ESTIMATED_MAX_CALL_COST_USD = $0.01` on the `(NOW() AT TIME ZONE 'UTC')::date` row in `intake_daily_spend` (`WHERE reserved_usd + $0.01 <= 5.0`).
  - After Gemini responds, `reconcilePersistentSpendReservation()` adjusts `reserved_usd` using actual token counts (`$0.30/1M` input tokens, `$2.50/1M` output + thinking tokens).
  - Pre-dispatch failures (e.g., synchronous client init failure) release the `$0.01` reservation; **post-dispatch failures** (timeout, network/5xx error, or malformed output without usage counts) **retain** the conservative `$0.01` charge so repeated failures cannot bypass the daily cap.
  - If `DATABASE_URL` is configured and Postgres errors during the rate-limit or spend-cap check, `/api/intake` **fails closed** (`503 AI_UNAVAILABLE`).
  - **When the `$5.00/day` cap is hit:** `reservePersistentDailySpend()` returns `allowed: false`, and `/api/intake` immediately returns HTTP `429` with `code: 'DAILY_CAP_REACHED'` and a message directing the user to continue using the manual workload editor (`PlainEnglishIntake.tsx` renders the amber fallback banner; the deterministic calculator remains 100% usable).

---

## Scaling to 10,000 Reports / Day

10,000 saved reports/day averages ~0.12 writes/sec (~1–2 writes/sec at peak), which Neon handles easily at the storage layer, but several architectural adjustments are needed for production reliability at that scale:

1. **Shared Rate Limiting (`src/lib/routeHelpers.ts` & `src/lib/persistentIntakeGuard.ts`):**
   - `reportsRateLimiter` and `alertsRateLimiter` currently use in-memory `createIntakeGuard()` maps, which reset on serverless cold starts and are not shared across instances. Move them to Upstash Redis / Vercel WAF rate limiting.
   - Replace `intake_ip_events`'s per-request `DELETE` + `SELECT` + `INSERT` pattern (3 round-trips per `/api/intake` call) with Redis sliding-window counters or a single atomic SQL CTE plus a scheduled cron job to prune expired rows.
2. **HTTP & CDN Caching for Immutable Public Reports (`src/app/r/[id]/*`):**
   - Saved reports and their OG cards are immutable snapshots (`saved_reports` only updates `email_status` immediately after creation). Add `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400` on `GET /api/reports/[id]` and `/r/[id]/opengraph-image` (or cache-tag invalidation) so viral shares don't hit Postgres on every social crawler/visitor fetch.
3. **Async Email Dispatch (`src/app/api/reports/route.ts`):**
   - Currently `POST /api/reports` awaits `sendReportEmail(...)` and `updateReportEmailStatus(...)` synchronously before returning `201`. Move email delivery to Next.js `after()` or a durable queue (e.g., QStash / Inngest) so Resend latency/retries never block report creation, and configure a verified custom sender domain (`EMAIL_FROM`) to avoid Resend sandbox `403` limits.
4. **Database Indexes, Retention & Pool Sizing:**
   - Add an index on `saved_reports(created_at DESC)` for operational analytics/cleanup and define a retention/archival policy (10k reports/day ≈ ~3.65M rows/year; with ~5–15 KB JSONB per row, ~20–55 GB/year).
   - Ensure `DATABASE_URL` uses Neon's pooled PgBouncer endpoint (`-pooler`) for serverless query concurrency and keep `DIRECT_URL` only for schema migrations.
