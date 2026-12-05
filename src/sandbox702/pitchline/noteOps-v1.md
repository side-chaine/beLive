# ПичЛайн · Ф5: границы нот как данные

**Дата:** 2026-11-29 · **Репо:** WSL `/home/nikit/projects/beLive` · **Каталог:** `src/sandbox702/pitchline/`
**Граница:** только `NoteSpan[]`. Points, segments, Frame, Params, детектор и октавная логика не трогаются. Коммит не делал.

## 1. Файлы

| Файл | Роль | SHA-256 |
| --- | --- | --- |
| `noteOps.ts` | `applyNoteOps(notes, ops)` + тип `NoteOp` | `441edbf6be5bd34aa0f4185081b506ccf6e13b47669b2c971484fc74d03935b5` |
| `noteOps.test.ts` | 6 гейтов | `465080c8b22a2545ecc3d9ec1ffc7fbc60d5a5e4ecc2a0c2d80e3f077165c7d1` |
| `noteOps-v1.md` | этот документ | — |

Импорт в `noteOps.ts`: только `type { NoteSpan } from './contract'`. `Math.random()`, глобал, мутации входа — нет.

## 2. Операции

```ts
type NoteOp =
  | { kind: 'moveBoundary'; noteIndex: number; side: 'start' | 'end'; tSec: number }
  | { kind: 'splitAt'; noteIndex: number; tSec: number }
  | { kind: 'merge'; noteIndex: number }
  | { kind: 'setTarget'; noteIndex: number; targetMidi: number }
```

- Индексы в каждом следующем опе относятся к текущему массиву (после split/merge).
- `splitAt`: новая правая нота получает детерминированный id из максимального числового суффикса + 1; оба куска копируют `pitchCents` исходной ноты. Индексная граница делится пропорционально времени.
- `merge`: остаётся левая нота — её `noteId`, `pitchCents` и `targetMidi`; границы — объединение двух.
- `moveBoundary`: меняется только `tStartSec` или `tEndSec`, с защитой `start < end`.
- `setTarget`: меняется только `targetMidi`, кламп `0..127`.
- Невалидный индекс или вырожденная правка пропускается, а не «исправляется».

## 3. Шесть гейтов

| № | Гейт | Результат |
| --- | --- | --- |
| 1 | 100 seeded-операций | 27 moveBoundary / 19 splitAt / 29 merge / 25 setTarget → 4 ноты; points и segments байт-в-байт; `pitchCents = [5700]` на всех, 100 % значений из исходника; id уникальны, `start < end` у всех |
| 2 | `splitAt(0.4)` | 2 ноты, граница `0.4 с`, общая индексная граница, оба `pitchCents=5700`, id разные |
| 3 | `merge(0)` | 1 нота, `pitchCents=5700` и `targetMidi=57` от левой, границы `0..1` |
| 4 | `moveBoundary` | нота `{0,1}` → `{0.25,0.75}`; id, pitch, target, индексы неизменны |
| 5 | `setTarget` | `200` и `-5` → `0`, `pitchCents=5700` не тронут |
| 6 | freeze/детерминизм | вход JSON-неизменен, пустые ops — точный no-op, повтор ops даёт байт-в-байт тот же результат, невалидный индекс пропущен |

## 4. Правка Ф4, принятая перед Ф5

- Гейт 1: вибрато — диапазон **85–105 %**, а не «≥85 %». Окно `500 мс` даёт **85.53 %**, дрейф **2.917 %**, jitter **846.27 ¢/с**; окно `400 мс` давало 107.22 % и 1031.93 ¢/с — усиление и ухудшение метрики, отклонено.
- Гейт 6: `afterDrift.jitterCentsPerSec <= before * 1.02`, `breaksPerSec` не растёт. `operators.test.ts` SHA `6639624a…5fd3111c`, `operators-v1.md` SHA `7bf28437…b286c59`.

## 5. Верификация

| Проверка | Результат |
| --- | --- |
| `tsc --noEmit -p tsconfig.json` | exit 0, 0 ошибок |
| `vitest run` 6 файлов sandbox702 | **54/54 passed**, exit 0 |
| `vitest run` полный | 1777 тестов: **1774 passed / 3 failed** |
| три базовых файла отдельно | те же **3 failed** (`notify-bridge` ×2, `lrc-version-consensus` ×1) |

---

**Стоп. Ф6 не начал — жду `GO Ф6`.**
