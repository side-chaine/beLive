# MICRO-PACK · ORANGE USER LINE · обновить тест 8 под tail-семантику · 2026-12-15

**Кому:** operator · **От:** 007 / Пич_о · **Основание:** MICRO-PACK-ORANGE-LINE применён; `canvas-split-temporal-safety.test.tsx`
test 8 кодирует старое строгое `>= now` (0 точек voice в shared до playhead) — с новым tail 0.5 c это ожидаемо изменилось.
**Файл (ТОЛЬКО этот):** `/home/nikit/projects/beLive/src/components/pitchviz/__tests__/canvas-split-temporal-safety.test.tsx`
**Не трогать:** `PitchCanvas.tsx` и остальные файлы; коммиты/пуш не делать.

## Правка (test 8)
Заменить блок (строки ~195-200):
```ts
  it('8. shared hides user contour before the playhead; split keeps it', async () => {
    const shared = await collect('shared', 3.5)
    expect(xs(shared, '#FFB020').length).toBe(0)
    const split = await collect('split', 3.5)
    expect(xs(split, '#FFB020').length).toBeGreaterThan(0)
  })
```
на проверку новой семантики «свежий хвост у playhead» (голосовые кадры в payload 2..3 c, now передан параметром):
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
## Проверки
1. `npx tsc --noEmit` → exit 0.
2. `npx vitest run src/components/pitchviz/__tests__/canvas-split-temporal-safety.test.tsx` → 13/13? (все PASS; ранее 12+1 fail -> теперь 13 pass).
3. Целевые три из MICRO-PACK-ORANGE-LINE (reference-integration, payload-clear, split-temporal) → все PASS.
4. `git diff --stat -- src/components/pitchviz/__tests__/canvas-split-temporal-safety.test.tsx src/components/pitchviz/PitchCanvas.tsx`; DIRTY (было 458; файл теста уже M? если станет новым M — зафиксировать число).
**Отчёт:** diff, SHA `canvas-split-temporal-safety.test.tsx`, vitest/tsc, DIRTY.
