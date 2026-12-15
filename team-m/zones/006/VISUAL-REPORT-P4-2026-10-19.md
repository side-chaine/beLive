# VISUAL-REPORT · P4 · PULSE 2.0

> Дата: 2026-10-19 · 006 Visual P4
> Reference: `reference/pulse-2.0-reference.png` 1672×941
> Capture: `capture-1672x941.json`, `capture-1440x900.json`, `capture-1280x800.json`
> State fixtures: `state-fixtures.json`, `fixture-*.png`
> Pixel diff: `pixel-diff-1672x941.json`

## Вердикт P4

- **CONTRAST: PASS** — 0 ниже 4.5:1.
- **A11Y: IMPROVED** — headings 1, roles 8, aria-label 10, focusables 13.
- **TYPE TOKENS: ADDED** — h1/h2/body/label tokens.
- **STATE FIXTURES: SYNTHETIC PASS** — report-ready / error / waiting.
- **VISUAL PARITY: FAIL** — сетка всё ещё старая, 0/5.
- **COMPONENTS: PARTIAL** — status/primary сняты; task/step нет.
- **PIXEL DIFF: BASELINE** — full 6.88%, structural 8.77% (зависит от выбранного контакта).

## Layout · 1672×941

| Проверка | Reference | Current | Δ |
|---|---:|---:|---:|
| left.width | 300 | 283 | −17 |
| right.width | 356 | 327 | −29 |
| stage.width | 940 | 1060 | +120 |
| topbar.height | 60 | 46 | −14 |
| roadmap.height | 106 | 136 | +30 |

Сетка не менялась: reference — новая композиция, текущий UI — старая.

## A11Y

```text
focusableCount: 13
ariaLabelCount: 10
roleCount: 8
headingCount: 1
imagesWithoutAlt: 0
```

Добавлено:
- sr-only `h1` «Pulse Harness — панель управления агентами»;
- `role="banner"` на TopBar;
- `role="region"` на RoadmapStrip;
- `role="navigation"` на AgentNavigator;
- `role="main"` на CenterStage;
- `role="complementary"` на StepsPanel;
- `role="status" aria-live="polite"` на StatusStrip;
- aria-label на icon-кнопки.

Осталось:
- реальные h2/h3 для секций;
- aria-live для отчётов/ошибок;
- проверка focus order;
- landmarks на уровне всего shell.

## Type tokens

В `.pulse-skin` добавлены:

```css
--fs-h1: 30px;
--fs-h2: 24px;
--fs-body: 14px;
--fs-label: 10px;
--lh-body: 1.45;
```

Пока это **токены**, не полный type-scale: старые компоненты всё ещё используют собственные 10–13 px.

## Contrast

```text
lowContrast: 0 на 1672/1440/1280
```

`--dim` исправлен на `#87957f`. Это уже не baseline-проблема.

## Components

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

`taskCard` и `stepCard` всё ещё не отрендерились: reference-компоненты не внедрены.

## State fixtures

Синтетические, deterministic:

```text
fixture-report-ready.png
fixture-error.png
fixture-waiting.png
state-fixtures.json
```

Это **визуальные фикстуры**, не живые данные. Они закрывают форму состояний, но не заменяют live fixtures.

Live state capture:
- `default` — снят;
- `active-assignment` — снят;
- `working` / `no-session` — в последнем прогоне не воспроизвелись из-за тайминга загрузки контактов; не выдаём за факт.

## Pixel diff

```text
Full:        6.88%  (108 168 / 1 573 352 px)
Structural:  8.77%  (45 771 / 522 006 px)
Mask: topbar + roadmap + left rail
```

Число зависит от выбранного контакта/состояния. Это **baseline**, не regression.

## Что исправлено в коде

- `pulse-skin.css`: `--dim` → `#87957f`, type tokens, `.sr-only`.
- `AppShell`: sr-only h1.
- `TopBar`: banner.
- `RoadmapStrip`: region.
- `AgentNavigator`: navigation.
- `CenterStage`: main + aria-label, primary button.
- `StepsPanel`: complementary, status rows.
- `StatusStrip`: status/live.
- `TaskCard`: status rows.
- `capture-visual.mjs`: status/primary boxes.
- `capture-fixtures.mjs`: synthetic state fixtures.

`npm run typecheck` / `npm run build` — зелёные (старый CSS-warning не блокер).

## P5

1. Перенести reference-компоненты: Shell, TopBar, RoadmapStrip, LeftNav, Stage, RightRail, Card.
2. Type scale применить к реальным h1/h2/body/label.
3. Live fixtures для working/no-session/report-ready/error/waiting.
4. Focus order + aria-live.
5. Pixel diff после переноса.
