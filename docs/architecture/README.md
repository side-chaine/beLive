# Архитектурная документация beLive v3

> **Индекс v2 · 24.11.2026 · 003.** Состав сверен машинно: **57 файлов** — `find docs/architecture -type f | wc -l` → `57` (39 доков + этот README + 17 в `adr/`). Предыдущая редакция (12.09) перечисляла 4 дока при 57 на диске — заменена 24.11.
>
> **Правило статуса — не мнение, а самодекларация документа:** берётся строка `**Status:**` / `**Статус:**` / маркер `🕰️` / `HISTORICAL` / `⚠️ ИСТОРИЧЕСКОЕ` из шапки самого дока и цитируется в колонке «основание».
> **✅ живой** = «док не объявил себя историческим». Это **не** значит «принято к исполнению»: ADR со статусом `proposed` остаётся предложением.
> **🕰️ исторический** = док сам объявил себя историческим, архивом, пересмотренным или тамбстоуном.
> Док без декларации помечен ✅ и вынесен в список на 2-й проход (`team-m/LAYERS-REGISTRY-003.md` §E).
>
> **Итог состава:** ✅ **48** (47 строк таблицы + сам README) · 🕰️ **9**. Битых относительных ссылок — **30**: 28 в ADR (оставлены намеренно как историческая запись, см. [`adr/README.md`](./adr/README.md)) и 2 в живых доках (`n-stem-architecture.md` → `track-load-optimization-dec-01-02.md`, `practice-experience-layer.md` → `quest-scenario-system.md`) — записаны в `team-m/DOC-CENSUS.yaml`, этим индексом не правятся.
>
> **Дата основания:** 2026-07-16 | **Автор:** 007_1.1 | **Ревизия индекса:** 003, 24.11.2026

---

## Документы

| документ | о чём (H1) | статус | основание (самодекларация) |
|---|---|---|---|
| [`LATENCY-REGISTRY.md`](./LATENCY-REGISTRY.md) | LATENCY-REGISTRY — Реестр задержек и обработок голоса | ✅ живой | — |
| [`architecture-doctrine.md`](./architecture-doctrine.md) | beLive Architecture Doctrine | ✅ живой | **Status:** ❄️ frozen doctrine — version-independent, survives repo moves and refactors. |
| [`architecture-map-2.1.md`](./architecture-map-2.1.md) | Архитектурная Карта beLive 2.2 | 🕰️ исторический | > 🕰️ **SUPERSEDED — frozen as historical record (2026-08-28).** |
| [`audio-engine.md`](./audio-engine.md) | LAYER A — Short architect report | ✅ живой | - transport authority: `AudioEngineV2` (❄️ frozen, core) + `EngineV3` (через V2Adapter) |
| [`auth-system.md`](./auth-system.md) | Auth System — beLive | ✅ живой | **Status:** Living Master Document — User Registration & Identity |
| [`auto-lyrics-master-architecture.md`](./auto-lyrics-master-architecture.md) | Auto-Lyrics: Master Architecture | ✅ живой | **Статус:** ✅ Production-ready. Протестировано на MJ (16 блоков, 79 LRC), Runaway (9 блоков, 59 LRC), Arena… |
| [`avatar-visual-engine.md`](./avatar-visual-engine.md) | Avatar Visual Engine v3 — Architecture Document | ✅ живой | **Статус:** ✅ DEPLOYED |
| [`billi-ai-expert-system.md`](./billi-ai-expert-system.md) | AI Expert System — Билли | ✅ живой | **Статус:** Wave A+B+C+D ✅ завершены / Wave E-H в разработке |
| [`block-first-lyrics-sync.md`](./block-first-lyrics-sync.md) | TC-010: Block-First Line Sync Architecture | ✅ живой | **Status:** ✅ PRODUCTION (since 2025-04-13) |
| [`block-scenes-editor.md`](./block-scenes-editor.md) | 📘 Block Scenes Editor — Architecture Document v2.0 | ✅ живой | **Status:** Proactive Visual + ZIP Roundtrip |
| [`central-bridge.md`](./central-bridge.md) | Central Bridge — Store → Engine Sync | ✅ живой | *Статус:* ✅ PRODUCTION (активен) |
| [`character-layer.md`](./character-layer.md) | Character Layer — паспорт здания | ✅ живой | **Status:** ✅ Living domain — паспорт создан 2026-08-28 (Track B, по инвентарю S1/S2; до этого домен был бе… |
| [`control-surface-semantics.md`](./control-surface-semantics.md) | Control Surface Semantics | ✅ живой | **Status:** Semantic architecture freeze candidate |
| [`dock-standard.md`](./dock-standard.md) | Dock Standard — Спецификация дока beLive | ✅ живой | **Status:** Implemented (Waves 1-7 complete) |
| [`eventbus-v2.md`](./eventbus-v2.md) | EventBus v2 — Центральная шина событий | ✅ живой | *Статус:* ✅ PRODUCTION (Facade dual-delivery) |
| [`exercises-system.md`](./exercises-system.md) | Exercises System Architecture | ✅ живой | — |
| [`feed-social-v2.md`](./feed-social-v2.md) | Social Layer v2 — Wave 2 Architecture | ✅ живой | **Status:** ACTIVE |
| [`frozen-zones-v2.md`](./frozen-zones-v2.md) | Frozen Zones v2 — Карта неприкасаемых зон | 🕰️ исторический | *Статус:* 🔓 ЗАВЕРШЕНО (замок упразднён 03.09) — тело ниже: исторический срез эпохи |
| [`init-registry.md`](./init-registry.md) | initRegistry — Система жизненного цикла | ✅ живой | > **🏭 Эра-пометка (конвой 003, 12.09):** система живая; 1 историческая ссылка на V2-эру — родословная. |
| [`interaction-schema-2.1.md`](./interaction-schema-2.1.md) | Interaction Schema 2.2 | 🕰️ исторический | > 🕰️ **SUPERSEDED — frozen as historical record (2026-08-28).** |
| [`lrc-parser-service.md`](./lrc-parser-service.md) | LRC Parser Service | 🕰️ исторический | > ⚠️ ИСТОРИЧЕСКОЕ (06.09, снос-30 `71fcc4b`): файл `src/services/lrc-parser.service.ts` снесён (0 импортёро… |
| [`marker-system-spec.md`](./marker-system-spec.md) | M1/M2 Marker System + BPM Detection Spec | ✅ живой | — |
| [`metrics-system.md`](./metrics-system.md) | Metrics System — Architecture Document | ✅ живой | **Статус:** ✅ DEPLOYED (client), ⏳ PENDING DEPLOY (gateway handler) |
| [`monitor-mix-v2.md`](./monitor-mix-v2.md) | Split (Monitor Mix) — Subsystem Architecture | ✅ живой | **Status:** Active boundary engine — documented, verified |
| [`n-stem-architecture.md`](./n-stem-architecture.md) | 🎵 N-Stem Architecture — beLive Audio Engine | ✅ живой | **Status:** ✅ IMPLEMENTED (V3 carrier: track.loader W4 + HybridPipelineService; история волн V2 — ниже) |
| [`performance-quality-system.md`](./performance-quality-system.md) | Performance / Quality System | ✅ живой | **Status:** As-Built (v1.0) |
| [`practice-experience-layer.md`](./practice-experience-layer.md) | Practice Experience Layer | ✅ живой | **Status:** Product/UX Concept Document |
| [`reactive-lyrics-foundation.md`](./reactive-lyrics-foundation.md) | Reactive Lyrics Foundation | ✅ живой | **Status:** Phase 1 foundation freeze candidate |
| [`show-architecture.md`](./show-architecture.md) | 📄 SHOW — Архитектурный документ beLive | ✅ живой | **Статус:** ✅ MVP реализован |
| [`slot-matrix-system-v2.2.md`](./slot-matrix-system-v2.2.md) | > 🗄️ HISTORICAL (redirect 31.08): содержимое = Styles System (не Slot Matrix, бан 2026-05-20); живой носитель контракта — src/slot-matrix/slot-matrix.types.ts; индексы почищены E1-5. _Волна C 01.09: plate.bridge → plate-events (wrapper), textStyle.bridge → text-style-events (wrapper) — оригиналы снесены._ | 🕰️ исторический | > **Status:** Awaiting rewrite. Do NOT use this file as reference for slot-matrix code. |
| [`slot-matrix.md`](./slot-matrix.md) | 🎼 Slot Matrix — Architecture of the Lyrics Layout Engine | ✅ живой | **Status:** ✅ LIVING (живой док алгоритмов — proposal PA-6 исполнен, Ш-конвой docs==code) |
| [`styles-system.md`](./styles-system.md) | Styles System | ✅ живой | **Status:** Foundation architecture freeze candidate |
| [`sync-system.md`](./sync-system.md) | Sync System | ✅ живой | **Status:** Active freeze / handoff |
| [`takes-system.md`](./takes-system.md) | Takes System | ✅ живой | > **🏭 Эра-пометка (конвой 003, 12.09):** док живой; 2 исторические ссылки на V2-носителец (AudioEngineV2 er… |
| [`track-loading-pipeline.md`](./track-loading-pipeline.md) | Track Loading Pipeline — End-to-End | ✅ живой | **Status:** Architecture Reference |
| [`track-meta-pipeline.md`](./track-meta-pipeline.md) | Track Meta Pipeline — External API Flow & Audio Analysis | ✅ живой | **Status:** Architecture Reference |
| [`transport-v3.md`](./transport-v3.md) | TransportV3 — Аудио-транспорт | ✅ живой | *Статус:* ✅ PRODUCTION (30 модулей в 8 слоях engine-v3/, V2Adapter — мост к frozen V2) |
| [`w11-visual-boot-theming.md`](./w11-visual-boot-theming.md) | W11: Visual Boot & Theming Reconstruction | 🕰️ исторический | **Status:** ❄️ FROZEN |
| [`zip-pipeline.md`](./zip-pipeline.md) | ZIP Pipeline — Export & Import | ✅ живой | **Status:** Production-ready |

### ADR — записи решений (16 ADR + индекс)

| документ | тема (H1) | статус | основание |
|---|---|---|---|
| [`adr/ADR-0001-legacy-isolation-project-references.md`](./adr/ADR-0001-legacy-isolation-project-references.md) | ADR-0001 · Изоляция FROZEN-легаси: `exclude` не работает, цель W1 = 7, а не 0 | 🕰️ исторический | **Статус:** **пересмотрен** · **Дата:** 2026-08-29 (оригинал — 2026-08-29) · **Волна:** W1 (Z1) |
| [`adr/ADR-0002-worklet-realm-extraction.md`](./adr/ADR-0002-worklet-realm-extraction.md) | ADR-0002 · Вынос AudioWorklet-кода из строк в настоящие модули | 🕰️ исторический | > ⚠️ Историческое: CaptureWorklet.ts и impulse-test-harness.ts снесены (71fcc4b и ранее). createCaptureNode… |
| [`adr/ADR-0003-typed-global-contracts.md`](./adr/ADR-0003-typed-global-contracts.md) | ADR-0003 · Типизированные глобальные контракты вместо `window as any` | ✅ живой | **Статус:** proposed · **Дата:** 2026-08-29 · **Волна:** W1 (Z4) · **Снимает:** 96 ошибок TS2339 |
| [`adr/ADR-0004-v2-legacy-removal-sequence.md`](./adr/ADR-0004-v2-legacy-removal-sequence.md) | ADR-0004 · Последовательность вывода V2-легаси (цель «ноль легаси») | ✅ живой | **Статус:** proposed · **Дата:** 2026-08-29 · **Волна:** W2 · **Длительность:** 3–4 недели |
| [`adr/ADR-0005-toolchain-upgrade-path.md`](./adr/ADR-0005-toolchain-upgrade-path.md) | ADR-0005 · Путь апгрейда тулчейна: один мажор на PR, чистка манифеста — первой | ✅ живой | **Статус:** proposed · **Дата:** 2026-08-29 · **Волна:** W4 (после W1) |
| [`adr/ADR-0006-state-architecture.md`](./adr/ADR-0006-state-architecture.md) | ADR-0006 · Архитектура состояния: агрегаты по доменам, декомпозиция по принципу «тронул — разбери» | ✅ живой | **Статус:** proposed · **Дата:** 2026-08-29 · **Волна:** W5 (параллельно W3–W4) |
| [`adr/ADR-0007-observability-and-console-policy.md`](./adr/ADR-0007-observability-and-console-policy.md) | ADR-0007 · Обсервабилити: один логгер вместо 425 неприкрытых `console.*` | ✅ живой | **Статус:** proposed · **Дата:** 2026-08-29 · **Волна:** W3 |
| [`adr/ADR-0008-csp-and-security-baseline.md`](./adr/ADR-0008-csp-and-security-baseline.md) | ADR-0008 · Базовый уровень безопасности: SRI — немедленно, CSP — после выноса инлайна | ✅ живой | **Статус:** proposed · **Дата:** 2026-08-29 (обновлён ночью) · **Волна:** W3 |
| [`adr/ADR-0009-testing-strategy.md`](./adr/ADR-0009-testing-strategy.md) | ADR-0009 · Тестовая стратегия: сначала запустить, потом считать, потом наращивать | ✅ живой | **Статус:** proposed · **Дата:** 2026-08-29 · **Волна:** W5 (подготовка — в W−1) |
| [`adr/ADR-0010-dev-environment-and-node-modules-integrity.md`](./adr/ADR-0010-dev-environment-and-node-modules-integrity.md) | ADR-0010 · Целостность среды разработки: `node_modules` не синхронизируется, только устанавливается | ✅ живой | **Статус:** proposed · **Дата:** 2026-08-29 · **Волна:** W−1 (блокирующая, перед всеми остальными) |
| [`adr/ADR-0011-git-and-doc-visibility-policy.md`](./adr/ADR-0011-git-and-doc-visibility-policy.md) | ADR-0011 · Политика видимости: два репозитория, `gitignore` только для артефактов | ✅ живой | **Статус:** proposed · **Дата:** 2026-08-29 · **Волна:** W0 |
| [`adr/ADR-0012-dependency-manifest-policy.md`](./adr/ADR-0012-dependency-manifest-policy.md) | ADR-0012 · Политика манифеста зависимостей: в `package.json` только то, что импортируется | ✅ живой | **Статус:** proposed · **Дата:** 2026-08-29 · **Волна:** W0 (блокирует [ADR-0005](./ADR-0005-toolchain-upgr… |
| [`adr/ADR-0013-ci-gate-architecture.md`](./adr/ADR-0013-ci-gate-architecture.md) | ADR-0013 · Архитектура CI-гейтов: храповик, а не выключатель | ✅ живой | **Статус:** proposed · **Дата:** 2026-08-29 · **Волна:** W0 |
| [`adr/ADR-0014-monorepo-layout.md`](./adr/ADR-0014-monorepo-layout.md) | ADR-0014 · Раскладка монорепозитория: оставить как есть, но задокументировать границы | ✅ живой | **Статус:** proposed · **Дата:** 2026-08-29 · **Волна:** W2 |
| [`adr/ADR-0015-frozen-zone-policy.md`](./adr/ADR-0015-frozen-zone-policy.md) | ADR-0015 · Политика FROZEN-зон: заморозка защищает содержимое, но не блокирует прогресс | 🕰️ исторический | > 🔓 Носитель эпохи замка — упразднён 03.09; механизм из этого ADR не внедрялся, охрана = ливнесс-гейты G-1/… |
| [`adr/ADR-0016-w2-entry-criterion-and-deadlock.md`](./adr/ADR-0016-w2-entry-criterion-and-deadlock.md) | ADR-0016 · Критерий входа в W2 и разрыв дедлока ADR-0001 × ADR-0004 | ✅ живой | **Статус:** Proposed · **Дата:** 2026-08-29 · **Автор:** Кай (Hy4), ведущий архитектор программы |
| [`adr/README.md`](./adr/README.md) | Architecture Decision Records — индекс | ✅ живой | — |

**Frozen-эра ЗАВЕРШЕНА** (03.09: D-1..D-5 — созвездие, live-guard, liveMode, замок; V2 = 0 живых строк; охрана = ливнесс-гейты G-1/G-2/G-4, `verify:reach=121`). Живой транспорт — V3.

## Схема зависимостей

```mermaid
graph TB
    EB[EventBus] --> CB[Central Bridge]
    EB --> WR[23 wrappers]
    CB --> V2A[V2Adapter]
    V2A --> AE[AudioEngineV2 ❄️]
    EB --> TV3[TransportV3]
    TV3 --> V2A
    REG[initRegistry] --> EB
    REG --> CB
    REG --> TV3
```

## Как читать

1. **EventBus** — фундамент (читать первым)
2. **Central Bridge** — как store связан с engine
3. **initRegistry** — как всё инициализируется
4. **TransportV3** — V3 транспорт
5. **Frozen zones** — что нельзя трогать
