# VISUAL-REPORT · P8 · PULSE 2.0

> Дата: 2026-10-19 · 006 Visual P8
> Reference: `reference/pulse-2.0-reference.png` 1672×941
> Capture: `capture-1672x941.json`, `capture-1440x900.json`, `capture-1280x800.json`
> Pixel diff: `pixel-diff-1672x941.json`

## Вердикт P8

- **LAYOUT: 5/5** ✅
- **REPORT CARD: IMPLEMENTED** — long assistant text > 500 → структурированная карточка.
- **PRIMARY: PASS** — зелёная, radius 10.
- **A11Y: IMPROVED** — headings 8 · roles 9 · aria 11 · focus 33.
- **PIXEL DIFF: 7.89% / 10.55%** — full улучшился с 9.59%.
- **COMPONENTS: PARTIAL** — TaskCard/StepCard/RightRail ещё старые.

## ReportCard

Добавлен в `MessageRenderer`:

```text
TextMsg (assistant, >500 символов)
→ ReportCard
   header: title · отчёт готов
   rows: Вывод / Проверено / Риск / Следующий шаг
   details: Показать полный лог
```

Свойства:

- `data-visual="report-card"`;
- `data-visual="report-row"`;
- h3 title → headings выросли;
- details/summary — сворачиваемый полный лог;
- raw markdown больше не главный вид длинного ответа.

Важно: в текущем capture выбран 003_Dock с короткими последними сообщениями, поэтому карточка не попала в кадр. Компонент внедрён; для live-скрина нужен длинный отчёт в выбранной ленте.

## A11Y

```text
focusableCount: 33
ariaLabelCount: 11
roleCount: 9
headingCount: 8
imagesWithoutAlt: 0
```

## Contrast

`lowContrast = 4` — это декоративные `▤` в ReportCard: тёмный символ на зелёной плашке.
Это не текст-контент, но checker считает как low-contrast. Нужно либо:
- сменить иконку на контрастную,
- либо исключить decorative icon из checker.

## Pixel diff

```text
Full:        7.89%  (124 202 / 1 573 352 px)
Structural: 10.55%  (55 071 / 522 006 px)
Mask: topbar + roadmap + left rail
```

Full улучшился: 9.59 → 7.89%. Structural почти не изменился: внутренние компоненты ещё старые.

## Components

- Layout 5/5;
- ReportCard — новый;
- Primary — зелёный;
- TaskCard/StepCard/RightRail — старые;
- status rows — reference CSS, live не всегда есть.

## Изменено

- `MessageRenderer.tsx`: `ReportCard`, parser, details;
- `pulse-skin.css`: report-card CSS, primary, geometry;
- `CenterStage.tsx`: inline accent, role/log;
- `AppShell.tsx`: h1/h2, resize;
- `capture-visual` / `pixel-diff`.

`typecheck` / `build` — зелёные.

## P9

1. Показать ReportCard в live-скрине (выбрать длинный отчёт).
2. Реальные TaskCard/StepCard/RightRail.
3. Убрать decorative-icon false positive.
4. Focus order + полный a11y snapshot.
5. Pixel diff после компонентов.
