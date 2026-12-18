# 006 · TIMELINE-VERIFY-06 · Jeff Buckley — Hallelujah · 2026-12-18

**От:** 006 (Диагност, WSL/Linux, read-only, Playwright MCP) · **Кому:** 007 / 702_1
**Задача:** `TIMELINE-VERIFY-06` (промт 006 2026-12-18; фаза A уже VERIFIED — `006-TIMELINE-VERIFY-01-2026-12-18.md`)
**Статус:** **OBSERVATION** (события — `NEEDS_REVIEW`; `OWNER_CONFIRMED` не присваивался; `vj_metric_v2.py` не запускался — канон за 702_1)
**Ветка:** `pitch-solutions-2026-12-10@b3d125d` · `src/` porcelain 88 (не менялся; commit/push нет)

## 1. Что сделано

1. ZIP `Jeff Buckley - Hallelujah.zip` (sha256 `edaf165e2e81d8185af8879d25f43522707586e597baa2dd6bcb3b176945711c`) → «Upload Track»/ПОРТ → в каталоге `ВСЕ ТРЕКИ` стало больше; трек появился; открыт (кнопка «Воспроизвести Jeff Buckley — Hallelujah»), «Готовлю карту вокала» → готово (F1-запись в IDB создана 19:11:21 (createdAt 1797610281035); «Готовлю карту вокала» 19:10:35→19:11:21, ~45.9 с).
2. ⛶ `Fullscreen PitchLine` → таймлайн → скриншот `timeline_practice.png`.
3. `window.__pitchlineAnalyzer` прочитан; `⤓ JSON` → скачан → сохранён в raw (schema `pitchline-bounces-v1`, `exportedAt 2026-12-18T16:11:33.877Z`).
4. F1-запись из IDB дамплена в raw (read-only) — для канонического пересчёта 702_1.
5. Доп.: DOM-клик «весь трек» → `timeline_whole.png`.

**Трек:** mp3 sha256 `39fff07f720777e0951f8d958e3272dd4f5b9155d7a3f0c89b2cc08ac88b3c0c`; vocals sha256 `3157af440d883a5dbf2823579f06c9b930e36a1e0497154366a72d90a45e519b` (= `contentHash` F1-записи); trackId `1797610203927`; длительность ≈ 411.563 с (6:51); optionsKey `…oct0|sub0|leg0|dip0|spk0` (база).

## 2. counts и события (факт)

**counts:** `{"points":19292,"voiced":11696,"segments":298,"notes":173,"events":10,"series":9}`

| id | series | tStart | tEnd | мс | кадр. | dir | source | midi | Δ пт | pcΔ |
|---|---|---|---|---|---|---|---|---|---|
| E1 | S1 | 80.363 | 80.405 | 64 | 3 | up | frame | 74 | 12.5 | 0 |
| E2 | S2 | 89.216 | 89.28 | 85 | 4 | down | frame | 45 | -12 | 0 |
| E3 | S3 | 93.163 | 93.248 | 107 | 5 | down | segment | 39.66 | -11.865 | 0 |
| E4 | S4 | 127.147 | 127.189 | 64 | 3 | up | frame | 72 | 12.5 | 0 |
| E5 | S5 | 178.197 | 178.219 | 43 | 2 | up | segment | 72.63 | 12.445 | 0 |
| E6 | S6 | 180.544 | 180.587 | 64 | 3 | up | frame | 74 | 11.75 | 0 |
| E7 | S7 | 233.152 | 233.195 | 64 | 3 | up | frame | 76 | 12.5 | 0 |
| E8 | S8 | 310.4 | 310.464 | 85 | 4 | down | segment | 43.242 | -11.38 | 0 |
| E9 | S8 | 312.32 | 312.363 | 64 | 3 | down | frame | 40 | -12.75 | 1 |
| E10 | S9 | 323.861 | 323.904 | 64 | 3 | up | frame | 75 | 11.5 | 0 |

**series (9):** `S1` 80.363–80.405 ×1 · `S2` 89.216–89.28 ×1 · `S3` 93.163–93.248 ×1 · `S4` 127.147–127.189 ×1 · `S5` 178.197–178.219 ×1 · `S6` 180.544–180.587 ×1 · `S7` 233.152–233.195 ×1 · `S8` 310.4–312.363 ×2 · `S9` 323.861–323.904 ×1

## 3. Скриншоты (`C:\Users\nikit\Desktop\Референсы\_inbox\2026-12-18\006-pilot\Jeff Buckley - Hallelujah\`)

| файл | что | SHA-256 |
|---|---|---|
| `timeline_practice.png` | ⛶ practice-fullscreen: таймлайн с мс-разметкой и шапкой «F1-контур: … отскоков: 10 (серий: 9)» | `a8f460895b76df5d5c75923a86441c8318f2f7feb01e3cd842edc4d36657ea79` |
| `timeline_whole.png` | доп.: whole-track (DOM «весь трек»), линейка/подписи/серии | `30633f78ed1ccc321cb071fd9666df3fc5fb3456e49a481535ce4686b8ce20ba` |

## 4. Raw (`team-m/reports/observations/newtracks-2026-12-18/raw/`)

| файл | что | SHA-256 |
|---|---|---|
| `f1-contour-JeffBuckley-Hallelujah.json` | F1-запись из IDB (read-only): 19292 points / 298 segments / 173 notes | `d9392e44565743e5f40570a319418705b2672e9a697ab9585f16934d35a2463b` |
| `pitchline-bounces-JeffBuckley-Hallelujah-2026-12-18.json` | экспорт ⤓ JSON | `0f86959f4f9b18a8c329f20fe10383c0759f92897a6166b8aa3a4ed31a3d88f0` |
| `pitchline-analyzer-JeffBuckley-Hallelujah-2026-12-18.json` | дамп `window.__pitchlineAnalyzer` | `f2b7a8ab934809c221cc462070b430babbfba8d40f8524f947c75cb52fe64e4c` |

## 5. Console и поведение (наблюдение)

- Console (общий лог батча `raw/console-errors-verify03-06.log`): новых JS-исключений 0; ошибки — известные: `initFromMic permission-denied` (Playwright), `ERR_NETWORK_CHANGED` (auth/lrclib). Warnings: `[GUARD] track-change race` (маркеры прошлого трека не влезли в новые строки — skipping; benign), PVO release, auth.
- **Зонд (longtask/lag/memory):** импорт 115 МБ (19:09:59): longtask **2841**/1732/964/299 мс, drift 2551/1423 мс; открытие (19:10:11): longtask 1732/964/493/389/386/306 мс + **6651 мс** (19:10:33.5) с **drift 8718 мс** (~8.7 с залипание прямо перед стартом карты вокала); «Готовлю карту вокала» ≈45 с (19:10:36→19:11:21); клик→готовность ~70 с; старт задержан ~24 с после клика; heap пик **1092 МБ** (глобальный max серии), после осел ~700 МБ.

## 6. Замечания и границы

- В каталоге после импорта: ВСЕ ТРЕКИ (6) — полный список 6 ожидаемых треков (ZIP-импорт).
- Экспорт: 10 событий / 9 серий — S8×2 (310.400, 312.320 down), остальные S1–S7, S9 ×1.
- Самый тяжёлый трек серии: 115 МБ ZIP, 6:51, 19292 точки контура (points 19292, voiced 11696, 298 сегм., 173 ноты). При открытии — longtask 6651 мс / drift 8718 мс — самый крупный фриз за все прогоны.
- Метрику VJ не считал (`vj_metric_v2.py` не запускался); ref MIDI не использовался; верификация/классификация — 702_1 по raw/f1-contour-дампу.
- `src/` не менялся (porcelain 88), commit/push нет; A/held-out/golden/rev3.4/§4 не трогал; OWNER_CONFIRMED не присваивался.

**STOP** (батч 03–06 завершён). Для канона: `raw/f1-contour-JeffBuckley-Hallelujah.json` (`d9392e44565743e5…`) → `vj_newtrack_check.py` у 702_1.
