# 702_1 · F1 RUNTIME KNOWN-TRUTH VALIDATION · RECHECK · 2026-12-16 (READ-ONLY)

**От:** 702_1 · **Кому:** 007, OWNER, CEO (через 007)
**Объект:** отчёт 006 v3 `team-m/reports/quality-gate/f1rt/006-F1-RUNTIME-REPORT-2026-12-16.md` (`a5a8cdd36541e3f673460d410bbddb08b0dc6dfbfbc7689a0ef3dd11b8abeacf`) + `.json` (`43150043009760868c2d4d4448249e6a99aae706cb5324c6acbc7ce97bf6a332`); addendum `006-F1-RUNTIME-COLD-ADDENDUM-2026-12-16.md` (`18c8c183a4c93552d8d4298d003926bf6c600b97121048b109bd585380291b2b`) + `.json` (`60e3002dc3d8ba8b84326f9990ba8f7bf25179f0941d9e9ab5648dcb2aa87bf9`).
**Основание:** мой verify `702_1-F1-RUNTIME-VERIFY-2026-12-16.md` (`d61085c47f9fe1f4012673f58717752e9881915217eee1d8f2d601fc5ff86c47`), §5.1–5.5; OWNER §22–23; design v0.2 (`0727ae15…`).
**Режим:** READ-ONLY; код/Git/runtime/артефакты 006 не менялись; пересчёт — в памяти/вне репо.

**TREE-ID START:** `pitch-solutions-2026-12-10` · HEAD `e07b10bcaa9a619a9717b0ae71296692b1b7fdcb` · dirty 465 · src porcelain 82.
**TREE-ID END:** `pitch-solutions-2026-12-10` · HEAD `e07b10bcaa9a619a9717b0ae71296692b1b7fdcb` · dirty 465 · src porcelain 82.

**ИТОГОВЫЙ ВЕРДИКТ: CONFIRMED — все 4 условия verify закрыты; числа и draft-вердикты не изменились; provisional снят.**

---

## 1. Условия verify → expected / observed / вердикт

| Условие | Expected | Observed (файлы/код/JSON) | Вердикт |
|---|---|---|---|
| **§5.1 / §5.5 — cold-context** | fresh context/кейс, **без raw pre-call**, единственный F1-вызов — `ensureF1Source`; внутри ensure реально decode+analyze; `rawShaCold==rawShaWarm`, frames/contour SHA cold==warm 12/12; `stabilizeHits==1`; изоляция; asserts | `cold_addendum.mjs`: `newContext()` на кейс (`:111`), evaluate: `clearF1Source/clearVocalsFramesCache/clearDecodedCache` → fetch WAV → **`ensureF1Source`** (`:171`) → только ПОСЛЕ него `analyzeVocalsFrames` (`:176`, cache-hit). `cold-run.json`: `runId=20261216c`, `rawBeforeEnsure:false`, `coldContext:true`, `scriptSha==файл` (`c5dae599…`), `allPassed:true`, `failures:[]`. `ms.ensure` **18–2099 мс** (Σ 7019; warm raw Σ 5862 + оверхед), `rawAfterEnsure` **0 мс 12/12**, `rawShaCold==rawShaWarm` 12/12, frames/contour SHA cold==warm 12/12 (файлы `out/cold/SYN-xx/` = warm SHA), `stabilizeHits=1`/`pauseFunctions=['stabilizeFrames']` 12/12, `cleared` 3/3 true, `trackUrlsReady=null`, events 0, `idbTotalRecords=0`, `evalAttempts=1`, identity 48000/1024/2048/gen1/Y, keysEqual, no contentHash/algorithmVersion, wavSha==manifest 12/12, counts 12/12. `pageErrors:0` ×12; console 401 в 9/12. | **PASS** — «ensureF1Source end-to-end (cold decode)» подтверждён независимо |
| **§5.2 — F-M5 inherited = F-M4b** | явная строка «одна находка 2/117, два статуса» в md и json; связь в `validation.json` | md §7.3 (строка «ОДНА находка — два статуса… 2/117, [140,210], t=3.008/4.5013; F-M4b report-only; inherited gate FAIL») и §9; `validation.json.cases['SYN-08'].details.sameFinding` + `F-M4b.sameFinding` + `F-M5.inherited.sameFinding` (`sameFinding:true`, `sameIndicesAsF_M4b:true`, статусы); report json `fixes`/`findings` | **PASS** |
| **§5.3 — consoleErrors** | убрать «consoleErrors: 0»; указать факт 401 | md §3: «`pageErrors: 0` ×12; `consoleErrors`: `Failed to load resource: 401` (dev auth refresh) в **10/12** (без SYN-03, SYN-04) — resource load, не F1-ошибка; в asserts не входит. В cold — 9/12». Сверено по `r1-run.json` (10/12, без SYN-03/04) и `cold-run.json` (9/12) | **PASS** |
| **§5.4 — lag*=0** | declared (не measured) | md §5 и §10: «`lag* = 0` — declared (не measured)»; `validation.json`: `defs.lag = "lag* = 0 — DECLARED (not measured)…"`, `F-M8.lagDeclared:true`, `lagMeasured:false`; `validate_f1rt.py:136,271` | **PASS** |

**TREE cold-run:** before `37f3240` (dirty 466, src 82) → after `e07b10b` (dirty 465, src 82). HEAD сменился внешним `_h`-снимком 007: коммит `e07b10b` от `2026-12-16 21:21:04 +0300` (внутри окна cold-run `18:20:38–18:21:16Z` = 21:20:38–21:21:16 local), изменён **только** `team-m/HANDOFFS/HANDOFF-CURRENT.md`; `git diff 37f3240..e07b10b -- src/` пуст; src porcelain 82→82; served/source SHA совпадают с warm. Причина и следствие объяснены в отчёте/аддендуме — не красный флаг.

## 2. Целостность и SHA (все совпали)

| Артефакт | SHA-256 (факт) | Сверка |
|---|---|---|
| `006-...REPORT-...md` v3 | `a5a8cdd36541e3f673460d410bbddb08b0dc6dfbfbc7689a0ef3dd11b8abeacf` | == 007 ✓; == json `sha256['report.md']` ✓; 371 стр. |
| `006-...REPORT-...json` v3 | `43150043009760868c2d4d4448249e6a99aae706cb5324c6acbc7ce97bf6a332` | == ✓ |
| `006-...COLD-ADDENDUM-...md` | `18c8c183a4c93552d8d4298d003926bf6c600b97121048b109bd585380291b2b` | == ✓; == addendum json `sha256['report.md']` ✓; 62 стр. |
| `006-...COLD-ADDENDUM-...json` | `60e3002dc3d8ba8b84326f9990ba8f7bf25179f0941d9e9ab5648dcb2aa87bf9` | == ✓ |
| `cold_addendum.mjs` | `c5dae5991927c2415a2cf250a55da7b00cfe057c13ad905d9777258c94cf382f` | == `cold-run.scriptSha` == sha файла ✓ |
| `out/cold/cold-run.json` | `4eeda23f23c8d74982f2908e996bff4de48b5a22514441451ae55b83234e4a97` | == ✓ |
| `out/validation.json` | `6b425ee4f2a0122e3b732757562c25a55703807a47c5e3e8452ede7e8ea6beac` | == ✓ |
| `validate_f1rt.py` | `6df5a29c1aac3988ecc418c1a632fca3d759193092c3005648e8f7e98dcd1768` | == ✓ |
| `r1_capture.mjs` / `r0.test.ts` | `c6e761fb…` / `6d8c71f8…` | без изменений ✓ |
| `out/r1-run.json` / `out/r0-compare.json` | `3aa35c01…` / `49d73fb2…` | без изменений ✓ |

- Кейсовые файлы cold: `cold-run.cases[].sha256` == фактические `out/cold/SYN-xx/{raw-frames,f1-frames,f1-contour}.json` == `call-meta.sha256` 12/12 ✓; и равны warm SHA 12/12 ✓.
- `validation.json` изменения аддитивны: `defs.lag` declared, `F-M8.lagDeclared/lagMeasured`, `sameFinding`-блоки; пороги §4 и определения не менялись.

## 3. Числа и вердикты — не изменились

- Независимый пересчёт из сырых JSON (`f1-contour/f1-frames` + `truth`) против нового `validation.json`: **0 расхождений** по всем 12 кейсам (F-M1 N/MAE/median/p95/max, bias, F-M2/F-M3, F-M4a/b/c + breakdown, F-M5 SYN-08 firstVoiced/inherited/breakdown, F-M7, grid, voicingDiag, SYN-01 in-range 100%/0.3818).
- Пороги §4 в `validation.json.criteria` — те же (95/10/0/0/80; 35; 5/0; 0; 0; 25/0; 25/0; 50/100; 1/0; 90/90; 2/2), не менялись.
- Вердикты: **PASS 11 / FAIL 1 (SYN-08)**, `overallDraftVerdict: FAIL` (пороги §4 DRAFT, не gate/не QG PASS). SYN-08 first voiced `[7.36,13.74,6.26,11.91,26.26]` (26.26>25), inherited 2/117 (leading 0/23 · inter_tone 2/94, [140,210]); SYN-07 −12 PASS (0.6417), −6 KNOWN-S-FINDING; SYN-01 probes 58 0/89 · 1080 89/89; SYN-09 SNR0 white 1.12% / pink 55.06%; SYN-11 80/120 100%, 40 INCONCLUSIVE, 60 report-only; `contour.notes` 10 (matched 120 мс 10/10); SYN-12 delay 0/0.
- Diff v2→v3 md: изменения только в формулировках/новых разделах (статус, §0.8, §3 console, §3A cold, §5/§10 lag declared, §7.3/§9 одна находка, §10 cold qualification, §11 артефакты/SHA); таблицы §6 не менялись.

## 4. Ограничения и что НЕ доказывает

- Только SYN-01..12, только Y, dev `:3000/beLive/`, served 3/13 D1-база (10/13 без D1-базы); один warm-прогон + один cold-прогон (12 кейсов каждый).
- Не A/held-out, не реальная музыка, не live-mic, не X, не Phase 3b, не P4, не QG PASS (draft §4, не gate). Повторяемость браузерных прогонов не измерялась (R0 проверяет детерминированный tail).
- Косметика (не блокер): в report json `notVerifiable` осталась одна старая строка «E policy: … lag*=0 fixed» при уже исправленных md/defs/`F-M8` (declared); на числа/вердикты не влияет.
- Настоящий recheck — read-only: capture/R0/validator не перезапускались; пересчёт — независимая реализация по определениям.

## 5. Итог

- **Условия verify §5.1–5.5:** все 4 закрыты (cold-context подтверждён независимо; same-finding строка и связи; consoleErrors факт; lag declared).
- **Провенанс/целостность:** PASS (все SHA, scriptSha, tree/commit-нота, warm-артефакты без изменений, cold 12/12).
- **Числа:** CONFIRMED — 0 расхождений, вердикты и пороги не менялись.
- **Вердикт: CONFIRMED. Provisional снят.** Числа 006 можно подписывать как draft-оценку §4 (PASS 11 / FAIL 1, SYN-08; overall draft FAIL; не gate/не QG PASS).
- Дальше — по решению 007/OWNER: CEO-MIRROR → 007Git push `ceo-view` → пинг CEO (не мой контур; я документы/verify).

— 702_1, 2026-12-16 (READ-ONLY recheck; код/Git/runtime/артефакты 006 не менялись)
