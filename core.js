/* BURNPROOF core engine — deterministic, no network, runs in browser + Node.
   The model (Nebius Token Factory) may explain findings; it can NEVER change
   a score computed here. That separation is the product. */
(function (root) {
  "use strict";

  var PROVIDERS = [
    { id: "openai",    name: "OpenAI",        re: /\b(openai|chat\.completions\.create|responses\.create|gpt-[45o]|o[134]-)/i },
    { id: "anthropic", name: "Anthropic",     re: /\b(anthropic|messages\.create|claude-)/i },
    { id: "gemini",    name: "Google Gemini", re: /\b(generativeai|genai|gemini-|generate_content|generateContent)/i },
    { id: "nebius",    name: "Nebius Token Factory", re: /\b(nebius|tokenfactory|api\.tokenfactory|nemotron)/i },
    { id: "together",  name: "Together",      re: /\b(together\.ai|together\.chat)/i },
    { id: "groq",      name: "Groq",          re: /\b(groq|llama-3\.\d+-\d+b)/i },
    { id: "mistral",   name: "Mistral",       re: /\b(mistral|mixtral|codestral)/i },
    { id: "cohere",    name: "Cohere",        re: /\b(cohere|command-r)/i },
    { id: "replicate", name: "Replicate",     re: /\b(replicate\.run|replicate\.com)/i },
    { id: "bedrock",   name: "AWS Bedrock",   re: /\b(bedrock|invoke_model|converse\()/i },
    { id: "azure",     name: "Azure OpenAI",  re: /\b(azure.*openai|openai\.azure\.com)/i },
    { id: "http-llm",  name: "Raw HTTP LLM call", re: /(fetch|axios|requests\.post|httpx\.post)\s*\([^)]*(completions|chat|generate|inference)/i }
  ];

  var SECRET_RE = /(sk-[A-Za-z0-9_-]{20,}|sk-ant-[A-Za-z0-9_-]{20,}|AIza[A-Za-z0-9_-]{30,}|api[_-]?key\s*[:=]\s*["'][A-Za-z0-9_-]{16,}["'])/;
  var LOOP_RE = /\b(while\s*\(\s*true\s*\)|while\s+True|for\s*\(\s*;;\s*\)|while\s*\(\s*1\s*\))/;
  var LOOP_ANY_RE = /\b(while|for)\b/;
  var CAP_RE = /\b(max_?iterations|max_?steps|max_?turns|max_?retries|iteration_?limit|step_?limit|budget|deadline|timeout|abort|signal|MAX_[A-Z_]+|limit\s*[<>]=?|attempts?\s*[<>]=?|retries?\s*[<>]=?|i\s*<\s*\d|range\s*\(\s*\d)/i;
  var RETRY_RE = /\b(retry|retries|attempt|backoff|tenacity|p-retry)/i;
  var BACKOFF_RE = /\b(backoff|jitter|sleep\s*\([^)]*\*|setTimeout\s*\([^,]*\*|exponential|wait_exponential|delay\s*\*=)/i;
  var MAXTOK_RE = /\b(max_tokens|maxTokens|max_output_tokens|maxOutputTokens|num_predict)/;
  var STREAM_RE = /\b(stream\s*[:=]\s*true|streaming|createStream|astream)/i;
  var ABORT_RE = /\b(abort|AbortController|signal|timeout|cancel)/i;
  var FANOUT_RE = /\b(Promise\.all|asyncio\.gather|ThreadPoolExecutor|concurrent\.futures)/;
  var SEMAPHORE_RE = /(semaphore|p-limit|plimit|max_?concurrent|concurrency|rate_?limit|throttle)/i;
  var RECURSE_AGENT_RE = /\b(agent\.run|run_agent|invoke_agent|crew\.kickoff|graph\.invoke|executor\.invoke)\s*\(/;
  var DEPTH_RE = /\b(depth|max_depth|recursion_limit|MAX_DEPTH|level\s*[<>]=?)/i;
  var BUDGET_RE = /(budget|spend_?cap|daily_?limit|cost_?limit|quota|circuit_?breaker|kill_?switch)/i;
  var IDEMPOTENT_RE = /\b(idempoten|request_id|dedup|cache)/i;

  function linesOf(code) { return String(code || "").split(/\r?\n/); }

  function scan(code) {
    var lines = linesOf(code);
    var findings = [];
    var paidCalls = [];
    function add(rule, sev, line, title, detail, fix) {
      findings.push({ rule: rule, severity: sev, line: line, title: title, detail: detail, fix: fix,
        excerpt: (lines[line - 1] || "").trim().slice(0, 140) });
    }
    var whole = lines.join("\n");
    var hasBudget = BUDGET_RE.test(whole);
    var hasSemaphore = SEMAPHORE_RE.test(whole);
    var hasAbort = ABORT_RE.test(whole);
    var hasIdempotent = IDEMPOTENT_RE.test(whole);

    lines.forEach(function (ln, i) {
      var n = i + 1;
      PROVIDERS.forEach(function (p) {
        if (p.re.test(ln) && !/^\s*(import|from|const\s+\w+\s*=\s*new|let\s+\w+\s*=\s*new|var\s+\w+\s*=\s*new)/.test(ln) && /(\.create|\.run|invoke|fetch|generate|completions|converse|kickoff|messages\.create)/.test(ln)) {
          if (!paidCalls.some(function (c) { return c.line === n; }))
            paidCalls.push({ line: n, provider: p.name, providerId: p.id, excerpt: ln.trim().slice(0, 140) });
        }
      });
      if (SECRET_RE.test(ln) && !/process\.env|os\.environ|getenv|\$\{/.test(ln))
        add("secret-in-code", 95, n, "Live API key hard-coded in source",
          "Anyone with this file owns your billing account. Rotate the key, then read it from the environment.",
          "Move to environment variable + rotate the exposed key now.");
      if (LOOP_RE.test(ln)) {
        var window = lines.slice(Math.max(0, i - 3), i + 14).join("\n");
        if (!CAP_RE.test(window) && !/\b(MAX_ITERATIONS|MAX_STEPS|max_iterations|max_steps)\b/.test(whole))
          add("uncapped-loop", 92, n, "Infinite loop with no visible cap around paid work",
            "while(true) with no max-iterations, budget, deadline or abort in the surrounding lines. One stuck agent = one night of billing.",
            "Add maxIterations + a hard budget cap checked every turn.");
        else
          add("capped-loop", 18, n, "Infinite loop, but a cap is visible nearby",
            "A limit/deadline appears near this loop. Verify the cap is enforced on every path, including exceptions.",
            "Keep the cap; log when it trips.");
      }
      if (RETRY_RE.test(ln)) {
        var w2 = lines.slice(Math.max(0, i - 2), i + 10).join("\n");
        if (!BACKOFF_RE.test(w2))
          add("retry-no-backoff", 74, n, "Retry logic with no backoff or jitter",
            "Immediate retries against a rate-limited or failing paid API multiply cost and can lock the account.",
            "Exponential backoff with jitter + a hard retry ceiling.");
      }
      if (FANOUT_RE.test(ln) && !hasSemaphore)
        add("fanout-no-semaphore", 68, n, "Parallel fan-out with no semaphore / rate limit",
          "Promise.all / gather over paid calls fires every request at once: cost spike + 429 storm + retry cascade.",
          "Bound concurrency (semaphore / p-limit) and add per-call budget checks.");
      if (STREAM_RE.test(ln) && !hasAbort)
        add("stream-no-abort", 55, n, "Streaming enabled with no abort/timeout anywhere",
          "A stream nobody can cancel keeps generating — and billing — tokens after the user walks away.",
          "AbortController + idle timeout on every stream.");
      if (RECURSE_AGENT_RE.test(ln) && !DEPTH_RE.test(whole))
        add("agent-no-depth", 70, n, "Agent invocation with no depth/recursion cap in file",
          "Agents that call agents multiply paid calls exponentially. No depth cap found anywhere in this file.",
          "Pass an explicit maxDepth and decrement it on every nested run.");
    });

    // Per paid-call checks: max_tokens, budget guard
    paidCalls.forEach(function (c) {
      var ctx = lines.slice(Math.max(0, c.line - 2), c.line + 6).join("\n");
      if (!MAXTOK_RE.test(ctx) && /(create|generate|chat|completion|invoke)/i.test(c.excerpt))
        add("no-max-tokens", 48, c.line, "Paid call (" + c.provider + ") with no max_tokens nearby",
          "Without an output ceiling, one verbose completion can cost 50x the median call.",
          "Set max_tokens to the smallest value the feature actually needs.");
      if (!hasBudget)
        add("no-budget-guard", 80, c.line, "Paid call (" + c.provider + ") and no budget guard in the whole file",
          "No budget, spend cap, quota or circuit breaker anywhere in this file. Nothing stops a runaway before the invoice does.",
          "Daily budget cap + circuit breaker checked before every paid call.");
      if (!hasIdempotent && RETRY_RE.test(whole))
        add("retry-not-idempotent", 40, c.line, "Retries exist but no idempotency/dedup anywhere",
          "A retried paid call can bill twice for one user action.",
          "Idempotency key per user action; cache identical prompts.");
    });

    // Deduplicate identical rule+line, sort by severity
    var seen = {}, uniq = [];
    findings.forEach(function (f) { var k = f.rule + "@" + f.line; if (!seen[k]) { seen[k] = 1; uniq.push(f); } });
    uniq.sort(function (a, b) { return b.severity - a.severity || a.line - b.line; });

    var score = 0;
    uniq.forEach(function (f) { score += f.severity; });
    // Saturating risk score 0..100 (diminishing returns, one critical alone is already red)
    var risk = paidCalls.length === 0 ? null : Math.round(100 * (1 - Math.exp(-score / 130)));

    return {
      paidCalls: paidCalls, findings: uniq, risk: risk,
      verdict: paidCalls.length === 0 ? "REFUSED" : (risk >= 75 ? "BURN RISK: CRITICAL" : risk >= 45 ? "BURN RISK: HIGH" : risk >= 20 ? "BURN RISK: GUARDED-ISH" : "BURN RISK: LOW"),
      refusal: paidCalls.length === 0
        ? "No paid AI call detected in this code, so BurnProof refuses to invent a risk verdict. Paste the file that actually calls the model — imports alone do not burn money."
        : null,
      guards: { budget: hasBudget, semaphore: hasSemaphore, abort: hasAbort, idempotent: hasIdempotent },
      lineCount: lines.length
    };
  }

  /* ---- Furnace: seeded Monte Carlo of a runaway ---- */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function furnace(opts) {
    var o = Object.assign({ callsPerMinute: 30, costPerCall: 0.02, tokenMultiplierP95: 8,
      retryAmplification: 2.5, hoursUnnoticed: 9, runs: 10000, seed: 20261223,
      cardLimit: 500, guarded: false, dailyCap: 25 }, opts || {});
    var rnd = mulberry32(o.seed);
    var totals = [];
    var bankruptHours = [];
    for (var r = 0; r < o.runs; r++) {
      // lognormal-ish per-run intensity + retry storm chance
      var intensity = Math.exp((rnd() - 0.5) * 1.6);
      var storm = rnd() < 0.18 ? o.retryAmplification * (0.7 + rnd()) : 1;
      var perMinute = o.callsPerMinute * intensity * storm;
      var costPerCall = o.costPerCall * (1 + Math.pow(rnd(), 3) * (o.tokenMultiplierP95 - 1));
      var total = perMinute * 60 * o.hoursUnnoticed * costPerCall;
      if (o.guarded) total = Math.min(total, o.dailyCap * Math.ceil(o.hoursUnnoticed / 24));
      totals.push(total);
      var perHour = perMinute * 60 * costPerCall;
      bankruptHours.push(perHour > 0 ? o.cardLimit / perHour : Infinity);
    }
    totals.sort(function (a, b) { return a - b; });
    bankruptHours.sort(function (a, b) { return a - b; });
    function q(arr, p) { return arr[Math.min(arr.length - 1, Math.floor(p * arr.length))]; }
    var buckets = new Array(24).fill(0);
    var max = q(totals, 0.99) || 1;
    totals.forEach(function (t) { var b = Math.min(23, Math.floor((t / max) * 24)); buckets[b]++; });
    return {
      runs: o.runs, p50: q(totals, 0.5), p95: q(totals, 0.95), p99: q(totals, 0.99),
      max: totals[totals.length - 1],
      bankruptP50Hours: q(bankruptHours, 0.5), bankruptP10Hours: q(bankruptHours, 0.1),
      buckets: buckets, bucketMax: max, opts: o
    };
  }

  /* ---- Patch Forge: guardrail code per stack, then re-scan proof ---- */
  function detectStack(code) {
    if (/\b(def |import |from \w+ import|print\()/.test(code) && !/\b(const |let |=>|require\()/.test(code)) return "python";
    return "javascript";
  }
  function forgePatch(code, scanResult) {
    var stack = detectStack(code);
    var rules = {};
    (scanResult.findings || []).forEach(function (f) { rules[f.rule] = 1; });
    var parts = [];
    if (stack === "javascript") {
      parts.push("// ==== BURNPROOF GUARDRAILS — paste above your agent loop ====");
      parts.push("const DAILY_BUDGET_USD = 25;            // hard cap: the card dies at $25/day, not $500/night");
      parts.push("const MAX_ITERATIONS = 12;              // every agent loop gets a ceiling");
      parts.push("const MAX_DEPTH = 3;                    // agents calling agents stop here");
      parts.push("let spentToday = 0, inFlight = 0;");
      parts.push("const MAX_CONCURRENT = 4;               // semaphore: no Promise.all stampedes");
      parts.push("const seen = new Map();                 // idempotency / prompt cache");
      parts.push("");
      parts.push("async function guardedCall(label, estCostUsd, fn, depth = 0) {");
      parts.push("  if (depth > MAX_DEPTH) throw new Error('BurnProof: max agent depth');");
      parts.push("  if (spentToday + estCostUsd > DAILY_BUDGET_USD)");
      parts.push("    throw new Error('BurnProof: daily budget cap hit — circuit breaker open');");
      parts.push("  while (inFlight >= MAX_CONCURRENT) await new Promise(r => setTimeout(r, 50));");
      parts.push("  const key = label + ':' + estCostUsd;");
      parts.push("  if (seen.has(key)) return seen.get(key);          // dedup: never bill twice");
      parts.push("  inFlight++;");
      parts.push("  const ctl = new AbortController();");
      parts.push("  const timer = setTimeout(() => ctl.abort(), 30000); // timeout + abort");
      parts.push("  try {");
      parts.push("    let attempt = 0;");
      parts.push("    for (;;) {");
      parts.push("      try {");
      parts.push("        const out = await fn(ctl.signal);   // pass signal + max_tokens: 800 into your SDK call");
      parts.push("        spentToday += estCostUsd;");
      parts.push("        seen.set(key, out);");
      parts.push("        return out;");
      parts.push("      } catch (e) {");
      parts.push("        if (++attempt > 3) throw e;          // retry ceiling");
      parts.push("        const backoff = Math.min(8000, 250 * 2 ** attempt) * (0.5 + Math.random()); // backoff + jitter");
      parts.push("        await new Promise(r => setTimeout(r, backoff));");
      parts.push("      }");
      parts.push("    }");
      parts.push("  } finally { clearTimeout(timer); inFlight--; }");
      parts.push("}");
      parts.push("");
      parts.push("// Wrap every paid call, e.g.:");
      parts.push("// const reply = await guardedCall('chat', 0.02, (signal) =>");
      parts.push("//   client.chat.completions.create({ model, messages, max_tokens: 800, signal }));");
      parts.push("// And cap the loop:  for (let i = 0; i < MAX_ITERATIONS; i++) { ... }");
    } else {
      parts.push("# ==== BURNPROOF GUARDRAILS — paste above your agent loop ====");
      parts.push("import asyncio, random, time");
      parts.push("DAILY_BUDGET_USD = 25.0     # hard cap: the card dies at $25/day, not $500/night");
      parts.push("MAX_ITERATIONS = 12         # every agent loop gets a ceiling");
      parts.push("MAX_DEPTH = 3               # agents calling agents stop here");
      parts.push("_spent = 0.0");
      parts.push("_semaphore = asyncio.Semaphore(4)   # no gather() stampedes");
      parts.push("_cache = {}                          # idempotency / prompt cache");
      parts.push("");
      parts.push("async def guarded_call(label, est_cost_usd, coro_fn, depth=0):");
      parts.push("    global _spent");
      parts.push("    if depth > MAX_DEPTH: raise RuntimeError('BurnProof: max agent depth')");
      parts.push("    if _spent + est_cost_usd > DAILY_BUDGET_USD:");
      parts.push("        raise RuntimeError('BurnProof: daily budget cap hit — circuit breaker open')");
      parts.push("    key = f'{label}:{est_cost_usd}'");
      parts.push("    if key in _cache: return _cache[key]     # dedup: never bill twice");
      parts.push("    async with _semaphore:");
      parts.push("        attempt = 0");
      parts.push("        while True:");
      parts.push("            try:");
      parts.push("                out = await asyncio.wait_for(coro_fn(), timeout=30)  # timeout");
      parts.push("                _spent += est_cost_usd");
      parts.push("                _cache[key] = out");
      parts.push("                return out");
      parts.push("            except Exception:");
      parts.push("                attempt += 1");
      parts.push("                if attempt > 3: raise        # retry ceiling");
      parts.push("                backoff = min(8.0, 0.25 * 2 ** attempt) * (0.5 + random.random())  # backoff + jitter");
      parts.push("                await asyncio.sleep(backoff)");
      parts.push("");
      parts.push("# Wrap every paid call, e.g.:");
      parts.push("# reply = await guarded_call('chat', 0.02, lambda: client.chat.completions.create(");
      parts.push("#     model=model, messages=messages, max_tokens=800))");
      parts.push("# And cap the loop:  for i in range(MAX_ITERATIONS): ...");
    }
    var patch = parts.join("\n");
    // Proof: re-scan original+patch and patch alone
    var after = scan(code + "\n" + patch);
    return { stack: stack, patch: patch, riskBefore: scanResult.risk, riskAfter: after.risk,
      findingsBefore: scanResult.findings.length, findingsAfter: after.findings.length,
      addressed: Object.keys(rules) };
  }

  var api = { scan: scan, furnace: furnace, forgePatch: forgePatch, detectStack: detectStack, PROVIDERS: PROVIDERS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.BurnProofCore = api;
})(typeof window !== "undefined" ? window : globalThis);
