# STAGE4 · 009 FINAL REVIEW · F1 RUNTIME VALIDATION · 2026-12-16 (READ-ONLY)

**ВЕРДИКТ: ОТЛОЖЕНО (PASS С УСЛОВИЯМИ по цепочке+плану запуска; отчёт 006 — PARTIAL/provisional, числа не подписаны до rerun).**

## Против (на момент чтения, до rerun)
- **script↔artifact mismatch НЕ закрыт:** `out/r1-run.json` старой схемы (`:6-10 breakpoint`, `:66-70 ms.raw=0`, нет `pageUrl` в шапке; `wavSha256` есть, но нет `framesLen/pointsLen/pauseFunctions`), текущий `r1_capture.mjs:179-211` пишет `timingsMs/keysEqual/stabilizeBreakpoint/pageErrors` и НЕ пишет `wavSha256/framesLen/pointsLen`; отчёт ссылается на старый `a4806436…` (`006:39,45`).
- Текущий `r1_capture.mjs` НЕ содержит обязательных полей checklist v2: `scriptSha/HEAD/branch/porcelain`; `wavSha256==manifest` assert; `trackUrlsReady`/events/IDB; `framesLen/pointsLen` в run-meta; assert `ms.raw>0`.
- `r0.test.ts:43-48,71` всё ещё хардкодит 48000, не читает `call-meta.identity`, не пишет/ассертит `rawShaR1==rawShaR0`; `r0-compare.json:19-34` без `rawShaR1/rawShaEqual`.
- `validate_f1rt.py:438-443` inherited = все truth-unvoiced∩F1voiced (тот же числитель F-M4b 2/117), не маска «центр в предшествующей тишине» CEO, нет разбивки ведущая/межтоновая; F-M7 `:663-679` gap-glue = оверлап >50 мс (нет «точки до и после + ≥1 внутри»), matched без interior/pitch; таблицы `contour.notes` нет; `gridMaxAbsMs` без assert ≤0.5 мс; `'lag':0` declared, не measured.
- `006:15,272` — обобщённая «served SHA = golden/D1» (нужно 3/13 + «нет D1-базы» для 10); `006:262` — «не блокирует общий draft-PASS» при общем draft-FAIL (`:257`) — поправить.
- Checklist-риски: F-M4b «all truth-unvoiced» vs «фрейм-метрики по E» vs design «интерьер/тишина» — нужна явная оговорка M4b вне E; SYN-01 §5.1 строка PASS по всему interior (включая 58/1080/MAE 92) vs gate in-range 12 (§5.5) — двусмысленно; F-M5 inherited и F-M4b — одни и те же 2 кадра (один gate, другой report-only) — нужна строка; `lag*=0` нельзя печатать как измеренный.

## Соответствие CEO/OWNER
В целом ок: draft-пороги не gate (006:6,292); 58/1080 report-only; −6 дБ KNOWN-S-FINDING gate:False (`validate_f1rt.py:406-408`); SYN-13 нет; только Y; X NOT-VERIFIABLE (006:284); не gate Phase 3b (006:278); F1≠offline (006:279). Расхождения: D1-обобщение (:15,272) и :262.

## Условия возврата к 702_1 (verify после rerun 006)
1) Новые SHA: `r1_capture.mjs` ≠ cd37d5e4…, `r0.test.ts` ≠ 4ab8b70a…, `validate_f1rt.py` ≠ 22e0c912…, `out/r1-run.json` ≠ a4806436…, `r0-compare.json` ≠ be2d16e1…, `validation.json` ≠ 448432e6…; `scriptSha` внутри r1-run.json == SHA файла == SHA в отчёте; HEAD/branch/porcelain до-после.
2) r1-run схема == скрипту; `ms.raw>0` 12/12; `pageUrl`/`locationSearch=''`/Y/DEV/UA; `wavSha256==manifest` 12/12 (assert в скрипте); rawLen==framesLen==pointsLen==truth; grid≤0.5 мс assert; `stabilizeHits==1`, `pauseFunctions==['stabilizeFrames']` 12/12; events=0/trackUrlsReady=null/IDB пуст; identity 48000/1024/2048/gen1; contentHash/algorithmVersion отсутствуют.
3) `r0.test.ts` читает `call-meta.identity`, ассертит 48000/1024/2048/gen1/Y/keysEqual + `rawShaR1==rawShaR0`; `r0-compare` содержит rawShaR1/rawShaR0/rawShaEqual; frames/contour equal 12/12; SHA f1-* == r0-*.
4) validate перезапущен после R1/R0; числа совпадают с provisional или изменение объяснено; в отчёт: inherited-маска «центр в предшествующей тишине» + разбивка; отдельная таблица `contour.notes`; F-M7 interior/pitch + gap-glue «до/после+≥1 внутри»; явный знаменатель M4b и отличие от E; SYN-01 gate=in-range отдельной строкой; `lag*=0` declared (не measured); D1 только 3/13; −6 дБ не причина draft-FAIL (FAIL=SYN-08); убрать provisional только после п.1–4.
**Красные флаги → STOP/PARTIAL:** старые SHA при заявленном rerun; любой отсутствующий assert/mismatch; ms.raw=0; stabilizeHits≠1; rawShaR1≠rawShaR0; R1≠R0; метрики изменились без объяснения; правки определений/порогов после чисел; сохранённая обобщённая D1-формула; заявлен QG PASS/Phase 3b gate.

## Что верно у 001/002
001 — исполнимый run-spec и границы (SHA source/served, NOT-VERIFIABLE, свежий context); 002 — реальный script↔artifact mismatch, ошибка единиц в design, дыры F-M5/M6/M7/M8, D1-ловушка (все подтвердились кодом).

## Что добавляет 009 (не предложено сторонами)
(а) при порядке «raw ДО ensure» вызов `ensureF1Source` получает `analyzeVocalsFrames` cache-hit (`keysEqual:true`) → внутренний decode внутри ensure НЕ исполняется → «ensure end-to-end» частично круговой; минимально закрыть двумя независимыми свежими контекстами (`rawShaA==rawShaB`) либо честно оставить decode-доказательство за отдельным raw-вызовом; (б) скрипт до rerun заморозить по SHA и записать его self-SHA и HEAD внутрь артефакта; (в) F-M5 inherited и F-M4b числитель совпадают (2/117) — печатать явно как одну находку с двумя статусами.
