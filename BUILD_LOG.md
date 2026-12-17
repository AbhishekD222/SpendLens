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
**Learned:**
- Checking live official pricing pages caught real billing nuances: OpenAI switches to Long context rates above 272K input tokens, Anthropic `Claude Haiku 5.5` jumps 5x above 100K tokens, DeepSeek consolidated to `deepseek-v4-pro` and `deepseek-flash` with off-peak UTC hours instead of a separate Batch API, and Groq's Batch discount does not stack with prompt caching.
- Comparing benchmarks directly showed `deepseek-flash` (AA Index 41) outscoring the older `deepseek-v4-pro` (AA Index 23) at less than 1/4 the peak input price, while legacy Mistral `Magistral` models are retired and Groq's Llama 3.1 8B / 3.3 70B now show Contact Sales.
**Stuck on:**
- Cross-checking split pricing views across providers (OpenAI `Standard` vs. `Batch/Flex`, Google Model Garden vs. AI Studio promo and upcoming Jan 2027 updates, and Mistral/Groq caching vs. batch availability) took extra time to verify cleanly.
- Still need to visually confirm Mistral's `Batch` tab and Groq's `Batch` docs, and schedule 3 real customer interviews early.
**Tomorrow:**
- Implement the deterministic TypeScript pricing catalog and cost engine (`src/lib/costEngine.ts`) with 8+ Vitest unit tests (including proof that levers are not double-counted) and build the persistent multi-line workload form.