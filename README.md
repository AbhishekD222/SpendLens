# SpendLens

SpendLens (built for Meterline) is a free, no-login LLM cost auditor for engineering leaders, founders, and developers managing API spend across OpenAI, Anthropic, Google (Gemini), DeepSeek, Mistral, and Groq. Visitors can paste a plain-English workload description or configure workloads manually to see current monthly spend, a deterministic five-step optimization breakdown, model comparisons, and a privacy-stripped public share link (`/r/[id]`). All cost math runs deterministically in TypeScript—AI is used only to parse plain-English intake into an editable draft before any calculation runs.

---

## Live App & Demo

- **Live URL:** https://spendlens-six-opal.vercel.app
- **Demo Video:** https://drive.google.com/file/d/1YU_ez90BzB8tNcnC_Kl9JJ-90LFadLIO/view?usp=drive_link
- **GitHub Repository:** https://github.com/AbhishekD222/SpendLens

---

## Screenshots

| Main Dashboard & 5-Step Waterfall | Per-Line Breakdown & Top 3 Model Options |
| :---: | :---: |
| ![SpendLens dashboard with headline savings and 5-step waterfall](docs/screenshots/01-dashboard-waterfall.png) | ![Expanded workload card showing recommended change and top 3 model options](docs/screenshots/02-line-top3-options.png) |

| Honest `< $50/mo` State & Price-Drop Alert | Public Shareable Report (`/r/[id]`) |
| :---: | :---: |
| ![Already lean preset showing honest low-savings message and price-drop alert form](docs/screenshots/03-lean-price-alert.png) | ![Public shared report page with private lead fields stripped](docs/screenshots/04-public-report-share.png) |

---

## Key Features

- **Multi-provider catalog (6 providers, 25 models):** Covers OpenAI, Anthropic, Google (Gemini), DeepSeek, Mistral (including 2 retired audit-only `Magistral` models excluded from recommendations), and Groq-hosted open-weight models (`qwen/qwen3.8-27b`, `openai/gpt-oss-120b`, `openai/gpt-oss-20b`), persisted in `localStorage`.
- **Plain-English AI intake (optional, review-gated):** Calls Gemini (`gemini-3.5-flash-lite`) server-side via `POST /api/intake` with structured JSON output, Zod + catalog validation, `Inferred` field badges, manual fallback on timeout/failure, and a persistent `$5.00/day` UTC spend cap. The calculator works without AI configured.
- **Deterministic 5-step waterfall:** Applies `downgrade` → `routing` → `caching` → `batch` → `committed` sequentially so levers do not double-count. Step 5 (`committed`) applies Meterline's flat **20%** discount to **remaining self-serve spend** rather than raw list price.
- **USD / INR display & edge-case warnings:** Supports configurable FX conversion (forex markup + GST on markup), `Claude Haiku 5.5` `>100K` 5x long-context pricing, OpenAI `>272K` warnings, `Gemini 3.8 Flash` Jan 2027 promo-expiry warnings, DeepSeek off-peak UTC notes, and non-stacking Groq batch/cache rules.
- **Honest thresholds & lead capture:** Surfaces the Meterline call CTA above `$1,000/month` in modeled savings and switches to a price-drop alert signup below `$50/month`.
- **Shareable `/r/[id]` URLs & dynamic OG cards:** Persists snapshots in Neon Postgres, strips `email`, `company`, `role`, `monthly_spend_band`, and `wants_intro` from public queries/renders, and generates dynamic Open Graph / Twitter card previews.

---

## Quick Start

### Prerequisites
- Node.js 20+ and npm
- Optional for local AI intake: a Google Gemini API key
- Optional for saving reports/alerts: a Neon Postgres database
- Optional for report emails: a Resend API key

### 1. Install Dependencies

```bash
git clone [https://github.com/AbhishekD222/SpendLens.git](https://github.com/AbhishekD222/SpendLens.git)
cd SpendLens
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in values for the integrations you want locally (do not commit `.env.local`):

```bash
cp .env.example .env.local
```

| Variable | Scope | Default / Example | Purpose |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | Server-only secret | *(blank)* | Enables `POST /api/intake` plain-English parsing via Google GenAI. If omitted, manual entry and presets still work. |
| `GEMINI_MODEL` | Server-only config | `gemini-3.5-flash-lite` | Optional model override for `POST /api/intake`. |
| `DATABASE_URL` | Server-only secret | *(blank)* | Neon Postgres pooled connection string for saved reports, alerts, and persistent intake rate/spend limits. |
| `DIRECT_URL` | Server-only secret | *(blank)* | Neon Postgres direct connection string for schema setup/migrations. |
| `RESEND_API_KEY` | Server-only secret | *(blank)* | Optional Resend API key for emailing `/r/[id]` summary links. |
| `EMAIL_FROM` | Server-only config | `onboarding@resend.dev` | Sender address for Resend. With the default `onboarding@resend.dev` sandbox sender (no verified custom domain), non-owner sends return HTTP `403`, which `email.ts` reports honestly as `sandbox_skipped` (`DOMAIN_UNVERIFIED`). |
| `NEXT_PUBLIC_APP_URL` | Public config | `http://localhost:3000` | Canonical origin used to build shareable `/r/[id]` links and OG metadata. |

If using Neon Postgres, apply the table definitions in `db/schema.sql` (`saved_reports`, `price_drop_alerts`, `intake_daily_spend`, and `intake_ip_events`) before saving reports or testing persistent rate limits.

### 3. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 4. Verify & Run Tests

The Vitest suite runs deterministically in Node with no live LLM, database, or email requests required:

```bash
npm run lint        # ESLint
npm run type-check  # next typegen && tsc --noEmit
npm test            # vitest run (6 test files, 32 tests)
npm run build       # Production Next.js build
```

Production start after building:

```bash
npm start
```

### 5. Deploy to Vercel

1. Push the repository to GitHub and import it into Vercel (ensure the Vercel GitHub App has access to the repo).
2. Add the environment variables from `.env.example` in **Project Settings → Environment Variables** for the **Production** environment:
   - Keep `GEMINI_API_KEY`, `DATABASE_URL`, `DIRECT_URL`, and `RESEND_API_KEY` as server-only **Secrets**.
   - Set `NEXT_PUBLIC_APP_URL` as **Config** (not Secret) to your live Vercel origin (e.g., `https://spendlens-six-opal.vercel.app`).
3. Ensure `db/schema.sql` has been applied in Neon Postgres, then deploy (or redeploy after changing env vars).

---

## Tech Stack

- **Framework:** Next.js `16.5.3` (App Router, `cacheComponents: true`), React `19.3.1`, TypeScript `^5`
- **Styling:** Tailwind CSS `4.3.3`
- **Validation:** Zod `^4.6.7`
- **AI Intake:** `@google/genai` `^3.11.1` (`gemini-3.5-flash-lite`)
- **Database & Email:** `@neondatabase/serverless` `^1.2.2`, `resend` `^6.50.0`
- **Testing & CI:** Vitest `^5.1.2`, ESLint `^10`, GitHub Actions (`.github/workflows/ci.yml`)

---

## Decisions

1. **Deterministic TypeScript cost engine instead of LLM-generated math.**
   *Why:* LLMs frequently miscalculate tiered pricing, token splits, and stacking rules. Restricting Gemini to plain-English extraction (`POST /api/intake`) behind a review-and-edit draft gate keeps every dollar figure reproducible, fast, and covered by unit tests in `src/lib/costEngine.test.ts`—and keeps the calculator usable when AI is off or rate-limited.
2. **Sequential, non-overlapping 5-step waterfall (`downgrade` → `routing` → `caching` → `batch` → `committed`).**
   *Why:* Calculating caching or batch savings on a model you just replaced inflates savings. Applying levers sequentially ensures each step only discounts remaining spend (with Meterline's 20% committed discount applied last to post-optimization self-serve spend) and respects provider rules like Groq's non-stacking batch discount and `Claude Haiku 5.5`'s `>100K` 5x tier.
3. **`useSyncExternalStore` instead of `useEffect` for `localStorage` persistence.**
   *Why:* Next.js 16 with `eslint-plugin-react-hooks` v6 flags synchronous `setState` inside `useEffect`, which also introduces extra renders and hydration mismatch risk. Rewriting `src/lib/useWorkloads.ts` with `useSyncExternalStore`, a cached snapshot, and a deterministic `getServerSnapshot` keeps hydration clean without disabling lint rules.
4. **Persistent Postgres `$5.00/day` UTC spend-cap guard with fail-closed behavior for `/api/intake` (while deferring Redis for `/api/reports` & `/api/alerts`).**
   *Why:* In-memory counters reset across serverless cold starts, which is risky on a paid LLM endpoint. Storing SHA-256-hashed IP events (`intake_ip_events`) and atomic `$0.01` reservations (`intake_daily_spend`) in Neon Postgres bounds LLM spend even across restarts and fails closed (`503`) if Postgres errors. For the lower-cost `/api/reports` and `/api/alerts` endpoints, lightweight in-memory limiters (`src/lib/routeHelpers.ts`) were kept for MVP scope, with Upstash Redis / Vercel WAF documented for 10k reports/day scale.
5. **Non-destructive live schema alignment and strict non-PII column selection on `/r/[id]`.**
   *Why:* When debugging a `POST /api/reports` HTTP `500`, inspecting `information_schema.columns` revealed drift between local code and the live Neon tables (`email_note` absent on `saved_reports`, and `utc_date`/`reserved_usd` vs. `utc_day`/`spent_usd` on `intake_daily_spend`). Rather than running destructive SQL, I dropped `email_note` persistence (keeping `emailNote` in API responses), aligned the SQL column names to match live Neon, and enforced explicit non-PII column selection in `getPublicReportById` so private lead fields are omitted from public queries and OG images.

---

## Documentation

| File | Contents |
| :--- | :--- |
| `ARCHITECTURE.md` | Mermaid system diagram, end-to-end data flow, stack rationale, cost/abuse controls, and 10k reports/day scaling plan |
| `BUILD_LOG.md` | Daily log across all 6 days (Dec 16–21, 2026) |
| `RETRO.md` | Five retrospective essays (hardest bug, reversed decision, prompt evolution, AI tool usage, self-ratings) |
| `TESTS.md` | Full inventory of the 6 Vitest files / 32 tests and run commands |
| `PRICING_SOURCES.md` | Official pricing, cache, and batch URLs checked for all 6 providers |
| `MODEL_TIERS.md` | 25-model inventory, verified benchmark sources, task-type tier placements, and judgment notes |
| `PROMPTS.md` | Full intake system prompt, JSON schema, rationale, and early failure iterations |
| `GTM.md` | 30-day `$0`-budget go-to-market plan and Meterline-exclusive channel |
| `UNIT_ECONOMICS.md` | LTV, CAC by channel, funnel conversion thresholds, and 18-month `$1M ARR` math |
| `CUSTOMER_CONVERSATIONS.md` | Three developer conversations (Sarvesh, Bhavani, Rohan) and product takeaways |
| `LANDING_COPY.md` | Hero headline/subheadline, CTA, mocked social proof block, and 5 FAQs |
| `METRICS.md` | North Star metric, 3 input metrics, instrumentation priorities, and pivot threshold |
| `.github/workflows/ci.yml` | GitHub Actions workflow running `lint`, `type-check`, and `test` on pushes to `main` |

---

## Commit History Note

`main` shows **4 distinct calendar commit dates** (`2026-12-17`, `2026-12-18`, `2026-12-20`, `2026-12-21`). Work on December 19 stayed local while provisioning Neon Postgres, building Step 10, and diagnosing the `POST /api/reports` HTTP `500` error rather than pushing broken persistence code to `main`. Full daily notes are in `BUILD_LOG.md`.