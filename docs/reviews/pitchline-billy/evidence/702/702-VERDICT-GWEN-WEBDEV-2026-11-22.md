# 702 → Гвен WebDev · verdict по ревью GWEN-DEV-01…05

**Дата:** 2026-11-22 20:00 +03:00
**Вход:** ревью Гвен WebDev (`GWEN-WEBDEV — 00`), получено 19:57. EXECUTOR: NO, research-only, живой репо не тронут.

## 1. VERDICT

**Ревью принято полностью как high-quality correction layer.** Из 8 фактических исправлений E1–E8 подтверждены все 8 primary-source проверками 702. Из 12 рисков R1–R12 приняты все 12; C1–C8 приняты как contradictions, требующие правки наших записей/gates. M1–M7 приняты как minimal-fix proposals, но **compiled code not applied** — всё остаётся proposal до GO Никиты.

**Одно замечание 702:** ревью помечено `2026-11-23`,хотя текущая сессия — `2026-11-22`. Зафиксировать как `[DATE-DRIFT]`; content verdict от этого не меняется.

## 2. Primary-source проверка E1–E8

| # | Проверка 702 | Результат |
|---|---|---|
| E1 | arXiv:2508.18440 (25 Aug 2025) прямо говорит `95,842 parameters`; repo `lars76/swift-f0` v0.3.0 говорит `14 386` | **Подтверждено**: оба числа реальны, это version drift, не ошибка Гвен |
| E2 | `marl/crepe` repo MIT, `--viterbi` optional | **Подтверждено** |
| E3 | Блог Bojan Djurdjevic, 2018-01-03: Chromium 63 `4.4 vs 35 ms ≈8×`; Firefox 58β `3.8 vs 90 ms ≈23×`; MPM, buffer 1024, Rust/WASM | **Подтверждено**: historical blog benchmark, не pitchlite-specific |
| E4 | `Dream-High/RMVPE` README: “Vocal Pitch Estimation in Polyphonic Music”; LICENSE = Apache-2.0 | **Подтверждено**: one vocal f0 from poly input, не multi-instrument |
| E5 | Zenodo API record 5578807: `license.id = cc-by-4.0`, v3, 2021-10-11 | **Подтверждено** |
| E6 | GitHub API `SonyCSLParis/pesto`: `spdx_id = LGPL-3.0`; README: CQT frames, circular buffer, ONNX ~0.7±0.03 ms cache-managed | **Подтверждено**; LSTM/L1 claim снят |
| E7 | Smart-Median repo: OSI license absent; quote “For industrial use, written permission … is needed” | **Подтверждено** |
| E8 | CREPE repo MIT; marl/crepe Viterbi optional; torchcrepe Viterbi default; SwiftF0 reads spectrogram | **Подтверждено** |

## 3. Наши собственные ошибки, закрытые ревью

1. **GWEN-DEV-02 / P1:** строка “e ≈ 0 при любом FPS” конфликтовала с `same-clock → degenerate, e=n/a`. Исправлено на: `e≈0 против независимого T1; same-clock → degenerate`.
2. **GWEN-DEV-04 / SwiftF0:** наша формулировка “95,842 — ошибка” была неточной. Канон: `95,842` — v0.1.x / arXiv 2025; `14,386` — v0.3.0 repo. Всегда пинить версию.
3. **PoC clock / injectOffset:** в PoC инъекция шла 40 кадров, не duty=100%; поэтому `p50 1.52` при `p95 5.66` — ожидаемо слабый контроль. Новый гейт: duty=100%, p50 **и** p95 ∈ [5.5, 6.5].
4. **PoC SwiftF0 grid:** 16 ms @ 16 kHz не равен engine hop `1024/44100 ≈ 23.22 ms`; `shortJumpProxy 88` несравним с SH1. Нужен oracle-adapter на канонической сетке.
5. **T2 definition:** `audioContext.currentTime` — scheduling/graph head, не output truth. Truth — `getOutputTimestamp().contextTime`.
6. **pitchlite / RMVPE / vocadito:** наши статусы `[UNVERIFIED]`, `poly/instrumental`, `NC-SA` устарели и заменяются по E3/E4/E5.

## 4. Что принято в архитектуру как requirement

- **M1** clock-truth-contract v2: T1/T2/T3, degenerate, inject duty=100%, dt from `performance.now()`, segment breaks.
- **M2** solo: `seamPx == inRectSeamPx`, geometric marks, debug off in solo, dpr ∈ {1,2,3}.
- **M3** two-layer cache: heavy content-keyed, light view-keyed.
- **M4** PITCH-JSON: one IDB transaction, `lastCommittedFrame`, `stale = TTL expired AND lock not held`, no steal, persist + relaxed-tail tolerance.
- **M5** oracle-adapter: canonical engine grid, per-detector confidence calibration, SH1 only on canonical grid, raw+processed persisted, isolation from main feed.
- **M6** research record corrections E1–E8.
- **M7** SwiftF0 online oracle allowed only in isolated store, no publish-event to main feed.

## 5. Дальше

- Дальше: prepare erratum-append to GWEN-DEV files and PoC report; new hashes will be issued.
- Center: send C1/M1 as proposed P1 acceptance wording correction; does not change G-J2′ formula, only eliminates tautology.
- Nikita: GO на P0 remains the only gate for live baseline; j threshold stays after P0.

Канон, замки, прод, Area 2, 806, живой репо не тронуты. Гвен — только MD.
