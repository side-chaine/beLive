# 702_1 · F1 RUNTIME KNOWN-TRUTH VALIDATION · INDEPENDENT VERIFY · 2026-12-16 (READ-ONLY)

**От:** 702_1 · **Кому:** 007, OWNER, CEO (через 007)
**Объект:** `team-m/reports/quality-gate/f1rt/006-F1-RUNTIME-REPORT-2026-12-16.md` (`81b5da338fa4adf71188a40814e6083a2a96e549429a6ddccad404b92df88d65`) + `.json` (`7e42bd935fb53e5fb93b9ce8282b61c3ffb81f612c38023a1b59b214b6971f6e`), canonical rerun `runId=20261216b`.
**Основание:** OWNER §22–23 (`007-OWNER-DECISIONS-2026-12-16.md`); design v0.2 (`0727ae15…`); CEO REPLY-06 (`6f461d2e…`); цепочка `STAGE1-001` → `STAGE2-002` → `STAGE3-001-RECONCILE` (`7beb4493…`) → `STAGE4-009` (`0044d141…`).
**Режим:** READ-ONLY; код/Git/runtime/артефакты 006 не менялись; пересчёт — в памяти/вне репо.

**TREE-ID START:** `pitch-solutions-2026-12-10` · HEAD `37f324059dd51200e5c0fd7bff9b0ad76692be74` · dirty 465 · src porcelain 82.
**TREE-ID END:** `pitch-solutions-2026-12-10` · HEAD `37f324059dd51200e5c0fd7bff9b0ad76692be74` · dirty 465 · src porcelain 82.

**ИТОГОВЫЙ ВЕРДИКТ: CONFIRMED WITH CONDITIONS по провенансу и числам; PARTIAL по заявлению «ensureF1Source end-to-end (cold decode)».**
**Подпись чисел 006: ДА** — как draft-оценка §4 (PASS 11 / FAIL 1, SYN-08; overall draft FAIL; пороги DRAFT, не gate/не QG PASS) — после правок формулировок §5 (п.1–3). Если подпись требует именно «ensureF1Source end-to-end закрыт» — **НЕТ** до cold-context addendum либо снятия/квалификации заявления.

---

## 1. Целостность и SHA (все совпали)

| Артефакт | SHA-256 (факт) | Сверка |
|---|---|---|
| `006-...REPORT-2026-12-16.md` | `81b5da338fa4adf71188a40814e6083a2a96e549429a6ddccad404b92df88d65` | == заявлено 007 ✓ |
| `006-...REPORT-2026-12-16.json` | `7e42bd935fb53e5fb93b9ce8282b61c3ffb81f612c38023a1b59b214b6971f6e` | == ✓ |
| `r1_capture.mjs` | `c6e761fb1b21d1ee193b24b4be7cda07dbf0834f174cb8ce10e012f44a4a78b1` | == `r1-run.scriptSha` == sha файла == отчёт ✓ |
| `r0.test.ts` | `6d8c71f860b6c60851439cb7ab0f8d84a390d5b1b8f954dfa6acf45971782001` | == ✓ |
| `vitest.config.ts` | `21d998f5a7493a8254e21a374d5c117678c8ecc9753177e52e47c25fe4332352` | == ✓ |
| `validate_f1rt.py` | `05eb1294c75e0e3b1ed30f6030d77b528c1d7e44f663d4daa8a1356ef7f636b8` | == ✓ |
| `out/r1-run.json` | `3aa35c01b52ab178e7d8306867cff465b89a6df0bc36ac8235e14533634c397c` | == ✓ |
| `out/r0-compare.json` | `49d73fb2b861b00e29e4bd49691c17d94cab742ec983ce0fb5b3ab75dc6a2b50` | == ✓ |
| `out/validation.json` | `55d3c6701d3c604ec810bcc121e91c3ffe848d8ab71a18623f92c4e129713159` | == ✓ |
| `out/validation.log` | `60985a3a27dca421b762a44468db1d69da8dc460b89ce54dd9c79bb14a74b936` | == ✓ |

- `r0.r1RunSha256` == sha `r1-run.json` ✓; `r0.r1ScriptSha256` == sha `r1_capture.mjs` ✓; `scriptSha` считается скриптом из своего файла (`r1_capture.mjs:20,31`) — self-SHA ✓.
- `tree.before == tree.after`: branch `pitch-solutions-2026-12-10`, HEAD `37f3240…`, dirty 465, srcPorcelain 82 ✓; run 16:59:23.826Z → 16:59:56.656Z; хронология mtime: truth/manifest 17:56 → `r1_capture.mjs` 19:59:13 → run 19:59:23–56 → `r0.test.ts` 20:01:36 → `validate_f1rt.py` 20:04:31 ✓.
- golden #1 не тронут: `raw/R.json` `9fcb9f56…` ✓, `layer-R` `74dbf938…` ✓, `layer-L` `dd5e37e9…` ✓.
- SYN входы: `manifest.json` `e2218721…` ✓, `SHA256SUMS.txt` `219fdcd3…` ✓, `sha256sum -c` **26/26 OK** ✓; `wavSha==manifest` 12/12 ✓.
- design v0.2 `0727ae15…` ✓; CEO REPLY-06 `6f461d2e…` ✓; STAGE2 `d905ba4d…` ✓; STAGE3 `7beb4493…` ✓.
- `sourceShas` 13/13 == `sha256sum` файлов `src/` ✓; served vs source раздельно ✓; D1-база (`syn/out/capture-run.json servedShas`) — ровно **3 модуля** match (`upcoming-notes` `be0da8aa…`, `reference-line-feed` `5637a970…`, `useLivePitchFeed` `b367e54f…`), 10 — «нет D1-базы» ✓.
- Кейсовые SHA: `r1-run.cases[].sha256` == фактические `raw-frames/f1-frames/f1-contour.json` == `call-meta.sha256` 12/12 ✓; `r0-compare.cases[].r0Sha` == фактические `r0-frames/r0-contour.json` 12/12 ✓.

## 2. Checklist v2 (STAGE3 §2) и условия возврата STAGE4 — expected / observed / вердикт

| # | Ожидание | Наблюдение | Вердикт |
|---|---|---|---|
| 1 | Провенанс: SHA скриптов/артефактов, scriptSha==файл, tree before/after, один R1, R0+validator после | §1; `r1-run.scriptSha==файл`; tree 465/82→465/82; хронология R1→R0→validate | PASS |
| 2 | R1 meta: pageUrl, locationSearch=='', DEV, variant Y, UA, fresh context | `http://localhost:3000/beLive/`, `''`, true, `Y`, UA; `freshContext:true` 12/12 | PASS |
| 3 | Изоляция: cleared все true; trackId уникален; generation 1; opts `{chunkSec:0.25}` | 12/12 (3/3 cleared; `f1rt-SYN-xx-20261216b`; gen 1) | PASS |
| 4 | trackUrlsReady==null; events=0; IDB пуст; persistent-кэш не читался | null 12/12; events 0 12/12; `idbTotalRecords=0` (app_state 0); precompute snapshot null 12/12 | PASS |
| 5 | `wavSha==manifest` механический assert 12/12 | 12/12 (assert в скрипте + перепроверка по manifest) | PASS |
| 6 | rawLen==framesLen==pointsLen==truth.frames.length | 12/12 (countsOk) | PASS |
| 7 | grid `max|tSec−truth|≤0.5 мс` assert | `gridMaxAbsMs=0.0` 12/12; assert в `validate_f1rt.py:83` | PASS |
| 8 | identity 48000/1024/2048/gen1/optionsKey; keysEqual; нет contentHash/algorithmVersion | 12/12; `identityHasContentHash:false`, `identityHasAlgorithmVersion:false` 12/12 | PASS |
| 9 | stabilizeHits==1; pauseFunctions==['stabilizeFrames'] 12/12; cache-check same object, extraPauses 0 | 12/12 (CDP) | PASS |
| 10 | ms.raw>0 12/12 (raw до ensure) | 10–1698 мс; ensure 2–4; cacheCheck 0 12/12 | PASS |
| 11 | r0.test.ts читает identity из call-meta; assert 48000/1024/2048/gen1/Y/keysEqual; rawShaR1==rawShaR0 | код v2 читает call-meta и ассертит; `rawShaR1==rawShaR0`, `rawShaEqual` 12/12 | PASS |
| 12 | R1≡R0: framesEqual && contourEqual 12/12; SHA f1-* == r0-* | 12/12 (`allEqual:true`; framesShaEqual/contourShaEqual/lensEqual) | PASS |
| 13 | validate перезапущен после R1/R0; числа не изменились | mtime 20:04:31 после R0 20:01:36; те же числа/SHA raw | PASS |
| 14 | Замороженные определения: e_cents=point.cents−truthMidi*100 (¢); truth.voiced=truth.frames[].voiced; pairing по индексу; lag*=0 фикс; type-7; V3 events n≥2/≥3/≥8; D_cov; E-наборы | `validate_f1rt.py:59-93`, `:103-160`, `:236-270`; lag declared 0, argmin не считается | PASS |
| 15 | Voicing: F1 voiced = contour.points[].voiced (cents!==null && conf≥0.5); отдельно rowVoiced и depth>0.5 dropped | assert `:80-88`; таблица §6.3 (12/12) | PASS |
| 16 | N/знаменатели: paired / truth-voiced(E) / all truth-unvoiced / all F1-voiced / truth-сегменты/ноты/шаги/тишины | §6.1–6.5; пересчёт совпал 0 расхождений | PASS |
| 17 | F-M5: gate first voiced ≤25¢; inherited (центр в truth-unvoiced) + разбивка leading/inter_tone; transient первые 2 кадра report-only | §7.3; `validate_f1rt.py:483-520`; [7.36,13.74,6.26,11.91,26.26]; inherited 2/117 (0/23 · 2/94) | PASS |
| 18 | F-M6: primary round-run n≥3; `contour.notes` — отдельная диагностическая таблица | §7.5; `validate_f1rt.py:650-674` (10 notes, matched 120 мс 10/10) | PASS |
| 19 | F-M7: matched ≥50% truth-сегмента; gap-glue до+после+≥1 внутри; matchedF1Segments, fragmentation, max unvoiced run | §6.5; `validate_f1rt.py:724-795`; пересчёт совпал | PASS |
| 20 | F-M4b: все truth-unvoiced + breakdown edge/cleanSilence | §6.2; `:246-260`; cleanSilence falseVoiced 0 во всех | PASS |
| 21 | D1: только 3/13; 10/13 «нет D1-базы»; нет обобщённого «served=golden/D1» | §1, §10; d1 в `r1-run.json` | PASS |
| 22 | Статусы: DRAFT/draft-оценка (не gate/не QG PASS); только Y; contour F1-runtime; −6 дБ KNOWN-S-FINDING не причина FAIL; 58/1080 report-only; SYN-13 нет; не смешано с offline/STAB-01; Phase 3b NOT-VERIFIABLE/не gate | §0.6, §8, §9, §10; `validation.json.contour='F1-runtime'` | PASS |
| 23 | Путь `f1rt/` (расхождение с design `f1-runtime` зафиксировано) | §0, §11; `pathNote` в json | PASS |
| 24 | F-M5 inherited и F-M4b — печатать явно как **одну находку с двумя статусами** (009 в) | данные совпадают (2/117, индексы [140,210]), но явной строки «одна находка — два статуса» нет ни в md, ни в json | **NOT MET (условие §5.2)** |
| 25 | Отчёт: `consoleErrors: 0` | факт: `pageErrors` пусты 12/12, но `consoleErrors` содержит `401 Failed to load resource` в **10/12** (не F1; не assert) | **MISMATCH (факт. правка §5.3)** |
| 26 | Заявление «ensureF1Source end-to-end (decode → analyze → stabilize → buildContour)» | decode и analyze внутри ensure — cache-hit; см. §3 | **PARTIAL (условие §5.1)** |

Красные флаги checklist (script↔artifact mismatch, ms.raw=0, wavSha≠manifest, trackUrlsReady/events/IDB hit, stabilizeHits≠1, rawShaR1≠rawShaR0, R1≠R0, identity mismatch, count/grid mismatch, подмена truth.voiced, метрики по frame.voiced, пересчёт lag, st/¢, смена знаменателей, D1-обобщение, правки после старта, заявлен QG PASS/Phase 3b gate) — **не сработал ни один**.

## 3. Круговая схема raw→ensure (ключевое от 009) — разбор по коду

**Факты кода:**
- `r1_capture.mjs:198-200`: `raw = analyzeVocalsFrames(blobUrl,{chunkSec:0.25})` **до** `ensureF1Source` (`:209`).
- `analyzeVocalsFrames` (`upcoming-notes.ts:882-892`): кэш `vocalsFrameCache` по `url` + `optsKey`; при совпадении — возврат без decode/анализа. `decodeVocals` (`:856-866`): кэш PCM `pcmCache` по `${url}|sr`.
- `ensureF1Source` (`f1-source.ts:148-185`): `decodeVocals(args.url, opts)` → `pcmCache` hit; `analyzeVocalsFrames(args.url, opts)` → `vocalsFrameCache` hit (тот же blobUrl; `chunkSec` в `optsKey` не входит, `keysEqual:true` 12/12); затем реально исполняются `stabilizeFrames` (CDP hit=1), `buildF1Source`/`buildContour`, запись `f1Cache`.
- `ms.ensure` 2–4 мс против `ms.raw` 10–1698 мс — подтверждает cache-hit.

**Вывод:** внутри `ensureF1Source` decode и analyze **не исполнялись** — они исполнены в raw-вызове Chrome на том же blob/модулях/опциях; ensure исполняет cache-lookup + stabilize + contour. Заявление «ensureF1Source end-to-end (decode → analyzeVocalsFrames → stabilizeFrames → buildF1Source → buildContour)» круговое: cold-путь ensure не проверен.

**Что признал 006:** §0.2/§3 — `ms.ensure` 2–4 мс, «analyzeVocalsFrames внутри ensure — cache-hit, keysEqual 12/12»; §10 NOT-VERIFIABLE и json `notVerifiable` — raw снят до ensure, «same optsKey -> ensure analyzeVocalsFrames cache-hit; single raw input per design C». **Но:** (а) не сказано, что `decodeVocals` внутри ensure — тоже cache-hit; (б) cold-путь ensure не помечен как NOT-VERIFIABLE; (в) §10 «Доказывает» и json `proves` всё ещё заявляют «ensureF1Source end-to-end (decode → …)» — противоречие с собственным §0.2/§10 NOT-VERIFIABLE.

**Достаточно ли для приёмки?**
- **Числа — да:** контур — подлинный выход `ensureF1Source` (served-модули, stabilize ровно 1 раз); raw — подлинный Chrome decode+analyze (`analyzeVocalsFrames`, те же blob/модули/optionsKey); R0 доказывает эквивалентность tail 12/12. Круговая схема не искажает измеренные F-M числа.
- **Заявление «ensure end-to-end» — нет:** cold-путь ensure (реальный decode внутри ensure) не исполнялся. Формально это «decode-доказательство за raw-вызовом», но заявление в отчёте этому не соответствует.
- **Вердикт/условие:** либо (A) cold-context addendum: свежий контекст, **без** raw pre-call, только `ensureF1Source` на 12 SYN WAV; снять raw/frames/contour SHA и сравнить с текущими (`rawShaCold==rawShaWarm`, frames/contour SHA equal) — ~30–40 с, закрывает 009 (а) полностью; либо (B) принять ограничение области и переписать заявление: «raw analyzeVocalsFrames (decode+analyze) + ensureF1Source warm-cache path (stabilize+buildContour); cold decode внутри ensure = NOT-VERIFIABLE». Рекомендую (A) как дешёвое; (B) допустимо для подписи чисел, если OWNER принимает ограничение.

**F-M5 inherited vs F-M4b:** числитель один — 2/117, индексы [140,210] в обоих (`F-M4b.indices == F-M5.inherited.indices`), t=3.008/4.5013; оба кадра — inter-tone сразу после конца тона (s02 конец 3.0; s03 конец 4.5), окно 2048 задевает хвост предыдущего тона. Маска валидатора = truth-unvoiced ∩ F1 voiced (все truth-unvoiced) + разбивка leading/inter_tone; для найденных кадров совпадает с CEO rec 5. В отчёте напечатаны раздельно (§6.2 и §7.3/§9) с одинаковыми числами, но **без явной строки «одна находка — два статуса»** (F-M4b report-only; inherited gate FAIL порог 0) → условие §5.2.

## 4. Независимый пересчёт и сверка таблиц

Пересчёт реализован заново по определениям (`e_cents = point.cents − truthMidi*100`, type-7, E-наборы, знаменатели) из `out/SYN-xx/{f1-contour,f1-frames}.json` + `syn/truth/*.json`; сверка с `out/validation.json`:
- **0 расхождений** по 12 кейсам: grid, voicingDiag (rowVoiced/pointVoiced/depth>0.5), `E.n`, F-M1 N/MAE/median(|e|)/p95/max, bias, F-M2 octave count, F-M3 gross/far, F-M4a/b/c, F-M4b edge/cleanSilence denominators и falseVoiced, F-M7 (truthSegments, f1Segments, matchedTruth/F1, silences, gapGlue/pairs, maxUnvoiced), SYN-08 F-M5 (firstVoicedECents, inherited count/indices/breakdown denominators), SYN-01 in-range coverage 100% (1069/1069), max 0.3818.
- Таблицы отчёта §6.1/§6.2/§6.3/§6.5 против `validation.json` — **0 расхождений** (в §6.5 только отображение округления: 92.86 vs 92.8571, 0.929 vs 0.9286).
- Ключевые числа подтверждены: SYN-08 first voiced `[7.36, 13.74, 6.26, 11.91, 26.26]` (26.26 > 25 → FAIL), inherited 2/117 (leading 0/23, inter_tone 2/94, [140,210]); SYN-07 −12 дБ: n=178, paired=178, median 0.2399, max 0.6417, 0 octave, 0 sustained → PASS; −6 дБ: 178/178 octave-down, median 1199.9962, max 1200.0047, 2 sustained (n=93, D_cov 2026.67 мс) → KNOWN-S-FINDING; SYN-01 probes: 58 Гц 0/89, 1080 Гц 89/89 (1199.9001/1199.899); SYN-09 SNR0: white 1.12% (1/89), pink 55.06% (49/89), p95 133.97/193.19; SYN-11 primary: detected 35, precision 100%, recall 87.5%, 40 мс 50% INCONCLUSIVE, 60 report-only, 80/120 100%; `contour.notes`: 10, matched только 120 мс 10/10; SYN-12 delay 0/0; вердикты 11 PASS / 1 FAIL (SYN-08), overall draft FAIL.
- `validation.log` совпадает с `validation.json.summary` и отчётом §8.

## 5. Условия

1. **(обяз., формулировка)** Снять/квалифицировать «ensureF1Source end-to-end (decode → analyze → stabilize → buildContour)» в §10 md и json `proves`: либо cold-context addendum (п.5), либо явно «raw analyzeVocalsFrames (decode+analyze) + ensure warm-cache path (stabilize+buildContour); cold decode внутри ensure = NOT-VERIFIABLE»; добавить, что `decodeVocals` внутри ensure — тоже `pcmCache` hit.
2. **(обяз., формулировка)** Добавить явную строку: SYN-08 F-M5 inherited и F-M4b — **одна находка 2/117** (кадры [140,210], t=3.008/4.5013), два статуса: F-M4b report-only; inherited gate FAIL (порог 0). В json — связать `F-M4b.indices` и `F-M5.inherited.indices` пометкой «same finding».
3. **(обяз., факт)** Исправить `consoleErrors: 0` (§3 md): фактически `pageErrors: 0 ×12`, `consoleErrors` — `401 Failed to load resource` в 10/12 (dev auth endpoint; к F1 не относится; не assert).
4. **(желательно)** Пометить `lag*=0` как **declared** (не measured); сейчас «зафиксирован» — приемлемо, но явная метка снимает вопрос 009.
5. **(опционально, для закрытия 009 а)** Cold-context addendum: fresh context/кейс, без raw pre-call, `ensureF1Source` только; снять `rawShaCold` (через cache-check или перехват) / frames / contour SHA и сравнить с текущими; 12 кейсов ≈30–40 с; после — обновить отчёт и SHA.

## 6. Ограничения и что НЕ доказывает

- Только SYN-01..12, только вариант Y, dev `:3000/beLive/`, один канонический R1-прогон (12 fresh context); served: 3/13 D1-база, 10/13 без D1-базы. Не A/held-out, не реальная музыка, не live-mic, не X, не Phase 3b, не P4, не QG PASS (пороги §4 DRAFT, не gate).
- Cold-путь `ensureF1Source` (decode/analyze внутри ensure) не исполнялся — только warm-cache; повторяемость браузерного capture не проверялась (R0 проверяет только детерминированный tail).
- `consoleErrors` 401 не расследовался (ожидаемый dev-ответ, не влияет на F1).
- Настоящий verify — read-only: capture/R0/validator не перезапускались (перезапуск перезаписал бы артефакты 006); пересчёт — независимая реализация по определениям, сверенная с JSON.

## 7. Итог

- **Провенанс/целостность:** PASS — все SHA, scriptSha, tree, SYN 26/26, golden #1, D1 3/13, source/served, R1≡R0 12/12, изоляция/счётчик/asserts.
- **Числа:** CONFIRMED — независимый пересчёт 0 расхождений; таблицы отчёта сходятся с `validation.json`.
- **«ensureF1Source end-to-end (cold decode)»:** PARTIAL — круговая схема признана 006 частично, но заявление в §10/`proves` не квалифицировано; cold-путь не проверен.
- **F-M5 inherited / F-M4b (2/117):** данные верны, но явной строки «одна находка — два статуса» нет.
- **Можно ли подписывать числа 006:** **ДА** как draft-оценку §4 (PASS 11 / FAIL 1, SYN-08; overall draft FAIL) — после правок §5.1–5.3; **НЕТ** для заявления «ensure end-to-end закрыт» без cold-context addendum или снятия заявления.

— 702_1, 2026-12-16 (READ-ONLY verify; код/Git/runtime/артефакты 006 не менялись)
