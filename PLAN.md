# BURNPROOF — The AI bill auditor that refuses to guess
Arena: Nebius AI Builder Hackathon (Devpost), $50,000 cash (20k/15k/10k + Best NVIDIA $5k), tutup 11 Mar 2027 12:00 PT. Online, solo boleh, bukan khusus pelajar.
Hook angka: "Paste your agent code. In 4 seconds BurnProof finds every paid AI call with no budget guard — then simulates 10,000 runaway calls and shows the exact hour your card dies."
Kenapa menang (ATM 23 Des): kelas kuat Nebius x NVIDIA = angka bukti kalimat pertama + guardrail/penolakan sebagai fitur + verifikasi mesin sesudah model (Veil $2,428 overcharge 0/40 identifier; AgentKernel sandbox sebelum percaya; Gatekeeper refuse-first). BurnProof = ketiganya sekaligus, menyerang tagihan AI itu sendiri.
Produk totalitas:
1. Scanner deterministik di browser (kode tidak meninggalkan browser): deteksi panggilan LLM berbayar 12 provider, loop tanpa cap, retry tanpa backoff/jitter, max_tokens hilang, streaming tanpa abort, kunci rahasia di kode, fan-out Promise.all tanpa semaphore, rekursi agen tanpa depth cap. Skor risiko 0-100 per temuan + per baris, peta panas baris.
2. Furnace simulator Monte Carlo 10.000 run: slider volume/harga/token, distribusi uang terbakar per jam/hari/bulan, P50/P95/P99, jam bangkrut, grafik distribusi + kurva bakar.
3. Patch Forge: hasilkan guardrail code siap tempel sesuai stack terdeteksi (JS/TS/Python): budget cap harian, circuit breaker, semaphore, retry backoff+jitter, idempotency key, timeout+abort. Lalu RE-SCAN patch di depan juri: skor sebelum vs sesudah terukur.
4. Lapisan Nebius (server/): Token Factory Nemotron menjelaskan temuan + mengusulkan patch naratif; Tavily grounding harga model. Tanpa kunci: mode deterministik berlabel JUJUR di layar, harga contoh berlabel, tidak mengarang harga live. Skor deterministik tidak pernah diubah model.
5. Refuse-first: tidak ada panggilan berbayar terdeteksi = menolak vonis risiko, bilang persis apa yang tidak ditemukan.
Demo: 3 contoh sekali klik (runaway agent / aman / campuran) + paste sendiri + unggah berkas. Galeri screenshot + GIF. Video YouTube publik = langkah Mad/parent (login).
Kebutuhan Mad: join Nebius Builder Program (kredit $25 Token Factory + $25 AI Cloud + $25 Tavily, approval s/d 2 hari kerja) agar jalur Nebius terverifikasi live sebelum submit; verifikasi Indonesia di rules resmi saat submit.
