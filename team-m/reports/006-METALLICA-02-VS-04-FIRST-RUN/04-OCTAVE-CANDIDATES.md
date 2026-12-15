# 04-OCTAVE-CANDIDATES · 04 PitchLine

```text
STATUS: NOT-VERIFIED · NO CANDIDATES EXTRACTED
```

## Вывод

Октавные кандидаты для 04 **не извлечены** и не выдуманы. Причина: визуальный контур доступен только в PNG, а vision текущей модели NOT-VERIFIED; числовой контур через pitch-globals не отдаётся.

## Проверено

| Источник данных | Что получено |
|---|---|
| `__pvizBridgeRaw.ref / voice / windowedRef / windowedVoice` | пустые объекты `{}` (на паузе и при игре) |
| `__pvizOct`, `__pvizA8` | `null` |
| `__pvizDraw.refFrames / refVoiced / notesDrawn / dotsDrawn` | `0 / 0 / 0 / 0` |
| `__pvizR43.snapshot` | пустой объект |
| Fullscreen PitchLine (при игре) | текстовое предупреждение «вперёд данных нет: живой поток знает только то, что уже проиграно» |

Артефакты: `diagnostics/008-pviz-globals.json`, `diagnostics/009-pviz-shapes.json`, `diagnostics/010-pviz-shapes-playing.json`.

## Доступно для vision-ревьюера

18 PNG: compact/full для каждого окна W1–W9 (`screenshots/010..027`), плюс `005-compact-pitchline.png`, `006-fullscreen-pitchline.png`, `028-pviz-playing.png`.

## Риск

- Любая «октава», названная мной по картинке, была бы догадкой — этого не делаю.
- Октавные скачки 04 требуют либо vision-пути, либо числового экспорта из Pitch-движка (сейчас недоступен).

## Следующий шаг

Когда появится одобренный vision-путь или числовой pitch-экспорт, прогнать эти же 9 окон и заполнить таблицу кандидатов с числами.
