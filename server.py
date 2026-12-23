#!/usr/bin/env python3
"""BURNPROOF server: static demo + Nebius Token Factory explanation layer.

The deterministic scanner/furnace/patch engine runs in the browser (core.js).
This server only adds the model layer: Nemotron via Nebius Token Factory
explains findings in plain language. Guardrail: the model's reply is shown
labelled as explanation; it can never change a score. Without
NEBIUS_API_KEY the server says so honestly (mode=deterministic) instead of
faking an AI answer.

Run:  NEBIUS_API_KEY=... python3 server.py   (key from Nebius Builder Program)
"""
import json, os, urllib.request
from http.server import SimpleHTTPRequestHandler, HTTPServer

NEBIUS_URL = os.environ.get("NEBIUS_BASE_URL", "https://api.tokenfactory.nebius.com/v1")
NEBIUS_MODEL = os.environ.get("NEBIUS_MODEL", "nvidia/nemotron-3-ultra-550b-a55b")
KEY = os.environ.get("NEBIUS_API_KEY", "")


class H(SimpleHTTPRequestHandler):
    def _json(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/api/mode":
            return self._json(200, {"mode": "nebius-live" if KEY else "deterministic",
                                    "model": NEBIUS_MODEL if KEY else None,
                                    "note": "scores are always deterministic; model only explains"})
        return super().do_GET()

    def do_POST(self):
        if self.path != "/api/explain":
            return self._json(404, {"error": "not found"})
        if not KEY:
            return self._json(200, {"mode": "deterministic",
                "explanation": "No Nebius key configured on this deployment, so no model "
                               "explanation is generated. The findings and scores above are "
                               "complete without it — that is the point of BurnProof."})
        try:
            data = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))))
            findings = data.get("findings", [])[:8]
            prompt = ("Explain these AI-billing risk findings to a developer in 5 short "
                      "sentences. Do not invent numbers. Findings: " + json.dumps(findings))
            req = urllib.request.Request(
                NEBIUS_URL + "/chat/completions",
                data=json.dumps({"model": NEBIUS_MODEL, "max_tokens": 400,
                                 "messages": [{"role": "user", "content": prompt}]}).encode(),
                headers={"Authorization": "Bearer " + KEY, "Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=30) as r:
                out = json.loads(r.read())
            return self._json(200, {"mode": "nebius-live", "model": NEBIUS_MODEL,
                                    "explanation": out["choices"][0]["message"]["content"]})
        except Exception as e:  # honest failure, never a fabricated explanation
            return self._json(200, {"mode": "deterministic",
                                    "explanation": f"Nebius call failed ({type(e).__name__}); "
                                                   "deterministic findings stand on their own."})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8000"))
    print(f"BURNPROOF on :{port} mode={'nebius-live' if KEY else 'deterministic'}")
    HTTPServer(("0.0.0.0", port), H).serve_forever()
