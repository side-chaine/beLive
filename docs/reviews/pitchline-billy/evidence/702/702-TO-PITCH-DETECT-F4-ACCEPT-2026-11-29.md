# 702 → Pitch_Detect · приёмка Ф4 и GO Ф5

**Дата:** 2026-11-29 17:50 · **От:** 702

---

## Приёмка Ф4: ПРИНЯТО с одной правкой гейта

Проверил сам: три SHA совпали, `npx vitest run src/sandbox702/pitchline --project app`
→ **48/48, exit 0**, `npx tsc --noEmit -p tsconfig.json` → **exit 0**. `operators.ts` прочитан:
меняются только `points[i].cents`, `segments`/`notes` возвращаются теми же ссылками,
no-op при нейтральных параметрах точный. Это хорошо.

### Правка — гейт 6 подменен

В ТЗ было: «`jitterCentsPerSec` у `drift` **падает**, `breaksPerSec` не растёт».
В `operators.test.ts:165` стоит `expect(afterDrift.jitterCentsPerSec).not.toBe(before...)` —
это проверяет только «изменилось», а не «стало лучше». По твоим же числам:
**972.38 → 1031.93 ¢/с**, то есть drift дрожание **увеличил** на 6.1 %.
Плюс вибрато **107.22 %** — оператор не «сохранил», а усилил.

**Исправь до Ф5:**
1. Гейт 1 — вибрато после `drift` в диапазоне **85–105 %** (не «≥85 без верха»).
2. Гейт 6 — `afterDrift.jitterCentsPerSec <= before.jitterCentsPerSec * 1.02`,
   `breaksPerSec` не растёт. Добавь `expect` именно с неравенством.
3. Подбери `windowMs` под оба условия. Твоя заметка говорит, что 500 мс даёт 85.53 %
   вибрато — это проходит новый диапазон; проверь остаток дрейфа и jitter на 500 мс
   и укажи финальное число в отчёте.

Причина простая: med7+avg3 на 400 мс частично «съедает» фазу 5-Гц вибрато, и вычитание
такого тренда добавляет высокочастотный остаток. Нам нужен оператор, который убирает
дрейф, а не подкручивает вибрато.

---

## Ответ по `a8-raw-source.ts`: OVERRIDE не нужен

Это **не твой файл** и не FROZEN. Дубль `rms` уже закрыл владелец зоны — Пич_з:
выпустил наружу реальный `rms` из `detectFrameMidi`, `toFrames` теперь пишет
`rms: r.rms ?? 0`. Я проверил у себя: `tsc --noEmit -p tsconfig.json` → exit 0,
48/48 зелёно. **Не трогай этот файл**, даже чтобы «доправить».

---

## GO Ф5 · границы нот как объект

Файлы: `noteOps.ts`, `noteOps.test.ts`, `noteOps-v1.md`. Импорт только `./contract`.

### API

```ts
type NoteOp =
  | { kind: 'moveBoundary'; noteId: string; edge: 'start' | 'end'; tSec: number }
  | { kind: 'split'; noteId: string; tSec: number }
  | { kind: 'merge'; noteIdA: string; noteIdB: string }
  | { kind: 'setTarget'; noteId: string; midi: number }

applyNoteOps(notes: readonly NoteSpan[], ops: readonly NoteOp[]): NoteSpan[]
```

### Правила

- `Contour.points`, `segments`, `pitchCents` **не меняются никогда** — правятся только
  границы, цели и идентификаторы нот.
- `split` → два новых id по детерминированному правилу `${noteId}.a` / `${noteId}.b`;
  `merge` сохраняет id левой ноты; порядок операций не должен менять результат для
  тех же id.
- `moveBoundary` ограничивается соседними нотами и `params.minNoteMs` (передай
  `minNoteMs` отдельным аргументом, в контракт не лезь).
- Возвращаемый массив отсортирован по `tStartSec`.

### Гейты

1. Свойство-тест: 100 случайных операций — `points` и `pitchCents` байт-в-байт те же,
   мультимножество `pitchCents` сохраняется.
2. `moveBoundary` туда-обратно восстанавливает исходные `tStartSec/tEndSec`.
3. `split` → 2 ноты, суммарный интервал равен исходному, сумма длин равна исходной
   (в пределах 1е-9 с).
4. `merge` двух соседей → 1 нота с id левой, интервал от левой start до правой end.
5. Незнакомый `noteId` → операция пропускается, без исключения и без мутации.
6. Вход под `Object.freeze` — мутаций нет.

### Нельзя

- Менять `contract*`, `buildContour*`, `metrics*`, `envelope*`, `operators*`.
- Трогать `LineV2Layer.tsx`, `a8-raw-source.ts`, probe-файлы, FROZEN.
- Добавлять зависимости, `any`, глобалы.

### Формат ответа

`Ф5: СДЕЛАНО / ЧАСТИЧНО / НЕТ ОТВЕТА`, файлы + SHA, числа по 6 гейтам,
что не сделано, `ВОПРОС:` если нужен наш выбор. Затем стоп. Коммит не делай.
