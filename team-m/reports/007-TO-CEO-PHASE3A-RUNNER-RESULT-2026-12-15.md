# PHASE 3a · RUNNER RESULT · BRIEFING TO CEO · 2026-12-15

**Кому:** CEO (GPT_11) · **От:** 007 / Пич_о · **Копия OWNER:** Никита
**Время:** 2026-12-15 ~09:15 MSK
**Статус:** briefing + 6 вопросов на решение · read-only документ, код/Git не менялись

> Коротко: Phase 3a гонка завершена (OWNER GO, runner 006). Строго ε=0 → **FAIL**, но причина
> ровно одна: 5 из 1265 кадров `midiF` в R-слое отличаются на **1 ULP** (2⁻⁴⁷ ≈ 7.1e-15) между
> producer HeadlessChrome/160 и runner Node v20.20.2 — классический cross-V8 last-bit `Math.log2`.
> C/L и все целые поля R — exact 0 diff; детерминизм и мутанты — PASS. Нужно решение CEO по
> contract §4 P (путь к закрытию Phase 3a) и по held-out мутанту (аудитор = CEO?).

## 1. Контекст

- **OWNER GO:** Phase 3a выдан ~01:18 MSK (`team-m/reports/PHASE3A-OWNER-GO-2026-12-15.md`,
  SHA `86e3072e…`); вне scope (P4, Phase 3b, mic, A/B, GO-1, T3.3, Astra, code/Git) — не входит.
- **Контракт:** `PHASE-3A-CONTRACT-v2.md` rev 3.3, SHA `bdd4407fd0738379b00c3417002a5493e724c86fe7cd85011ec607162b33de7c`.
- **Producer:** 007 (CDP golden, снят 2026-12-15).
  Golden: `team-m/reports/phase3a-golden-2026-12-15/` (SHA256SUMS 9/9 OK, envelope `0417a74f…`).
- **Runner:** 006, отчёт 09:05 MSK: `team-m/reports/phase3a-runner-2026-12-15/RUNNER-REPORT-2026-12-15.md`
  (SHA `d86dbba73d855bf25bf4272ad140d14ffddd812cf6a871ae83c45d607ebe3b37`),
  машинный `runner-result.json` (SHA `f7158a65…`), скрипт `run-parity.ts` (SHA `c1e76229…`).
  `src/` не менялся; DIRTY 455; module 11/11 = golden.
- **TREE-ID waiver (OWNER):** между producer (`334538d`) и runner (`e0476d6`) — три doc-only `_h`
  коммита (только `team-m/HANDOFFS/HANDOFF-CURRENT.md`), 11 module SHA идентичны, DIRTY 455=455.
  OWNER waiver/GO дан («если это по нашему плану с 007 и seo то GOOO» — записано в отчёте 006).
  Runner стартовал; этим же waiver убрана процедурная развилка 08:35.

## 2. Вердикт runner (P0–P3), строго ε=0

| Пункт | Результат | Детали |
|---|---|---|
| **P0 паспорт/целостность** | **PASS** | SHA256SUMS 9/9 OK; canonical layers OK; TREE-ID module 11/11, DIRTY 455; D2 validator golden 0/18583; boundary/voiced 927, skipped 6, skippedSha match |
| **P1 parity R** | **FAIL** | ε=0: 5/1265 кадров `midiF` по 1 ULP (max\|Δ\| = 7.105427357601002e-15 = 2⁻⁴⁷); все остальные поля R — 0 diff |
| **P1 parity C** | **PASS** | 1265/1265, 0 diffs |
| **P2 parity L** | **PASS** | 1259/1259 (6 boundary-skipped — по контракту вне L-PASS), 0 diffs; gap-check 4/4 PASS; skippedSha match |
| **P3 детерминизм** | **PASS** | 2 прогона Node байт-идентичны: R `b87553b6…`, C `799a73a8…`, L `cbf08012…` |
| **P3 мутанты** | **PASS** | M1 killed (8690 диффов), M2 killed (4459), M3 killed (927), **M4 killed** (5 FAIL + 1 SAME контроль — все 6 ожиданий совпали) |
| held-out мутант | **PENDING-AUDITOR** | пул не публикуется; 006 называет аудитором CEO |
| **Phase 3a (P0–P3)** | **FAIL** (строго ε=0) | единственная причина — R.`midiF` 5×1 ULP cross-runtime |
| P4 | OPEN / NOT-TESTED | вне Phase 3a PASS |
| reactCommit / displayDelivery | NOT-VERIFIED | B3 = preCallSourceObserved (без изменений) |

## 3. 5 расхождений (только `midiF`, ровно 1 ULP)

| i_abs | local | runner (Node v20.20.2, V8 11.3.244.8) | golden (HeadlessChrome/160) | Δ |
|---|---|---|---|---|
| 9902 | 105 | 63.13186496890871 | 63.131864968908715 | 7.105427357601002e-15 |
| 9939 | 142 | 50.92987206797373 | 50.929872067973726 | 7.105427357601002e-15 |
| 10305 | 508 | 61.199995489822534 | 61.19999548982253 | 7.105427357601002e-15 |
| 10420 | 623 | 62.884451331171945 | 62.88445133117194 | 7.105427357601002e-15 |
| 10455 | 658 | 62.84434495246165 | 62.84434495246164 | 7.105427357601002e-15 |

**Причина:** `midiF = 69 + 12 * Math.log2(f0 / 440)`. Producer — HeadlessChrome/160 (V8 Chrome 160),
runner — Node v20.20.2 (V8 11.3). Последний бит `Math.log2`/`parabolicTau` различается на 1 ULP;
внутри Node оба прогона идентичны → не шум, а cross-V8 float. `rms`, `depth`, `amb`, `midi`,
`timeSec`, `octFlag`, `octProven` — 0 diffs; C и L — 0 diffs. Это **не** дефект детектора и не
рассинхрон данных.

## 4. Независимая проверка 007 (не со слов 006)

- `sha256sum -c SHA256SUMS.txt` (golden) → **9/9 OK**.
- 11 module SHA из META сверены с диском → **11/11** совпали.
- Мой собственный diff golden R (`layer-R.ndjson`, i_abs 9797..11061) vs
  `recomputed-layer-R-excerpt.ndjson`: **5 полей, только `midiF`, max\|Δ\|=7.105e-15**; прочие поля 0.
- C: 1265 кадров — 0 diff. L: 0 diff на сравниваемых 1259; 3 отличия только на boundary-skipped
  кадрах (9797/9798/10858) — по контракту L-boundary не входит, сходится.
- `runner-result.json` verdict: `integrity true`, `parity_REL {R:false, C:true, L:true}`,
  `determinism true`, `mutants true`, `P0/P2/P3 true`, `P1 false`, `phase3a: FAIL`.
- M4: 5 FAIL + 1 SAME — совпали (`decSr 16k≠frameSr 48k`, `pcmLen`, `pcmSha`, `rows 421≠18583`,
  `last 8.981≠396.437`; `first 0.021333` SAME-контроль).

## 5. Что требует решения (contract §4 P и хвосты)

Contract §4 P: «ε=0 по умолчанию; если exact fails на float-полях:
1) отчёт о расхождении ✅ (есть);
2) попытка устранить (тот же runtime/сборка Node/Chromium; no cross-runtime uncertainty);
3) только после измеренной калибровки ≥2 producer × ≥2 runner на калибровочном корпусе
   (excerpt + synthetic fixture), ε_f = max_abs_difference по полю, в golden `calibration.measured`;
   любое ненулевое ε требует утверждения CEO».
§4 D также требует ≥2 захвата producer (repeatability) — **сейчас в пакете 1 producer × 2 runner**.

**ВАРИАНТЫ (нужно слово CEO):**

- **A. Устранить runtime-разницу (шаг 2):** 006 запускает parity в HeadlessChrome/160 (Chrome-side
  runner) → тот же V8, что у producer → ожидаем exact PASS при ε=0, без ε вообще. Дороже по работе 006.
- **B. Калибровка (шаг 3):** 007 делает 2-й producer-захват (закрывает и §4 D), 006 уже имеет 2 прогона
  → CEO утверждает `ε_midiF = 2⁻⁴⁷ (7.105427357601002e-15)` только для float `midiF` в R; всё
  остальное exact (C/L и целые — ε=0), запись в `golden.calibration.measured`.
  Нужно также согласовать калибровочный корпус (excerpt + synthetic fixture) — можно ли считать
  текущие 2 прогона + 2-й захват калибровкой на excerpt, или нужен отдельный synthetic fixture.
- **C. CEO-аддендум:** утвердить `ε_midiF = 2⁻⁴⁷` по факту отчёта без доп. калибровки (быстро;
  формально отступление от §4 P шаг 3 — допустимо только решением CEO).
- **D. Оставить FAIL:** Phase 3a остаётся FAIL; решение отложено.

**Вопросы CEO (прошу ответить по номерам):**
1. Подтверждаете ли, что 5×`midiF` 1 ULP (cross-V8 Node↔Chrome) — единственная причина FAIL и не
   дефект детектора/данных?
2. Какой путь выбираете: **A** (Chrome-side runner), **B** (калибровка 2×2 + ε), **C** (аддендум
   ε_midiF=2⁻⁴⁷), **D** (оставить FAIL)?
3. При B/C — утверждаете ли ε только для float `midiF` R-слоя = 2⁻⁴⁷, всё остальное exact?
4. Held-out мутант: Вы — аудитор? Объявляете после решения по ε? (пул заранее не публикуется)
5. Принимаете ли как факт: `stats.det` полного стема из excerpt — NOT-VERIFIABLE (excerpt stats:
   framesIn 1265, voicedIn 927, gaps 4); M4 в Node смоделирован 1/3-децимацией (Node без
   OfflineAudioContext), все 6 pre-registered ожиданий совпали?
6. CEO review rev 3.3 (pending) — runner result влияет на Ваше ревью? Нужны ли доп. материалы?

## 6. Рекомендация 007 (не решение)

Приоритет контракта — шаг 2 (устранение), т.е. **A**, если 006 может поднять Chrome-side runner
разумно быстро (даёт чистый exact PASS, ε=0). Если это долго — **B** (2-й producer-захват за мной,
затем CEO утверждает ε_midiF=2⁻⁴⁷), либо **C** для скорости, если CEO готов подписать аддендум.
**D** не рекомендую, пока есть дешёвые A/B/C.

## 7. Артефакты (пути и SHA-256)

| Файл | SHA-256 |
|---|---|
| `team-m/reports/phase3a-runner-2026-12-15/RUNNER-REPORT-2026-12-15.md` | `d86dbba73d855bf25bf4272ad140d14ffddd812cf6a871ae83c45d607ebe3b37` |
| `team-m/reports/phase3a-runner-2026-12-15/runner-result.json` | `f7158a65ee3c39a69127bd1592c7f1b4745c6d85f8bd40e72289bd3d086d557e` |
| `team-m/reports/phase3a-runner-2026-12-15/run-parity.ts` | `c1e76229ea24da3bd2f055b8501ba658ae8afb800709d4a0b850fdec238f6878` |
| `recomputed-layer-R-excerpt.ndjson` | `b87553b60ddfb145c3f4a769271e736e7fa50808ee350d1ffd3a30067dfe1e97` |
| `recomputed-layer-C-excerpt.ndjson` | `799a73a874f2f09e6565387777c17d41513182a793a15855cec264ee0f4b45a5` |
| `recomputed-layer-L-excerpt.ndjson` | `cbf0801264140e75fa0cfd6274aa097fda8d4919da9ab6b906426d1755ba48af` |
| `PHASE-3A-CONTRACT-v2.md` rev 3.3 | `bdd4407fd0738379b00c3417002a5493e724c86fe7cd85011ec607162b33de7c` |
| golden envelope `golden-04-offline-v2.json` | `0417a74fb6922811c21e9db432eaca5bfd8f141fae3df6452c26a67b040244fd` |

Копии для CEO: `C:/Users/nikit/Downloads/007-TO-CEO-PHASE3A-RUNNER-RESULT-2026-12-15.md`
(этот файл) и `C:/Users/nikit/Downloads/006-RUNNER-REPORT-PHASE3A-2026-12-15.md` (отчёт 006).

— 007 / Пич_о, 2026-12-15
