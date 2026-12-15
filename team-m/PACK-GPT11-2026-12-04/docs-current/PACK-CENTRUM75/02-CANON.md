# 02 · Канон: числа, которые нельзя двигать

Это не «наши предпочтения». Это замороженный измерительный контракт R2. Любое изменение — только решением владельца (Никита), с пометкой `ПРЕДЛОЖЕНИЕ` и ценой.

## 2.1 Пороги измерения

| параметр | значение | что делает |
|---|---|---|
| `ZONE_IN_CENTS` | **35.8** | вход в зону |
| `ZONE_ANCHOR_CENTS` | **50** | якорь полутона 12-TET (решение 702, не замер) |
| `THETA_GAP_CORPUS_V2` | **14.17** | порог разрыва корпуса; **в порог зоны не входит** |
| `depthMax` | **0.5** | глубина модуляции, выше — не судим |
| `octaveCents` | **600** | октавный скачок |
| `windowFrames` | **7** | окно медианы |
| `confirmFrames` | **2** | подтверждение перехода |
| `gapBreakMs` | **50** | разрыв трека |
| `hopSamples / rate` | **1024 / 48000** | шаг кадра офлайн = 21.3333 мс |
| знаменатель | только `reason === 'ok'` | `pending / gap / no-pitch / …` не судятся |

Зоны: `in / above / below / unclear`. Причин 13: `ok, pending, gap, no-pitch, no-target, not-ref, unconfirmed, veto, low-conf, creak, aperiodic, octave, no-window`.

Импликации (проверены кодом, не декларацией): `zoneOf` не возвращает `unclear`; `reason = zone === 'unclear' ? 'pending' : 'ok'`. Отсюда запрещены `ok ∧ unclear` и `pending ∧ in/above/below`.

## 2.2 Замер BTH (наш, воспроизводимый)

```
frames 9191 · addressed 5110 · judged 4080 · inSec 64.426667 · judgedSec 87.040000
inShare 0.740196 · notIn 0.259804 · above_n 719 · below_n 341
oct_frames 502 (0.098239) · glide 472 (0.115686) · rhythm 104 (при 289 границах, 0.359862)
flap4Rate 1.012 /с (порог 1.80)
```

Источник: `measure/measure-2026-12-03/dumps-layer/CARD-PRODUCT.csv` + `breaking-the-habit.jsonl`.

**Ловушка:** числа слоёв (`layerOn 25 976 / 18 472 / 0.711118`) — это **BTH**, не корпус 9 стемов. Другой знаменатель. Смешивать нельзя.

## 2.3 Синхрон строк

```
syncOf(line) = words.length > 0 && band(confidence) !== 'low' ? 'word'
             : (start !== null && end !== null)          ? 'line'
             :                                              'none'
```

- `LOW_CONFIDENCE = 0.55`, `HIGH_CONFIDENCE = 0.8` (`src/sync/word-sync/confidence.ts`).
- Уровень — **на строку**, не на трек. Один трек = `word/line/line/none` (mixed-фикстура r3).
- `line` не повышается до `word`. Цвет вердикта на `line` запрещён (C-G4).
- В продукте поле маркера — `markerType`; в стенде и фикстуре — `kind`. Канон поля ещё не зафиксирован: это открытый риск, не решение.

## 2.4 Что считается «проверенным»

- Тело предиката прогнано, а не прочитано.
- Число воспроизведено командой из `measure/`.
- Для гейтов: есть мутация, на которой гейт обязан упасть.

Всё остальное — `NOT-VERIFIABLE`, и это нормально.
