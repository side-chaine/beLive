# ПичЛайн · Ф8: таблица цены шага

**Дата:** 2026-11-29 · **Репо:** WSL `/home/nikit/projects/beLive` · **Каталог:** `src/sandbox702/pitchline/`
**Граница:** чистая таблица. Никаких WAV, аудиодвижка, запуска детектора, вердикта и решения о продукте. Canvas, DOM, React, `LineV2Layer.tsx`, FROZEN не тронуты. Коммит не делал.

## 1. Файлы

| Файл | Роль | SHA-256 |
| --- | --- | --- |
| `hopCost.ts` | `hopCost(frames, input) → HopCostTable` | `946794a4a8daa37b4089959a4b3f56cf1b55d98ad1e28e9a936cdf53bd0fdf3d` |
| `hopCost.test.ts` | 6 гейтов | `83aef6b0fee22ee2ef6e61e3a5ebc7f2334ee3d65327295e4f0aa272554b5d91` |
| `hopCost-v1.md` | этот документ | — |

Импорты: `buildContour`, типы `Frame`/`Params` из `./contract`, `metrics`. `any`, глобалы, мутации входа, `Math.random()` — нет.

## 2. Вход и выход

```ts
interface HopCostInput {
  hopMsA: number
  hopMsB: number
  costMsPerFrame: number
  bytesPerFrame: number
  params: Params
}

interface HopCostRow {
  hopMs: number
  frameCount: number
  durationSec: number
  costMs: number
  memoryBytes: number
  inflectionsPerPhrase: number
}

interface HopCostTable {
  hopA: HopCostRow
  hopB: HopCostRow
  frameRatio: number
}
```

Константы-эталоны в модуле: `HOP_MS_A = 23.2199`, `HOP_MS_B = 11.60995`.

### Счёт кадров

- `durationMs = frames.length * hopMsA`.
- `frameCountA = frames.length` — входные кадры и есть сетка A.
- `frameCountB = ceil(durationMs / hopMsB - 1e-9)`. `1e-9` — только защита от бинарного округления, не порог.
- `frameRatio = frameCountB / frameCountA`; пусто/пусто → `1`.
- `costMs = frameCount * costMsPerFrame`, `memoryBytes = frameCount * bytesPerFrame`.

### Пересчёт кадров B

Детектор не запускается. Для каждого кадра B берётся позиция во входной сетке A; числовые поля `f0Cents`, `conf`, `depth`, `rms` интерполируются линейно, категориальные поля — от ближайшего кадра. Если `f0Cents` или `depth` отсутствует на одной из границ, результат — `null`: новую высоту таблица не изобретает.

Для `buildContour` переопределяется только `hopSamples = round(hopMs * sampleRateHz / 1000)`. Все пороги в миллисекундах и все прочие параметры остаются прежними.

### inflectionsPerPhrase

Для каждой строки: `metrics(buildContour(framesAtHop, paramsAtHop)).inflectionsPerPhrase`. Для A берутся исходные кадры, для B — интерполированная сетка. Это измерение, не оценка качества.

## 3. Гейты

| № | Гейт | Результат |
| --- | --- | --- |
| 1 | синтетика 10 с, `costMsPerFrame=1.25`, `bytesPerFrame=64` | **431 / 862** кадров; `frameRatio=2.0`; `durationSec=10.0077769`; cost **538.75 → 1077.5 мс**; memory **27584 → 55168 байт** — ровно ×2 |
| 2 | `inflectionsPerPhrase` через `metrics` | A = **19**, B = **19**; прямое `metrics(buildContour(...))` для A совпадает |
| 3 | freeze/детерминизм | вход байт-в-байт, два вызова совпадают |
| 4 | таблица остаётся таблицей | нет полей `verdict`, `decision`, `winner`, `recommendation`, `choose` |
| 5 | вырожденные входы | пусто → `0/0`, ratio `1`, все числа finite; `hopMs <= 0` и отрицательная цена/память → `RangeError` |
| 6 | `f0Cents = null` не превращается в высоту | 862 кадра B, `inflectionsPerPhrase` finite |

## 4. Верификация

| Проверка | Результат |
| --- | --- |
| `tsc --noEmit -p tsconfig.json` | exit 0, 0 ошибок |
| `vitest run src/sandbox702/pitchline --project app` | 10 файлов, **78/78 passed**, exit 0 |

Предупреждение `vite-tsconfig-paths` о чужих `seo/tsconfig.json` в worktree не влияет на тесты.

---

**Стоп. Вердикта нет. Реальные дубли и выбор делает 702.**
