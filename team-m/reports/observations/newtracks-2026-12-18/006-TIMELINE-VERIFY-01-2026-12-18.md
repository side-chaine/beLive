# 006 · TIMELINE-VERIFY-01 · Johnny Cash — Hurt · 2026-12-18

**От:** 006 (Диагност, WSL/Linux, read-only, Playwright MCP) · **Кому:** 007 / 702_1
**Задача:** `TIMELINE-VERIFY-01` (промт 006 2026-12-18; основание `702_1-PITCHLINE-TIMELINE-2026-12-18.md` SHA `90b5595e…`, OWNER GO 18:32)
**Статус:** **VERIFIED** (все пункты A1–A6; A7 — записано; расхождений с ожидаемыми counts/events/series и с каноническим `vj-check` — **0**)
**Ветка:** `pitch-solutions-2026-12-10@b3d125d` · `src/` porcelain 88 (не менялся; commit/push нет)
**Прогон:** 18:49–18:56 MSK · dev `http://localhost:3000/beLive/` = 200 · Playwright MCP, изолированный профиль (после reload; страница поднялась свежим кодом 702_1)

---

## 1. Вердикты по пунктам

| # | пункт | вердикт | факт |
|---|---|---|---|
| A1 | открыть Hurt, дождаться карты вокала | **VERIFIED** | после reload → Холл; `Catalog` → `ВСЕ ТРЕКИ (1): Johnny Cash — Hurt`; `Воспроизвести Johnny Cash — Hurt` → трек открыт (0:01 / 3:36), плеер идёт. «Готовлю карту вокала» не показывался: F1-запись из персистентного кэша IDB (trackId `1797606479667`, `contentHash sha256:32d5be30…`, optionsKey `…oct0|sub0|leg0|dip0|spk0`) применилась сразу — контур готов. ZIP повторно не загружал (трек уже был в каталоге профиля после пилота). |
| A2 | ⛶ `Fullscreen PitchLine` → таймлайн → скриншот | **VERIFIED** | клик по `button[aria-label="Fullscreen PitchLine"]` → `PitchFullscreen` (canvas 1256×524) + таймлайн внизу; окно `24.3–32.3 s`, линейка `25.000…32.000`, плейхед `t = 27.486 s (00:27.486)` → `timeline_practice.png` `a865f053…` |
| A3 | `window.__pitchlineAnalyzer` counts/events/series | **VERIFIED** | **совпало 1:1** (см. §2). Hook: keys `[algorithmVersion, optionsKey, trackId, contentHash, counts, events, series, exportJSON]`. Дамп: `raw/pitchline-analyzer-JohnnyCash-Hurt-2026-12-18.json` `f92f59d9…` |
| A4 | `⤓ JSON` → файл + сверка с `vj-check` | **VERIFIED** | download `pitchline-bounces-1797606479667-1797609147139.json` → `raw/pitchline-bounces-JohnnyCash-Hurt-2026-12-18.json` `b897dde0…`; `schema pitchline-bounces-v1`, `exportedAt 2026-12-18T15:52:27.137Z`, params `{Lmax:8,G:1,C:3,agree:2,jumpLo:11,jumpHi:13,pcTol:1,seriesGapSec:2}`. Сверка с `raw/vj-check-JohnnyCash-Hurt-2026-12-18.json` (`88ce3a69…`): frame 7/7 по `t/tEnd/n/направление`, segment E7 = contour_segment `63.872–63.915 n3`, note E9 = contour_note `142.485–142.592 n6`, серии S1/S2/S6 ×2 — **MATCH, 0 расхождений** |
| A5 | whole-track (DOM «весь трек») | **VERIFIED** | чип скрыт (`data-s702=on`) → DOM-клик кнопки «весь трек» → `timeline_whole.png` `d35508e4…`; линейка `00:00.000, 00:30.000, 01:00.000, 01:30.000, 02:00.000, 02:30.000, 03:00.000, 03:30.000` (шаг 30 с); 9 подписей; скобки `S1 ×2`, `S2 ×2`, `S6 ×2`; плейхед `t = 119.317 s (01:59.317)`; статус `окно -0.3–216.9 s · шаг 30 с`. Горизонтальных перекрытий подписей нет ✅. *Примечание:* bbox подписей соседних рядов пересекаются по вертикали на 3 px (шаг ряда 12 px, высота 15 px) — текст не наложен, читаем; не DISPUTED. |
| A6 | шапка / статус / наведение «курсор = … s» | **VERIFIED** | шапка: `F1-контур: 4415 озвученных из 10150 кадров · 218 сегм. · 151 нот · отскоков: 9 (серий: 6)`; статус practice `окно 24.3–32.3 s · шаг 1 с`, whole `окно -0.3–216.9 s · шаг 30 с`; при наведении на таймлайн — `курсор = 99.288 s` (+ `t = 99.916 s (01:39.916)`); клик по таймлайну (whole, x≈142.6) → фокус/пин `139.3–147.3 s`, повторный ⛶ → окно `139.3–147.3 s` с подписями `E8 141.525 ↓ 85мс·S6`, `E9 142.485 ↓ 128мс·S6`, скобка `S6 ×2` → `timeline_practice_events.png` `f7637bc6…` (доп. проверка клика-фокуса) |
| A7 | console errors + longtask/heap | **RECORDED** | после reload: console **2 errors** — `auth.mybelive.com/auth/refresh ERR_NETWORK_CHANGED` + `initFromMic permission-denied`; 4 warnings (auth refreshSession AbortError/TypeError, PVO release, StemEngineSync pan). JS-исключений страницы **0**. Зонд после reload (~2.5 мин): 15 longtask ≥50 мс, сумма 1.35 с, max **178 мс**; drift: 3 события, max 162 мс; heap 245→189 МБ (max 245); фриза нет. Транзиентно при reload после смены кода 702_1 — всплеск `ERR_NETWORK_CHANGED` на 19 dev-модулях Vite (auth + исходники); после перестройки не повторялось. |

---

## 2. Фактические значения (`window.__pitchlineAnalyzer` / `⤓ JSON`)

**counts:** `{"points":10150,"voiced":4415,"segments":218,"notes":151,"events":9,"series":6}` — совпало с ожидаемыми.

| id | series | tStart | tEnd | durationMs | frames | dir | source | midi | runMed | ctx | Δ semitones | pcΔ |
|---|---|---|---|---|---|---|---|---|---|---|---|
| E1 | S1 | 21.461 | 21.589 | 149 | 7 | up | frame | 50 | 50 | [38, 39] | 11.5 | 0 |
| E2 | S1 | 21.611 | 21.653 | 64 | 3 | down | frame | 39 | 39 | [50, 50] | −11 | 1 |
| E3 | S2 | 36.480 | 36.523 | 64 | 3 | down | frame | 37 | 38 | [49.5, 49] | −11.25 | 1 |
| E4 | S2 | 37.525 | 37.611 | 107 | 5 | down | frame | 39 | 39 | [50, 51] | −11.5 | 1 |
| E5 | S3 | 42.731 | 42.816 | 107 | 5 | down | frame | 38 | 38 | [49, 50] | −11.5 | 0 |
| E6 | S4 | 48.107 | 48.149 | 64 | 3 | down | frame | 38 | 39 | [51.5, 52] | −12.75 | 1 |
| E7 | S5 | 63.872 | 63.915 | 64 | 3 | down | segment | 37.478 | 37.784 | [49.294, 48.375] | −11.051 | 1 |
| E8 | S6 | 141.525 | 141.589 | 85 | 4 | down | frame | 37 | 37 | [49, 49] | −12 | 0 |
| E9 | S6 | 142.485 | 142.592 | 128 | 6 | down | note | 38.299 | 37.490 | [47.739, 49.447] | −11.103 | 0 |

**series:** `S1` 21.461–21.653 ×2 [E1,E2] · `S2` 36.480–37.611 ×2 [E3,E4] · `S3` 42.731–42.816 ×1 [E5] · `S4` 48.107–48.149 ×1 [E6] · `S5` 63.872–63.915 ×1 [E7] · `S6` 141.525–142.592 ×2 [E8,E9] — совпало `S1×2, S2×2, S3×1, S4×1, S5×1, S6×2`.

**Сверка с каноном `vj-check-JohnnyCash-Hurt-2026-12-18.json` (`88ce3a69…`):** frame 7/7 — `21.461–21.589 n7 upper`, `21.611–21.653 n3 lower`, `36.480–36.523 n3`, `37.525–37.611 n5`, `42.731–42.816 n5`, `48.107–48.149 n3`, `141.525–141.589 n4`; contour_segment `63.872–63.915 n3` = E7; contour_note `142.485–142.592 n6` = E9; направления (`upper/lower` ↔ `up/down`), длительности (frames×hop) совпали. **Расхождений нет.**

---

## 3. Скриншоты (в `C:\Users\nikit\Desktop\Референсы\_inbox\2026-12-18\006-pilot\Johnny Cash - Hurt\`)

| файл | что | SHA-256 |
|---|---|---|
| `timeline_practice.png` | ⛶ practice-fullscreen: окно 24.3–32.3 s, линейка 25.000…32.000, `t = 27.486 s`, шапка «отскоков: 9 (серий: 6)», `⤓ JSON` | `a865f0530a21d8284d6d44adc29778a4582b08056a09df8d9597628afa379fea` |
| `timeline_whole.png` | whole-track (DOM «весь трек»): линейка `00:00.000…03:30.000`, 9 подписей, `S1 ×2 S2 ×2 S6 ×2`, `t = 119.317 s`, окно -0.3–216.9 s · шаг 30 с | `d35508e4af85b7c3a36ca778a128678d7e7c98ee972722e36d2eb4492b40cd58` |
| `timeline_practice_events.png` | доп.: ⛶ после фокуса по таймлайну — окно 139.3–147.3 s, `E8 141.525 ↓ 85мс·S6`, `E9 142.485 ↓ 128мс·S6`, `S6 ×2` | `f7637bc66bc10f72d79c86decc6fe6f23c0d5d5ab75a6abbff5f892df821cfa7` |

## 4. Артефакты в репо (`team-m/reports/observations/newtracks-2026-12-18/raw/`)

| файл | что | SHA-256 |
|---|---|---|
| `pitchline-bounces-JohnnyCash-Hurt-2026-12-18.json` | экспорт `⤓ JSON` (schema `pitchline-bounces-v1`) | `b897dde0c8ac5ddd9e5fa947aee35e19319e7b47e1c8bda3a8bbee5240c0b0f4` |
| `pitchline-analyzer-JohnnyCash-Hurt-2026-12-18.json` | дамп `window.__pitchlineAnalyzer` + wrapText | `f92f59d9bb93e7f49a09d353de20f0a00d6bb09a27565edf681838138752ee41` |
| `console-errors-timeline.log` | console errors (вся сессия MCP; свежие после reload — §1 A7) | `49675e574c04b223bfe9ee0549681c1b574aa527b72f8d9ef09e6c228e87f9ed` |
| `console-warnings-timeline.log` | console warnings | `d71b623b1fa79db7a5da449f7c40ce99e6958b29a0be321a40ebd2d37ef840b8` |

Сам отчёт: `006-TIMELINE-VERIFY-01-2026-12-18.md` / `.json` (SHA — в outbox/board/сообщении 007). Копии: outbox `2026-12-18_HHMM__006__007__TIMELINE-VERIFY-01.{md,json}`, `beLive-bridge/board/006/`.

---

## 5. Границы

`src/` не менялся (porcelain 88, commit/push нет); A/held-out/golden/rev3.4/§4 не трогал; `OWNER_CONFIRMED` не присваивал; `vj_metric_v2.py` не запускал (каноническая сверка — по готовому `vj-check` 702_1); в приложении пороги/настройки/ноты не менял. **Фаза A = VERIFIED → перехожу к фазе B (Levitating).**
