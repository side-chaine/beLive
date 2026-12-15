# VISUAL-REPORT · P12 · PULSE 2.0

> Дата: 2026-10-19 · 006 Visual P12
> Reference: `reference/pulse-2.0-reference.png` 1672×941
> Capture: `capture-1672x941.json`
> Pixel diff: `pixel-diff-1672x941.json`

## Вердикт P12

- **LAYOUT: 5/5** ✅
- **RIGHT RAIL: state-card live** ✅
- **TASK CARD: WIRED, not rendered** — у 003_Dock нет mission task.
- **STEP CARD: WIRED, not rendered** — нет runId.
- **CONTRAST: PASS** — 0.
- **A11Y: headings 10 · roles 15 · aria 17 · focus 39.**
- **PIXEL DIFF: 9.51% / 10.55%** (content-dependent baseline).

## Что сделано

В `StepsPanel` добавлены:

```text
missionTask = d.tasks.find(t => t.agent === agent)
{missionTask && <TaskCard task={missionTask} compact />}
{runId && <StepCard runId={runId} />}
```

CSS:

```text
.sp-taskcard-wrap
.sp-stepcard-wrap
```

То есть TaskCard/StepCard теперь **в живом дереве**, но для выбранного `003_Dock`:
- нет mission task;
- нет runId.

Поэтому capture показывает `taskCard: null`, `stepCard: null`. Это не «не подключено» — это **нет данных для компонента**.

## RightRail state-card

```text
СОСТОЯНИЕ
Назначение   — A-5 / не привязано
Карта        — прочитана / не прочитана
Шаги         — N/N / не заданы
```

`data-visual="right-state-card"` — live.

## A11Y

```text
focusableCount: 39
ariaLabelCount: 17
roleCount: 15
headingCount: 10
imagesWithoutAlt: 0
```

## Pixel diff

```text
Full:        9.51%  (149 609 / 1 573 352 px)
Structural: 10.55%  (55 071 / 522 006 px)
```

Full вырос относительно P10/P11 из-за изменения правого rail и выбранного контента. Это baseline; сравнивать нужно после появления реальных TaskCard/StepCard.

## Что осталось

- выбрать агента с mission task или runId, чтобы TaskCard/StepCard реально отрендерились;
- reference actions в RightRail;
- live state fixtures;
- полный a11y snapshot/focus order;
- финальный pixel diff после компонентов.

## Артефакты

```text
team-m/zones/006/artifacts/current-1672x941.png
team-m/zones/006/artifacts/capture-1672x941.json
team-m/zones/006/artifacts/pixel-diff-1672x941.png
team-m/zones/006/VISUAL-REPORT-P12-2026-10-19.md
```

`typecheck` / `build` — зелёные. Console/page errors — 0, overflow — нет.

## P13

1. Capture TaskCard/StepCard на агенте с task/run.
2. RightRail reference actions.
3. Live state fixtures.
4. Focus order + a11y snapshot.
5. Final pixel diff.
