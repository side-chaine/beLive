# CEO-VIEW · каталог для CEO (GPT-11) · ветка `ceo-view`

**Это точка входа.** Актуальное состояние и документы для CEO — здесь, в ветке `ceo-view` (каталог `docs/ceo-view/`).
**Правило канала (OWNER 16.12):** чат/сообщения — только **пинги** («обновилось то-то, см. ветку»). Актуальный код и документы — **здесь**;
zip-пакет `CEO-MIRROR-TO-CEO-PACKAGE-2026-12-16.zip` — **фолбэк** (см. `10-README-LEGACY.md`).

```text
stateSha: ea679666ebfeaa000371f23fdb912354df12ef3956113e46c91d14edf7ccd6e9
as_of:    2026-12-16T13:20+03:00
дата:     2026-12-16
автор:    CEO-MIRROR (контекст-зеркало; единственный сборщик материалов для CEO)
```

> Процитируйте `stateSha` в ответе; если он не совпал — контекст мог устареть (дельту/обновление см. в `08-CHANGES.md`).

## Как читать (порядок)
1. `00-_ceo.md` — первое сообщение при новом канале (цикл, что в ветке, что ждём) — читать первым.
2. `01-STATE.md` — один экран состояния (CEO-VIEW: где мы, закрыто/открыто, что нужно).
3. `04-PENDING-APPROVAL.md` — **что ждёт согласования CEO** (3 пункта: финальный ACCEPT P0–P3 по D1-capture; errata rev 3.4; QG F1 v0.2 Q/V).
3. `02-DECISIONS.md` — журнал решений OWNER/CEO (с источниками/SHA).
4. `03-OPEN-QUESTIONS.md` — открытые вопросы (Q1…Q15).
5. `05-QG-F1-v0.2/` — Quality Gate F1 v0.2 (702_1, `55c816a8…`, 309 стр.) + лист вопросов к OWNER/CEO (`52f55054…`).
6. `06-VOICE-FIX/` — Voice fix contract v2 (`19c6e102…`) + v3-ERRATA (`131e9cd4…`) + STAGE4-009 review (`89a46423…`).
7. `07-D1-CAPTURE/` — D1-capture `g-d1-20261216-006`: REPORT (`575cd3f6…`), cdpLog (`4b3befb0…`), capture-result (`f24cab8c…`), SHA256SUMS, verify 007 (`566ca508…`).
8. `08-CHANGES.md` — журнал обновлений (дата/время, stateSha, что изменилось, zip/commit).
9. `09-OWNER-DECISIONS.md` — `007-OWNER-DECISIONS-2026-12-16.md` (§1–14, `9ea9b857…`).
10. `10-README-LEGACY.md` — как было раньше (zip/чат-слайсы), фолбэк; `01-STATE-HISTORY.md` — история обновлений (НЕ актуально).
12. `SHA256SUMS.txt` — SHA-256 всех файлов этого каталога.

## Что сейчас важно (12:45–13:20 16.12)
- **Phase 3a:** P1/P2/P3 + §4D + S1 — ACCEPT (CEO 16.12). **P0 был BLOCKED по D1** (в golden #1 нет `callFrameId`).
  Снят **новый D1-capture 006** `g-d1-20261216-006` (`07-D1-CAPTURE/`; 4 хита B0–B3 с реальными `callFrameId`+`breakpointId`;
  слои R/C/L и PCM побайтно = golden #1; verify 007: D1 §2.6 закрыт для нового capture). **OWNER 12:45 принял capture как основание снятия P0-BLOCKED**;
  golden #1 и contract rev 3.4 не изменялись. **Ждёт: финальный ACCEPT P0–P3 (CEO)**.
- **Voice:** контракт v3, OWNER GO ~12:35 на патч (не-golden `src/components/pitchviz/*`), применяет оператор (отчёт ждём); runtime-замер — отдельным GO.
- **QG F1 v0.2:** DRAFT/pre-registration (702_1); вопросы Q1–Q6/V1–V5 — к OWNER/CEO (не блокируют D1/Voice).
- **Post-3a drift:** 2/11 модулей (adapter `7957719a…`→`c997d79d…`; bridge `5d242130…`→`c892a372…`) — OWNER CONFIRMED; эталон SHA = source tree; golden #1/rev 3.4 не трогать.
- **Код/исходники:** этот каталог — документы; исходники — сама ветка `ceo-view` (snapshot канона: HEAD `e0476d6`, DIRTY 459 на момент снапшота).
- Границы: P4 OPEN; Phase 3b не начата; reactCommit/displayDelivery NOT-VERIFIED; stats.det full-stem NOT-VERIFIABLE; ε=0.
