# MO-TOPOLOGY · карта связей 16 MO-агентов · 004 · 2026-09-18

> **Основание:** §границы/§стыки каждого HANDOFF-MO-*.md (факты 004, не мнения).
> **Назначение:** машинное правило параллели директивы `DIRECTIVE-SB-MO-2026-09-18.md` §5:
> два МО можно запускать параллельно ⟺ **НЕТ ребра** в этой матрице **И нет общих файлов** в ядрах.
> **Состояние:** DRAFT (до маркера «Z2-применена+cron»), как MO-REGISTRY-draft.

## Легенда

`●●` ядро-прямая (прямой импорт/общее ядро — самая опасная пара для параллели)
`●` стык-граница (договор между агентами — конфликт возможен, ниже риск)
`○` односторонняя мина (один читает чужое — асимметричный риск)
`·` связи нет

## Матрица смежности (16×16, симметричная)

Порядок: по волнам плана 201 (W1→W6), L2-семьи — в конце.

```
      dk  lp  md  st  pr  e3  up  tr  sw  ly  we  ur  ss  us  tl  vi
 dk    -  ●   ●   ●   ○   ●   ·   ●   ●   ·   ·   ·   ·   ·   ·   ·
 lp    ●   -   ●   ·   ●●  ·   ·   ●●  ·   ·   ·   ·   ·   ·   ·   ·
 md    ●   ●   -   ●   ●   ●   ·   ●   ·   ·   ·   ·   ●   ·   ·   ●
 st    ●   ·   ●   -   ●●  ●●  ●●  ·   ·   ·   ·   ·   ·   ·   ●●  ●
 pr    ○   ●●  ●   ●●  -   ·   ·   ●●  ·   ●   ·   ●●  ·   ·   ·   ·
 e3    ●   ·   ●   ●●  ·   -   ·   ●●  ·   ·   ·   ·   ·   ·   ●●  ●●
 up    ·   ·   ·   ●●  ·   ·   -   ·   ●   ●●  ·   ·   ·   ·   ·   ·
 tr    ●   ●●  ●   ·   ●●  ●●  ·   -   ·   ·   ·   ·   ·   ·   ·   ●
 sw    ●   ·   ·   ·   ·   ·   ●   ·   -   ●●  ·   ·   ·   ·   ●●  ·
 ly    ·   ·   ·   ·   ●   ·   ●●  ·   ●●  -   ·   ·   ·   ·   ●   ·
 we    ·   ·   ·   ·   ·   ·   ·   ·   ·   ·   -   ●   ·   ·   ·   ·
 ur    ·   ·   ·   ·   ●●  ·   ·   ·   ·   ·   ●   -   ●   ●   ·   ·
 ss    ·   ·   ●   ·   ·   ·   ·   ·   ·   ·   ·   ●   -   ●   ·   ·
 us    ·   ·   ·   ·   ·   ·   ·   ·   ·   ·   ·   ●   ●   -   ·   ·
 tl    ·   ·   ●   ●●  ·   ●●  ·   ·   ●●  ●   ·   ·   ·   ·   -   ●●
 vi    ·   ·   ●   ●   ·   ●●  ·   ●   ·   ·   ·   ·   ·   ·   ●●  -
```

**Ключи:** dk=dock · lp=loop · md=mode-switch · st=stem · pr=practice · e3=engine-v3 · up=upload · tr=transport · sw=sync-word · ly=lyrics · we=welcome · ur=user-room · ss=session-SP · us=usage · tl=track-loader (L2) · vi=v3-interceptor (L2)

## Валентность (кто хаб, кто лист)

| МО | Рёбер | Класс | Параллель |
|---|---|---|---|
| mode-switch | **8** | хаб | ❌ только одиночно |
| dock | 7 | хаб | ❌ |
| stem | 7 | хаб | ❌ |
| engine-v3 | 6 | хаб | ❌ |
| practice | 6 | хаб | ❌ |
| transport | 6 | хаб | ❌ |
| track-loader (L2) | 6 | хаб | ❌ |
| v3-interceptor (L2) | 5 | середняк | ⚠️ с оглядкой |
| loop | 4 | середняк | ⚠️ |
| sync-word | 4 | середняк | ⚠️ |
| lyrics | 4 | середняк | ⚠️ |
| user-room | 4 | середняк | ⚠️ |
| upload | 3 | середняк | ⚠️ |
| session-SP | 3 | середняк | ⚠️ |
| usage | 2 | **лист** | ✅ |
| welcome | 1 | **лист** | ✅ |

**Всего 38 рёбер.**

## Ребра с доказательствами (главные провода)

| От → К | Тип | Провод | file:line |
|---|---|---|---|
| engine-v3 ↔ stem | ●● | мост V3↔стем-стор, stem.store — ядро MO-stem | `stem-engine-sync.ts:211` |
| engine-v3 ↔ transport | ●● | HybridClock + StemOrchestrator; TransportV3 — спорная граница | `TransportV3.ts:317` |
| engine-v3 ↔ track-loader | ●● | loadStemsOnDemand — клиент pipeline | `track.loader.ts:491` |
| engine-v3 ↔ v3-interceptor | ●● | живёт внутри engine-v3/integration/ | `V3DataInterceptor.ts` |
| stem ↔ track-loader | ●● | прямой импорт useStemStore (УЗ-1) + role≠stemId (мёртвый 'music') | `track.loader.ts:12,266,306,533` |
| stem ↔ upload | ●● | stemDisplayOrder: upload пишет `{label}`, store ждёт `{position}` | `upload.service.ts:1135` ↔ `stem.store.ts:317` |
| stem ↔ practice | ●● | captureSnapshot-дедуп + volume-restore | `practice-session.store:82-96,129-134` |
| stem ↔ mode-switch | ● | volume-policy MODE_STEM_POLICIES | `mode-events.ts` |
| stem ↔ dock | ● | неоны дона потребляют стем-анализаторы | deck-слой |
| stem ↔ v3-interceptor | ● | стык | engine-v3 integration |
| loop ↔ transport | ●● | LoopEngineV3 — мост повтора | `LoopEngineV3:88` |
| loop ↔ practice | ●● | K-A «двойная система практики» (PLAY → молчаливый авто-пасс) | Z2-цепь убийца №1 |
| loop ↔ mode-switch | ● | loop-events подписан на mode-changed | `loop.events:95` |
| sync-word ↔ lyrics | ●● | граница слово vs строка (cue vs fill) | `wordSync.store:87-121` |
| sync-word ↔ track-loader | ●● | гидратация word-sync при загрузке | `track.loader.ts:5-7,79,440` |
| **sync-word ↔ upload** | **●** | **line-map/types зовут upload-сервис** | **`upload.service.ts:7,10`** |
| lyrics ↔ upload | ●● | LYRICS-JSON-DROP: extractExportJsonLyrics + auto-lyrics | `upload.service.ts:215-218` |
| lyrics ↔ track-loader | ● | гидрация лирики | track.loader |
| lyrics ↔ practice | ● | третья система событий (document жив / eventBus мёртв) | practice-семья |
| practice ↔ user-room | ●● | elo/streak/rehearsals — кто инкрементирует | `metrics.store.ts:33-41` |
| practice ↔ transport | ●● | interruptPracticeSession + K-A Space-PLAY | transport-ядро |
| practice ↔ dock | ○ | practice-нейминговая мина (гейт по EXERCISE-store) | однонаправленная |
| user-room ↔ welcome | ● | вход в комнату после лендинга | `user-profile.store:227` |
| user-room ↔ session-SP | ● | будущий источник «сыграно с педагогом» | волна-3 |
| user-room ↔ usage | ● | user-profile — кто юзер (будущий тариф) | волна-3 |
| session-SP ↔ usage | ● | будущий биллинг сессий | волна-3 |
| session-SP ↔ mode-switch | ● | режим live/rehearsal на время сессии | mode-семья |
| dock ↔ transport | ● | TransportPanel: ДВ/z-инвариант=dock, семантика=transport | док-граница |
| dock ↔ sync-word | ● | sync-слой принадлежит B08/MO-sync-word | док-граница |
| dock ↔ engine-v3 | ● | deck/modules.ts — мёртвые вкладки | deck-слой |
| dock ↔ mode-switch | ● | App-развилки, fingerprint-дедуп | App.tsx |
| track-loader ↔ v3-interceptor | ●● | track.loader — потребитель интерсептора | `track.loader.ts:473` |
| track-loader ↔ mode-switch | ● | стык | — |
| transport ↔ v3-interceptor | ● | стык | — |
| mode-switch ↔ v3-interceptor | ● | стык | — |

## Применение правила параллели к волнам плана 201

Правило: пара разрешена ⟺ нет ребра И нет общих файлов ядер.

| Волна (план 201) | МО | Ребра ВНУТРИ волны | Вердикт |
|---|---|---|---|
| W1 пилот | track-loader | — | ✅ одиночно |
| W2 малые | welcome, usage | **0** | ✅ **чистая пара** — идеальная первая параллель |
| W3 средние | v3-interceptor, user-room, lyrics | **0** (vi↔ur, vi↔ly, ur↔ly — все пусты) | ✅ **чистая тройка** — план скромничал, можно втроём |
| W4 плотные | session-SP, sync-word, upload | **1**: `sync-word ↔ upload` ● | 🔴 **тройка НЕ валидна** — sync-word и upload делят стык; session-SP можно с любым одним |
| W5 живые | dock, loop, mode-switch, stem, practice | **9** (плотный кластер) | 🔴 **только последовательно** — это 5 раундов, не одна волна |
| W6 ядро | transport → engine-v3 | **1** ●● | ✅ последовательно (стрелка в плане верна) |

### 🔴 Поправка к плану 201 (Wave 4)

План выставил W4 как «session-SP · sync-word · upload» одной волной. По правилу §5 директивы
эта тройка **нелегальна**: `sync-word ↔ upload` несут ребро (`upload.service.ts:7,10` —
line-map/types зовут upload-сервис). Слияние двух таких веток = гарантированный конфликт.

**Починка (вариант — на усмотрение CEO):**
- **W4a:** session-SP + sync-word (параллель, рёбер 0)
- **W4b:** upload (после sync-word — или параллельно с session-SP, но НЕ одновременно с sync-word)
- либо **W4a':** session-SP + upload, **W4b':** sync-word — симметричный вариант

## Три контура (что схема показывает)

1. **Аудио-ядро** (плотный центр): engine-v3 ↔ stem ↔ track-loader ↔ transport ↔ loop ↔ v3-interceptor — 6 узлов, всё вокруг плеера. Любые два — конфликт.
2. **Лирика-синх:** sync-word ↔ lyrics ↔ track-loader ↔ upload — второй кластер; соединяется с первым **только** через track-loader (он и L2-семья, и мост).
3. **Волна-3** (welcome, user-room, session-SP, usage) — рыхлая периферия; единственный сильный провод к ядру = `practice → user-room` (metrics).

## ⚠️ Стыки-сироты (провода есть, агента-владельца нет)

Эти семьи тянут провода в MO-зоны, но сами не сформированы — кандидаты в следующие L2/L3:

| Сирота | К кому тянет провод | Что делать |
|---|---|---|
| `idb.service` (персист) | lyrics, sync-word, upload, user-room, welcome | L2-семья (как track-loader) |
| `triggers/` (10 файлов) | sync-word (детектор идёт по word-sync) | L2-семья или поглотить в sync-word |
| `blocks/` + tagged-lyrics.parser | lyrics (граница) | L2-семья |
| `mvsep-пара` (mvsep.service + polling) | upload (соседнее ядро) | L2-семья |
| `position-sync` + `audio-reactive` | v3-interceptor (потребители) | L3-строки в MAP |
| `deep-link.service` | session-SP (вход в сессию) | L2-семья; 🔴 G-1 — клиентское подписывание |
| monitor-mix (js/monitor-mix.js:206) | engine-v3 (перебитый провод) | L3-строка |
| `show` (ShowEditor) | dock (граница show = B03/MO-show) | семья-сирота из MAP-167 |

— 004 · 2026-09-18 · матрица построена из §границы/§стыки хендофов; поправку Wave 4 выдать CEO (beLive) отдельным блоком
