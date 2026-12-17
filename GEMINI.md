# Project Rules: SpendLens (Meterline LLM Cost Optimizer)

## Core Constraints
- Stack: Next.js (App Router), TypeScript (strict), Tailwind CSS, Zod, Vitest, Supabase, Resend.
- NEVER use an LLM for cost calculations, model recommendations, or savings math. The cost engine (`src/lib/costEngine.ts`) must be 100% deterministic TypeScript.
- The ONLY allowed LLM call is `/api/parse-workload` (plain-English intake -> structured JSON validated with Zod), with graceful fallback to the manual form on error/timeout.
- NEVER put secrets in client components or commit `.env` files.
- Enforce per-IP rate limiting, max input length, and a hard daily spend cap (<$5/day) on `/api/parse-workload`.

## Workflow & Quality
- Build one small feature at a time. Show a plan before editing files.
- Use Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
- Do NOT invent API prices or benchmarks—only use verified data from `PRICING_SOURCES.md` and `MODEL_TIERS.md`.
- Maintain Lighthouse Mobile scores: Performance >= 85, Accessibility >= 90, Best Practices >= 90.
'@ | Set-Content -Path GEMINI.md -Encoding UTF8