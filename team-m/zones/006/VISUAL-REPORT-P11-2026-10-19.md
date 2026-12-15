# VISUAL-REPORT · P11 · PULSE 2.0

> Дата: 2026-10-19 · 006 Visual P11
> Reference: `reference/pulse-2.0-reference.png` 1672×941
> Contract: `REPORT-CONTRACT.md`
> Contract sample: `report-card-contract.png`
> Live report: `report-card-live.png`
> Capture: `capture-1672x941.json`
> Pixel diff: `pixel-diff-1672x941.json`

## Вердикт P11

- **LAYOUT: 5/5** ✅
- **REPORT CONTRACT: ACTIVE** — MO/Release пишут 4 поля.
- **CONTRACT REPORT: GENERATED** — MO-release выдал `Вывод/Проверено/Риск/Следующий шаг`.
- **RIGHT RAIL: STATE CARD ADDED** — `data-visual="right-state-card"`.
- **CONTRAST: PASS** — 0.
- **A11Y: headings 10 · roles 15 · aria 17 · focus 39.**
- **PIXEL DIFF: 7.97% / 10.55%.**

## Report contract → live

MO-release получил P11-промпт и выдал отчёт:

```text
Вывод: ...
Проверено: ...
Риск: ...
Следующий шаг: ...
```

ReportCard теперь включает режим contract detection:
- если в тексте есть `Вывод/Проверено/Риск/Следующий шаг`, карточка рендерится даже при коротком тексте;
- иначе работает порог 500 символов.

Contract sample: `report-card-contract.png` — четыре поля.

## RightRail state card

Добавлен в `StepsPanel`:

```text
СОСТОЯНИЕ
Назначение   — A-5 / не привязано
Карта        — прочитана / не прочитана
Шаги         — N/N / не заданы
```

`data-visual="right-state-card"` — теперь 006 снимает правый rail как компонент.

## A11Y

```text
focusableCount: 39
ariaLabelCount: 17
roleCount: 15
headingCount: 10
imagesWithoutAlt: 0
```

Добавлено:
- ReportCard `role=article`, `aria-label`, `tabIndex=0`, `aria-live`;
- TaskCard/StepCard `tabIndex=0` + aria-label;
- right rail state card;
- прежние landmarks/log/status/alert.

## Pixel diff

```text
Full:        7.97%  (125 387 / 1 573 352 px)
Structural: 10.55%  (55 071 / 522 006 px)
Mask: topbar + roadmap + left rail
```

Full ~7.97%; structural 10.55% — всё ещё старые TaskCard/StepCard/RightRail internals.

## Что ещё не reference

- реальные TaskCard/StepCard в live;
- RightRail — state card есть, но полный reference-набор действий/строк ещё нет;
- live states working/no-session/report-ready/error/waiting;
- полный a11y snapshot/focus order.

## Артефакты

```text
team-m/zones/006/REPORT-CONTRACT.md
team-m/zones/006/artifacts/report-card-contract.png
team-m/zones/006/artifacts/report-card-live.png
team-m/zones/006/artifacts/current-1672x941.png
team-m/zones/006/artifacts/pixel-diff-1672x941.png
team-m/zones/006/VISUAL-REPORT-P11-2026-10-19.md
```

`typecheck` / `build` — зелёные. Console/page errors — 0, overflow — нет.

## P12

1. Реальные TaskCard/StepCard в live.
2. RightRail reference-набор действий.
3. Live state fixtures.
4. Focus order + полный a11y snapshot.
5. Pixel diff после компонентов.
