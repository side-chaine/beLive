# VISUAL-REPORT · P18 · PULSE 2.0

> Дата: 2026-10-19 · 006 Visual P18
> Reference: `reference/pulse-2.0-reference.png` 1672×941
> TaskCard: `agent-taskcard-live.png`
> StepCard: `stepcard-live.png`
> States: `state-matrix.json`
> Capture: `capture-1672x941.json`
> Pixel diff: `pixel-diff-1672x941.json`

## Вердикт P18

- **LAYOUT: 5/5** ✅
- **TASKCARD: LIVE PASS** — A-3.
- **STEPCARD: LIVE PASS (fixture, dev-only)** — 1/1.
- **REPORT-READY: LIVE CAPTURED** ✅ (MO-release).
- **STATES: 5/7 live** — default/working/no-session/active-assignment/report-ready.
- **CONTRAST: 0** ✅
- **A11Y: AX-tree 1790 nodes · headings 11 · roles 16 · aria 19 · focus 40.**
- **FOCUS ORDER: 12 stops captured.**
- **PIXEL DIFF: 8.16% / 10.55%.**

## Live states

```text
default             captured
working             captured
no-session          captured
active-assignment   captured
report-ready        captured (MO-release)
```

Не сняты:

```text
error     — нужен deterministic fixture ошибки доставки
waiting   — нужен deterministic fixture permission-wait
```

Synthetic fixtures остаются для error/waiting.

## A11Y full tree

CDP `Accessibility.getFullAXTree`:

```text
nodes: 1790
RootWebArea: 1
banner: 1
region: 14
navigation: 1
main: 1
complementary: 1
status: 1
log: 1
article: 7
heading: 11
button: 32
textbox: 2
```

Focus order (12 stops):

```text
Atria-Dawn-Preview → input → ‹ → CEO → 003_Dock → MO-sync-word → MO-upload → MO-stem → Sync → MO-release → MO-dock → MO-loop
```

## Fixture gate

Fixture `P14-A3` теперь:

```text
import.meta.env.DEV && ?fixtureRun=P14-A3
```

В production build StepCard fixture не активируется. Боевой путь чист.

## StepCard live

```text
MO-sync-word · f0-b08-battle · 1/1 · нет открытого шага
audit done · report pending
```

## Pixel diff / contrast

```text
full:        8.16%
structural: 10.55%
lowContrast: 0
```

## Артефакты

```text
team-m/zones/006/artifacts/agent-taskcard-live.png
team-m/zones/006/artifacts/stepcard-live.png
team-m/zones/006/artifacts/state-matrix.json
team-m/zones/006/artifacts/current-1672x941.png
team-m/zones/006/artifacts/capture-1672x941.json
team-m/zones/006/artifacts/pixel-diff-1672x941.png
team-m/zones/006/VISUAL-REPORT-P18-2026-10-19.md
```

`typecheck` / `build` — зелёные. Console/page errors — 0, overflow — нет.

## P19

1. Deterministic error fixture.
2. Deterministic waiting/permission fixture.
3. Final pixel diff после всех компонентов.
4. Убрать P14-A3 fixture из QA-пути после приёмки.
