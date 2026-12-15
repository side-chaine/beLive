# VISUAL-REPORT · P1 · PULSE 2.0

> Дата: 2026-10-19 · 006 Visual P1
> Reference: `reference/pulse-2.0-reference.png` 1672×941
> Capture: `capture-1672x941.json`, `capture-1440x900.json`, `capture-1280x800.json`
> Screenshots: `current-1672x941.png`, `current-1440x900.png`, `current-1280x800.png`

## Вердикт P1

- **CAPTURE: PASS** — три viewport сняты.
- **RUNTIME: PASS** — console errors 0, page errors 0.
- **OVERFLOW: PASS** — 1672/1440/1280 без горизонтального overflow.
- **VISUAL PARITY: FAIL** — текущий PULSE всё ещё старая сетка.
- **TYPography: FAIL** — нет h1/h2, мелкие labels, mono/sans смешаны.
- **CONTRAST: FAIL** — 15 элементов < 4.5:1.
- **STATES: PARTIAL** — снят только default; free/working/waiting/blocked/report-ready/error/empty — NOT CAPTURED.
- **A11Y: PARTIAL** — focusables сняты, полный accessibility snapshot не получен.

## Layout · 1672×941

| Проверка | Reference | Current | Δ | Итог |
|---|---:|---:|---:|---|
| left.width | 300 | 283 | −17 | FAIL |
| right.width | 356 | 327 | −29 | FAIL |
| stage.width | 940 | 1060 | +120 | FAIL |
| topbar.height | 60 | 46 | −14 | FAIL |
| roadmap.height | 106 | 136 | +30 | FAIL |

Текущая сетка:

```text
topbar    0,0    1672×46
roadmap   0,46   1672×136
left      0,182   283×759
stage   284,182  1060×759
right  1345,182   327×759
```

## Viewport matrix

| Viewport | Overflow | Console | Page errors |
|---|---|---|---|
| 1672×941 | none | 0 | 0 |
| 1440×900 | none | 0 | 0 |
| 1280×800 | none | 0 | 0 |

Это хороший знак: текущая оболочка **не ломается** по ширине. Но она не соответствует reference по композиции.

## Типографика

- h1/h2 в текущем shell: **нет**.
- Основные labels: 10–13 px.
- В topbar/stage: JetBrains Mono 13.
- В roadmap/left/right: Segoe UI 13.
- Reference: один санс, body 14, h1 30/700, h2 24/700, label 10/600.

Вывод: нужен единый type-scale, а не «где-то mono, где-то sans».

## Контраст

15 элементов ниже 4.5:1. Худший паттерн:

```text
color: #6b7a5f
size: 10px
contrast: 3.86:1
```

Примеры:
- `4/8`, `0/1`, `0/2`;
- `Живой баг upload×stem`;
- `D4-тест до коммита`;
- `Ротация BOT_TOKEN`;
- `Пилот после Ф0`.

Это roadmap-подписи. На 10 px при 3.86:1 их трудно читать; в reference такие labels темнее/крупнее. P2 должен поднять контраст или размер.

## Focusables

Снято 13 видимых focusable. В topbar/панелях есть кнопки с пустым текстом и `div[tabindex="0"]` — нужен аудит порядка и aria-label. Полный accessibility snapshot Playwright не отдал (`null`), поэтому A11Y — **PARTIAL**.

## Components

Текущий UI использует старые компоненты:
- topbar 46 px;
- roadmap 136 px;
- left/right панели без radius;
- stage без карточки, без header 60;
- `.an-group`/`.an-row`/`.brick` в момент capture не нашлись как отдельные box-селекторы (текущая разметка другая).

Это подтверждает: **референс — не косметика, а другой компонентный слой**. Нужно не «натянуть цвет», а собрать новые компоненты:
- `Shell` + outer margin 16;
- `TopBar` 60;
- `RoadmapStrip` 106;
- `LeftNav` 300;
- `Stage` 940;
- `RightRail` 356;
- `Card` radius 12;
- `TaskCard`, `StatusRow`, `PrimaryButton`, `Progress`, `Chip`.

## Что уже умеет 006

- снимать 3 viewport;
- читать computed styles;
- собирать typography samples;
- считать contrast;
- снимать focusables;
- ловить console/pageerror;
- сохранять screenshot + JSON.

## P2

1. **State fixtures**: free / working / waiting / blocked / report-ready / error / empty.
2. **Component contract**: явные селекторы `data-visual` для каждого компонента.
3. **Type scale**: h1/h2/body/label + единый font.
4. **Contrast fix**: roadmap labels 10px/3.86 → 12px/4.5+.
5. **A11Y**: aria-label, focus order, snapshot.
6. **Pixel diff**: reference PNG + current PNG с маской динамических данных.

## Честно

P1 — это уже **измеримый визуальный аудит**, но ещё не pixel-perfect diff. Мы знаем:
- где сетка расходится;
- какие labels нечитаемы;
- где нет типографики;
- какие состояния ещё не покрыты.

Это ровно то, что должен делать 006: **факт → метрика → owner**.
