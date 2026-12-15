# 04 · Формат передачи трека и данных (чтобы работать на одном материале)

> Просьба Босса: «можем отдать им конкретный трек (данные), чтобы работать конкретно».
> Ниже — минимальный контракт. Всё, что не указано, считается «не установлено» и не догадывается.

## §1 · Что передаём

```
track-<id>/
  meta.json          # трек, стем, параметры
  stem.vocals.wav    # вокальный стем (mono, исходный SR, тот же ноль времени, что у трека)
  notes.json         # наш результат: сегменты нот по стему
  frames.jsonl       # кадры живого прогона (нужен для разбора окна/θ/расщепа)
  report.json        # analyzePitchLog по frames.jsonl
  labels.json        # метки пользователя (см. §3) — по желанию, но именно они калибруют «расщеп»
  README.md          # что за трек, что сломано, что просим
```

## §2 · `meta.json`

```jsonc
{
  "trackId": "linkin-park-from-the-inside",
  "title": "Linkin Park — From the Inside",
  "durationSec": 175.2,
  "stemSampleRate": 48000,
  "stemChannels": 1,
  "stemOffsetSec": 0.0,          // сдвиг стема относительно нуля трека (0.0 если совпадает)
  "source": "mvsep | app-idb | manual",
  "bossNotes": "рык в Pre-Chorus 2 и Chorus 3 — там ноты пропадают"
}
```

## §3 · `labels.json` — разметка Босса

```jsonc
{ "trackId": "...", "author": "nikita", "createdAt": "2026-11-16T14:00:00+03:00",
  "labels": [
    { "atSec": 42.31, "note": "C4",  "split": 0.0, "kind": "clean" },
    { "atSec": 58.02, "note": "C4",  "split": 1.0, "kind": "full-split" },
    { "atSec": 61.15, "note": null,  "split": 0.5, "kind": "half" }
  ] }
```

- `split ∈ [0, 1]`: 0 — чистая нота, 1 — «100 % расщеп» (ноту определить нельзя).
- `atSec` — секунда трека (не стема), допуск ±0.5 с.
- Достаточно **10–20 точек на трек**; размечать всё не нужно.
- Если нота известна (спета вслух вместе с пианино) — пишем её; если нет — `null`.

## §4 · `notes.json` (наш формат результата)

```jsonc
{ "trackId": "...", "stemSampleRate": 48000, "analyzer": "sandbox702/upcoming-notes@2026-11-16",
  "params": { "frameSize": 2048, "hopSize": 1024, "maxDepth": 0.2, "minRms": 0.012, "minLenSec": 0.12 },
  "notes": [ { "startSec": 3.02, "endSec": 3.71, "midi": 60, "note": "C4", "depth": 0.041 } ] }
```

## §5 · `frames.jsonl` (кадр = одна строка)

```jsonc
{ "t": 42.31, "depth": 0.203, "secondDepth": 0.208, "amb": 1.025, "tau": 400,
  "f0": 110.3, "midi": 45, "conf": 0.0, "source": "ref", "refState": "live",
  "octUp": false, "unconfirmed": false, "theta": 1.3 }
```

| Поле | Смысл |
|---|---|
| `depth` | CMND в выбранном лаге (граница θ_win) |
| `secondDepth` | второй по глубине провал в том же кадре — **основа метрики расщепа** |
| `amb` | `secondDepth / depth` (1.0 = два равных кандидата) |
| `tau`, `f0`, `midi` | что выбрал движок |
| `conf` | уверенность ядра (vmass), 0…1 |
| `source` | `ref` / `blind` / `none` |
| `refState` | `live` / `hold` / `silent` / `absent` |

## §6 · Чего в пакете нет и почему

| Нет | Причина |
|---|---|
| аудио с микрофона певца | приватность; просим только стем и метки |
| прод-сборка | `dist` от 06.11, собирать прод без GO не будем |
| полный стем 5 дорожек | для вопроса про ноты достаточно vocals |

— 902 · 16.11.2026
