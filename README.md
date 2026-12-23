# 🔥 BURNPROOF — the AI bill auditor that refuses to guess

**Paste your agent code. In 4 seconds BurnProof finds every paid AI call with no
budget guard — then simulates 10,000 runaway nights and shows the exact hour
your card dies.** Median simulated night at default settings: **$783**. Bad
night (P95): **$4,122**. With BurnProof guardrails on, the same 10,000 nights
cap at **$25**.

## What it does
1. **Scanner (deterministic, in-browser)** — detects paid calls across 12
   providers and the failure modes that burn money: uncapped loops, retry
   without backoff, fan-out without a semaphore, streaming without abort,
   agent recursion without depth, missing `max_tokens`, hard-coded keys,
   and the big one — *no budget guard anywhere in the file*. Every finding
   has a line number, a severity, and a fix. Code never leaves the browser.
2. **The Furnace** — seeded Monte Carlo (10,000 runs, reproducible): cost
   distribution P50/P95/P99 and hours until your card limit dies. Prices are
   labelled examples *you* control; BurnProof never invents a live price.
3. **Patch Forge** — generates guardrail code for your detected stack
   (JS/TS or Python): daily budget cap + circuit breaker, max iterations,
   max agent depth, semaphore, backoff+jitter with ceiling, timeout+abort,
   idempotency cache. Then it **re-scans in front of you**: runaway example
   drops risk 89 → 48, and honestly shows what remains until you wrap the
   original call.
4. **Refuse-first** — no paid call detected = no verdict. Imports alone do
   not burn money, and we refuse to invent a risk score.

## AI guardrails (the Nebius layer)
- Scores are computed by deterministic code (`core.js`). The model
  (Nemotron via **Nebius Token Factory**, `server.py`) may *explain*
  findings; it can never change a score, a finding, or a price.
- No key configured = the UI says `MODE: DETERMINISTIC` and the server
  returns an honest no-model message instead of faking an AI answer.
- With a Builder Program key: `NEBIUS_API_KEY=... python3 server.py`
  enables live Token Factory explanations; Tavily grounding for model
  prices plugs into the same layer.

## Run it
- Demo: open `index.html` (static, zero build) or the live link in the
  Devpost submission.
- Tests: `python3 evaluate.py` — 18/18 labelled cases (detection, refusal,
  furnace sanity, patch re-scan drop, 20k-line edge input, cold-start).

## Stack
Vanilla JS core (browser + Node, one engine) · Python stdlib server ·
Nebius Token Factory (Nemotron) · MIT
