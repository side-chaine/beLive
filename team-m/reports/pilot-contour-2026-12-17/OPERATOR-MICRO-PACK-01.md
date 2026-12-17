# OPERATOR · MICRO-PACK 01 · PILOT CONTOUR/PRODUCT v1 (P1, render-only) · 2026-12-17

**От:** 007 (по дизайну 001 `001-PILOT-CONTOUR-V1`, `team-m/reports/chain/2026-12-17b/001-PILOT-CONTOUR-V1.md`) · **Кому:** operator (Blind Executor)
**Основание:** OWNER GO 17.12 ~19:00 («идем с тестами… если есть наработки — применяем, тестируем… GO работать по конкретике»); research-линии E2/E7, E3/E5, E8/E9 — FINDINGS (детектор/дефолты/пороги не трогаем).
**Repo:** `/home/nikit/projects/beLive`, ветка `pitch-solutions-2026-12-10`, HEAD `c83c4ee`, dirty 465 / `src/` 82. НЕ коммитить; НЕ трогать другие файлы; НЕ менять конфиги.
**Цель пилота (видимый, без изменения детектора/контура):** показывать на F1-контуре короткие voiced-сегменты, у которых нет ноты (короче `minNoteMs=6 hop≈128 мс`), тонкими голубыми «штрихами» — без плашки и без кривой. Это возвращает видимость коротких/фрагментированных фрагментов (BTH 2:25/2:28, short notes; ITE 0:54 проверит факт «не фрагментация, а нет voiced»).

## Разрешённые файлы (ТОЛЬКО эти 3)
1. `src/components/pitchviz/core.ts` — добавить экспортируемую чистую функцию.
2. `src/components/pitchviz/PitchCanvas.tsx` — импорт + один цикл отрисовки в `paintF1Reference`.
3. `src/components/pitchviz/__tests__/f1-fragments.test.ts` — НОВЫЙ тест-файл.

## Действие 1 · `core.ts`
Добавь экспортируемую чистую функцию (структурная типизация; при желании `import type { ContourPoint, ContourSegment, NoteSpan } from '../../sandbox702/pitchline/contract'`):
```ts
export function unnotedSegments(contour: {
  points: readonly { tSec: number; cents: number | null; conf: number; voiced: boolean }[]
  segments: readonly { pointIndexStart: number; pointIndexEndExclusive: number }[]
  notes: readonly { pointIndexStart: number }[]
}): { pointIndexStart: number; pointIndexEndExclusive: number }[] {
  const noted = new Set<number>()
  for (const n of contour.notes) noted.add(n.pointIndexStart)
  const out: { pointIndexStart: number; pointIndexEndExclusive: number }[] = []
  for (const s of contour.segments) {
    if (noted.has(s.pointIndexStart)) continue
    let voiced = 0
    for (let i = s.pointIndexStart; i < s.pointIndexEndExclusive; i += 1) {
      const p = contour.points[i]
      if (p && p.cents !== null && p.voiced) voiced += 1
    }
    if (voiced >= 2) out.push(s)
  }
  return out
}
```
(если типы в core.ts не позволяют структурную запись — приведи к `ContourSegment[]`/`ContourPoint[]`/`NoteSpan[]` корректно; смысл/поведение ровно это).

## Действие 2 · `PitchCanvas.tsx`
- Добавь `unnotedSegments` в существующий импорт из `'./core'` (или новый import). Проверь, что импорт из `./core` уже есть.
- Внутри `paintF1Reference`, **после** второго цикла по нотам (цикл «2) Кривая питча внутри ноты…» — заканчивается `ctx.stroke()`; **до** `// Сквозной счёт коридора`/corridor diagnostics), вставь отдельный цикл:
```ts
// Короткие voiced-сегменты без ноты: тонкий штрих (pilot v1, render-only).
ctx.strokeStyle = 'rgba(96,165,250,0.35)'
ctx.lineWidth = 1.5
ctx.lineCap = 'round'
ctx.setLineDash([])
for (const seg of unnotedSegments(input.contour)) {
  let first: { tSec: number; cents: number } | null = null
  let last: { tSec: number; cents: number } | null = null
  for (let i = seg.pointIndexStart; i < seg.pointIndexEndExclusive; i += 1) {
    const p = input.contour.points[i]
    if (!p || p.cents === null || !p.voiced) continue
    if (!first) first = { tSec: p.tSec, cents: p.cents }
    last = { tSec: p.tSec, cents: p.cents }
  }
  if (!first || !last) continue
  const x0 = Xv(first.tSec)
  const x1 = Xv(last.tSec)
  if (x1 < -4 || x0 > W + 4) continue
  ctx.beginPath()
  ctx.moveTo(x0, ny(first.cents))
  ctx.lineTo(x1, ny(last.cents))
  ctx.stroke()
}
```
- Никаких плашек/fill, никакого сглаживания/коридора/пунктира; не менять существующие циклы нот, `drawnRef` и диагностику. Проверь, что после вставки дальнейший код (`corridor diagnostics`/т.п.) не зависит от `lineWidth`/`strokeStyle` до переустановки (если зависит — восстанови значения, как в соседнем коде; по возможности не трогай остальное).

## Действие 3 · новый тест `src/components/pitchviz/__tests__/f1-fragments.test.ts`
Vitest, импорт `{ describe, it, expect } from 'vitest'`, `import { unnotedSegments } from '../core'`. Кейсы (свой минимальный fixture; допустимо `as unknown as ...` для структурной типизации):
1) сегмент <128 мс без соответствующей ноты и с ≥2 voiced-точками (`cents!==null && voiced`) → попадает в результат;
2) сегмент, у которого `pointIndexStart` совпадает с `pointIndexStart` ноты → НЕ попадает;
3) сегмент без ноты, но с 1 voiced-точкой → НЕ попадает;
4) пустой контур (`points: [], segments: [], notes: []`) → `[]`;
5) границы сегментов не меняются (возвращённый элемент имеет те же `pointIndexStart`/`pointIndexEndExclusive`; вход не мутирован).

## Проверки (обязательны, всё запустить)
1. `npx tsc --noEmit` → 0 ошибок.
2. `npx vitest run src/components/pitchviz/__tests__/f1-fragments.test.ts src/components/pitchviz/__tests__/voice-render-contract.test.ts src/components/pitchviz/__tests__/whole-voice-bricks.test.tsx src/components/pitchviz/__tests__/f1-own-view.test.ts src/sandbox702/pitchline/buildContour.test.ts src/sandbox702/pitchline/contract.test.ts src/sandbox702/pitchline/__tests__/f1-source.test.ts src/sandbox702/pitchline/__tests__/options-key.test.ts`
   (новый тест + перечисленные — зелёные; общий baseline проекта — 4 файла/9 тестов red, не входит в список; если что-то из списка красное — НЕ исправлять сверх MICRO-PACK, доложить).
3. `git status --porcelain -- src/` — должны быть только изменённые/добавленные файлы: `src/components/pitchviz/core.ts`, `src/components/pitchviz/PitchCanvas.tsx`, `src/components/pitchviz/__tests__/f1-fragments.test.ts` (плюс прежние dirty-файлы дерева, которые НЕ вы трогали); `git diff --stat -- src/components/pitchviz/core.ts src/components/pitchviz/PitchCanvas.tsx` — компактно.
4. НЕ делать: не менять `buildContour.ts`, `f1-source.ts`, `ab-variant.ts`, `upcoming-notes.ts`, другие тесты, golden/контракты/конфиги; не коммитить; не запускать полный прогон, если не просили (достаточно списка выше + tsc).

## Отчёт 007 (≤20 строк)
- Что изменено (3 файла; вставленные helper/цикл — 1–2 строки);
- `git status`/diff-stat по нашим файлам (подтвердить, что других изменений от вас нет);
- tsc: 0 ошибок (да/нет);
- vitest: результаты по файлам/тестам (сколько passed/failed, список файлов);
- отклонения/замечания (если что-то пришлось делать иначе — честно; не выдумывать).
