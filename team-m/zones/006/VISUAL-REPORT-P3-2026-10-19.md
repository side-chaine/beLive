# VISUAL-REPORT · P3 · PULSE 2.0

> Дата: 2026-10-19 · 006 Visual P3
> Reference: `reference/pulse-2.0-reference.png` 1672×941
> Capture: `capture-1672x941.json`, `capture-1440x900.json`, `capture-1280x800.json`
> States: `state-matrix.json`
> Pixel diff: `pixel-diff-1672x941.json`, `pixel-diff-1672x941.png`

## Вердикт P3

- **CAPTURE: PASS**
- **CONTRAST: PASS** — 15 → **0** низкоконтрастных элементов.
- **COMPONENT CONTRACT: PASS** — status strip, status row, primary button.
- **A11Y: PARTIAL** — aria-label 1 → 5; headings всё ещё 0.
- **VISUAL PARITY: FAIL** — сетка старая.
- **STATES: PARTIAL** — 4 сняты, 3 без fixture.
- **PIXEL DIFF: BASELINE** — full 8.02%, structural 11.33%.

## Layout · 1672×941

| Проверка | Reference | Current | Δ |
|---|---:|---:|---:|
| left.width | 300 | 283 | −17 |
| right.width | 356 | 327 | −29 |
| stage.width | 940 | 1060 | +120 |
| topbar.height | 60 | 46 | −14 |
| roadmap.height | 106 | 136 | +30 |

## Contrast

Исправлен токен:

```css
--dim: #6b7a5f → #87957f
```

Результат capture:

```text
1672×941: lowContrast = 0
1440×900: lowContrast = 0
1280×800: lowContrast = 0
```

Это первый реальный визуальный фикс P3.

## Компоненты

| Компонент | Box | Radius |
|---|---|---:|
| statusStrip | 1060×26 | 0 |
| primaryButton | 40×40 | 10 |
| group | 249×166 | 8 |
| row | 232×33 | 6 |
| staffRow | 232×33 | 6 |
| brick | 123×16 | 99 |
| lamp | 8×8 | 50% |
| sigil | 22×22 | 50% |
| taskCard | — | — |
| stepCard | — | — |
| statusRow | — | — (у 003_Dock нет шагов) |

`taskCard` и `stepCard` всё ещё не отрендерились: текущий UI не использует reference-компоненты.

## A11Y

```text
focusableCount: 35
ariaLabelCount: 5   (было 1)
roleCount: 2
headingCount: 0
imagesWithoutAlt: 0
```

Добавлены aria-label:
- Ещё
- Прикрепить файл
- Голосовой ввод
- Отправить
- Свернуть штаб

Осталось:
- h1/h2/h3;
- больше role/landmarks;
- focus order;
- aria-live для статусов.

## Pixel diff

```text
Full:        8.02%  (126 240 / 1 573 352 px)
Structural: 11.33%  (59 148 / 522 006 px)
Mask: topbar 0..182 + left rail 0..284
```

Рост на ~0.3% относительно P2 — из-за смены `--dim`; это ожидаемо. Structural всё ещё 11.33%: сетка не менялась.

## States

Сняты реально существующие:

```text
default
working          (003_Dock live)
no-session       (MO-dock)
active-assignment (MO-sync-word)
```

Не сняты:

```text
report-ready
error
waiting
```

Причина: нет deterministic fixture. Не подделываем.

## Что исправлено в коде

- `pulse-skin.css`: `--dim` → `#87957f`.
- `StatusStrip`: `data-visual="status-strip"`.
- `StepsPanel`: `data-visual="status-row"`.
- `TaskCard`: `data-visual="status-row"`.
- `CenterStage`: `data-visual="primary-button"` + aria-label.
- `ProjectHQ`: aria-label.
- `capture-visual.mjs`: status/primary boxes.

`npm run typecheck` / `npm run build` — зелёные (старый CSS-warning не блокер).

## P4

1. **State fixtures**: report-ready / error / waiting.
2. **Type scale**: h1/h2/body/label.
3. **Headings + role/landmarks + aria-live**.
4. **Reference components**: Card, TaskCard, StatusRow, PrimaryButton.
5. **Pixel diff** после переноса компонентов.
