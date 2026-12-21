# SpendLens & Meterline Unit Economics

All figures below are explicitly labeled modeling assumptions (`[Assumption]`) used to evaluate SpendLens as a lead-generation engine for Meterline's committed-capacity platform.

## Customer Value to Meterline

- **Target converted customer spend `[Assumption]`:** **$15,000/month** in post-optimization LLM API spend (`$180,000/year` gross spend across OpenAI, Anthropic, or Gemini).
- **Meterline net margin / take rate `[Assumption]`:** **10%** net gross margin on managed committed capacity (`$1,500/month` = **$18,000 ARR** gross profit per converted customer).
- **Retention `[Assumption]`:** **24-month average customer lifetime** (~4.2% monthly logo churn, assuming expansion in token volume offsets moderate churn).
- **Gross Profit LTV `[Derived]`:** `$1,500/month × 24 months` = **$36,000 LTV** per converted customer.

## Customer Acquisition Cost (CAC) by GTM Channel

1. **Organic Communities (`Show HN`, Reddit, FinOps Slack, Discords):**
   - `$0` ad spend; ~10 hours founder/engineer content time valued at `$100/hr` = `$1,000` yielding ~2 closed customers = **~$500 CAC**.
2. **Organic Newsletter & X Pricing Teardowns:**
   - `$0` sponsorship spend; ~4 hours benchmark synthesis per mention = `$400` yielding ~1 closed customer = **~$400 CAC**.
3. **Meterline-Exclusive Waitlist & Investor Portfolio Audits:**
   - ~1 hour SE review (`$100`) per 4 warm audits at 25% close rate = **~$400 CAC**.
4. **SpendLens Variable Infra Cost:**
   - AI intake is capped at `<= $5.00/day` UTC (`~$0.0014`–`$0.01` per `/api/intake` call); Neon Postgres + Resend cost `< $0.02` per saved report—negligible (`< $2` per 100 saved reports).

*Blended organic CAC across Week 1–Month 6 channels: **~$450–$500** (`>70x` LTV:CAC, `< 1 month` payback).*

## Funnel Conversion Rates Required for Profitability

Assume a future scaled/paid CAC ceiling of **$4,500** (preserving a **3-month CAC payback** on `$1,500/month` gross profit and **8x LTV:CAC**):

- **Saved `/r/[id]` Report -> Call Booked (`wantsIntro`): 8%** (among reports showing `>= $1,000/month` modeled savings)
- **Call Booked -> Paying Meterline Customer: 25%**
- **End-to-End Saved Report -> Paying Customer: 2.0%** (`1 in 50` saved reports)

At 2.0% end-to-end conversion, breakeven acquisition spend is `$36,000 × 2% = $720` per saved report (or `$90` per saved report to maintain a 3-month payback). Current organic channels acquire saved reports at `< $5–$10` in founder time, giving huge headroom before testing paid acquisition.

## Path to $1M ARR in 18 Months

- **Customers needed for $1,000,000 ARR:** `$1,000,000 / $18,000 ARR` = **56 active paying customers** (`$1,008,000 ARR`).
- **Gross closes required (accounting for ~15% 18-month churn `[Assumption]`):** **~65 total closed customers** over 18 months (~3.6 closes/month average, ramping from 1/month in Months 1–3 to 6/month by Month 18).
- **Required funnel volume at 2.0% end-to-end conversion:** `65 / 0.02` = **3,250 qualifying saved reports** over 18 months (**~180/month average**, ramping to ~300 saved reports/month by Month 18, representing ~600–900 calculator runs/month at a 35–50% save rate).
