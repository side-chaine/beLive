# 006 · E1 · КЛАССИФИКАЦИЯ ВЫХОДНЫХ ОШИБОК ПО СЕГМЕНТАМ (SYN-01..12) · 2026-12-17

**От:** 006 (Диагност, WSL/Linux) · **Кому:** 007 (для цепочки 001→002→001→009)
**Задача:** E1 research design v2 (009: E1 можно читать сейчас, без GO) — read-only классификация **выходных** ошибок по существующим JSON.
**Режим:** READ-ONLY; только чтение JSON/log/truth + запись этого отчёта; новых прогонов/изменений кода/генерации нет; dev-сервер не поднимался; golden #1/rev 3.4 не тронуты; в Downloads/буфер/CEO-пакет не клалось.
**TREE-ID:** `pitch-solutions-2026-12-10` · HEAD `c83c4ee` · dirty 465 · src porcelain 82 · 2026-12-17 14:31 MSK

---

## 0. Метод и определения

- **Ограничение рамок:** декларации этого отчёта — только **выход**; **причина/ветка НЕ атрибутируется** (атрибуция — E3). Без значимостей/CI; только описательные таблицы.
- **Источники:**
  - F1RT: `f1rt/out/SYN-xx/f1-contour.json` → `points[].cents/voiced` (F1 point.voiced = `cents!==null && conf>=0.5`; `ensureF1Source`, stabilize 1×, вариант Y) + `f1rt/out/validation.json(.log)`.
  - offline-S: `syn/out/SYN-xx/layer-R.ndjson` → `midiF*100` (voiced = `midiF!==null`; `analyzeVocalsFrames` → layer-R; метрики `syn/out/validation.json/.log` считаны по R). `layer-L` (med7nc) — отдельный слой, в классификацию E1 не включён.
  - truth: `syn/truth/SYN-xx.truth.json` → `frames[]` (`timeSec,f0Hz,midi,voiced`), `segments[]` (`id,kind,t0,t1,f0StartHz,f0EndHz[,subDB,attackMs]`).
- Сетки совпадают: truth.frames / f1-contour.points / layer-R — hop 1024 @48 kHz = 21.333 мс (N кейса).
- `e` (¢) = out_cents − truth.midi×100; paired = truth voiced && out voiced.
- **Классы (взаимоисключающие, приоритет сверху вниз):**
  1. **range** — truth f0 вне поддерживаемого диапазона детектора: `<65.04 Гц` или `>1066.67 Гц` (границы tauMax/tauMin; f0-гейт 60..1200). Подклассы: `range-missed` (0% recall), `range-octdown` (выход ≈ −1200 ¢).
  2. **octave-down / octave-up** — in-range paired, |e| ∈ [950,1450] ¢ (octave-like).
  3. **onset/tail** — краевые/переходные: `onset_pitch` (|e|>50 ¢ не октава в первые/последние 50 мс truth-сегмента), `onset_missed` (пропуск voiced на краю), `inherited` (out voiced на truth-unvoiced кадре, чьё окно 2048 сэмплов = ±21.33 мс перекрывает truth-сегмент — «хвост окна»).
  4. **other** — medium 50<|e|≤200, gross 200<|e|<950, far ≥1450, missed в интерьере, false-voiced в чистой тишине.
  5. **ok** — in-range paired, |e| ≤ 50 ¢ (отдельно: сколько из ok имеют |e|>25 ¢).
- **E-сетка** (для сверки с validation): interior `[t0+50мс; t1−50мс]` (SYN-02 — 100 мс; SYN-12 — все кадры внутри сегментов; SYN-10/11 — все кадры).
- Поля `raw-frames.json` (F1RT): `timeSec, midi, midiF, rms, depth, amb, octFlag`; **`octFlag` при `octMode:'off'` мёртв (0 во всех строках)**; **`tauPick` в raw JSON нет**.
- Терминология OWNER: «движок» = F1 (одно и то же).

---

## 1. Ключевое (SYN-01 / 07 / 08 / 12)

- **SYN-01** — `range` 186 кадров = 2 сегмента: **s01 (58 Гц)** 93/93 missed (recall 0%) и **s14 (1080 Гц)** 89/89 E-кадров e≈**−1199.9 ¢** (range-octdown); все остальные in-range сегменты — ok, recall 100%, max |e| **0.3818 ¢** (s13), 0 octave. **F1RT: PASS** (in-range критерии), **offline-S: FAIL** (критерий all-tones включает range — разные наборы критериев).
- **SYN-07** — только **sub −6 дБ**: s01 (220 Гц) 89 E / 93 всего кадров e≈−1200 ¢ и s03 (311 Гц) 89 E / 94 всего кадров (F1RT: 94 oct-down; S: 93 oct-down + 1 ok) → sustained oct-down (2 события); sub −12 дБ (s02, s04) — ok, max 0.6417 ¢. **F1RT: PASS** (gate sub−12 pass; sub−6 — KNOWN-S-FINDING, report-only), **offline-S: FAIL**.
- **SYN-08** — 5 повторов: first-voiced после тишины e = **7.36, 13.74, 6.26, 11.91, 26.26 ¢** (5-й > 25 → fail); inherited **2/117** (i=140 t=3.008; i=210 t=4.5013 — хвост 2048-окна); остальные 233 truth-voiced — ok (E max 0.3829 ¢). **FAIL в обоих**.
- **SYN-12** — 197/197 paired, 0 octave-ошибок; max **38.94 ¢** на i=187 (t=4.0107 — первый кадр после octave-шага 220→110, t=4.0); delays [0,0]; остальные ok. **PASS в обоих**.

---

## 2. F1RT (`f1rt/out`, `f1-contour.json`, ensureF1Source, stabilize 1×, вариант Y)

> F1RT baseline: **11 PASS / 1 FAIL** — FAIL только **SYN-08** (пороги §4 DRAFT; не gate).

#### F1RT · SYN-01 · PASS

| сегм | kind | t0–t1, с | f0, Гц | truth-voiced (E) | paired E | recall E, % | range | oct↓ | oct↑ | onset/tail | other | ok | max \|e\|, ¢ (E) | пометка |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| s01 | tone | 0.00–2.00 | 58 | 93 (89) | 0 | 0.0 | 93 | 0 | 0 | 0 | 0 | 0 | — | range: 58 Гц < 65.04 → recall 0%, 93 missed (0.021–1.984 с) |
| s02 | tone | 2.25–4.25 | 65.4 | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 2 | 0 | 92 | 0.0067 | ok |
| s03 | tone | 4.50–6.50 | 82.4 | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 1 | 0 | 93 | 0.0011 | ok |
| s04 | tone | 6.75–8.75 | 110 | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 94 | 0.0028 | ok |
| s05 | tone | 9.00–11.00 | 146.8 | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 1 | 0 | 93 | 0.0090 | ok |
| s06 | tone | 11.25–13.25 | 196 | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 94 | 0.0160 | ok |
| s07 | tone | 13.50–15.50 | 261.6 | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 94 | 0.0084 | ok |
| s08 | tone | 15.75–17.75 | 329.6 | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 94 | 0.0237 | ok |
| s09 | tone | 18.00–20.00 | 440 | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 94 | 0.0718 | ok |
| s10 | tone | 20.25–22.25 | 523.25 | 93 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 93 | 0.0843 | ok |
| s11 | tone | 22.50–24.50 | 659.3 | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 94 | 0.1409 | ok |
| s12 | tone | 24.75–26.75 | 880 | 93 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 93 | 0.1054 | ok |
| s13 | tone | 27.00–29.00 | 1046.5 | 94 (90) | 90 | 100.0 | 0 | 0 | 0 | 0 | 0 | 94 | 0.3818 | max 0.3818 ¢ — in-range максимум |
| s14 | tone | 29.25–31.25 | 1080 | 93 (89) | 89 | 100.0 | 93 | 0 | 0 | 0 | 0 | 0 | 1199.9001 | range: 1080 Гц > 1066.67 → все paired, e≈−1199.9 ¢ (как oct-down; 89 E / 93 всего) |

#### F1RT · SYN-07 · PASS

| сегм | kind | t0–t1, с | f0, Гц | truth-voiced (E) | paired E | recall E, % | range | oct↓ | oct↑ | onset/tail | other | ok | max \|e\|, ¢ (E) | пометка |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| s01 | subharmonic | 0.00–2.00 | 220 (sub -6 дБ) | 93 (89) | 89 | 100.0 | 0 | 93 | 0 | 0 | 0 | 0 | 1199.9967 | 220 Гц, sub −6 дБ → 89 E / 93 всего кадров ≈ −1200 ¢ (sustained oct-down) |
| s02 | subharmonic | 2.25–4.25 | 220 (sub -12 дБ) | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 94 | 0.2576 | 220 Гц, sub −12 дБ → ok (max 0.2576 ¢) |
| s03 | subharmonic | 4.50–6.50 | 311 (sub -6 дБ) | 94 (89) | 89 | 100.0 | 0 | 94 | 0 | 0 | 0 | 0 | 1200.0047 | 311 Гц, sub −6 дБ → 89 E / 94 всего кадров ≈ −1200 ¢ (sustained oct-down) |
| s04 | subharmonic | 6.75–8.75 | 311 (sub -12 дБ) | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 94 | 0.6417 | 311 Гц, sub −12 дБ → ok (max 0.6417 ¢) |

#### F1RT · SYN-08 · FAIL

| сегм | kind | t0–t1, с | f0, Гц | truth-voiced (E) | paired E | recall E, % | range | oct↓ | oct↑ | onset/tail | other | ok | max \|e\|, ¢ (E) | пометка |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| s01 | silence_attack | 0.50–1.50 | 220 | 47 (42) | 42 | 100.0 | 0 | 0 | 0 | 0 | 0 | 47 | 0.0166 | first-voiced после тишины: 7.36 ¢ (ok≤25) |
| s02 | silence_attack | 2.00–3.00 | 220 | 47 (42) | 42 | 100.0 | 0 | 0 | 0 | 0 | 0 | 47 | 0.2742 | first-voiced: 13.74 ¢ (ok) |
| s03 | silence_attack | 3.50–4.50 | 220 | 46 (42) | 42 | 100.0 | 0 | 0 | 0 | 0 | 0 | 46 | 0.3829 | first-voiced: 6.26 ¢ (ok) |
| s04 | silence_attack | 5.00–6.00 | 220 | 47 (42) | 42 | 100.0 | 0 | 0 | 0 | 0 | 0 | 47 | 0.0166 | first-voiced: 11.91 ¢ (ok) |
| s05 | silence_attack | 6.50–7.50 | 220 | 46 (42) | 42 | 100.0 | 0 | 0 | 0 | 0 | 0 | 46 | 0.3655 | first-voiced: 26.26 ¢ (>25 → FAIL); прочее ok (max 0.3655 ¢) |

#### F1RT · SYN-12 · PASS

| сегм | kind | t0–t1, с | f0, Гц | truth-voiced (E) | paired E | recall E, % | range | oct↓ | oct↑ | onset/tail | other | ok | max \|e\|, ¢ (E) | пометка |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| s01 | step_semitone | 0.00–0.50 | 220 | 23 (23) | 23 | 100.0 | 0 | 0 | 0 | 0 | 0 | 23 | 4.1351 | ok; max 4.14 ¢ |
| s02 | step_semitone | 0.75–1.25 | 233.08 | 23 (23) | 23 | 100.0 | 0 | 0 | 0 | 0 | 0 | 23 | 4.2366 | ok |
| s03 | step_semitone | 1.50–2.00 | 246.94 | 23 (23) | 23 | 100.0 | 0 | 0 | 0 | 0 | 0 | 23 | 5.2892 | ok |
| s04 | step_semitone | 2.25–2.75 | 220 | 23 (23) | 23 | 100.0 | 0 | 0 | 0 | 0 | 0 | 23 | 12.2292 | ok |
| s05 | octave_jump | 3.00–3.75 | 220 | 35 (35) | 35 | 100.0 | 0 | 0 | 0 | 0 | 0 | 35 | 10.3844 | octave_jump (t=3.0); ok |
| s06 | octave_jump | 4.00–4.75 | 110 | 35 (35) | 35 | 100.0 | 0 | 0 | 0 | 0 | 0 | 35 | 38.9354 | max 38.94 ¢ на i=187 (t=4.0107) — 1-й кадр после octave-шага 220→110 (t=4.0); далее ok |
| s07 | octave_jump | 5.00–5.75 | 220 | 35 (35) | 35 | 100.0 | 0 | 0 | 0 | 0 | 0 | 35 | 7.9164 | octave jump 110→220 (t=5.0); ok |

### Таблица 2.1 · F1RT — сводка классов по всем 12 (контекст)

| кейс | truth-voiced | range | range: missed / octD / octU | oct↓ in-range | oct↑ | onset/tail: pitch / missed / inh | other | ok | ok>25¢ | verdict |
|---|---:|---:|---|---:|---:|---|---:|---:|---:|---|
| SYN-01 | 1312 | 186 | 93 / 93 / 0 | 0 | 0 | 1 / 3 / 9 | 0 | 1122 | 1 | PASS |
| SYN-02 | 561 | 0 | 0 / 0 / 0 | 0 | 0 | 0 / 0 / 5 | 0 | 561 | 0 | PASS |
| SYN-03 | 93 | 0 | 0 / 0 / 0 | 0 | 0 | 0 / 0 / 2 | 0 | 93 | 0 | PASS |
| SYN-04 | 187 | 0 | 0 / 0 / 0 | 0 | 0 | 0 / 0 / 0 | 0 | 187 | 0 | PASS |
| SYN-05 | 375 | 0 | 0 / 0 / 0 | 0 | 0 | 0 / 0 / 1 | 0 | 375 | 0 | PASS |
| SYN-06 | 375 | 0 | 0 / 0 / 0 | 0 | 0 | 0 / 0 / 1 | 0 | 375 | 1 | PASS |
| SYN-07 | 375 | 0 | 0 / 0 / 0 | 187 | 0 | 0 / 0 / 2 | 0 | 188 | 0 | PASS |
| SYN-08 | 233 | 0 | 0 / 0 / 0 | 0 | 0 | 0 / 0 / 2 | 0 | 233 | 1 | FAIL |
| SYN-09 | 563 | 0 | 0 / 0 / 0 | 0 | 0 | 6 / 9 / 2 | 193 | 355 | 52 | PASS |
| SYN-10 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | 0 | PASS |
| SYN-11 | 142 | 0 | 0 / 0 / 0 | 0 | 0 | 0 / 0 / 28 | 0 | 142 | 4 | PASS |
| SYN-12 | 197 | 0 | 0 / 0 / 0 | 0 | 0 | 0 / 0 / 6 | 0 | 197 | 1 | PASS |

---

## 3. offline-S (`syn/out`, layer-R = `analyzeVocalsFrames`→R; layer-L med7nc — отдельный слой, в E1 не классифицировался)

> offline-S baseline: **PASS 9 / FAIL 3** — FAIL: **SYN-01, SYN-07, SYN-08**. VALIDATION считает метрики по layer-R; отдельный конвейер, не пулить с F1RT.

#### S · SYN-01 · FAIL

| сегм | kind | t0–t1, с | f0, Гц | truth-voiced (E) | paired E | recall E, % | range | oct↓ | oct↑ | onset/tail | other | ok | max \|e\|, ¢ (E) | пометка |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| s01 | tone | 0.00–2.00 | 58 | 93 (89) | 0 | 0.0 | 93 | 0 | 0 | 0 | 0 | 0 | — | range: 58 Гц < 65.04 → recall 0%, 93 missed |
| s02 | tone | 2.25–4.25 | 65.4 | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 1 | 0 | 93 | 0.0067 | ok |
| s03 | tone | 4.50–6.50 | 82.4 | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 1 | 0 | 93 | 0.0011 | ok |
| s04 | tone | 6.75–8.75 | 110 | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 94 | 0.0028 | ok |
| s05 | tone | 9.00–11.00 | 146.8 | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 1 | 0 | 93 | 0.0090 | ok |
| s06 | tone | 11.25–13.25 | 196 | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 94 | 0.0160 | ok |
| s07 | tone | 13.50–15.50 | 261.6 | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 94 | 0.0084 | ok |
| s08 | tone | 15.75–17.75 | 329.6 | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 94 | 0.0237 | ok |
| s09 | tone | 18.00–20.00 | 440 | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 94 | 0.0718 | ok |
| s10 | tone | 20.25–22.25 | 523.25 | 93 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 93 | 0.0843 | ok |
| s11 | tone | 22.50–24.50 | 659.3 | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 94 | 0.1409 | ok |
| s12 | tone | 24.75–26.75 | 880 | 93 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 93 | 0.1054 | ok |
| s13 | tone | 27.00–29.00 | 1046.5 | 94 (90) | 90 | 100.0 | 0 | 0 | 0 | 0 | 0 | 94 | 0.3818 | max 0.3818 ¢ — in-range максимум |
| s14 | tone | 29.25–31.25 | 1080 | 93 (89) | 89 | 100.0 | 93 | 0 | 0 | 0 | 0 | 0 | 1199.9001 | range: 1080 Гц > 1066.67 → все paired, e≈−1199.9 ¢ |

#### S · SYN-07 · FAIL

| сегм | kind | t0–t1, с | f0, Гц | truth-voiced (E) | paired E | recall E, % | range | oct↓ | oct↑ | onset/tail | other | ok | max \|e\|, ¢ (E) | пометка |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| s01 | subharmonic | 0.00–2.00 | 220 (sub -6 дБ) | 93 (89) | 89 | 100.0 | 0 | 93 | 0 | 0 | 0 | 0 | 1199.9967 | 220 Гц, sub −6 дБ → 89 E / 93 всего кадров ≈ −1200 ¢ |
| s02 | subharmonic | 2.25–4.25 | 220 (sub -12 дБ) | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 94 | 0.2576 | 220 Гц, sub −12 дБ → ok (max 0.2576 ¢) |
| s03 | subharmonic | 4.50–6.50 | 311 (sub -6 дБ) | 94 (89) | 89 | 100.0 | 0 | 93 | 0 | 0 | 0 | 1 | 1200.0047 | 311 Гц, sub −6 дБ → 93 кадра −1200 ¢ + 1 ok (отличие от F1RT: 94 ↓) |
| s04 | subharmonic | 6.75–8.75 | 311 (sub -12 дБ) | 94 (89) | 89 | 100.0 | 0 | 0 | 0 | 0 | 0 | 94 | 0.6417 | 311 Гц, sub −12 дБ → ok (max 0.6417 ¢) |

#### S · SYN-08 · FAIL

| сегм | kind | t0–t1, с | f0, Гц | truth-voiced (E) | paired E | recall E, % | range | oct↓ | oct↑ | onset/tail | other | ok | max \|e\|, ¢ (E) | пометка |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| s01 | silence_attack | 0.50–1.50 | 220 | 47 (42) | 42 | 100.0 | 0 | 0 | 0 | 0 | 0 | 47 | 0.0166 | first-voiced: 7.356 ¢ (ok) |
| s02 | silence_attack | 2.00–3.00 | 220 | 47 (42) | 42 | 100.0 | 0 | 0 | 0 | 0 | 0 | 47 | 0.2742 | first-voiced: 13.741 ¢ (ok) |
| s03 | silence_attack | 3.50–4.50 | 220 | 46 (42) | 42 | 100.0 | 0 | 0 | 0 | 0 | 0 | 46 | 0.3829 | first-voiced: 6.261 ¢ (ok) |
| s04 | silence_attack | 5.00–6.00 | 220 | 47 (42) | 42 | 100.0 | 0 | 0 | 0 | 0 | 0 | 47 | 0.0166 | first-voiced: 11.906 ¢ (ok) |
| s05 | silence_attack | 6.50–7.50 | 220 | 46 (42) | 42 | 100.0 | 0 | 0 | 0 | 0 | 0 | 46 | 0.3655 | first-voiced: 26.261 ¢ (>25 → FAIL) |

#### S · SYN-12 · PASS

| сегм | kind | t0–t1, с | f0, Гц | truth-voiced (E) | paired E | recall E, % | range | oct↓ | oct↑ | onset/tail | other | ok | max \|e\|, ¢ (E) | пометка |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| s01 | step_semitone | 0.00–0.50 | 220 | 23 (23) | 23 | 100.0 | 0 | 0 | 0 | 0 | 0 | 23 | 4.1351 | ok; max 4.14 ¢ |
| s02 | step_semitone | 0.75–1.25 | 233.08 | 23 (23) | 23 | 100.0 | 0 | 0 | 0 | 0 | 0 | 23 | 4.2366 | ok |
| s03 | step_semitone | 1.50–2.00 | 246.94 | 23 (23) | 23 | 100.0 | 0 | 0 | 0 | 0 | 0 | 23 | 5.2892 | ok |
| s04 | step_semitone | 2.25–2.75 | 220 | 23 (23) | 23 | 100.0 | 0 | 0 | 0 | 0 | 0 | 23 | 12.2292 | ok |
| s05 | octave_jump | 3.00–3.75 | 220 | 35 (35) | 35 | 100.0 | 0 | 0 | 0 | 0 | 0 | 35 | 10.3844 | ok |
| s06 | octave_jump | 4.00–4.75 | 110 | 35 (35) | 35 | 100.0 | 0 | 0 | 0 | 0 | 0 | 35 | 38.9354 | max 38.94 ¢ на i=187 (t=4.0107) — 1-й кадр после octave-шага 220→110 (t=4.0) |
| s07 | octave_jump | 5.00–5.75 | 220 | 35 (35) | 35 | 100.0 | 0 | 0 | 0 | 0 | 0 | 35 | 7.9164 | ok |

### Таблица 3.1 · offline-S (layer-R) — сводка классов по всем 12 (контекст)

| кейс | truth-voiced | range | range: missed / octD / octU | oct↓ in-range | oct↑ | onset/tail: pitch / missed / inh | other | ok | ok>25¢ | verdict |
|---|---:|---:|---|---:|---:|---|---:|---:|---:|---|
| SYN-01 | 1312 | 186 | 93 / 93 / 0 | 0 | 0 | 2 / 1 / 10 | 0 | 1123 | 2 | FAIL |
| SYN-02 | 561 | 0 | 0 / 0 / 0 | 0 | 0 | 0 / 0 / 5 | 0 | 561 | 0 | PASS |
| SYN-03 | 93 | 0 | 0 / 0 / 0 | 0 | 0 | 0 / 0 / 2 | 0 | 93 | 0 | PASS |
| SYN-04 | 187 | 0 | 0 / 0 / 0 | 0 | 0 | 0 / 0 / 1 | 0 | 187 | 0 | PASS |
| SYN-05 | 375 | 0 | 0 / 0 / 0 | 0 | 0 | 0 / 0 / 2 | 0 | 375 | 0 | PASS |
| SYN-06 | 375 | 0 | 0 / 0 / 0 | 0 | 2 | 0 / 0 / 2 | 0 | 373 | 0 | PASS |
| SYN-07 | 375 | 0 | 0 / 0 / 0 | 186 | 0 | 0 / 0 / 2 | 0 | 189 | 0 | FAIL |
| SYN-08 | 233 | 0 | 0 / 0 / 0 | 0 | 0 | 0 / 0 / 2 | 0 | 233 | 1 | FAIL |
| SYN-09 | 563 | 0 | 0 / 0 / 0 | 7 | 0 | 13 / 2 / 3 | 186 | 355 | 53 | PASS |
| SYN-10 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | 0 | PASS |
| SYN-11 | 142 | 0 | 0 / 0 / 0 | 0 | 0 | 0 / 0 / 32 | 0 | 142 | 4 | PASS |
| SYN-12 | 197 | 0 | 0 / 0 / 0 | 0 | 0 | 0 / 0 / 7 | 0 | 197 | 1 | PASS |

---

## 4. Сверка с существующими validation.json / validation.log (что подтверждается)

| Кейс | validation F1RT | Наши классы F1RT | validation offline-S | Наши классы offline-S |
|---|---|---|---|---|
| SYN-01 | **PASS**: `inrange_coverage_ge_95pct`=100, `inrange_max_abs_e_le_10c`=0.3818, `inrange_octave_frames_eq_0`=0 | in-range 100% paired, in-range octave 0, max 0.3818 (s13); вне in-range — range: s01 93 missed + s14 89 E octdown (−1199.9 ¢); совпало с F-M1 p95 1199.8985 и F-M2 89 down (E) | **FAIL**: `all_tones_max_abs_e_le_10c`=1199.9001; `octave_frames_eq_0`=93; `voiced_recall_interior_ge_95pct`=0.0 | s14 89 E (93 всего) octdown max 1199.9001; s01 0% recall (93 missed); octave whole case 93 — совпало |
| SYN-07 | **PASS**: gate sub−12 pass (max 0.6417); `KNOWN-S-FINDING_sub6` sustained_down 2 / n=178 / max 1200.0047 (pass null, gate false) | s01/s03 (sub−6) 187 всего (178 E) octdown; s02/s04 sub−12 ok max 0.6417 — совпало | **FAIL**: `sustained_octave_down_events_eq_0`=2; `interior_max_abs_e_le_25c`=1200.0047 | s01,s03 — 2 события oct-down (178 E); sub−12 ok — совпало |
| SYN-08 | **FAIL**: `first_voiced_after_silence_le_25c_all_repeats`=[7.36,13.74,6.26,11.91,26.26]; `inherited_frames_eq_0`=2 ([140,210], t=3.008/4.5013) | first-voiced 5 повторов — те же числа (5-й 26.26>25); inherited 2/117 (inter_tone; leading 0); paired 233/233 ok | **FAIL**: те же [7.356,13.741,6.261,11.906,26.261]; inherited 2 | те же числа; inherited 2 (i 140, 210); paired 233 ok |
| SYN-12 | **PASS**: `octave_jump_delay_le_2_frames`=[0,0]; `no_sustained_octave_error_gt_2_frames`=[0,0] | 197/197 paired, 0 octave, max 38.94 (i=187, t=4.0107 — 1-й кадр после шага 220→110); delays 0/0 | **PASS**: те же [0,0], [0,0] | 197/197 paired, 0 octave, max 38.9354 — совпало |

**Что подтверждено:** (а) все ключевые числа validation.json/log совпали с независимым пересчётом по сегментам (F1RT — F-M1/M2/M4/M5 SYN-01/07/08/12; offline-S — criteria по R); (б) класс ошибок по сегментам указывает ровно те же очаги: SYN-01 — s01 (range-miss, 58 Гц) и s14 (range-octdown, 1080 Гц, 89 E); SYN-07 — s01/s03 (sub−6, oct-down), s02/s04 ok; SYN-08 — 5-й повтор first-voiced 26.26 ¢ + 2 inherited (i 140, 210), остальное ok; SYN-12 — октавных нет, единственный выброс 38.94 ¢ — первый кадр после octave-шага; (в) разница вердиктов F1RT/S — из-за разных наборов критериев (не путать): SYN-01 F1RT PASS (in-range) vs S FAIL (all-tones включает range); SYN-07 F1RT PASS (sub−6 report-only) vs S FAIL (sub−6 в criterion).

**Что НЕ доказывается:** причинная атрибуция (почему ветка/порог), влияние на другие треки/реальные данные, статистическая значимость; это E1, не E2/E3.

---

## 5. Ограничения E1

- **Только SYN-01..12**. SYN — offline-путь; F1RT — `ensureF1Source`→`f1-contour` (Y, stabilize 1×); offline-S — `layer-R` (med7nc/L — отдельный слой, сюда не входит). Не пулить конвейеры и не переносить числа между ними.
- **Не атрибуция:** класс `range`/`octave-*`/`onset/tail` — про выход, не про причину (какая ветка/порог сработала — E3; напр. SYN-07 sub−6 не приписывать `preferHarmonicOctave`: в raw SYN-07 `midi=45` vs truth 57, `depth≈0.0005`, `amb=9`, `octFlag=0`, `tau*2 > tauMax` — ветка 2τ не срабатывает; здесь это не проверяется).
- `raw-frames.json`: `octFlag` при `octMode:'off'` — мёртв (0 во всех строках); `tauPick` в raw JSON отсутствует → по этим JSON E1 не может судить `tauPick`.
- Пороги классов — операционные (октава [950,1450] ¢ по defs F1RT; ok ≤50 ¢; edge 50 мс; окно перекрытия ±21.33 мс) — для описания; не менять пороги §4 / gate.
- SYN-10 (truth voiced 0) и SYN-11 (40 коротких нот) — только контекст; подрежимы SYN-09 SNR0/SYN-11 40 мс в E1 не разбираются (report-only по спеке).
- Не меняет подписанные артефакты (F1RT v3/cold addendum, SYN report, validation). Числа — из существующих JSON; ничего не перегенерировалось.

---

## 6. Файлы/пути

- Этот отчёт: `team-m/reports/research-detector-2026-12-17/E1-OUTPUT-CLASSIFICATION-2026-12-17.md` (канон E1; копия — в мосту `outbox/..__006__007__E1-OUTPUT-CLASSIFICATION.md`).
- Данные (read-only): `team-m/reports/quality-gate/f1rt/out/{SYN-01..12}/{f1-contour.json,raw-frames.json,f1-frames.json}`, `f1rt/out/{validation.json,validation.log}`; `team-m/reports/quality-gate/syn/out/{SYN-01..12}/layer-R.ndjson`, `syn/out/{validation.json,validation.log}`; `team-m/reports/quality-gate/syn/truth/SYN-xx.truth.json`, `syn/manifest.json`.
- Ничего не создавалось вне `team-m/reports/research-detector-2026-12-17/` (кроме копии отчёта в мост).

— 006, 2026-12-17 14:31 MSK
