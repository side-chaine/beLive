# VERIFY · ЦЕПОЧКА 005→001→002→001 · 009 · 2026-10-18

> Read-only проверка перед стартом кода. Код не писался.
> Канон: beLive `8fec57a` · tsc=181 · vitest 831/69 · PARITY PASS · docvis 0 · junction 3; PULSE `3f9b940`.
> ⚠️ 009 работал без инструментов записи — файл сохранён координатором 003 без правок содержания.

## 0. ВЕРДИКТ

**ОТЛОЖЕНО / PASS WITH NOTES.** Архитектура сильная, 22/22 ST приняты, 4 P0 закрыты на уровне спеки. Но три вещи делают приёмку недоказуемой в текущем виде:
1. **ID-коллизия**: дубль `R-5` (pre-existing) + глобальный claim-ключ `taskId`.
2. **Атомарность publish**: `mkdir` атомарен, а `request.json`/`owner.json`/`result.json` пишутся **после** — читатель может увидеть пустой каталог.
3. **Граница M0**: M0 читает `claim`/`done`, которых сам не создаёт (инверсия фаз).

Условие возврата: 3 фикса + дельта-сверка 009.

## 1. ПРОВЕРКИ

| # | Пункт | Факт | Вердикт |
|---|---|---|---|
| 1 | Артефакты 5/5 | BOOST — 10 паттернов [S1–S12]; STRESS — ST-01…22 (4 P0/12 P1/6 P2); ARCH v2 — 22/22, I1–I15, M0/M1/P2, контракты, карточка, 3+3 | **PASS** |
| 2 | JSON структурно | ROADMAP-005/002/001 читаются; поля id/title/desc/owner/status/due/trigger у всех; статусы ⊆ allowed (`roadmap.ts:6`) | **PASS** (parse машинно не гонял — нет shell) |
| 3 | R-5 | `ROADMAP-001.json:42` и `:87`; второй внесён 2026-09-17 (`RUN-STATE-CHAIN:70-71`, `RESEARCH-005x:39`); цепь R-5 не касалась | **FAIL (pre-existing)**; impact: `roadmap.ts:20-21` → COLLISION, claim key неоднозначен |
| 4 | 4 P0 в спеке | ST-01 `pack` (ARCH v2 :29,93,123); ST-02 `--summary --numstat` (:30,68); ST-03 claim-warn + concrete verify (:31,57); ST-04 inflight + `commit -- paths` + `--index` + reverse-check (:32,62,107,127) | **PASS (спека)**; точная diff-команда ST-01 есть только в `STRESS:43` — перенести в ARCH |
| 5 | Код не тронут | `team-m/RUNS`, `team-m/tools`, `.opencode/tool`, `zones/009` отсутствуют; HEAD beLive `8fec57a`, PULSE `3f9b940` | **PASS (артефакты)**; `git status` не гонял |
| 6 | Гейты | Канон подтверждён `ROADMAP-003:7` и коммитом `8fec57a`; `:3000/beLive/=200` — `ROADMAP-003:11`; PULSE typecheck/probe:visual не гонял | **NOT RUN** (честно) |
| 7 | M0 | Сервиса нет; продукт не тронут; но M0 читает claim/done, которые создаются M1/P2 | **PASS with NOTE** (инверсия фаз) |
| 8 | 3+3 критерия | exit-коды, counts, deep-equal — объективны; гонки требуют харнесса; UI-строки закрепить константами | **PASS** |

## 2. ЧТО ИЗМЕНЕНО (uncommitted, по именам)

`team-m/HARNESS-AGENT-TEAM-BRIEF-2026-10-18.md` · `team-m/zones/005/drafts/HARNESS-BOOST-2026-10-18.md` · `team-m/zones/001/drafts/ARCH-AGENT-TEAM-v1.md` · `team-m/zones/002/drafts/STRESS-AGENT-TEAM-2026-10-18.md` · `team-m/zones/001/drafts/ARCH-AGENT-TEAM-v2.md` · `team-m/ROADMAP-005.json` · `team-m/ROADMAP-002.json` · `team-m/ROADMAP-001.json`. Продуктовый код не менялся.

## 3. 5 ОСТАТОЧНЫХ РИСКОВ

1. **Atomic publish**: claim/queue видны до записи JSON (ARCH v2:46,124) — читатель увидит пустой каталог.
2. **taskId уникален только в файле** (`roadmap.ts:3`), claim глобальный → два агента с одинаковым id в разных ROADMAP.
3. **Binary `-`** из `STRESS §7.5` не отражён в I15/ST-17 (запрет бинарных патчей).
4. **HB-05..08 дублируют AGT-02..17** — два владельца одной работы.
5. **001 — автор shared-пакета**, но у 001 нет write-tool; нужен «001 авторит, координатор сохраняет»; нет resolve-inflight.

## 4. 3 ОБЯЗАТЕЛЬНЫХ ФИКСА ДО КОДА

1. **R-5 → переименовать** (R-5G/R-8) + claim key `<agent>:<taskId>`; sanitize `taskId/stepId` — **до M0**.
2. **Atomic publish**: claim/queue — tmp-dir + `rename`; `done` — только по `result.json status=applied` — **до M1**.
3. **verify**: reject `--numstat -` (binary), зафиксировать glob-matcher, sanitize — **до M1**.

## 5. РЕКОМЕНДАЦИЯ 009

**M0 = plan + journal + live.** `claim.sid` и `done>journal>live` перенести в M1 (снимает инверсию и один источник ложного «применено»). Либо оставить в M0, но с фикстурами claim/done.

## 6. ROADMAP-009

См. `team-m/ROADMAP-009.json`: 009-01 R-5/namespace (001, M0) · 009-02 atomic publish (001, M1) · 009-03 verify binary/glob (001, M1) · 009-04 HB/AGT dedupe (003, M0) · 009-05 M0 fixtures или перенос ST-12/13/14/16 (001, M0) · 009-06 001 pack write + resolve-inflight (003/001, M1/P2).

— 009 · 2026-10-18
