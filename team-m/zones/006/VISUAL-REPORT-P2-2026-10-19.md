# VISUAL-REPORT · P2 · PULSE 2.0

> Дата: 2026-10-19 · 006 Visual P2
> Reference: `reference/pulse-2.0-reference.png` 1672×941
> Capture: `capture-1672x941.json`, `capture-1440x900.json`, `capture-1280x800.json`
> States: `state-matrix.json`
> Pixel diff: `pixel-diff-1672x941.json`, `pixel-diff-1672x941.png`

## Вердикт P2

- **CAPTURE: PASS** — сетка, типографика, компоненты, focusables, contrast.
- **COMPONENT CONTRACT: PASS** — `data-visual` добавлен.
- **PIXEL DIFF: BASELINE** — full 7.68%, structural 11.25%.
- **VISUAL PARITY: FAIL** — текущий UI всё ещё старая сетка.
- **A11Y: FAIL** — 1 aria-label, 2 role, 0 headings, 18 focusables.
- **CONTRAST: FAIL** — 15 элементов ниже 4.5:1.
- **STATES: PARTIAL** — 4 сняты, 3 не имеют deterministic fixture.

## Layout · 1672×941

| Проверка | Reference | Current | Δ |
|---|---:|---:|---:|
| left.width | 300 | 283 | −17 |
| right.width | 356 | 327 | −29 |
| stage.width | 940 | 1060 | +120 |
| topbar.height | 60 | 46 | −14 |
| roadmap.height | 106 | 136 | +30 |

## Компоненты

Снятые box-параметры:

| Компонент | Box | Radius | Комментарий |
|---|---|---:|---|
| group | 259×166 | 8 | active/contact group |
| row | 241×33 | 6 | contact row |
| brick | 123×16 | 99 | roadmap chip |
| lamp | 8×8 | 50% | status dot |
| sigil | 22×22 | 50% | agent avatar |
| staffRow | — | — | не отрендерился в capture |
| taskCard | — | — | старый UI не использует |
| stepCard | — | — | старый UI не использует |

Вывод: компонентный слой **не совпадает** с reference. Это не цвет — это другая геометрия.

## Pixel diff

```text
Full:        7.68%  (120 810 / 1 573 352 px, threshold 24)
Structural: 11.25%  (58 718 / 522 006 px)
Mask: topbar 0..182 + left rail 0..284
```

`structural` — сравнение topbar/roadmap/left rail, без динамического центра. Даже там 11.25%: сетка и палитра расходятся.

## A11Y

```text
focusableCount: 18
ariaLabelCount: 1
roleCount: 2
headingCount: 0
imagesWithoutAlt: 0
```

Проблемы:
- нет h1/h2/h3 — структура для скринридера отсутствует;
- только 1 aria-label;
- только 2 role;
- focusables есть, но порядок и названия не проверены.

## Contrast

15 элементов ниже 4.5:1. Худший паттерн:

```text
#6b7a5f · 10px · 3.86:1
```

Это roadmap labels: `4/8`, `0/1`, `D4-тест до коммита`, `Ротация BOT_TOKEN`, `Пилот после Ф0`.

## States

Сняты реально существующие:

| State | Status |
|---|---|
| default | captured |
| working | captured (003_Dock live) |
| no-session | captured (MO-dock) |
| active-assignment | captured (MO-sync-word) |

Не сняты, потому что нет deterministic fixture:

| State | Reason |
|---|---|
| report-ready | отчёт не привязан к assignment |
| error | нет fixture ошибки доставки |
| waiting | нет fixture permission-wait |

Это честно: не подделываем состояния ради красивой матрицы.

## Что уже умеет 006

- 3 viewport;
- computed styles;
- component boxes по `data-visual`;
- typography samples;
- contrast;
- focusables + aria/role/heading counts;
- states (частично);
- pixel diff full/structural.

## P3

1. **State fixtures** для report-ready/error/waiting.
2. **Component contract** для TaskCard/StepCard/StatusRow/PrimaryButton.
3. **Contrast fix**: roadmap labels → 12px / 4.5+.
4. **Type scale**: h1/h2/body/label, единый font.
5. **A11Y**: aria-label, focus order, headings.
6. **Pixel diff** после переноса reference-компонентов.
