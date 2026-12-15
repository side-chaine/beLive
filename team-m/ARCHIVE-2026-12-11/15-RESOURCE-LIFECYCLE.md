# 🗄 ЖИЗНЕННЫЙ ЦИКЛ РЕСУРСОВ

**Срез 11.12:** машинный скан `src/` + `js/` (без тестов) по парам «создание/освобождение», с ручной проверкой каждого кандидата. Правило: ресурс без владельца и освободителя = утечка, даже если она медленная.

---

## 1. Матрица владельцев

| Ресурс | Создатели | Владелец | Освободитель | Дыры |
|---|---|---|---|---|
| **AudioContext** | `js/monitor-mix.js` · `utils/audio-context-manager.ts` · `sandbox702/latencyProbe.ts` · `audio/core/audioContext.ts` (singleton) · `sync/hooks/useWaveformData.ts:138` | `audioContext.ts` — общий синглтон | `audio-context-manager` и `latencyProbe` закрывают свои; синглтон не закрывается (по замыслу) | 🔴 `useWaveformData.ts:138` создаёт `new AudioContext()` как fallback и **никогда не закрывает**; на каждый load без живого движка — новый контекст |
| **ObjectURL** | 5 независимых реестров: `track.loader.ts:22,212-219` · `block-scene.service.ts:30-37` · `show.html.service.ts:5-25` · `show.image.service.ts:9-31` · `cover-art.service.ts:194-200` | никто единый | каждый по-своему | 🔴 `SyncEditorPanel.tsx:216-224` ZIP-скачивание без `revoke`; `sandbox702/preview/roll-preview.tsx:115` WAV-preview без `revoke`; в остальных — ревок при следующей загрузке, не при уходе |
| **MediaStream / micSource** | `MicSourceV3` (refcounted) | `main.tsx` публикует `__belive.micSource` | `release()` в destroy у `pitch-engine.ts:279-280`, `PitchEngineV2Adapter.ts:652-657`, takes/recording | 🟢 refcount с gen-гардом (ARC-2e); 🟡 оба движка питча могут одновременно держать один стрим |
| **AudioWorkletNode** | `yin-processor` · `pcm-capture` · Signalsmith stretch | адаптер/пул | `disconnect()` в destroy/dispose | 🟠 `pitch-engine.ts:8,139-143`: флаг `_workletLoaded` **модульный**, а не на контекст. Новый AudioContext после рестарта → `addModule` пропущен → `new AudioWorkletNode` упадёт |
| **setInterval / setTimeout** | 168 `setTimeout` в прод-коде | каждый эффект | большинство чистит | 🟡 балансный скан не нашёл системных утечек; `mvsep-polling.installWakeListeners` идемпотентен по флагу (`:371-378`) |
| **requestAnimationFrame** | `PitchCanvas` · `V3StatePublisher` · `LineV2Layer` · `TakesPanel` · 3 в `src/js/ui/ai-chat-ui.ts` | компоненты | `cancelAnimationFrame` в cleanup у основных | 🟡 `ai-chat-ui.ts:231,265,270` — одноразовые анимации без cancel (уйдут с элементом) |
| **window/document listeners** | десятки | модули/сторы | большинство в cleanup эффектов | 🟡 `stores/lyrics.store.ts:91-92,115` — на уровне модуля, без снятия (HMR-утечка); `js/*` — без снятия (легаси-срок жизни страницы) |
| **IndexedDB** | `idb.service.ts` (TextAppDB) · `js/track-catalog.js` (TextAppDB!) · `practice-journal/idb.ts` (beLive_journal) · `block-scene.service.ts` (beLive_scenes) | три базы, но **TextAppDB дважды** | каждая открывает сама | 🔴 P0-1: `js/track-catalog.js:48-59` открывает TextAppDB с v9 и при ошибке удаля��т её |
| **WebSocket / RTCPeerConnection** | `Rehearsal/services/*` | сервисы | `pc.close()` есть (`peer-connection.ts:221,236`); ws — проверить | 🟢/🟡 |

---

## 2. Найденные утечки

| # | Файл | Что | Тяжесть | Исправление |
|---|---|---|---|---|
| L-1 | `sync/hooks/useWaveformData.ts:138` | `const ctx = ae.audioContext \|\| new AudioContext()` — без `close()` | 🔴 | переиспользовать общий синглтон `getAudioContext()`; fallback запрещён |
| L-2 | `sync/components/SyncEditorPanel.tsx:216-224` | `URL.createObjectURL(blob)` → `a.click()`, без `revoke` | 🟠 | `revokeObjectURL` после клика (как в fallback-ветке `:271`) |
| L-3 | `sandbox702/preview/roll-preview.tsx:115` | WAV blob URL без `revoke` | 🟠 | ревок при следующем превью/unmount |
| L-4 | `audio/pitch/pitch-engine.ts:8,139-143` | модульный флаг `_workletLoaded` не привязан к AudioContext | 🟠 | `WeakSet<AudioContext>` загруженных контекстов |
| L-5 | `stores/lyrics.store.ts:91-92,115` | document-листенеры модульного уровня без снятия | 🟡 | регистрация в `init` + cleanup (HMR) |
| L-6 | `js/monitor-mix.js` | AudioContext без закрытия (легаси-срок жизни страницы) | 🟡 | уйдёт с js-слоем |
| L-7 | ObjectURL-реестры (5 штук) | нет единого владельца | 🟠 | один `ObjectUrlRegistry` с авто-ревоком по треку |

---

## 3. Вывод

Ресурсная дисциплина в новом коде в целом хорошая: refcount микрофона, закрытие контекстов в утилитах, очистка таймеров в эффектах. Дыры сосредоточены на **границах старых слоёв**: fallback-контексты, js-оболочки, разрозненные ObjectURL-реестры и двойное владение TextAppDB. Три из семи утечек уйдут сами со снятием js-слоя, четыре нужно починить в TS.
