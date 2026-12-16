# PHASE 3a · D1 PROVENANCE CHECK (по поручению CEO REPLY 02 §10.1) · 2026-12-16

**Режим:** read-only (grep/python-чтение JSON; ничего не менялось; golden #1 и rev 3.4 не тронуты).
**Вопрос:** присутствует ли фактически `callFrameId` в исходных raw-артефактах golden #1 / cdpLog / capture #2, несмотря на формулировку `GOLDEN-REPORT.md:47`?

## Проверено

1. `team-m/reports/phase3a-golden-2026-12-15/golden-04-offline-v2.json`:
   - `lCapture`: `method:"cdp-caller(B3-preCallSourceObserved)"`, `status:"preCallSourceObserved"`, `servedUrlByMethod` (B2/B3), `servedLineCDPByMethod` (B2:99, B3:[368,580]), `L_actual_sha256: dd5e37e9…`, `matchesRecomputedL:true`, `sameCallAsC:true` — **`callFrameId` НЕТ**;
   - `cdpLog`: `hits:4`, `hitLog:[{hitId:"B0",line:397,functionName:"frameStream",caller:"analyzeVocalsFrames"},{hitId:"B1",line:26,functionName:"toOfflineFrames"},{hitId:"B2",line:99,functionName:"applyReferenceLine"},{hitId:"B3",line:368,functionName:"pull"}]`, `servedModuleSha` (useLivePitchFeed `b367e54f…`, reference-line-feed `5637a970…`), `breakpointIds: []` — **`callFrameId` НЕТ, `breakpointId` пуст**;
   - `rProvenance`: `b1HitId:"B1"`, `rowsSha256`, `rowsLength:18583`, `b3HitId:"B3"`, `cSha256` — `callFrameId` нет.
2. `team-m/reports/phase3a-golden-2026-12-15/raw/meta.json` (и `raw/R,C,L.json`): ключи `pcm/excerpt/opts/lengths/firstTimeSec/lastTimeSec/lastExpected/lEq/statsDetEq/statsDet/sameOffline/baseSr/fieldBad` — `callFrameId` нет.
3. `team-m/reports/phase3a-golden-2026-12-15/GOLDEN-REPORT.md:47`: прямо зафиксировано «`callFrameId`/breakpointId в этом захвате не сохранялись в файле (сохранены hitId/line/functionName; `cdpLog.hitLog` в golden)».
4. `team-m/reports/phase3a-golden2-2026-12-15/` (capture #2): `raw/B0-meta.json`, `B0-caller.json`, `B1-meta.json`, `B2-stats.json`, `B3-meta.json`, `capture2-result.json` — `callFrameId` нет; в `capture.js` он используется как локальная переменная при `Debugger.evaluateOnCallFrame`, но в raw/meta не сохраняется.
5. Поиск `grep -rIl "callFrameId"` по `team-m/` и `~/projects/*`: находит только нормативный текст контракта (`PHASE-3A-CONTRACT-v2.md` / rev 3.4 §2.6 D1, строки 187/314/326), признание в `GOLDEN-REPORT.md:47`, код `capture.js` и состояние CEO-MIRROR. Ни одного raw-артефакта с фактическим `callFrameId` не найдено.

## Вывод 007

- **D1 BLOCKED подтверждён по букве контракта:** golden #1 содержит положительные утверждения (`matchesRecomputedL=true`, `sameCallAsC=true`, `cdpLog.hits=4`), но обязательный по §2.6 D1 `callFrameId` отсутствует, `breakpointIds: []`. CEO прав: без `callFrameId` golden не проходит D1 → финальный ACCEPT P0–P3 withheld.
- Отсутствие — не признак подделки: `hitId`, line/functionName/caller, `servedModuleSha`, `servedLineCDPByMethod`, `L_actual_sha256` и `rProvenance` в наличии; `callFrameId` не сохранялся на этапе захвата (только рантайм-переменная).
- В capture #2 (golden2) `callFrameId` также не сохранён в raw (хотя фактически использовался). Ретро-заполнение невозможно без нового захвата; golden #1 и rev 3.4 не редактируются.

## Варианты для OWNER (решение — только OWNER)

- **(A) Новый producer capture с полным provenance** (B0–B3 с сохранением `hitId` + `breakpointId` + `callFrameId` + `cdpLog` + shaC/shaL) — отдельный OWNER GO на runtime/браузер; golden #1 остаётся историческим; новый capture — отдельный артефакт (новый golden id), не замена задним числом.
- **(B) Формальное решение OWNER по отклонению** (waiver/errata: зафиксировать, что D1 не выполнен в части `callFrameId`; golden признан невалидным по D1 либо D1 трактуется отдельным решением без переписывания контракта) — без редактирования D1/rev 3.4/golden #1.
- Решение 007: не выбирать за OWNER; оба варианта честные, различаются стоимостью (A — runtime-прогон, B — только документ).

## Дополнительно (из CEO REPLY 02 §10)
- Errata rev 3.4 (историческая строка «GO не выдан; запусков нет») — отдельный документ, rev 3.4/golden не менять; текст готовит CEO, OWNER утверждает.
- Voice fix contract — на основе TASK-02 + атаки 002 + PROBE-006; до отдельного OWNER GO — только спека, без patch.
- QG F1 v0.2 — формальная схема/denominators/event definitions/margins/held-out; detector не трогать.

— 007, 2026-12-16
