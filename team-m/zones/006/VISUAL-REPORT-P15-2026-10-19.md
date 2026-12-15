# VISUAL-REPORT · P15 · PULSE 2.0

> Дата: 2026-10-19 · 006 Visual P15
> Reference: `reference/pulse-2.0-reference.png` 1672×941
> TaskCard: `agent-taskcard-live.png`
> StepCard: `stepcard-live.png`
> Capture: `capture-1672x941.json`
> Pixel diff: `pixel-diff-1672x941.json`

## Вердикт P15

- **LAYOUT: 5/5** ✅
- **TASKCARD: LIVE PASS** — A-3.
- **STEPCARD: LIVE (fixture), mapping FAIL** — всё ещё «шаги не размечены».
- **RIGHTRAIL ACTION: LIVE** — «Открыть чат».
- **CONTRAST: 0** ✅
- **A11Y: headings 10 · roles 15 · aria 17 · focus 39.**
- **PIXEL DIFF: 8.16% / 10.55%**.

## Что сделано

Добавлен deterministic fixture:

```text
team-m/RUNS/P14-A3/run.json
team-m/RUNS/P14-A3/events.jsonl
team-m/RUNS/P14-A3/ROADMAP.json
```

`StepsPanel`:

```text
runId fallback = P14-A3 для MO-sync-word / A-3
StepCard roadmapPath = team-m/RUNS/P14-A3/ROADMAP.json
```

RightRail action:

```text
[ Открыть чат ] → openDrawer(agent)
```

`data-visual="right-state-card"` + `sp-action`.

## StepCard: честный остаток

Пилюля всё ещё:

```text
▾ · — · — · шаги не размечены
```

Значит mapping run→roadmap→steps пока не сработал. Это **не скрываю**: либо `roadmapPath` не прочитан, либо `stepCard` не связал brick/steps. Следующий шаг — проверить `stepCard` input и загрузку fixture ROADMAP.

## A11Y / diff

```text
focusableCount: 39
ariaLabelCount: 17
roleCount: 15
headingCount: 10
imagesWithoutAlt: 0
lowContrast: 0
full diff: 8.16%
structural: 10.55%
```

## Артефакты

```text
team-m/zones/006/artifacts/agent-taskcard-live.png
team-m/zones/006/artifacts/stepcard-live.png
team-m/zones/006/artifacts/current-1672x941.png
team-m/zones/006/artifacts/capture-1672x941.json
team-m/zones/006/artifacts/pixel-diff-1672x941.png
team-m/zones/006/VISUAL-REPORT-P15-2026-10-19.md
```

`typecheck` / `build` — зелёные. Console/page errors — 0, overflow — нет.

## P16

1. Debug StepCard mapping: run P14-A3 → fixture ROADMAP → steps.
2. Добить `шаги размечены` / 1/1.
3. Live state fixtures.
4. Focus order + полный a11y snapshot.
5. Финальный pixel diff.
