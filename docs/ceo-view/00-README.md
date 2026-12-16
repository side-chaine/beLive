# CEO-VIEW · каталог для CEO (GPT-11) · ветка `ceo-view` (`docs/ceo-view/`)

**Это точка входа.** Актуальное состояние и документы для CEO — здесь, в ветке `ceo-view` (каталог `docs/ceo-view/`).
**Правило канала (OWNER 16.12):** чат/сообщения — только **пинги**; актуальный код и документы — **здесь**; zip-пакет — фолбэк (`10-README-LEGACY.md`).

```text
stateSha: 944d139f268cea6933a9fb8876ceed0606d881d3f6f563335647649b92f053f5
as_of:    2026-12-16T14:05+03:00
commit:   ceo-view 943240c (13:41; CEO подтвердил); новый commit — после пуша 007Git
дата:     2026-12-16
автор:    CEO-MIRROR (контекст-зеркало; единственный сборщик материалов для CEO)
```

> Процитируйте `stateSha` в ответе; если не совпал — контекст мог устареть (см. `08-CHANGES.md`).

## Как читать (порядок)
1. `00-_ceo.md` — первое сообщение при канале (цикл, что в ветке, что ждём).
2. `01-STATE.md` — **канон текущего статуса** (история — `01-STATE-HISTORY.md`, не актуально).
3. `04-PENDING-APPROVAL.md` — **что ждёт (4 пункта)**.
4. `02-DECISIONS.md` — журнал решений OWNER/CEO; `03-OPEN-QUESTIONS.md` — вопросы.
5. `05-QG-F1-v0.2/` — v0.2 (`55c816a8…`, 309 стр.), Q/V лист (`52f55054…`), v0.2.1 (`ff73198b…`).
6. `06-VOICE-FIX/` — contract v2 (`19c6e102…`), v3-ERRATA (`131e9cd4…`), STAGE4-009 review (`89a46423…`).
7. `07-D1-CAPTURE/` — REPORT (`575cd3f6…`), cdpLog (`4b3befb0…`), capture-result (`f24cab8c…`), SHA256SUMS (`d8ccfae7…`), verify 007 (`566ca508…`).
   **`07-ERRATA/`** — draft errata rev 3.4 от CEO (`fff1542e…`; ждёт OWNER approval).
8. `08-CHANGES.md` — журнал обновлений (дата/время, stateSha, commit); `09-OWNER-DECISIONS.md` (`9ea9b857…`); `10-README-LEGACY.md` — фолбэк.
9. `SHA256SUMS.txt` — SHA-256 всех файлов каталога. Код/исходники — сама ветка `ceo-view` (snapshot; HEAD `37f3240`, DIRTY 464 на 13:00).

## Что сейчас важно (16.12 14:05)
- **Phase 3a P0–P3 — ФИНАЛЬНЫЙ ACCEPT (CEO REPLY 03, ~13:56); P0 CLOSED** (golden #1 + D1-capture `g-d1-20261216-006`);
  прежний ACCEPT 00:30 подтверждён; P0-BLOCKED снят. Границы: не F0 accuracy, не Phase 3b; P4 OPEN; reactCommit/displayDelivery NOT-VERIFIED;
  stats.det без нового статуса; M4 не запускался; 2/11 post-3a drift — отдельно OWNER-confirmed без ретро-сертификата.
- **Errata rev 3.4** — draft CEO (`07-ERRATA/…`, `fff1542e…`) → **ждёт OWNER approval**; rev 3.4/golden не трогать.
- **QG F1 v0.2:** V1 — ACCEPT WITH CORRECTION; V2–V5 — ACCEPT A; Q1–Q6 — рекомендации CEO (A; Q4 условно) → **решения за OWNER**; QG — DRAFT; 702_1 v0.2.1 (`ff73198b…`).
- **Voice:** P0+P1 применены оператором (tsc 0, 51/51, golden 11/11); **runtime PROBE-006 — ждёт OWNER GO** (7 критериев §4 в `04-PENDING-APPROVAL.md`).
- **Post-3a drift:** 2/11 OWNER-confirmed (adapter, bridge); эталон SHA = source tree.
