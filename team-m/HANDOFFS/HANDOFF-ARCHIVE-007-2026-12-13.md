# HANDOFF-CURRENT · _h-снимок · 2026-12-13 · 007 / Пич_о

> Снимок: `d4b3ade` (ветка `pitch-solutions-2026-12-10`, origin = local) · предыдущий `_h` `7aa0d32` (11.12).
> Рабочее дерево: 446 dirty-записей на 23:58 MSK (реализация Phase 1–5 + C-01…C-03a НЕ закоммичена; посторонние 419 не тронуты).
> Правило: нет доказательства → «не установлено», а не догадка.

## 1. РОЛЬ
**007 / Пич_о** (opencode, WSL/Linux, repo `/home/nikit/projects/beLive`). Координатор: разведка, замеры, упаковка контекста, MICRO-PACK'и, верификация diff/tsc/тестов, доклады. Прод-код сам не пишу — его пишет субагент `operator`; скауты `explore`/`arch-scout`/`sync-scout`; цепочка ревизии `001→002→001→009`. Не принимаю архитектурные решения за CEO, не коммичу/пушу без GO (исключение по протоколу: локальный `_h`-снимок).

## 2. КУРС (слово OWNER)
- Главная нить: Pitch (движок 04) → красивый точный сигнал + доказательный интерфейс.
- Сегодня OWNER ведёт: MTA-контракт → implementation по фазам → correction backlog C-01…C-06 → browser QA.
- Жёсткие правила OWNER/CEO: R2 / FROZEN / engine-v3 неприкосновенны; pitch algorithms/thresholds не менять; runtime-гейты не закрывать статикой; NOT-VERIFIABLE ≠ PASS; commit/push только по GO; посторонние dirty-файлы не трогать; `package.json` (удаление `prebuild`) в будущий push не включать.
- После каждого пакета оператора OWNER хочет сразу MD для CEO.

## 3. СОСТОЯНИЕ (13.12, 23:58 MSK)
- Ветка `pitch-solutions-2026-12-10`, HEAD `d4b3adedc2eda7b45dfa298a3c82829bd17fc483` (= origin). Последние коммиты: `d4b3ade` → `b9fdeb0` → `6476155`.
- Реализация Phase 1–5 и C-01…C-03a лежит в рабочем дереве, **не закоммичена**; push не делался.
- Dirty: **446** записей (`git status --porcelain`). Из них 419 посторонних (docs-удаления и др.) не тронуты; наши файлы перечислены в CHECKLOG'ах.
- `/tmp/opencode` не хранилище (уже терял цепочные MD) — артефакты держим в `team-m/` и `Downloads/`.
- Последний широкий гейт: `tsc` exit 0 · vitest **65 файлов / 477 тестов** (C-03a).

## 4. АРХИТЕКТУРА (действующие документы)
| документ | SHA-256 |
|---|---|
| MTA v0.5.4 FINAL CONTRACT | `0b945b2cc58aef1adcb71928e6a9978d4f07733cd88026f8a5e6bc45f2dcb9a7` |
| Roadmap v0.5.6 | `8b35d7510f09e2426153c5ad4ef7e552a2e34aae47da17a62ecb522fae67bad5` |
| CEO Errata | `78598cd4e6acfdf12d7ad42b328d346e2d7f3e1907ebd7cc26868d3cbd5b180f` |
| Phase 5 contract | `6528711ac1663254f9e6e4324b892042aa39d7a65ab16c9cc5bc601de753524f` |

Ключевые принятые решения MTA:
- три независимых резолвера: Reference (`explicit → F1 → fallback → none`), Voice, Presentation (Shared только при VERIFIED);
- Session Viewport API в `RehearsalRail` на refs, без Provider/Store/`useViewport`-сущности;
- RAF-классы: Primary Pitch Renderer (≤1 на сессию), Diagnostic (LineV2Layer), One-shot (reference-line-feed), Timers;
- Temporal VERIFIED **BLOCKED** (нет validity interval/монотонности/протокола);
- identity двухуровневая: Persistent Analysis Identity vs Runtime Activation; `syncEpoch` ∈ Meta/PublishMeta; `generation` = re-anchor counter; `sourceInstance` ∈ VoiceFrame.
- 04 путь: прод-F1 `f1-precompute.service → ensureF1Source → analyzeVocalsFrames → stabilizeFrames → buildF1Source → buildContour`; `segmentByHysteresis` в прод-пути НЕ используется.

## 5. ЧТО ПОСТРОЕНО (рабочее дерево, не закоммичено)
- **Phase 1:** T1.1 Runtime Activation, T1.2 vocalsUrl=null, T1.3 Voice identity/sourceInstance, T1.4 атомарная публикация; B1/B2 fix (generation retention, voice-only validatePublish).
- **Phase 2:** T2.1 независимые painter'ы, T2.2 цвета (Reference amber, Voice blue), T2.3 Presentation Resolver, T2.4 blind provenance; T2.4 fix (resolver по presentation-слоям).
- **Phase 3:** T3.1 единый Surface state, T3.2 RAF lifecycle на `[paused]`.
- **Phase 4:** T4.1 `session-viewport.ts` (пассивный API), T4.2 `focusAt` pin + snap.
- **Phase 5:** T5.1 ACCEPTED CEO (FIX2: requestId в layout-effect, payload = key+committed requestId); T4.3 asymmetry fix.
- **Correction backlog:** C-01 ACCEPTED CEO · C-02 ACCEPTED CEO · **C-03a PARTIAL** (unit done; wiring supplement не запущен).
- **T0.1 baseline** принят: `team-m/reports/PITCH-MTA-BASELINE-2026-12-13.md` SHA `314c1091…`.

## 6. ПРАВИЛА
- R2 frozen: `hit-signal.ts` 35.8/50 anchor, окно 7, confirm 2, depthMax 0.5, octaveCents 600; знаменатель только `reason==='ok'`.
- engine-v3 READ-ONLY; FROZEN-зоны не трогать; pitch algorithms/thresholds не менять.
- Код пишет `operator`, 007 верифицирует diff + `tsc` + тесты.
- Каждый вызов субагента проверять: длинные вызовы иногда уходят текстом, а не инструментом (сегодня дважды). Не выдавать отчёт 007 за независимую проверку.
- Имена участников 01/02/03, наш движок 04.
- Буфер обмена: `team-m/tools/clipboard.sh`; в этом окружении `powershell.exe` нет → в буфер не кладём, отдаём текстом/файлом.

## 7. РЕЕСТРЫ
- `team-m/REGISTRY.md`, `team-m/ROADMAP-001.json`, `team-m/SHARED-REGISTRY.md`, `team-m/decisions.log` (push-журнал).
- `team-m/reports/`: CHECKLOG'и Phase 1–5, C-01…C-03a, `CEO-AS-IS-MAP-2026-12-13/`, `PITCH-MTA-BASELINE-2026-12-13.md`, `CONTOUR-TRACE-2026-12-11.json` (`cca31e49…`), `TH6-B2B5-DUMP-2026-12-11.json` (`ec51e31e…`), `AB-XY-BLIND-2026-12-11.json` (`39a89813…`).
- `Downloads/`: MTA-документы, CEO-отчёты, аудит-архив `BE-LIVE-CEO-AUDIT-SNAPSHOT-2026-12-13.zip` (`24d0cd6f…`).

## 8. ЛЮДИ / ВНЕШНИЕ
- OWNER Никита; CEO (GPT_11) — через OWNER; 702_1 — внешний ревьюер (через OWNER, может временно исключаться словом OWNER).
- Цепочка 001/002/009 работает на свободной модели нестабильно (`Model unavailable`), лимит Go недельный.
- Dock и прочие потребители вне репо → NOT-VERIFIABLE.

## 9. ОТКРЫТО
1. **C-03a wiring supplement НЕ ЗАПУЩЕН**: последние два dispatch оператора ушли текстом (malformed), а не вызовом. Нужно переотправить пакет: извлечь `bridgePublication` в `PitchVizBridge.tsx` + mount-тест `pitch-viz-bridge-wiring.test.tsx` (см. последний dispatch в истории).
2. C-03b runtime NOT-RUN (отдельный OWNER GO).
3. C-04–C-06 NO GO; T5.2 NO GO; T3.3 OUT OF SCOPE (нужен отдельный GO); TB.1 BLOCKED.
4. Phase 5 T5.2 (полная приёмка A–H) не начат; browser QA впереди.
5. Публикация остатка рабочего дерева: GO-G нет; на origin только `d4b3ade`.
6. Косметика: `f1Mode` исправлен; старые комментарии проверять по мере правок.
7. `package.json` dirty (prebuild) — не включать в push.

## 10. ДЕНЬГИ
- Недельный лимит OpenCode Go; свободные модели; «Extra Usage» на усмотрение OWNER. Расходов 007 не делал. Точные суммы не установлены.

## 11. СЛЕДУЮЩИЙ ШАГ
1. Переотправить C-03a wiring supplement (реальный вызов, проверить, что ушёл).
2. После APPLIED: CHECKLOG + MD для CEO, затем CEO review.
3. По GO: C-04 split и Temporal Safety → C-05 viewport/pin/clear → C-06 F1 provenance.
4. T5.2 полная приёмка A–H после C-01…C-05.
5. По отдельному GO-G: публикация накопленного diff (без package.json).

## 12. САМОПРОВЕРКА
- HEAD, ветка, dirty count, дата прочитаны живьём командами 23:58 MSK.
- Числа тестов взяты из последних прогонов 007: C-03a broad 65 файлов/477 тестов, tsc 0; C-02 65/472; C-01 62/458.
- C-03a wiring: NOT RUN (dispatch не ушёл) — не выдан за PASS.
- C-03b runtime, browser QA, Dock, runtime-эффекты: NOT-RUN / NOT-VERIFIABLE.
- SHAs документов и артефактов перечислены выше; если файл с тех пор менялся, SHA в его CHECKLOG актуален на момент записи.
