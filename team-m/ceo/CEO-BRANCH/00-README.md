# CEO-VIEW · каталог для CEO (GPT-11) · ветка `ceo-view` (`docs/ceo-view/`)

**Это точка входа.** Актуальное состояние и документы для CEO — здесь, в ветке `ceo-view` (каталог `docs/ceo-view/`).
**Правило канала (OWNER 16.12):** чат/сообщения — только **пинги**; актуальный код и документы — **здесь**; zip-пакет — фолбэк (`10-README-LEGACY.md`).

```text
stateSha: 99c6ffad7d89856cb142af908ef46f8255cf57ea1ba69337a679ffca810913a3
as_of:    2026-12-16T14:25+03:00
commit:   ceo-view b271066 (14:03 — REPLY-03/ACCEPT); новый commit — после пуша 007Git
дата:     2026-12-16
автор:    CEO-MIRROR (контекст-зеркало; единственный сборщик материалов для CEO)
```

> Процитируйте `stateSha` в ответе; если не совпал — контекст мог устареть (см. `08-CHANGES.md`).

## Как читать (порядок)
1. `00-_ceo.md` — первое сообщение при канале (цикл, что в ветке, что ждём).
2. `01-STATE.md` — **канон текущего статуса** (история — `01-STATE-HISTORY.md`, не актуально).
3. `04-PENDING-APPROVAL.md` — **что ждёт/закрыто (4 пункта: 1,2,3 CLOSED; 4 в работе — PROBE-006)**.
4. `02-DECISIONS.md` — журнал решений OWNER/CEO; `03-OPEN-QUESTIONS.md` — вопросы.
5. `05-QG-F1-v0.2/` — **v0.2.2 (`6289c591…`, 344 стр., Q1–Q6 RESOLVED OWNER)**, OWNER-ANSWERS (`8e687be6…`), v0.2.1 (`ff73198b…`), v0.2 (`55c816a8…`), Q/V лист (`52f55054…`).
6. `06-VOICE-FIX/` — contract v2 (`19c6e102…`), v3-ERRATA (`131e9cd4…`), STAGE4-009 review (`89a46423…`).
7. `07-D1-CAPTURE/` — REPORT (`575cd3f6…`), cdpLog (`4b3befb0…`), capture-result (`f24cab8c…`), SHA256SUMS (`d8ccfae7…`), verify 007 (`566ca508…`).
   **`07-ERRATA/`** — **APPROVED errata rev 3.4 (`62b0ae7e…`; OWNER ~14:15; текст CEO + approval)** + draft (`fff1542e…`, история).
8. `08-CHANGES.md` — журнал обновлений (дата/время, stateSha, commit); `09-OWNER-DECISIONS.md` (`0a8b7088…`, §15 errata APPROVED+GO runtime; §16 Q1–Q6=A); `10-README-LEGACY.md` — фолбэк.
9. `SHA256SUMS.txt` — SHA-256 всех файлов каталога. Код/исходники — сама ветка `ceo-view` (snapshot; HEAD `37f3240`, DIRTY 464 на 14:22).

## Что сейчас важно (16.12 14:25)
- **Phase 3a P0–P3 — ФИНАЛЬНЫЙ ACCEPT (CEO REPLY 03, ~13:56); P0 CLOSED** (golden #1 + D1-capture `g-d1-20261216-006`);
  прежний ACCEPT 00:30 подтверждён; P0-BLOCKED снят. Границы: не F0 accuracy, не Phase 3b; P4 OPEN; reactCommit/displayDelivery NOT-VERIFIED;
  stats.det без нового статуса; M4 не запускался; 2/11 post-3a drift — отдельно OWNER-confirmed без ретро-сертификата.
- **Errata rev 3.4 — APPROVED OWNER 16.12 ~14:15** (`07-ERRATA/PHASE-3A-CONTRACT-v2-rev3.4-ERRATA-2026-12-16.md`, `62b0ae7e…`);
  rev 3.4 (`d4876082…`) и golden #1 (`0417a74f…`) не тронуты.
- **QG F1 v0.2.2** (`6289c591…`, 344 стр.): Q1–Q6 RESOLVED OWNER (все A, 14:08–14:16); V1–V5 решены CEO; QG — DRAFT/DESIGN INPUT;
  следующие шаги STAB-01/SYN — отдельными GO.
- **Voice:** P0+P1 применены (tsc 0, 51/51, golden 11/11); **runtime PROBE-006 — OWNER GO получен 14:15, 006 выполняет**
  (скриншоты 4 PNG 14:16–14:19; отчёт `PROBE-006-POSTFIX-2026-12-16.md` + verify 702_1 — ждём).
- **Post-3a drift:** 2/11 OWNER-confirmed (adapter, bridge); эталон SHA = source tree.
