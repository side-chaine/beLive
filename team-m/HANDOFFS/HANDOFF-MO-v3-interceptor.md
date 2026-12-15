# HANDOFF-MO-v3-interceptor · «Интерсептор-Хранитель» · L2-семья

> 004-фабрика §ФАБРИКА. Статус: **formed** (L2-семья, не отдельный агент волны).
> Дата: 2026-09-17. Владелец: 004.

## СУТЬ

`src/audio/engine-v3/integration/V3DataInterceptor.ts` (275 строк) — мост между IDB-данными трека и V3-пайплайном. Загружает стемы (instrumental/vocals/individual) в StemOrchestrator через HybridPipelineService, управляет автоплеем через TransportV3. Чистая логика загрузки, намеренно отвязанная от EventBus.

## СЕМЬЯ (1 файл)

| файл | LOC | роль |
|---|---|---|
| `src/audio/engine-v3/integration/V3DataInterceptor.ts` | 275 | ядро: loadTrack + attachPipeline + disposeAll |

## ЭКСПОРТЫ

- `class V3DataInterceptor` — главный класс (constructor: ctx, orchestrator, transport)
  - `attachPipeline(pipeline)` — подключить HybridPipeline для WASM-загрузки (REGIME 3)
  - `loadTrack(record: TrackRecord): Promise<LoadResult>` — параллельный decode + загрузка стемов
- `interface TrackRecord` — схема данных: instrumentalData/Type, vocalsData/Type, stemsData
- `interface LoadResult` — loadedStemIds[] + failedStemIds[]
- `const MAX_MUSIC_STEMS = 6` — drums, bass, keys, guitar, backing, other
- `const MASTER_CLOCK_STEM_ID = 'instrumental'`

## ПОТРЕБИТЕЛИ

- `src/main.tsx:11` — статический импорт из engine-v3/index
- `src/main.tsx:118` — инстанцирование: `new V3DataInterceptor(ctx, transport.orchestrator, transport)`
- `src/main.tsx:224` — комментарий: `loadTrack() медленный (addBuffers → AudioWorklet postMessage может зависнуть)`
- `src/audio/engine-v3/index.ts:23` — re-export
- `src/services/track.loader.ts:473` — вызов внутри loadTrack (V3 autoplay канонизирует interceptor)
- `src/foundation/event-bus/wrappers/position-sync.ts:41` — комментарий: «грузит стемы до авто-старта V3, state остаётся idle»
- `src/foundation/event-bus/wrappers/audio-reactive.ts:157` — комментарий: «loadedStems = список стемов нового графа (V3DataInterceptor:224)»

## СТЫКИ С MO-СЕМЬЯМИ

- **MO-engine-v3**: прямой член семейства (integration/). StemOrchestrator + TransportV3 + HybridPipelineService — все три зависимости из core/pipeline
- **MO-track-loader**: track.loader.ts:473 вызывает interceptor.loadTrack() — стык двух L2-семей
- **MO-stem**: загружает individual stems (stemsData), BAC-002 правило: «other» must never be silently dropped by slice(0,6)
- **MO-mode-switch**: ENGINE_MODE гварды (V3 vs legacy) определяют, какой путь загрузки активен
- **MO-transport**: TransportV3.stop()/play() вызываются внутри loadTrack() — Н-1 dual-transport

## КЛЮЧЕВАЯ ЛОГИКА (из шапки файла)

```
Decode order: PARALLEL, not instrumental-first. Nothing downstream reads
instrumental's decode-completion as a timing signal anymore (that was the retired
FR-004/HTMLAudioElement world) — HybridClock is performance.now()-based and
StemOrchestrator.duration simply reads whatever is in the map once everything has
settled. Serializing would only make total load time longer for no correctness benefit.
```

- Generation-гвард (`_loadGeneration`) — stale load aborted при переключении трека
- MX-01: если есть individual stems → skip instrumental master (иначе phasing)
- BAC-002: «other» stem никогда не дропается тихим срезом

## ЗАДАЧИ ДЛЯ СЕССИИ

1. **Погружение**: прочитать `V3DataInterceptor.ts` целиком, атом-карта loadTrack flow (Steps: reset → stop → build jobs → parallel decode → addBuffers → auto-play)
2. **Стыки**: верифицировать main.tsx:118 (как создаётся), track.loader.ts:473 (как вызывается), event-bus wrappers (комментарии vs реальность)
3. **Доклад**: артефакт `IMMERSION-REPORT-2026-09-17.md` в `team-m/zones/mo-v3-interceptor/drafts/`
4. **СТОП**: ждать план Никиты

## ФРАЗА ДЛЯ ОТКРЫТИЯ СЕССИИ

`00, я MO-v3-interceptor, Интерсептор-Хранитель. Прочитай мой HANDOFF в team-m/HANDOFFS/HANDOFF-MO-v3-interceptor.md и начни погружение.`

## ❄️ FROZEN-ПРЕДУПРЕЖДЕНИЕ

Не трогать: `src/audio/core/AudioEngineV2.ts`, `src/audio/compat/patchV1.ts`, `src/bridges/*`, `src/services/track.orchestrator.ts`. Ты работаешь внутри `engine-v3/integration/` — это живой V3-слой, НЕ frozen. Если встретишь ссылки на V2-путь — документируй как стык, не предлагай править.

</content>