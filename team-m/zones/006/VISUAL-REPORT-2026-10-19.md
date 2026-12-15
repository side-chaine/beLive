# VISUAL-REPORT · P0 · PULSE 2.0

> Дата: 2026-10-19 · 006 Visual P0
> Viewport: 1672×941 · dpr 1 (оригинал референса)
> URL: `http://localhost:5173/`
> Reference: `team-m/zones/006/reference/pulse-2.0-reference.png`
> Evidence: `artifacts/current-1672x941.png`, `artifacts/capture-1672x941.json`

## Вердикт P0

**CAPTURE PASS. LAYOUT FAIL vs reference.**

- текущий PULSE снят без ошибок;
- console errors: **0**
- page errors: **0**
- screenshot сохранён;
- JSON с box/computed styles сохранён;
- layout-checks: **0/5 PASS**.

## Target → current

| Проверка | Target | Current | Δ | Итог |
|---|---:|---:|---:|---|
| left.width | 300 | 260 | −40 | FAIL |
| right.width | 356 | 300 | −56 | FAIL |
| stage.width | 940 | 1110 | +170 | FAIL |
| topbar.height | 60 | 46 | −14 | FAIL |
| roadmap.height | 106 | 136 | +30 | FAIL |
| outer margin | 16 | 0 | −16 | FAIL |
| gap | 16 | ~1 | −15 | FAIL |
| card radius | 12 | 0 | −12 | FAIL |

Текущая сетка при 1672×941:

```text
shell      1672×941
topbar       0,0   1672×46
roadmap      0,46  1672×136
left         0,182  260×759
stage      261,182 1110×759
right     1372,182  300×759
```

## Палитра: reference → current

| Токен | Reference | Current | Комментарий |
|---|---|---|---|
| bg | `#050d16` | `#080b08` | reference холоднее/синее |
| surface | `#0b171d` | `#10150f` | current зеленее и светлее |
| surface2 | `#0c171d` | `#141a11` | current заметно светлее |
| border | `#1b2a2f` | `#20281a` | reference холоднее |
| accent | `#98e050` | `#c8f542` | current ярче/желтее |
| text | `#e6edf3` | `#eef4e6` | current теплее |
| muted | `#7d8a8f` | `#9aa98c` | current светлее |
| warning | `#e0a45a` | `#f5c451` | current жёлтее |
| danger | `#f06a5a` | `#ff6b7a` | current ярче |

Вывод: это **разные палитры**, не «чуть-чуть оттенок». Reference — холодный сине-зелёный cosmodrome; current — тёплый зелёный terminal.

## Типографика

- `topbar`: JetBrains Mono 13px
- `stage`: JetBrains Mono 13px
- `roadmap`: Segoe UI 13px
- `left/right`: Segoe UI 13px
- reference: один санс, body 14, h1 30/700, h2 24/700, label 10/600.

## Что это значит

GPT-референс — **новая сетка и новая палитра**, а текущий PULSE — старый 3-panel. Это не «поправить 2 px»:

1. нет внешнего margin 16 и gap 16;
2. left уже на 40, right уже на 56, center шире на 170;
3. topbar ниже на 14, roadmap выше на 30;
4. карточки без radius 12;
5. палитра холоднее/темнее у reference;
6. типографика не унифицирована.

## Что готово для 006

`team-m/zones/006/capture-visual.mjs`:

- Playwright over CDP;
- фиксированный viewport из reference JSON;
- `document.fonts.ready`;
- сбор box + computed styles;
- screenshot;
- console/pageerror;
- JSON для diff.

## Следующий шаг P1

1. Добавить **типографику и компоненты**:
   - h1/h2/body/label;
   - task card, status row, primary button;
   - progress bar, chip, icon.
2. Добавить **состояния**: free / working / waiting / blocked / report-ready / error / empty.
3. Добавить **viewport matrix**: 1672×941, 1440×900, 1280×800.
4. Добавить **a11y**: contrast, focus, tab order.
5. Для pixel-diff использовать оригинальный PNG из `reference/`.
6. Сравнение с маской динамических данных: имена, %, даты, ID.

## Честно

P0 — это **измеримый capture**, не финальный pixel-perfect diff. Но теперь 006 фиксирует геометрию, палитру, типографику и ошибки, а не «смотрит глазами».
