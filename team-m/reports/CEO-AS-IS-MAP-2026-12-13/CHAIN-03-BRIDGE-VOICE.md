# CHAIN-03 · BRIDGE VOICE

тот же путь, voice-сторона

- **owner:** `PitchVizBridge.voiceBuf` (mic engine, source `blind`) → `publishVoice`; поле store `voice`; pass-through в `useLivePitchFeed`; painter `vf` в Canvas.
- **source identity:** mic engine в бридже (`createPitchEngine(...,'mic')`, `initFromMic`); `VoiceFrame` = урезанное подмножество `{tContent, f0Cents, conf, octUp, kStar, vetoReason, rms}` (`useLivePitchFeed.ts:277-282`).
- **time domain:** transport-миллисекунды, тот же `liveMap`, что у reference.
- **transformations:** worklet message → `toFrame(...,'blind')` (`unconfirmed = !voiced || blind`) → `pushWindowed(voiceBuf)` → `publishVoice(voiceBuf.slice())` каждый publish-tick; на consumer med7nc НЕТ (`voice: st.voice` как есть, `:329`).
- **publication points:** `pitchVizPublish.publishVoice` (`PitchVizBridge.tsx:276`; `pitchViz.store.ts:157-159`) → `setState({voice, publishedAt})` → `setData` → `paint(vf,'voice')` (`PitchCanvas.tsx:1392`).
- **loss points:** voice заменяется целиком каждый publish (merge нет); voice-публикация без meta; cap 600 s; буферы чистятся при смене tap; `toVoice` теряет `source/unconfirmed/voiced/acoustic` (`:277-282`); **Canvas пропускает voice целиком при `f1Reference !== undefined`** (`PitchCanvas.tsx:1368-1371`) → в рейле voice мёртв всегда (P0 #2); fullscreen badge считает только `data.ref`; повторные кадры могут перезаписывать один `tContent` (`:489` — дедуп по tContent).
- **lifecycle:** тот же bridge mount; mic engine создаётся после audio context, уничтожается в cleanup.
- **consumers:** compact Canvas, оба PitchFullscreen, `billyState` (читает voice у курсора).

**Evidence:** `PitchVizBridge.tsx:118-150,276,377-399 (3b3109e465ba)` · `pitchViz.store.ts:157-159 (0b786c5119f2)` · `useLivePitchFeed.ts:277-282,329,489,529 (426b5500d0dc)` · `PitchCanvas.tsx:762,1368-1371,1391-1392 (7f465e25398a)` · `RehearsalRail.tsx:242,254 (70e77729a062)`.

**Не установлено:** runtime-эффект перезаписи tContent на паузе (нужен прогон).
