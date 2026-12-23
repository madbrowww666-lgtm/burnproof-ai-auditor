# BURNPROOF — Devpost writeup (paste-ready)

## Inspiration
Every week a developer posts the same screenshot: an agent looped all night
and the AI bill ate the rent. The tools that exist *after* the fire are
billing dashboards. Nothing stands *before* the loop and says: this exact
line, with no budget guard, can burn $4,122 on a bad night — here is the
patch, and here is the re-scan proving it.

## What it does
Paste agent code → deterministic scanner finds every paid call across 12
providers and the burn failure modes around it (uncapped loop, naked retry,
fan-out stampede, stream without abort, agent recursion without depth,
missing max_tokens, hard-coded key, no budget guard in the whole file) →
the Furnace simulates 10,000 runaway nights (seeded, reproducible: median
$783, P95 $4,122, card limit dead in 5.8 hours at defaults) → Patch Forge
writes guardrail code for your stack and re-scans it in front of you
(89 → 48, honestly showing what remains until you wrap the call). No paid
call detected = we refuse to invent a verdict.

## How we built it
One deterministic engine (`core.js`) runs in the browser and Node: scanner,
Monte Carlo furnace, patch forge. Nebius Token Factory (Nemotron) is the
explanation layer via `server.py` — it explains findings in plain language
and is architecturally forbidden from touching a score. Tavily grounds model
prices in the same layer. Zero-build static demo; code never leaves the
browser.

## Challenges
Making refusal a feature judges can *see*: the no-paid-call example, the
labelled deterministic mode without a key, prices as user-controlled
examples instead of invented live numbers. And calibrating severity so one
hard-coded key already reads red while guarded code reads 0.

## Accomplishments
18/18 labelled benchmark cases including a 20,000-line edge input;
reproducible furnace (same seed, same night, every judge); patch that
provably drops risk on re-scan instead of promising safety.

## What we learned
The strongest AI feature in a billing tool is the part that is not AI:
deterministic scoring the model cannot talk its way around.

## What's next
Builder Program key wired live for Token Factory explanations + Tavily
price grounding; multi-file repo scan; CI gate that fails the build when
risk crosses a threshold.
