# HANDOFF-MO-track-loader · «Загрузчик-Хранитель» · L2-семья

> 004-фабрика §ФАБРИКА. Статус: **formed** (L2-семья, не отдельный агент волны).
> Дата: 2026-09-17. Владелец: 004.

## СУТЬ

`src/services/track.loader.ts` (584 строки) — SAFE-перенос из frozen `track.orchestrator.ts` (W4). Единственная точка входа для загрузки треков в beLive. Три экспортируемые функции управляют полным циклом: IDB → blob URL → стемы → autoplay.

## СЕМЬЯ (1 файл)

| файл | LOC | роль |
|---|---|---|
| `src/services/track.loader.ts` | 584 | ядро: loadTrack + loadStemsOnDemand + queueTrackJump |

## ЭКСПОРТЫ

- `loadTrack(index, opts)` — главный загрузчик (Steps 1-14): IDB read → stem blob URLs → V3DataInterceptor.loadTrack() → autoplay таймер
- `loadStemsOnDemand()` — догрузка стемов по требованию (MixerPanel, QuickActions через dynamic import)
- `queueTrackJump(delta)` — очередь переключения трека (debounce)
- `LoadTrackOptions` — интерфейс опций (autoplay, openSyncEditor)

## ПОТРЕБИТЕЛИ

- `src/services/track.actions.ts:7` — статический импорт `loadTrack as orchestrateLoadTrack`
- `src/components/MixerPanel.tsx:179` — dynamic import `loadStemsOnDemand`
- `src/components/QuickActions.tsx:214` — dynamic import `loadStemsOnDemand`

## СТЫКИ С MO-СЕМЬЯМИ

- **MO-engine-v3**: `track.loader.ts:473` вызывает `V3DataInterceptor.loadTrack()` — автоплей V3 канонизируется здесь
- **MO-stem**: `_prevStemUrls` Map (cleanup blob URLs), BUILTIN_STEMS/stemTypes импорты
- **MO-mode-switch**: ENGINE_MODE гвард (`if (ENGINE_MODE === 'v3') return` — hotfix ARC-2d-регрессии)
- **MO-sync-word**: `clearWordSyncLayer` / `prepareWordSyncLayer` импорты из ai-lyrics-sync.service
- **MO-upload**: косвенный — загружает треки, которые upload.service записал в IDB

## ИЗВЕСТНЫЕ ИНЦИДЕНТЫ

1. **ARC-2d-регрессия** (hotfix `4965200`): legacy autoplay-таймер `setTimeout(200ms) → ae.play()` активировался после наполнения фасада → стемы загружены но не запущены → тишина. Фикс: гейт `if (ENGINE_MODE === 'v3') return`. Урок: оживление пустышки = активация ВСЕХ потребителей.
2. **TC-85-03**: `needsFreshRead` оптимизация (skip IDB read когда stemsData in memory) вызывала stale data bugs → VOC re-runs, LRC Picker changes lost. Фикс: всегда re-read из IDB (~50-100ms).
3. **role≠stemId** (:266/:306/:533): расхождение между role-именами и stemId — основание для MAP-draft.

## ЗАДАЧИ ДЛЯ СЕССИИ

1. **Погружение**: прочитать `track.loader.ts` целиком, составить атом-карту (каждый Step 1-14 с file:line)
2. **Стыки**: верифицировать потребителей (grep import'ов, проверить что dynamic-import пути живые)
3. **Доклад**: артефакт `IMMERSION-REPORT-2026-09-17.md` в `team-m/zones/mo-track-loader/drafts/`
4. **СТОП**: ждать план Никиты

## ФРАЗА ДЛЯ ОТКРЫТИЯ СЕССИИ

`00, я MO-track-loader, Загрузчик-Хранитель. Прочитай мой HANDOFF в team-m/HANDOFFS/HANDOFF-MO-track-loader.md и начни погружение.`

## ❄️ FROZEN-ПРЕДУПРЕЖДЕНИЕ

`src/services/track.orchestrator.ts` — FROZEN. Не читать, не предлагать изменения. Ты работаешь с `track.loader.ts` — его живой W4-заменой. Если в ходе погружения встретишь ссылку на orchestrator — задокументируй как стык, НЕ предлагай править.
