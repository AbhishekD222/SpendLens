# Model Tiers & Benchmark Sources

## Hierarchical Eligibility Rule

- `"must stay frontier"` -> Frontier models only
- `"good enough is fine"` -> Good Enough + Frontier models
- `"cheapest that works"` -> Cheapest That Works + Good Enough + Frontier models
- Legacy/retired models (`Magistral Medium`, `Magistral Small`) remain selectable as a user's current model for auditing, and are NEVER recommended as downgrade targets.

---

## Verified Benchmark Sources

- **Agent Arena Index** (checked 2026-12-17): https://arena.ai/leaderboard
  - Claude Fable 5.2 (Max): 1,433 (#1, $10.99/task) | Work Index 1,428 (#1)
  - Claude Opus 5.5 (Max): 1,361 (#2, $7.91/task) | High: 1,281 (#6) | Work Index 1,342 (#2)
  - GPT-6.3 Astra (Max): 1,340 (#3, $4.25/task) | Medium: 1,270 (#8, $0.80/task) | Work Index 1,328 (#3)
  - Gemini 4 Neon (xHigh): 1,331 (#4, $2.55/task)
  - Gemini 4 Carbon (High): 1,310 (#5, $2.22/task)
  - Claude Sonnet 5.5 (Max): 1,277 (#7, $4.69/task)
  - Gemini 4 Hydrogen (xHigh): 1,267 (#10, $1.51/task)
  - GPT-6.1 Terra (Max): 1,236 (#12, $0.97/task)
  - DeepSeek-V4.1-Flash-20261214 (Max): on Agent Arena Pareto frontier; #17 WebDev Max
  - GPT-6 Luna (Low): 1,008 (#63, Pareto frontier cheapest anchor)
  - Mistral Large 4: 1,013 (#62/79, $0.41/task) — https://arena.ai/leaderboard/agent/models/mistral-large-4-rfrl

- **Agent Coding Index** (Dec 15, 2026): https://arena.ai/leaderboard/agent/code
  - Claude Fable 5.2 (Max): 1,472 (#1) | Claude Opus 5.5 (Max): 1,396 (#2) | GPT-6.3 Astra (Max): 1,376 (#3)

- **Text Arena — Chat** (Dec 15, 2026): https://arena.ai/leaderboard/chat/text
  - GPT-6.3 Astra (Max): 1,549 (#1) | Gemini 4 Carbon (High): 1,528 (#2) | Gemini 4 Neon (xHigh): 1,511 (#5) | Claude Fable 5.2 (Max): 1,507 (#6) | Claude Opus 5.5 (High): 1,504 (#7) | Gemini 3.8 Flash (High): 1,496 ($0.01/task, Daily Driver) | Gemini 4 Hydrogen (xHigh): 1,495 ($0.05/task) | DeepSeek-V4-Pro: 1,458 | DeepSeek-V4-Flash: 1,436

- **Text Arena — Coding** (Dec 15, 2026): https://arena.ai/leaderboard/chat/text/coding
  - GPT-6.3 Astra (Max): 1,581 (#1) | Gemini 4 Carbon (High): 1,557 (#3) | Gemini 4 Neon (xHigh): 1,553 (#4) | Claude Opus 5.5 (High): 1,543 (#13) | DeepSeek-V4-Flash: 1,484

- **Artificial Analysis Intelligence Index** (checked 2026-12-17): https://artificialanalysis.ai/leaderboards/models
  - Top table: Claude Fable 5.2 (65), GPT-6.3 Astra (64), Gemini 4 Neon (62), Gemini 4 Carbon (60), Claude Opus 5.5 (59), GPT-6.2 Sol (57 max / 52 med / 41 low — https://artificialanalysis.ai/models/comparisons/gpt-6-2-sol-vs-gemini-4-hydrogen), Claude Sonnet 5.5 (55), Gemini 4 Hydrogen (54), GPT-6.1 Terra (51)
  - DeepSeek V4.1 Flash 1214 (max): 41 ($0.86/task) — https://artificialanalysis.ai/models/deepseek-v4-1-flash and https://artificialanalysis.ai/providers/deepseek
  - DeepSeek V4 Pro 0813 (max): 23 ($1.77/task, non-reasoning 13) — https://artificialanalysis.ai/models/deepseek-v4-pro
  - Claude Haiku 5.5 (max): 37 (low 19) & GPT-6 Luna (max): 28 (low 10) — https://artificialanalysis.ai/models/comparisons/claude-haiku-5-5-vs-gpt-6-luna
  - Gemini 3.8 Flash (high): 31 (med 30, low 22) — https://artificialanalysis.ai/models/gemini-3-8-flash
  - Gemini 3.5 Flash-Lite: 12 & openai/gpt-oss-120b (high): 4 — https://artificialanalysis.ai/models/comparisons/gemini-3-5-flash-lite-vs-gpt-oss-120b
  - Mistral Large 4 (high): 26 ($2.06/task, 1M ctx) | Mistral Small 4 (reasoning): 4 ($0.0399/task, 256K ctx) | Ministral 3 (3B/8B/14B): not scored on AA index (256K ctx, cited to https://mistral.ai/news/mistral-3/)

- **Groq Official Model Docs**:
  - `qwen/qwen3.8-27b` (Preview): GPQA Diamond 89.2%, LiveCodeBench v6 90.3%, SWE-bench Pro 61.7%, Terminal-Bench 2.1 73.0%, IFBench 79.5% — https://console.groq.com/docs/model/qwen/qwen3.8-27b
  - `openai/gpt-oss-20b` (Production): MMLU 85.3%, SWE-Bench Verified 60.7%, AIME 2025 98.7%, MMMLU 75.7% — https://console.groq.com/docs/model/openai/gpt-oss-20b
  - `openai/gpt-oss-120b` (Production): 500 T/SEC, $0.33/$0.71, AA Intelligence Index 4 — https://console.groq.com/docs/models

- **Mistral Deprecations**: https://docs.mistral.ai/models

---

## Model Inventory (25 Models: 23 Active + 2 Retired Legacy)

| # | Model | Provider | Status | Key Verified Scores / Notes |
|---|---|---|---|---|
| 1 | `gpt-6.3-astra` (GPT-6.3 Astra) | OpenAI | Active | Agent Arena 1,340 (#3, Max) / 1,270 (#8, Medium); Work Index 1,328 (#3); Agent Coding 1,376 (#3); Text Chat 1,549 (#1); Text Coding 1,581 (#1); AA Index 64 |
| 2 | `gpt-6.2-sol` (GPT-6.2 Sol) | OpenAI | Active | AA Index 57 max / 52 med / 41 low |
| 3 | `gpt-6.1-terra` (GPT-6.1 Terra) | OpenAI | Active | Agent Arena 1,236 (#12, Max); AA Index 51 |
| 4 | `gpt-6-luna` (GPT-6 Luna) | OpenAI | Active | Agent Arena 1,008 (#63, Low, Pareto frontier cheapest anchor); AA Index 28 max / 10 low |
| 5 | `Claude Fable 5.2` | Anthropic | Active | Agent Arena 1,433 (#1, Max); Work Index 1,428 (#1); Agent Coding 1,472 (#1); Text Chat 1,507 (#6); AA Index 65 |
| 6 | `Claude Opus 5.5` | Anthropic | Active | Agent Arena 1,361 (#2, Max) / 1,281 (#6, High); Work Index 1,342 (#2); Agent Coding 1,396 (#2); Text Chat 1,504 (#7); Text Coding 1,543 (#13); AA Index 59 |
| 7 | `Claude Sonnet 5.5` | Anthropic | Active | Agent Arena 1,277 (#7, Max); AA Index 55 |
| 8 | `Claude Haiku 5.5` | Anthropic | Active | AA Index 37 max / 19 low |
| 9 | `Gemini 4 Carbon` | Google (Gemini) | Active | Agent Arena 1,310 (#5, High); Text Chat 1,528 (#2); Text Coding 1,557 (#3); AA Index 60 |
| 10 | `Gemini 4 Neon` | Google (Gemini) | Active | Agent Arena 1,331 (#4, xHigh); Text Chat 1,511 (#5); Text Coding 1,553 (#4); AA Index 62 |
| 11 | `Gemini 4 Hydrogen` | Google (Gemini) | Active | Agent Arena 1,267 (#10, xHigh); Text Chat 1,495 ($0.05/task); AA Index 54 |
| 12 | `Gemini 3.8 Flash` | Google (Gemini) | Active | Text Chat 1,496 ($0.01/task, Daily Driver); AA Index 31 high / 30 med / 22 low |
| 13 | `Gemini 3.5 Flash-Lite` | Google (Gemini) | Active | AA Index 12 |
| 14 | `deepseek-v4-pro` (DeepSeek-V4-Pro-0813) | DeepSeek | Active | Text Chat 1,458; AA Index 23 max / 13 non-reasoning |
| 15 | `deepseek-flash` (DeepSeek-V4.1-Flash-1214) | DeepSeek | Active | Agent Arena Pareto frontier (#17 WebDev Max); Text Chat 1,436; Text Coding 1,484; AA Index 41 max |
| 16 | `Mistral Large 4` | Mistral | Active | Agent Arena 1,013 (#62/79, $0.41/task); AA Index 26 high ($2.06/task, 1M ctx) |
| 17 | `Mistral Small 4` | Mistral | Active | AA Index 4 reasoning ($0.0399/task, 256K ctx) |
| 18 | `Ministral 3 (14B)` | Mistral | Active | 256K ctx; not scored on AA index (cited to Mistral 3 release) |
| 19 | `Ministral 3 (8B)` | Mistral | Active | 256K ctx; not scored on AA index (cited to Mistral 3 release) |
| 20 | `Ministral 3 (3B)` | Mistral | Active | 256K ctx; not scored on AA index (cited to Mistral 3 release) |
| 21 | `qwen/qwen3.8-27b` | Groq | Active (Preview) | GPQA Diamond 89.2%, LiveCodeBench v6 90.3%, SWE-bench Pro 61.7%, Terminal-Bench 2.1 73.0%, IFBench 79.5% |
| 22 | `openai/gpt-oss-120b` | Groq | Active (Production) | 500 T/SEC, $0.33/$0.71; AA Index 4 (high) |
| 23 | `openai/gpt-oss-20b` | Groq | Active (Production) | MMLU 85.3%, SWE-Bench Verified 60.7%, AIME 2025 98.7%, MMMLU 75.7% |
| 24 | `Magistral Medium` | Mistral | Retired / Legacy | `magistral-medium-2509` deprecated 2026-05-22 / retired 2026-07-31 -> Mistral Medium 3.5 / Mistral Large 4. Selectable for auditing only; NEVER recommended. |
| 25 | `Magistral Small` | Mistral | Retired / Legacy | `magistral-small-2509` deprecated 2026-04-30 / retired 2026-07-31 -> Mistral Small 4. Selectable for auditing only; NEVER recommended. |

---

## Tier Placement by Task Type

Each of the 23 active models is placed in its single highest qualified tier per task type.

### 1. `chat`
- **Frontier:** Claude Fable 5.2, Claude Opus 5.5, GPT-6.3 Astra, Gemini 4 Neon, Gemini 4 Carbon, Gemini 4 Hydrogen
- **Good Enough:** GPT-6.2 Sol, Claude Sonnet 5.5, GPT-6.1 Terra, Gemini 3.8 Flash, deepseek-flash, deepseek-v4-pro, Claude Haiku 5.5, Mistral Large 4, qwen/qwen3.8-27b
- **Cheapest That Works:** GPT-6 Luna, Gemini 3.5 Flash-Lite, Mistral Small 4, Ministral 3 (14B), Ministral 3 (8B), Ministral 3 (3B), openai/gpt-oss-120b, openai/gpt-oss-20b

### 2. `classification/extraction`
- **Frontier:** Claude Fable 5.2, Claude Opus 5.5, GPT-6.3 Astra, Gemini 4 Neon, Gemini 4 Carbon, GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 4 Hydrogen, GPT-6.1 Terra
- **Good Enough:** deepseek-flash, Claude Haiku 5.5, Gemini 3.8 Flash, GPT-6 Luna, deepseek-v4-pro, Mistral Large 4, qwen/qwen3.8-27b
- **Cheapest That Works:** Gemini 3.5 Flash-Lite, Mistral Small 4, Ministral 3 (14B), Ministral 3 (8B), Ministral 3 (3B), openai/gpt-oss-120b, openai/gpt-oss-20b

### 3. `summarisation`
- **Frontier:** Claude Fable 5.2, Claude Opus 5.5, GPT-6.3 Astra, Gemini 4 Neon, Gemini 4 Carbon, GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 4 Hydrogen
- **Good Enough:** GPT-6.1 Terra, deepseek-flash, Claude Haiku 5.5, Gemini 3.8 Flash, GPT-6 Luna, deepseek-v4-pro, Mistral Large 4, qwen/qwen3.8-27b
- **Cheapest That Works:** Gemini 3.5 Flash-Lite, Mistral Small 4, Ministral 3 (14B), Ministral 3 (8B), Ministral 3 (3B), openai/gpt-oss-120b, openai/gpt-oss-20b

### 4. `RAG/Q&A`
- **Frontier:** Claude Fable 5.2, Claude Opus 5.5, GPT-6.3 Astra, Gemini 4 Neon, Gemini 4 Carbon, GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 4 Hydrogen
- **Good Enough:** GPT-6.1 Terra, deepseek-flash, Claude Haiku 5.5, Gemini 3.8 Flash, Mistral Large 4, deepseek-v4-pro, qwen/qwen3.8-27b
- **Cheapest That Works:** GPT-6 Luna, Gemini 3.5 Flash-Lite, Mistral Small 4, Ministral 3 (14B), Ministral 3 (8B), Ministral 3 (3B), openai/gpt-oss-120b, openai/gpt-oss-20b

### 5. `code generation`
- **Frontier:** Claude Fable 5.2, Claude Opus 5.5, GPT-6.3 Astra, Gemini 4 Neon, Gemini 4 Carbon
- **Good Enough:** GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 4 Hydrogen, GPT-6.1 Terra, deepseek-flash, qwen/qwen3.8-27b
- **Cheapest That Works:** Claude Haiku 5.5, Gemini 3.8 Flash, GPT-6 Luna, Mistral Large 4, deepseek-v4-pro, Gemini 3.5 Flash-Lite, Mistral Small 4, Ministral 3 (14B), Ministral 3 (8B), Ministral 3 (3B), openai/gpt-oss-120b, openai/gpt-oss-20b

### 6. `agentic/multi-step`
- **Frontier:** Claude Fable 5.2, Claude Opus 5.5, GPT-6.3 Astra, Gemini 4 Neon, Gemini 4 Carbon
- **Good Enough:** GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 4 Hydrogen, GPT-6.1 Terra, deepseek-flash
- **Cheapest That Works:** Claude Haiku 5.5, Gemini 3.8 Flash, GPT-6 Luna, Mistral Large 4, deepseek-v4-pro, qwen/qwen3.8-27b, Gemini 3.5 Flash-Lite, Mistral Small 4, Ministral 3 (14B), Ministral 3 (8B), Ministral 3 (3B), openai/gpt-oss-120b, openai/gpt-oss-20b

---

## Where I Used Judgment

1. **DeepSeek lineup consolidation:** DeepSeek has 2 active models, and `deepseek-flash` (AA 41) outscores older `deepseek-v4-pro` (AA 23) at less than 1/4 the peak input price, so `deepseek-flash` serves as the practical mid-tier and budget option.
2. **GPT-6.2 Sol placement:** `GPT-6.2 Sol` is absent from Agent Arena Top 15 (`GPT-6.1 Sol` is #13), so its Good Enough / Frontier placements rely on its Artificial Analysis Intelligence Index score (57 max / 52 med).
3. **Groq Preview SLA boundary:** `qwen/qwen3.8-27b` posts strong coding/terminal benchmarks on Groq's docs, so it sits in Good Enough for coding, but stays in Cheapest That Works for `agentic/multi-step` because it is Preview (no production SLA).
4. **Unscored compact / open-weight models:** `Ministral 3` (3B/8B/14B) and `openai/gpt-oss-20b` are unscored on the main AA index and are placed using Mistral's release positioning and Groq's model card benchmarks.
5. **Excluded target models:** Deprecated Mistral models (`Magistral Medium`, `Magistral Small`) and Groq Contact Sales models (`Llama 3.1 8B`, `Llama 3.3 70B`, `Muse Spark Open`, `MiniMax M2.7`) are never recommended as targets.
6. **Mistral Small 4 vs. Ministral 3 pricing overlap:** `Mistral Small 4` ($0.15/$0.60) overlaps with `Ministral 3 (8B/14B)` ($0.15-$0.20) on input price but costs more on output; keeping all three preserves task-appropriate options.
