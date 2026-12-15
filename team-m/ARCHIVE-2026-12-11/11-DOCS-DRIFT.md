# 🗄 ДОКИ ↔ КОД: двусторонняя сверка

**Метод 11.12:** из всех `docs/architecture/**/*.md` извлечены ссылки на файлы `src|js|css|docs/...`; каждая проверена на существование. Отдельно прочитаны шапки статусов: живой док без самодекларации «исторический» считается живым обещанием.

**Замер:** 280 ссылок ведут на существующие файлы, **~80 — в никуда**. Большинство мёртвых ссылок в ADR — это историческая запись (сам `adr/README.md` так и заявляет). Опасны только мёртвые ссылки в живых доках.

---

## 1. Живые доки с мёртвыми ссылками

| Док | Статус дока | Мёртвые ��сылки | Что это значит |
|---|---|---|---|
| `transport-v3.md` | ✅ PRODUCTION | `V2Adapter.ts` ×3, `patchV1.ts`, `AudioEngineV2.ts` | док описывает снесённый мост как живой; сам себе противоречит (:33 против :84) |
| `central-bridge.md` | ✅ PRODUCTION | `V2Adapter.ts` | Central Bridge давно `stem-engine-sync.ts` |
| `show-architecture.md` | ✅ MVP реализован | `src/hooks/useMouseIdle.ts` | хука нет во всём src |
| `takes-system.md` | Active freeze anchor | `AudioEngineV2.ts`, `MicrophoneManager.ts`, `patchV1.ts` | V2-родословная не помечена исторической |
| `audio-engine.md` | (нет статуса) | `js/audio-engine.js`, `patchV1.ts`, `docs/AUDIO_ENGINE_SPEC.md` | ссылки на снесённое |
| `n-stem-architecture.md` | ✅ IMPLEMENTED | `AudioEngineV2.ts` | тело помечено `🏭 V2-эра`, ссылка остаётся мёртвой |
| `frozen-zones-v2.md` | 🕰️ исторический (сам объявил) | 8 | ожидаемо |
| `architecture-map-2.1.md` | 🕰️ SUPERSEDED | 11 | ожидаемо |
| `interaction-schema-2.1.md` | 🕰️ SUPERSEDED | 27 | ожидаемо |
| ADR-0001/0002/0004/0006/0015 | исторические/предложенные | 3/3/4/1/1 | ожидаемо |
| ADR-0003/0011/0014 | proposed | 2/2/1 | историческая запись, но ссылки стоит починить |
| `w11-visual-boot-theming.md` | ❄️ FROZEN | 3 | исторический |
| `lrc-parser-service.md` | 🕰️ исторический | 1 | ожидаемо |

---

## 2. Содержательный дрейф живых доков (не только пути)

| Док | Утверждение | Код | Тяжесть |
|---|---|---|---|
| `transport-v3.md:21-26` | 5 состояний `IDLE→PLAYING→PAUSED→ERROR` | `TransportState = idle\|ready\|playing\|paused\|ended`; ERROR нет | 🔴 |
| `transport-v3.md:32` | `TransportV3.ts` = **5 042 строки** | **323** | 🔴 ×15 |
| `transport-v3.md:42,46,49,58` | `init()`, `_isPlaying`, `isPlaying`, `recover()` | ни одного члена нет | 🔴 |
| `transport-v3.md:4,65` | 30 модулей / ~4 914 строк | 28 прод-модулей / 4 857 строк (+ тесты) | 🟡 |
| `central-bridge.md:16,35,43` | `V2Adapter.delegateSync()` | `stem-engine-sync.ts` → `pipeline.*` | 🔴 |
| `central-bridge.md:42,44` | 164 строки, 6 тестов | 250 строк, 4 `it(` | 🟡 |
| `central-bridge.md:58` | `src/bridges/*` ❄️ FROZEN | каталога нет | 🔴 |
| `eventbus-v2.md:66-68` | Dedup 50 мс · Error isolation · source-tag `'v2'\|'v3'` | в `event-bus.ts:18-50` нет ни дедупа, ни try/catch, ни source | 🔴 |
| `eventbus-v2.md:42` | ~19 wrappers в работе | 17 файлов, 16 зарегистрированы, 1 сирота | 🟡 |
| `init-registry.md:19,47` | `registerInit('id', { init })` | `registerInit({ id, init })` — одноаргументный | 🟠 |
| `zip-pipeline.md:108` | Authority `handleExportZip()` в SyncEditorPanel | логика в `zip-export.service.ts:42` | 🟠 |
| `zip-pipeline.md:43-47,81-82` | экспорт `scenes/` + `export.json.scenes` | экспорт пишет только `backgrounds`; импорт ждёт scenes → круговой путь несимметричен | 🔴 |
| `zip-pipeline.md:21` | ZIP ≤ 50 MB | скачивание 300 MB | 🟠 |
| `monitor-mix-v2.md:72,319,366` | 420 / 545 / 919 строк | 1 224 / 560 / 771 | 🟠 |
| `monitor-mix-v2.md:63-77` | владелец — legacy `monitor-mix.js` | фасад `MonitorEngine`, но legacy ещё грузится | 🟠 |
| `slot-matrix-system-v2.2.md` | `MAX_SUB_BLOCK_LINES=4`, `TransitionPreset` старая форма | 6, форма другая (`transition-preset.types.ts`) | 🔴 |
| `slot-matrix.md:24,29,34,35,109` | 1 488 строк; use 196; groups 193; canvas 214; dead-import | 1 489; 197; 194; 213; импорта нет | 🟡 |
| `styles-system.md:41` | тема в `ThemeSelector.tsx` | файла нет | 🔴 |
| `dock-standard.md:72…384` | PianoOverlay — компонент дока | удалён, вместо него PitchTab | 🔴 |
| `dock-standard.md:101-106` | вкладки Studio/Quest/Split/Styles/Notes | нет Show и Billy, реально зарегистрированных | 🟠 |
| `block-scenes-editor.md:228` | «Custom tab UI not yet implemented» | реализован, но недостижим | 🟡 |
| `practice-experience-layer.md` | сцены/карточки (2024) | не описывает текущий practice-session слой | 🟠 |
| `takes-system.md:145,879-881` | learner popover = stable-2 only | 5 карточек, smoke виден | 🟠 |
| `takes-system.md:892` | 5 recipes | 7 | 🟠 |
| `takes-system.md:416 vs :867` | «not session-only» vs «session-only» | второе верно | 🟠 внутреннее противоречие |
| `block-first-lyrics-sync.md:24-36` | `blockFirstLineSync` ≈163 строки, forward-поиск | 4-pass DP/CGP/Orphan, ≥2260 строк | 🔴 |
| `reactive-lyrics-foundation.md:124-125,291` | `trigger.bridge.ts`; SyncLyrics на `getActiveWordForLine` | файла нет; своя hold-реализация | 🟠 |
| `auto-lyrics-master-architecture.md:388` | ядро 2 152 строки | ≥2260 | 🟡 |
| gwen3 `02-CONTRACT` §5 | «Пороги не хардкодятся» | `hit-signal.ts:216-235` хардкодит 7 / 0.5 / 600 | 🔴 |

---

## 3. Обратный дрейф: код есть, доки молчат

| Код | Строк | Доков |
|---|---:|---|
| `components/pitchviz/` (PitchCanvas, useLivePitchFeed, contract, октавные слои) | 6 961 | **0 файлов** в `docs/architecture` упоминают pitchviz/PitchCanvas/RehearsalRail (grep) |
| `sandbox702/pitchline/` (продуктовая линия F1) | 2 400+ | нет отдельного архитектурного дока; контракт живёт в шапке `contract.ts` |
| `src/audio/engine-v3/monitor/` AutoMix/Pulse | ~350 | `monitor-mix-v2.md:478` сам признаёт недокументированность |
| `src/sandbox702/pitch/` лаборатория (21 модуль) | 3 293 | нигде не описана как лаборатория |
| `src/catalog/feed/*` | ~1 500 | фид-док `feed-social-v2.md` упоминает Wave 2, но не карту файлов |

**Итог:** документация сильна там, где писал конвой (архитектура ядра, ADR), и слепа там, где код писали быстрыми итерациями (pitchviz, sandbox702, monitor UI). Это не «плохие доки» — это две разные скорости производства.

---

## 4. Принципы починки

1. **Живой док обязан иметь статус-строку**, которую проверяет CI (`verify:docvis`). Без неё док считается обещанием.
2. **Мёртвую ссылку нельзя оставлять в живом доке**: либо удалить строку, либо пометить `🕰️ снесено <дата>`.
3. **Числа (строки, модули, тесты) не писать руками** — они гниют за неделю. Ссылаться на команду замера.
4. **Один факт — один владелец-док.** `sync-system.md` и `block-first-lyrics-sync.md` описывают одно и то же по-разному; канон должен быть один.
5. **Код-без-дока** закрывать не описанием всего, а паспортом зоны: назначение, слои, контракт, где тесты.
