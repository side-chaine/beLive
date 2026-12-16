# STAGE2-002 · F1 RUNTIME VALIDATION · ADVERSARIAL REVIEW · 2026-12-16 (READ-ONLY)

**Вердикт: ТРЕБУЕТ ПАТЧА** — план исполним, R1≡R0 в артефактах подтверждён, но до подписания чисел нужны патчи (провенанс скрипта, единицы `e`, определения F-M5/M7/M8, маски/знаменатели, изоляция/wavSha/события, D1-совпадения served SHA).

## 1. Проверка цитат STAGE1-001
- Верно: `ensureF1Source` export :134; opts `:142-146` (нюанс: `octMode` до spread `args.opts` — переопределяется; `octaveDipLift` после; `?octmode=` в DEV переопределяет `:149-152`); `optionsKey` без chunkSec (`upcoming-notes.ts:803-836`); Y default (`ab-variant.ts:7-9`, `dev-diagnostics.ts:6,59-61`); `f1Cache :128,161,183`, `clearF1Source :187`; `pcmCache :839,842` (`clearDecodedCache`), `vocalsFrameCache :840,915`; `vocalsCache :863,865` = notes; один `stabilizeFrames :169`, `analyzeVocalsFrames :882-913` без него, не мутирует `:409`; `frame.voiced=midi!==null` vs contour `conf>=lineConfFloor` (`f1-source.ts:60,67,75`, `buildContour.ts:87`); R1 vs R0 только `dec.sampleRate` (`:172,177`) при 48000/1024/2048; call-meta без `contentHash/algorithmVersion` (`:173-181`); truth grid/кол-во; F-M6 conflict with `contour.notes` (300/2/128); SYN-08 manifest старая формулировка — не цитировать.
- **Неточно у 001:** `installF1Precompute` — `f1-precompute.service.ts:261-262` читает snapshot при install; есть IDB `load/saveF1PersistentRecord` (`:180,220`) → нужен свежий context + пустой IDB (не только «события нет»).

## 2. Удары
1. **КРИТИЧНО · провенанс:** `out/r1-run.json` **не соответствует** `r1_capture.mjs` на диске (скрипт: `stabilizeBreakpoint/keys/cacheSame/timingsMs.ensure`, нет `wavSha256`; артефакт: `breakpoint/keys/cacheCheckSameObject/pauseFunctions/wavSha256/framesLen/ms:{ensure,raw,cacheCheck}`). Плюс `ms.raw=0` во всех 12 кейсах (при вызове raw до ensure невозможно); нет `scriptSha/HEAD/pageUrl`. → 702_1 требует SHA исполненного скрипта; rerun текущим скриптом или явное признание версии + сверка `sourceShas` r1-run с текущими файлами; без этого числа не подписывать.
2. **КРИТИЧНО · единицы:** design §3: `e_i = point.cents/100 − truthMidi` — это полутона, но помечено `(¢)`, а пороги `[950,1450]¢`, `200<|e|<950`, `≥1450` → ×100 путаница (ложный PASS/FAIL). → зафиксировать `e_cents = point.cents − truthMidi*100`, все пороги/MAE/bias в ¢; формула и единица в отчёте.
3. **F-M5:** «первый voiced после тишины» не отделяет унаследованный voiced-кадр (центр в тишине) от первого кадра тона; «первые 2 кадра» — truth- или F1-voiced; знаменатель inherited. → pre-register: gate = первый `contour.points[].voiced` с центром внутри truth-tone; transient = первые 2 truth-voiced кадра тона отдельно; inherited = F1 voiced с центром в truth-unvoiced; знаменатель — перечислить точные множества (ведущая+межфразовая тишина; печатать оба варианта, gate по CEO-канону).
4. **F-M4b/F-M7/F-M8/маски:** truth voicing = ровно `truth.frames[].voiced`; interior-маска 50/100 мс применяется к числителям и знаменателям; SYN-10 — все 92 кадра; `lag*=0` зафиксирован (≠0 — диагностика; argmin MAE QG v0.2.3 §3.1 не пересчитывать); F-M7 matched = overlap ≥50% truth-сегмента по interior-точкам (питч отдельно); gap-glue = F1-сегмент имеет точки до и после truth-тишины >50 мс и ≥1 точку внутри неё.
5. **R1-изоляция не доказана полностью:** нет `wavSha=manifest` из текущего скрипта, нет проверки `trackUrlsReady`/snapshot и пустого IDB; breakpoint после 800 мс boot; `pageErrors` не доказательство отсутствия события. → в отчёт/мету: `wavSha256==manifest` по каждому кейсу; `trackUrlsReady==null`; список событий пуст; `pageUrl` и `locationSearch===''`; `stabilizeHits==1`; `pauseFunctions==['stabilizeFrames']`; `cleared` все true; свежий context; IDB пуст/нет `fromCache`.
6. **Что 006 может посчитать не так:** метрики по `frame.voiced` вместо contour-points; F-M6 по `contour.notes` вместо round-run; pairing по времени/offset вместо индекса; переопределение truth-voicing; пересчёт `lag*`. → pairing строго по индексу после assert count equal + `max|t−truth|≤0.5 мс`; F1 voiced только из contour-points + отдельно `rowVoiced`/`depth>0.5 dropped`; F-M6 primary по design, `contour.notes` отдельной таблицей; truth.voiced не переопределять.
7. **Документальные ловушки:** design путь `f1-runtime` vs факт `f1rt/`; «served SHA = golden/D1» — D1/SYN знает только 3 модуля (`upcoming-notes be0da8aa…`, `reference-line-feed 5637a970…`, `useLivePitchFeed b367e54f…`), у `f1-*`/`pitch/*` базы D1 нет; пороги §4 DRAFT → вердикт measurement по draft-порогам, не «QG PASS»; −6 дБ KNOWN-S-FINDING показывать; 58/1080 report-only; SYN-13 нет; X нет; SYN-08 manifest-формулировку не цитировать; не смешивать с offline SYN/STAB-01; Phase 3b NOT-VERIFIABLE.
- **Усиление:** `r0.test.ts` читает `identity` из `call-meta.json` и ассертит 48000/1024/2048/Y (не хардкодит); в `r0-compare.json` явно `rawShaR1==rawShaR0` (сопоставить с `r1-run` sha).

## 3. Обязательные патчи к приёмке отчёта 006 (до подписания чисел)
1) Провенанс: SHA скрипта/HEAD/`src`-porcelain на момент; соответствие `r1-run.json` ↔ текущий `r1_capture.mjs`; объяснить `raw=0` или rerun.
2) `sourceShas` r1-run == текущие sha256; served: 3 совпадения с D1 + явно «нет базы D1» для остальных; served ≠ source — разные уровни.
3) `wavSha256==manifest` 12/12; `rawLen==framesLen==pointsLen==truth count`; `max|t−truth|≤0.5 мс`; `identity` целиком (48000/1024/2048/generation 1/optionsKey/variant Y/URL без query); `contentHash/algorithmVersion` отсутствуют (явно).
4) R1≡R0: sha `f1-frames`/`f1-contour` == `r0-frames`/`r0-contour`; `rawShaR1==rawShaR0`; расхождение — finding.
5) Единицы и определения F-M5/F-M6/F-M7/F-M8 зафиксированы ДО чисел; N/знаменатели у каждого.
6) F1-voiced строго по `contour.points[].voiced` (`conf>=0.5`); отдельно `rowVoiced`/`depth>0.5 dropped`.
7) Чек-лист статусов: пороги DRAFT; 58/1080 report-only; −6 дБ KNOWN-S-FINDING; SYN-08 inherited/transient раздельно; SYN-13 нет; X нет; contour 'F1-runtime'/params Y; не смешано с offline med7nc/SYN/STAB-01; NOT-VERIFIABLE.
8) Путь отчёта один: `quality-gate/f1rt/006-F1-RUNTIME-REPORT-2026-12-16.md` (+json), ссылка на расхождение с design `f1-runtime`; per-case `call-meta` дополнен ссылкой на `r1-run.json` sha.

## 4. Для reconcile/009
1) Принять таблицу §1; исправить `installF1Precompute` (snapshot + IDB) и `?octmode=` override.
2) Внести pre-register: `e_cents`, `lag*=0`, F-M5/F-M6/F-M7, маски/знаменатели, pairing по индексу, truth.voicing из truth.frames.
3) Потребовать provenance-пакет и сверку `r1-run.json` ↔ `r1_capture.mjs`.
4) Потребовать раздельную таблицу: D1-совпадения served SHA (3) vs остальные; source vs served; HEAD-снимок.
5) Чек-лист DRAFT/report-only/KNOWN-S-FINDING/не-gate-P3b; запрет «served=golden/D1» для 13 модулей.
6) 009 — только после закрытия п.1–5; при несовпадении script↔артефакт — PARTIAL, не PASS.
