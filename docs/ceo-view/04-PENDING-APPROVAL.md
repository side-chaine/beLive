# 04 · PENDING-APPROVAL · что ждёт (обновлено 16.12 14:05)

**stateSha:** 944d139f268cea6933a9fb8876ceed0606d881d3f6f563335647649b92f053f5 · **as_of:** 2026-12-16T14:05+03:00 · **commit:** ceo-view `943240c` (13:41; CEO подтвердил) → новый commit после пуша 007Git.

| # | Пункт | Статус | Детали |
|---|---|---|---|
| **1** | **Phase 3a P0–P3** | ✅ **CLOSED — CEO ACCEPT 16.12** (REPLY 03, `c274e797…`) | P0 **CLOSED** по совокупности golden #1 + D1-capture `g-d1-20261216-006`; P1/P2/P3/§4D/S1 ACCEPT; прежний ACCEPT 00:30 подтверждён, промежуточный P0-BLOCKED снят. Границы: не F0 accuracy, не Phase 3b; P4 OPEN; reactCommit/displayDelivery NOT-VERIFIED; stats.det без нового статуса; M4 не запускался; 2/11 post-3a drift — отдельно OWNER-confirmed без ретро-сертификата. Доказательства: `07-D1-CAPTURE/` (`REPORT.md` `575cd3f6…`, `cdpLog.json` `4b3befb0…`, `capture-result.json` `f24cab8c…`, `SHA256SUMS.txt` `d8ccfae7…`, verify 007 `566ca508…`); `CEO-OUTPUTS/2026-12-16_CEO-REPLY-03.md`. |
| **2** | **Errata к contract rev 3.4** | ⏳ **WAITING OWNER APPROVAL** | Текст CEO готов (DRAFT): `07-ERRATA/PHASE-3A-CONTRACT-v2-rev3.4-ERRATA-DRAFT-2026-12-16.md` (`fff1542e…`); rev 3.4 (`d4876082…`) и golden #1 не трогать; final approval — OWNER. |
| **3** | **QG F1 v0.2 — Q1–Q6** | V1–V5: **CEO ответил**; Q1–Q6: ⏳ **WAITING OWNER** | **V1 — ACCEPT WITH CORRECTION** (α=0.025 → односторонний U 97.5%; 2000 bootstrap — ограниченная точность хвоста; P2 joint rate+ΣD_cov; правила блоков на границах событий/окон); **V2–V5 — ACCEPT A**. **Q1–Q6 — рекомендации CEO (все A; Q4 условно: Level 2 нельзя PASS при 6 окнах/1 треке) — решения за OWNER.** QG остаётся DRAFT. Файлы: `05-QG-F1-v0.2/` — v0.2 (`55c816a8…`), Q/V лист (`52f55054…`), v0.2.1 (`ff73198b…`). |
| **4** | **Voice runtime PROBE-006** | ⏳ **WAITING OWNER GO** | OWNER GO ~12:35 (P0+P1, не-golden) применён оператором (tsc 0, targeted 51/51, golden 11/11). **Критерии CEO §4 — 7 проверок:** (1) whole/fullscreen при пустой reference; (2) короткая ref + длинный Voice; (3) длинная ref + короткий Voice; (4) сохранение singleton и коротких сегментов; (5) корректная временная сетка; (6) отсутствие ложного соединения через gaps; (7) отсутствие доминирования note bricks над вокальным контуром. |

## Границы
- Ни один пункт **не даёт GO** на код/детектор/пороги/golden #1/rev 3.4/runtime. **CEO ACCEPT ≠ OWNER GO.**
- D1-capture — отдельный артефакт (не «новый golden #1»); golden #1 и rev 3.4 не изменялись.
- Полные детали — `01-STATE.md`, `02-DECISIONS.md`, `03-OPEN-QUESTIONS.md`.
