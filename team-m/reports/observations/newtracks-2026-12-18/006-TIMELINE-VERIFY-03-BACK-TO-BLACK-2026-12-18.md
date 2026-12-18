# 006 · TIMELINE-VERIFY-03 · Amy Winehouse — Back To Black · 2026-12-18

**От:** 006 (Диагност, WSL/Linux, read-only, Playwright MCP) · **Кому:** 007 / 702_1
**Задача:** `TIMELINE-VERIFY-03` (промт 006 2026-12-18; фаза A уже VERIFIED — `006-TIMELINE-VERIFY-01-2026-12-18.md`)
**Статус:** **OBSERVATION** (события — `NEEDS_REVIEW`; `OWNER_CONFIRMED` не присваивался; `vj_metric_v2.py` не запускался — канон за 702_1)
**Ветка:** `pitch-solutions-2026-12-10@b3d125d` · `src/` porcelain 88 (не менялся; commit/push нет)

## 1. Что сделано

1. ZIP `Amy Winehouse - Back To Black.zip` (sha256 `5e878a17d5b2e78e88b4beab02e7192a0ab3afc5b4d7d673d991d9326bf2f639`) → «Upload Track»/ПОРТ → в каталоге `ВСЕ ТРЕКИ` стало больше; трек появился; открыт (кнопка «Воспроизвести Amy Winehouse — Back To Black»), «Готовлю карту вокала» → готово (F1-запись в IDB создана 19:06:11 (createdAt 1797609971666); «Готовлю карту вокала» 19:05:38→19:06:12, ~33.7 с).
2. ⛶ `Fullscreen PitchLine` → таймлайн → скриншот `timeline_practice.png`.
3. `window.__pitchlineAnalyzer` прочитан; `⤓ JSON` → скачан → сохранён в raw (schema `pitchline-bounces-v1`, `exportedAt 2026-12-18T16:06:24.789Z`).
4. F1-запись из IDB дамплена в raw (read-only) — для канонического пересчёта 702_1.
5. Доп.: DOM-клик «весь трек» → `timeline_whole.png`.

**Трек:** mp3 sha256 `ebe6859cf347817c6a771afea35e865e49a867d4fdcb18380563622f240d1ff3`; vocals sha256 `e972182be7c7506752322a08b993823123e6fa4228d11a96acf661d805f12918` (= `contentHash` F1-записи); trackId `1797609918058`; длительность ≈ 241.28 с (4:01); optionsKey `…oct0|sub0|leg0|dip0|spk0` (база).

## 2. counts и события (факт)

**counts:** `{"points":11310,"voiced":8710,"segments":706,"notes":299,"events":44,"series":20}`

| id | series | tStart | tEnd | мс | кадр. | dir | source | midi | Δ пт | pcΔ |
|---|---|---|---|---|---|---|---|---|---|
| E1 | S1 | 27.669 | 27.733 | 85 | 4 | up | segment | 70.084 | 12.582 | 1 |
| E2 | S1 | 29.099 | 29.141 | 64 | 3 | down | segment | 48.106 | -12.58 | 1 |
| E3 | S2 | 36.672 | 36.757 | 107 | 5 | down | frame | 50 | -12 | 0 |
| E4 | S3 | 42.112 | 42.176 | 85 | 4 | down | frame | 50 | -11.5 | 0 |
| E5 | S4 | 44.779 | 44.821 | 64 | 3 | down | frame | 49 | -12 | 0 |
| E6 | S5 | 47.467 | 47.616 | 171 | 8 | down | frame | 50 | -12 | 0 |
| E7 | S5 | 47.723 | 47.744 | 43 | 2 | down | segment | 49.063 | -12.739 | 1 |
| E8 | S6 | 51.349 | 51.456 | 128 | 6 | down | frame | 50 | -12 | 0 |
| E9 | S7 | 53.973 | 54.037 | 85 | 4 | up | segment | 72.713 | 12.02 | 0 |
| E10 | S7 | 55.296 | 55.381 | 107 | 5 | up | segment | 60.949 | 11.422 | 1 |
| E11 | S7 | 56.96 | 56.981 | 43 | 2 | up | frame | 62 | 12.5 | 0 |
| E12 | S8 | 59.627 | 59.776 | 171 | 8 | up | frame | 61 | 12 | 0 |
| E13 | S8 | 59.797 | 59.883 | 107 | 5 | down | frame | 49 | -12 | 0 |
| E14 | S9 | 62.763 | 62.891 | 149 | 7 | down | frame | 50 | -12 | 0 |
| E15 | S10 | 68.864 | 68.907 | 64 | 3 | down | frame | 49 | -12 | 0 |
| E16 | S11 | 76.629 | 76.672 | 64 | 3 | down | frame | 48 | -13 | 1 |
| E17 | S12 | 110.016 | 110.037 | 43 | 2 | down | frame | 49 | -12 | 0 |
| E18 | S13 | 114.133 | 114.24 | 128 | 6 | up | frame | 62 | 12 | 0 |
| E19 | S13 | 115.605 | 115.669 | 85 | 4 | down | segment | 49.855 | -11.256 | 1 |
| E20 | S13 | 116.245 | 116.288 | 64 | 3 | up | frame | 62 | 12 | 0 |
| E21 | S13 | 116.544 | 116.587 | 64 | 3 | up | frame | 62 | 12 | 0 |
| E22 | S13 | 117.12 | 117.205 | 107 | 5 | down | segment | 49.855 | -12.621 | 0 |
| E23 | S13 | 117.248 | 117.312 | 85 | 4 | up | segment | 60.776 | 12.279 | 0 |
| E24 | S13 | 117.781 | 117.888 | 128 | 6 | up | note | 62.519 | 11.514 | 0 |
| E25 | S14 | 122.005 | 122.005 | 21 | 1 | up | frame | 62 | 12.5 | 0 |
| E26 | S14 | 122.453 | 122.496 | 64 | 3 | down | segment | 44.795 | -12.208 | 0 |
| E27 | S14 | 124.096 | 124.203 | 128 | 6 | up | frame | 62 | 12 | 0 |
| E28 | S14 | 124.224 | 124.288 | 85 | 4 | down | frame | 50 | -12 | 0 |
| E29 | S14 | 125.909 | 126.059 | 171 | 8 | up | frame | 61 | 12 | 0 |
| E30 | S14 | 126.08 | 126.123 | 64 | 3 | down | frame | 49 | -12 | 0 |
| E31 | S15 | 128.405 | 128.405 | 21 | 1 | down | frame | 57 | -12 | 0 |
| E32 | S16 | 133.056 | 133.099 | 64 | 3 | down | frame | 53 | -12 | 0 |
| E33 | S17 | 182.187 | 182.251 | 85 | 4 | down | segment | 45.004 | -11.915 | 0 |
| E34 | S18 | 195.392 | 195.392 | 21 | 1 | down | frame | 52 | -12 | 0 |
| E35 | S18 | 195.627 | 195.712 | 107 | 5 | down | frame | 49 | -11 | 1 |
| E36 | S18 | 197.632 | 197.675 | 64 | 3 | down | frame | 49 | -12 | 0 |
| E37 | S18 | 197.696 | 197.739 | 64 | 3 | up | frame | 61 | 11.5 | 1 |
| E38 | S18 | 198.784 | 198.805 | 43 | 2 | down | frame | 53 | -11.5 | 1 |
| E39 | S18 | 199.957 | 200.107 | 171 | 8 | up | note | 60.673 | 11.297 | 1 |
| E40 | S18 | 200.619 | 200.619 | 21 | 1 | up | frame | 62 | 12 | 0 |
| E41 | S19 | 206.293 | 206.293 | 21 | 1 | up | frame | 77 | 12 | 0 |
| E42 | S20 | 233.195 | 233.28 | 107 | 5 | down | segment | 46.062 | -11.155 | 0 |
| E43 | S20 | 233.301 | 233.451 | 171 | 8 | up | frame | 57 | 12.25 | 0 |
| E44 | S20 | 233.472 | 233.536 | 85 | 4 | down | frame | 45 | -12.5 | 1 |

**series (20):** `S1` 27.669–29.141 ×2 · `S2` 36.672–36.757 ×1 · `S3` 42.112–42.176 ×1 · `S4` 44.779–44.821 ×1 · `S5` 47.467–47.744 ×2 · `S6` 51.349–51.456 ×1 · `S7` 53.973–56.981 ×3 · `S8` 59.627–59.883 ×2 · `S9` 62.763–62.891 ×1 · `S10` 68.864–68.907 ×1 · `S11` 76.629–76.672 ×1 · `S12` 110.016–110.037 ×1 · `S13` 114.133–117.888 ×7 · `S14` 122.005–126.123 ×6 · `S15` 128.405–128.405 ×1 · `S16` 133.056–133.099 ×1 · `S17` 182.187–182.251 ×1 · `S18` 195.392–200.619 ×7 · `S19` 206.293–206.293 ×1 · `S20` 233.195–233.536 ×3

## 3. Скриншоты (`C:\Users\nikit\Desktop\Референсы\_inbox\2026-12-18\006-pilot\Amy Winehouse - Back To Black\`)

| файл | что | SHA-256 |
|---|---|---|
| `timeline_practice.png` | ⛶ practice-fullscreen: таймлайн с мс-разметкой и шапкой «F1-контур: … отскоков: 44 (серий: 20)» | `3808f8bb354cd10a31b3434a2a0ee849f09c0cd756f1f1b425910efffa4276c1` |
| `timeline_whole.png` | доп.: whole-track (DOM «весь трек»), линейка/подписи/серии | `d1c22199e061abe974a81f9e657fbdd2809c4c98bdf2805054dabb25ec729368` |

## 4. Raw (`team-m/reports/observations/newtracks-2026-12-18/raw/`)

| файл | что | SHA-256 |
|---|---|---|
| `f1-contour-AmyWinehouse-BackToBlack.json` | F1-запись из IDB (read-only): 11310 points / 706 segments / 299 notes | `1227e035a35bef36d42349b4b8ceb96dbb015abdc977b06d05fd3f8b1190a5b7` |
| `pitchline-bounces-AmyWinehouse-BackToBlack-2026-12-18.json` | экспорт ⤓ JSON | `7e15815ade10becfa4583bc5555c6804f3505ffd26543b2432b1657ac7102c62` |
| `pitchline-analyzer-AmyWinehouse-BackToBlack-2026-12-18.json` | дамп `window.__pitchlineAnalyzer` | `06f10a966c8c61addf0ee2e0ef9bcc748d7544507c506897c66ad9eaf7562246` |

## 5. Console и поведение (наблюдение)

- Console (общий лог батча `raw/console-errors-verify03-06.log`): новых JS-исключений 0; ошибки — известные: `initFromMic permission-denied` (Playwright), `ERR_NETWORK_CHANGED` (auth/lrclib). Warnings: `[GUARD] track-change race` (маркеры прошлого трека не влезли в новые строки — skipping; benign), PVO release, auth.
- **Зонд (longtask/lag/memory):** импорт (19:05:14): longtask top 736/457/407/370 мс (sum ~2.0 с), drift 238 мс; открытие (19:05:33): longtask 526/282/230/217/195/178 мс (sum ~2.5 с), drift 240 мс; heap после открытия пик **1000 МБ** (до — ~476); «Готовлю карту вокала» ≈34 с (19:05:38→19:06:12); клик→готовность ~39 с.

## 6. Замечания и границы

- В каталоге после импорта: ВСЕ ТРЕКИ (3) — Johnny Cash — Hurt, Dua Lipa feat. DaBaby — Levitating, Amy Winehouse — Back To Black.
- Экспорт: 44 события / 20 серий; серии >1: S1×2, S5×2, S7×3, S8×2, S13×7, S14×6, S18×7, S20×3; остальные (S2,S3,S4,S6,S9–S12,S15–S17,S19) ×1.
- Есть события 21 мс (1 кадр): E25 122.005 ↑, E31 128.405 ↓, E34 195.392 ↓, E40 200.619 ↑, E41 206.293 ↑ — данные анализатора 702_1, классификация за 702_1.
- Метрику VJ не считал (`vj_metric_v2.py` не запускался); ref MIDI не использовался; верификация/классификация — 702_1 по raw/f1-contour-дампу.
- `src/` не менялся (porcelain 88), commit/push нет; A/held-out/golden/rev3.4/§4 не трогал; OWNER_CONFIRMED не присваивался.

**STOP** (батч 03–06 завершён). Для канона: `raw/f1-contour-AmyWinehouse-BackToBlack.json` (`1227e035a35bef36…`) → `vj_newtrack_check.py` у 702_1.
