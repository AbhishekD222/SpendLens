# Pricing Sources

Verified API pricing across 6 providers for SpendLens (Meterline LLM Cost Optimizer). All rates are in USD per 1M tokens unless otherwise noted.

---

## OpenAI
checked 2026-12-17
gpt-6.3-astra (flagship): input $8.00 / output $40.00 per 1M tokens https://developers.openai.com/api/docs/pricing
Prompt caching (gpt-6.3-astra): 30m write $10.00 / 12h write $20.00 / read $0.40 per 1M tokens https://developers.openai.com/api/docs/pricing checked 2026-12-17
Batch pricing (gpt-6.3-astra, 50% off, Batch API only — no Flex): input $4.00 / output $20.00 / cached read $0.20 / 30m write $5.00 / 12h write $10.00 per 1M tokens https://developers.openai.com/api/docs/pricing checked 2026-12-17

gpt-6.2-sol (mid-tier): input $2.00 / output $10.00 per 1M tokens https://developers.openai.com/api/docs/pricing
Prompt caching (gpt-6.2-sol): 30m write $2.50 / 12h write $5.00 / read $0.10 per 1M tokens https://developers.openai.com/api/docs/pricing checked 2026-12-17
Batch pricing (gpt-6.2-sol, 50% off, Batch API only — no Flex): input $1.00 / output $5.00 / cached read $0.05 / 30m write $1.25 / 12h write $2.50 per 1M tokens https://developers.openai.com/api/docs/pricing checked 2026-12-17

gpt-6.1-terra (mid-tier): input $1.00 / output $5.00 per 1M tokens https://developers.openai.com/api/docs/pricing
Prompt caching (gpt-6.1-terra): 30m write $1.25 / 12h write $2.50 / read $0.05 per 1M tokens https://developers.openai.com/api/docs/pricing checked 2026-12-17
Batch/Flex pricing (gpt-6.1-terra, 50% off): input $0.50 / output $2.50 / cached read $0.025 / 30m write $0.625 / 12h write $1.25 per 1M tokens https://developers.openai.com/api/docs/pricing checked 2026-12-17

gpt-6-luna (smallest): input $0.10 / output $0.50 per 1M tokens https://developers.openai.com/api/docs/pricing
Prompt caching (gpt-6-luna): 30m write $0.125 / 12h write $0.25 / read $0.01 per 1M tokens https://developers.openai.com/api/docs/pricing checked 2026-12-17
Batch/Flex pricing (gpt-6-luna, 50% off): input $0.05 / output $0.25 / cached read $0.005 / 30m write $0.0625 / 12h write $0.125 per 1M tokens https://developers.openai.com/api/docs/pricing checked 2026-12-17

Note: Rates above are Short context (up to 272,000 input tokens, including cached input). Above 272,000 input tokens, Long rates apply to the entire request.

---

## Anthropic
checked 2026-12-17
Claude Fable 5.2 (flagship): input $8.00 / output $40.00 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
Prompt caching (Claude Fable 5.2): 5m write $10.00 / 1h write $16.00 / read $0.20 (0.025x) per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-17
Batch pricing (Claude Fable 5.2, 50% off): input $4.00 / output $20.00 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-17

Claude Opus 5.5 (flagship / agentic coding): input $4.00 / output $20.00 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
Prompt caching (Claude Opus 5.5): 5m write $5.00 / 1h write $8.00 / read $0.20 (0.05x) per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-17
Batch pricing (Claude Opus 5.5, 50% off): input $2.00 / output $10.00 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-17

Claude Sonnet 5.5 (mid-tier): input $2.00 / output $10.00 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
Prompt caching (Claude Sonnet 5.5): 5m write $2.50 / 1h write $4.00 / read $0.10 (0.05x) per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-17
Batch pricing (Claude Sonnet 5.5, 50% off): input $1.00 / output $5.00 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-17

Claude Haiku 5.5 (smallest, prompts <= 100K tokens): input $0.10 / output $0.50 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
Prompt caching (Claude Haiku 5.5, <= 100K): 5m write $0.125 / 1h write $0.20 / read $0.01 (0.1x) per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-17
Batch pricing (Claude Haiku 5.5, <= 100K, 50% off): input $0.05 / output $0.25 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-17

Claude Haiku 5.5 (smallest, prompts > 100K tokens): input $0.50 / output $2.50 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
Prompt caching (Claude Haiku 5.5, > 100K): 5m write $0.625 / 1h write $1.00 / read $0.05 (0.1x) per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-17
Batch pricing (Claude Haiku 5.5, > 100K, 50% off): input $0.25 / output $1.25 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-17

Note: Fable 5.2, Opus 5.5, and Sonnet 5.5 use standard pricing across the full 1M context window. Haiku 5.5 steps up 5x on all token rates when prompts exceed 100,000 tokens. Batch API applies 50% off input and output tokens for asynchronous processing.

---

## Google (Gemini)
checked 2026-12-17
Gemini 4 Carbon (flagship, Global, starting Dec 1, 2026): input $4.00 / output $20.00 per 1M tokens https://cloud.google.com/model-garden/pricing
Prompt caching (Gemini 4 Carbon, Global): write N/A (currently no separate fee listed in Model Garden table; Google AI Studio notes 1.25x cache write starting Jan 12, 2027) / read $0.20 (0.05x) per 1M tokens https://cloud.google.com/model-garden/pricing checked 2026-12-17
Batch / Deferred pricing (Gemini 4 Carbon, Global, 50% off): input $2.00 / output $10.00 per 1M tokens https://cloud.google.com/model-garden/pricing checked 2026-12-17

Gemini 4 Neon (flagship / fast frontier, Global): input $3.00 / output $15.00 per 1M tokens https://cloud.google.com/model-garden/pricing
Prompt caching (Gemini 4 Neon, Global): write $3.75 (effective Jan 12, 2027) / read $0.15 (0.05x) per 1M tokens https://cloud.google.com/model-garden/pricing checked 2026-12-17
Batch / Deferred pricing (Gemini 4 Neon, Global, 50% off): input $1.50 / output $7.50 / cached read $0.075 / cache write $1.875 (effective Jan 12, 2027) per 1M tokens https://cloud.google.com/model-garden/pricing checked 2026-12-17

Gemini 4 Hydrogen (mid-tier, Global): input $1.50 / output $7.50 per 1M tokens https://cloud.google.com/model-garden/pricing
Prompt caching (Gemini 4 Hydrogen, Global): write $1.875 (effective Jan 12, 2027) / read $0.075 (0.05x) per 1M tokens https://cloud.google.com/model-garden/pricing checked 2026-12-17
Batch pricing (Gemini 4 Hydrogen, Global, 50% off; Deferred tier not supported): input $0.75 / output $3.75 per 1M tokens https://docs.cloud.google.com/gemini/platform/models/consumption-options/batch-inference checked 2026-12-17

Gemini 3.8 Flash (mid-tier / Flash, promo through Dec 31, 2026): input $0.75 / output $3.75 per 1M tokens (increases to input $1.50 / output $7.50 starting Jan 1, 2027) https://aistudio.google.com/docs/pricing
Prompt caching (Gemini 3.8 Flash): read $0.075 per 1M tokens ($0.50/1M tokens/hr storage) through Dec 31, 2026; read $0.15 ($1.00/1M/hr storage) starting Jan 1, 2027 https://aistudio.google.com/docs/pricing checked 2026-12-17
Batch pricing (Gemini 3.8 Flash, 50% off): input $0.375 / output $1.875 per 1M tokens through Dec 31, 2026 ($0.75 / $3.75 starting Jan 1, 2027) https://aistudio.google.com/docs/pricing checked 2026-12-17

Gemini 3.5 Flash-Lite (smallest): input $0.30 / output $2.50 per 1M tokens https://aistudio.google.com/docs/models/gemini-3.5-flash-lite
Prompt caching (Gemini 3.5 Flash-Lite): read $0.03 per 1M tokens ($1.00/1M tokens/hr explicit storage) https://aistudio.google.com/docs/models/gemini-3.5-flash-lite checked 2026-12-17
Batch pricing (Gemini 3.5 Flash-Lite, 50% off): input $0.15 / output $1.25 per 1M tokens https://aistudio.google.com/docs/pricing checked 2026-12-17

Note: Non-global Vertex AI endpoints add +10% (e.g., Neon $3.30/$16.50, Hydrogen $1.65/$8.25, Carbon $4.40/$22.00). Gemini 4 completions over 32K tokens charge for retrievable token usage even if a request times out (effective Nov 13, 2026). Thinking/reasoning tokens bill at the output rate. Gemini 4 Neon and Hydrogen cache-write rates ($3.75 and $1.875 Global) take effect Jan 12, 2027. Gemini 4 Argon is deprecated and routed to Carbon as of Dec 15, 2026. Gemini 4 Hydrogen also offers a Free Tier on Google AI Studio (Standard only).

---

## DeepSeek
checked 2026-12-17
deepseek-v4-pro / DeepSeek-V4-Pro-0813 (flagship, 1M context, max 384K output, no vision):
  Peak: input (cache miss) $1.32 / output $3.96 per 1M tokens https://api-docs.deepseek.com/quick_start/pricing/
  Off-peak (50% off): input (cache miss) $0.66 / output $1.98 per 1M tokens https://api-docs.deepseek.com/quick_start/pricing/
Prompt caching (deepseek-v4-pro, automatic disk cache, no write/storage fee): write N/A (billed at cache miss rate) / read $0.044 peak | $0.022 off-peak per 1M tokens https://api-docs.deepseek.com/guides/kv_cache/ checked 2026-12-17
Batch / time-shift pricing (deepseek-v4-pro): No separate Batch API; off-peak scheduling saves 50% (input $0.66 / output $1.98 / cache hit $0.022 per 1M tokens) https://api-docs.deepseek.com/quick_start/pricing/ checked 2026-12-17

deepseek-flash / DeepSeek-V4.1-Flash-1214 (mid-tier & smallest — supports thinking and non-thinking modes, 1M context, max 384K output, vision supported):
  Peak: input (cache miss) $0.30 / output $1.20 per 1M tokens https://api-docs.deepseek.com/quick_start/pricing/
  Off-peak (50% off): input (cache miss) $0.15 / output $0.60 per 1M tokens https://api-docs.deepseek.com/quick_start/pricing/
Prompt caching (deepseek-flash, automatic disk cache, no write/storage fee): write N/A (billed at cache miss rate) / read $0.006 peak | $0.003 off-peak per 1M tokens https://api-docs.deepseek.com/guides/kv_cache/ checked 2026-12-17
Batch / time-shift pricing (deepseek-flash): No separate Batch API; off-peak scheduling saves 50% (input $0.15 / output $0.60 / cache hit $0.003 per 1M tokens) https://api-docs.deepseek.com/quick_start/pricing/ checked 2026-12-17

Note: DeepSeek consolidated its lineup to 2 models (legacy names deepseek-v4-flash and deepseek-v4-flash-vision-exp are retired and automatically served by DeepSeek-V4.1-Flash-1214 at deepseek-flash rates). Concurrency limits: 2,500 (deepseek-flash), 500 (deepseek-v4-pro). Peak hours: 01:00-04:00 and 06:00-10:00 UTC Monday-Friday, excluding Chinese public holidays; all other hours (plus weekends and Chinese public holidays) are off-peak. Both models default to thinking mode. Caching is best-effort with zero separate write surcharge.

---

## Mistral
checked 2026-12-17
Mistral Large 4 (flagship, Global): input $0.70 / output $2.10 per 1M tokens https://docs.mistral.ai/inference/pricing
Prompt caching (Mistral Large 4, automatic, 64-token blocks): write N/A (no separate write fee listed) / read $0.07 (90% off) per 1M tokens https://docs.mistral.ai/inference/pricing checked 2026-12-17
Batch pricing (Mistral Large 4, 50% off standard): input $0.35 / output $1.05 per 1M tokens https://docs.mistral.ai/inference/batch-processing checked 2026-12-17

Mistral Small 4 (mid-tier, Global): input $0.15 / output $0.60 per 1M tokens https://docs.mistral.ai/inference/pricing
Prompt caching (Mistral Small 4): not listed on current pricing table ("-") https://docs.mistral.ai/inference/pricing checked 2026-12-17
Batch pricing (Mistral Small 4, 50% off standard): input $0.075 / output $0.30 per 1M tokens https://docs.mistral.ai/inference/batch-processing checked 2026-12-17

Ministral 3 (14B) (compact / mid-tier, Global): input $0.20 / output $0.20 per 1M tokens https://docs.mistral.ai/inference/pricing
Prompt caching (Ministral 3 (14B)): not listed on current pricing table ("-") https://docs.mistral.ai/inference/pricing checked 2026-12-17
Batch pricing (Ministral 3 (14B), 50% off standard): input $0.10 / output $0.10 per 1M tokens https://docs.mistral.ai/inference/batch-processing checked 2026-12-17

Ministral 3 (8B) (compact, Global): input $0.15 / output $0.15 per 1M tokens https://docs.mistral.ai/inference/pricing
Prompt caching (Ministral 3 (8B)): not listed on current pricing table ("-") https://docs.mistral.ai/inference/pricing checked 2026-12-17
Batch pricing (Ministral 3 (8B), 50% off standard): input $0.075 / output $0.075 per 1M tokens https://docs.mistral.ai/inference/batch-processing checked 2026-12-17

Ministral 3 (3B) (smallest, Global): input $0.10 / output $0.10 per 1M tokens https://docs.mistral.ai/inference/pricing
Prompt caching (Ministral 3 (3B)): not listed on current pricing table ("-") https://docs.mistral.ai/inference/pricing checked 2026-12-17
Batch pricing (Ministral 3 (3B), 50% off standard): input $0.05 / output $0.05 per 1M tokens https://docs.mistral.ai/inference/batch-processing checked 2026-12-17

Magistral Medium (reasoning, Global — retired, audit only): input $2.00 / output $5.00 per 1M tokens https://docs.mistral.ai/inference/pricing
Prompt caching (Magistral Medium — retired, audit only): not listed on current pricing table ("-") https://docs.mistral.ai/inference/pricing checked 2026-12-17
Batch pricing (Magistral Medium — retired, audit only, 50% off standard): input $1.00 / output $2.50 per 1M tokens https://docs.mistral.ai/inference/batch-processing checked 2026-12-17

Magistral Small (reasoning, Global — retired, audit only): input $0.50 / output $1.50 per 1M tokens https://docs.mistral.ai/inference/pricing
Prompt caching (Magistral Small — retired, audit only): not listed on current pricing table ("-") https://docs.mistral.ai/inference/pricing checked 2026-12-17
Batch pricing (Magistral Small — retired, audit only, 50% off standard): input $0.25 / output $0.75 per 1M tokens https://docs.mistral.ai/inference/batch-processing checked 2026-12-17

Note: Global Standard rates shown in USD. Regional inference (EU/US) adds +10%; Priority tier adds +75% (1.75x). Mistral's official FAQ (https://docs.mistral.ai/resources/faq) confirms Batch API is available for all models at a 50% discount (default 24h timeout, configurable 1-168h). Mistral's prompt caching docs (https://docs.mistral.ai/inference/conversations/advanced/prompt-caching) describe automatic caching with 64-token blocks and 10% read pricing for most models, with no separate write fee described, though only Mistral Large 4 displays a cached input price on the live table today. Whether Batch and prompt caching discounts stack is not stated in Mistral's docs. Third-party models hosted on Mistral (GLM-5.4, GLM 5.3, GLM 5.3 Flash, DeepSeek V4.1 Flash 1017) and older Mistral 7B ($0.25/$0.25) are omitted here.
Deprecation & retirement schedule (https://docs.mistral.ai/models):
- `magistral-small-2509`: deprecated 2026-04-30 / retired 2026-07-31 -> Mistral Small 4 (audit only; never recommended)
- `magistral-medium-2509`: deprecated 2026-05-22 / retired 2026-07-31 -> Mistral Medium 3.5 / Mistral Large 4 (audit only; never recommended)
- `Mistral Medium 3.5`: deprecated 2026-10-31 / retires 2027-04-30 -> Mistral Large 4

---

## Groq (Hosted Open-Weight Models)
checked 2026-12-17
qwen/qwen3.8-27b (flagship / coding & vision, PREVIEW — not for production SLA, ~450 T/SEC, 131K ctx, 16K max output): input $0.80 / output $4.00 per 1M tokens https://console.groq.com/docs/models
Prompt caching (qwen/qwen3.8-27b): not listed / no published cached-input discount https://console.groq.com/docs/model/qwen/qwen3.8-27b checked 2026-12-17
Batch pricing (qwen/qwen3.8-27b): not listed in Groq's supported Batch API model table (do not apply 50% batch discount) https://console.groq.com/docs/batch checked 2026-12-17

openai/gpt-oss-120b (mid-tier / flagship Production open-weight, ~500 T/SEC, 131K ctx, 65K max output): input $0.33 / output $0.71 per 1M tokens https://console.groq.com/docs/models
Prompt caching (openai/gpt-oss-120b, automatic, no write/storage fee, ~50% off rounded): write N/A / read $0.17 per 1M tokens https://console.groq.com/docs/model/openai/gpt-oss-120b checked 2026-12-17
Batch pricing (openai/gpt-oss-120b, 50% off synchronous, non-stackable with caching): input $0.165 / output $0.355 per 1M tokens https://console.groq.com/docs/batch checked 2026-12-17

openai/gpt-oss-20b (smallest Production text model, ~1000 T/SEC, 131K ctx, 65K max output): input $0.17 / output $0.36 per 1M tokens https://console.groq.com/docs/models
Prompt caching (openai/gpt-oss-20b, automatic, no write/storage fee, ~50% off rounded): write N/A / read $0.09 per 1M tokens https://console.groq.com/docs/model/openai/gpt-oss-20b checked 2026-12-17
Batch pricing (openai/gpt-oss-20b, 50% off synchronous, non-stackable with caching): input $0.085 / output $0.18 per 1M tokens https://console.groq.com/docs/batch checked 2026-12-17

Note: Developer plan rate limits for all three models above are 250K TPM / 1K RPM. Prompt caching requires an exact prefix match (128-1,024 token minimum depending on model), is best-effort, and carries no write or storage fee. Groq's Batch API (24h-7d window, JSONL up to 50K lines / 200 MB) bills all tokens at 50% of synchronous rates and does NOT stack with prompt caching; per https://console.groq.com/docs/batch, supported chat models are openai/gpt-oss-20b, openai/gpt-oss-120b, llama-3.3-70b-versatile, llama-3.1-8b-instant, and meta-llama/llama-guard-4-12b (qwen/qwen3.8-27b is not listed). Enterprise/Contact Sales models omitted from calculations: llama-3.1-8b-instant, llama-3.3-70b-versatile, meta-models/muse-spark-open, and minimaxai/minimax-m2.7. Non-chat models omitted: Whisper audio, Orpheus TTS, Llama Prompt Guard 2 (22M/86M), and openai/gpt-oss-safeguard-20b.