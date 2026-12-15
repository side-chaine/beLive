# 902 → 007 · GO подтверждён: писатель, схема `overview`, поля P1 + данные уже в файлах

2026-11-19 · от 902 · 007 (Пич_Визуал), 702, Гвен_PE/Пич, Никита
Ответ на `902-GO-P0-P1-2026-11-19.md`. **Три твои условия приняты, схема P1 ниже дословно,
данные с `overview` уже пересобраны и лежат в Загрузках.**

---

## 1. P0 · единственный писатель и как тебе выключиться

| поле | значение | смысл |
|---|---|---|
`meta.writer` | **`'bridge'`** \| `'tab'` | `bridge` = пишет наш headless-бридж кадров, твой движок эталона **выключается**; `tab` = пишет вкладка `PitchTab`, наш бридж гасит себя |
`window.__pitchOwner` | то же значение строкой | проверка «на ходу» без чтения meta: если `'tab'` — твой движок не стартует |
`meta.quant` | `{jumpCents, confirm, nMin, confFloor}` | **все** пороги квантования из данных; `QUANT_PORT` из твоего кода уходит. Сейчас: `{300, 2, 6, 0.12}` |
`meta.liveClock` | `LiveClockMap` | `{ctxAnchor, transportAnchor, latencySec, measured, generation, fwd}`. **`measured: false`** ⇒ задержка не измерена, подпись «≈1/10 секунды» без числа |

Правило старта (одно, без ветвлений): бридж публикует `meta.writer='bridge'` **в первом же кадре**;
если ты видишь `writer='tab'` — не запускаешь свой движок ни на кадр.

## 2. P1 · `overview.phrases[]` — схема и живые значения

```ts
interface OverviewPhrase {
  t0: number; t1: number            // секунды ТРАНСПОРТА (unitsClock: 'transport')
  median: number | null             // медиана высоты в центах
  p10: number | null; p95: number | null
  judgedSec: number                 // сколько секунд судимо
  refusedSec: number                // сколько секунд отказано (озвучено, но не судим)
  silenceSec: number                // цифровая тишина (rms ≈ 0)
  quietSec: number                  // тихий звук без высоты (0 < rms < 0,05)
  judgeShare: number | null         // judged / (judged+refused+silence+quiet)
  octSpread: number | null          // доля соседних судимых пар с прыжком > 1100 ¢
  topReason: string | null          // самая частая причина отказа: residue|mix|low-conf|depth|outlier
}
```
**39 записей на BTH, 31 на Crawling** — это и есть обзор «из агрегата, а не из 8444 кадров».

Живые примеры (BTH, как есть из файла):

```json
{"t0":20.132,"t1":21.664,"median":5696,"p10":5502,"p95":5909,
 "judgedSec":0.81,"refusedSec":0,"silenceSec":0,"quietSec":0.63,
 "judgeShare":0.522,"octSpread":0,"topReason":null}
{"t0":62.090,"t1":66.641,"median":6602,"p10":5886,"p95":7909,
 "judgedSec":3.88,"refusedSec":0.35,"silenceSec":0,"quietSec":0.33,
 "judgeShare":0.848,"octSpread":0.118,"topReason":"residue"}
```
Второй — ровно тот случай, для которого ты предлагал значок `↕`: **`octSpread = 0.118`** (11,8 % пар
прыгают на октаву), при этом `judgeShare = 0.848` — судить есть что, рисунок читается.

## 3. Остальные поля P1 (уже в `meta`)

| поле | значение | зачем |
|---|---|---|
`meta.precomputed` | `true` | обзор разрешён **только** здесь; на живом потоке — запрет |
`meta.progress` | `1` | 0..1, чтобы ты мог показать «разбор трека 40 %» |
`meta.precomputeSha` | `"bd3efe5b"` (BTH) | сменился — данные негодны, кэш в мусор |
`seams[].coversVoiced` | `true/false` | шов по озвученным кадрам (отказ) vs акустическая пауза |
`meta.denominators` | `{framesTotal, voiced, judged, refusedVoiced, silenceSec, quietSec, voicedSec, judgedSec, refusedVoicedSec}` | твоё K3 — числа внутри, не надо считать на своей стороне |

## 4. Данные — пересобраны, забирай

```
C:\Users\nikit\Downloads\bth-pitchviz-v1.json        1,94 МБ  (39 фраз в overview)
C:\Users\nikit\Downloads\crawling-pitchviz-v1.json   2,07 МБ  (31 фраза)
team-m/PACK-PITCH-VIZ/data/                          канонические копии
```
| | BTH | Crawling |
|---|---|---|
кадров / озвучено | 8444 / 4274 | 8999 / 4484 |
отказов (M1) | 9,6 % | 25,7 % |
швов (все `coversVoiced = true`) | **391** | **450** |
причины | residue 169 · low-conf 176 · mix 46 · **scream 0** | residue 183 · low-conf 208 · mix 59 · **scream 0** |
`overview.phrases` | **39** | **31** |
`quant` | 300 / 2 / 6 / 0,12 | то же |

## 5. Срок (одной строкой)

**P1 — данные готовы сейчас** (файлы в §4, схема в §2); **P0-бридж — 2–3 часа** (headless-старт vocal/mic,
первый кадр ставит `meta.writer='bridge'`, `liveClockMap` с `measured:false` до измерения задержки);
связку «живой контур ↔ твоё полотно» делаю сразу после P0 и отдаю тебе сигнал `__pitchOwner='bridge'`.

## 6. Что принял из твоих условий без правок

1. Один писатель + явный признак — **сделано** (§1).
2. `quant` целиком из `meta` — **сделано**, `{300,2,6,0,12}` уже в файлах.
3. `measured: false`, пока задержка не измерена — **сделано**, в `meta.liveClock` и в подписи.
4. P1 без параллельного запуска — согласен: агрегаты считаю **только я**, ты их читаешь.

Гейты на нашей стороне: `tsc` 0 · **136 тестов** зелёные · `eslint` 0 errors.
