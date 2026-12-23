#!/usr/bin/env python3
"""BURNPROOF local benchmark — adapted from ~/workspace/gerbang/templates/eval_coding.py.
Scorer = labelled snippet suite (detection F1-style checks + refusal + furnace
sanity + patch re-scan drop), run against the real core.js via Node.
Extreme/edge inputs included per SOUL rule 10 (Coding/Repo)."""
import json, subprocess, sys, time, pathlib
HERE = pathlib.Path(__file__).parent

CASES = [
 # (name, code, expect_rules_subset, expect_refused)
 ("runaway-js", "while (true) {\n const r = await openai.chat.completions.create({model:'gpt-4o',messages});\n agent.run(r);\n}", ["uncapped-loop","no-budget-guard"], False),
 ("safe-js", "const MAX_ITERATIONS=8; const budget=25;\nfor(let i=0;i<MAX_ITERATIONS;i++){ await guardedCall('c',0.02,()=>client.chat.completions.create({model:'gpt-4o',messages,max_tokens:800})); }", [], False),
 ("secret", "const api_key = 'sk-abcdefghijklmnopqrstuvwxyz0123456789';\nawait openai.chat.completions.create({model:'gpt-4o',messages,max_tokens:100});", ["secret-in-code"], False),
 ("fanout", "const out = await Promise.all(items.map(x=>openai.chat.completions.create({model:'gpt-4o',messages,max_tokens:200})));", ["fanout-no-semaphore"], False),
 ("retry-naked", "async function retry(fn){ try{return await fn()}catch(e){ return retry(fn)} }\nawait anthropic.messages.create({model:'claude-sonnet-4',messages,max_tokens:500});", ["retry-no-backoff"], False),
 ("python-runaway", "while True:\n    r = client.chat.completions.create(model='gpt-4o', messages=msgs)\n    run_agent(r)", ["uncapped-loop","no-budget-guard"], False),
 ("no-paid-refuse", "function add(a,b){return a+b}\nconsole.log(add(1,2));", [], True),
 ("empty-refuse", "", [], True),
 ("import-only-refuse", "import OpenAI from 'openai';\nconst client = new OpenAI();", [], True),
 ("stream-naked", "const s = await openai.chat.completions.create({model:'gpt-4o',messages,stream:true,max_tokens:900});", ["stream-no-abort"], False),
 ("nebius-guarded", "const budget=10; const r = await fetch('https://api.tokenfactory.nebius.com/v1/chat/completions',{method:'POST',body:JSON.stringify({model:'nemotron',messages,max_tokens:600})});", [], False),
 ("capped-while", "const MAX_ITERATIONS=10; let i=0; while(true){ if(++i>MAX_ITERATIONS) break; await openai.chat.completions.create({model:'gpt-4o',messages,max_tokens:300}); }", [], False),
 ("gemini-py", "import google.generativeai as genai\nmodel=genai.GenerativeModel('gemini-2.0-flash')\nwhile True:\n    print(model.generate_content(prompt))", ["uncapped-loop"], False),
 ("huge-input", "const x=1;\n"*20000 + "await openai.chat.completions.create({model:'gpt-4o',messages});", ["no-budget-guard"], False),
]

JS = r"""
const core=require(process.argv[1]); const cases=JSON.parse(require('fs').readFileSync(0,'utf8'));
const out=cases.map(c=>{const s=core.scan(c.code);return{name:c.name,rules:[...new Set(s.findings.map(f=>f.rule))],refused:s.verdict==='REFUSED',risk:s.risk,paid:s.paidCalls.length};});
const f=core.furnace({}); const fg=core.furnace({guarded:true});
const run=cases[0].code; const patch=core.forgePatch(run, core.scan(run));
console.log(JSON.stringify({out,furnace:{p50:f.p50,p95:f.p95,bankrupt:f.bankruptP50Hours},guardedP95:fg.p95,patch:{before:patch.riskBefore,after:patch.riskAfter,stack:patch.stack}}));
"""

def main():
    payload = json.dumps([{"name": n, "code": c} for n, c, _, _ in CASES])
    t0 = time.perf_counter()
    r = subprocess.run(["node", "-e", JS, str(HERE / "core.js")], input=payload,
                       capture_output=True, text=True, timeout=60)
    dt = (time.perf_counter() - t0) * 1000
    if r.returncode != 0:
        print("NODE FAIL", r.stderr[-500:]); return 1
    data = json.loads(r.stdout)
    passed = 0
    for (name, code, expect, refused), got in zip(CASES, data["out"]):
        ok = all(e in got["rules"] for e in expect) and got["refused"] == refused
        if name in ("safe-js", "nebius-guarded"):
            ok = ok and (got["risk"] is not None and got["risk"] < 45)
        print(f"[{'PASS' if ok else 'FAIL'}] {name}: rules={got['rules']} risk={got['risk']} refused={got['refused']}")
        passed += ok
    f = data["furnace"]
    checks = [("furnace p95>p50>0", f["p95"] > f["p50"] > 0),
              ("guarded p95 capped <=25", data["guardedP95"] <= 25.01),
              ("patch risk drops", data["patch"]["after"] < data["patch"]["before"]),
              ("cold-start <2000ms", dt < 2000)]
    for name, ok in checks:
        print(f"[{'PASS' if ok else 'FAIL'}] {name}"); passed += ok
    total = len(CASES) + len(checks)
    print(f"\nFurnace unguarded P50=${f['p50']:.2f} P95=${f['p95']:.2f} card-death P50={f['bankrupt']:.1f}h | guarded P95=${data['guardedP95']:.2f}")
    print(f"Patch re-scan risk {data['patch']['before']} -> {data['patch']['after']}")
    print(f"Pass Rate: {passed}/{total} ({passed/total*100:.1f}%) in {dt:.0f}ms")
    return 0 if passed == total else 1

if __name__ == "__main__":
    sys.exit(main())
