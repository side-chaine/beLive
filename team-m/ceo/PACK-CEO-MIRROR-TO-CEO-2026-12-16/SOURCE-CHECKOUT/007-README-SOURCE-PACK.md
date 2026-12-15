# 007 → CEO GPT-11 · SOURCE CHECKOUT PACK · 2026-12-16

**Назначение:** актуальные исходники канона `/home/nikit/projects/beLive` (рабочее дерево, dirty),
соответствующие состоянию EOD 2026-12-15 23:45 MSK и SHA из `CEO-HANDOFF-2026-12-15-EOD.md`
(stateSha `7cfe7d8efb85a8a6498e84d3190314ef34fb24dad118a407d846ebb96d9a2605`), для построчной проверки
Тредов A (Voice whole/fullscreen) и B (Quality Gate F1 / YIN N-01..N-03) силами CEO.

**Что внутри:**
- `src/components/pitchviz/**` — PitchCanvas, PitchFullscreen, useLivePitchFeed, contract/core/notes, тесты;
- `src/sandbox702/**` — PitchVizBridge, pitch/ (V2 adapter, ядро, clock-domain, тесты), pitchline/ (F1-источник,
  buildContour, smoothing, кэш, тесты), прочее;
- `src/audio/pitch/**` — V1-движок и worklet-исходники (yin-processor и др.);
- `src/stores/**` — pitchViz.store, audio.store и соседние;
- `src/audio/engine-v3/core/TransportV3.ts`, `HybridClock.ts`, `integration/V3StatePublisher.ts`;
- `src/components/RehearsalRail.tsx`; `package.json`, `tsconfig.json`, `vite.config.ts`;
- `team-m/reports/quality-gate/**` (T1/T2/T3 702_1), `CHAIN-AB-CANONICAL-REGISTER-2026-12-15.md`,
  `007-702_1-CHAIN-AB-TECHNICAL-ANSWERS-2026-12-15.md`, `007-EOD-STATUS-FOR-CEO-MIRROR-2026-12-15.md`;
- `GIT-STATE.md` — ветка/HEAD/DIRTY/ключевые SHA; `MANIFEST-SHA256.txt` — SHA256 каждого файла пака.

**Важно:** это dirty-рабочее дерево канона, а не чистый git-чекаут: HEAD `e0476d6`, DIRTY 459.
Ключевые файлы Voice-фикса имеют SHA, заявленные в хендоффе:
- `src/components/pitchviz/PitchCanvas.tsx` = `d436405f1eca4960b1eb151769494e49530c61fb257011ae306beb20d83a7a33`
- `src/sandbox702/PitchVizBridge.tsx` = `c892a372f1422430a6f16f2cec8a274c8e7918815585f857ef5fe8daf3e8d443`
- `src/sandbox702/pitch/PitchEngineV2Adapter.ts` = `c997d79d03d229d3481bc80471a151ff0890493776f358088aa88018ac9023e7`
- `src/components/pitchviz/__tests__/canvas-split-temporal-safety.test.tsx` = `19043292f2da9103bf154b435c301fc00beed7b2281d3683902dff9770715322`
- `src/sandbox702/__tests__/pitch-viz-bridge-wiring.test.tsx` = `d17df106831ddc7eea0fb33a45109a3e719066d5ad321019ee4d348acffb2834`

Секреты/`.env`/`team-m/ceo`/bridge не включены. Для точной сверки SHA — `MANIFEST-SHA256.txt`.

— 007, 2026-12-16
