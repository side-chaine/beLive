# ПичЛайн · Ф6: разреженный EditSet

**Дата:** 2026-11-29 · **Репо:** WSL `/home/nikit/projects/beLive` · **Каталог:** `src/sandbox702/pitchline/`
**Граница:** только лог правок над `applyNoteOps`. Canvas, DOM, React, `LineV2Layer.tsx`, probe-файлы, FROZEN не тронуты. Коммит не делал.

## 1. Файлы

| Файл | Роль | SHA-256 |
| --- | --- | --- |
| `editSet.ts` | `EditDelta`, `EditSet`, `appendEdit`, `undo`, `redo`, `applyEdits`, `isEmpty` | `aaa135aba209ae6a576b4403945e7a3ffb4125a043ef2f548da2460e51a4ddb7` |
| `editSet.test.ts` | 6 гейтов | `02b46ae976a071ca1f474523e697162fdc6a2037431441a33db256f63d3b510e` |
| `editSet-v1.md` | этот документ | — |

Импорты: `./noteOps` и `type { NoteSpan } from './contract'`. `contract.ts` не менялся: Ф0-тип `EditSet` остаётся как модель «результата правки», здесь же — лог дельт. Зависимостей, `any`, глобалов, мутаций входа нет.

## 2. Модель

```ts
interface EditDelta { id: string; op: 'moveBoundary'|'splitAt'|'merge'|'setTarget'; noteId: string; payload: {...} }
interface EditSet { deltas: readonly EditDelta[]; cursor: number }
```

- Хранится **только дельта** и курсор. Снимков нот, точек и сегментов нет.
- Идентичность ноты — `noteId`. Перед каждым дельта-шагом индекс ищется заново по текущему массиву; после split/merge индексы следующих операций не «залипают».
- Undo/redo — движение `cursor`. `appendEdit` после undo отбрасывает redo-хвост.
- `applyEdits(notes, set)` применяет ровно первые `cursor` дельт к исходным `notes`. Невалидный `noteId` или нечисловой `payload` пропускается.
- `pitchCents` не пересчитывается ни одной дельтой; все высоты приходят из F5 `applyNoteOps`.

## 3. Шесть гейтов

| № | Гейт | Результат |
| --- | --- | --- |
| 1 | пустой set | `cursor=0`, `deltas=[]`, `applyEdits` возвращает **тот же массив**, байт-в-байт исходный |
| 2 | курсор | 3 append → `cursor=3`; undo → `2`; redo → `3`; append после undo → снова 3 дельты, последняя `e000002b` (старый redo-хвост отброшен) |
| 3 | identity по id | split `n000000` + setTarget `n000001` → 4 ноты; `n000001.targetMidi=64`, новая `n000003` осталась `targetMidi=57`, `pitchCents=5700` |
| 4 | 100 seeded ops | 22 moveBoundary / 20 splitAt / 30 merge / 28 setTarget → `cursor=100`, 4 ноты, id `[n000000,n000002,n000003,n000004]`, высоты все `5700`; replay/undo/redo байт-в-байт совпадают |
| 5 | freeze/no-op | замороженные вход и дельты не меняются; невалидный `noteId` и `tSec=NaN` пропущены; повтор `applyEdits` даёт тот же результат; undo/redo на границе — тот же set |
| 6 | sparse-форма | ключи set — `['cursor','deltas']`; ключи дельты — `['id','noteId','op','payload']`; нет снимков и производных полей |

## 4. Верификация

| Проверка | Результат |
| --- | --- |
| `tsc --noEmit -p tsconfig.json` | exit 0, 0 ошибок |
| `vitest run` 7 файлов sandbox702 | **60/60 passed**, exit 0 |
| `vitest run` полный | 1783 теста: **1780 passed / 3 failed** |
| три базовых файла отдельно | те же **3 failed** (`notify-bridge` ×2, `lrc-version-consensus` ×1) |

---

**Стоп. Ф7 не начал — жду `GO Ф7`.**
