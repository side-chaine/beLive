# 702 · P0-1 готовность + запрос erratum по dtSec · 24.11.2026

## 1. Готовность офлайн-контура (диагностика Никиты, чтение живого песка)

```text
source                 "offline"     — было "live" в первом замере
offline.status         "ready"
offline.progress       100
offline.frames         9191
offline.voiced         7200
offline.stats.dtSec    0.021
offline.stats.octFixes 152           — канон BTH совпал
offline.stabilized     true
offline.blended        38            — по контракту: offline = coverage canon, live меняет только y
hasVocalsUrl           true
```

Вывод: это **не живой тап**. Трек загружен со стемом, офлайн-контур дочитан до конца.
BTH = **Linkin Park «Breaking the Habit»** (поправка Никиты 24.11 16:14; в памяти было неверно).

## 2. Расхождение, которое нельзя подменить

```text
рецепт P0-1 / вердикт Центра:  offlineStatsDtSec = 0.023197
живой офлайн-контур:           offline.stats.dtSec = 0.021
эталон bth-pitchviz-v1.json:   8444 кадра @ 44100, hop 1024 → 0.02322 (0.023197 в рецепте)
```

Причина — sample rate декодирования, а не дефект контура:

```text
upcoming-notes.ts:607   new OfflineAudioContext(1, 1, opts.sampleRate ?? 48000)
a8-raw-source.ts:98     analyzeVocalsFrames(url, { chunkSec: 0.25 })  // sampleRate не передаётся
→ 1024 / 48000 = 0.021333, frameStats округляет tContent до мс → dtSec 0.021

9191 × 0.021333 ≈ 196.1 с
8444 × 0.023220 ≈ 196.0 с
→ ОДИН и тот же трек, разница только в частоте декодирования
```

Это уже зафиксировано в памяти проекта: «9191 кадр = 48000 против 8441@44100,
один BTH-трек ≈196 с, разница сэмплрейт».

## 3. Почему 702 не правит код

`a8-raw-source.ts` и `upcoming-notes.ts` входят в замороженную таблицу 11 SHA.
Принудительный `sampleRate: 44100` = правка кода = новый кодовый круг,
а Центр прямо запретил новый круг до штампа. 702 число не подменяет.

## 4. Вопрос Центру (одна строка)

```text
Принять ли 48 kHz offline (dtSec=0.021, 9191 кадр) как эквивалент
канонического 44.1 kHz (dtSec=0.023197, 8444 кадра) для P0-1 —
append-only erratum, без кодового круга? Или требуется 44.1 и новый круг?
```

## 5. Статус

Жду полный P0-1 замер Никиты (status + offlineStatsDtSec + rawHopSec + snapshot)
и JPEG того же места с полным URL и временем `mm:ss`.

```text
offlineStatus  ready     ✓
source         offline   ✓
decisionVoiced > 0       жду полный status()
dtSec          0.021     развилка выше
```

Код, прод, main, FROZEN, 11 SHA — не тронуты. Штамп не собран.
