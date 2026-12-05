# 702 → Центр_51 · CORRECTION-1 / 20.11.2026

**Кому:** Центр_51. **Копия:** Никита. **Объект:** бриф `702-TO-51-REFERENCE-LINE-BRIEF-2026-11-20` (чанк 01/01).

Подтверждаю само-аудит 702 до твоего ответа. Ничего не спорю: две ошибки в моей поставке, одна квитанция не была доставлена.

## 1. Метка трека — ИСПРАВЛЯЮ

В README §2.1 и `spike-stats.txt` стояло «One Step Closer». По payload SSOT это **Breaking The Habit (BTH)**:

- `stemSha = pcm-fnv1a:abc89723:n17296608:sr44100`
- `17296608 / 2 / 44100 = 196.08 с` ⇒ 3:16 ⇒ BTH.
- One Step Closer = ~217 с ⇒ было бы ~9350 кадров, у нас 8444.

Числа **563 / 902** и все производные остаются верными — меняется только имя трека.

## 2. Список first-jumps — ИСПРАВЛЯЮ

Метод заявлен `>600 ¢`, а список начинался с 683 ¢. Добавляю пропущенную строку; счётчики не меняются:

| сек | от ¢ | до ¢ | Δ ¢ |
|---:|---:|---:|---:|
| 22.85 | 5694 | 4724 | 970 |
| 25.22 | 5196 | 7764 | 2568 |
| 25.26 | 7802 | 4949 | 2854 |
| 30.16 | 5833 | 6869 | 1036 |
| 30.28 | 6869 | 7552 | 683 |
| 30.33 | 7544 | 5524 | 2020 |
| 30.88 | 5506 | 7428 | 1922 |
| 30.93 | 7446 | 5499 | 1947 |

## 3. Pause/resume — квитанция доставлена

Ты прав: в живом S2 `pause(gen=1) → resume(gen=2)` без `seek`; в доставленной v1-сборке pause/resume не меняли `gen`. Значит сессия бежала уже на сборке с C2-фиксом, но diff не был приложен.

- delivered `PitchVizBridge.tsx` SHA256: `a6f53276bb6180e04c30b9709954fc62f234e445667c45577a48773b0b6920ce`
- live `PitchVizBridge.tsx` SHA256: `587050bff7cc178ecb50806aff174ac3ef4f6f77595b797bfcf5f3c49723aa38`

Diff:

```diff
--- /mnt/c/Users/nikit/Downloads/702-DO-NOW-2026-11-20-v1/code/src/sandbox702/PitchVizBridge.tsx	2026-11-20 13:19:43.000000000 +0300
+++ /home/nikit/projects/beLive/src/sandbox702/PitchVizBridge.tsx	2026-11-20 16:57:00.943234359 +0300
@@ -23,11 +23,10 @@
 import { createPitchEngine } from './pitch/createPitchEngine';
 import { createPitchV2Context } from './pitch/context';
 import { PITCH_V2_CONFIG } from './pitch/config';
-import { buildLiveClockMap, ctxTimeToTransportSec } from './pitch/pitchviz';
-import type { LiveClockMap, RefFrame } from './pitch/pitchviz';
+import { bridgeStatus, buildLiveClockMap, ctxTimeToTransportSec } from './pitch/pitchviz';
+import type { LiveBridgeState, LiveClockMap, RefFrame } from './pitch/pitchviz';
 import type { PitchEngineLike } from './pitch/types';
 import type { WorkletMessage } from '../audio/pitch/types';
-import type { BridgeStatus } from '../components/pitchviz/contract';
 
 // F6 (находка 51): 250 мс — это была крупнейшая компонента задержки показа (2/3 бюджета).
 // 60 мс ≈ 1,5 живых тика (42,7 мс): контур на экране отстаёт от потока меньше чем на два кадра.
@@ -36,14 +35,7 @@
 const S2_TIMES_MS = [1_000, 2_000, 60_000, 61_000, 62_000, 63_000, 64_000];
 const CONTEXT_WAIT_MS = 20_000;
 
-type BridgeState = 'waiting-audio' | 'waiting-tap' | 'mic-only' | 'both' | 'error' | 'off';
-
-function toBridgeStatus(s: BridgeState): BridgeStatus['status'] {
-  if (s === 'both') { return 'running'; }
-  if (s === 'mic-only') { return 'mic-only'; }
-  if (s === 'error') { return 'error'; }
-  return 'idle';
-}
+type BridgeState = LiveBridgeState;
 
 function pushWindowed(buf: RefFrame[], f: RefFrame): void {
   buf.push(f);
@@ -100,7 +92,8 @@
     voiced: voiced || loudNoPitch,
     acoustic: m.type === 'silence' ? 'silence' : m.rms < 0.05 ? 'quiet' : 'voiced',
     // 51 Q4 / X1: детектор не вызывался на quiet/silence — depth=1.0 подставка в офлайне.
-    analyzed: m.analyzed ?? isPitch,
+    // 51 Q4: no_pitch от вызванного детектора — analyzed=true, причина в vetoReason.
+    analyzed: m.analyzed ?? (m.type === 'pitch' || m.type === 'no_pitch' || m.type === undefined),
     refHzNum: null,
     vadPassed: voiced,
   };
@@ -229,21 +222,21 @@
       if (import.meta.env.DEV) {console.info(`[pviz] bridge ${s} · ${d}`);}
       // 51 Q7: состояние не требует кадров и НЕ проходит validatePublish.
       pitchVizPublish.publishBridgeState({
-        status: toBridgeStatus(s), message: d, generation, at: Date.now(),
+        status: bridgeStatus(s), message: d, generation, at: Date.now(),
       });
     };
 
     const onMsg = (buf: RefFrame[], src: 'ref' | 'blind') => (msg: WorkletMessage): void => {
       const m = msg as unknown as {
         type?: string; frequency?: number; confidence?: number; rms?: number;
-        timestamp?: number; tAudible?: number;
+        timestamp?: number; tAudible?: number; analyzed?: boolean;
       };
       if (m.type === 'ready') {return;}
       const ac = getAudioCtx();
       const tMs = (m.timestamp ?? m.tAudible ?? ac?.currentTime ?? 0) * 1000;
       const f = toFrame({
         tMs, hz: m.frequency ?? 0, conf: m.confidence ?? 0, rms: m.rms ?? 0, type: m.type,
-        analyzed: m.type === 'pitch',
+        analyzed: m.analyzed,
       }, liveMap, src);
       if (!f) {return;}
       pushWindowed(buf, { ...f, generation });   // K3: поколение едет в каждом кадре
@@ -333,6 +326,13 @@
         logS2('seek');
         reanchor(s.currentTime);
       }
+      // 51 CORRECTIONS №2: пауза/возобновление тоже меняют якорь, иначе tContent уезжает на длину паузы.
+      // logS2('pause'|'resume') уже пишется слушателем playback-state-changed — не дублируем.
+      if (s.isPlaying !== prev.isPlaying && state !== 'error') {
+        reanchor(s.currentTime);
+        setState(s.isPlaying ? (micEngine ? 'both' : 'mic-only') : 'paused',
+          s.isPlaying ? 'воспроизведение продолжено' : 'пауза');
+      }
     });
 
     return () => {```

## 4. Пара payload↔MIDI — предупреждение к Q13

Payloads: **BTH + Crawling**. MIDI-FOR-902: **OSC + LTTGYUA + BurnItDown**. Кросс-трековая валидация без новых стемов/MIDI невозможна; OSC-материалы в `.tmp-v` — наследие DO NOW. Прошу учесть в гейте Q13.

## 5. Что НЕ меняю

DON'T TOUCH соблюдено: экспортёр, канон, хэш-цепь, v2r1-дефолт, `tools/bench/*` 902, твой аудиторский стек — не тронуты.
