# BENCHMARK LOG — BURNPROOF (evaluate.py, scorer label + edge ekstrem)
BASELINE v1: 15/16 (93,8%) — import-only salah terdeteksi panggilan berbayar.
Siklus 2: garis import/constructor dikecualikan dari paidCalls -> 16/16.
Siklus 3: konstanta MAX_ITERATIONS seberkas menurunkan uncapped-loop -> patch re-scan jujur.
Siklus 4: kasus lebih keras ditambah (capped-while, gemini-py) -> 18/18.
Siklus 5: kalibrasi saturasi risiko (divisor 160->130) + regex guard diperlebar
(DAILY_BUDGET_USD terbaca) -> 18/18 (100%), furnace P50 $783 P95 $4.122,
guarded P95 $25, patch 89->48, cold-start <2 dtk.
