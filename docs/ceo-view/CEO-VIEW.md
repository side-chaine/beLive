# CEO VIEW · PitchLine baseline · 2026-12-14

**Назначение:** одностраничная точка входа после каждого `_CEO` handoff. Читается первой, ведёт к полному Dossier и архитектуре.

## Состояние

| Поле | Значение |
|---|---|
| Ветка | `pitchline-baseline-2026-12-14` |
| Родительский коммит | `da021d85a1145f029b717dbf6831c259c00d653f` (parent `d4b3ade`) |
| Коммит этой доработки | заполняется после публикации; см. финальный отчёт 007 — файл не может содержать собственный SHA (self-reference) |
| Архитектура | `team-m/reports/PITCHLINE-ARCHITECTURE.md` · SHA-256 `ca62d11498c1f74a6c5e0cc1f869ce6e1393485b487f62b7aa38ad342ef63e56` · 112 строк |

```text
TREE-ID:
  path: /home/nikit/projects/beLive
  HEAD: b2c77fcd0c4a9ee40034f5f38cf47921d8860401
  dirty: 453
  PitchCanvas.tsx   02c643f987188c4f54492db6b2e8bb1122680fd1c34479ae8c2959840fc1691e
  RehearsalRail.tsx 3a16af09c332e41359d8b98c59844dfbd29f1bc85632cf7faaa4002676a2cd05
  pitchviz.ts       60143857cffcf5739c8970e3b5a160402d60bb2ddf35301c13fe2de6332ca9bf
  config.ts         2723a912466d7cc65f49934eecb4ea3c026f7a1012387665e8662906535e4162
```

## Порядок чтения

1. `CEO-VIEW.md` (этот файл)
2. [`PITCHLINE-ARCHITECTURE.md`](https://github.com/side-chaine/beLive/blob/da021d85a1145f029b717dbf6831c259c00d653f/team-m/reports/PITCHLINE-ARCHITECTURE.md) — полная карта по REV01
3. Скриншоты 01 → 02 → 03 (`screenshots/`)
4. `MANIFEST.md` — SHA и размеры всех артефактов

**Ограничение ссылок:** все внутренние ссылки даны относительно репозитория. Жёстко привязать их к коммиту, который сам их содержит, невозможно (self-reference); direct URL, привязанный к опубликованному коммиту, выдаётся в финальном отчёте 007 и в GitHub-навигации.

## Что означают скриншоты

| # | Файл | Что показано | Что доказано / НЕ доказано |
|---|---|---|---|
| 01 | `screenshots/01-single-area-target.png` | Компактный PitchLine в рейле: **одна область, синий контур Reference виден**. Оранжевый user-контур в захвате отсутствует (нет живого голоса) — не догадываться. Имя файла историческое (`target`). | UI-state evidence; не доказывает поведение. |
| 02 | `screenshots/02-fullscreen-split-current.png` | Fullscreen «вся партия»: **одна область, синий контур, плейхэд по центру**. Двух полос в захвате нет; имя файла историческое (`split-current`). | Статичный скриншот **не доказывает** stutter/дрожание. |
| 03 | `screenshots/03-mini-billy-current.jpg` | mini PitchLine в чате Билли, компактная полоса. | Отдельный mini-компонент в коде **не найден** → `NOT-VERIFIABLE`. |

**Скриншоты — это UI-state evidence, а не доказательство поведения или производительности.**

## Приоритеты

- **P1** F1 / Reference detection quality — PRIMARY.
- **P2** Performance stability — PRIMARY.
- **P3** Color / geometry — DEFERRED только для реализации. OWNER-COLOR и OWNER-GEOM **RESOLVED**: blue = Reference, orange = user/mic/rehearsal; one-area default, split только явно. Implementation GO не выдан.

## Четыре класса ошибок (раздельно)

1. **Detector error** — F0/октавы/медиана; `yin-processor.js:155-171`.
2. **Contour error** — F1-геометрия/швы/формула offline-карты; `PitchCanvas.tsx:1165-1167,1466-1468`; `pitchviz.ts:260-275,143-163`.
3. **Source-selection error** — feed-offline подмена, мёртвый писатель, конкуренция F1/explicit; `useLivePitchFeed.ts:334-348`; `PitchVizBridge.tsx:479-494`.
4. **Render jitter** — `voicePanelModel`/200 ¢; `PitchCanvas.tsx:744`.

## Две performance-гипотезы (НЕ смешивать)

- **`storeIsPlaying` / `now` stepping:** часы и шаг транспорта — дрейф на паузе (`PitchVizBridge.tsx:472-476`), rate-асимметрия (`PitchCanvas.tsx:355-356` против `pitchviz.ts:116-118`), три источника now. **HYPOTHESIS / PARTIAL.**
- **`voicePanelModel` / 200-cent rounding:** геометрия оси нижней полосы — пересчёт каждый кадр, скан всех voice-кадров, квант 200 ¢, `w1` по последнему кадру (`PitchCanvas.tsx:744`, `voicePanelModel :99-119`). **HYPOTHESIS, не measurement.**

## Frozen boundaries и исключения

Frozen: `src/audio/engine-v3/`, `src/Rehearsal/bridge/`, `src/bridges/`, `vendor/`, исторические пути канона (`tools/dsh/frozen-paths.mjs`), R2 values, `F1_ALGORITHM_VERSION`, pitch thresholds.
Исключения baseline: 27 DIAGNOSTIC/TEST ONLY, 15 UNCERTAIN, agent-промпты, `package.json`, `.gitignore`, `index.html`, docs-удаления, untracked-артефакты, `App.tsx` (смешанный diff). R2/thresholds/F1-версия — без отдельных правок; константы из копий не вырезаются.

## Пределы доказательств

Всё статично, кроме отмеченного: runtime не запускался, micro/audio-путь не проверялся, величина perf↔ctx сдвига неизвестна, причинность видимых скачков **NOT-PROVEN**. Это не доказательство улучшения F1 accuracy или performance.

— 007 / Пич_о, 2026-12-14
