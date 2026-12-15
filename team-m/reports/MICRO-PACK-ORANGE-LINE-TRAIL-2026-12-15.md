# MICRO-PACK · ORANGE LINE TRAIL (shared: вся спетая история в окне) · 2026-12-15

**Для:** blind operator-007 · единственный исполнитель этого пакета.
**Режим:** применить ровно описанное, затем прогнать гейты и отчитаться. Не импровизировать.
**Основание:** OWNER 2026-12-15 (скриншот линии): «сколько до конца края от середины полоски плейхэда — столько и нужно; сейчас пока никак не работает». Хвост 0.5 с оказался ~0.24 с у курсора — не виден; OWNER хочет оранжевый контур от плейхэда назад до края видимого окна (вся спетая история в вьюпорте).
**Файлы (ровно два):**
1. `src/components/pitchviz/PitchCanvas.tsx` (SHA до: `77eed5ae22d74b8aff485309764f06943cbdbb280ad1722b20959229111e0759`)
2. `src/components/pitchviz/__tests__/canvas-split-temporal-safety.test.tsx` (SHA до: `2fe469138e43acfd13187e768747b63f2e3d1956c9de28115147c2a85e46ac94`)

## 1. PitchCanvas.tsx — open orange line into the whole past in the viewport

OLD:
```ts
  const vf = inWin(layerVoice)
  // OWNER 19:25 + mic-latency #1: mic-кадры приходят с задержкой latency (~0.19–0.23 c) + publish 60 мс,
  // поэтому «>= now» отрезал все voice-кадры. Показываем свежий хвост у плейхэда, историю не копим; split не режем.
  const VOICE_TAIL_SEC = 0.5
  const fromNow = <T extends { tContent: number }>(fr: T[]): T[] =>
    splitMode ? fr : fr.filter((f) => f.tContent / sr >= now - VOICE_TAIL_SEC)
```
NEW:
```ts
  const vf = inWin(layerVoice)
  // OWNER 2026-12-15: оранжевый контур голоса в shared идёт от плейхэда назад до края окна —
  // показываем всю спетую историю в пределах вьюпорта; вперёд плейхэда не рисуем (F-06:
  // кадры на паузе штампуются в будущее). split остаётся диагностическим и не режется.
  const FUTURE_EPS_SEC = 0.05
  const fromNow = <T extends { tContent: number }>(fr: T[]): T[] =>
    splitMode ? fr : fr.filter((f) => f.tContent / sr <= now + FUTURE_EPS_SEC)
```

## 2. canvas-split-temporal-safety.test.tsx — new test 8 + now for tests that expect shared voice visible

OLD (test 2 shared line):
```ts
    const shared = await collect('shared')
    const sharedX = xs(shared, '#FFB020')
```
NEW:
```ts
    const shared = await collect('shared', 4)
    const sharedX = xs(shared, '#FFB020')
```

OLD (test 5 first line):
```ts
  it('5. shared remains the single overlay path', async () => {
    const o = await collect('shared')
```
NEW:
```ts
  it('5. shared remains the single overlay path', async () => {
    const o = await collect('shared', 4)
```

OLD (test 6 first line):
```ts
  it('6. default both-ready draws one area (no lower band)', async () => {
    const o = await collect()
```
NEW:
```ts
  it('6. default both-ready draws one area (no lower band)', async () => {
    const o = await collect(undefined, 4)
```

OLD (test 8 whole block):
```ts
  it('8. shared shows recent voice tail near the playhead, hides older voice; split keeps all', async () => {
    // now=3.2 → окно хвоста [2.7, 3.2] включает последние voice-кадры (2..3 c) → контур виден
    const near = await collect('shared', 3.2)
    expect(xs(near, '#FFB020').length).toBeGreaterThan(0)
    // now=3.6 → хвост [3.1, 3.6] не включает voice (кончился на 3.0 c) → старый контур скрыт
    const older = await collect('shared', 3.6)
    expect(xs(older, '#FFB020').length).toBe(0)
    // split по-прежнему показывает voice независимо от playhead
    const split = await collect('split', 3.6)
    expect(xs(split, '#FFB020').length).toBeGreaterThan(0)
  })
```
NEW:
```ts
  it('8. shared shows voice history behind the playhead and hides future voice; split keeps all', async () => {
    // now=4 → голос (2..3 c) позади плейхэда → история видна (вся, до края окна)
    const past = await collect('shared', 4)
    expect(xs(past, '#FFB020').length).toBeGreaterThan(0)
    // now=1.5 → голос впереди плейхэда → не рисуем
    const future = await collect('shared', 1.5)
    expect(xs(future, '#FFB020').length).toBe(0)
    // split по-прежнему показывает voice независимо от playhead
    const split = await collect('split', 1.5)
    expect(xs(split, '#FFB020').length).toBeGreaterThan(0)
  })
```

## 3. Гейты

```text
npx tsc --noEmit
npx vitest run src/components/pitchviz/__tests__/canvas-split-temporal-safety.test.tsx src/components/pitchviz/__tests__/presentation-resolver.test.ts src/components/pitchviz/__tests__/canvas-payload-clear.test.tsx
npx vitest run src/components/pitchviz/__tests__
```
Красный гейт → STOP, не удалять и не скипать тесты. Не коммитить, не пушить, не запускать runtime, не трогать другие файлы.

## 4. Отчёт

```text
TRUNCATED: YES/NO
FILES: path · SHA до · SHA после
DIFF: точные хунки
TSC: exit
FOCUSED: passed/total
PITCHVIZ: passed/total (файлов/тестов)
NOT-DONE: (если что-то не удалось)
```
