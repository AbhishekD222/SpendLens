# SpendLens Landing Page Copy

## Hero Headline
Cut your LLM API bill without guessing

## Subheadline
Audit OpenAI, Anthropic, Gemini, DeepSeek, Mistral, and Groq spend with deterministic math and a non-overlapping five-step savings waterfall.

## Primary CTA
- **Primary Button:** `Run Free Spend Audit`
- **Secondary Action:** `Describe Workload in Plain English`

---

## Social Proof `[MOCKED PLACEHOLDER — NOT REAL CUSTOMER QUOTES]`

> *Mocked placeholder for layout review only. Do not publish until replaced with verified customer quotes.*

- **"[MOCKED] SpendLens showed our frontier support bot was paying 5x more than needed—and proved caching alone beat batch on our prefix share without double-counting."** — *Alex R., VP of Engineering, Series B SaaS (Mocked)*
- **"[MOCKED] It actually told us our stack was already under $50/mo of savings and not worth migrating. First cost tool that didn't invent fake ROI."** — *Priya K., Staff Engineer, FinTech (Mocked)*

---

## FAQ

### 1. Is my data stored?
Only when you explicitly click **Save & Get Shareable Link** (or subscribe to price-drop alerts). Normal calculator edits live solely in your browser's `localStorage`. If you use optional plain-English extraction (`/api/intake`), requests pass to Google's Gemini API with `store: false` (zero server-side interaction retention), and private fields you enter when saving (`email`, `company`, `role`, `monthlySpendBand`, `wantsIntro`) are **never** exposed on public `/r/[id]` pages or Open Graph images.

### 2. How accurate is this?
Every dollar calculation is 100% deterministic TypeScript (`src/lib/costEngine.ts`) using verified list, cache, and batch rates documented in `PRICING_SOURCES.md` (last checked `2026-12-17`). Unlike rough multipliers, SpendLens models a strict non-overlapping 5-step waterfall, enforces non-stacking rules on Groq/Mistral, applies `Claude Haiku 5.5`'s 5x jump above 100K tokens, and flags edge cases like OpenAI's 272K long-context threshold. Actual invoices will still vary with real token variance, cache eviction, and retry rates.

### 3. Why doesn't SpendLens use an LLM for cost math?
LLMs hallucinate arithmetic, double-count discounts, and invent stale API prices. SpendLens restricts the LLM strictly to optional plain-English parsing (`/api/intake`), stages extracted fields in an editable review panel with `Inferred` badges, and runs all pricing and savings math in tested TypeScript.

### 4. How does the 5-step waterfall avoid double-counting savings?
Each lever runs sequentially on the spend *remaining* from the previous step: (1) Model Downgrade, (2) Smart Routing of routine turns, (3) Prompt Caching on the post-downgrade/post-routing mix, (4) Batch or DeepSeek off-peak pricing, and (5) Meterline's 20% Committed Capacity discount on the remaining self-serve spend. The five bars always sum to total modeled savings.

### 5. What if my stack is already optimized?
If total modeled savings are under `$50/month`, SpendLens displays an honest *"Already efficient — don't bother switching"* verdict instead of manufacturing migration work, and lets you opt into price-drop alerts if provider rates change.
