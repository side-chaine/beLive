# IMPECCABLE · LAYOUT-AUDIT · PULSE 2.0 × reference

**Дата:** 2026-10-20  
**Reference:** `Тёмная панель управления Pulse Harness.png` — 1672×941  
**Current:** `?fixture=reference`, 1672×941, Chromium 153  
**Skill:** `pbakaus/impeccable` v4.7.0, command `layout` + `craft-floor` + deterministic `detect`  
**Evidence:**
- `artifacts/impeccable-findings-1672.json` — 106 findings
- `artifacts/impeccable-layout-findings-1672.json` — 15 layout findings
- `artifacts/spacing-audit-1672.json` — computed spacing
- `artifacts/reference-comp-grid.png` — reference 10×10 grid
- `artifacts/reference-grid-1672x941.png` — current render after grid step

---

## 0. Что это за скилл

`impeccable` — не «генератор красивых картинок», а **design-протокол + детектор**:

- 1 skill, 24 команды: `layout`, `typeset`, `polish`, `audit`, `critique`, `distill`, `harden`, `adapt`, `live`, `generate` и др.;
- 61 deterministic detector rule — без LLM и API-ключа;
- `layout` требует: reading order → grouping → rhythm → structure → density → adaptation → extremes;
- механический скан: `impeccable detect --json --scope layout`;
- `craft-floor`: «tight groups, generous separation, more space above a heading than below; read the computed values»;
- `layout`: документированная spacing scale, 4-unit base, `gap` для sibling rhythm, а не один повторяющийся отступ.

Мы **не ставили** его глобально. Движок запущен из `/tmp/impeccable-home`, скан — через `--cdp` по уже отрисованной странице, потому что URL-скан не дожидается SSE.

---

## 1. Главный вывод

Проблема уже не в grid. Grid стоит точно:

```text
left 300 · gap 18 · center 940 · gap 16 · right 356
```

Проблема в **spatial thesis**:

> Reference — это штаб + три задачи + один отчёт + одно действие.  
> Current — это каталог всех MO + плотная roadmap-матрица + debug-композер.

Поэтому Impeccable даёт 106 findings, из них 58 — мелкий функциональный текст, 17 — контраст, 15 — nested cards.

---

## 2. Механический скан

### 2.1 Все scopes, 1672×941

```text
undersized-ui-text   58
low-contrast         17
nested-cards         15
tiny-text            13
dark-glow             1
radial-halo           1
em-dash-overuse       1 (advisory)
```

### 2.2 Layout scope

```text
nested-cards         15
```

Селекторы:

```text
section.rs-phase.active
section.rs-phase.planned ×5
section.an-group.staff
section.an-group.active ×3
section.an-group:nth-of-type(5..7)
article.report-card
div.sp-state-card
```

Важно: **reference сам использует карточки** внутри панелей. ReportCard и state-card — не автоматически «плохо»; бриф/reference сильнее детектора. Но 7 nested `an-group` в левом rail — это уже не reference-структура, а инвентарь.

### 2.3 Что detector не поймал, но видно по числам

- left rail начинается на **y215**, а в reference — на **y92**;
- roadmap занимает всю ширину, включая левую колонку; в reference roadmap живёт только над center+right;
- left rail: **7 групп**, высота контента ~1565px при видимых 709px → скролл;
- reference: **2 staff + 3 task-card**, без MO live/formed/new в постоянном rail.

---

## 3. Structural assessment

### 3.1 Reading order

**Reference:** ШТАБ → roadmap → активные задачи → 003_Dock → ReportCard → СОСТОЯНИЕ/ДЕЙСТВИЕ → composer.  
**Current:** roadmap (на всю ширину) → левый каталог → 003_Dock → ReportCard → right state → composer.

Squint test: current primary (ReportCard) есть, но слева и сверху его перебивает плотная матрица; reference ведёт взгляд сверху-вниз по трём зонам.

### 3.2 Grouping

Reference группирует:
- staff;
- ровно 3 активные задачи;
- один report;
- state + action.

Current группирует:
- staff;
- A-3, A-4, A-5;
- `MO · LIVE 5`;
- `MO · FORMED 11`;
- `MO · NEW 1`.

Это не группировка по задаче, а инвентаризация. Proximity не работает: каждая группа — отдельная рамка, между ними 0–10px.

### 3.3 Rhythm

Вычисленные значения (1672×941):

```text
left rail padding        10 12 20 12
an-group padding         10 12
an-row padding           5 2
an-row gap               7
report-card padding      18 20
report-row padding       10 0
report-row gap           16
right rail padding       16 18 20 18
state-card padding       12 14
state-row padding        5 0
composer padding         10 16 14 16
textarea padding         10 12
```

Уникальные spacing values:

```text
1 2 3 4 5 6 7 8 9 10 11 12 14 16 18 20
```

Off-grid values (не кратны 4):

```text
1 2 3 5 6 7 9 10 11 14 18
```

Самые частые:

```text
padding 5   ×27
gap 7       ×25
padding 2   ×24
padding 4   ×22
padding 6   ×15
padding 10  ×15
```

Это ровно то, что `layout` называет «one spacing value repeated until everything has equal weight». Нет документированной scale; 5/7/9/10 — не 4-unit.

### 3.4 Structure

**Reference:** левая колонка — отдельный штаб на всю высоту; roadmap — центр+право; center/right начинаются ниже roadmap.

**Current:** roadmap на всю ширину; left rail только с y215; roadmap содержит `CEO Дорожная карта` + 6 фаз + chips. Это другая топология, не «отступы».

### 3.5 Density

```text
visible elements current: 348
left content height:      ~1565px при viewport 709px
left groups:              7
active assignments:       3
```

Reference показывает 3 задачи, не 7 групп. Density left rail не соответствует частоте использования: 17 контактов > 3 активных задач.

### 3.6 Adaptation / extremes

- 1920: center 1188, stage заполняет — ок;
- 780: detector ловит `edge-flush-cards` и `text-occlusion` (`span.now-sess` под roadmap) — структура не выдерживает узкий viewport;
- длинные названия chips уже обрезаются/переносятся;
- пустые состояния/MO без сессии добавляют шум в постоянный rail.

---

## 4. Typography / contrast

Detector:

```text
undersized-ui-text 58
tiny-text          13
low-contrast       17
```

Ключевые:

```text
span.brand-sub                      10px, 3.9:1
button.pill.model-pill              3.9:1
span.rs-badge / rs-brick / rs-pcount 10px
span.report-badge                   10px
textarea placeholder                3.9:1
div.composer-tools > span            2.9:1
span.composer-idle / door badge     10px
span.an-status / an-live             9px
span.sp-state-k / sp-chip / sp-age  10px
span.sp-owner                       10px
```

Reference тоже использует мелкие labels, но не 58 функциональных 9–10px подряд. Нужно поднять functional floor до 11px и оставить 10px только для декоративных/uppercase labels.

---

## 5. Spacing thesis для PULSE

### 5.1 Шкала

Ввести/использовать только:

```text
4 8 12 16 20 24 32
```

Роли:

| Роль | Значение |
|---|---:|
| hairline / icon inset | 4 |
| chip / row tight | 8 |
| card inner | 16 |
| card section | 20 |
| block gap | 16–20 |
| page outer | 16 |
| major separation | 24–32 |

### 5.2 Что заменить

```text
5  → 4 или 6
7  → 8
9  → 8 или 10 (только label)
10 → 8/12
11 → 12
14 → 12/16
18 → 16/20
```

Не механически: там, где reference показывает 10px label, оставить 10; но **functional text** — 11+.

### 5.3 Ритм

- left rail: outer `16`, gap `16` между staff/active; task-card padding `14–16`; row height `44–48`, не 36.
- report: card padding `18–20`; row padding `12`; line-height `1.45`.
- right: state card padding `16`; state row `44–48`; action card gap `12`; buttons `48`.
- composer: padding `12 16`; textarea `12 14`; tools только 11px и без debug-мусора.

---

## 6. Reference vs current — structural deltas

| Зона | Reference | Current | Действие |
|---|---|---|---|
| Left top | `y92`, штаб на всю высоту | `y215`, под roadmap | shell split |
| Roadmap | center+right, 6 phases, progress | full width + CEO card + chips | перестроить |
| Left content | 2 staff + 3 task cards | 7 groups, MO live/formed/new | свернуть MO-каталог |
| Header | ENV / Сессия / AI-режим | opencode / КОНТАКТ / Atria | 3 pills |
| Report | title ~24, 4 rows | title 18, 4 rows | typeset |
| Right | state + action + info | state + «Открыть чат» + metadata | action/info cards |
| Composer | clean input | door/agent/mic/debug | dev-only tools |

---

## 7. Patch order

1. **Shell split** — left rail full height; roadmap only center+right.
2. **Header** — 3 pills; убрать debug-контролы.
3. **Roadmap** — 6 фаз, скрыть `CEO Дорожная карта` и chip-матрицу.
4. **Left rail** — 2 staff + 3 task-card; MO live/formed/new — в drawer/вторичный режим.
5. **Right rail** — state + action + info.
6. **Center** — ReportCard 24/16, header chip, clean composer.
7. **Spacing/type pass** — 4-unit scale, functional text ≥11, contrast ≥4.5.
8. **Recapture + Impeccable scan** — цель: 0 layout findings, <10 total, pixel diff ↓.

---

## 8. Что не делать

- Не выпрямлять все nested cards только потому, что detector их ругает: reference сам использует report/state cards.
- Не менять числа «на глаз» без computed values.
- Не увеличивать все 10px labels до 11px: 10px допустим для uppercase label, но не для functional text.
- Не гнаться за pixel % до shell split: он всё равно меряет старую топологию.

---

## 9. Одна фраза

**Grid уже правильный; следующий скачок — не отступы, а shell: left rail должен начаться на y92, а roadmap — жить только над center+right. После этого Impeccable-числа (5/7/9/10) станут осмысленными.**
