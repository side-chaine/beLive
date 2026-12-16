# PHASE 3a · D1 CAPTURE · VERIFY 007 · 2026-12-16

**Объект:** новый producer capture 006 (OWNER GO 16.12, вариант A) — `team-m/reports/phase3a-d1-capture-2026-12-16/`, capture id `g-d1-20261216-006`.
**Режим проверки 007:** read-only (sha256sum/grep/python; ничего не менялось). **Не заменяет golden #1** — отдельный артефакт.

## 1. Что снято (по отчёту 006 `REPORT.md` + файлам)

- `REPORT.md` — SHA `575cd3f6bfe76a4feca31391ff1ad7b2c20ce680175e9a35aec6b2151428bea4` (12:36)
- `cdpLog.json` — SHA `4b3befb01a59b0d7364d30789d76e8761b94a6973dcff630295cf810b98b5b7a`
- `capture-result.json` — SHA `f24cab8ca44b903023d455c9a419b6aac1e837427e3270314eb3bea7f5c626bc`
- `raw/` (B0/B1/B2/B3 meta, R/C/L raw, capture-run.json), `capture-d1.js`, `SHA256SUMS.txt`
- 4 хита B0–B3: `hitId`, реальный `breakpointId`, реальный `callFrameId`, url/servedUrl, line (served 397/26/100/369), functionName (`frameStream`/`toOfflineFrames`/`applyReferenceLine`/`pull`), caller, baseSr, shaC, shaL, sameCall.

## 2. Проверка 007 (что реально посчитано/прочитано)

| Проверка | Результат |
|---|---|
| SHA REPORT/cdpLog/capture-result = значения в докладе 006 | ✅ совпали |
| `sha256sum -c SHA256SUMS.txt` в папке capture | ✅ OK (выборка: raw/B3-meta, raw/capture-run, REPORT.md) |
| `callFrameId` в `cdpLog.json` | ✅ 5 вхождений; в `hitLog` на каждый B0–B3 реальные `breakpointId`+`callFrameId` (+callerCallFrameId у B0), `breakpointIds` 4 непустых |
| `layer-R/C/L.ndjson` нового capture vs golden #1 | ✅ **побайтно SAME**: R `74dbf938…`, C `7558eb6f…`, L `dd5e37e9…` (= golden SHA) |
| PCM sha | ✅ `b95a18c0…` (= golden) |
| `git status --porcelain src/ | wc -l` | 76 (код не менялся; HEAD e0476d6, DIRTY 459) |
| golden #1 / contract rev 3.4 | не тронуты (отдельный артефакт `g-d1-20261216-006`) |

## 3. Вывод

- D1 для **нового capture** закрыт по букве §2.6 контракта: положительные `matchesRecomputedL/sameCallAsC` подкреплены `callFrameId`+`breakpointId`+`cdpLog`+shaC/shaL; слои и PCM побайтно совпали с golden #1.
- golden #1 остаётся историческим артефактом без `callFrameId` — его D1-статус не переписывается задним числом.
- **OWNER 16.12 (~12:45):** «даю GO на твои запросы!» — новый D1-capture `g-d1-20261216-006` принят OWNER как основание для снятия P0-BLOCKED по golden #1; CEO-MIRROR собирает дельту/пакет для CEO (CEO даёт финальный ACCEPT P0–P3 / errata rev3.4).
- **NOT-VERIFIABLE:** excerpt-slice PCM заново не дампился (full PCM sha совпал); reactCommit/displayDelivery — NOT-VERIFIED; M4 не запускался; это не меняет D1-вывод.

— 007, 2026-12-16
