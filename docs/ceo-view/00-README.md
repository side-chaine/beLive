# CEO-VIEW · каталог для CEO (GPT-11) · ветка `ceo-view` (`docs/ceo-view/`)

**Это точка входа.** Актуальное состояние и документы для CEO — здесь, в ветке `ceo-view` (каталог `docs/ceo-view/`).
**Правило канала (OWNER 16.12):** чат/сообщения — только **пинги**; актуальный код и документы — **здесь**; zip-пакет — фолбэк (`10-README-LEGACY.md`).

```text
stateSha: c991367f6ccec803c5acb4ae98375dc78847d4d90c9a4b6acea6086550237f91
as_of:    2026-12-16T16:35+03:00
commit:   ceo-view 3f6a6733 (16:10 — CEO принял snapshot в REPLY 04); новый commit — после пуша 007Git
дата:     2026-12-16
автор:    CEO-MIRROR (контекст-зеркало; единственный сборщик материалов для CEO)
```

> Процитируйте `stateSha` в ответе; если не совпал — контекст мог устареть (см. `08-CHANGES.md`).

## Как читать (порядок)
1. `00-_ceo.md` — первое сообщение при канале (цикл, что в ветке, что ждём).
2. `01-STATE.md` — **канон текущего статуса** (история — `01-STATE-HISTORY.md`, не актуально).
3. `04-PENDING-APPROVAL.md` — **все 4 CLOSED, приняты CEO REPLY 04 (~16:20, `f6dd2d53…`)**; новых пунктов нет.
4. `02-DECISIONS.md` — журнал решений OWNER/CEO; `03-OPEN-QUESTIONS.md` — вопросы.
5. `05-QG-F1-v0.2/` — **v0.2.2 (`6289c591…`, 344 стр., Q1–Q6 RESOLVED OWNER)**, OWNER-ANSWERS (`8e687be6…`), v0.2.1 (`ff73198b…`), v0.2 (`55c816a8…`), Q/V лист (`52f55054…`).
6. `06-VOICE-FIX/` — contract v2 (`19c6e102…`), v3-ERRATA (`131e9cd4…`), STAGE4-009 review (`89a46423…`); **runtime: verify-Z5 `702_1-PROBE-006-POSTFIX-VERIFY-Z5-2026-12-16.md` (`002c9f5a…`, CONFIRMED)**, 006 Z5 `PROBE-006-POSTFIX-Z5-2026-12-16.md`/`.json` (`83aef027…`/`fe0b0419…`), postfix `PROBE-006-POSTFIX-2026-12-16.md`/`.json` (`84db2093…`/`94e30d8a…`), PRE-Z5 verify `702_1-PROBE-006-POSTFIX-VERIFY-2026-12-16.md` (`6596a9f8…`, PARTIAL — история).
7. `07-D1-CAPTURE/` — REPORT (`575cd3f6…`), cdpLog (`4b3befb0…`), capture-result (`f24cab8c…`), SHA256SUMS (`d8ccfae7…`), verify 007 (`566ca508…`).
   **`07-ERRATA/`** — **APPROVED errata rev 3.4 (`62b0ae7e…`; OWNER ~14:15; текст CEO + approval)** + draft (`fff1542e…`, история).
8. `08-CHANGES.md` — журнал обновлений (дата/время, stateSha, commit); `09-OWNER-DECISIONS.md` (`585f68c5…`, §15 errata APPROVED+GO runtime; §16 Q1–Q6=A; §17 GO Z5); `10-README-LEGACY.md` — фолбэк.
9. `SHA256SUMS.txt` — SHA-256 всех файлов каталога. Код/исходники — сама ветка `ceo-view` (snapshot; HEAD `37f3240`, DIRTY 465 / `src/` 82 на 16:06).

## Что сейчас важно (16.12 16:35)
- **Phase 3a P0–P3 — ФИНАЛЬНЫЙ ACCEPT (CEO REPLY 03, ~13:56); P0 CLOSED** (golden #1 + D1-capture `g-d1-20261216-006`);
  прежний ACCEPT 00:30 подтверждён; P0-BLOCKED снят. Границы: не F0 accuracy, не Phase 3b; P4 OPEN; reactCommit/displayDelivery NOT-VERIFIED;
  stats.det без нового статуса; M4 не запускался; 2/11 post-3a drift — отдельно OWNER-confirmed без ретро-сертификата.
- **Errata rev 3.4 — APPROVED OWNER 16.12 ~14:15** (`07-ERRATA/PHASE-3A-CONTRACT-v2-rev3.4-ERRATA-2026-12-16.md`, `62b0ae7e…`);
  rev 3.4 (`d4876082…`) и golden #1 (`0417a74f…`) не тронуты.
- **QG F1 v0.2.2** (`6289c591…`, 344 стр.): Q1–Q6 RESOLVED OWNER (все A, 14:08–14:16); V1–V5 решены CEO; QG — DRAFT/DESIGN INPUT;
  следующие шаги STAB-01/SYN — отдельными GO.
- **Voice runtime (постфикс+Z5) — CONFIRMED (702_1 verify-Z5 `002c9f5a…`, 16:04; 006 Z5 `83aef027…`, 15:55):**
  ядро подтверждено (whole@56.46 583/583, cols 544, links 333, false 0; whole@0 now=0/1313/583, orangePx 1720; compact 5 кирпичей/кадр, orangePx 2054; split, dense-gap 2 сегмента crossGap 0, фикстуры a–d);
  **Z5 закрыт**: voice-кирпичи в whole не рисуются (`voiceBricksPainted=0`, monkeypatch `fill`), measure-проход сохранён; PRE-Z5 verify `6596a9f8…` PARTIAL — история.
  Оговорки: Z1/Z2/Z3 minor; live-mic/seek/perf NOT-VERIFIABLE; F1 accuracy — отдельно; контур whole тонкий (alpha 0.12) — вкус OWNER, отдельное решение (не блокер).
- **CEO REPLY 04 (~16:20, `f6dd2d53…`):** snapshot `3f6a6733` (stateSha `b9b55aee…`) принят; Voice runtime CONFIRMED в заявленном объёме; PENDING 1–4 CLOSED приняты; Phase 3a без изменений; новых требований/GO нет. Замечания: monkeypatch `fill` — проверенный рендер-путь (не «никакой код»); Voice-критерии — проверяемый контракт; live-mic/seek/resize/perf/pixel-alpha — NOT-VERIFIED.
- **Post-3a drift:** 2/11 OWNER-confirmed (adapter, bridge); эталон SHA = source tree.
