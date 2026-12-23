# PREFLIGHT — isi semua. Isian path harus ada di disk. Pisahkan banyak path dengan koma.
ENTRI: BURNPROOF — AI bill auditor (rebuild totalitas 23 Des)
ARENA: Nebius AI Builder Hackathon
ARENA_URL: https://nebiusaibuilderhackathon.devpost.com/
JENIS_LOMBA: JURI
PERINGKAT_DARI:   (DEV kalau juara = skor papan sekarang; LIVE kalau juara = balapan/data masa depan)

## GERBANG BUILD — wajib lulus sebelum satu baris kode
ATM_DOSSIER: ~/workspace/makefun-mission/atm/ATM_DOSSIER.md
ATM_SECTION: DEVPOST BARU 23 DES 2026 — SAPUAN NEBIUS/TWILIO/DEVELOPERWEEK (pemburu totalitas liar)
TOP5_DIBEDAH:     (5 nama peringkat 1-5, pisah koma)
HERMES_RISET:     (path hasil di ~/workspace/hermes/research/)
ASET_DIPAKAI:     (path aset gudang yang dipakai; atau TIDAK_ADA: alasan)
POLA_DITIRU: Angka bukti kalimat pertama + refuse-first guardrail + verifikasi mesin sesudah model (Veil/AgentKernel/Gatekeeper), menyerang tagihan AI sendiri
ARAH_SKOR:        (TINGGI kalau skor besar = menang, RENDAH kalau kecil = menang)
SKOR_PERINGKAT5:  (angka skor peringkat 5 di papan SAAT INI; lomba JURI tulis N/A)

## GERBANG SUBMIT — wajib lulus sebelum kirim
EVALUATE_PY:      (path evaluate.py entri — salinan template ~/workspace/gerbang/templates/ yang disesuaikan scorer resmi; wajib sejak 9 Des 2026, perintah Mad)
BENCHMARK_LOG:    (path log benchmark: skor v1 BASELINE vs final, minimal 5 siklus iterasi tercatat; wajib sejak 9 Des 2026, perintah Mad)
OPENCLAUDE_LOG:   (path log run oc.sh)
HARNESS2_LOG:     (path log satu putaran perapian harness2 — wajib sejak 6 Des 2026, perintah Mad)
OPTUNA_STUDY:     (path study/hasil tuning; N/A hanya untuk lomba JURI)
SKOR_TIRUAN:      (angka dari grader/simulator resmi)
SKOR_FINAL:       (angka dari grader resmi; harus mengalahkan SKOR_TIRUAN DAN SKOR_PERINGKAT5)
LUAR_DEV_LOG:     (path log uji di data LUAR jendela dev/tuning; N/A hanya untuk lomba JURI)
LUAR_DEV_TIRUAN:  (skor tiruan di data luar dev)
LUAR_DEV_FINAL:   (skor final di data luar dev; harus mengalahkan LUAR_DEV_TIRUAN)
LUAR_DEV_TOP5:    (khusus LIVE: skor bot peringkat 1-5 yang diunduh, diuji di data luar dev yang sama — ambil yang ke-5 terbaik; N/A kalau tidak bisa diunduh)
RUBRIK_REVIEW:    (path file rubrik; tiap kriteria ditulis "Nama: N/10")
BUKTI_VISUAL:     (path screenshot/video hasil yang dilihat)

## PLATFORM DEVPOST — hanya untuk entri Devpost (gerbang: preflight.sh <folder> build|submit --platform devpost)
PLAN: ~/workspace/devpost-baru-20261223/burnproof/PLAN.md
DEMO_URL:         (tautan demo live / Try-it-out; gerbang submit memverifikasi HTTP 200)
VIDEO_URL:        (tautan video demo YouTube; gerbang submit memverifikasi status PUBLIK via oEmbed)
AUDIT_KLAIM:      (path AUDIT_KLAIM.md; wajib memuat baris "KLAIM_PALSU: 0")
SIKLUS:           (jumlah siklus finalisasi terpakai; wajib ≤ 3)
(RUBRIK_REVIEW di atas dipakai juga: 5 kriteria Devpost — Teknis, Desain, Dampak, Inovasi, Presentasi — semua ≥ 8/10)

## PLATFORM KAGGLE — hanya untuk entri Kaggle (gerbang: preflight.sh <folder> build|submit --platform kaggle)
PAPAN:            ~/workspace/PAPAN_ENTRI.md
KAGGLE_NAMA:      (nama entri persis seperti penanda KAGGLE_AKTIF_TUNGGAL di papan)
EKSPERIMEN_LOG:   (path log eksperimen terukur: skor CV/LB riil per siklus)
SUMBER_SKOR:      LB_RIIL (wajib; skor sintetis tidak diterima gerbang submit)
SKOR_BASELINE:    (skor baseline/starter komunitas resmi)
SKOR_AKHIR:       (skor LB riil terbaik; wajib > SKOR_BASELINE untuk final submit)
SIKLUS:           (jumlah siklus eksperimen terpakai; wajib ≤ 10)
AUDIT_LEAKAGE:    (path AUDIT_LEAKAGE.md; wajib memuat baris "LEAKAGE: 0")

## BLOCKER
(biarkan kosong kalau tidak ada. Kalau ada: alat apa, error apa, kapan dilapor ke Mad)
