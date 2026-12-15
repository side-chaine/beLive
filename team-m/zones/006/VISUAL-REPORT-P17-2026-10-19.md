# VISUAL-REPORT · P17 · PULSE 2.0

> Дата: 2026-10-19 · 006 Visual P17
> Reference: `reference/pulse-2.0-reference.png` 1672×941
> TaskCard: `agent-taskcard-live.png`
> StepCard: `stepcard-live.png`
> States: `state-matrix.json`
> Capture: `capture-1672x941.json`
> Pixel diff: `pixel-diff-1672x941.json`

## Вердикт P17

- **LAYOUT: 5/5** ✅
- **TASKCARD: LIVE PASS** — A-3.
- **STEPCARD: LIVE PASS (fixture)** — `1/1`.
- **DEV FIXTURE GATED** — только `?fixtureRun=P14-A3`; боевой путь чист.
- **STATES: 4/7 live** — default/working/no-session/active-assignment.
- **CONTRAST: 0** ✅
- **A11Y: headings 11 · roles 16 · aria 19 · focus 40.**
- **FOCUS ORDER: 12 stops captured.**
- **PIXEL DIFF: 8.16% / 10.55%.**

## Fixture gating

`StepsPanel`:

```text
fixtureRun = new URLSearchParams(location.search).get('fixtureRun')
if fixtureRun === 'P14-A3' ... return 'P14-A3'
```

Без query StepCard не подставляет fixture. 006 открывает:

```text
http://localhost:5173/?fixtureRun=P14-A3
```

## StepCard live

```text
MO-sync-word · f0-b08-battle · 1/1 · нет открытого шага
```

Панель:

```text
ПЛАН      f0-b08-battle · active
ЖУРНАЛ    1/1
audit     done
report    pending
```

## Live states

```text
default             captured
working             captured
no-session          captured
active-assignment   captured
```

Не сняты (нет deterministic fixture):

```text
report-ready
error
waiting
```

## Focus order

Первые 12 Tab-стопов:

```text
1  Atria-Dawn-Preview
2  input
3  ‹
4  CEO / штаб
5  003_Dock
6  MO-sync-word
7  MO-upload
8  MO-stem
9  Sync
10 MO-release
11 MO-dock
12 MO-loop
```

Порядок логичный: topbar → штаб → контакты → активные. Полный a11y snapshot API всё ещё `null`; focus order снят вручную.

## A11Y / diff

```text
focusableCount: 40
ariaLabelCount: 19
roleCount: 16
headingCount: 11
imagesWithoutAlt: 0
lowContrast: 0
full diff: 8.16%
structural: 10.55%
```

## Что осталось

- live fixtures для report-ready/error/waiting;
- финальный pixel diff после StepCard mapping;
- полный a11y snapshot (API не отдаёт);
- убрать P14-A3 fixture из релизного bundle/QA-пути.

## Артефакты

```text
team-m/zones/006/artifacts/agent-taskcard-live.png
team-m/zones/006/artifacts/stepcard-live.png
team-m/zones/006/artifacts/state-matrix.json
team-m/zones/006/artifacts/current-1672x941.png
team-m/zones/006/artifacts/capture-1672x941.json
team-m/zones/006/artifacts/pixel-diff-1672x941.png
team-m/zones/006/VISUAL-REPORT-P17-2026-10-19.md
```

`typecheck` / `build` — зелёные. Console/page errors — 0, overflow — нет.
