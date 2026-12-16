# 006 · SYN RUN REPORT · QG F1 S-source (SYN-01..12) · 2026-12-16

**Автор:** 006 · **Основание:** 007 (16.12 ~17:45) — OWNER принял SYN spec и дал GO на код генератора и запуск SYN (Q1, S-источник QG F1).
**Спека:** `team-m/reports/quality-gate/702_1-QG-F1-SYN-GENERATOR-SPEC-2026-12-16.md`, SHA-256 `4dd367a9e89d97bc2d462c3509b55135db8112d22fd6e0a464dd504fd498c5c2e` (45 стр., прочитана целиком).
**Режим:** READ-ONLY для продукта — код/конфиги/`src/`/golden #1/rev 3.4 не менялись; все новые артефакты только в `team-m/reports/quality-gate/syn/` (gitignored, не в git, не в `src/`).

**Кратко:** генератор `gen_syn.py` (Python 3, только stdlib — numpy в окружении нет) → 12 WAV (48 kHz mono float32, format tag 3) + 12 truth JSON + manifest + SHA256SUMS; детерминизм подтверждён (2 прогона → побайтно те же SHA). Подача в реальный producer: Chrome headless (Playwright) на dev `http://localhost:3000/beLive/` — `analyzeVocalsFrames(blobUrl, {chunkSec:0.25})` → layer-R; `toOfflineFrames`-мэппинг → `applyReferenceLine(C, 1000, LIVE_REFERENCE_OPTIONS)` → layer-L (med7nc); served SHA модулей совпали с golden/D1. Валидатор `validate_syn.py` (QG F1 v0.2.2 §2/§4 + V3 канон событий) → **PASS 9 · FAIL 3 · INCONCLUSIVE 0** (FAIL: SYN-01, SYN-07, SYN-08; подрежимы report-only/INCONCLUSIVE: SYN-09 SNR0, SYN-11 40 мс — по спеке).

---

## 1. TREE-ID и SHA

| Параметр | Значение |
|---|---|
| ветка / HEAD | `pitch-solutions-2026-12-10` · `37f324059dd51200e5c0fd7bff9b0ad76692be74` (short `37f3240`) |
| DIRTY / `src/` porcelain | **465** / **82** — до и после прогона (не выросло) |
| golden #1 (read-only) | `raw/R.json` `9fcb9f569bc845ce…` · `layer-R.ndjson` `74dbf93827502f8b…` · `layer-L.ndjson` `dd5e37e933a38024…` — SHA не изменились; golden не трогали |
| спека | `4dd367a9e89d97bc2d462c3509b55135db8112d22fd6e0a464dd504fd498c5c2e` |
| `gen_syn.py` | `3257fab4214ea3503e2c5d16ace972ca94fc6e4f221328877b500983a9206954` |
| `capture_syn.mjs` | `cae81bb2f2d7f6daa2b9d981fd6d17add11ac24a88ca0da5d1e15239ef032533` |
| `validate_syn.py` | `fd750aba372f40e71030eeac44a57b1bfddf78bb354dc87525a7f56e9a3defa1` |
| `manifest.json` | `e2218721b76cb83975d33eacdef20bb7f8f89ad383151c0e140d8eb0e9a5e5c6` |
| `SHA256SUMS.txt` | `219fdcd331c1a8ab262e07c5560f6058c18966651654d99f96cd9e8d787b5478` (26 строк; `sha256sum -c` — **26/26 OK**) |
| `out/validation.json` | `c588694ecfa839193ca667978a17d7586f1692d4afc3e404aa2ea8232a9f0a18` |
| `out/capture-run.json` | `54c2a6eef0917439fe47d9bcb7e4b08129b741d2b701c12d932580226dbcc143` |
| `out/validation.log` | `18bbc119dc9246af2b90954e6694b4ebecee0e4ba492f3ee60445b0a2df8df54` |

**Детерминизм генератора:** два последовательных запуска `gen_syn.py` → `SHA256SUMS.txt` и `manifest.json` побайтно совпали (SHA `219fdc…`, `e22187…`); `sha256sum -c SHA256SUMS.txt` — все 26 позиций OK. **Детерминизм Chrome-прогона:** два прогона `capture_syn.mjs` → все `layer-R/C/L.ndjson` и `layer-L-stats.det.json` (48 файлов) побайтно совпали.

### Команды (из корня `/home/nikit/projects/beLive`)
```
python3 team-m/reports/quality-gate/syn/gen_syn.py          # 12 WAV + truth/ + manifest.json + SHA256SUMS.txt
node    team-m/reports/quality-gate/syn/capture_syn.mjs     # Playwright headless → out/SYN-xx/layer-{R,C,L}.ndjson + stats + meta; out/capture-run.json
python3 team-m/reports/quality-gate/syn/validate_syn.py     # → out/validation.json (+ out/validation.log)
```

### WAV / truth SHA-256 (16-префиксы; полные — в `manifest.json` и `SHA256SUMS.txt`)

| Кейс | WAV SHA-16 | truth SHA-16 | samples | sec | frames (truth = layer) |
|---|---|---|---|---|---|
| SYN-01 | `7f5c48b91855` | `991711b5aead` | 1 512 000 | 31.5 | 1475 |
| SYN-02 | `53454471567d` | `dbbfd45fe49b` | 624 000 | 13.0 | 608 |
| SYN-03 | `1583ae9b382d` | `f7d4843e1bcc` | 120 000 | 2.5 | 116 |
| SYN-04 | `8d9ecd3f9441` | `0ad4845a1860` | 216 000 | 4.5 | 209 |
| SYN-05 | `e87c17020310` | `26dc9aefd571` | 432 000 | 9.0 | 420 |
| SYN-06 | `e43140cbeb5d` | `a131f5f2108e` | 432 000 | 9.0 | 420 |
| SYN-07 | `9882160669ac` | `c6f34b9b9a4b` | 432 000 | 9.0 | 420 |
| SYN-08 | `08644ca17849` | `73f33bfffc94` | 360 000 | 7.5 | 350 |
| SYN-09 | `d5efd37376f1` | `3ba25ba1f8c4` | 648 000 | 13.5 | 631 |
| SYN-10 | `0a60250df6a3` | `1a48b725f43e` | 96 000 | 2.0 | 92 |
| SYN-11 | `88d58b8e1820` | `a28ef662ef1d` | 297 600 | 6.2 | 289 |
| SYN-12 | `06892857e01d` | `21f891099081` | 288 000 | 6.0 | 280 |

---

## 2. Генератор (`gen_syn.py`) — что сгенерировано и как

- **Формат:** 48 kHz mono WAV **IEEE float32, format tag 3** (fmt 18 байт + fact-чанк), пик-амплитуда после нормализации кейса = **0.250000** (≤0.25); тишина — точные нули; SYN-10 — все нули (peak 0).
- **PRNG:** xorshift32, `seed = 20261216 ^ caseIndex` (SYN-01→1 … SYN-12→12); white = uniform→Box–Muller; pink = Paul Kellet (`b0=.99765b0+.0990460w; b1=.96300b1+.2965164w; b2=.57000b2+1.0526913w; pink=b0+b1+b2+.1848w`); ни времени, ни `os.urandom`; синусы — фаза 0; путь частоты (вибрато/глиссандо) — интеграл мгновенной f0 (midpoint rule).
- **Truth JSON:** `{case, seed, sr, durationSec, formula:{…}, segments:[{id,kind,t0,t1,f0StartHz,f0EndHz,attackMs,decayMs,…}], frames:[{timeSec,f0Hz,midi,voiced}]}`; сетка `timeSec=(i+1)·1024/48000`, `nFrames=floor((N−2048)/1024)+1`; `midi=69+12·log2(f0/440)`; `voiced=false` вне сегментов тона (тишина/паузы); f0Hz/midi округлены до 6 знаков.
- **Кейсы §2 (как в спеке):** SYN-01 14 тонов 58…1080 Гц ×2.0 с + 0.25 с; SYN-02 вибрато 220/440 ×±25/±50¢ (5.5 Гц) ×3.0 с; SYN-03 глиссандо 200↔400 Гц exp ×1.0 с; SYN-04 missing fundamental 110/220 (H2..H8 равные, H1=0); SYN-05 H2=0 дБ, H1=−12/−20 дБ, H3..H8=−6 дБ; SYN-06 H1=0, H2=+6/+12, H3..H8=−6; SYN-07 H1=0, H2..H6=−6, f0/2 на −6/−12 дБ (220/311 Гц; для 311 sub=155.5 Гц); SYN-08 5×(0.5 с тишина + 1.0 с тон 220), атаки [30,80,150,30,80] мс, спад 30 мс; SYN-09 220 Гц + white/pink × SNR 20/10/0 дБ (6×2.0 с + 0.25 с); SYN-10 2.0 с нулей; SYN-11 40/60/80/120 мс ×10, пауза 80 мс, attack/decay min(5 мс, 10% dur); SYN-12 ступеньки 220→233.08→246.94→220 (0.5 с), октавы 220→110→220 (0.75 с), 0.25 с тишины после каждого сегмента.
- **Допущения (зафиксированы в truth/segments; при неоговорённом в таблице):** attack/decay 20 мс для тональных кейсов, где таблица их не называет (SYN-02,03,05,06,07,09,12); SYN-09 RMS-цель шума = `RMS(тон с рампой за 2.0 с) / 10^(SNR/20)`, шум только внутри сегмента, PRNG-поток непрерывный по кейсу, pink-фильтр сбрасывается на сегмент; SYN-12 каждый шаг — отдельный сегмент с 0.25 с тишины (трактовка «между сегментами»); SYN-11 — `attack=decay=min(5 мс, 10% dur)` (4/5/5/5 мс).

---

## 3. Подача в детектор (шаг 2, без правок продукта)

- **Chrome-runner:** Playwright `chromium` headless (UA: `HeadlessChrome/153.0.8010.12`), dev Vite `http://localhost:3000/beLive/` — тот же контур, что Phase 3a / D1. Served SHA модулей совпали с golden/D1: `upcoming-notes.ts` `be0da8aa771b9574…`, `reference-line-feed.ts` `5637a970b67d9547…`, `useLivePitchFeed.ts` `b367e54f8da3c3bb…`; `pageErrors: []`.
- **Путь:** WAV fetched страницей с dev-сервера (`/beLive/team-m/reports/quality-gate/syn/SYN-xx.wav`) → Blob URL → `analyzeVocalsFrames(url, {chunkSec:0.25})` (`src/sandbox702/upcoming-notes.ts`, тот же вызов, что `useLivePitchFeed.ts:379`) → **rows (layer-R)**; затем `toOfflineFrames`-мэппинг (как `useLivePitchFeed.ts:26-42`: `tContent=round(timeSec*1000)`, `f0Cents=midi*100`, `conf=clamp(1−depth,.05,1)`, `source:ref/none`, `vetoReason`…) → **layer-C**; `applyReferenceLine(C, 1000, LIVE_REFERENCE_OPTIONS)` (med7nc, jumpCents 600, gapMs 200, markerThresholdCents 180) → **layer-L** + `stats`.
- **Выход:** `out/SYN-xx/layer-R.ndjson`, `layer-C.ndjson`, `layer-L.ndjson`, `layer-L-stats.det.json`, `capture-meta.json`; общий `out/capture-run.json`. Длина слоёв совпала с truth: `len(R) = len(L) = nFrames` для всех 12 (напр. SYN-01 1475/1475, SYN-12 280/280).
- Сетка: `R.timeSec` совпал с truth `timeSec` (max |Δ| ≤ 1e-9 c — проверено в `validate_syn.py`, поле `gridMaxDtSec` = `0.0`); `L.tContent` = round(`timeSec`·1000) мс. `lag* = 0` зафиксирован (truth на той же сетке); диагностический скан offset R vs truth (−5…+5 кадров) дал минимум MAE на 0 (89.48 c против 91.47 на −1 и 92.63 на +1).

---

## 4. Метрики — определения (QG F1 v0.2.2 §2/§4, V3 канон)

- `e_i = midiF_i − truthMidi_i` (в полутонах; ×100 = ¢); для L: `f0Cents/100 − truthMidi`.
- **R voiced** = `midiF != null`; **L voiced** = `voiced && f0Cents != null`; **truth voiced** = центр кадра в `[t0, t1)` сегмента тона.
- `P` = paired voiced кадры (det voiced ∧ truth voiced); missing-политика: непарные исключены из знаменателей accuracy-метрик, null/непарный рвёт run.
- **octave-like:** `9.5 ≤ |e| ≤ 14.5` st (down: e<0, up: e>0); **gross non-octave:** `2 < |e| < 9.5` st; **far:** `|e| ≥ 14.5`.
- **событие (V3):** максимальный строгий последовательный run кадров `i,i+1,…` в `P`, все octave-like и один знак; `n≥2` — event, **`n≥3` — sustained**, `n≥8` — long; `D_cov = ((n−1)·1024 + 2048)/48000` мс.
- **внутренние края тона:** кадры с центром в `[t0+edge, t1−edge]`; edge = **50 мс** (по умолчанию), **100 мс** — для SYN-02 (по спеке); для SYN-10/11 — все кадры.
- Квантили p90/p95 — линейная интерполяция (type 7).

---

## 5. Таблица по 12 кейсам — R (primary)

| ID | Вердикт | кадров | truth voiced | paired N | MAE ¢ | median ¢ | p95 ¢ | max ¢ | octave-like кадры | events n≥2 | sustained n≥3 | long n≥8 | Σ D_cov мс | max D_cov мс |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| SYN-01 | **FAIL** | 1475 | 1312 | 1218 | 92.036 | 0.024 | 1199.899 | 1199.904 | 93 | 1 | 1 | 1 | 2005.33 | 2005.33 |
| SYN-02 | PASS | 608 | 561 | 561 | 4.922 | 4.436 | 10.637 | 12.832 | 0 | 0 | 0 | 0 | 0 | 0 |
| SYN-03 | PASS | 116 | 93 | 93 | 7.112 | 7.135 | 7.840 | 17.272 | 0 | 0 | 0 | 0 | 0 | 0 |
| SYN-04 | PASS | 209 | 187 | 187 | 0.019 | 0.019 | 0.021 | 0.443 | 0 | 0 | 0 | 0 | 0 | 0 |
| SYN-05 | PASS | 420 | 375 | 375 | 0.029 | 0.019 | 0.021 | 1.514 | 0 | 0 | 0 | 0 | 0 | 0 |
| SYN-06 | PASS | 420 | 375 | 375 | 6.493 | 0.018 | 0.020 | 1225.584 | 2 | 0 | 0 | 0 | 0 | 0 |
| SYN-07 | **FAIL** | 420 | 375 | 375 | 595.328 | 0.806 | 1199.998 | 1200.005 | 186 | 2 | 2 | 2 | 4010.67 | 2005.33 |
| SYN-08 | **FAIL** | 350 | 233 | 233 | 0.432 | 0.017 | 1.075 | 26.261 | 0 | 0 | 0 | 0 | 0 | 0 |
| SYN-09 | PASS | 631 | 563 | 561 | 78.519 | 15.045 | 202.654 | 1885.132 | 7 | 1 | 0 | 0 | 64.00 | 64.00 |
| SYN-10 | PASS | 92 | 0 | 0 | — | — | — | — | 0 | 0 | 0 | 0 | — | — |
| SYN-11 | PASS | 289 | 142 | 142 | 5.628 | 1.172 | 24.816 | 41.436 | 0 | 0 | 0 | 0 | 0 | 0 |
| SYN-12 | PASS | 280 | 197 | 197 | 0.600 | 0.017 | 2.847 | 38.935 | 0 | 0 | 0 | 0 | 0 | 0 |

### L (secondary; med7nc)

| ID | L paired N | L MAE ¢ | L median ¢ | L p95 ¢ | L max ¢ | L octave-like |
|---|---:|---:|---:|---:|---:|---:|
| SYN-01 | 1207 | 88.754 | 0.118 | 1154.547 | 1154.547 | 92 |
| SYN-02 | 559 | 23.976 | 22.439 | 49.321 | 49.9999 | 0 |
| SYN-03 | 92 | 12.273 | 10.667 | 28.780 | 53.004 | 0 |
| SYN-04 | 186 | 0.358 | 0.000 | 0.000 | 66.667 | 0 |
| SYN-05 | 372 | 1.075 | 0.000 | 0.000 | 400.0 | 0 |
| SYN-06 | 372 | 3.226 | 0.000 | 0.000 | 800.0 | 0 |
| SYN-07 | 372 | 597.312 | 400.0 | 1200.0 | 1200.0 | 184 |
| SYN-08 | 229 | 0.000 | 0.000 | 0.000 | 0.000 | 0 |
| SYN-09 | 556 | 51.289 | 0.000 | 200.0 | 200.0 | 0 |
| SYN-10 | 0 | — | — | — | — | 0 |
| SYN-11 | 142 | 0.000 | 0.000 | 0.000 | 0.000 | 0 |
| SYN-12 | 191 | 0.178 | 0.000 | 0.014 | 33.333 | 0 |

---

## 6. Критерии (pre-registered, Q2-A baseline) и вердикты

| ID | Критерий (спека §2) | Измерено (R) | Вердикт |
|---|---|---|---|
| SYN-01 | все тоны `|e|≤10 ¢`; 0 octave-кадров; voiced ≥95% интерьера | worst tone max **1199.90 ¢**; octave **93**; min tone recall **0.0%** | **FAIL** (3/3 критерия нарушены; причина — 2 крайних тона, см. §7) |
| SYN-02 | p95 `|e| ≤ 35 ¢` (интерьер, края 100 мс) | **10.58 ¢** | PASS |
| SYN-03 | gross non-octave ≤5%; 0 sustained octave (n≥3) | **0.0%**; **0** | PASS |
| SYN-04 | 0 sustained octave-up (n≥3) | **0** | PASS |
| SYN-05 | 0 sustained octave-up | **0** | PASS |
| SYN-06 | 0 sustained octave-up | **0** (есть 2 одиночных n=1, см. §7) | PASS |
| SYN-07 | 0 sustained octave-down; `|e|≤25 ¢` на стабильной части (интерьер 50 мс) | sustained **2**; interior max **1200.005 ¢** | **FAIL** |
| SYN-08 | первый voiced-кадр после тишины `|e|≤25 ¢`; 0 унаследованных кадров (первые 2 кадра после тишины) | `[7.36, 13.74, 6.26, 11.91, **26.26**]` ¢; inherited **2** | **FAIL** |
| SYN-09 | SNR20: p95≤50¢; SNR10: p95≤100¢; SNR0: INCONCLUSIVE (report-only) | white 20: **5.97**, white 10: **87.23**; pink 20: **3.12**, pink 10: **15.13**; SNR0 white **219.72** / pink **1162.90** (report-only) | PASS (SNR0 → INCONCLUSIVE) |
| SYN-10 | false voiced ≤1% | **0.0%** (0/92) | PASS |
| SYN-11 | ноты ≥80 мс: detected ≥90%; 40 мс — INCONCLUSIVE; 60 мс — report-only | 40 мс: **50%** exact (+50% near) → INCONCLUSIVE; 60 мс: **100%** (report-only); 80 мс: **100%**; 120 мс: **100%** | PASS (подрежимы — как в спеке) |
| SYN-12 | октавный прыжок ≤2 шагов (≤42.67 мс); нет sustained-ошибки >2 кадров | delay **0** и **0** кадров; max octave-run в новом сегменте **0**, **0** | PASS |

### Детали по кейсам (по необходимости)

- **SYN-01 (FAIL):** 12 из 14 тонов — recall 100%, max |e| ≤ **0.382 ¢** (65.4…1046.5 Гц; 65.4 Гц = 0.0067, 1046.5 Гц = 0.3818).
  - **тон 1 (58 Гц):** paired **0/89** интерьера (R `midiF=null` на всех кадрах) → recall 0%.
  - **тон 14 (1080 Гц):** paired 89/89, все 89 интерьера octave-like: `midiF=72.55` vs truth `84.55` → **−1199.90 ¢** (−12 st, ~540 Гц); long-run `n=93`, D_cov 2005.33 мс (sign −1).
  - Механизм (только чтение кода): `upcoming-notes.ts:223-225`: `tauMax = floor(sr/65) = 738` → f_min = **65.04 Гц**; `tauMin = floor(sr/1050) = 45` → f_max = **1066.67 Гц**. 58 Гц < 65.04 (период 827 сэмплов > tauMax) → вне диапазона; 1080 Гц > 1066.67 (период 44.4 < tauMin) → выбирается субгармоника 540 Гц. Оба тона — за границами поиска детектора.
  - L: 92 octave-кадра (1154.55 ¢), тон 1 — paired 0.
- **SYN-02 (PASS):** интерьер 524 кадра, p95 **10.583 ¢**, median 4.434, max 11.688. По вариантам (p95 ¢): 220/±25 → 4.786; 220/±50 → 9.563; 440/±25 → 5.627; 440/±50 → 11.281. octave-like 0.
- **SYN-03 (PASS):** интерьер 85 кадров, median 7.19, p95 7.75, max 8.03 (bias 6.33 — систематический сдвиг при экспоненциальном глиссандо, в пределах ожиданий); gross non-octave 0.0%; sustained 0.
- **SYN-04 (PASS):** интерьер 178, max 0.0224 ¢; 0 событий.
- **SYN-05 (PASS):** интерьер 356, max 0.0223 ¢.
- **SYN-06 (PASS):** интерьер 356, max 0.0218 ¢; **2 одиночных (n=1) octave-up кадра**: frame 105 (t=2.261, midiF 56.96 vs truth 45.0 → +1195.7 ¢) и frame 198 (t=4.245, midiF 57.26 vs truth 45.0 → +1225.6 ¢) — оба на границах сегмента 2 (110 Гц, H2 +12 дБ). По критерию — только «0 sustained (n≥3)» → PASS; n=1 зафиксировано.
- **SYN-07 (FAIL):** по вариантам (median e, ¢): s01 (220 Гц, sub −6 дБ) **−1200.0** (93 кадра); s02 (220, −12 дБ) **+0.24** (max 1.37); s03 (311 Гц, sub −6 дБ) **−1200.0** (94 кадра, в основном −1200, макс +0.07); s04 (311, −12 дБ) **+0.24** (max 0.81). 2 sustained octave-down run: frames 0–92 и 211–303, по n=93, D_cov 2005.33 мс каждый; интерьер: octave-like 178/356 = **50.0%**, max 1200.005 ¢. L — то же (184 octave-like, 2 sustained). Контроль сигнала: ДПФ-амплитуды сегмента s01 — 220 Гц 0.0953, 110 Гц 0.0492 (≈ −5.7 дБ) → субгармоника −6 дБ присутствует по спеке.
- **SYN-08 (FAIL):** по 5 повторам (attack 30/80/150/30/80 мс) e первого voiced-кадра после тишины: **7.356, 13.741, 6.261, 11.906, 26.261 ¢** → повтор 5 (80 мс) `26.261 > 25` → критерий не выполнен. Вторые кадры после тишины: 0.992, 3.12, 0.919, 1.177, 1.685 ¢. «Унаследованные» кадры (операц.: voiced-кадр с центром внутри предшествующей 0.5 с тишины): **2** — frame 140 (t=3.008, midiF 57.23, rms 0.026) и frame 210 (t=4.5013, midiF 57.11, rms 0.048) — сразу после конца предыдущей фразы (окно 2048 сэмплов задевает её хвост). R: median 0.017, p95 1.075, max 26.261; L: 0.0 (med7nc срезает).
- **SYN-09 (PASS):** по сегментам (интерьер 89 кадров каждый): white 20 дБ — p95 **5.974**, median 1.347, max 7.73; white 10 дБ — p95 **87.234**, median 39.27, max 96.11; white 0 дБ — p95 **219.720**, median 182.26, max 237.65; pink 20 дБ — p95 **3.120**, median 1.258, max 5.00; pink 10 дБ — p95 **15.126**, median 5.17, max 20.56; pink 0 дБ — p95 **1162.902**, median 119.73, max 1885.13 (7 octave-like кадров). Overall R: octave-like 7 (1.25%), runs 6 (n1=5, n2=1), sustained 0. SNR0 — INCONCLUSIVE report-only по спеке.
- **SYN-10 (PASS):** 0 voiced из 92 кадров (0.0% ≤1%).
- **SYN-11 (PASS):** detected note = максимальный run voiced-кадров с постоянным `round(midiF)`, n≥3 (QG M8); match — перекрытие ≥50% длительности более короткой ноты и `|Δmidi|=0` (exact). 40 мс: exact 5/10 (50%), near (≤1 st) 5/10 → **INCONCLUSIVE** (короче 2048-окна 42.67 мс, по спеке); 60 мс: exact **10/10 (100%)** — report-only; 80 мс: **10/10 (100%)**; 120 мс: **10/10 (100%)**. R overall: median 1.17, p95 24.82, max 41.44; L — 0.0.
- **SYN-12 (PASS):** октавные прыжки: 220→110 на t=4.0 (iStep 187; первый корректный кадр 187 → delay **0**), 110→220 на t=5.0 (iStep 234; первый корректный 234 → delay **0**); max octave-run в новом сегменте — 0 и 0. Ступеньки (0.5 с): median 0.0165/0.0205/0.0135/0.0165 ¢, max 0.0166/0.0226/0.0152/0.0166, octave-like 0. L: delay 1/1, runs 0.

---

## 7. Отклонения от pre-registered ожиданий (Q2-A baseline)

| ID | Ожидался | Факт | Вывод |
|---|---|---|---|
| SYN-01 | все 14 тонов: `|e|≤10 ¢`, 0 octave, recall ≥95% | 58 Гц — 0% voiced; 1080 Гц — sustained −12 st (93 кадра); 12 тонов — чисто (≤0.38 ¢) | **FAIL**: 2 тона за диапазоном поиска детектора [65.04, 1066.67] Гц (см. §6) — свойство текущего `detectFrameMidi` (tauMin/tauMax), не генератора |
| SYN-07 | 0 sustained octave-down; `|e|≤25 ¢` | при sub = −6 дБ (220 и 311 Гц) — вся фраза октавой вниз (2 sustained n=93); при −12 дБ — точно | **FAIL**: детектор уходит на субгармонику при −6 дБ; ожидание нарушено |
| SYN-08 | первый voiced после тишины ≤25 ¢; 0 унаследованных | повтор 5 (attack 80 мс): 26.26 ¢; 2 voiced-кадра в тишине (после конца фразы) | **FAIL**: порог 25 ¢ превышен на 1.26 ¢; 2 кадра «хвоста» |
| SYN-06 | 0 sustained octave-up | sustained 0; 2 одиночных (n=1) glitch-кадра на границах сегмента 2 | PASS (ожидание выполнено; n=1 зафиксированы) |
| SYN-11 | 80/120 мс ≥90%; 40 мс INCONCLUSIVE; 60 мс report-only | 100% / 100% / INCONCLUSIVE / 100% | PASS (все — как в спеке) |
| SYN-09 | SNR20≤50; SNR10≤100; SNR0 INCONCLUSIVE | 5.97/87.23/3.12/15.13; SNR0 report-only | PASS (SNR0 — INCONCLUSIVE) |

**Оговорка по SYN-08 (трактовка):** формулировка спеки «0 кадров, унаследованных от прошлой фразы (первые 2 кадра после тишины)» неоднозначна; тон 220 Гц во всех повторах одинаков, поэтому «унаследованная высота» = новой. Валидатор считает: (а) первый voiced-кадр после тишины (по каждому повтору) и (б) voiced-кадры с центром в предшествующей 0.5 с тишине (носители хвоста прошлой фразы) — их 2; плюс явно выведены первые 2 кадра после тишины (значения в §6). Невыполнение критерия (а) — 26.26 ¢ на повторе 5 — однозначно (по букве спеки «первый voiced-кадр после тишины |e|≤25 ¢»).

---

## 8. Что это доказывает / НЕ доказывает; NOT-VERIFIABLE и ограничения

**Доказывает:**
- генератор `gen_syn.py` детерминирован (2 запуска → идентичные SHA WAV/truth/manifest) и покрывает все 12 кейсов §2 спеки; truth (f0/midi/voiced на сетке hop 1024) воспроизводим;
- реальный producer (`analyzeVocalsFrames` → layer-R) и `applyReferenceLine` (med7nc → layer-L) прогоняются на 12 WAV в браузере без правок продукта; served-модули совпадают с golden/D1; сетка R = сетке truth; детерминизм Chrome-прогона проверен повторным прогоном (48 файлов слоёв побайтно совпали);
- на известной истине (S) измерены метрики §2/§4 + V3-события: 9 кейсов PASS, 3 FAIL (SYN-01 — крайние тоны вне диапазона детектора; SYN-07 — субгармоника −6 дБ; SYN-08 — первый voiced-кадр 26.26 ¢ и 2 «хвостовых» кадра) — это факты о текущем детекторе/мед7nc и baseline-порогах, а не фикс.

**НЕ доказывает / ограничения:**
- SYN — источник **S** (known-truth); он **не заменяет A** (adjudicated real) и held-out; **SYN PASS ≠ QG PASS**; F1 accuracy / P4 — отдельным контуром.
- Проверен только offline-путь F1 (`analyzeVocalsFrames` → R, `applyReferenceLine` → L) на 48 kHz / hop 1024 / frame 2048; live/microphone путь (`yin-processor` / N-02) не затрагивался; другие sr/hop не проверялись.
- Один прогон детектора по 12 файлам (повторный прогон совпал по SHA — проверено).
- Валидатор применяет определения QG F1 v0.2.2 §2/§4 как записано; в SYN-08 — операционная трактовка (см. §7); пороги не менялись (Q2-A baseline-черновик).
- SYN-09 SNR0 и SYN-11 40 мс — INCONCLUSIVE по спеке; 60 мс — report-only (без gate).
- `m8` note-detection для SYN-11 — упрощённая реализация QG M8 (exact = `|Δmidi|=0`; near ≤1 st приведён отдельно).

---

## 9. Артефакты (`team-m/reports/quality-gate/syn/`, gitignored)

- `gen_syn.py` (`3257fab4…`), `capture_syn.mjs` (`cae81bb2…`), `validate_syn.py` (`fd750aba…`)
- `SYN-01.wav`…`SYN-12.wav` (float32 tag 3, peak 0.25), `truth/SYN-01.truth.json`…`truth/SYN-12.truth.json`
- `manifest.json` (`e2218721…`), `SHA256SUMS.txt` (`219fdcd3…`, 26 строк, `sha256sum -c` OK)
- `out/SYN-xx/{layer-R,layer-C,layer-L}.ndjson`, `out/SYN-xx/layer-L-stats.det.json`, `out/SYN-xx/capture-meta.json`; `out/capture-run.json` (`54c2a6ee…`); `out/validation.json` (`c588694e…`), `out/validation.log` (`18bbc119…`)
- этот отчёт: `006-SYN-RUN-REPORT-2026-12-16.md` (+ `.json`); копии — bridge outbox и `board/006/`.

— 006, 2026-12-16 17:58
