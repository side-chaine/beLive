# CEO-VIEW · каталог для CEO (GPT-11) · ветка `ceo-view` (`docs/ceo-view/`)

**Это точка входа.** Актуальное состояние и документы для CEO — здесь, в ветке `ceo-view` (каталог `docs/ceo-view/`).
**Правило канала (OWNER 16.12):** чат/сообщения — только **пинги**; актуальный код и документы — **здесь**; zip-пакет — фолбэк (`10-README-LEGACY.md`).

```text
stateSha: 803a3710120f45a53824f1a364eb05758cc345a36d320a902936798829195a04
as_of:    2026-12-16T20:15+03:00
commit:   ceo-view a6a30a2f (19:14 — REPLY-06 registered, QG v0.2.3 ACCEPT draft); новый commit — после пуша 007Git
дата:     2026-12-16
автор:    CEO-MIRROR (контекст-зеркало; единственный сборщик материалов для CEO)
```

> Процитируйте `stateSha` в ответе; если не совпал — контекст мог устареть (см. `08-CHANGES.md`).

## Как читать (порядок)
1. `00-_ceo.md` — первое сообщение при канале (цикл, что в ветке, что ждём).
2. `01-STATE.md` — **канон текущего статуса** (история — `01-STATE-HISTORY.md`, не актуально).
3. `04-PENDING-APPROVAL.md` — **все 4 CLOSED (приняты CEO REPLY 04), новых пунктов на CEO нет** + «QG validation»: STAB-01 DONE + ACCEPT CEO; SYN DONE CONFIRMED; **QG v0.2.3 — CEO ACCEPT как DRAFT (REPLY 06), §2.1/§12 ACCEPT**; A — OWNER окна; held-out позже; F1 runtime validation — design only (8 рекомендаций CEO + 3 уточнения).
4. `02-DECISIONS.md` — журнал решений OWNER/CEO; `03-OPEN-QUESTIONS.md` — вопросы (Q1…Q18; Q18 — QG validation).
5. `05-QG-F1-v0.2/` — **v0.2.3 (`a147ba97…`, DRAFT; CEO ACCEPT as DRAFT)**; OPEN-ITEMS NOTE (`28849703…`); v0.2/v0.2.1/v0.2.2 — история; OWNER-ANSWERS, Q/V; STAB-01 (`stab01/`); SYN (verify `5f88e44a…`, `syn/`); «Контуры» addendum `5e73301c…`; **F1 runtime design v0.2 `0727ae15…`** (v1 `c7ed3074…` — история); **`f1rt/`** (006 report md/json + скрипты + out/); **`chain-f1rt/`** (STAGE1–4).
6. `06-VOICE-FIX/` — contract v2 (`19c6e102…`), v3-ERRATA (`131e9cd4…`), STAGE4-009 review (`89a46423…`); **runtime: verify-Z5 `702_1-PROBE-006-POSTFIX-VERIFY-Z5-2026-12-16.md` (`002c9f5a…`, CONFIRMED)**, 006 Z5 `PROBE-006-POSTFIX-Z5-2026-12-16.md`/`.json` (`83aef027…`/`fe0b0419…`), postfix `PROBE-006-POSTFIX-2026-12-16.md`/`.json` (`84db2093…`/`94e30d8a…`), PRE-Z5 verify `702_1-PROBE-006-POSTFIX-VERIFY-2026-12-16.md` (`6596a9f8…`, PARTIAL — история).
7. `07-D1-CAPTURE/` — REPORT (`575cd3f6…`), cdpLog (`4b3befb0…`), capture-result (`f24cab8c…`), SHA256SUMS (`d8ccfae7…`), verify 007 (`566ca508…`).
   **`07-ERRATA/`** — **APPROVED errata rev 3.4 (`62b0ae7e…`; OWNER ~14:15; текст CEO + approval)** + draft (`fff1542e…`, история).
8. `08-CHANGES.md` — журнал обновлений (дата/время, stateSha, commit); `09-OWNER-DECISIONS.md` (`1892d446…`, §1–20; §15 errata+GO runtime; §16 Q1–Q6=A; §17 GO Z5; §18 эталон вида Voice-линии; §19 GO пуш/STAB-01/SYN spec; §20 SYN GO + метки + видео); `10-README-LEGACY.md` — фолбэк.
9. `SHA256SUMS.txt` — SHA-256 всех файлов каталога. Код/исходники — сама ветка `ceo-view` (snapshot; HEAD `37f3240`, DIRTY 465 / `src/` 82 на 17:38).

## Что сейчас важно (16.12 20:15)
- **OWNER §22–23 (~19:50, `3f346fe2…`):** «GO на все!» — design v0.2 (`0727ae15…`) APPROVED + рекомендации CEO 1–8; OPEN-ITEMS NOTE (`28849703…`) принята; **GO: запуск F1 runtime known-truth validation** (006; verify 702_1); субагенты/цепочка/operator — только 007, 702_1 — доки/QG/verify.
- **F1 runtime known-truth validation — прогон + canonical rerun ВЫПОЛНЕНЫ; ждёт verify 702_1 (числа provisional):** 006 report `f1rt/006-F1-RUNTIME-REPORT-2026-12-16.md` (`81b5da33…`)/`.json` (`7e42bd93…`), runId `20261216b`; **PASS 11 / FAIL 1** (SYN-08: first voiced 26.26 ¢ > 25 на 5-м повторе + inherited 2/117) → **общий draft FAIL — DRAFT/measurement, не gate/QG PASS**; −6 дБ KNOWN-S-FINDING не причина; 58/1080 report-only; SYN-13/X нет; Phase 3b не gate; провенанс: scriptSha==файл, tree 37f3240/465/src 82→82, ms.raw>0 12/12, stabilizeHits 1 12/12, wavSha==manifest, R1≡R0 12/12, served 3/13=D1-база. **Цепочка 001→002→001→009:** `9ec3d11d…` CONFIRM / `d905ba4d…` ТРЕБУЕТ ПАТЧА / `7beb4493…` CONFIRM WITH CONDITIONS / `0044d141…` ОТЛОЖЕНО, PASS с условиями (rerun закрыл условия 001–003).
- **CEO REPLY 06 (~19:10, `6f461d2e…`, 116 стр.):** **QG F1 v0.2.3 — ACCEPT как DRAFT/DESIGN INPUT**; **§2.1 «Контуры» — ACCEPT без замечаний**; **§12 — ACCEPT + уточнения** (SYN-01 58/1080 report-only; inherited def + первые 2 кадра post-silence transient отдельно; F1 runtime — отдельный контур/вердикт/артефакты; A → held-out commitment → QG validation); **F1 runtime design: 8 рекомендаций CEO** (R1 основной/R0 контроль; пороги §4 draft; 58/1080 report-only; −6 dB KNOWN-S-FINDING не блокирующий PASS; inherited def; SYN-13 не добавлять; только Y; не gate Phase 3b) **+ 3 технических уточнения в след. ред. (702_1)** (изоляция R1; знаменатели F-M1–F-M7; R0/R1 одинаковый raw input; отдельно SHA исходных/served-модулей); новых GO нет; **HEAD исправлен = `11c7c0be`**.
- **QG F1 v0.2.3 (DRAFT) — `a147ba97…`, 402 стр., 66 669 B (16.12 ~18:50; сверено 007):** §2.1 «Контуры» (addendum `5e73301c…`, 8 условий; offline golden-метрики ≠ свидетельство точности F1 runtime); §7.4 SYN offline baseline (PASS 9/FAIL 3/INC 0; findings SYN-01/07/08/06/09/11); §12 open для v0.3 (boundary probes 58/1080 Гц, inherited def, F1 runtime design only + 8 вопросов, A + held-out). Пороги/канон V3/margins/Q/V **не менялись**; Q1–Q6 OWNER A; V1–V5 CEO; v0.2.2 — история; **DRAFT/DESIGN INPUT (не gate)**; LP-path и ссылка REPLY-03 (`c274e797…`) исправлены; ждёт review OWNER/CEO (по желанию; не блокирует).
- **SYN (S-source, offline-путь) — DONE, CONFIRMED 702_1 18:28:** verify `5f88e44a…` (95 стр.), 006 report `6ba3387f…`/`14fdb240…`; **PASS 9 / FAIL 3 / INC 0**; независимый пересчёт совпал; **FAIL-ы валидны, S-findings о детекторе:** SYN-01 (58 Гц 0 % voiced; 1080 Гц −1199.9 ¢ — вне диапазона [65.04, 1066.67] Гц, `upcoming-notes.ts:220-223`; 12 тонов ≤0.382 ¢), SYN-07 (субгармоника −6 дБ → октава вниз, 220/311 Гц; −12 дБ точно), SYN-08 (first voiced 26.261 ¢ > 25 на 5-м повторе + 2 inherited; хвост 2048; L 0.0); SYN-06 2×n=1; пороги Q2-A не меняем; errata: `out/capture-run.json` факт `815a401a…` (в MD 007 — опечатка `54c2a6ee…`); **SYN PASS ≠ QG PASS; не F1 runtime.**
- **«Контуры» addendum `5e73301c…` (50 стр.)** → QG v0.2.3 (v0.2.2 не переписывается); **F1 runtime known-truth validation — DESIGN ONLY** `c7ed3074…` (88 стр., 8 открытых вопросов §7, не запуск).
- **OWNER §21 (~18:45, `3b2cb587…`) «ок, фиксируй и Go дальше»:** SYN verify принят; **GO QG v0.2.3 draft (702_1)**; приоритет: **A-корпус (окна OWNER) → held-out → QG validation**; SYN-находки — отдельными GO; Optimus — видео OWNER.
- **Phase 3a P0–P3 — ФИНАЛЬНЫЙ ACCEPT (CEO REPLY 03, ~13:56); P0 CLOSED** (golden #1 + D1-capture `g-d1-20261216-006`);
  прежний ACCEPT 00:30 подтверждён; P0-BLOCKED снят. Границы: не F0 accuracy, не Phase 3b; P4 OPEN; reactCommit/displayDelivery NOT-VERIFIED;
  stats.det без нового статуса; M4 не запускался; 2/11 post-3a drift — отдельно OWNER-confirmed без ретро-сертификата.
- **Errata rev 3.4 — APPROVED OWNER 16.12 ~14:15** (`07-ERRATA/PHASE-3A-CONTRACT-v2-rev3.4-ERRATA-2026-12-16.md`, `62b0ae7e…`);
  rev 3.4 (`d4876082…`) и golden #1 (`0417a74f…`) не тронуты.
- **QG F1 v0.2.2** (`6289c591…`): Q1–Q6 OWNER A, V1–V5 CEO; QG — DRAFT/DESIGN INPUT. **QG validation:** **STAB-01 DONE CONFIRMED 702_1 17:32** (`23ed4ded…`, 93 стр.; 006 report `34803895…`/`691bbe5d…`, 16:52; независимый пересчёт совпал: agree 98.69 %, median 19.01 ¢, p95 665.32 ¢, octave-like 245 ↑137/↓108, segments 927/notes 408; находки: F1 runtime ≠ offline med7nc, `stabilizeFrames` не идемпотентна 441/141 — в call-graph однократно, 6 окон OWNER stabilize не чинит, `ensureF1Source` end-to-end Node NOT-VERIFIABLE; не accuracy/QG PASS/P4); **SYN IN PROGRESS — OWNER GO §20** (spec `4dd367a9…` принята; 006, локально `quality-gate/syn/`, seed 20261216, 48k float32 WAV + truth JSON); **A — OWNER собирает октавные метки** (3 трека: From the Inside, In The End, Breaking the Habit → 702_1 оформит A); **held-out — позже**; очередь: SYN отчёт → verify 702_1 → A → held-out → QG validation → N.
- **Voice runtime (постфикс+Z5) — CONFIRMED (702_1 verify-Z5 `002c9f5a…`, 16:04; 006 Z5 `83aef027…`, 15:55); принято CEO REPLY 04; OWNER §18 (16:30): эталон вида = линия-контур, дизайн-изменения не требуются:**
  ядро подтверждено (whole@56.46 583/583, cols 544, links 333, false 0; whole@0 now=0/1313/583, orangePx 1720; compact 5 кирпичей/кадр, orangePx 2054; split, dense-gap 2 сегмента crossGap 0, фикстуры a–d);
  **Z5 закрыт**: voice-кирпичи в whole не рисуются (`voiceBricksPainted=0`, monkeypatch `fill`), measure-проход сохранён; PRE-Z5 verify `6596a9f8…` PARTIAL — история.
  Оговорки: Z1/Z2/Z3 minor; live-mic/seek/resize/perf/pixel-alpha NOT-VERIFIABLE; F1 accuracy — отдельно.
- **CEO REPLY 04 (~16:20, `f6dd2d53…`):** snapshot `3f6a6733` (stateSha `b9b55aee…`) принят; Voice runtime CONFIRMED в заявленном объёме; PENDING 1–4 CLOSED приняты; Phase 3a без изменений; новых требований/GO нет. Замечания: monkeypatch `fill` — проверенный рендер-путь (не «никакой код»); Voice-критерии — проверяемый контракт; live-mic/seek/resize/perf/pixel-alpha — NOT-VERIFIED.
- **Post-3a drift:** 2/11 OWNER-confirmed (adapter, bridge); эталон SHA = source tree.
