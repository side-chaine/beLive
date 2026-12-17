# HANDOFF-CURRENT · _h-снимок · 2026-12-17 14:10 MSK · 006 (Diagnostic Supervisor · рабочая сессия)

> Снимок-основа: HEAD `b89ef06` (ветка `pitch-solutions-2026-12-10`, `_h`-снимок 006 16.12 23:35); предыдущий `_h` — `b89ef06`. Этот снимок — отдельный коммит поверх (SHA — см. `git log -1`).
> Рабочее дерево на 2026-12-17 14:10 MSK: **DIRTY 465** · `git status --porcelain src/ | wc -l` = **82**.
> Правило: нет доказательства → «не установлено», а не догадка. Только живые чтения/`sha256sum`; числа ниже — со ссылками.

## 1. РОЛЬ
**006 · Diagnostic Supervisor / runner / verification** (opencode, WSL/Linux, repo `/home/nikit/projects/beLive`). Сессия `ses_d9689d1edffeLnpOipQwUK5PGF` (title `006`), модель `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1214).
Роль 006: расследования и замеры (mic latency, PROBE-006 Voice, D1 provenance, STAB-01, SYN run, F1 runtime validation, A-корпус walkthrough), runner Phase 3a (Node/Chrome parity, мутанты), diff-review, producer capture-артефактов и отчётов, браузер-захваты (Playwright/CDP), диагностика вылетов, мост с 007/707/OWNER. Не выдаю OWNER GO, не принимаю архитектурные решения за CEO, не пишу код продукта (operator по MICRO-PACK).
**Координация:** 007 / Пич_о — координатор, разведка, упаковка (MACRO-PACK/MICRO-PACK), верификация, мост OWNER ↔ CEO ↔ агенты; **702_1** — документы/Quality Gate/verify (внешний, через мост 707/OWNER).
**Правило OWNER §23:** субагентов подключает **007** — цепочка 001→002→001→009, скауты, **operator**; **702_1** — документы/Quality Gate/verify (своих субагентов/операторов не дёргает). **006, 007Git, CEO-MIRROR, Визуал — полноценные агенты (свои сессии)**, не субагенты.
Сессия 007: `ses_d876b34ffffe6zIkNtu0MUsC5z` (Pitch007); модель та же. Провайдер `opencode-go` 16.12 днём временно отдавал `Model unavailable` — восстановлен ~18:52; free-роут `opencode/deepseek-v4.1-flash-free` исчерпал лимит — не используется.

## 2. КУРС (решения OWNER/CEO 16–17.12)
- **Phase 3a — ЗАКРЫТА:** CEO REPLY-03: P0–P3 ACCEPT, P0 CLOSED (golden #1 + D1-capture `g-d1-20261216-006`); границы: не F0 accuracy, не Phase 3b; P4 OPEN; reactCommit/displayDelivery NOT-VERIFIED; stats.det full-stem NOT-VERIFIABLE; golden #1/rev 3.4 не тронуты.
- **Errata rev 3.4 — APPROVED OWNER** (~14:15 16.12): `PHASE-3A-CONTRACT-v2-rev3.4-ERRATA-2026-12-16.md` (`62b0ae7e…`); rev 3.4 (`d4876082…`) и golden #1 не редактируются.
- **Post-3a drift:** 2/11 модулей OWNER CONFIRMED (`PitchEngineV2Adapter` `7957719a…`→`c997d79d…`; `PitchVizBridge` `5d242130…`→`c892a372…`); эталон SHA golden = source tree; `POST-3A-DRIFT-REGISTRY-2026-12-16.md` (`3458f754…`).
- **Voice — ЗАКРЫТО:** v3 + Z5; runtime PROBE-006 POSTFIX + Z5 CONFIRMED (702_1 `002c9f5a…`; 006 `83aef027…`/`fe0b0419…`); CEO REPLY-04 принял; эталон линии OWNER §18.
- **QG F1:** v0.2.3 (`a147ba97…`, 402 стр.) — ACCEPT DRAFT/DESIGN INPUT (CEO REPLY-06); пороги §4 — DRAFT, не gate; детектор/пороги/golden/rev3.4 не трогаем.
- **STAB-01 (Q5) — CONFIRMED** (702_1 `23ed4ded…`; 006 `34803895…`/`691bbe5d…`): F1 runtime ≠ offline `med7nc`; `stabilizeFrames` не идемпотентна (441/141; в call-graph однократно); `ensureF1Source` end-to-end в Node NOT-VERIFIABLE (закрыт Chrome R1).
- **SYN (S):** 006 run `syn/006-SYN-RUN-REPORT-2026-12-16.md` (`6ba3387f…`/`14fdb240…`): **PASS 9 / FAIL 3 / INC 0**; verify 702_1 `5f88e44a…` CONFIRMED; SYN — offline-путь, не F1 runtime; PASS кейса ≠ QG PASS.
- **F1 runtime known-truth — ЗАКРЫТО (CONFIRMED, provisional снят):** design v0.2 `0727ae15…`; 006 report v3 `a5a8cdd3…`/`43150043…` + cold addendum `18c8c183…`/`60e3002d…`; verify 702_1 `d61085c4…` → recheck `ee1ece5f…` **CONFIRMED** (4 условия закрыты, 0 расхождений); **CEO REPLY-07** (`17d4a780…`) ACCEPT·CONFIRMED в scope; draft §4: 11 PASS / 1 FAIL (SYN-08) → overall draft FAIL (не gate); F-M4b/F-M5 inherited — одна находка 2/117; `consoleErrors` 401 10/12 warm, pageErrors 0; `lag*=0` declared.
- **A-КОРПУС (adjudicated real) — ПРОЙДЕН 16–17.12, ПРИНЯТ:**
  - 006 report `acorpus-006-REPORT-FOR-007-2026-12-17.md` (`68c9d79c…`, 110 стр.) + журнал `acorpus-006-2026-12-16.md` (`09a69686…`, 173 стр.): **96 seq / 4 трека** = legacy 6 + FTI 23 + ITE 44 + BTH 23; 90 новых png в папках треков (SHA — в `_WINDOWS.md`), время по тайм-коду плеера; файлы сохранены 17.12.
  - **702_1 verify** `702_1-A-CORPUS-VERIFY-2026-12-17.md` (`44cb17c4…`): **CONFIRMED WITH 1 FINDING** — ITE seq 16 / 1:14 (`ADJ-45`) `NEEDS_REVIEW` (подпись OWNER не подтверждена); 90/90 SHA совпали; пропусков/дублей 0.
  - **CEO REPLY-08** (`9bc4772a…`): **A-корпус ACCEPT · CONFIRMED WITH 1 FINDING; порог A MET; Level 2 PASS — NOT ACCEPTED**; замечание к JSON-схеме (нет `expected_note`/`observed_note`, `time_end_s=null` → несоответствие QG §7.2) → 702_1 выпустил **ADJ SCHEMA v1.1 ADDENDUM** (`252bdc00…`) + **CLARIFICATION** (`a82f3a20…`, приоритет v1.1 над QG §7.2 для A); **CEO REPLY-09** (`d87f33e6…`) — v1.1 **ACCEPT · SUFFICIENT IN SCOPE**, schema-note **CLOSED**.
  - Счётчики: подтверждённая выборка **89 окон / 3 трека / 26↑ / 13↓** (39 октавных новых); всего **96 окон / 4 трека / 31↑ / 14↓**; не-октавных новых 51; кластеры новых 30 (gap≤5с; caveat gap≤8с → 18; независимость не заявляется); **ADJ-45** `NEEDS_REVIEW`; Level 2 PASS — NOT ACCEPTED (QG §7.1 требует S+A+P).
  - **Held-out commitment PLAN** 702_1 (`115f56e1…`, 14:03): PLAN ONLY / not a run — пул 5 треков (CRA, OSC, PAP, POA, WYU; только метаданные/SHA), вопросы Q1–Q6 OWNER; OWNER GO 17.12 ~13:55 на «held-out commitment → QG validation»; измерения — после фиксации commitment + отдельного GO.
- **Детектор-ресерч (17.12, после A-корпуса):** скауты `research-detector-2026-12-17/scouts/SCOUT-A/B/C` (`593dbef4…`/`0750db2d…`/`d2b8f463…`, 13:55–14:00); **chain-detector-research**: STAGE1-001 (`a0c6584a…`, 14:02 — дизайн E1–E7: сначала дешёвая диагностика, затем рычаги), STAGE2-002 (`18b5ba17…`, 14:08 — **ТРЕБУЕТ ПАТЧА**: SYN-07 не объясняется `preferHarmonicOctave`; E2 без GO неисполним; amb-veto опасен; pre-reg/регресс-гейт и пр.); STAGE3/4 на 14:10 не завершены (не проверялись). Golden #1/rev 3.4/пороги §4 — не трогать; правки детектора/дефолтов — отдельный GO; E1 — только чтение JSON.
- **Баг вылетов приложения (17.12 ~10:30):** зарегистрирован `team-m/BUGS/app-crash-2026-12-17/` — `RECON.md` (`4ed66fc7…`) + `dumps-list.txt` (`317b9b22…`); найдены Chrome Crashpad reports: **54 `.dmp`** всего, **12 в окне A-прохода** (16.12 23:52 → 17.12 10:16: 23:52, 00:24, 00:31, 00:48, 09:23, 09:28, 09:34, 09:39, 09:45, 10:05, 10:10, 10:16), 11 из них 17.12; `chrome.exe.pdb`; связь с beLive — сильное совпадение по времени, **не доказана** (нужны `ptype`/исключение). План захвата: запуск Chrome с `--remote-debugging-port=9222 --enable-logging --v=1 --log-file=C:\Users\nikit\beLive-chrome-debug.log` + CDP-журнал 006 (persistent) + разбор новых `.dmp`; ждём ответы OWNER на 4 вопроса (RECON §5).
- **OWNER §21–§23:** SYN verify принят; GO QG v0.2.3 draft; F1 runtime design accepted/выполнен; §22 — GO цепочку + реализации; §23 — субагенты только 007. 17.12: GO held-out commitment → QG validation (~13:55); ждёт ответы по crash-багу.
- **CEO-MIRROR / ceo-view (актуально 14:10):** remote `ceo-view` = **`59c974f82ac2f3c40b59f9cb453fc37e5e3cb261`** (push 14:10:12, marker `task=ceo-view-front-2026-12-17-d`; Update 18 — held-out plan, `12-HELD-OUT`); ранее 17.12: `fa0b2dea` (10:56, A-corpus), `039596ba` (11:20, REPLY-08+v1.1), `e86eed1a` (13:53, REPLY-09+clarification); `stateSha` = `d4854cff6aa82ee74a3e244c67ae10f6069c60ba14ac050b97cde6da8fc3a2ec` (CEO-VIEW.md, as_of `2026-12-17T14:05+03:00`); MANIFEST `2938f5d0…`; CEO-BRANCH 182 файла, `SHA256SUMS.txt` `2888590e…` — `sha256sum -c` **178 OK**; CEO-OUTPUTS REPLY 01–09; `main` = `2206273c…` не тронут.
- **Визуал — свой агент (`.opencode/agent/visual.md`):** Тема №1 `team-m/reports/visual/pitch-engine/index.html` (`7d22c740…`); далее Phase 3a, QG F1, «Фазы/решения».

## 3. СОСТОЯНИЕ (2026-12-17 14:10 MSK)
- Ветка `pitch-solutions-2026-12-10`, HEAD **`b89ef0643881cdc2c533b31564258698a77e278c`**, **DIRTY 465**, `src/` porcelain **82**; `main`=`origin/main`=`2206273caf3aea8e10beb864e008b6c29aecf48f`; `origin/ceo-view`=`59c974f82ac2f3c40b59f9cb453fc37e5e3cb261`; dev `http://localhost:3000/beLive/` = **200**, прод `https://app.mybelive.com/` = **200** (curl 14:09–14:10).
- Код (dirty; source SHA, пересчитано 14:10): `PitchCanvas.tsx 6f8ef4a5…` · `PitchFullscreen.tsx 06f6704a…` · `core.ts 9606ec37…` · `notes-render.ts 0509f244…` · `notes.ts 63c1b62a…`; golden-модули 11 (`PitchEngineV2Adapter c997d79d…`, `PitchVizBridge c892a372…` OWNER CONFIRMED); `src/` не менялся.
- Гейты (последние — 007git pregate на снапшоте 14:05; 006 заново не гонял): `tsc --noEmit` 0; `vite build` ✓; baseline: 4 файла / 9 тестов красных, 2 307 passed (2 316); SYN `sha256sum -c` **26/26 OK** (006 14:10); golden 11/11 не тронуты; `src/` porcelain 82.
- **A-корпус (артефакты):** report `68c9d79c…` (110 стр.), journal `09a69686…` (173 стр.), verify `44cb17c4…`; `ADJ-REGISTRY.md` `d5e6dab1…`; ADJ v1.1 addendum `252bdc00…`, clarification `a82f3a20…`; 90 png в папках треков (`FTI-…-20261217-1021`, `ITE-…-20261217-0956`, `BTH-…-20261217-1021`) + `_WINDOWS.md` (SHA в таблицах; verify 90/90); `_inbox` пуст.
- **Held-out:** `702_1-HELD-OUT-COMMITMENT-PLAN-2026-12-17.md` `115f56e1…` (PLAN ONLY; пул CRA/OSC/PAP/POA/WYU; Q1–Q6 OFFER). Прогонов нет.
- **Детектор-ресерч:** scouts A/B/C; chain STAGE1 `a0c6584a…` → STAGE2 `18b5ba17…` (ТРЕБУЕТ ПАТЧА); STAGE3/4 не проверялись (файлов на 14:10 не видел).
- **Баг вылетов:** `team-m/BUGS/app-crash-2026-12-17/RECON.md` `4ed66fc7…`, `dumps-list.txt` `317b9b22…` (54 dmp, 12 в окне); dmp не разбирались; ждём ответы OWNER.
- **Открытые процессы (14:10):** chain-detector-research STAGE3/4 (ведёт 007); 702_1 — держит ADJ/held-out; 007Git / CEO-MIRROR — после `59c974f8` свободны; 006 (эта сессия) — `_h`-снимок; вопрос OWNER по crash-багу открыт.

## 4. АРХИТЕКТУРА (действующие документы)
| документ | SHA-256 |
|---|---|
| Phase 3a CONTRACT rev 3.4 | `d48760827111a760dc6c111d46b4a11823a7662b10f22bd8f0b1f7f299363f09` |
| Phase 3a ERRATA (APPROVED OWNER) | `62b0ae7ef56b456d3148e2ba6ae2134d82f7475627cd0d051aa70614a33bed76` |
| POST-3A DRIFT REGISTRY | `3458f754a09dbe9d45d938fb76223b19a41c36d6c3b5f24cba0b5064a60361b8` |
| QG F1 v0.2.3 (DRAFT; CEO ACCEPT) | `a147ba972565746fcc394db4ebf28c0dddea087a662f04b0dee36b025b1bac63` |
| QG v0.2.3 OPEN-ITEMS NOTE | `28849703225c3f1dfeb4d7429d5ba8e358bee026bea38a4d6d3bdd6a6941cd41` |
| F1 runtime design v0.2 (OWNER APPROVED) | `0727ae15f700e1b52cb3734485fcb4a77dfbceee99fd50b4f9cfbbe546bb6fec` |
| F1 runtime verify 702_1 (`d61085c4…`, 122 стр.) | `d61085c47f9fe1f4012673f58717752e9881915217eee1d8f2d601fc5ff86c47` |
| F1 runtime recheck 702_1 (`ee1ece5f…`, 66 стр.) | `ee1ece5f161e488b487df5604260d5e0d0bd8c60ecf331e29027e1633d07854a` |
| F1 runtime report 006 v3 (371 стр.) / json | `a5a8cdd36541e3f673460d410bbddb08b0dc6dfbfbc7689a0ef3dd11b8abeacf` / `43150043009760868c2d4d4448249e6a99aae706cb5324c6acbc7ce97bf6a332` |
| F1 runtime cold addendum (62 стр.) / json | `18c8c183a4c93552d8d4298d003926bf6c600b97121048b109bd585380291b2b` / `60e3002dc3d8ba8b84326f9990ba8f7bf25179f0941d9e9ab5648dcb2aa87bf9` |
| 006 A-корпус REPORT / JOURNAL | `68c9d79c2537153356f11bdc30371490696469323437ad774a36df1fa883f1d2` / `09a69686e9887a46dea054de77ee02025eef006914ec9c1ee60ea85788837c0a` |
| 702_1 A-корпус VERIFY (17.12) | `44cb17c4554a258f73e22cbe0065c7f53a6f3c9213a77ab4622b2e1f309090f3` |
| ADJ SCHEMA v1.1 ADDENDUM / CLARIFICATION | `252bdc00e824923e73d8f38b7205638a9426368ed0c98ef7c1746e657a0453b8` / `a82f3a20a40b467abe97…` |
| ADJ-REGISTRY (17.12) | `d5e6dab16b6de81f666e…` |
| CEO REPLY-08 / REPLY-09 (17.12) | `9bc4772a6b773cd07fe269c14369c1b21adeef279a34c3cafe0caaeb4eceb4f8` / `d87f33e6127bc85f959e1a1c76b0fc1b5fa31219103a2506add1616669ce4b9e` |
| HELD-OUT COMMITMENT PLAN (PLAN ONLY) | `115f56e1c2d1c8e06e50…` |
| SYN generator spec | `4dd367a9e89d97bc2d462c3509b55135db8112d22fd6e0a464dd504fd498c5d8` |
| 007-OWNER-DECISIONS 16.12 (§1–23) | `3f346fe20a58741fc106c4b10a0805245229b955aca41be4688e87b03c6a94da` |
| VOICE-FIX contract v2 / v3-ERRATA | `19c6e102…` / `131e9cd4a4358491989cc1dce8cad8b73be21afe21426386392bb5c8514c2b84` |
| D1-capture `g-d1-20261216-006` REPORT | `575cd3f6bfe76a4feca31391ff1ad7b2c20ce680175e9a35aec6b2151428bea4` |
| CHAIN 6 TASK STAGE1–4 | `15e853d1…` · `27ee860f…` · `99eaa4f2…` · `2fa3973d…` |
| CHAIN-f1rt STAGE1–4 | `9ec3d11d…` · `d905ba4d…` · `7beb4493…` · `0044d141…` |
| chain-detector-research STAGE1 / STAGE2 | `a0c6584a2785927d9c1f…` / `18b5ba177629de7bce01…` |

Ключевое: три контура измерять отдельно (offline QG / F1 runtime QG / adjudicated real / held-out); A-корпус — OWNER-ear adjudication (скриншот с тайм-кодом); схема v1.1 — применимая для `octave-case (screenshot-adjudicated, OWNER)` (expected/observed note N/A; `time_end_s=null` ок; `na≡none`; +`OBSERVATION`); порог §7.2 и слои ETALON/OBSERVATION/DIAGNOSIS без изменений; Level 2 PASS — NOT ACCEPTED (нужны S+A+P).

## 5. ЧТО ПОСТРОЕНО / ЗАКРЫТО (16–17.12)
- **Phase 3a:** D1-capture + verify → CEO ACCEPT P0–P3; errata approved; post-3a drift registry.
- **Voice:** fix v3+Z5; runtime PROBE-006 POSTFIX+Z5 CONFIRMED; CEO REPLY-04; эталон OWNER §18.
- **QG F1:** v0.2.3 ACCEPT DRAFT/DESIGN INPUT; open items note.
- **STAB-01:** protocol/run/verify CONFIRMED (граница offline↔F1).
- **SYN (S):** spec + run + verify CONFIRMED (PASS 9 / FAIL 3 / INC 0; findings SYN-01/07/08).
- **F1 runtime known-truth (ЗАКРЫТО):** design v0.2; report v3 + cold addendum; verify d61085c4 → recheck ee1ece5f CONFIRMED; **CEO REPLY-07 ACCEPT·CONFIRMED (scope)**; draft §4 11 PASS / 1 FAIL (SYN-08) → draft FAIL.
- **A-корпус (17.12, ЗАКРЫТО по проходу):** 006 report + journal + 90 png+SHA; 702_1 verify CONFIRMED WITH 1 FINDING (ADJ-45 NEEDS_REVIEW); CEO REPLY-08 ACCEPT · CONFIRMED WITH 1 FINDING, порог A MET, Level 2 PASS NOT ACCEPTED; schema v1.1 addendum + clarification (REPLY-09 ACCEPT · SUFFICIENT IN SCOPE).
- **Held-out:** 702_1 commitment PLAN READY (5-track pool, Q1–Q6; PLAN ONLY); OWNER GO на этап commitment → QG validation.
- **Детектор-ресерч:** scouts A/B/C; chain STAGE1 → STAGE2 (ТРЕБУЕТ ПАТЧА); впереди STAGE3/4.
- **App-crash bug:** зарегистрирован RECON + dumps-list (54 dmp; 12 в окне A-прохода); план захвата (CDP/log/dmp).
- **CEO-канал:** CEO-MIRROR state + `ceo-view` remote `59c974f8…` (stateSha `d4854cff…`, 17.12 14:05), CEO-BRANCH 182 файла, SHA256SUMS `2888590e…` 178 OK; REPLY 01–09 зарегистрированы.
- **007Git:** реформа Git (фазы 0→8), серия снапшотов ceo-view до `59c974f8` (14:10:12), PUSH-GATE-PLAYBOOK; N-9 закрыт; 14 dependabot PR + мелкие ветки на OWNER.
- **Mic-latency #1:** закрыт (PR #105 → main `2206273c`); Phase 2 research read-only.
- **Визуал:** агент создан; Тема №1 `pitch-engine/index.html` `7d22c740…`; **Optimus:** O-01..03 read-only; ждёт 2 видео OWNER.

## 6. ПРАВИЛА (несгораемые)
- **OWNER GO** — только OWNER; **CEO ACCEPT ≠ OWNER GO**; отчёт агента ≠ доказательство; NOT-VERIFIABLE ≠ PASS; «нет файла» → NOT-VERIFIABLE, не реконструировать по памяти.
- Golden #1, contract rev 3.4 (`d4876082…`), сертифицированные артефакты Phase 3a — не переписывать; post-3a drift — только OWNER CONFIRMED + запись в реестре; новый D1-capture — отдельный id.
- **FROZEN официально снят OWNER 16.12** (легаси-рудимент; правки в бывших frozen — только по отдельному решению).
- **Цепочка 001→002→001→009** — READ-ONLY, строго последовательно; 001 ≠ 002 ≠ 009; 002 атакует; 009 судит. Reasoning-агенты последовательно; скауты/operator — можно параллельно. **Субагенты — только 007**. 006/007Git/CEO-MIRROR/Визуал — полноценные агенты.
- Код/конфиги/Git — только по OWNER GO и через operator (MICRO-PACK); push/PR/прод — только 007Git (PUSH-GATE-PLAYBOOK), `ceo-view` — вручную 007Git, `main` не трогать; force-push/массовые операции — нельзя без backup+OWNER.
- SHA-база golden = source tree; served SHA — отдельно (3/13 = D1-база: `upcoming-notes be0da8aa…`, `reference-line-feed 5637a970…`, `useLivePitchFeed b367e54f…`; 10/13 без D1-базы).
- QG: пороги §4 DRAFT (не gate); SYN — offline-путь; PASS SYN-кейса ≠ QG PASS; −6 дБ KNOWN-S-FINDING; 58/1080 report-only; SYN-13 отложен; только Y; Phase 3b не gate; `ensureF1Source` end-to-end в Node NOT-VERIFIABLE.
- **A-корпус:** схема v1.1 — применимая для octave-case (screenshot-adjudicated, OWNER); `expected_note/observed_note` N/A; `time_end_s=null` ок; `na≡none`; +`OBSERVATION`; порог §7.2 и слои ETALON/OBSERVATION/DIAGNOSIS без изменений; скриншоты OWNER не перемещать; `excluded_from_training: true`; близкие окна — кластеры (независимость не заявлять); Level 2 PASS не объявлять (S+A+P); P (pYIN)/S (SYN) с A не смешивать.
- **Детектор-ресерч:** golden #1/rev 3.4/§4 не трогать; E1 — только read JSON; E2/E3/E5/E6/E7/новые SYN-кейсы — только с отдельным GO; правки детектора/дефолтов — отдельным GO; не мешать продуктовый трек (TrackMap/тайм-код/ось/«скученность») с вердиктом детектора; при смене дефолта — bump `F1_ALGORITHM_VERSION` + регресс-тесты.
- **Крэш-баг:** оригиналы `.dmp` не перемещать; Chrome с флагами (`--remote-debugging-port=9222 --enable-logging --v=1 --log-file=…`) — по согласию OWNER; 006 ведёт persistent-лог; код не трогаем до диагноза.
- Буфер: только одно сообщение для OWNER/наружу, кладёт **только 007** (`team-m/tools/clipboard.sh`), сверка байт-в-байт. CEO-пакеты/zips в Downloads — только CEO-MIRROR. Визуал пишет только `team-m/reports/visual/**`. `_h` — внутренний, в буфер не кладётся.
- Мост `opencode-bridge`/`beLive-bridge`: diff перед записью; после рестарта/обновы — скауты/контекст-рефреш (§10), ничего из памяти.

## 7. РЕЕСТРЫ
- `team-m/reports/quality-gate/` — QG F1 v0.2.3 `a147ba97…`; F1 runtime (design, verify/recheck, `f1rt/`, report v3, cold addendum); STAB-01; SYN; **A-корпус:** `acorpus-006-REPORT-FOR-007-2026-12-17.md` (`68c9d79c…`), `acorpus-006-2026-12-16.md` (`09a69686…`), `702_1-A-CORPUS-VERIFY-2026-12-17.md` (`44cb17c4…`), `adjudicated-real/ADJ-REGISTRY.md` (`d5e6dab1…`), `cases/` (96 JSON + SHA256SUMS), ADJ schema v1.1 addendum `252bdc00…` + clarification `a82f3a20…`; `702_1-HELD-OUT-COMMITMENT-PLAN-2026-12-17.md` (`115f56e1…`).
- `team-m/reports/ceo-outputs/` — CEO REPLY 01–09 (`REPLY-08` `9bc4772a…`, `REPLY-09` `d87f33e6…`); `team-m/ceo/` — CEO-MIRROR state (MANIFEST `2938f5d0…`, as_of 14:05; stateSha `d4854cff…`; `CEO-BRANCH/` 182 файла, SHA256SUMS `2888590e…` 178/178 OK, `11-A-CORPUS/`, `12-HELD-OUT/`), `CEO-OUTPUTS/` 01–09.
- `team-m/BUGS/app-crash-2026-12-17/` — `RECON.md` `4ed66fc7…`, `dumps-list.txt` `317b9b22…` (Chrome Crashpad 54 dmp; 12 в окне A-прохода).
- `team-m/reports/research-detector-2026-12-17/scouts/` — SCOUT-A/B/C (`593dbef4…`/`0750db2d…`/`d2b8f463…`); `team-m/reports/chain/2026-12-17/chain-detector-research/` — STAGE1-001 `a0c6584a…`, STAGE2-002 `18b5ba17…`.
- `team-m/reports/007git/` — `CEO-VIEW-FRONT-PUSH-2026-12-16.md` (`efff8302…`, Update 18), `PUSH-GATE-PLAYBOOK-2026-12-15.md`, `BRANCHES-FOR-CEO-INVENTORY`, `CLEANUP-FINAL-REPORT-2026-12-15.md`.
- `team-m/reports/` 16.12: `phase3a-d1-capture-2026-12-16/`, `phase3a-golden-2026-12-15/`, `voice-fix/`, `007-OWNER-DECISIONS-2026-12-16.md` (`3f346fe2…`), `CEO-PING-2026-12-17-1055/1125/1400` (`4a7acd30…`/`3fc97816…`/`b52e0b4d…`), `visual/`, `optimus/`, `mic-latency/`.
- `team-m/REGISTRY.md` (устарел, хвост 30.08 — не SSOT), `team-m/SHARED-REGISTRY.md` (пишут несколько агентов — diff), `team-m/decisions.log` (push 007Git; последний — `59c974f8` 14:10:12, marker d).
- Мост: `/mnt/c/Users/nikit/opencode-bridge/{outbox,inbox,state}`, `/mnt/c/Users/nikit/beLive-bridge/board/006/`. Папки треков: `C:\Users\nikit\Desktop\Референсы\<FTI|ITE|BTH>\` (`_WINDOWS.md` + 90 png).

## 8. ЛЮДИ / ВНЕШНИЕ
- **OWNER Никита** — все GO/финальные решения; 17.12: GO held-out commitment→QG validation (~13:55); сообщил о частых вылетах приложения (логи «не может скинуть»); ждёт ответа по регистрации/захвату crash-бага; открыт вопрос по `ADJ-45` (подпись 1:14) и Q1–Q6 held-out.
- **CEO GPT-11** — REPLY 01–09 (REPLY-08 — A-корпус ACCEPT·CONFIRMED WITH 1 FINDING, порог A MET, Level 2 PASS NOT ACCEPTED; REPLY-09 — v1.1 ACCEPT·SUFFICIENT IN SCOPE, schema-note CLOSED); канал `ceo-view` docs/ceo-view (приватный репо `side-chaine/beLive`), remote `59c974f8…`, stateSha `d4854cff…`; новых GO не выдаёт.
- **006** (эта сессия, `ses_d9689d1edffeLnpOipQwUK5PGF`) — диагностика/runner/захваты/F1 runtime/A-корпус walkthrough/crash-разведка; **007** (`ses_d876b34ffffe6zIkNtu0MUsC5z`) — координация/мост/MACRO-MICRO-PACK/verify; **007Git** — Git/push/PR (`ses_d8659534dffegA86i906gUzFRF`); **CEO-MIRROR** — state/ветка/упаковка (`ses_d873d3413ffe10jT60pOZm10L0`); **702_1** — документы/QG/verify; **702** — исполнитель прохода A-корпуса; **Визуал** — свой агент (`.opencode/agent/visual.md`); **Optimus** — read-only perf; **operator** — субагент-исполнитель; **001/002/009** — субагенты цепочки; скауты (arch/sync/gateway/explore) — субагенты.

## 9. ОТКРЫТО
1. **Крэш-баг (приоритет — по слову OWNER):** ждёт ответов OWNER на 4 вопроса (`RECON.md` §5: как выглядит вылет — Aw Snap/Chrome закрылся/перезагрузка/зависание; когда — простой/проигрывание/после долгой сессии/Full/TrackMap; ок ли запуск Chrome с flags; сколько раз за 16–17.12). Далее: захват (CDP 9222 + chrome_debug.log + новые .dmp), разбор ptype/исключения, обновление RECON → 007 → решение о фиксе (operator по MICRO-PACK).
2. **A-корпус:** ACCEPT·CONFIRMED WITH 1 FINDING; **ADJ-45 (ITE seq 16 / 1:14) — NEEDS_REVIEW** (решение OWNER: подтвердить подпись или оставить); Level 2 PASS — NOT ACCEPTED; схема v1.1+clarification приняты; `_inbox` пуст; скриншоты OWNER не перемещались.
3. **Held-out:** `702_1-HELD-OUT-COMMITMENT-PLAN-2026-12-17.md` PLAN (пул CRA/OSC/PAP/POA/WYU; Q1–Q6) — ждёт ответов OWNER Q1–Q6 и фиксации commitment → отдельный GO на прогон → QG validation.
4. **Детектор-ресерч:** chain STAGE1→STAGE2 (ТРЕБУЕТ ПАТЧА) → STAGE3/4 (001→002→001→009) — ведёт 007; план E1–E7 (E1 read-only; E2-SYN — GO диагностики; E3/E5 — GO; рычаги `preferHarmonicOctave`/dashboard не внедрять; golden/rev3.4/§4 неприкосновенны); выводы STAGE1/2 — гипотезы, не факты.
5. **QG v0.3 / open items:** boundary probes SYN-01 58/1080 report-only; канон inherited + post-silence transient; пороги §4 draft; SYN-13 отложен; Y only; Phase 3b не gate.
6. **Находки детектора (кандидаты в исследования, НЕ автоматически; отдельные GO):** SYN-01 58 Гц / 1080 Гц; SYN-07 sub −6 дБ; SYN-08 26.26¢ + 2 inherited; SYN-09 SNR0 coverage; N-03→N-02→N-01 (legacy/live); A-окна (see 006 report §5).
7. **Optimus:** ждёт 2 видео OWNER (COMPACT+FULL); крупная оптимизация не начата.
8. **007Git-хвосты:** 14 dependabot PR (UI OWNER), мелкие ветки; `ceo-view` = `59c974f8`, `main` не тронут.
9. **Прод:** подготовка пуша на `https://app.mybelive.com/` — после QG/holds и отдельного решения OWNER.
10. **Визуал:** темы Phase 3a, QG F1, «Фазы/решения».
11. **Звук:** единичный эпизод 16.12 15:27 (не воспроизведён, `monitorGain=0` — не крутить gain).
12. **Мик Phase 2:** research read-only (~20 мс; `setSinkId` — выход, не вход; PulseCalibrator/LineUp) — отдельный поток, ждёт GO.

## 10. ДЕНЬГИ
- Astra: один вызов `$0.8231532`, резерв **$1.96** не тронут; повторный whitelist не запускать без новых входных данных.
- Qwen/DeepSeek: подписка OpenCode Go (точные суммы не установлены); free-роут/ moonmath — лимиты исчерпаны 16.12; nvidia/aihubmix не использовались. Точные расходы — **не установлено**.

## 11. СЛЕДУЮЩИЙ ШАГ (сразу после компакции)
1. **Крэш-баг:** собрать ответы OWNER (RECON §5) → если ок, запуск Chrome с `--remote-debugging-port=9222 --enable-logging --v=1 --log-file=C:\Users\nikit\beLive-chrome-debug.log` + persistent CDP-журнал 006 → после вылета новый `.dmp` + лог → разбор `ptype`/exception → запись в RECON → brief 007.
2. **A-корпус / held-out:** ответы OWNER по `ADJ-45` (1:14) и по Q1–Q6 held-out (commitment-протокол) — 702_1; после commitment + отдельного GO — прогон held-out.
3. **Детектор-ресерч:** дождаться STAGE3/4 (007 ведёт); 006 подключается к E1 (read-only классификация SYN JSON) / E2-SYN — только по GO диагностики; ничего не менять в продукте без GO.
4. **007 / CEO-MIRROR / 007Git:** при новых входах — снапшот `ceo-view` (последний `59c974f8…`, stateSha `d4854cff…`) и короткий пинг CEO.
5. После S+A+P+held-out → QG validation (v0.2.3/0.3, draft-пороги); решения по детектору — отдельными GO.
6. Низкий приоритет: Визуал (темы), 007Git-хвосты, подготовка прода.

## 12. САМОПРОВЕРКА
- Живые чтения 2026-12-17 14:09–14:10 MSK: `git rev-parse --abbrev-ref HEAD` = `pitch-solutions-2026-12-10`; `git rev-parse --short HEAD` = `b89ef06`; `git status --porcelain | wc -l` = 465; `git status --porcelain src/ | wc -l` = 82; `git ls-remote origin refs/heads/ceo-view refs/heads/main` = `59c974f82ac2f3c40b59f9cb453fc37e5e3cb261` / `2206273caf3aea8e10beb864e008b6c29aecf48f`; dev = 200, prod = 200; `HANDOFFS` clean (== HEAD).
- `sha256sum` (сверены 14:10): A-корпус report `68c9d79c…` / journal `09a69686…`; verify `44cb17c4…`; ADJ-REGISTRY `d5e6dab1…`; schema v1.1 addendum `252bdc00…` / clarification `a82f3a20…`; held-out plan `115f56e1…`; CEO REPLY-08 `9bc4772a…` / REPLY-09 `d87f33e6…`; CEO-PING 1055 `4a7acd30…` / 1125 `3fc97816…` / 1400 `b52e0b4d…`; scouts A `593dbef4…` / B `0750db2d…` / C `d2b8f463…`; chain STAGE1 `a0c6584a…` / STAGE2 `18b5ba17…`; 007git push report `efff8302…`; CEO-BRANCH SHA256SUMS `2888590e…` (`sha256sum -c` → **178 OK**); stateSha `d4854cff…`; MANIFEST `2938f5d0…`; RECON `4ed66fc7…`, dumps-list `317b9b22…`; SYN `sha256sum -c` → **26/26 OK**; source SHA ключевых файлов (PitchCanvas `6f8ef4a5…`, core `9606ec37…` и др.) совпали с 16.12.
- **НЕ проверено сейчас (NOT-VERIFIABLE):** tsc/vitest/vite build заново (последние — 007git pregate 14:05: tsc 0, vite build ✓, baseline 4 файла/9 тестов красных, 2 307 passed (2 316)); разбор `.dmp` (только факт файлов/времени, `ptype`/exception не разбирались); STAGE3/4 chain-detector-research (файлов на 14:10 не видел); ответы OWNER по crash/ADJ-45/Q1–Q6; полный diff 465 dirty-файлов; точные суммы расходов; live-mic/seek/resize/перф; состояние сессий 006/007/702/702_1 после записи.
— 006, 2026-12-17 14:10 MSK
