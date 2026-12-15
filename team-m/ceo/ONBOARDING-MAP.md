# ONBOARDING-MAP · beLive · как здесь всё устроено

> Составил CEO-MIRROR (первый заход, 2026-12-15). Read-only контекст-директор: решений не принимаю,
> пишу только в `team-m/ceo/**`. Факты — с путём/SHA/командой; нет доказательства → «не установлено».

## 1. Люди и роли (кто есть кто)

| Роль | Кто | Что делает | Источник |
|---|---|---|---|
| **OWNER** | Никита / BRO | единственный источник GO и 🔴-решений; музыкант+разработчик beLive | `team-m/reports/702-CEO-CONTEXT-HANDOFF-2026-12-15-0826.md` §1 |
| **CEO** | GPT-11 (ChatGPT-11) | архитектурные вердикты, ACCEPT/REJECT, arbitration; НЕ OWNER | там же; `PHASE3A-CEO-VERDICT-2026-12-15.md` |
| **007 / Пич_о** | координатор | разведка, упаковка, SHA-верификация, мост 006↔007↔707, producer golden (Phase 3a), публикует CEO-брифинги | `team-m/HANDOFFS/HANDOFF-CURRENT.md` §1 |
| **006** | Diagnostic Supervisor | диагностика/данные, runner parity, мутанты, held-out, отчёты с SHA | `006-CAPABILITIES-REPORT-FOR-CEO-2026-12-14.md` |
| **001 / 002 / 009** | цепочка ревизии | архитектор / стрессор / независимый эксперт. Две разные цепочки: **Chain A/B** (14.12: 001/002 = Qwen4 Max, 009 = Astra 6.3, один вызов $0.8231532) и **поздняя Path A** (001→002→001→009 на DeepSeek V4.1 Flash — ролевая, не кросс-модельная независимость). Не смешивать. | `stage-0-2026-12-14/STAGE-0-FINAL-VERDICT.md`; `astra-dossier-2026-12-14/ASTRA-009-USAGE.json` |
| **702_1** | документы/SOP/верификация | CEO-пакеты, review, briefings | `Downloads/702_1-*` |
| **707** | хаб моста opencode | пересылка сообщений 007↔CEO | `opencode-bridge/inbox/707/` |
| **Оптимус** | отдельная сессия | универсальный оптимизатор; сейчас PitchLine/Full (O-01..O-03) | `team-m/reports/optimus/` |
| **operator-007** | blind operator | применяет MICRO-PACK'и 007, не сам 007 | `HANDOFF-CURRENT.md` §6 |
| **007Git** | пуш-гейт / релиз-архитектор | все пуши/PR/прод — только через него (`PUSH-GATE-PLAYBOOK-2026-12-15.md`); реформа Git 15.12 (Фазы 0→8) | `.opencode/agent/007git.md`; `team-m/reports/007git/` |

Терминология PitchLine (15.12): линия пользователя = **Voice / user contour** (оранжевая, `st.voice`), **F1 = Reference / эталон** (синяя); `L1` — уровень measurement-toolkit (не линия).

Правила отношений: CEO ACCEPT ≠ OWNER GO · 007 sign-off ≠ CEO review · 006 не выбирает победителя ·
субагенты не кладут в буфер (это делает только 007).

## 2. Поток работы

```text
задача OWNER/CEO
  → 007 разведывает/пакует/пишет точный промт → 006/001..009/operator выполняют
  → отчёт с SHA в team-m/reports/**  → 007 верифицирует SHA
  → 707/Downloads передаёт CEO (GPT-11) → вердикт CEO записывается в team-m/reports/PHASE3A-* / 007-CEO-*
  → OWNER даёт (или нет) GO на исполнение
```

Мост: `opencode-bridge/{inbox,outbox,log,state,archive-v2}` (WSL `/mnt/c/Users/nikit/opencode-bridge/`),
зеркала — `beLive-bridge/board/*`. Формат: `PROTOCOL.md`; агенты: `REGISTRY.md` (оба от окт. 2026).

## 3. Жёсткие правила проекта

- **FROZEN снят OWNER 16.12** — «официально больше нет, рудимент от Легаси»; в документах помечать как легаси, НЕ как запрет; ранее: `src/audio/core/AudioEngineV2.ts`, `src/audio/compat/patchV1.ts`, `src/bridges/*`, `src/services/track.orchestrator.ts`, приватные продуктовые поля `_`. До отдельного разбора правки в бывших frozen-зонах этим решением не инициируются (запись: `007-OWNER-DECISIONS-2026-12-16.md` §3).
- **TREE-ID** обязателен в каждом диспатче: HEAD + DIRTY + 11 module SHA (Phase 3a). Mismatch = STOP
  (исключение только по документированному OWNER waiver, как 2026-12-15).
- **GO**: только OWNER. Commit/push/merge/deploy — только по OWNER GO.
- **ε=0** по умолчанию; ненулевое ε — только после калибровки ≥2×2 и утверждения CEO.
- **NOT-VERIFIABLE ≠ PASS**; runtime-гейты не закрываются статикой; golden #1 неизменяем.
- Чужой код не правится молча; 007 не делает собственных code-edit'ов (blind operator protocol).
- **Пакеты для CEO/наружу собирает только CEO-MIRROR** (OWNER 2026-12-16 ~00:2x): канон — `team-m/ceo/`, витрина — `C:\Users\nikit\Downloads\` (один zip + `-LATEST.txt`; новая версия перезаписывает старую). 007/006/702_1 отдают материалы в `team-m/reports/` и указывают пути/SHA, но **не** собирают пакеты и не кладут zip в Downloads. Цель — исключить дубли (16.12: CEO и 007 одновременно собрали два source-пакета).

## 4. Где что лежит (SSOT-карта)

| Что | Где |
|---|---|
| Канонический runtime | `/home/nikit/projects/beLive`, ветка `pitch-solutions-2026-12-10`, HEAD `e0476d6`, DIRTY 455, dev `http://localhost:3000/beLive/` (HTTP 200) |
| Текущий handoff 12 слоёв | `team-m/HANDOFFS/HANDOFF-CURRENT.md` (на 08:53 2026-12-15; УСТАРЕЛ после 09:05 — см. DEEP-SCAN) |
| Отчёты всех прогонов | `team-m/reports/**` (838 файлов) |
| Phase 3a golden #1 / #2 | `team-m/reports/phase3a-golden-2026-12-15/` · `phase3a-golden2-2026-12-15/` |
| Phase 3a runner | `team-m/reports/phase3a-runner-2026-12-15/` |
| Контракт Phase 3a (rev 3.4) | `team-m/reports/006/02-VS-04-COMPARE/CHAIN-001-002-001-009-2026-12-14/PHASE-3A-CONTRACT-v2.md` SHA `d4876082…` |
| Дорожные карты агентов | `team-m/ROADMAP*.json` (свежая только `ROADMAP-optimus.json`, 2026-12-15) |
| Реестр | `team-m/REGISTRY.md` — УСТАРЕЛ (mtime 2026-11-12), не текущий статус |
| Мост | `/mnt/c/Users/nikit/opencode-bridge/` + `beLive-bridge/board/` |
| Для CEO (витрина) | `C:/Users/nikit/Downloads/` (`702-CEO-CONTEXT-HANDOFF-*`, `007-TO-CEO-*`, `006-*`) |
| Desktop OWNER | рабочие обзоры `02_Code_Proofs.md`, `04_Strengthen_After_006_007_2026-12-15.md`, `05_Pitch_1_Package_and_Mechanisms.md`, `Pitch_Report_1/2` |
| Documents OWNER | `/mnt/c/Users/nikit/Documents/beLive_Context/` = **старый архив контекста** (119 MB, последнее изменение 2026-08-24: `NEW-SONNET-MEGA-PACK*`, `007_08.08/`, `SOL*`, `STARBASE-BELIVE-2.0/`, `ENGINE-SOURCE-PACK-OPUS5/`, `_ARCHIVE_007-REPORTS/`). За последние 3 дня в Documents менялся только `ShareX/` — архив НЕ свежий, это контекст-база, не канон |

## 5. Фазы (кратко; подробно PHASES.md)

Phase 1–5 MTA + correction backlog → Pitch detector/R2 → Visual fix → Phase 3a (offline путь A parity,
сейчас на финальном ACCEPT) → P4 (открыта) → Phase 3b `pitch-core-v2` (не начата) → quality-гейт F1 (предложен).

## 6. Инструменты и гейты

- dev: `http://localhost:3000/beLive/`; гейты канонического дерева: `tsc` exit 0 · `vitest` 69 files / 504 tests.
- Golden/runner артефакты — только через SHA256SUMS + `sha256sum -c`.
- Браузерные прогоны: Playwright MCP (HeadlessChrome/160) для producer; Chrome-runner для parity; Node v20.20.2 для калибровки cross-V8.
