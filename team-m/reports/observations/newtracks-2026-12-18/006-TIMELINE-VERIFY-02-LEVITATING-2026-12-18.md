# 006 · TIMELINE-VERIFY-02 · Dua Lipa feat. DaBaby — Levitating · 2026-12-18

**От:** 006 (Диагност, WSL/Linux, read-only, Playwright MCP) · **Кому:** 007 / 702_1
**Задача:** `TIMELINE-VERIFY-02` (промт 006 2026-12-18; фаза B после фазы A = VERIFIED — см. `006-TIMELINE-VERIFY-01-2026-12-18.md`)
**Статус:** **OBSERVATION** (события — `NEEDS_REVIEW`; `OWNER_CONFIRMED` не присваивался; `vj_metric_v2.py` не запускал — канонический пересчёт за 702_1)
**Ветка:** `pitch-solutions-2026-12-10@b3d125d` · `src/` porcelain 88 (не менялся; commit/push нет)

---

## 1. Что сделано

1. `Dua Lipa feat. DaBaby - Levitating.zip` (57 МБ; sha `3e614820…bffe51`; mp3 `fcae72ac…d33d2ee`, vocals `3bdbbcf4…98c7cf2`, export `ce283387…841154` — title `Dua Lipa feat. DaBaby - Levitating`, savedAt `2026-12-18T13:33:40.487Z`, 82 маркера) импортирован через «Upload Track»/ПОРТ → каталог `ВСЕ ТРЕКИ (2)` (Johnny Cash — Hurt + Dua Lipa feat. DaBaby — Levitating).
2. Открыт («Воспроизвести Dua Lipa feat. DaBaby — Levitating»); плеер пошёл (`3:23` = 203.077 с — реальная длительность); «Готовлю карту вокала» → готово: F1-запись в IDB создана 18:58:09.7 (≈36 с после открытия), trackId `1797609423504`, `vocalsSha256 sha256:3bdbbcf4…`, `algorithmVersion f1-v2-2026-12-11-ab`, optionsKey `…oct0|sub0|leg0|dip0|spk0` (база).
3. Кнопка ⛶ `Fullscreen PitchLine` → открылся `PitchFullscreen` (canvas 1256×524) + таймлайн внизу → скриншот `timeline_practice.png`.
4. `window.__pitchlineAnalyzer` прочитан (counts/events/series; дамп — в raw).
5. Нажат `⤓ JSON` → скачан `pitchline-bounces-1797609423504-….json` → сохранён в raw.
6. F1-запись из IDB дамплена в raw (read-only) для канонического Python-пересчёта 702_1.
7. Доп.: DOM-клик «весь трек» → `timeline_whole.png` (линейка `00:00.000…03:30.000`, 13 подписей, скобки `S1 ×3`, `S3 ×3`, `S4 ×3`).

---

## 2. counts и события (факт, `window.__pitchlineAnalyzer` / `⤓ JSON`)

**counts:** `{"points":9518,"voiced":6909,"segments":1045,"notes":402,"events":13,"series":7}`
**экспорт:** `schema pitchline-bounces-v1`, `exportedAt 2026-12-18T15:58:33.313Z`, params `{Lmax:8,G:1,C:3,agree:2,jumpLo:11,jumpHi:13,pcTol:1,seriesGapSec:2}`, `trackId 1797609423504`, `contentHash sha256:3bdbbcf4…`.

| id | series | tStart | tEnd | мс | кадр. | dir | source | midi | Δ пт | pcΔ |
|---|---|---|---|---|---|---|---|---|---|
| E1 | S1 | 15.040 | 15.061 | 43 | 2 | down | frame | 47 | −12 | 0 |
| E2 | S1 | 16.256 | 16.341 | 107 | 5 | down | frame | 50 | −12 | 0 |
| E3 | S1 | 17.835 | 17.920 | 107 | 5 | down | frame | 54 | −12 | 0 |
| E4 | S2 | 50.240 | 50.304 | 85 | 4 | up | segment | 76.880 | +12.799 | 1 |
| E5 | S3 | 112.384 | 112.427 | 64 | 3 | down | frame | 50 | −12 | 0 |
| E6 | S3 | 114.133 | 114.133 | 21 | 1 | up | frame | 76 | +12 | 0 |
| E7 | S3 | 115.499 | 115.563 | 85 | 4 | up | segment | 77.104 | +12.362 | 0 |
| E8 | S4 | 153.920 | 153.941 | 43 | 2 | up | segment | 82.827 | +12.49 | 1 |
| E9 | S4 | 154.283 | 154.283 | 21 | 1 | up | frame | 83 | +12 | 0 |
| E10 | S4 | 154.709 | 154.752 | 64 | 3 | down | frame | 71 | −12 | 0 |
| E11 | S5 | 160.320 | 160.341 | 43 | 2 | up | frame | 59 | +12 | 0 |
| E12 | S6 | 175.723 | 175.808 | 107 | 5 | up | segment | 70.642 | +12.313 | 1 |
| E13 | S7 | 186.240 | 186.261 | 43 | 2 | up | segment | 74.486 | +12.279 | 0 |

**series (7):** `S1` 15.040–17.920 ×3 [E1,E2,E3] · `S2` 50.240–50.304 ×1 [E4] · `S3` 112.384–115.563 ×3 [E5,E6,E7] · `S4` 153.920–154.752 ×3 [E8,E9,E10] · `S5` 160.320–160.341 ×1 [E11] · `S6` 175.723–175.808 ×1 [E12] · `S7` 186.240–186.261 ×1 [E13].
UI: скобки серий — только для count>1 (`S1 ×3`, `S3 ×3`, `S4 ×3`); одиночные S2/S5/S6/S7 без скобок (по коду `PitchTimeline.tsx`: `visibleSeries = series.filter(s => s.count > 1)`).

**Замечания к фактам (не выводы):** E6 и E9 имеют длительность 21 мс (1 кадр) — так отдал анализатор 702_1 (Lmax 8 / G 1 / C 3 / agree 2). Классификацию/канон (VJ_core/VJ_contour, ref) делает 702_1 по дампу `raw/f1-contour-DuaLipa-Levitating.json` (ref MIDI не использовался, `NOT_AVAILABLE`).

---

## 3. Скриншоты (`C:\Users\nikit\Desktop\Референсы\_inbox\2026-12-18\006-pilot\Dua Lipa - Levitating\`)

| файл | что | SHA-256 |
|---|---|---|
| `timeline_practice.png` | ⛶ practice-fullscreen: окно `37.7–45.7 s`, линейка `38.000…45.000`, шапка `F1-контур: 6909 озвученных из 9518 кадров · 1045 сегм. · 402 нот · отскоков: 13 (серий: 7)`, `t = 40.967 s`, `окно 37.7–45.7 s · шаг 1 с` | `5305c7a0244fbbee10ca8d271d3dd251b2e8563eff000abc86dc91fe70f17a39` |
| `timeline_whole.png` | доп.: whole-track (DOM «весь трек»), линейка `00:00.000 … 03:30.000` (шаг 30 с), 13 подписей, скобки `S1 ×3 S3 ×3 S4 ×3`, `окно -0.3–218.8 s`, `t = 73.536 s` | `6d0e2c8e7756256dafb5089e53a9d1145b6c1772363fe3edbb671f817b8ebe0a` |

## 4. Raw (`team-m/reports/observations/newtracks-2026-12-18/raw/`)

| файл | что | SHA-256 |
|---|---|---|
| `f1-contour-DuaLipa-Levitating.json` | дамп F1-записи из IDB (read-only): 9518 points / 1045 segments / 402 notes, params, optionsKey, createdAt 1797609489710 | `8d83516495a86816349ed95afe8bba25aaa5f5b010dca87b9a534ded8e342802` |
| `pitchline-bounces-DuaLipa-Levitating-2026-12-18.json` | экспорт ⤓ JSON | `42ebb51a45c563324b0d969868b1c2ac8983098350f1bcb19f934cf1591907be` |
| `pitchline-analyzer-DuaLipa-Levitating-2026-12-18.json` | дамп `window.__pitchlineAnalyzer` | `9d3d37ced37a368cd0fa9fcb1912cfdddcc8778a51f7487aec2e396668d4f475` |
| `console-errors-levitating.log` | console errors (вся сессия; после reload — 7) | `5cfafafe697f6eb882c3086a69414b5f18b5fe7a86ecf8f922690d41bfb62ae7` |
| `console-warnings-levitating.log` | console warnings | `e4bee31a6c927a904d72d43bf3568ac05580972e018475ace176e55fa13f80d0` |
| `browser-probe-timeline-2026-12-18.json` | зонд longtask/lag/memory (reload → Levitating) | `f003eaeaf37966fb8b8f357f85cd9ee71ea71628e0a5abe092b86be2b01c624b` |

---

## 5. Console и поведение (наблюдения)

- Console после reload: **7 errors** — auth refresh `ERR_NETWORK_CHANGED` (1), mic permission-denied (3), `lrclib.net` ×3 (Levitating) — известные/безобидные; JS-исключений страницы **0**. Новые для Levitating: 3× lrclib + 2× mic.
- Зонд (тот же, после reload):
  - **импорт ZIP Levitating (18:57:01):** longtask 52/327/**996**/323 мс; drift 177/135 мс; heap пик ~384 МБ (после — 240–308).
  - **открытие трека (18:57:33):** longtask 146/165/149/**713**/89/**1551**/111/… мс; event-loop drift **1162 мс** → ~1.2 с «залипание» интерфейса при открытии нового трека (F1 ещё не в кэше). После открытия длинных longtask нет — периодические 80–150 мс; «Готовлю карту вокала» ≈36 с.
  - Фриза с перезагрузкой не воспроизведено. Для вопроса OWNER: новые данные — **открытие нового трека = блок main thread 1.55 с; ZIP-импорт 58 МБ = ~1.0 с**.
- Мелочь: в первые ~2–3 с после открытия плеер показал длительность прошлого трека (`0:00 / 3:36`), затем правильную `3:23`; на проверку не влияет.

---

## 6. Границы / следующий шаг

`src/` не менялся (porcelain 88), commit/push нет; A/held-out/golden/rev3.4/§4 не трогал; `OWNER_CONFIRMED` не присваивал; `vj_metric_v2.py` не запускал; ref MIDI не использовался/не генерировался; пороги/настройки/ноты не менял. **STOP после Levitating** — остальные 4 трека (Back To Black, Creep, ИСКАЛА, Hallelujah) после разбора 702_1/OWNER. Для канона: `raw/f1-contour-DuaLipa-Levitating.json` (`8d835164…`) → `vj_newtrack_check.py` у 702_1.
