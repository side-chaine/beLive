# 006 · TIMELINE-VERIFY-04 · Radiohead — Creep · 2026-12-18

**От:** 006 (Диагност, WSL/Linux, read-only, Playwright MCP) · **Кому:** 007 / 702_1
**Задача:** `TIMELINE-VERIFY-04` (промт 006 2026-12-18; фаза A уже VERIFIED — `006-TIMELINE-VERIFY-01-2026-12-18.md`)
**Статус:** **OBSERVATION** (события — `NEEDS_REVIEW`; `OWNER_CONFIRMED` не присваивался; `vj_metric_v2.py` не запускался — канон за 702_1)
**Ветка:** `pitch-solutions-2026-12-10@b3d125d` · `src/` porcelain 88 (не менялся; commit/push нет)

## 1. Что сделано

1. ZIP `Radiohead-Creep.zip` (sha256 `1a4a6f303ad4fe76144ab9acd64a943d3046858353132c69991be28d85f73a9f`) → «Upload Track»/ПОРТ → в каталоге `ВСЕ ТРЕКИ` стало больше; трек появился; открыт (кнопка «Воспроизвести Radiohead — Creep»), «Готовлю карту вокала» → готово (F1-запись в IDB создана 19:07:35 (createdAt 1797610055554); «Готовлю карту вокала» 19:07:15→19:07:36, ~20.6 с).
2. ⛶ `Fullscreen PitchLine` → таймлайн → скриншот `timeline_practice.png`.
3. `window.__pitchlineAnalyzer` прочитан; `⤓ JSON` → скачан → сохранён в raw (schema `pitchline-bounces-v1`, `exportedAt 2026-12-18T16:07:49.746Z`).
4. F1-запись из IDB дамплена в raw (read-only) — для канонического пересчёта 702_1.
5. Доп.: DOM-клик «весь трек» → `timeline_whole.png`.

**Трек:** mp3 sha256 `bc68733e9ac81c27fce9863adfc076b5455c37cab619aae859329965f153d9c2`; vocals sha256 `eb0f530b053ff17b4dae72f2d2234c9a32896ff7fdfdc00b919c133a0b56b72c` (= `contentHash` F1-записи); trackId `1797610023452`; длительность ≈ 238.613 с (3:58); optionsKey `…oct0|sub0|leg0|dip0|spk0` (база).

## 2. counts и события (факт)

**counts:** `{"points":11185,"voiced":5457,"segments":266,"notes":157,"events":27,"series":8}`

| id | series | tStart | tEnd | мс | кадр. | dir | source | midi | Δ пт | pcΔ |
|---|---|---|---|---|---|---|---|---|---|
| E1 | S1 | 73.131 | 73.216 | 107 | 5 | up | segment | 70.773 | 12.036 | 0 |
| E2 | S2 | 131.755 | 131.797 | 64 | 3 | down | frame | 40 | -12.5 | 1 |
| E3 | S3 | 136 | 136.085 | 107 | 5 | up | segment | 69.263 | 11.141 | 1 |
| E4 | S3 | 136.107 | 136.149 | 64 | 3 | down | frame | 58 | -12 | 0 |
| E5 | S3 | 136.171 | 136.32 | 171 | 8 | up | frame | 71 | 12.5 | 1 |
| E6 | S3 | 136.469 | 136.491 | 43 | 2 | up | frame | 71 | 12.5 | 1 |
| E7 | S3 | 136.619 | 136.683 | 85 | 4 | up | frame | 71 | 13 | 1 |
| E8 | S3 | 136.704 | 136.768 | 85 | 4 | down | frame | 59 | -12.5 | 1 |
| E9 | S4 | 145.173 | 145.237 | 85 | 4 | down | frame | 62 | -12 | 0 |
| E10 | S4 | 145.259 | 145.387 | 149 | 7 | up | frame | 74 | 12.25 | 0 |
| E11 | S4 | 145.899 | 145.963 | 85 | 4 | up | segment | 72.447 | 12.61 | 0 |
| E12 | S5 | 170.027 | 170.176 | 171 | 8 | down | frame | 67 | -12 | 0 |
| E13 | S5 | 170.197 | 170.325 | 149 | 7 | up | frame | 79 | 12 | 0 |
| E14 | S5 | 170.347 | 170.496 | 171 | 8 | down | frame | 67 | -12 | 0 |
| E15 | S5 | 170.517 | 170.581 | 85 | 4 | up | frame | 79 | 12 | 0 |
| E16 | S5 | 171.264 | 171.328 | 85 | 4 | up | frame | 79 | 12 | 0 |
| E17 | S5 | 172.075 | 172.16 | 107 | 5 | down | frame | 67 | -12 | 0 |
| E18 | S6 | 179.947 | 179.968 | 43 | 2 | up | frame | 80 | 11.5 | 0 |
| E19 | S6 | 180.075 | 180.181 | 128 | 6 | up | frame | 80 | 13 | 1 |
| E20 | S6 | 180.203 | 180.267 | 85 | 4 | down | frame | 67 | -13 | 1 |
| E21 | S6 | 180.288 | 180.373 | 107 | 5 | up | frame | 80 | 13 | 1 |
| E22 | S6 | 180.651 | 180.693 | 64 | 3 | up | frame | 79 | 12 | 0 |
| E23 | S6 | 181.525 | 181.568 | 64 | 3 | down | frame | 66 | -12.5 | 0 |
| E24 | S6 | 181.589 | 181.675 | 107 | 5 | up | frame | 79 | 12 | 0 |
| E25 | S6 | 182.123 | 182.251 | 149 | 7 | up | frame | 79 | 12.5 | 1 |
| E26 | S7 | 187.733 | 187.776 | 64 | 3 | down | frame | 43 | -12 | 0 |
| E27 | S8 | 215.147 | 215.189 | 64 | 3 | down | frame | 39 | -11 | 1 |

**series (8):** `S1` 73.131–73.216 ×1 · `S2` 131.755–131.797 ×1 · `S3` 136–136.768 ×6 · `S4` 145.173–145.963 ×3 · `S5` 170.027–172.16 ×6 · `S6` 179.947–182.251 ×8 · `S7` 187.733–187.776 ×1 · `S8` 215.147–215.189 ×1

## 3. Скриншоты (`C:\Users\nikit\Desktop\Референсы\_inbox\2026-12-18\006-pilot\Radiohead - Creep\`)

| файл | что | SHA-256 |
|---|---|---|
| `timeline_practice.png` | ⛶ practice-fullscreen: таймлайн с мс-разметкой и шапкой «F1-контур: … отскоков: 27 (серий: 8)» | `11676991a1d0f15a15cbeec322cdcf5ea0ff79d2942e5a8f6647fb1b23521beb` |
| `timeline_whole.png` | доп.: whole-track (DOM «весь трек»), линейка/подписи/серии | `5a72337fe0eb6fb24cfea659814b4637d30cb8bd10207c47b047f03c16bc778e` |

## 4. Raw (`team-m/reports/observations/newtracks-2026-12-18/raw/`)

| файл | что | SHA-256 |
|---|---|---|
| `f1-contour-Radiohead-Creep.json` | F1-запись из IDB (read-only): 11185 points / 266 segments / 157 notes | `469a4fd4c3fc0e39aa886f8da960e8ef4d53c99c62d64ffcfbf71be104dd8244` |
| `pitchline-bounces-Radiohead-Creep-2026-12-18.json` | экспорт ⤓ JSON | `5ee8c8ee631ce3928104f23581786dc0aa6b4710bb9b711ef9a169a5982b1533` |
| `pitchline-analyzer-Radiohead-Creep-2026-12-18.json` | дамп `window.__pitchlineAnalyzer` | `9342dd393397945bf112cd2312a374d4c6a4910931cd5be5dd66093593d35f89` |

## 5. Console и поведение (наблюдение)

- Console (общий лог батча `raw/console-errors-verify03-06.log`): новых JS-исключений 0; ошибки — известные: `initFromMic permission-denied` (Playwright), `ERR_NETWORK_CHANGED` (auth/lrclib). Warnings: `[GUARD] track-change race` (маркеры прошлого трека не влезли в новые строки — skipping; benign), PVO release, auth.
- **Зонд (longtask/lag/memory):** импорт (19:07:02)+открытие (19:07:07, окна перекрываются): longtask 1214/896/772/603/571/352 мс (sum ~6.3 с за окно), drift max 939 мс; heap пик ~889 МБ; «Готовлю карту вокала» ≈21 с (19:07:15→19:07:36); клик→готовность ~29 с.

## 6. Замечания и границы

- В каталоге после импорта: ВСЕ ТРЕКИ (4) + Radiohead — Creep.
- Экспорт: 27 событий / 8 серий; серии >1: S3×6, S4×3, S5×6, S6×8; S1,S2,S7,S8 ×1.
- Метрику VJ не считал (`vj_metric_v2.py` не запускался); ref MIDI не использовался; верификация/классификация — 702_1 по raw/f1-contour-дампу.
- `src/` не менялся (porcelain 88), commit/push нет; A/held-out/golden/rev3.4/§4 не трогал; OWNER_CONFIRMED не присваивался.

**STOP** (батч 03–06 завершён). Для канона: `raw/f1-contour-Radiohead-Creep.json` (`469a4fd4c3fc0e39…`) → `vj_newtrack_check.py` у 702_1.
