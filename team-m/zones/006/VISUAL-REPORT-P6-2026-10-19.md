# VISUAL-REPORT · P6 · PULSE 2.0

> Дата: 2026-10-19 · 006 Visual P6
> Reference: `reference/pulse-2.0-reference.png` 1672×941
> Capture: `capture-1672x941.json`, `capture-1440x900.json`, `capture-1280x800.json`
> Pixel diff: `pixel-diff-1672x941.json`

## Вердикт P6

- **LAYOUT: 4/5** — left/right/topbar/roadmap PASS, stage +8.
- **PALETTE: PASS** — cold blue-green reference.
- **CONTRAST: PASS** — 0.
- **A11Y: PARTIAL** — h1 1 · roles 8 · aria 10 · focus 33.
- **COMPONENTS: PARTIAL** — reference layer applied; Task/Step still old/absent.
- **PIXEL DIFF: BASELINE** — full 9.50%, structural 10.68%.

## Layout · 1672×941

| Проверка | Reference | Current | Δ | Итог |
|---|---:|---:|---:|---|
| left.width | 300 | 300 | 0 | PASS |
| right.width | 356 | 354 | −2 | PASS |
| stage.width | 940 | 948 | +8 | FAIL |
| topbar.height | 60 | 60 | 0 | PASS |
| roadmap.height | 106 | 106 | 0 | PASS |

Остался только stage +8. Это уже не «старая сетка», а хвост panel-engine.

## Что стало reference

- shell: outer 16, gap 26 (для stage), radius 12;
- topbar 60;
- roadmap 106;
- left 300;
- right 356;
- palette cold blue-green;
- card radius 12 у rail/stage/sp/an-group;
- `.an-row` radius 8;
- `TaskCard`/`StepCard` reference CSS;
- `.sp-step` status rows;
- `.send-btn` primary radius 10;
- type-scale токены + agent name 24/700.

## A11Y

```text
focusableCount: 33
ariaLabelCount: 10
roleCount: 8
headingCount: 1
imagesWithoutAlt: 0
```

Плюс:
- `role="alert" aria-live="assertive"` на banner ошибок;
- `role="status" aria-live="polite"` на StatusStrip;
- sr-only h1;
- landmarks.

Осталось: h2/h3, focus order, aria-live для отчётов.

## Pixel diff

```text
Full:        9.50%  (149 477 / 1 573 352 px)
Structural: 10.68%  (55 770 / 522 006 px)
Mask: topbar + roadmap + left rail
```

Число всё ещё высокое из-за **содержимого** и старых внутренних компонентов; это baseline, не финальный pixel-perfect.

## Components

| Компонент | Факт |
|---|---|
| statusStrip | 946×26 |
| primaryButton | 40×40, radius 10 |
| an-group | radius 12 |
| an-row | radius 8 |
| TaskCard | CSS reference, в живом состоянии не отрендерен |
| StepCard | CSS reference, в живом состоянии не отрендерен |
| statusRow | CSS reference; у 003_Dock нет шагов |

Primary button computed background всё ещё прозрачный — отдельный CSS-конфликт, зафиксирован.

## Изменено

- `pulse-skin.css`: P6 component layer, gap 26, type scale, primary.
- `AppShell.tsx`: resize 277/358, sr-only h1.
- `CenterStage.tsx`: `role=alert` на banner.
- `visual-reference.json` / capture / pixel diff.

`typecheck` / `build` — зелёные (CSS-warning не блокер).

## P7

1. Stage 948 → 940.
2. Primary button background conflict.
3. Реальные reference TaskCard/StepCard/RightRail.
4. h2/h3 + aria-live отчётов.
5. Pixel diff после компонентов.
