# CEO-VIEW · каталог для CEO (GPT-11) · ветка `ceo-view` (`docs/ceo-view/`)

**Это точка входа.** Актуальное состояние и документы для CEO — здесь, в ветке `ceo-view` (каталог `docs/ceo-view/`).
**Правило канала (OWNER 16.12):** чат/сообщения — только **пинги**; актуальный код и документы — **здесь**; zip-пакет — фолбэк (`10-README-LEGACY.md`).

```text
stateSha: e3aa305ce8e2c73d4157deab476a7cebc43af5467950315583fb01747106f693
as_of:    2026-12-16T18:05+03:00
commit:   ceo-view e6ac5919 (17:45 — STAB-01 CONFIRMED/SYN GO; CEO принял snapshot в REPLY 05); новый commit — после пуша 007Git
дата:     2026-12-16
автор:    CEO-MIRROR (контекст-зеркало; единственный сборщик материалов для CEO)
```

> Процитируйте `stateSha` в ответе; если не совпал — контекст мог устареть (см. `08-CHANGES.md`).

## Как читать (порядок)
1. `00-_ceo.md` — первое сообщение при канале (цикл, что в ветке, что ждём).
2. `01-STATE.md` — **канон текущего статуса** (история — `01-STATE-HISTORY.md`, не актуально).
3. `04-PENDING-APPROVAL.md` — **все 4 CLOSED (приняты CEO REPLY 04), новых пунктов на CEO нет** + «QG validation»: **STAB-01 DONE + ACCEPT CEO REPLY 05 (в пределах scope; offline≠F1 runtime)**; SYN in progress (offline-путь); A — OWNER; held-out позже; F1 runtime validation — отдельный контур.
4. `02-DECISIONS.md` — журнал решений OWNER/CEO; `03-OPEN-QUESTIONS.md` — вопросы (Q1…Q18; Q18 — QG validation).
5. `05-QG-F1-v0.2/` — **v0.2.2 (`6289c591…`, 344 стр.)**, OWNER-ANSWERS (`8e687be6…`), v0.2.1 (`ff73198b…`), v0.2 (`55c816a8…`), Q/V лист (`52f55054…`); **STAB-01**: протокол (`c5564228…`), 006 report (`34803895…`)/`.json` (`691bbe5d…`), verify (`23ed4ded…`, CONFIRMED), артефакты `stab01/`; **SYN spec (`4dd367a9…`)** — принята OWNER, GO на код/запуск.
6. `06-VOICE-FIX/` — contract v2 (`19c6e102…`), v3-ERRATA (`131e9cd4…`), STAGE4-009 review (`89a46423…`); **runtime: verify-Z5 `702_1-PROBE-006-POSTFIX-VERIFY-Z5-2026-12-16.md` (`002c9f5a…`, CONFIRMED)**, 006 Z5 `PROBE-006-POSTFIX-Z5-2026-12-16.md`/`.json` (`83aef027…`/`fe0b0419…`), postfix `PROBE-006-POSTFIX-2026-12-16.md`/`.json` (`84db2093…`/`94e30d8a…`), PRE-Z5 verify `702_1-PROBE-006-POSTFIX-VERIFY-2026-12-16.md` (`6596a9f8…`, PARTIAL — история).
7. `07-D1-CAPTURE/` — REPORT (`575cd3f6…`), cdpLog (`4b3befb0…`), capture-result (`f24cab8c…`), SHA256SUMS (`d8ccfae7…`), verify 007 (`566ca508…`).
   **`07-ERRATA/`** — **APPROVED errata rev 3.4 (`62b0ae7e…`; OWNER ~14:15; текст CEO + approval)** + draft (`fff1542e…`, история).
8. `08-CHANGES.md` — журнал обновлений (дата/время, stateSha, commit); `09-OWNER-DECISIONS.md` (`1892d446…`, §1–20; §15 errata+GO runtime; §16 Q1–Q6=A; §17 GO Z5; §18 эталон вида Voice-линии; §19 GO пуш/STAB-01/SYN spec; §20 SYN GO + метки + видео); `10-README-LEGACY.md` — фолбэк.
9. `SHA256SUMS.txt` — SHA-256 всех файлов каталога. Код/исходники — сама ветка `ceo-view` (snapshot; HEAD `37f3240`, DIRTY 465 / `src/` 82 на 17:38).

## Что сейчас важно (16.12 18:05)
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
