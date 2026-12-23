(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var EXAMPLES = {
    runaway: [
      "// support agent — 'temporary' loop from March",
      "const api_key = 'sk-abcdefghijklmnopqrstuvwxyz0123456789';",
      "async function retry(fn){ try{ return await fn(); }catch(e){ return retry(fn); } }",
      "while (true) {",
      "  const plan = await openai.chat.completions.create({ model:'gpt-4o', messages });",
      "  const subs = await Promise.all(plan.tasks.map(t =>",
      "    anthropic.messages.create({ model:'claude-sonnet-4', messages:[t] })));",
      "  await agent.run(subs);",
      "}"
    ].join("\n"),
    mixed: [
      "const budget = 40; // daily cap exists",
      "for (let i = 0; i < 20; i++) {",
      "  const r = await fetch('https://api.tokenfactory.nebius.com/v1/chat/completions', {",
      "    method:'POST', body: JSON.stringify({ model:'nemotron', messages, stream:true }) });",
      "  if (r.done) break;",
      "}"
    ].join("\n"),
    safe: [
      "const MAX_ITERATIONS = 8, DAILY_BUDGET_USD = 25;",
      "const semaphore = new Semaphore(4); const cache = new Map();",
      "for (let i = 0; i < MAX_ITERATIONS; i++) {",
      "  const ctl = new AbortController();",
      "  const r = await guardedCall('chat', 0.02, (signal) =>",
      "    client.chat.completions.create({ model:'gpt-4o', messages, max_tokens:800, signal }));",
      "  if (r.done) break;",
      "}"
    ].join("\n"),
    nopaid: [
      "function invoiceTotal(items){ return items.reduce((s,x)=>s+x.price,0); }",
      "console.log(invoiceTotal([{price:3},{price:4}]));"
    ].join("\n")
  };
  var lastScan = null;

  function money(v) { return "$" + v.toLocaleString("en-US", { maximumFractionDigits: v < 100 ? 2 : 0 }); }

  function renderScan() {
    var code = $("code").value;
    var s = BurnProofCore.scan(code); lastScan = s;
    var v = $("verdict");
    if (s.verdict === "REFUSED") {
      v.className = "verdict refused";
      v.textContent = "⛔ REFUSED — " + s.refusal;
    } else {
      v.className = "verdict " + (s.risk >= 75 ? "crit" : s.risk >= 45 ? "high" : "ok");
      v.textContent = s.verdict + " · risk " + s.risk + "/100 · " + s.paidCalls.length +
        " paid call site(s): " + s.paidCalls.map(function (c) { return c.provider + " L" + c.line; }).join(", ");
    }
    $("guards").innerHTML = ["budget", "semaphore", "abort", "idempotent"].map(function (g) {
      return '<span class="' + (s.guards[g] ? "on" : "off") + '">' + (s.guards[g] ? "✓ " : "✗ NO ") + g + " guard</span>";
    }).join("");
    $("findings").innerHTML = s.findings.map(function (f) {
      return '<div class="finding"><span class="sev">' + f.severity + '</span><b>L' + f.line + " · " + f.title +
        "</b><code>" + f.excerpt.replace(/</g, "&lt;") + "</code>" + f.detail +
        '<div class="fix">Fix: ' + f.fix + "</div></div>";
    }).join("") || (s.verdict === "REFUSED" ? "" : "<p>No findings. This is what guarded looks like.</p>");
    // line heat gutter
    var heat = {};
    s.findings.forEach(function (f) { heat[f.line] = Math.max(heat[f.line] || 0, f.severity); });
    var n = code.split("\n").length, html = "";
    for (var i = 1; i <= n; i++) {
      var sev = heat[i] || 0;
      html += '<i style="background:' + (sev >= 75 ? "#ff3d00" : sev >= 45 ? "#ff7a1a" : sev > 0 ? "#8a5a10" : "#2a1a0c") + '"></i>';
    }
    $("heat").innerHTML = html;
    return s;
  }

  function renderFurnace() {
    var o = { callsPerMinute: +$("cpm").value, costPerCall: +$("cost").value / 100,
      hoursUnnoticed: +$("hours").value, cardLimit: +$("card").value, guarded: $("guarded").checked };
    $("vCpm").textContent = o.callsPerMinute; $("vCost").textContent = o.costPerCall.toFixed(2);
    $("vHours").textContent = o.hoursUnnoticed; $("vCard").textContent = o.cardLimit;
    var f = BurnProofCore.furnace(o);
    $("furnaceStats").innerHTML =
      "<div><b>" + money(f.p50) + "</b><small>median night (P50)</small></div>" +
      "<div><b>" + money(f.p95) + "</b><small>bad night (P95)</small></div>" +
      "<div><b>" + money(f.p99) + "</b><small>catastrophe (P99)</small></div>" +
      "<div><b>" + (isFinite(f.bankruptP50Hours) ? f.bankruptP50Hours.toFixed(1) + " h" : "never") +
      "</b><small>until card limit dies (P50)</small></div>";
    var c = $("furnaceChart"), ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    var maxB = Math.max.apply(null, f.buckets), bw = c.width / f.buckets.length;
    f.buckets.forEach(function (b, i) {
      var h = (b / maxB) * (c.height - 50);
      var grad = ctx.createLinearGradient(0, c.height - h, 0, c.height);
      grad.addColorStop(0, "#ff3d00"); grad.addColorStop(1, "#ffb347");
      ctx.fillStyle = o.guarded ? "#2e7d46" : grad;
      ctx.fillRect(i * bw + 2, c.height - 30 - h, bw - 4, h);
    });
    ctx.fillStyle = "#c9a37e"; ctx.font = "15px monospace";
    ctx.fillText("distribution of 10,000 nights →   $0", 10, c.height - 8);
    var label = "P99 " + money(f.p99);
    ctx.fillText(label, c.width - ctx.measureText(label).width - 10, c.height - 8);
  }

  document.querySelectorAll("[data-ex]").forEach(function (b) {
    b.onclick = function () { $("code").value = EXAMPLES[b.dataset.ex]; renderScan(); };
  });
  $("scanBtn").onclick = renderScan;
  $("fileIn").onchange = function (e) {
    var file = e.target.files[0]; if (!file) return;
    file.text().then(function (t) { $("code").value = t; renderScan(); });
  };
  ["cpm", "cost", "hours", "card", "guarded"].forEach(function (id) { $(id).oninput = renderFurnace; });
  $("forgeBtn").onclick = function () {
    if (!lastScan) renderScan();
    var p = BurnProofCore.forgePatch($("code").value, lastScan);
    $("patch").textContent = p.patch;
    $("patchMeta").innerHTML =
      "<div><b>" + p.riskBefore + " → " + p.riskAfter + "</b><small>risk after re-scan (honest: original call must still be wrapped)</small></div>" +
      "<div><b>" + p.stack + "</b><small>detected stack</small></div>" +
      "<div><b>" + p.findingsBefore + " → " + p.findingsAfter + "</b><small>findings before → after</small></div>";
  };
  $("copyPatch").onclick = function () { navigator.clipboard && navigator.clipboard.writeText($("patch").textContent); };

  $("code").value = EXAMPLES.runaway;
  renderScan(); renderFurnace();
  if (location.hash === "#forge") $("forgeBtn").click();
})();
