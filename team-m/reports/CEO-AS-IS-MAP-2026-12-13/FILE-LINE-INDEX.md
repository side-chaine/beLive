# FILE-LINE-INDEX · HEAD d4b3ade

blob SHA = `git rev-parse HEAD:<path>` на момент скаута 007.

| файл | ключевые строки | blob | что |
|---|---|---|---|
| `src/components/RehearsalRail.tsx` | 36-82, 165, 168, 169, 173, 209-222, 213, 218, 240-266 | `70e77729a062` | хост: источники данных, explicit, compact/fullscreen props, useF1Reference |
| `src/components/RehearsalRail.module.css` | (стили рейла) | — | рейл |
| `src/components/pitchviz/PitchCanvas.tsx` | 54, 82, 91-92, 196-230, 237-298, 302-471, 565, 671-675, 1097, 1123, 1167-1221, 1368-1406 | `7f465e25398a` | Canvas: payload, viewport, RAF, painter selection, F1 painter |
| `src/components/pitchviz/PitchFullscreen.tsx` | 27-57, 94-104, 113 | `f3a483df3b3b` | fullscreen overlay: span, portal, keyboard |
| `src/components/pitchviz/useLivePitchFeed.ts` | 27, 29, 77-79, 108, 148, 277-282, 290-339, 453-560 | `426b5500d0dc` | адаптор store→React, throttle, подмена offline |
| `src/components/pitchviz/core.ts` | 21-22, 102-117 | `a14958ea9e10` | tSec/step/windowFor |
| `src/components/pitchviz/contract.ts` | 249-252 | `67a93a7614b1` | adaptPayload |
| `src/sandbox702/PitchVizBridge.tsx` | 33, 40-44, 118-156, 239-241, 244-318, 377-399, 412, 415-456 | `3b3109e465ba` | bridge-писатель: ref/voice публикация, clock, reanchor |
| `src/stores/pitchViz.store.ts` | 130-155, 157-159 | `0b786c5119f2` | хранилище публикаций |
| `src/sandbox702/pitchline/f1-precompute.service.ts` | 49, 107-235, 241-256 | `3a288a0719a2` | F1 singleton, persistent cache gate |
| `src/sandbox702/pitchline/f1-source.ts` | 14, 26-35, 50-52, 96-118, 131-182 | `f71f2b04562b` | F1 identity, clock, build, кэш |
| `src/sandbox702/pitchline/f1-persistent-cache.ts` | 79-101, 152-162 | `5b640a1640ba` | persistent key + IDB |
| `src/sandbox702/upcoming-notes.ts` | 204, 405, 514-582, 650, 698-766, 847-913, 954-965 | `4ce50f5e176b` | детектор, стабилизация, два сегментатора, кэши |
| `src/sandbox702/pitchline/buildContour.ts` | 44-76, 82-165 | — | чистый контур (F1 сегментация) |
| `src/sandbox702/pitchline/contract.ts` | 123-145 | — | DEFAULT_PARAMS 44.1k/1024 |
| `src/stores/pitch.store.ts` | 43, 65, 84-110, 122-142 | `43fec58963b3` | mic-store, throttle 100 мс |
| `src/audio/pitch/pitch-engine.ts` | 87-158, 162-194, 220-251, 345-357 | `5a0f6b648562` | mic/node движок, stamping |
| `src/audio/pitch/yin-processor.js` | 76-172 | `00ce02510985` | worklet YIN |
| `src/audio/pitch/yin-detect.ts` | 57-161 | `b5eef7de9246` | main-thread YIN |
| `src/sandbox702/pitchline/dev-diagnostics.ts` | 6, 25-31 | `d2960349fad6` | DEV-гейт |
| `src/sandbox702/pitchline/ab-variant.ts` | 1-22 | — | `?variant=X|Y` |

Проверка blob: `git rev-parse HEAD:src/components/pitchviz/PitchCanvas.tsx` и т.д.
