# VISUAL-REPORT · P10 · PULSE 2.0

> Дата: 2026-10-19 · 006 Visual P10
> Reference: `reference/pulse-2.0-reference.png` 1672×941
> Contract card: `report-card-contract.png`
> Live card: `report-card-live.png`
> Capture: `capture-1672x941.json`
> Pixel diff: `pixel-diff-1672x941.json`

## Вердикт P10

- **LAYOUT: 5/5** ✅
- **REPORT CONTRACT: FIXED** — MO/Release обязаны писать 4 поля.
- **REPORT CARD: CONTRACT SAMPLE PASS** — `report-card-contract.png`.
- **LIVE REPORT CARD: PARTIAL** — старые отчёты ещё дают «Сводку».
- **CONTRAST: PASS** — 0.
- **A11Y: IMPROVED** — headings 9 · roles 14 · aria 16 · focus 38.
- **PIXEL DIFF: 7.64% / 10.55%.**

## Report contract

Добавлен в `mo.md` и `release.md`:

```text
Вывод: <одна строка>
Проверено: <file:line / SHA / тест N/N / exit>
Риск: <что может быть ложным/сломаться>
Следующий шаг: <одно конкретное действие>
```

Правило: отчёт без этих labels — неполный. Недоказанное — `НЕ ПРОВЕРЕНО: причина`.

Канон: `team-m/zones/006/REPORT-CONTRACT.md`.

## ReportCard

- `TextMsg` > 500 символов → `ReportCard`;
- парсит `Вывод / Проверено / Риск / Следующий шаг`;
- если labels нет — честно `Сводка`;
- `role=article`, `aria-label`, `tabIndex=0`, `aria-live`;
- details `Показать полный лог`.

Synthetic contract sample: `report-card-contract.png` — четыре поля.
Live old report: `report-card-live.png` — `Сводка`, потому что текст ещё не по контракту.

## A11Y

```text
focusableCount: 38
ariaLabelCount: 16
roleCount: 14
headingCount: 9
imagesWithoutAlt: 0
```

Добавлено:
- h1 + h2-секции;
- ReportCard article + aria-live + tabIndex;
- TaskCard/StepCard tabIndex + aria-label;
- role=log/status/alert;
- landmarks.

## Pixel diff

```text
Full:        7.64%  (120 267 / 1 573 352 px)
Structural: 10.55%  (55 071 / 522 006 px)
Mask: topbar + roadmap + left rail
```

Full 7.64% — лучший результат за P5–P10. Structural держится 10.55% из-за внутренних компонентов.

## Что всё ещё не reference

- реальные TaskCard/StepCard/RightRail в live;
- live states working/no-session/report-ready/error/waiting;
- полный a11y snapshot/focus order;
- ReportCard на новом отчёте MO (после контракта).

## Артефакты

```text
team-m/zones/006/REPORT-CONTRACT.md
team-m/zones/006/artifacts/report-card-contract.png
team-m/zones/006/artifacts/report-card-live.png
team-m/zones/006/artifacts/current-1672x941.png
team-m/zones/006/artifacts/pixel-diff-1672x941.png
team-m/zones/006/VISUAL-REPORT-P10-2026-10-19.md
```

`typecheck` / `build` — зелёные. Console/page errors — 0, overflow — нет.

## P11

1. Новый MO-отчёт строго по контракту → live ReportCard с 4 полями.
2. Реальные TaskCard/StepCard/RightRail.
3. Live state fixtures.
4. Focus order + полный a11y snapshot.
5. Pixel diff после компонентов.
