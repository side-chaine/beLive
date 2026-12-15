# DISPATCH-TEMPLATES · 3 шаблона волны

> Версия 1.0 · 2026-11-08 · для CEO_Orch. Базируется на `team-m/AGENT-HOME-PROTOCOL.md`.
> Минимализм: ≤5 шагов, один файл — один владелец, без абстракций «на будущее».
> Все пути ниже существуют в репозитории (проверка — §5).

## 0. Общие правила

- Один шаг = один `stepId`. Зависимости — только `dependsOnStepIds`, не «подожди меня».
- `file scope` не пересекается. Read-only шаг не имеет права на Edit/Write.
- В `detail` шага: цель, файлы, критерий приёмки, что НЕ делать.
- `complete` — с `refs` на реально существующий файл/коммит и `checks` (≥1 `passed`).
- Новые файлы — только в существующих каталогах (`team-m/`, `src/deck/`, `src/sync/word-sync/`).

### Когда CRITIC обязателен

- меняется публичный контракт (`src/deck/types.ts`, API `registry.ts`, экспортируемая сигнатура);
- шаг трогает ≥2 модуля или общий store/сервис;
- фикс меняет семантику алгоритма, а не только ветку/гард;
- аудит/ревизия — по определению;
- есть 🔴-решение (деньги, удаление, внешние сервисы, секреты).

Иначе CRITIC не зовём: это шум и стоимость без нового сигнала.

### Когда VERIFY обязателен

- любой шаг, где клейм «работает / не сломано»;
- баг: падение до фикса и зелёный тест после — VERIFY проверяет оба;
- аудит: каждая находка воспроизводится независимо;
- финальный гейт волны.

VERIFY read-only: не правит код и не переписывает находки.

## 1. Шаблон A — ФИЧА (новый deck-модуль)

**Когда:** изолированная функциональность без изменения существующих контрактов.
**Реальный пример:** новый модуль поверх `src/deck/registry.ts`.

| stepId | owner | file scope (edit) | dependsOnStepIds | критерий приёмки |
|---|---|---|---|---|
| `f1-spec` | ARCH | `team-m/SPEC-DECK-<name>.md` (new) | — | сигнатуры, список файлов, что не трогаем; `src/` не изменён |
| `f2-contract` | 805 | `src/deck/types.ts`, `src/deck/registry.ts` | `f1-spec` | типы и регистрация компилируются; `modules.ts` и `BillyChatModule.tsx` не изменены |
| `f3-module` | 806_пп | `src/deck/modules.ts`, `src/deck/<Name>Module.tsx` (new) | `f2-contract` | модуль виден через `getModulesForMode`; typecheck зелёный |
| `f4-critic` | CRITIC | read-only | `f3-module` | вердикт + 3 удара по контракту (обязателен: менялся `types.ts`) |
| `f5-verify` | VERIFY | read-only | `f3-module` (+ `f4-critic`, если он есть) | независимо вызывает registry, прикладывает команду + вывод |

**Гейт волны:**

```bash
npm run typecheck
npx vitest run
```

**Приёмка:** typecheck зелёный; ни один файл вне scope не изменён; вердикт VERIFY — accepted.
**CRITIC:** обязателен (`f2-contract` меняет публичный тип). Без правки `types.ts` шаг `f4-critic` убирается — остаётся 4 шага, `f5-verify` зависит только от `f3-module`.

## 2. Шаблон B — БАГ (word-sync confidence)

**Когда:** воспроизводимый дефект в одном модуле, фикс не меняет контракт.
**Реальный пример:** `src/sync/word-sync/confidence.ts` + его тест.

| stepId | owner | file scope (edit) | dependsOnStepIds | критерий приёмки |
|---|---|---|---|---|
| `b1-repro` | 007_c | `src/sync/word-sync/confidence.test.ts` | — | добавлен кейс, падающий на текущем коде; в `detail` — команда и вывод падения |
| `b2-fix` | 007_c | `src/sync/word-sync/confidence.ts` | `b1-repro` | кейс зелёный; другие тестовые файлы не правились |
| `b3-regress` | VERIFY | read-only | `b2-fix` | на родительском коммите кейс падает, на фиксе проходит; typecheck зелёный |
| `b4-critic` | CRITIC | read-only | `b2-fix` | обязателен, если фикс меняет семантику confidence; иначе шаг пропускается |
| `b5-accept` | CEO_Orch | — | `b3-regress` (+ `b4-critic`, если он есть) | `review` accepted + сводка Бро |

**Гейт волны:**

```bash
npx vitest run src/sync/word-sync/confidence.test.ts
npm run typecheck
```

**Приёмка:** failing case существует и падает до фикса (подтверждает `b3-regress`), проходит после; нет правок вне двух файлов scope.
**CRITIC:** обязателен только при смене семантики алгоритма; чистый гард/ветка — пропуск (тогда `b4-critic` исключается из зависимостей `b5-accept`).

## 3. Шаблон C — АУДИТ / РЕВИЗИЯ

**Когда:** проверить фактическое состояние подсистемы или доков, ничего не исправляя.
**Реальный пример:** сверка `team-m/DOC-100-BOARD.md` и `docs/SYNC-PROTOCOL.md` с кодом `src/sync/word-sync/`.

| stepId | owner | file scope | dependsOnStepIds | критерий приёмки |
|---|---|---|---|---|
| `a1-scope` | ARCH | read-only; вопросы — в `detail` доски | — | ≤5 проверяемых вопросов, список путей, правило «факт vs заявлено» |
| `a2-collect` | 805 | read-only: `team-m/DOC-100-BOARD.md`, `team-m/DECISIONS.md`, `docs/INDEX.md`, `docs/SYNC-PROTOCOL.md`, `src/sync/word-sync/` | `a1-scope` | таблица «узел → факт → команда + вывод»; ничего не правит |
| `a3-critic` | CRITIC | read-only | `a2-collect` | 3 удара по выводам, ищет ложные зелёные; вердикт |
| `a4-verify` | VERIFY | read-only | `a3-critic` | независимо повторяет каждую команду; расхождения помечены |
| `a5-report` | CEO_Orch | — | `a4-verify` | сводка Бро: подтверждено / опровергнуто / осталось |

**Гейт волны:** каждая команда из `a2-collect` воспроизведена в `a4-verify` дословно.
**Приёмка:** отчёт содержит `file:line` или команду + вывод для каждого утверждения; правок кода — ноль.
**CRITIC и VERIFY:** обязательны оба, всегда. Новый файл отчёта — только если он явно запрошен: `team-m/AUDIT-<topic>-<date>.md`.

## 4. Матрица выбора

| Признак | A · фича | B · баг | C · аудит |
|---|---|---|---|
| меняется публичный контракт | да → CRITIC | нет | нет |
| есть воспроизводимый failing case | — | обязателен | — |
| правки кода | да | да | нет |
| CRITIC | при `types.ts` / `registry.ts` | при смене семантики | обязателен |
| VERIFY | финальный гейт | до и после фикса | каждая находка |
| шагов | 4–5 | 4–5 | 5 |

## 5. Проверка применимости (2026-11-08)

```bash
$ for p in src/deck/types.ts src/deck/registry.ts src/deck/modules.ts \
  src/deck/BillyChatModule.tsx src/sync/word-sync/confidence.ts \
  src/sync/word-sync/confidence.test.ts team-m/DOC-100-BOARD.md \
  team-m/DECISIONS.md docs/INDEX.md docs/SYNC-PROTOCOL.md; do
  test -e "$p" && echo "OK $p" || echo "MISSING $p"; done
OK src/deck/types.ts
OK src/deck/registry.ts
OK src/deck/modules.ts
OK src/deck/BillyChatModule.tsx
OK src/sync/word-sync/confidence.ts
OK src/sync/word-sync/confidence.test.ts
OK team-m/DOC-100-BOARD.md
OK team-m/DECISIONS.md
OK docs/INDEX.md
OK docs/SYNC-PROTOCOL.md
```
