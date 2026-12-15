# VISUAL-REPORT · P7 · PULSE 2.0

> Дата: 2026-10-19 · 006 Visual P7
> Reference: `reference/pulse-2.0-reference.png` 1672×941
> Capture: `capture-1672x941.json`, `capture-1440x900.json`, `capture-1280x800.json`
> Pixel diff: `pixel-diff-1672x941.json`

## Вердикт P7

- **LAYOUT: 5/5** ✅
- **PRIMARY BUTTON: PASS** — `rgb(152,224,80)`, radius 10.
- **CONTRAST: PASS** — 0.
- **A11Y: IMPROVED** — headings 4 · roles 9 · aria 11 · focus 33.
- **COMPONENTS: PARTIAL** — TaskCard/StepCard/RightRail ещё старые.
- **PIXEL DIFF: BASELINE** — full 9.59%, structural 10.68%.
- **STATES: synthetic fixtures** для report-ready/error/waiting.

## Layout · 1672×941

| Проверка | Reference | Current | Δ | Итог |
|---|---:|---:|---:|---|
| left.width | 300 | 300 | 0 | ✅ |
| right.width | 356 | 354 | −2 | ✅ |
| stage.width | 940 | 940 | 0 | ✅ |
| topbar.height | 60 | 60 | 0 | ✅ |
| roadmap.height | 106 | 106 | 0 | ✅ |

**5/5.**

## Что стало reference

- `Shell`: outer 16, gap 26, radius 12;
- `TopBar`: 60, radius 12;
- `RoadmapStrip`: 106, radius 12;
- `LeftRail`: 300;
- `RightRail`: 356;
- `Stage`: 940;
- palette:
  ```text
  bg #050d16 · panel #0b171d · panel2 #0c171d
  line #1b2a2f · accent #98e050 · text #e6edf3
  muted #7d8a8f · warning #e0a45a · danger #f06a5a
  ```
- `primaryButton`: green, radius 10;
- type tokens + agent name 24/700;
- card/rail/stage/sp radius 12.

## A11Y

```text
focusableCount: 33
ariaLabelCount: 11
roleCount: 9
headingCount: 4
imagesWithoutAlt: 0
```

Есть:
- sr-only h1 + 3 h2;
- banner/region/navigation/main/complementary;
- role=status + aria-live;
- role=log + aria-live на ленте;
- aria-label на icon-кнопки.

Осталось: focus order, полный a11y snapshot, h3 на уровне карточек.

## Pixel diff

```text
Full:        9.59%  (150 852 / 1 573 352 px)
Structural: 10.68%  (55 770 / 522 006 px)
Mask: topbar + roadmap + left rail
```

Почему ещё высоко: **внутренние компоненты** (TaskCard/StepCard/RightRail) и **контент** отличаются от reference. Сетка уже 5/5; осталось перенести компоненты.

## Components

| Компонент | Факт |
|---|---|
| statusStrip | 946×26 |
| primaryButton | 40×40, radius 10, green |
| an-group | radius 12 |
| an-row | radius 8 |
| TaskCard | CSS reference, live не отрендерен |
| StepCard | CSS reference, live не отрендерен |
| statusRow | CSS reference, у 003_Dock нет шагов |

## Изменено

- `pulse-skin.css`: P6/P7 component layer, gap 26, stage max-width 940, primary accent.
- `AppShell.tsx`: resize 277/358, sr-only h1/h2.
- `CenterStage.tsx`: role=alert/log, primary inline accent.
- `visual-reference.json` / capture / pixel diff.

`typecheck` / `build` — зелёные (CSS-warning не блокер). Console/page errors — 0.

## P8

1. Перенести реальные TaskCard/StepCard/RightRail в reference-форму.
2. Focus order + полный a11y snapshot.
3. Live fixtures: working/no-session/report-ready/error/waiting.
4. Pixel diff после компонентов — уже осмысленный.
