# VISUAL-REPORT · P19 · PULSE 2.0

> Дата: 2026-10-19 · 006 Visual P19
> Reference: `reference/pulse-2.0-reference.png` 1672×941
> Fixtures: `FIXTURES.md`, `state-fixtures.json`
> Capture: `capture-1672x941.json`
> Pixel diff: `pixel-diff-1672x941.json`

## Вердикт P19

- **LAYOUT: 5/5** ✅
- **TASKCARD: LIVE PASS** — A-3.
- **STEPCARD: LIVE (dev fixture, query-gated)** — 1/1.
- **REPORT-READY: LIVE** — MO-release.
- **ERROR / WAITING: SYNTHETIC fixtures** — честно помечены.
- **CONTRAST: 0** ✅
- **A11Y: AX-tree 1763 nodes · headings 11 · roles 16 · aria 19 · focus 40.**
- **FOCUS ORDER: 12 stops.**
- **PIXEL DIFF: 9.30% / 10.56%.**

## State matrix

| State | Type | Status |
|---|---|---|
| default | live | captured |
| working | live | captured |
| no-session | live | captured |
| active-assignment | live | captured |
| report-ready | live | captured |
| error | synthetic | captured |
| waiting | synthetic | captured |

Synthetic явно помечены; live-подделок нет.

## Final AX tree

```text
1763 nodes
RootWebArea 1 · banner 1 · region 14 · navigation 1 · main 1
complementary 1 · status 1 · log 1 · article 7 · heading 11
button 32 · textbox 2
```

Focus order:

```text
Atria-Dawn-Preview → input → ‹ → CEO → 003_Dock → MO-sync-word → MO-upload → MO-stem → Sync → MO-release → MO-dock → MO-loop
```

## Fixture gate

```text
P14-A3: import.meta.env.DEV && ?fixtureRun=P14-A3
```

Боевой путь без query чист. Fixture остаётся для 006 QA.

## Pixel diff

```text
Full:        9.30%  (146 349 / 1 573 352 px)
Structural: 10.56%  (55 103 / 522 006 px)
```

Full вырос из-за выбранного контента/ReportCard; structural стабилен ~10.56%. Это **content baseline**, не регрессия сетки.

## Что закрыто

- reference shell 5/5;
- palette / contrast;
- ReportCard с контрактом;
- TaskCard live;
- StepCard live (fixture);
- RightRail state card + action;
- live states 5/7;
- synthetic error/waiting;
- AX-tree + focus order.

## Осталось

1. error/waiting — только synthetic; live требует backend fixture.
2. P14-A3 fixture удалить/архивировать после приёмки 006.
3. Финальный pixel-perfect — после переноса **всех** reference-компонентов, не только каркаса.

## Артефакты

```text
team-m/zones/006/FIXTURES.md
team-m/zones/006/artifacts/fixture-report-ready.png
team-m/zones/006/artifacts/fixture-error.png
team-m/zones/006/artifacts/fixture-waiting.png
team-m/zones/006/artifacts/state-matrix.json
team-m/zones/006/artifacts/agent-taskcard-live.png
team-m/zones/006/artifacts/stepcard-live.png
team-m/zones/006/artifacts/capture-1672x941.json
team-m/zones/006/artifacts/pixel-diff-1672x941.png
team-m/zones/006/VISUAL-REPORT-P19-2026-10-19.md
```

`typecheck` / `build` — зелёные. Console/page errors — 0, overflow — нет.
