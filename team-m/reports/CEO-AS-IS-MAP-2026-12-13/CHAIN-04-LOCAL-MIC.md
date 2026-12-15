# CHAIN-04 · LOCAL MIC FALLBACK

`pitch.store → PitchEngine → useLivePitchFeed → PitchCanvas`

- **owner:** `usePitchStore` (только последние скаляры) + `PitchEngine` singleton (`PitchEngine.get()`); `useLivePitchFeed` поднимает собственный mic engine (`createPitchEngine(false,...)` → `new PitchEngine()`).
- **source identity:** mic MediaStream через `__belive.micSource` или `getUserMedia`; worklet `yin-processor` для `initFromMic`, main-thread `YinDetector` для `initFromNode`.
- **time domain:** worklet шлёт `currentTime`, `PitchEngine` ставит `tAudible` (`pitch-engine.ts:347`), но локальный фид штампует транспортные секунды при получении (`useLivePitchFeed.ts:108,148`); `tContent = round(now*44100)` с фиксированным `SR=44100` (`:29`).
- **transformations:** Yin (2048 окно, gate, CMND, octave lock, range clamp, median) → `pitch.store` listener с `THROTTLE_MS=100` (`pitch.store.ts:43`) → tick `POLL_MS=100` (`useLivePitchFeed.ts:27,558`): `voiced = isSinging && midi!==null && confidence>=0.5`, `cents = midi*100 + p.cents` (`:469`) → frame → trim 120 s → TON·LAB → stem reference (`applyReferenceLine`) → mic-only.
- **publication points:** `set({...})` в ветках pitch/silence store; `setData` в ветках TON/stem/mic-only; prop `live`; Canvas.
- **loss points:** store хранит только последние значения (истории кадров нет); двойной троттлинг 100 мс; non-pitch сообщения чистят только `isSinging` (midi/frequency остаются stale); worklet timestamps не используются для размещения; pause gate `now<=0`; `KEEP_SEC=120`; mic-only публикует mic как `ref` с `source:'blind'`; `framesRef` при `micBuf.length<3`; локальные движки на паузе, когда bridge владеет; `stopPitch` уничтожает singleton.
- **lifecycle:** `startPitch` по действию пользователя (модуль worklet грузится один раз), `stopPitch` отписывает и уничтожает; feed-effect владеет interval и движками (engine не уничтожается на unmount).
- **consumers:** reference/voice painter Canvas, Billy, Dock через `usePitchStore` напрямую.

**Evidence:** `pitch.store.ts:43,65,84-110,122-142 (43fec58963b3)` · `pitch-engine.ts:87-158,162-194,220-251,345-357 (5a0f6b648562)` · `yin-processor.js:76-172 (00ce02510985)` · `yin-detect.ts:57-161 (b5eef7de9246)` · `useLivePitchFeed.ts:27,29,77-79,453-560 (426b5500d0dc)`.

**Не установлено:** точная семантика pause-гейта `now<=0`; runtime-потери кадров.
