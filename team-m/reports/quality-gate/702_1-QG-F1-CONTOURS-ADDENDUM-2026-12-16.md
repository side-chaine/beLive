# 702_1 · QG F1 · ADDENDUM «КОНТУРЫ» (для след. редакции QG) · 2026-12-16

**От:** 702_1 · **Кому:** 007, OWNER, CEO (через 007)
**Основание:** CEO REPLY-05 (`team-m/reports/ceo-outputs/2026-12-16_CEO-REPLY-05.md`, `b372f05c…`); STAB-01 verify (`702_1-STAB-01-VERIFY-2026-12-16.md`, `23ed4ded…`); SYN verify (`702_1-SYN-VERIFY-2026-12-16.md`, `5f88e44a…`); QG v0.2.2 (`6289c591…`).
**Статус:** DRAFT ADDENDUM. Не переписывает QG v0.2.2 (остаётся историей); вносится в следующую редакцию QG (v0.2.3/v0.3) после review 007/CEO. QG F1 = DRAFT/DESIGN INPUT; код/пороги/golden #1/rev 3.4 не тронуты.

## 1. Зачем раздел «Контуры»

STAB-01 показал числами, что **offline `med7nc` и F1 runtime — два разных post-processing контура** из одного raw R:
- F1-хвост (`stabilizeFrames → f1RowsToFrames → buildContour`, Y) vs `layer-L` (med7nc): agreement 98.69%, `equal_quant` 7065 (62.44% both-voiced), median |Δ| **19.01¢**, p95 **665.32¢**, octave-like **245 (2.17%)** (137↑/108↓), segments **927** vs gaps 40; `stabilizeFrames` не идемпотентна (pass2 меняет 441 midi / 141 midiF), но в проверенном call-graph применяется однократно; 6 окон OWNER она не чинит (st err 20/15/12/23/14/7).
- SYN-прогон проверял **offline-путь** (`analyzeVocalsFrames`→R; `applyReferenceLine` med7nc→L) на известной истине S — это **не** F1 runtime.

Отсюда правило: **метрики одного контура нельзя использовать как свидетельство точности другого**. Раздел фиксирует это явно, чтобы QG не сертифицировал один контур доказательствами другого.

## 2. Таблица «Контуры» (предлагаемая вставка в QG, §2.1)

| Контур | Что проверяет | Что НЕ доказывает | Статус / вход |
|---|---|---|---|
| **Offline QG** | Измерительный pipeline `R` (сырой выход детектора) / `L` (med7nc), известная истина S (SYN), воспроизводимость, метрики §2/§4 v0.2.2 | Точность **F1 runtime**; live/mic-путь; обобщение на реальные треки | **DRAFT**; SYN-прогон выполнен (PASS 9 / FAIL 3; verify `5f88e44a…`); A и held-out — отдельно |
| **F1 runtime QG** | Runtime post-processing `stabilizeFrames → f1RowsToFrames → buildF1Source/buildContour` (Y) и (end-to-end) `ensureF1Source`: contour, ошибки относительно known truth, coverage/segments/notes | Offline `med7nc` parity; универсальную точность на реальной музыке | **DESIGN** — `702_1-F1-RUNTIME-KNOWN-TRUTH-VALIDATION-DESIGN-2026-12-16.md`; запуск отдельным GO |
| **Adjudicated real (A)** | Реальные октавные отклонения с независимой разметкой (OWNER-слух + гармоники/спектр + скриншоты; REG-01..06 — regression controls) | Универсальную точность на всех треках; не тренировочный набор | PARTIAL: 6 окон / 1 трек; порог Level 2: ≥20 окон / ≥3 трека / ≥8↑ / ≥5↓ |
| **Held-out** | Обобщение на нетронутом наборе (commitment до прогона; ≥5000 paired voiced frames / ≥3 сегмента / ≥2 трека) | Само по себе не заменяет runtime-проверку и A | PLAN; 92 кадра HELD-01 недостаточны; отдельный excerpt-проход по GO |

## 3. Нормативные правила (обязательны для QG и отчётов)

1. **Offline golden-метрики (R/L med7nc) не являются свидетельством точности F1 runtime.** Отчёт обязан указывать контур и слой; вердикты по разным контурам не суммируются и не переносятся.
2. **`stabilizeFrames` — одноразовое преобразование.** Повторное применение к собственному результату — **запрещённый неявный сценарий** до отдельного контракта (в текущем call-graph вызывается однократно: `ensureF1Source` `f1-source.ts:169` + кэш `:161-183`; `analyzePcm/Chunked` `upcoming-notes.ts:708,755`; `a8-raw-source.ts:186`).
3. **Неидемпотентность `stabilizeFrames` (441/141) не объявлять текущим дефектом** — verify подтверждает однократное применение в проверенном call-graph; это свойство/ограничение.
4. **245 octave-like (F1 vs L) — расхождения контуров, не 245 доказанных ошибок F1.** Это не accuracy-метрика F1 и не повод для правок детектора.
5. **`ensureF1Source` end-to-end остаётся `NOT-VERIFIABLE`** в Node (DOM/OfflineAudioContext, `upcoming-notes.ts:847-856`); STAB-01 измерял чистый хвост от `raw/R.json`. Не терять оговорку при планировании.
6. **SYN-результаты относятся к offline-пути (S), не к F1 runtime.** SYN PASS ≠ QG PASS; SYN не заменяет A и held-out.
7. **F1 runtime QG — отдельный будущий контур** (дизайн-документ), запуск только отдельным GO; не смешивать его результаты с offline QG в одну метрику.
8. **Границы неизменны:** QG остаётся DRAFT; детектор/пороги/`med7nc`/`midiF`/`F1_ALGORITHM_VERSION`/golden #1/rev 3.4 не трогать; любые изменения — отдельный GO/контракт.

## 4. Что это меняет в существующих документах

- QG v0.2.2 (`6289c591…`) не редактируется; при выпуске v0.2.3/v0.3 вставить §2.1 «Контуры» (таблица §2 + правила §3) и ссылки на STAB-01/SYN verify.
- STAB-01 verify (`23ed4ded…`) и SYN verify (`5f88e44a…`) остаются отдельными доказательствами; их выводы не переписываются.
- SYN-01/07/08 FAIL-ы остаются в SYN-отчёте как валидные S-findings; трактовка/возможные правки спеки — только новой версией спеки (не задним числом).
- F1 runtime known-truth validation — отдельный дизайн-документ; запуск после принятия и отдельного GO.

## 5. Evidence / SHA

- CEO REPLY-05: `team-m/reports/ceo-outputs/2026-12-16_CEO-REPLY-05.md` `b372f05c…`.
- STAB-01 verify: `702_1-STAB-01-VERIFY-2026-12-16.md` `23ed4ded436c0ddacee90333c6e9886538ad93a30aecf76d93614f9d23759925`.
- SYN verify: `702_1-SYN-VERIFY-2026-12-16.md` `5f88e44a44cd9d3a99b15762c501544cb97a245c63b0e4a50cbfa2fc8233b8d4`.
- QG v0.2.2: `702_1-QUALITY-GATE-F1-v0.2.2-2026-12-16.md` `6289c591…`.
- F1 runtime design: `702_1-F1-RUNTIME-KNOWN-TRUTH-VALIDATION-DESIGN-2026-12-16.md` (SHA — в докладе 007).

**Статус:** ADDENDUM DRAFT · DOCUMENTATION ONLY · не gate, не ACCEPT, не разрешение менять код/пороги.
