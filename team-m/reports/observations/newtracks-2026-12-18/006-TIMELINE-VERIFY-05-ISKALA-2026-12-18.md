# 006 · TIMELINE-VERIFY-05 · Земфира — ИСКАЛА · 2026-12-18

**От:** 006 (Диагност, WSL/Linux, read-only, Playwright MCP) · **Кому:** 007 / 702_1
**Задача:** `TIMELINE-VERIFY-05` (промт 006 2026-12-18; фаза A уже VERIFIED — `006-TIMELINE-VERIFY-01-2026-12-18.md`)
**Статус:** **OBSERVATION** (события — `NEEDS_REVIEW`; `OWNER_CONFIRMED` не присваивался; `vj_metric_v2.py` не запускался — канон за 702_1)
**Ветка:** `pitch-solutions-2026-12-10@b3d125d` · `src/` porcelain 88 (не менялся; commit/push нет)

## 1. Что сделано

1. ZIP `Земфира-ИСКАЛА.zip` (sha256 `a5aa7a091061f4200f1ab0489326c980aa50d6d943139c366ab87faf66b8d928`) → «Upload Track»/ПОРТ → в каталоге `ВСЕ ТРЕКИ` стало больше; трек появился; открыт (кнопка «Воспроизвести Земфира — ИСКАЛА»), «Готовлю карту вокала» → готово (F1-запись в IDB создана 19:09:13 (createdAt 1797610153275); «Готовлю карту вокала» 19:08:49→19:09:14, ~25.0 с).
2. ⛶ `Fullscreen PitchLine` → таймлайн → скриншот `timeline_practice.png`.
3. `window.__pitchlineAnalyzer` прочитан; `⤓ JSON` → скачан → сохранён в raw (schema `pitchline-bounces-v1`, `exportedAt 2026-12-18T16:09:29.131Z`).
4. F1-запись из IDB дамплена в raw (read-only) — для канонического пересчёта 702_1.
5. Доп.: DOM-клик «весь трек» → `timeline_whole.png`.

**Трек:** mp3 sha256 `cb6a42e41794731c0211802f607065717aea2e8755a5287072c9a1f8ca1886aa`; vocals sha256 `3622cb2dcc2761e6d104146904e53e66f91d4075a516e62b5994d187fdb2054b` (= `contentHash` F1-записи); trackId `1797610105122`; длительность ≈ 213.995 с (3:34); optionsKey `…oct0|sub0|leg0|dip0|spk0` (база).

## 2. counts и события (факт)

**counts:** `{"points":10031,"voiced":6053,"segments":357,"notes":233,"events":10,"series":3}`

| id | series | tStart | tEnd | мс | кадр. | dir | source | midi | Δ пт | pcΔ |
|---|---|---|---|---|---|---|---|---|---|
| E1 | S1 | 156.053 | 156.096 | 64 | 3 | down | segment | 52.78 | -12.136 | 0 |
| E2 | S2 | 174.976 | 175.04 | 85 | 4 | up | frame | 76 | 12 | 0 |
| E3 | S2 | 175.616 | 175.659 | 64 | 3 | up | frame | 76 | 12 | 0 |
| E4 | S2 | 176.235 | 176.299 | 85 | 4 | up | frame | 74 | 11 | 1 |
| E5 | S3 | 179.584 | 179.691 | 128 | 6 | up | segment | 75.873 | 12.422 | 1 |
| E6 | S3 | 181.184 | 181.333 | 171 | 8 | up | frame | 74 | 12 | 0 |
| E7 | S3 | 181.355 | 181.397 | 64 | 3 | down | frame | 62 | -12 | 0 |
| E8 | S3 | 181.419 | 181.504 | 107 | 5 | up | segment | 74.854 | 11.915 | 0 |
| E9 | S3 | 182.699 | 182.741 | 64 | 3 | down | frame | 64 | -13 | 1 |
| E10 | S3 | 182.763 | 182.912 | 171 | 8 | up | frame | 77 | 12.5 | 1 |

**series (3):** `S1` 156.053–156.096 ×1 · `S2` 174.976–176.299 ×3 · `S3` 179.584–182.912 ×6

## 3. Скриншоты (`C:\Users\nikit\Desktop\Референсы\_inbox\2026-12-18\006-pilot\Земфира - ИСКАЛА\`)

| файл | что | SHA-256 |
|---|---|---|
| `timeline_practice.png` | ⛶ practice-fullscreen: таймлайн с мс-разметкой и шапкой «F1-контур: … отскоков: 10 (серий: 3)» | `24d9f5302233607a4469871ec03febc53be6806115ca336ebf099b49e168b70d` |
| `timeline_whole.png` | доп.: whole-track (DOM «весь трек»), линейка/подписи/серии | `6960bc49e0e09fe5292baa4e7c3d42c5b6c981f2828dbf558ac8825d1c5b4829` |

## 4. Raw (`team-m/reports/observations/newtracks-2026-12-18/raw/`)

| файл | что | SHA-256 |
|---|---|---|
| `f1-contour-Zemfira-ISKALA.json` | F1-запись из IDB (read-only): 10031 points / 357 segments / 233 notes | `a44caa858a0d983a314fe60d920bf3d539c80e8000029bee7b13b2f53ea97b54` |
| `pitchline-bounces-Zemfira-ISKALA-2026-12-18.json` | экспорт ⤓ JSON | `233859e3ecf87caca7c2d58d9b4bedb5436e377364d44eace8bec32c3ed2cb5e` |
| `pitchline-analyzer-Zemfira-ISKALA-2026-12-18.json` | дамп `window.__pitchlineAnalyzer` | `6750ddff7909db7744e6422aed8d895898744bae7982f6159e76d014cefa7730` |

## 5. Console и поведение (наблюдение)

- Console (общий лог батча `raw/console-errors-verify03-06.log`): новых JS-исключений 0; ошибки — известные: `initFromMic permission-denied` (Playwright), `ERR_NETWORK_CHANGED` (auth/lrclib). Warnings: `[GUARD] track-change race` (маркеры прошлого трека не влезли в новые строки — skipping; benign), PVO release, auth.
- **Зонд (longtask/lag/memory):** импорт (19:08:22)+открытие (19:08:28): longtask 2481/1876/1213/884/640/388 мс и отдельный **3539 мс** (19:08:45.6); drift 1196/2534/2405/**3772** мс; heap → **1090 МБ**; «Готовлю карту вокала» ≈25 с (19:08:49→19:09:14); клик→готовность ~46 с; старт задержан ~21 с после клика.

## 6. Замечания и границы

- В каталоге после импорта: ВСЕ ТРЕКИ (5) + Земфира — ИСКАЛА.
- Экспорт: 10 событий / 3 серии — S1×1, S2×3, S3×6.
- Особенность: после клика по строке трека ~21 с плеер показывал 0:00 (декод/подготовка) и только затем стартовал «Готовлю карту вокала» (19:08:49).
- Метрику VJ не считал (`vj_metric_v2.py` не запускался); ref MIDI не использовался; верификация/классификация — 702_1 по raw/f1-contour-дампу.
- `src/` не менялся (porcelain 88), commit/push нет; A/held-out/golden/rev3.4/§4 не трогал; OWNER_CONFIRMED не присваивался.

**STOP** (батч 03–06 завершён). Для канона: `raw/f1-contour-Zemfira-ISKALA.json` (`a44caa858a0d983a…`) → `vj_newtrack_check.py` у 702_1.
