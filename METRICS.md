# SpendLens Product Metrics

## North Star Metric

**Weekly Qualified Meterline Intros (`wants_intro = true` on saved reports with `monthly_savings_usd >= $1,000`)**

Why not DAU? Engineering teams audit LLM bills monthly, quarterly, or right after an invoice spike—not every day. Optimizing for DAU would incentivize noisy vanity checks, whereas Weekly Qualified Meterline Intros directly measures whether SpendLens turns real high-spend engineering teams into high-intent Meterline pipeline.

## 3 Input Metrics That Drive It

1. **Weekly Completed Audits:** Unique sessions running `analyzePortfolio` across non-demo or modified workloads (driven by top-of-funnel community/newsletter traffic and plain-English intake completion).
2. **Audit-to-Saved-Report Rate (`%`):** Share of completed audits saved to a `/r/[id]` link (`saved_reports` rows / completed audits). Measures trust in the deterministic breakdown and shareability inside engineering/finance teams.
3. **High-Savings Intro Rate (`%`):** Share of `>= $1,000/month` saved reports where the user checks `wants_intro = true` or submits a work `email` (`ShareReportPanel.tsx`). Measures whether the Step 5 20% committed-capacity value proposition resonates.

## What to Instrument First

1. **Postgres funnel queries (already in `saved_reports` & `price_drop_alerts`):** Track weekly `saved_reports` count, `monthly_savings_usd >= 1000` share, `wants_intro = true` rate, `email IS NOT NULL` rate, `role` / `monthly_spend_band` distribution, and `price_drop_alerts` signups on `< $50/mo` stacks.
2. **Intake reliability & fallback events:** Log anonymized counts (no prompts/PII) of `/api/intake` `200` extractions vs. `422 INVALID_AI_OUTPUT`, `429` rate/cap hits, and Draft Replace/Append confirmation rate.
3. **Lightweight client funnel events:** Preset load, manual edit, `Share` click, and anonymized `/r/[id]` view count to measure viral sharing.

## Pivot Threshold (When to Change Direction)

If after **200 qualifying `>= $1,000/month` saved reports** (or **60 days** post-launch), the `wants_intro` rate stays **below 2%** OR booked-call-to-paying-customer closes **below 10%**, pivot away from a standalone self-reported web calculator toward a **1-line SDK/proxy telemetry audit** that measures real production token/cache ratios directly from live traffic.
