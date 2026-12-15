# VISUAL-REPORT · P5 · PULSE 2.0

> Дата: 2026-10-19 · 006 Visual P5
> Reference: `reference/pulse-2.0-reference.png` 1672×941
> Capture: `capture-1672x941.json`, `capture-1440x900.json`, `capture-1280x800.json`
> Pixel diff: `pixel-diff-1672x941.json`

## Вердикт P5

- **SHELL: PASS** — outer 16, gap 16, card radius 12.
- **TOPBAR: PASS** — 60 px.
- **ROADMAP: PASS** — 106 px.
- **PALETTE: PASS** — cold blue-green reference tokens.
- **LAYOUT: 3/5** — right/topbar/roadmap pass; left/stage close.
- **CONTRAST: PASS** — 0.
- **A11Y: PARTIAL** — h1 1, roles 8, aria 10.
- **PIXEL DIFF: BASELINE** — full 9.59%, structural 10.87%.

## Layout · 1672×941

| Проверка | Reference | Current | Δ | Итог |
|---|---:|---:|---:|---|
| left.width | 300 | 297 | −3 | FAIL (tol 2) |
| right.width | 356 | 354 | −2 | PASS |
| stage.width | 940 | 953 | +13 | FAIL |
| topbar.height | 60 | 60 | 0 | PASS |
| roadmap.height | 106 | 106 | 0 | PASS |

Итог: **3/5**. Left/stage почти сели; остаток — распределение panel-engine.

## Что уже reference

- `.shell`: `padding:16px`, `gap:16px`, `height:100vh`.
- `.topbar`: `60px`, border, radius 12, panel background.
- `.rstrip`: `106px`, radius 12.
- `.workspace`: gap 16.
- `.rail`, `.stage`, `.sp`: radius 12, border, surface.
- palette:
  ```text
  bg      #050d16
  panel   #0b171d
  panel2  #0c171d
  line    #1b2a2f
  accent  #98e050
  text    #e6edf3
  muted   #7d8a8f
  warning #e0a45a
  danger  #f06a5a
  ```

## Что изменилось в коде

- `pulse-skin.css`:
  - palette → reference;
  - P5 shell block;
  - type tokens;
  - `.sr-only`.
- `appStore.ts`:
  - work preset `300/356`;
  - persist version 2 + migrate.
- `AppShell.tsx`:
  - mount resize 274→≈297 / 356;
  - sr-only h1.
- `TopBar/Topbar` + `RoadmapStrip`: semantic roles.
- `AgentNavigator`: navigation landmark.
- `CenterStage`: main + aria-label + primary button.
- `StepsPanel`: complementary + status rows.
- `StatusStrip`: role=status + aria-live.
- `TaskCard`: status rows.
- `capture-visual` / `capture-fixtures`: visual contract.

## A11Y

```text
focusableCount: 33
ariaLabelCount: 10
roleCount: 8
headingCount: 1
imagesWithoutAlt: 0
```

Осталось:
- h2/h3 для секций;
- aria-live для отчётов/ошибок;
- focus order;
- landmarks на shell.

## Contrast

```text
lowContrast = 0 на 1672/1440/1280
```

## Pixel diff

```text
Full:        9.59%  (150 890 / 1 573 352 px)
Structural: 10.87%  (56 724 / 522 006 px)
Mask: topbar + roadmap + left rail
```

Рост относительно P4 из-за смены палитры и геометрии. Это **baseline**; сравнивать будем после переноса компонентов, не по абсолютному числу.

## Что ещё не reference

- left 297 vs 300;
- stage 953 vs 940;
- TaskCard/StepCard/RightRail — старые компоненты;
- type-scale токены есть, но не применены;
- states: synthetic fixtures для report-ready/error/waiting, live — default/active-assignment.

## P6

1. Дожать left/stage до 300/940 (панельный engine или явный layout).
2. Перенести Card/TaskCard/StatusRow/PrimaryButton в reference-форму.
3. Применить type-scale к h1/h2/body/label.
4. aria-live + focus order.
5. Pixel diff после компонентов, не после палитры.
