# MICRO-PACK · VISUAL PLAYHEAD CUTOFF · 2026-12-14

**Для:** blind operator-007 · единственный исполнитель этого пакета.
**Режим:** применить ровно описанное, затем прогнать гейты и отчитаться. Не импровизировать.
**Основание:** OWNER review 19:38 (PARTIAL ACCEPT · remaining gap: user contour must start at the playhead in shared mode).
**Protocol note:** прошлая правка была выполнена 007 напрямую (PROTOCOL DEVIATION). Эта правка исполняется blind operator по MICRO-PACK.

## 0. Preflight (STOP при mismatch)

```text
path: /home/nikit/projects/beLive
HEAD: b2c77fcd0c4a9ee40034f5f38cf47921d8860401
PitchCanvas.tsx           e4564914389db8f41c255b4e4a272ddb8380acd0d2f645ac928b536469f0d91d
canvas-split-temporal-safety.test.tsx 716f8640994f6854a…
```
Сверь SHA `PitchCanvas.tsx` и `git rev-parse HEAD`. Не совпало → STOP и доклад, ничего не менять.

## 1. Разрешённые файлы (ровно два)

1. `src/components/pitchviz/PitchCanvas.tsx`
2. `src/components/pitchviz/__tests__/canvas-split-temporal-safety.test.tsx`

Другие файлы не трогать. Не коммитить, не пушить, не запускать runtime.

## 2. Правка 1 · отсечение user-контура до плейхэда (shared только)

Файл `src/components/pitchviz/PitchCanvas.tsx`, якорь `const vf = inWin(layerVoice)` (~:828).

OLD:
```ts
  const vf = inWin(layerVoice)
```
NEW:
```ts
  const vf = inWin(layerVoice)
  // OWNER 19:25: user-контур начинается у плейхэда и идёт вперёд; исторические кадры до now
  // в одной области не перерисовываем. Явный split остаётся диагностическим и не режется.
  const fromNow = <T extends { tContent: number }>(fr: T[]): T[] =>
    splitMode ? fr : fr.filter((f) => f.tContent / sr >= now)
```

## 3. Правка 2 · paintVoiceLayer использует отсечение

Тот же файл, `const paintVoiceLayer = (): void => {` (~:1445).

OLD:
```ts
    if (wideVoice.length > 0) {
      paint(vf, 'voice', C.voice, 1.8, (f) => voiceStyleOf(f as VoiceFrame, d.meta.confFloor), false, geom)
      ctx.save()
      ctx.globalAlpha = 0.16
      paintNotes(ctx, { W, H, X: geom?.xf ?? X, Y: geom?.yf ?? Y }, buildNotes(toSeg(wideVoice)), C.voice, 'voice', null, notesOut, spanSec, clip)
      ctx.restore()
    }
```
NEW:
```ts
    const voiced = fromNow(vf)
    const wide = fromNow(wideVoice)
    if (wide.length > 0) {
      paint(voiced, 'voice', C.voice, 1.8, (f) => voiceStyleOf(f as VoiceFrame, d.meta.confFloor), false, geom)
      ctx.save()
      ctx.globalAlpha = 0.16
      paintNotes(ctx, { W, H, X: geom?.xf ?? X, Y: geom?.yf ?? Y }, buildNotes(toSeg(wide)), C.voice, 'voice', null, notesOut, spanSec, clip)
      ctx.restore()
    }
```
Требование: при `splitMode === true` поведение НЕ меняется (fromNow возвращает вход как есть).

## 4. Правка 3 · устаревший комментарий теста

Файл `src/components/pitchviz/__tests__/canvas-split-temporal-safety.test.tsx:1-3`.

OLD:
```ts
// C-04 · Real split / Temporal Safety.
// MTA §5: только VERIFIED разрешает shared synchronized overlay. В split Voice живёт
// в своей полосе и со своей шкалой, без общей X/Y-функции эталона и без сравнительных подписей.
```
NEW:
```ts
// C-04 · Real split / Temporal Safety.
// OWNER product decision (2026-12-14 19:25): одна область по умолчанию (blue Reference +
// orange user), split — явный диагностический режим (?pvizSplit) в своей полосе и шкале.
```

## 5. Правка 4 · collect принимает now

Тот же тест-файл.

OLD:
```ts
async function collect(mode?: PresentationMode): Promise<Op[]> {
```
NEW:
```ts
async function collect(mode?: PresentationMode, now = 1): Promise<Op[]> {
```
И внутри collect:
OLD: `getNow={() => 1}`
NEW: `getNow={() => now}`
(ровно одно вхождение — в collect; если их больше, STOP).

## 6. Правка 5 · фокусный тест

Тот же тест-файл, после теста 7 (`Reference is drawn on both sides of the playhead`).

OLD:
```ts
  it('7. Reference is drawn on both sides of the playhead', async () => {
    const o = await collect('shared')
    const refX = xs(o, '#60A5FA')
    expect(Math.min(...refX)).toBeLessThan(320)
    expect(Math.max(...refX)).toBeGreaterThan(320)
  })
```
NEW (добавить тест 8):
```ts
  it('7. Reference is drawn on both sides of the playhead', async () => {
    const o = await collect('shared')
    const refX = xs(o, '#60A5FA')
    expect(Math.min(...refX)).toBeLessThan(320)
    expect(Math.max(...refX)).toBeGreaterThan(320)
  })

  it('8. shared hides user contour before the playhead; split keeps it', async () => {
    const shared = await collect('shared', 3.5)
    expect(xs(shared, '#FFB020').length).toBe(0)
    const split = await collect('split', 3.5)
    expect(xs(split, '#FFB020').length).toBeGreaterThan(0)
  })
```
Смысл: все voice-кадры фикстуры (2…3 с) раньше плейхэда 3.5 с.

## 7. Гейты (обязательно, все)

```text
npx tsc --noEmit
npx vitest run src/components/pitchviz/__tests__/canvas-split-temporal-safety.test.tsx src/components/pitchviz/__tests__/presentation-resolver.test.ts src/components/pitchviz/__tests__/canvas-payload-clear.test.tsx
npx vitest run src/sandbox702/pitchline/__tests__ src/components/pitchviz/__tests__ src/stores/__tests__ src/sandbox702/pitch/__tests__ src/sandbox702/__tests__/r2.test.ts src/sandbox702/__tests__/pitch-p1-bench.test.ts src/sandbox702/__tests__/pitch-viz-bridge-wiring.test.tsx
```
Красный гейт → STOP, не удалять и не скипать тесты.

## 8. Отчёт

```text
TRUNCATED: YES/NO
FILES: path · SHA до · SHA после
DIFF: точные хунки
TSC: exit
FOCUSED: passed/total
FULL: files/tests
NOT-DONE: (если что-то не удалось)
```
Не коммитить, не пушить, не менять конфиг/agent/frozen/engine-v3, не запускать runtime/Astra.
