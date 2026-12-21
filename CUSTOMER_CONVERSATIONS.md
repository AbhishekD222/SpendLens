# Customer Conversations

Notes from three developer conversations conducted on December 18–19, 2026 covering real LLM API usage, trust in savings calculators, and product feedback on SpendLens.

---

## 1. Sarvesh

- **Name:** Sarvesh
- **Role:** Full-Stack Developer
- **Company Stage:** Solo side project / Early development
- **Approx. Monthly LLM Spend:** ₹4,000–₹6,000
- **Date & Time:** 18 Dec 2026, 8:00–9:00 PM IST

**Context:**
Sarvesh is building a small SaaS project and uses LLM APIs for text generation, automation, and basic support replies. He sticks mainly to one provider, using a lower-cost model for simpler tasks. He last reviewed alternative models roughly two months ago and has not explored prompt caching or batching much.

**Direct Quotes:**
- "I don't spend a huge amount, but it adds up every month."
- "I usually pick a model that works and then I get busy building. I don't keep checking prices."
- "If a calculator says I can save 80 or 90 percent, I'll want to know what assumptions it's making."
- "Show me input and output costs separately. That's where I can understand what's driving the bill."

**Most Surprising Feedback:**
Getting the lowest-priced model was not his top priority. He would rather pay slightly more for consistent, reliable outputs. He liked comparing multiple workloads, but felt aggressive headline savings percentages are hard to trust without clear explanations behind them.

**What Changed / Next Planned Change:**
Savings numbers alone do not earn trust. The next planned update adds a compact **"Why this estimate?"** block near the savings summary explaining calculation assumptions, separating input versus output cost drivers, and labeling sample data clearly.

---

## 2. Bhavani

- **Name:** Bhavani
- **Role:** Software Engineer / Technical Lead
- **Company Stage:** Early-stage startup
- **Approx. Monthly LLM Spend:** ₹18,000–₹25,000
- **Date & Time:** 18 Dec 2026, 4:00–5:00 PM IST

**Context:**
Bhavani works with a small development team using LLM APIs for customer support automation and an internal knowledge assistant across multiple providers, chosen by task. The team recently reviewed model choices after seeing API bills climb. While they have tested several models, prompt caching and batching remain areas they still want to improve.

**Direct Quotes:**
- "We don't need the best model for every single request."
- "Our bigger problem is knowing which tasks are safe to move to a cheaper model."
- "I trust a calculator more when it explains the maths instead of just showing a big saving."
- "Caching sounds useful, but I need to know what changes in the application to actually get that saving."

**Most Surprising Feedback:**
Her primary hesitation was not token pricing—it was the engineering effort required to adopt each recommendation. She liked that SpendLens separates model downgrades, smart routing, caching, batching, and committed capacity, but wanted concrete clarity on how much development work each step actually takes.

**What Changed / Next Planned Change:**
Developers need implementation guidance alongside dollar estimates. The next planned update adds a short **"What you need to change"** note beneath every optimization step, outlining the application change required, rough implementation difficulty, and potential quality trade-offs.

---

## 3. Rohan

- **Name:** Rohan
- **Role:** Freelance Developer
- **Company Stage:** Independent project / MVP stage
- **Approx. Monthly LLM Spend:** ₹1,500–₹2,500
- **Date & Time:** 19 Dec 2026, 5:00–6:00 PM IST

**Context:**
Rohan is building a small AI assistant for a client project with relatively low API volume, relying mostly on budget-friendly models for experiments, embeddings, and basic responses. He last compared model prices a few weeks ago. Because the project is still early, he has not explored batching or advanced cost optimization yet.

**Direct Quotes:**
- "At my current usage, I'm not sure whether optimizing will save enough to matter."
- "I don't always know how many tokens a feature is using until I check the dashboard."
- "Twenty fields feels like a lot when I'm just trying to estimate one small project."
- "I'd trust the result more if I could compare it with my actual API bill."

**Most Surprising Feedback:**
A detailed calculator can feel intimidating when someone is only scoping a small project. He appreciated the plain-English intake option, but felt entering token counts, repeated-prefix percentages, and asynchronous traffic shares can be difficult for developers newer to LLM billing.

**What Changed / Next Planned Change:**
Not every visitor brings deep LLM pricing experience. The next planned update adds a beginner-friendly quick-start mode for estimating a single workload using only essential inputs, while keeping advanced settings tucked away for experienced users. A future iteration would also explore comparing estimates against exported API usage reports.

---

## Summary of Findings

| Person | Date & Time (IST) | Main Concern | Planned Improvement |
| :--- | :--- | :--- | :--- |
| Sarvesh | 18 Dec 2026, 8:00–9:00 PM | Trust in headline savings estimates | Add a "Why this estimate?" assumptions summary and input/output cost split |
| Bhavani | 18 Dec 2026, 4:00–5:00 PM | Engineering effort to implement changes | Add "What you need to change" notes with difficulty and quality trade-offs |
| Rohan | 19 Dec 2026, 5:00–6:00 PM | Too many technical inputs for small projects | Add a beginner quick-start mode and explore CSV/bill comparison later |