# REVIEW-BASELINE · PitchLine + Billy · GPT_11 + Gwen5
**Статус:** `CONFIRMED` — подготовлено и опубликовано по прямому OWNER GO от Никиты от 05.12.2026.  **Режим ветки:** review-only. NO MERGE · NO DEPLOY · NO PRODUCTION · NO RELEASE.
## 1. Назначение
Единый review-источник актуальных исходников PitchLine и Billy для независимого чтения GPT_11 и Gwen5 по одному и тому же commit SHA. Ветка не является кандидатом на слияние в Main.
## 2. Идентификаторы
| Что | Значение |
|---|---|
| Ветка | `review/pitchline-billy-gpt11-gwen5` |
| Исходный локальный HEAD | `f8f33c357d8055f52797c6b3b4123863d9594c33` (`pitch-a8-sandbox`) |
| Базовый `origin/main` (переснят HTTPS) | `a1072dc02cb6fe7c4099103a42981b974a8305aa` |
| Merge-base исходных веток | `ec48ea1ac9281e2ee7042d4dfaf116cce99b3b2e` |
| Snapshot commit | `49b51464626dfc076ee69f3bd5ae0e969c1460b8` (ревью-база для GPT_11 и Gwen5) |
| Docs-only follow-up commit | добавляет точный SHA snapshot в этот документ; исходники не меняет |
| Evidence commit | отчёты 702 и модели CEO: `docs/reviews/pitchline-billy/evidence/` (индекс с SHA-256 — `EVIDENCE-INDEX.md`) |
| Способ изоляции | локальный `git clone --no-hardlinks` из исходного репо, новая ветка от точного SHA `a1072dc…` |
| Оригинальное грязное дерево | не изменено: 431 строка, SHA `1c42fbad66c7fc15ca821e4b510400c1a7fd3fc00c57376f0ead4c204d7b3bfd` |
## 3. Dependency map · PitchLine
Источник графа: transitive import resolution по всем `.ts/.tsx` в `src/sandbox702`, `src/components/pitchviz`, `src/audio/pitch`, `src/stores`, `src/billy` + все tracked-modified и untracked файлы под `src/`. `CONFIRMED`.
```
src/sandbox702/pitchline/LineV2Layer.tsx
src/sandbox702/pitchline/bth-probe-fixture.ts
src/sandbox702/pitchline/buildContour-v1.md
src/sandbox702/pitchline/buildContour.test.ts
src/sandbox702/pitchline/buildContour.ts
src/sandbox702/pitchline/contract-v1.md
src/sandbox702/pitchline/contract.test.ts
src/sandbox702/pitchline/contract.ts
src/sandbox702/pitchline/curve-paths.test.ts
src/sandbox702/pitchline/curve-paths.ts
src/sandbox702/pitchline/editSet-v1.md
src/sandbox702/pitchline/editSet.test.ts
src/sandbox702/pitchline/editSet.ts
src/sandbox702/pitchline/envelope-v1.md
src/sandbox702/pitchline/envelope.test.ts
src/sandbox702/pitchline/envelope.ts
src/sandbox702/pitchline/hopCost-v1.md
src/sandbox702/pitchline/hopCost.test.ts
src/sandbox702/pitchline/hopCost.ts
src/sandbox702/pitchline/matchNotes-v1.md
src/sandbox702/pitchline/matchNotes.test.ts
src/sandbox702/pitchline/matchNotes.ts
src/sandbox702/pitchline/metrics-v1.md
src/sandbox702/pitchline/metrics.test.ts
src/sandbox702/pitchline/metrics.ts
src/sandbox702/pitchline/noteOps-v1.md
src/sandbox702/pitchline/noteOps.test.ts
src/sandbox702/pitchline/noteOps.ts
src/sandbox702/pitchline/operators-v1.md
src/sandbox702/pitchline/operators.test.ts
src/sandbox702/pitchline/operators.ts
```
Ключевые смежные узлы: `src/sandbox702/PitchVizBridge.tsx`, `src/sandbox702/pitch/PitchEngineV2Adapter.ts`, `src/sandbox702/pitch/clock-domain.ts`, `src/components/pitchviz/contract.ts`, `src/stores/pitchViz.store.ts`.
## 4. Dependency map · Billy
```
src/billy/BillyMessageRenderer.css
src/billy/BillyMessageRenderer.tsx
src/billy/__tests__/billy-controller.test.ts
src/billy/billy-controller.ts
src/billy/billy-runtime.store.ts
src/billy/billy-runtime.ts
src/billy/billy.constants.ts
src/billy/billy.service.ts
src/billy/context-builder.ts
src/billy/skill-registry.ts
src/billy/skills/scout.skill.ts
src/billy/types.ts
src/components/BillyDock/BillyDock.module.css
src/components/BillyDock/BillyDock.tsx
```
Контракты и состояния Exercises / Quests / Continue в этой ревизии кода не менялись (`src/billy` идентичен `origin/main`) — `CONFIRMED` по `git diff origin/main -- src/billy`.
## 5. Общие контракты и store
```
src/components/pitchviz/PitchCanvas.module.css
src/components/pitchviz/PitchCanvas.tsx
src/components/pitchviz/PitchFullscreen.module.css
src/components/pitchviz/PitchFullscreen.tsx
src/components/pitchviz/VizBoundary.tsx
src/components/pitchviz/a8-interpolate.test.ts
src/components/pitchviz/a8-interpolate.ts
src/components/pitchviz/a8-raw-source.ts
src/components/pitchviz/a8-smooth.test.ts
src/components/pitchviz/a8-smoothing.ts
src/components/pitchviz/blend-contours.ts
src/components/pitchviz/contract.ts
src/components/pitchviz/core.ts
src/components/pitchviz/fixtures.ts
src/components/pitchviz/note-checks.ts
src/components/pitchviz/notes-render.ts
src/components/pitchviz/notes.ts
src/components/pitchviz/oct-event-ledger.ts
src/components/pitchviz/oct-fragment-classifier.ts
src/components/pitchviz/octave-consistency.test.ts
src/components/pitchviz/octave-consistency.ts
src/components/pitchviz/p0-coverage-probe.ts
src/components/pitchviz/p0-jitter-probe.ts
src/components/pitchviz/r42-contracts.test.ts
src/components/pitchviz/r43-diagnostics.ts
src/components/pitchviz/r43-patterns.test.ts
src/components/pitchviz/reference-line-feed.test.ts
src/components/pitchviz/reference-line-feed.ts
src/components/pitchviz/uncertainty-lod.ts
src/components/pitchviz/useLivePitchFeed.ts
src/components/pitchviz/value-witness.ts
src/sandbox702/pitch/LatencyModel.ts
src/sandbox702/pitch/PitchEngineV2Adapter.ts
src/sandbox702/pitch/RefTrack.ts
src/sandbox702/pitch/__tests__/analyze-log.test.ts
src/sandbox702/pitch/__tests__/clock-domain.test.ts
src/sandbox702/pitch/__tests__/dip-select.test.ts
src/sandbox702/pitch/__tests__/hit-signal.test.ts
src/sandbox702/pitch/__tests__/latency-model.test.ts
src/sandbox702/pitch/__tests__/live-clock.test.ts
src/sandbox702/pitch/__tests__/metrics.test.ts
src/sandbox702/pitch/__tests__/note-score.test.ts
src/sandbox702/pitch/__tests__/octave-evidence.test.ts
src/sandbox702/pitch/__tests__/pass-digest.test.ts
src/sandbox702/pitch/__tests__/pitchviz.test.ts
src/sandbox702/pitch/__tests__/r3-live-cadence.test.ts
src/sandbox702/pitch/__tests__/ref-track.test.ts
src/sandbox702/pitch/__tests__/reference-line.test.ts
src/sandbox702/pitch/__tests__/s1-wiring.test.ts
src/sandbox702/pitch/__tests__/source-gate.test.ts
src/sandbox702/pitch/__tests__/verdict-adapter.test.ts
src/sandbox702/pitch/__tests__/window-v2-octave.test.ts
src/sandbox702/pitch/__tests__/window-v2.test.ts
src/sandbox702/pitch/analyze-log.ts
src/sandbox702/pitch/boundary-following.ts
src/sandbox702/pitch/card-params.ts
src/sandbox702/pitch/card-source.ts
src/sandbox702/pitch/clock-domain.ts
src/sandbox702/pitch/config.ts
src/sandbox702/pitch/context.ts
src/sandbox702/pitch/createPitchEngine.ts
src/sandbox702/pitch/decision-gate.ts
src/sandbox702/pitch/dip-select.ts
src/sandbox702/pitch/granularity.ts
src/sandbox702/pitch/graph-components.ts
src/sandbox702/pitch/hit-signal.ts
src/sandbox702/pitch/live-clock.ts
src/sandbox702/pitch/loopback-calibration.ts
src/sandbox702/pitch/metrics.ts
src/sandbox702/pitch/miss-decomposition.ts
src/sandbox702/pitch/note-score.ts
src/sandbox702/pitch/octave-evidence.ts
src/sandbox702/pitch/odd-comb.ts
src/sandbox702/pitch/pass-digest.ts
src/sandbox702/pitch/pcm-capture.processor.js
src/sandbox702/pitch/period-gain.ts
src/sandbox702/pitch/pitch-core-v2.ts
src/sandbox702/pitch/pitchviz.ts
src/sandbox702/pitch/r1-live-dump.ts
src/sandbox702/pitch/r3-live-cadence.ts
src/sandbox702/pitch/ref-boundary-evidence.ts
src/sandbox702/pitch/ref-period-probe.ts
src/sandbox702/pitch/reference-line.ts
src/sandbox702/pitch/run-populations.ts
src/sandbox702/pitch/source-gate.ts
src/sandbox702/pitch/spectral-curvature.ts
src/sandbox702/pitch/subharmonic-lift.ts
src/sandbox702/pitch/types.ts
src/sandbox702/pitch/verdict-adapter.ts
src/sandbox702/pitch/window-v2.ts
src/sandbox702/pitch/yin-core.ts
src/stores/__tests__/app.store.test.ts
src/stores/__tests__/audio.store.test.ts
src/stores/__tests__/batch-remain.test.ts
src/stores/__tests__/lyrics-structure-gate.test.ts
src/stores/__tests__/markers.addMarker.test.ts
src/stores/__tests__/medium-stores.test.ts
src/stores/__tests__/mode.store.test.ts
src/stores/__tests__/mvsep-key.store.test.ts
src/stores/__tests__/mvsep.store.test.ts
src/stores/__tests__/pitch-store.test.ts
src/stores/__tests__/practice-session.store.test.ts
src/stores/__tests__/show.store.test.ts
src/stores/__tests__/simple-stores.test.ts
src/stores/__tests__/track.store.test.ts
src/stores/__tests__/ui.store.test.ts
src/stores/__tests__/wordSync.store.fill.test.ts
src/stores/__tests__/wordSync.store.usable.test.ts
src/stores/ai-settings.store.ts
src/stores/ai.store.ts
src/stores/app.store.ts
src/stores/audio.store.ts
src/stores/blockScene.store.ts
src/stores/blocks.store.ts
src/stores/camera.store.ts
src/stores/deck.store.ts
src/stores/ghost.store.ts
src/stores/loop.store.test.ts
src/stores/loop.store.ts
src/stores/lyrics.store.ts
src/stores/markers.store.ts
src/stores/metrics.store.ts
src/stores/mode.store.ts
src/stores/monitor.devices.test.ts
src/stores/monitor.store.ts
src/stores/mvsep-key.store.ts
src/stores/mvsep.store.ts
src/stores/notify.store.ts
src/stores/piano.store.ts
src/stores/pitch.store.ts
src/stores/pitchViz.store.ts
src/stores/plate.store.ts
src/stores/practice-session.store.ts
src/stores/recording.store.ts
src/stores/show-editor.store.ts
src/stores/show-presentation.store.ts
src/stores/show.store.ts
src/stores/textStyle.store.ts
src/stores/track.store.ts
src/stores/trackInfo.store.ts
src/stores/ui.store.ts
src/stores/user-profile.store.ts
src/stores/wordSync.store.ts
```
## 6. Полный allowlist и SHA-256 каждого файла
| # | path | state | bytes | SHA-256 |
|---:|---|---|---:|---|
| 1 | `public/Json/bth-pitchviz-v1.json` | untracked | 2187824 | `d1489ea897b6157796cf9f3478a09c7a2e8b5b5ab3ac40c317b943214d771408` |
| 2 | `public/Json/crawling-pitchviz-v1.json` | untracked | 2329990 | `56fd6dbfb21a98e4ba2d2c08b42482a06a37abdc71219de94ddce1e160503c7f` |
| 3 | `scripts/chance-baseline.mjs` | untracked | 11713 | `5b807b218716604df1905a3e96e16a832dc590d076ad87718873c13f54736e06` |
| 4 | `src/App.tsx` | modified | 15094 | `6468bb295430d9b326288a5d7a139d52a7ebfa33dee03f341482d48b04bca699` |
| 5 | `src/Rehearsal/bridge/rehearsal-trigger.bridge.ts` | tracked-unchanged | 19382 | `4eeb75fb54c7d39eb3aecf8e1da717b92d03a363b1c4029b8117485ffa76c876` |
| 6 | `src/Rehearsal/bridge/sync-primitives.ts` | tracked-unchanged | 6492 | `22982bca94e7736b324db33e1b917546fd014776e1191b88c635aaba57cd0b49` |
| 7 | `src/Rehearsal/services/deep-link.service.ts` | tracked-unchanged | 3830 | `a41378ac9d58b6cff8c53c8612f734bfe9a9bfd504672843912f4ff40c303af5` |
| 8 | `src/Rehearsal/services/peer-connection.ts` | tracked-unchanged | 8698 | `daa63db35e4bd3f3ab7eeeb99bccdd58b164bb05b005706feded2b1e249b9afa` |
| 9 | `src/Rehearsal/services/signaling-client.ts` | tracked-unchanged | 2351 | `20308a2cfae300410f5620e3fabf9f72489d2f31a1ecd11d7d317591f26c13a7` |
| 10 | `src/Rehearsal/store/rehearsal-session.store.ts` | tracked-unchanged | 1565 | `72637373969cc051b1c3a7c862ebd17b5583e1c1e78434f9ed48d5729ba158aa` |
| 11 | `src/Rehearsal/types/protocol.types.ts` | tracked-unchanged | 2290 | `941eca7079646b976721be8be5f23828fd3e4fc9edfa475912a4b0c17760a6a4` |
| 12 | `src/a8-probe.tsx` | untracked | 1321 | `ee901ae5bd00aae4249e453a4903dcd6e6adcc3f0e59260282832f62ea49ec7b` |
| 13 | `src/audio/core/audioContext.ts` | tracked-unchanged | 994 | `0c5f25c9e2aa8586d965456cbc16dbd8d40aaf1054615328b3a19a7098fe4fbb` |
| 14 | `src/audio/engine-v3/core/HybridClock.ts` | tracked-unchanged | 6840 | `25033c3a3aa7831578f4b5efcb504fd6583148da651fd6edd538ad6c6b51abba` |
| 15 | `src/audio/engine-v3/core/StemOrchestrator.ts` | tracked-unchanged | 5226 | `4c30091960f2341ae3de6560629eca07f827623233394b4c7a8d7044a2e193a8` |
| 16 | `src/audio/engine-v3/core/TransportV3.ts` | tracked-unchanged | 13701 | `079e9f59f37abe8c8dde9501a0d7365ec6a7ca26f14c1f479d06638de5a32fd6` |
| 17 | `src/audio/engine-v3/core/types.ts` | tracked-unchanged | 175 | `d40df4f24883b2cbc9fd7b4e31c9c8c0bd8444a9fddf7e9f4ea8630ca818e41d` |
| 18 | `src/audio/engine-v3/diagnostics/DuplicateAudioRouteChecker.ts` | tracked-unchanged | 3640 | `739ddd6a7510a459487deacd7d65f1e84d812d4231d2f3387cf1a2fc792b0444` |
| 19 | `src/audio/engine-v3/index.ts` | tracked-unchanged | 2819 | `69ff02f31602e2e8f065e612eae4f6b838f7b95a9bf02bbc692190a470e848e7` |
| 20 | `src/audio/engine-v3/integration/AudioCrashModal.tsx` | tracked-unchanged | 2080 | `ed2fb97d2ef328e36ee1cf414919aec71a918451d29cfb66b18e8a2fabd1e751` |
| 21 | `src/audio/engine-v3/integration/DuckGuardV3Native.ts` | tracked-unchanged | 2807 | `51e7027f98b9c423d7901f769f1cf782285c42e64b5218ba008a88513a9889ac` |
| 22 | `src/audio/engine-v3/integration/LoopEngineV3.ts` | tracked-unchanged | 3551 | `edd72e26d5da90f5aa6b6602e3725b6f6b180503afef95ac8ae9a35d2426f9f2` |
| 23 | `src/audio/engine-v3/integration/StemDegradedBanner.tsx` | tracked-unchanged | 4736 | `dda786c588e710cca8326c16746ec4d64456bbcb28da728a7e2baeb7a00b0ef9` |
| 24 | `src/audio/engine-v3/integration/V3DataInterceptor.ts` | tracked-unchanged | 16592 | `fd4fb093b6eaa1e2a29aed889250edc70dbd4a6b51b03848aeeb1bdfc2734744` |
| 25 | `src/audio/engine-v3/integration/V3StatePublisher.ts` | tracked-unchanged | 12013 | `a3307b66ddf6ee00be73e3797f43629a64727f6e00d3f8d339c7e8b453c2e35c` |
| 26 | `src/audio/engine-v3/integration/useAudioContextHealth.ts` | tracked-unchanged | 788 | `7893ff096cbbeee53e7877f0f1c0c6c44d75f157e1bb6169677b1785da0ee758` |
| 27 | `src/audio/engine-v3/integration/useStemDegradation.ts` | tracked-unchanged | 4099 | `75dbf5c33a0eca5cf4eeb9510c66ca2cd73f41c0234dab5da6b0e159a969bd80` |
| 28 | `src/audio/engine-v3/monitor/MonitorRouter.ts` | tracked-unchanged | 15846 | `8cf70782ef846c6addbb5d2ed05848d8efe6789dcb788bdb1b3214c7033975d8` |
| 29 | `src/audio/engine-v3/pipeline/HybridLoopStrategy.ts` | tracked-unchanged | 1265 | `c8a9a1d49aaa7278ab3cd2cfdac2bbf48f0caea047683a7065b3715f5f84c8a5` |
| 30 | `src/audio/engine-v3/pipeline/HybridPipelineService.ts` | tracked-unchanged | 39961 | `956013d7bcaa58b41ab34994a83885b850f2b7740baa231302970d7abff5b5ee` |
| 31 | `src/audio/engine-v3/pipeline/IPipelineController.ts` | tracked-unchanged | 2185 | `21307f6aa85e684e582613def0630fbb66eb48422e5308378546b9a222457fa9` |
| 32 | `src/audio/engine-v3/pipeline/StemChain.ts` | tracked-unchanged | 5303 | `9a1e07c14492f09af5c81d06f0cca194d59562c56772e16384f80a0e1ab4bd6c` |
| 33 | `src/audio/engine-v3/pipeline/StretchInstance.ts` | tracked-unchanged | 15259 | `fb162728c245de43eaf6635e01e4851e0ee96dd6910a703b1ed62c8b0066d531` |
| 34 | `src/audio/engine-v3/pipeline/StretchInstancePool.ts` | tracked-unchanged | 10359 | `a184e1d7c85a8df3193a9a6648b8497cce512aefa38377b18d7948403c43d2f5` |
| 35 | `src/audio/engine-v3/services/RateThrottler.ts` | tracked-unchanged | 2343 | `d29f22d54a8e06f0e567b8e90927da3f959c5374b832d0727437c70f58fe34b8` |
| 36 | `src/audio/engine-v3/stems/StemPlayerV3.ts` | tracked-unchanged | 12434 | `27398620109dff7a0df8efb583b6943960c65531ab2e3783e788e4dbd1d4573a` |
| 37 | `src/audio/engine-v3/vendor/SignalsmithStretch.mjs` | tracked-unchanged | 127855 | `6ddd7da4c10e9f0e2ac431766295609eb40478e5b057c4953dcad8d87b70026f` |
| 38 | `src/audio/pitch/__tests__/pitch-engine-modes.test.ts` | tracked-unchanged | 7967 | `b24dfca9c83510e8818ca01161e9b7c4970de17da5fed24393f4942e7dde3326` |
| 39 | `src/audio/pitch/__tests__/truth-metrics.test.ts` | untracked | 9097 | `947676c3031506b5fc4dfba07d71a67c3f35e6f65b2e6c6b37e174e92b54e4bb` |
| 40 | `src/audio/pitch/__tests__/truth-parity.test.ts` | untracked | 1500 | `1da278fba476ca0b531dd102b3c111bc12dc1dd5d8082d97c6424e397fe0ff85` |
| 41 | `src/audio/pitch/note-quantizer.ts` | tracked-unchanged | 2346 | `9c3e3ee7cff58fd6e2f12d9128e7f49898696d1dc062391ba45b79e019f417b7` |
| 42 | `src/audio/pitch/note-tracker.ts` | tracked-unchanged | 5177 | `1a017053d5d42194d7ef08545894098c8ce2c71da062b94718885a22f7f85d4f` |
| 43 | `src/audio/pitch/octave-shift.ts` | untracked | 3912 | `48a2c26ebc525a07d1dcba4293595ffdc7c6471f533f789fb7cca989314aa27d` |
| 44 | `src/audio/pitch/pitch-engine.ts` | modified | 13139 | `758eb65357563e052acc71d658cfb9f04ae9124a4c3f68978ee1403afef33b67` |
| 45 | `src/audio/pitch/pitch-visual-bridge.ts` | tracked-unchanged | 949 | `fabd62e7bc952839ebd1f2cd100e4aa3835e602631a5554a55442d3ad24b4e8f` |
| 46 | `src/audio/pitch/reference-service.ts` | untracked | 5963 | `505c58d64f0a68a11316529a6188cab193ff5afd47cde1e3f0631eefb5896f96` |
| 47 | `src/audio/pitch/ring-buffer.ts` | tracked-unchanged | 1426 | `3691319b32e785175f0ab624f8795027e074622851b41efa05ff8f68e5298e6f` |
| 48 | `src/audio/pitch/truth-frame.ts` | untracked | 6471 | `a81f7a8e1b262271aa5d22e06be47f6a06230c9dc5c50e95a285ceaea163f059` |
| 49 | `src/audio/pitch/truth-metrics.ts` | untracked | 8781 | `c463b4664454bfbbebd299d7d6e012dc9a4538365b8ff4d4c9d4b9532378ff27` |
| 50 | `src/audio/pitch/types.ts` | modified | 3886 | `3ae35d8acc2ccf3151b27558557908621d46ba83a4679447ce48531148f533f2` |
| 51 | `src/audio/pitch/yin-detect.ts` | tracked-unchanged | 5423 | `fc8c7884388a350f137453cbcf30a6c9f884aa17eba41eab4d4dddaba044d2fa` |
| 52 | `src/audio/pitch/yin-processor.js` | tracked-unchanged | 6472 | `1dbafde1d2306886dbac0f282b67d28e51b2317001c9b2024db297702208f0be` |
| 53 | `src/audio/transport-control.ts` | tracked-unchanged | 1042 | `27717ec4bb7698abd09b2d0947a529103f8a41077c18676f14b706529d8d8251` |
| 54 | `src/avatar/AvatarEngine.tsx` | tracked-unchanged | 1025 | `9f4626e9b5117792a99b34654116894c797557df9f76255cb9b0cb4532d9e854` |
| 55 | `src/avatar/FallbackAvatar.tsx` | tracked-unchanged | 4589 | `9f49920cb53f7c1ab3e505d878c6487dd94c4a5bc2a3fe785da56567d0959432` |
| 56 | `src/avatar/FullAvatar.tsx` | tracked-unchanged | 6079 | `c909145850caca4c95042e5e8a27ab1f46438cff371031d714de6a8d85b27d64` |
| 57 | `src/avatar/avatar.assets.ts` | tracked-unchanged | 2487 | `e8a9653448636a1c2596cc37394eb648a436c237ef60af460e2c23e3413be73b` |
| 58 | `src/avatar/avatar.store.ts` | tracked-unchanged | 1033 | `cabf807be2e5b2ff372cca79416668cce89bb7696d47bdc44c717a4bb32e8ee8` |
| 59 | `src/backgrounds/ConcertBackground.ts` | tracked-unchanged | 2027 | `05fe72c768d3c681868fb6ad7aeab163b89df0a9c2560c8c1545436f4d6ca446` |
| 60 | `src/backgrounds/KaraokeBackground.ts` | tracked-unchanged | 2126 | `754b13f86d7c034b2135fda75cc0b5053a05dda9e4bba80116cb0768cdc1f26d` |
| 61 | `src/backgrounds/RehearsalBackground.ts` | tracked-unchanged | 21827 | `f3da944c76153f73728c47fae7c73df712b11c0363a287591416b2cfc4028663` |
| 62 | `src/backgrounds/backgroundConfig.ts` | tracked-unchanged | 3066 | `d3599466d4b76485b817ceaad5b8c2300e3efebd77887da0e463eaf19bfd4c41` |
| 63 | `src/billy/BillyMessageRenderer.css` | tracked-unchanged | 901 | `aa1b96ca78c8607fa3c7ffc9e3276069ac5aed869df372ebbbd5c56284df26fb` |
| 64 | `src/billy/BillyMessageRenderer.tsx` | tracked-unchanged | 2731 | `180169416038deafc4115d65c188b7a18b13086589b9b39fe240c1a9cdbd16cf` |
| 65 | `src/billy/__tests__/billy-controller.test.ts` | tracked-unchanged | 11134 | `06c1a0b7caf11bc572b53576b1846d28c597823ff42d4b511298a8dfce0e0c7f` |
| 66 | `src/billy/billy-controller.ts` | tracked-unchanged | 8472 | `a874dcf7414b51023aaed5ffcb90cd942ce5eb5ab862a7aa7791cf4a70c3d42a` |
| 67 | `src/billy/billy-runtime.store.ts` | tracked-unchanged | 3158 | `45b7b5efba040c0e2d4abfe829c2ed186a5f39cf00b464a274e9ce68309f150d` |
| 68 | `src/billy/billy-runtime.ts` | tracked-unchanged | 4491 | `3e2d1e8d7a2ab725d24aba0baaab15fae0a52d45b36ba85510b4d50c502aa916` |
| 69 | `src/billy/billy.constants.ts` | tracked-unchanged | 6373 | `d0fab234010b79d262100ab86f06435ca75db1fdad96277c803df0deafd332d7` |
| 70 | `src/billy/billy.service.ts` | tracked-unchanged | 2523 | `b1c113d62f0b49282a582e63986073790f345b4854981f89a7943dae6eb16fe0` |
| 71 | `src/billy/context-builder.ts` | tracked-unchanged | 1321 | `cf96050eb1594dd3d7ed94d9f9d9a0d40975210500de6d8d4104766a816a849d` |
| 72 | `src/billy/skill-registry.ts` | tracked-unchanged | 774 | `a5c200fbd96a4f45eead111728b4b18a1d3e6a341f0ab01e9f115f022cd41998` |
| 73 | `src/billy/skills/scout.skill.ts` | tracked-unchanged | 1915 | `12dcf2e48583dd2c71ccf25ee89da531c9e467e2a324780e7a74f0db486e1a18` |
| 74 | `src/billy/types.ts` | tracked-unchanged | 629 | `72e558fdf030b5908da3dea208413005eb02ba1f6215d2ac842c59cde3f91f2d` |
| 75 | `src/blocks/bridge/blockEditor.service.ts` | tracked-unchanged | 5794 | `fc23282dd7d3656c0d7ccddcce0a88acc89e94710f83b3a7b15d22236d3a2d66` |
| 76 | `src/blocks/bridge/postUploadFlow.ts` | tracked-unchanged | 4595 | `e39b8858e40fa10052ba78bee83c6e5edf9fdd79b5045fb85234cfef2bc45c1a` |
| 77 | `src/blocks/c36/square-full.ts` | tracked-unchanged | 16790 | `20abb15d1028d13cebdfa594296f8c5374c64002dc3ef1d30e311f0990743196` |
| 78 | `src/blocks/components/BlockEditorModal.module.css` | tracked-unchanged | 5071 | `71e1939940d199ccb0be148dfb07b4aa85975ccc35920a3e3e515d62e6a200ae` |
| 79 | `src/blocks/components/BlockEditorModal.tsx` | tracked-unchanged | 6865 | `2d6d7704b80c85f090b8cd5c1e6e73b7d9591e5bcd4b6d98e0a1d920d48006f2` |
| 80 | `src/blocks/parser/block-taxonomy.ts` | tracked-unchanged | 9843 | `5d97d541d586710360e3551e824b50c0436ad841df11d36db65dc7f3f78d88ed` |
| 81 | `src/blocks/parser/paragraph-blocks.ts` | tracked-unchanged | 4307 | `4bd8486a39a796a552120f988f51b042d4727fbde9b454f00a9f5432caed7bfa` |
| 82 | `src/blocks/parser/tagged-lyrics.parser.ts` | tracked-unchanged | 10737 | `d03d5766d511388e440e7304b550ed9441d6d57a8792f811c21164f07fbfcd87` |
| 83 | `src/blocks/store/blockEditor.store.ts` | tracked-unchanged | 13393 | `d80fdd8dddc104ec947688e27e4ff4e4688a9284636ab5054465d6f56ab16232` |
| 84 | `src/blocks/types.ts` | tracked-unchanged | 4290 | `060dee3242cb70a161683504b73f3d0995a0c8ea09124204565315f4d86ef3cd` |
| 85 | `src/boot/boot-splash.ts` | tracked-unchanged | 1340 | `9084c62e62650cfb458dc7089f933b020e831ebb3ec3bbb74fd253c83e5209d0` |
| 86 | `src/catalog/components/CatalogContent.tsx` | tracked-unchanged | 24780 | `9d1eace52855a6e134f14e994ff0f8db30c005ca196256d314d114beb4c1d3b6` |
| 87 | `src/catalog/components/CatalogLayout.tsx` | tracked-unchanged | 17408 | `263ce87ab0cdc5424d6c628b6e789cda61f32d3b1e8cc8909a09238ee6f4b970` |
| 88 | `src/catalog/components/GhostTrackCard.tsx` | tracked-unchanged | 2246 | `b5c5c5b9107acf9e2c6c7b0e89aa7b915af04d82134947d5bbdc4710aa4fcc69` |
| 89 | `src/catalog/components/PortFacts.tsx` | tracked-unchanged | 3044 | `9efbcbab543b9db465af46093a711ac58bda50c041c0f83c8812cbe1d26f8629` |
| 90 | `src/catalog/components/PortPanel.tsx` | tracked-unchanged | 32538 | `3aba5418cdfd6147fcfc14888543a8a9ed63dcdef184019960e1b09173a83b76` |
| 91 | `src/catalog/feed/CommentsPanel.tsx` | tracked-unchanged | 9608 | `930f4c5669701b1b34eeebaff21a0c2c4c4def4553a1c787d031f01c0326dc77` |
| 92 | `src/catalog/feed/FeedCover.tsx` | tracked-unchanged | 778 | `fff90a0de1b78bb0d1546c3c6434279b7222feafbed42425e151f8e43ae4b7ae` |
| 93 | `src/catalog/feed/FeedLayout.tsx` | tracked-unchanged | 1088 | `4289d275a3de0ec3f84a1793cbe32ee8837ccd5e9f48de13ef2f0008da925578` |
| 94 | `src/catalog/feed/FeedPostCard.tsx` | tracked-unchanged | 16296 | `281285dbb2bd7a87132d6ef0f18eb50083f63c091d07afe9a34f63138800af90` |
| 95 | `src/catalog/feed/PostComposer.tsx` | tracked-unchanged | 7247 | `7d80268bab17a9bcfb3ead29673e702ac3722f355069ca79bd0c3ed0af286083` |
| 96 | `src/catalog/feed/feed-data.store.ts` | tracked-unchanged | 20584 | `edb18e99ee85abb082c5bb8c45541c68650c54a7ece2ebe3ecb66dce7ce3c1b0` |
| 97 | `src/catalog/feed/feed-ui.store.ts` | tracked-unchanged | 823 | `d490259127045556077ac3f48a21ad83dc21ff74801039cf342f3473883d6476` |
| 98 | `src/catalog/feed/feed.persistence.ts` | tracked-unchanged | 1582 | `c1ad5255b5e84b949df782533c00a1d25596cfdbaf0841cb40ee8e8cf42c0e7a` |
| 99 | `src/catalog/feed/feed.store.ts` | tracked-unchanged | 324 | `c91e225a72dd60034485968a0504a3ac59dcf00c82793ce74b37ca6b9614662d` |
| 100 | `src/catalog/feed/feed.types.ts` | tracked-unchanged | 4091 | `78b5ba6aa7841492660da0e1eabb257b07228137fd2d8420eecb973eeef29efc` |
| 101 | `src/catalog/hooks/useSwipe.ts` | tracked-unchanged | 1187 | `fe389d18df87a60a1001e270f7161eac111506c6a0e41e2986445b823e543016` |
| 102 | `src/catalog/store/catalog.store.ts` | tracked-unchanged | 12382 | `bce1808600987180bcfe6141725ced220f954d1d6286e49ace17678911fe3ff4` |
| 103 | `src/catalog/theme.tsx` | tracked-unchanged | 1683 | `30b78c91734ae51f3287529101868758cd2d6cde3c1ac02339673f36f6d67d06` |
| 104 | `src/catalog/types.ts` | tracked-unchanged | 4012 | `4c69b4adf824d3d1c6c9d8ce006c643b817073a98a116db0abb2719807fa719e` |
| 105 | `src/character/sound/CharacterSoundManager.ts` | tracked-unchanged | 5636 | `8b91c22abcfec6f74386b869f89d0e9249e3b285715c649c3f28532c33b2e5ee` |
| 106 | `src/character/sound/character-sound.store.ts` | tracked-unchanged | 955 | `28bf682affff85f36eac9451967b8fea25cddac947f57fb10c1de9d6a48b5af0` |
| 107 | `src/components/BeLiveButton.module.css` | tracked-unchanged | 5604 | `14a23163d8120965e46ff1ae6e8e876e88a562fd3b89d9d0e688577b7caa9156` |
| 108 | `src/components/BeLiveButton.tsx` | tracked-unchanged | 2498 | `37ad997c19ea39f1851184fefa9098eb003449ca7c31675cb5bdd0462cbcdbdb` |
| 109 | `src/components/BillyDock/BillyDock.module.css` | tracked-unchanged | 25087 | `803594aa05a6236ec415a9a6b92c8714da2b45130b683c8735d14fad36e6bffc` |
| 110 | `src/components/BillyDock/BillyDock.tsx` | tracked-unchanged | 17932 | `a47d4dc2591212c8924e8fa92012004e1074a23abd5899abe299f57b0f78236a` |
| 111 | `src/components/BlockScenesModal.module.css` | tracked-unchanged | 10103 | `8040bcf3092bbda73847b03bdde0a6406ff74d2cf5a2cbaaf8b83a1f64c9cbd7` |
| 112 | `src/components/BlockScenesModal.tsx` | tracked-unchanged | 19187 | `6e058a4fd422430e4cf7b6c2c055a02de6844dd18ea7407901e83817fac5793d` |
| 113 | `src/components/BpmButtons.module.css` | tracked-unchanged | 7008 | `1c0d422246890950619ad872f67bd3e9623409ca8848b8d894768353e572f5a3` |
| 114 | `src/components/BpmButtons.tsx` | tracked-unchanged | 2619 | `26300489b9c736fb49dc959291985f2ba779efd95a3458a45d556142c64ce14c` |
| 115 | `src/components/CameraPreview.module.css` | tracked-unchanged | 427 | `d3f08417ea391c0ce1f791469c7a03276ef6c10c7a45f99a2b20e0a5035ec360` |
| 116 | `src/components/CameraPreview.tsx` | tracked-unchanged | 1250 | `be2fc2c993a340dffdba2dbf3b78f7634b61c0678514f70f0421cacde92a811c` |
| 117 | `src/components/CatalogPanel.tsx` | tracked-unchanged | 2037 | `26a7d3b9958e24ea7e7f72e9d120fce069abcd7e2cccb0763e2a13d73cc905ef` |
| 118 | `src/components/ControlDeck.module.css` | tracked-unchanged | 3179 | `ae366b25e2af7a19686650e40d03c23d3723a4178d8d0c8f2d54506c7388b6fa` |
| 119 | `src/components/ControlDeck.tsx` | tracked-unchanged | 29210 | `ce25e2abfa02cbcf5958c0737ceb32edcd373ad8f33ab756b6cd543778e301d3` |
| 120 | `src/components/CoverArt.tsx` | tracked-unchanged | 1444 | `470b1f277cc6c9099591d40024a8ba46178916a46c81f6bc2c6bcd5d624aeab5` |
| 121 | `src/components/CurrentTrackBadge.tsx` | tracked-unchanged | 1920 | `4574e34c7d2a5ebfc3aa2b6b5012d2bfc6070422785c9e87f2ee76556779afee` |
| 122 | `src/components/DeckPlayPause.tsx` | tracked-unchanged | 801 | `81efa0c19e16377b44af9ecc0e7fb216867fb06da273049447af670b86f9e729` |
| 123 | `src/components/Header.tsx` | modified | 3661 | `5b581d6ba15422fba8efb175885b2acaad7ff2ea5737fb658dfbc2d74c9fd173` |
| 124 | `src/components/KaraokeLyricsBoard.module.css` | tracked-unchanged | 2203 | `35cacbc84634aed021e0ee84f546db88f387c057a760bc880714bf4c1fc73087` |
| 125 | `src/components/KaraokeLyricsBoard.tsx` | tracked-unchanged | 5309 | `562f3999538c0d8db0ac6b31ff19284e61e6c96898c49fb787cddbb9d5a9192a` |
| 126 | `src/components/LiveControls.module.css` | tracked-unchanged | 597 | `27a429fa3fe8e78578c90d5bff6bcab526dc0664df8ada035e0f1eae2cd68505` |
| 127 | `src/components/LiveControls.tsx` | tracked-unchanged | 1097 | `e3bb7ddf44e63813e6c4463b1aadd6fe3c470ffb966d6bdcd535c73cc1aa7eda` |
| 128 | `src/components/LiveSubtitle.module.css` | tracked-unchanged | 616 | `903bd61f0ae6715ec5d0d850368441d09d811f17aa53c33e6f2aad536ed3c9ff` |
| 129 | `src/components/LiveSubtitle.tsx` | tracked-unchanged | 810 | `042222351c948dc7d3cf6efb5d04f809b3b81c0f414101376485f7288e2c1598` |
| 130 | `src/components/LoopContour.tsx` | tracked-unchanged | 2057 | `7e0b6d33c6e8ef6c4026bddbee10974299a5ba8629a17524c950c37811a5d300` |
| 131 | `src/components/LoopHandles.tsx` | tracked-unchanged | 3136 | `7000eb24671cbeee8eea7db0b89f51ab9d8705ac146b930cdec8ce1cee1ce100` |
| 132 | `src/components/LoopRuler.tsx` | tracked-unchanged | 1338 | `1067d7c2bbf31251a1acdf2af3d51a68141cab00fe231cb9b5434fbfaabd7e55` |
| 133 | `src/components/ModeButtons.tsx` | tracked-unchanged | 3513 | `f9368a1966440d359bf8ad242a3047b1a8c1191386b6be0fb9f8f7f37bd2427a` |
| 134 | `src/components/PianoKeyboard/PianoKeyboard.module.css` | tracked-unchanged | 4287 | `4a2115646837e4a3df5a6904cb64bc67f757c6997b9fe64abe5b416689ef63d2` |
| 135 | `src/components/PianoKeyboard/PianoKeyboard.tsx` | tracked-unchanged | 5165 | `4b9930dd177bf0daf3d67222495d8c0cb04ed295ca41d9c7e1b0d3860bf0cd8e` |
| 136 | `src/components/PitchTab.tsx` | modified | 23108 | `59ef0d2d3cd4f9f30df1fe2559a94e7d60c1e9a3d5957501d1d6adf31fc2e3f0` |
| 137 | `src/components/PlayPauseRoundel.module.css` | tracked-unchanged | 5473 | `ab75c91cabfaa0c9661a47223ce4772f110b5a0af06b041a542c85a76c6872a4` |
| 138 | `src/components/PlaybackPerfOverlay.tsx` | tracked-unchanged | 5005 | `684a9195284187501c0a5eafaac579344d7e92b1e5dc5677c979f258419c8ee4` |
| 139 | `src/components/QuickActions.tsx` | tracked-unchanged | 6926 | `b5587ac564111c13ba305899ea40363bc7c82fb24679f119030d231bb192694c` |
| 140 | `src/components/RehearsalLyrics.module.css` | tracked-unchanged | 24749 | `150b974645e9535989fa6dce4b5318f5ff524be81f5f686c918393104ee99879` |
| 141 | `src/components/RehearsalLyrics.tsx` | tracked-unchanged | 50125 | `6c6499383c3de8b3302bd4dc3732b1605ae937705d1d89f32ee9d5606b89ba7e` |
| 142 | `src/components/RehearsalRail.module.css` | modified | 8500 | `e1fc97ca9e01a7f5ab6d027310d19a7ddd913221b209869375fa1d117fb9c3d2` |
| 143 | `src/components/RehearsalRail.tsx` | modified | 8244 | `868da54e1a63ad90c68139d577d0b711ca5c277c96b8c34e78e82c67beb96d08` |
| 144 | `src/components/RoundelFace.tsx` | tracked-unchanged | 2535 | `e0a23aab8488e7de5f3f447c48f0ae819af1ac20cfc4fb65b556e8f11892d14a` |
| 145 | `src/components/Show/FeatureOverlay.module.css` | tracked-unchanged | 985 | `ae62550695a6bca152a598b7da0317888f3d7dd5d53f4bdb05975cfe1e49172b` |
| 146 | `src/components/Show/FeatureOverlay.tsx` | tracked-unchanged | 1768 | `06206b968b8e5711dd1f437ec67366324654662a37d410b440b28efd34568d4a` |
| 147 | `src/components/Show/PointList.tsx` | tracked-unchanged | 4000 | `5ea89e763ff60406cbeef2b2a1379944cb1796120fd1e7a993340551d4274728` |
| 148 | `src/components/Show/PresenterDock.module.css` | tracked-unchanged | 13938 | `8f2744edada6e8d4537f525fb6a3a7503528facf836e9ebad38a153139a500ad` |
| 149 | `src/components/Show/PresenterDock.tsx` | tracked-unchanged | 26125 | `7b1e4137eb8026ebb9159f620fa075df67ab99354bb0d269e431436fe537fd55` |
| 150 | `src/components/Show/ShowEditor.module.css` | tracked-unchanged | 11694 | `ccd0979df1a05db36e4ce880cfb1de9c09bbb0c80930dd815b94b23af399d3cb` |
| 151 | `src/components/Show/ShowEditor.tsx` | tracked-unchanged | 5509 | `221d9547e74b1f4e573902fe85c743527f612ce0cf31fe8b4d104741ddb71106` |
| 152 | `src/components/Show/StepStrip.tsx` | tracked-unchanged | 6657 | `deb7ad46d804b644838c09a0c835f8309ca5ebf5e231dda272de060894e59ab8` |
| 153 | `src/components/Show/StepWorkspace.module.css` | tracked-unchanged | 16557 | `7409464fce47fdfe944b2ca9cf86378bad95b85f25a3cc81b68e39672bca826b` |
| 154 | `src/components/Show/StepWorkspace.tsx` | tracked-unchanged | 32222 | `bb45ea6d4be96b4f529af6712a9f96cb510afed87587a30b924058354fb2ed44` |
| 155 | `src/components/Show/featureRegistry.ts` | tracked-unchanged | 2480 | `069f10b11416b4076a3ca21c76c7b9132ba34f42b81a54733f144b1db400c6d6` |
| 156 | `src/components/SubSegmentRow.tsx` | tracked-unchanged | 5069 | `0d32442571f33d8cadf86d43787472b146fb8ee1ae58c64c06087d5ac0a530cd` |
| 157 | `src/components/TrackInfoBoard/AiExpertPanel.tsx` | tracked-unchanged | 32646 | `885adf652150e15996a385fd72391fb0123f8db6055602c5cb8ac33efa12745b` |
| 158 | `src/components/TrackInfoBoard/PracticeSessionCard.tsx` | tracked-unchanged | 7578 | `0d025d7dd269226eb43cefe1cda789f0acae69f4f96fd5953bd100905a8934fb` |
| 159 | `src/components/TrackInfoBoard/StructureDiagram.tsx` | tracked-unchanged | 5787 | `94f9eccef5ed6a1dcf1ac1f05d512b97c2c945d86d64ed11622de1af59c46a67` |
| 160 | `src/components/TrackInfoBoard/TrackInfoBoard.module.css` | tracked-unchanged | 23913 | `a29209327d4cb29368ef7cb0e5461d68a1934e443856f58d6a6c581c43a9ae64` |
| 161 | `src/components/TrackInfoBoard/TrackInfoBoard.tsx` | tracked-unchanged | 11290 | `95aa1c4cfc46089f748b5a923004b386d191d27312cd038b1683d88f856783cf` |
| 162 | `src/components/TrackInfoBoard/ai-expert-prompts.ts` | tracked-unchanged | 25821 | `cbe0b9a5ee5fe3c545f9f0c87d53e3a10b436fb9b7958f2cf8fc59e8bd142911` |
| 163 | `src/components/TrackInfoBoard/ai-tools.ts` | tracked-unchanged | 34163 | `36c73589e234706ce79888b68d9acafe7d6a85a9eb26eb1f3dedd81707f328f6` |
| 164 | `src/components/TransportBar.tsx` | tracked-unchanged | 4309 | `d9d89051b41683074f7bbefac3d57a8aef22013a95089e8342f1d157537a732d` |
| 165 | `src/components/UploadPanel.tsx` | modified | 37440 | `169e5ffe433e4c83a72b89f18786f4e814fa2a092c108314195db6d182d8a3dc` |
| 166 | `src/components/WagonTrain.module.css` | tracked-unchanged | 52003 | `fdb7bf97dc85537ffc6ff9fd835a5a3f3f03a8700434ceaeff1b0c159d7455d4` |
| 167 | `src/components/WagonTrain.tsx` | tracked-unchanged | 25148 | `20341a588a65f52376d6b9c58f69ac3a9e904c1f8e63d1517919a8455d5d0156` |
| 168 | `src/components/loop-geometry.ts` | tracked-unchanged | 10340 | `5b5f555f6a85b3ac13f479356790e73167a49eaf5adffe423ab47b8ebf7b00e9` |
| 169 | `src/components/pitchviz/PitchCanvas.module.css` | tracked-unchanged | 1521 | `329112ca9bdca9777326e509593a15e2907e38ae55c7e4da0cb599644e57b8a4` |
| 170 | `src/components/pitchviz/PitchCanvas.tsx` | modified | 72442 | `481214c63b0cfe8348fa302979be632391e0d43a6bd86e974574d22f59472dc9` |
| 171 | `src/components/pitchviz/PitchFullscreen.module.css` | tracked-unchanged | 1436 | `acdf64bd7457f5750f999317b04f0b1679cd8d890f60eae4599b810e6ad70f02` |
| 172 | `src/components/pitchviz/PitchFullscreen.tsx` | tracked-unchanged | 3890 | `9582fed49df31a68bb0aec0897e617ceb4db29872ae2807185a75b40d7dacf30` |
| 173 | `src/components/pitchviz/VizBoundary.tsx` | tracked-unchanged | 1982 | `b9cde0d9f53be433dd7833ae5d1dc395a2bc775c9add925a9005da3c153c0c8a` |
| 174 | `src/components/pitchviz/a8-interpolate.test.ts` | untracked | 1573 | `c2d94f19479f7d44c0612c1f66459d04634c8d362eee1e57116c77b40c2ea0b9` |
| 175 | `src/components/pitchviz/a8-interpolate.ts` | untracked | 3087 | `a66f1dd72423652360e33c51c705e52caf3c9161b5671a4abc65d4d1e9bb1b73` |
| 176 | `src/components/pitchviz/a8-raw-source.ts` | modified | 11483 | `d43f6472589b46440d5e0fb2b22b08c61e4514a052f8216345675374c2351445` |
| 177 | `src/components/pitchviz/a8-smooth.test.ts` | untracked | 1222 | `8781af1a8e2ef298f24d26a518f3fb19e671fd9a808c8f7039fe00f779205621` |
| 178 | `src/components/pitchviz/a8-smoothing.ts` | tracked-unchanged | 8072 | `882b0b283a5ec6cd8cc890105251dbcededcd86b2d7f8ffbdc1ad4057addbbe2` |
| 179 | `src/components/pitchviz/blend-contours.ts` | untracked | 2293 | `aabd42958e8141555e5bb0a8ebbcfb92c2639729a79fd3aff85d73a8601b6e0d` |
| 180 | `src/components/pitchviz/contract.ts` | modified | 13808 | `d09b48419cb3d89f92f1d48908fc1efd270638e890800fd22c509a0709b74f73` |
| 181 | `src/components/pitchviz/core.ts` | tracked-unchanged | 8613 | `9b1c5b2dfb59f7b981e24ec796e900c65cde9bbf06c30e28a97460d340fcca20` |
| 182 | `src/components/pitchviz/fixtures.ts` | tracked-unchanged | 1763 | `219b4468d388fd40d84cd29253ff83e80886d3f233978c111c90975c1d7ef500` |
| 183 | `src/components/pitchviz/note-checks.ts` | tracked-unchanged | 5925 | `c6326f385839be63f66018be3f0e7a43dacc23280d083f2fd3f753926098300d` |
| 184 | `src/components/pitchviz/notes-render.ts` | tracked-unchanged | 3943 | `53246cbc418e2912d0d7edf3242c13f7d7d5a286b9dd81eee3dea4922fe9b376` |
| 185 | `src/components/pitchviz/notes.ts` | tracked-unchanged | 5426 | `6c27e3d68d6fb5017daa200343a57b5ad8498818dd69ec647cbdaf276c3656fe` |
| 186 | `src/components/pitchviz/oct-event-ledger.ts` | untracked | 11906 | `e2d8d694720ac7a826944d8fcbf93df8672444ee7d4d99a586f0f527ae5151d9` |
| 187 | `src/components/pitchviz/oct-fragment-classifier.ts` | untracked | 6020 | `9ed91d21e7fc7e8e43b3266bf8f40579f6fd0ebb4b5373007bf1ce9d7927d72a` |
| 188 | `src/components/pitchviz/octave-consistency.test.ts` | tracked-unchanged | 6418 | `53eafa1ca55f7db9e77b9a2deeecd46e2f6e2ceca4767b008a13bc5547a3b268` |
| 189 | `src/components/pitchviz/octave-consistency.ts` | tracked-unchanged | 7869 | `2853b8caf1ce78f4dee840470e7a563c516d189b02dc07477ffc12f584ada555` |
| 190 | `src/components/pitchviz/p0-coverage-probe.ts` | untracked | 5026 | `75942cd0e2008f228e05032a1e3b0b37b245080e1e5ceb8eb3e4f3351054dfc5` |
| 191 | `src/components/pitchviz/p0-jitter-probe.ts` | untracked | 9309 | `29a3ecebf157e49e7e2242f4a727cf6188ceb04994a2882409ad3cd46c81dc08` |
| 192 | `src/components/pitchviz/r42-contracts.test.ts` | untracked | 4704 | `b57827fe7af472b53e3f0291bd30244dccc32753bda5db5c1459abb8f2c7c844` |
| 193 | `src/components/pitchviz/r43-diagnostics.ts` | untracked | 7711 | `8275a0871b08ebd4839f61f0671072f1a9e91b8d4f637af60e0a4339932e7375` |
| 194 | `src/components/pitchviz/r43-patterns.test.ts` | untracked | 30668 | `f6a9d4f73bfe3e1f8ca1a7dcfd92cc10342a4baef454607b32a2fe892970a69b` |
| 195 | `src/components/pitchviz/reference-line-feed.test.ts` | tracked-unchanged | 2897 | `4454ccfbaf13ffbb0f2d8d9090f6b08928fa60e5d8295a143670506b131c080a` |
| 196 | `src/components/pitchviz/reference-line-feed.ts` | tracked-unchanged | 7146 | `a1223b4e9f1d4a9dbca085d479cd0160bb954ddf7fe41768580d04a34f0dcb07` |
| 197 | `src/components/pitchviz/uncertainty-lod.ts` | untracked | 10848 | `9590754603f4ff754bdacf4720f49d817cef34fc8df990490c052ab6eaac8e0f` |
| 198 | `src/components/pitchviz/useLivePitchFeed.ts` | tracked-unchanged | 26180 | `5ac4c38cb0074d92d3771238b9a5e7eda1ccd86a65720dc24365834d6b21b490` |
| 199 | `src/components/pitchviz/value-witness.ts` | untracked | 8612 | `8bbac0fa83a7d2fda24d96000d48a798cb96e84ba71934e3e786271080d3667d` |
| 200 | `src/components/profile/UserRoom.tsx` | tracked-unchanged | 11108 | `6f05ffd2a06dcb5749fe144dbc4bc0cd5c6c1b2dc57c7f47e076a8c5343655b2` |
| 201 | `src/components/profile/room/ContinueCard.tsx` | tracked-unchanged | 1871 | `fdfe83ea4123457df123d630f1945cb69aa04ed701fb8424fcb2cc2216aea37a` |
| 202 | `src/components/profile/room/WeekStrip.tsx` | tracked-unchanged | 2414 | `9c019da41d78e562b20477074886980b7fb3fa6a5644b85c0e32e17707d6317e` |
| 203 | `src/components/profile/room/settings/AiSection.tsx` | tracked-unchanged | 8593 | `929780c54d47c5db027c607d18dd6082b3db6034f8831f7d4611db61483f66df` |
| 204 | `src/components/profile/room/settings/GraphicsSection.tsx` | tracked-unchanged | 3863 | `4db356a1a52b5691f5928bc18951cdf3059ee24456391ee5a8380e8fa89ea960` |
| 205 | `src/components/profile/room/settings/SettingsBlock.tsx` | tracked-unchanged | 1236 | `e4ca775d3a0ec816aa025c7821e1fd839ef258e532e646d4a9596c63a35f0fe3` |
| 206 | `src/components/profile/room/useJournal.ts` | tracked-unchanged | 2773 | `a476a74a868f50093294ee6cc0c4ddc71686ee0019a4d6070eb06eaf6f41adea` |
| 207 | `src/components/start/StartCarousel.module.css` | untracked | 19002 | `fc302287dd631961567394d7f9bce32e2dbded05324915db569d3956ca896260` |
| 208 | `src/components/start/StartCarousel.tsx` | untracked | 27001 | `a9706a0e9d2771009f8a4300f538e814d945bbf50f71a49c0766ce353a060a9c` |
| 209 | `src/components/ton/TonOverlay.module.css` | tracked-unchanged | 1442 | `7d7ceba621c45ba2b917a3ce6efb09b4eec8c2469a01a169ec1b0b7c9befa206` |
| 210 | `src/components/ton/TonOverlay.tsx` | tracked-unchanged | 3265 | `755315a0ebc6770a08b2248420bfaf6fbb995ba227a41ae89bca83721bd27434` |
| 211 | `src/components/useLoopContourGeometry.ts` | tracked-unchanged | 5131 | `81d8d729d5ce439d7c04007ccfcb7f93c1c2e3a95793de94cbfeda6f8e5b1d42` |
| 212 | `src/components/useLoopDrag.ts` | tracked-unchanged | 5820 | `54b6e8e10c8210f00cbf19b47541bcc6edd3d697c2fad5e250f978b4352bfea0` |
| 213 | `src/components/usermenu/QuickToggles.tsx` | tracked-unchanged | 8331 | `d209795a31dc3436875af9ff28bace8078f43c6f7ee4af5325aece48c860e2d0` |
| 214 | `src/components/welcome/LoadingSplash.tsx` | modified | 13597 | `225bbe223b1d16003d3fcba738980df971091b18f2d50be095ed1bc5c5c84d33` |
| 215 | `src/components/welcome/SplashSimple.tsx` | tracked-unchanged | 2235 | `6a8f88f9135153a29d50cc390e43c4aadf89681376294abf1325e9fa7aa18538` |
| 216 | `src/components/welcome/TelegramLoginButton.tsx` | tracked-unchanged | 1446 | `5ff80c38c1a1c437f4c8da1c7f96f70de171e59e9560b5b83dbf4a29b829b4ba` |
| 217 | `src/components/welcome/WelcomePage.tsx` | tracked-unchanged | 2729 | `fcf3ff881a78b01bc2846c0aa0dc00079cbc7c314561be835693371edfef9bae` |
| 218 | `src/config/stem-transcode.config.ts` | tracked-unchanged | 2510 | `f2908f5a6a8e53ef5db726d0177487026ecad55c02aaf4decb97f0dc50a1f7cd` |
| 219 | `src/data/transition-presets.ts` | tracked-unchanged | 5958 | `2ad51bd31758a5e49db19c31391180c7383b845030564da6198d425e0e14ed38` |
| 220 | `src/deck/registry.ts` | tracked-unchanged | 1794 | `b0246b5ef2c5f2d4a2b70b978a1f1d7d1f55a4ffb39cd7d2f1c0ecf489cc00c8` |
| 221 | `src/deck/types.ts` | tracked-unchanged | 680 | `493d19ac1cdd414c781dbd0b8bb7f5f5034c5690b21c6428e6ffb0a8464e45d3` |
| 222 | `src/engine-mode.ts` | tracked-unchanged | 518 | `175bc934264b2b12ba8481f22a67ab263f7fa557b8531a14b5f0d588f410b5df` |
| 223 | `src/exercises/exercise.interruption.ts` | tracked-unchanged | 5465 | `d410d1d913654f647edbb8802c8a2e6ada2f4c0c0789ba3b9449657b9093eddc` |
| 224 | `src/exercises/exercise.recipes.ts` | tracked-unchanged | 2718 | `a74271f85b30233af8d40edccb2a7518651de87cc26d8058a54cf41cfd256c37` |
| 225 | `src/exercises/exercise.runtime.ts` | tracked-unchanged | 3382 | `3f64844885d6538283afaf6cbf27a914ffca2ea684cfe7ec5c5c658cc203339f` |
| 226 | `src/exercises/exercise.store.ts` | tracked-unchanged | 13785 | `9e66fbef2752adfebdb44890944c75870a30d7199f07810d31cfbc8a48774edd` |
| 227 | `src/exercises/exercise.types.ts` | tracked-unchanged | 2785 | `325c3ab9ea2151d348917e6a4afff97d17a3315259191eab80c2b1aa1bb0774f` |
| 228 | `src/exercises/generators/backing-ladder.generator.ts` | tracked-unchanged | 3957 | `6025c2b071375cbd3d857e899ce98cddbb0eb1dd3ba109ea737fe31ff25ea53c` |
| 229 | `src/exercises/generators/call-response.generator.ts` | tracked-unchanged | 2824 | `de0fc0138ce0b20add566642007df766eeecbe7ee3e263be9d117c5b598cea51` |
| 230 | `src/exercises/generators/echo.generator.ts` | tracked-unchanged | 1959 | `c5287fed3d617307258359ad00644ea9b4c5aa3fca192b2339d61fd8978e7a12` |
| 231 | `src/exercises/generators/fill-select.generator.ts` | tracked-unchanged | 1976 | `9e27507b714763f0d9e4865046579be51c05e3aef1c6ef4040abcf80f892b3f9` |
| 232 | `src/exercises/generators/gen-id.util.ts` | tracked-unchanged | 225 | `b9f116299dc68638926db86dd79598f46c01344050acedad71d23d26535ab3da` |
| 233 | `src/exercises/generators/generator.types.ts` | tracked-unchanged | 2989 | `4860612f723c2004164b1e9fa99702d52c923ab3979bbc37a3960e3c0e212369` |
| 234 | `src/exercises/generators/index.ts` | tracked-unchanged | 702 | `b558c216e5243856133eb33dccf23e42a1ba55c45023de56498589475c24a7a2` |
| 235 | `src/exercises/generators/tempo-ladder.generator.ts` | tracked-unchanged | 4180 | `f494c86f8578a0d83458cf7b4d307536951ccd1a0343d8ffd38ac535df98ffb0` |
| 236 | `src/exercises/generators/trade.generator.ts` | tracked-unchanged | 4153 | `5df0b7d4514b2ed7f37845c58368b2aa2e21e4ac0d3ca0b46f2e865f6fd32262` |
| 237 | `src/features/ai-coach/AiCoachComposer.tsx` | tracked-unchanged | 1846 | `e8d4d2f7df0430d185ccbfc1842f8bdbd8a186a598e8a6db61f2047d83ff82af` |
| 238 | `src/features/ai-coach/AiCoachHeaderButton.tsx` | tracked-unchanged | 1356 | `f8a40b0213480c665c6d0ab39e79e81c17eafb8577fee80f8ecc8fb3c46cd87e` |
| 239 | `src/features/ai-coach/AiCoachMessageList.tsx` | tracked-unchanged | 2671 | `d25c1ff86285e3333538fb0bcd0209b94b5eab3065e87d73ccd221b794152034` |
| 240 | `src/features/ai-coach/AiCoachPanel.module.css` | tracked-unchanged | 10475 | `eba5405653c415155a148b2d06426deccdb551008e1a132ceb72ecc5269659c1` |
| 241 | `src/features/ai-coach/AiCoachPanel.tsx` | tracked-unchanged | 7681 | `260e4e52c68bb02871c8c6f0d41e77ee03aae986ca4622b78d204fd7a4ff0b93` |
| 242 | `src/features/ai-coach/ai-coach.context.ts` | tracked-unchanged | 5109 | `be91439281284f754c417c5bde65030c5d02bf4538dec6bc30d555cf8fe24f69` |
| 243 | `src/features/ai-coach/ai-coach.prompt.ts` | tracked-unchanged | 2718 | `fe62a16775c4b7bb18979292697077453ba9189f8c0ac72a7fd6c2a4abbb1334` |
| 244 | `src/features/ai-coach/ai-coach.service.ts` | tracked-unchanged | 8697 | `631772fbeed71ad7bff7287fc010da2ebbb35a428f16bae105beff945c752a99` |
| 245 | `src/features/ai-coach/ai-coach.store.ts` | tracked-unchanged | 2547 | `3f032b99aca655a7651da2662a336c25f3ed629993a9d26432a19af89db5454e` |
| 246 | `src/features/ai-coach/index.ts` | tracked-unchanged | 505 | `89824719724559dfb7901c8f845947d31d7842d2156bbb53899c8fadbdf59064` |
| 247 | `src/features/tone/ton.store.ts` | tracked-unchanged | 2072 | `bd401afd823f934e8968b69824a69d2c91bb2ec06f9552d74a7724378c10522f` |
| 248 | `src/feed/ColHeader.tsx` | tracked-unchanged | 574 | `b4393cc3a49019eb08b1a16bfd41fe98635c87b8069daa8182708615061489aa` |
| 249 | `src/feed/EdgeTab.tsx` | tracked-unchanged | 347 | `ca6a2fed8b347d75426cc931095fb3067aa01909d2f3771000d1c5a454de434e` |
| 250 | `src/feed/FeedScreen.tsx` | tracked-unchanged | 4226 | `d244e97819929ca2d4338e32c0805bb2456cd23392dc22951658ab6d3c335aff` |
| 251 | `src/feed/ProfileStats.tsx` | tracked-unchanged | 2703 | `950ff3a140ddf611f4acdba7bf43cadbc58e62bc633369c2a1946986633614af` |
| 252 | `src/feed/TrackCard.tsx` | tracked-unchanged | 2122 | `71aac9e218e9fdcb260e5fec008bbb8eff411882293d7eb78fe768fbd62e345c` |
| 253 | `src/feed/useResizeColumns.ts` | tracked-unchanged | 7103 | `ef7774e69474789fe5b70d3ca1c77d1fe330cfd798912ffe27b2d81b48786d56` |
| 254 | `src/foundation/event-bus/channels/audio.ts` | tracked-unchanged | 1567 | `453ffab4abdd766623a2779dace0793fb70b21edc39dfa00515d42b270a6f699` |
| 255 | `src/foundation/event-bus/channels/catalog.ts` | tracked-unchanged | 581 | `00243eb62589ec06f44270f72ad27427f9f127acdc19e45c5a00a7e6d66d3f45` |
| 256 | `src/foundation/event-bus/channels/practice.ts` | tracked-unchanged | 298 | `56a6cc46fa18dfad113065cd53125e79513e0653777110d73c0b887943c5170e` |
| 257 | `src/foundation/event-bus/channels/sync.ts` | tracked-unchanged | 1126 | `9947e00ceda55a19ce7b88ad9a2b938c6e43a40c83455ec26a2f06e480d0fb65` |
| 258 | `src/foundation/event-bus/channels/track.ts` | tracked-unchanged | 394 | `93b947095aa0e5912a0b163dfa57bc74855ad077ef6cb715747cfe621f719fca` |
| 259 | `src/foundation/event-bus/channels/ui.ts` | tracked-unchanged | 568 | `8272c5254d84d29f5429def1f7c40ecbb84936040e3012086b9cd222491dd93a` |
| 260 | `src/foundation/event-bus/event-bus.ts` | tracked-unchanged | 3690 | `9eb41beac052425ef61fa23068f5f0140227bbe44e5ba86432cc393c309408e6` |
| 261 | `src/foundation/event-bus/facade.ts` | tracked-unchanged | 12891 | `ef0402abd1b892d6078e375c04c61bcdffb25c8e09530fa98b5e5a59e234be1d` |
| 262 | `src/foundation/event-bus/index.ts` | tracked-unchanged | 399 | `8068b26e5bb6ee0597d5552cace7028d048d975e20ea6738a10065a0d3389126` |
| 263 | `src/foundation/event-bus/types.ts` | tracked-unchanged | 3370 | `604a3c238e0e4fc69108b445ada9902fcf4e1d03c1499f05210cda6af0d22e18` |
| 264 | `src/foundation/event-bus/wrappers/lyrics-events.ts` | modified | 8517 | `6c942008bcbb8c8926ace451cc608287383966e36dd4c822a868e0cd79242a00` |
| 265 | `src/hints/ChalkHint.tsx` | tracked-unchanged | 2428 | `948e7feb5e47b5660fc5de1d91542d317fb368203515e98ac77bd0ec1fa8aca6` |
| 266 | `src/hints/HintLayer.tsx` | tracked-unchanged | 13851 | `3b63c0e454707583274fd223751ad0387f6336ee3785df39ecc8303acddcaa9f` |
| 267 | `src/hints/HintToggle.tsx` | tracked-unchanged | 1212 | `f37a4755e2f9c660f565bf373f675e30f5785d296214b6b06d968b6d598be850` |
| 268 | `src/hints/config.ts` | tracked-unchanged | 1602 | `b3f05f1b6f5183964619d3cc0213c84243f5090dfbddd207c3e427e88ef6f810` |
| 269 | `src/hints/eligibility.ts` | tracked-unchanged | 4067 | `c0e610cb024af672c6959bedcbab69e167db73f11bb5128c53b849e6cc8437d2` |
| 270 | `src/hints/hints.css` | modified | 7252 | `7aace5b13a22a2845a95fce082195740373f82637e3dda2a6f526f1886ba52a1` |
| 271 | `src/hints/locale.ts` | tracked-unchanged | 2622 | `b88a9d1669fc4bb60dc699a15dda73f824b1260858e0d6fb558d2918b39b3174` |
| 272 | `src/hints/registry.ts` | tracked-unchanged | 2384 | `61e6e34f2a942e211b05a8ca5030c23be87d1302ac72fcd47d96d9fe24f32646` |
| 273 | `src/hints/store.ts` | tracked-unchanged | 4000 | `c1a5b507dd2068a1a0533705c6b27725d55bda036c76b1dca24e639e4ff7d47b` |
| 274 | `src/hints/types.ts` | tracked-unchanged | 2997 | `e372252b455415fa73a568e11ca7e2bbc0690f09bf7cb54ace6667914866abc9` |
| 275 | `src/hints/variants.ts` | tracked-unchanged | 3707 | `61c44330fc4682f3109df63a284582fbeb5eb74e6d0b4a19dd18b7cc0e43fc1e` |
| 276 | `src/hooks/useAutoResize.ts` | tracked-unchanged | 792 | `b4f0266e879c9bac4c6f70ec5050189316dd848161817cc3c55a5dc003b0ec49` |
| 277 | `src/hooks/useBackgroundManagers.ts` | tracked-unchanged | 9994 | `ec67cea7a5d7321f5cca47513e29a17c52ccfce6856271522b269c3310f495b1` |
| 278 | `src/hooks/useBillyAudioReactive.ts` | tracked-unchanged | 6461 | `2829ae499dd22ad38b144f87af581bc654671ac177a2b19e38859e101a47abbf` |
| 279 | `src/hooks/useBillyControl.ts` | tracked-unchanged | 1662 | `fcfe2e873aef8b0e42b952d19b79b90e90b30f9802e298cf7e070087cc77ecc6` |
| 280 | `src/hooks/useBillyKeyboard.ts` | tracked-unchanged | 5789 | `d401fff9e5f50fd4dde0237cd5231173508316bd11f1f38f6f2499d53450d439` |
| 281 | `src/hooks/useBillyLocomotion.ts` | tracked-unchanged | 11863 | `6ccf6d9434fed2991faa435e86306a8ba55ad0aa48fa2f56585b132b59c06998` |
| 282 | `src/hooks/useBillyState.ts` | tracked-unchanged | 3273 | `368fc17be4083d0d01e7ef641d9909fe270fde84ad80da9467305e816bcad5f2` |
| 283 | `src/hooks/useBillyZoneCache.ts` | tracked-unchanged | 5532 | `7468c61db39a4433e558b142afe7f6fc3ba66a48e7b2c1803648cd1fe5cd7641` |
| 284 | `src/hooks/useKeyboardShortcuts.ts` | tracked-unchanged | 4597 | `037faf58155b89f01b3930772c137aab927065f996eed4fd271da947287516cc` |
| 285 | `src/hooks/usePerformanceTier.ts` | tracked-unchanged | 712 | `b0a11de9405332b6d21b6c6f8b6b8fa06c2cd245ff4863ec66ef5c18601585f9` |
| 286 | `src/hooks/useRoundelPulse.ts` | tracked-unchanged | 1701 | `39ce939e13c937d69bac6d139b583722d8df881755e2b697251e2599996580c0` |
| 287 | `src/js/ai/providers/belive.provider.ts` | tracked-unchanged | 4947 | `78ede6d44dd0d12d5be10148266045379a03a240fd255fdb07d39a255019e54d` |
| 288 | `src/js/ai/providers/gateway-provider.ts` | tracked-unchanged | 8046 | `15fc1b4ae8c30faa8eb854ed95ff8f9974197062ed5010fbfabb47368a0e2a70` |
| 289 | `src/js/ai/providers/openrouter-direct.provider.ts` | tracked-unchanged | 6516 | `59c4e40f9393ce3db7ce54c7b96349c6a2f6a959c95d69d67925c66dd0457749` |
| 290 | `src/js/ai/registry.ts` | tracked-unchanged | 5706 | `6b2dc42f3b44410865c1d2054129870107471630f022b749afe13cf33c5a43f6` |
| 291 | `src/js/ai/types.ts` | tracked-unchanged | 1638 | `5b86ad295395cc28bac827ca77e089bca4179146263ed3d5e3ee20eea1574adc` |
| 292 | `src/oct-probe.ts` | untracked | 10308 | `7b4b924d0b6ef6b421523d931faec255706240131939bdf17b8b633e46f57db1` |
| 293 | `src/performance/performance.clamp.ts` | tracked-unchanged | 1709 | `8c3f011cba1265b7c94007d6faf2ead77f14042a7ad30b15cfdfbeec4c9c1bcf` |
| 294 | `src/performance/performance.detect.ts` | tracked-unchanged | 1963 | `e7b11c76c1f0514d2f5f5ce7ae869b887a781746404bd71d1a3b4ac91d342940` |
| 295 | `src/performance/performance.hooks.ts` | tracked-unchanged | 5863 | `d13714a3544cd2789b58b1dc07ea2e350ea98d7014212253250fcecea0701eba` |
| 296 | `src/performance/performance.presets.ts` | tracked-unchanged | 6690 | `ad968038dc7c7804976bc933f66dea04b66fe7b0eeabb852ac2d82639ffe62c2` |
| 297 | `src/performance/performance.recording.ts` | tracked-unchanged | 2010 | `26fec727d0997a64da0b6a30658713341e7f417b900a90e87d875d4cc92f7c7a` |
| 298 | `src/performance/performance.store.ts` | tracked-unchanged | 4995 | `2557525be8ba24a6b3327cb86f3feb0fd3a447d84343381913c2e9b24d9b0787` |
| 299 | `src/performance/performance.types.ts` | tracked-unchanged | 5063 | `827a39fb986cb56e159c21b9c61aa1756eda17ffd2aefe547640624c509b0e4a` |
| 300 | `src/playback/index.ts` | tracked-unchanged | 618 | `e98078db47879263d5182c860886249b221fe3fef801f7edf036dce59cc44bd6` |
| 301 | `src/playback/playback-visual-runtime.ts` | tracked-unchanged | 751 | `21c897fae906d087ed3dfb7decb856959c8bac3b86ecc173746b803e64e2a7f1` |
| 302 | `src/playback/playback-visual-scheduler.ts` | tracked-unchanged | 4846 | `e95efed3524ca3452a33f9aa0446dd20f3abe9ce8cac359fa8b792578f1c7807` |
| 303 | `src/playback/playback-visual.types.ts` | tracked-unchanged | 2442 | `791c886f327cf9c98c3f612bc32f9cd78234fdeb44791b7ee160aa7002770679` |
| 304 | `src/practice/billy-action-runner.ts` | tracked-unchanged | 3464 | `57a1525ec098e7603bbb8c33041fc1bb36ebe1318b8e7cb1f25eb97b402061a3` |
| 305 | `src/practice/practice-messages.ts` | tracked-unchanged | 2316 | `8671e9fa18f5838dfeb1e23c05d09cda4939c09fec4552ed137dce514eddfc93` |
| 306 | `src/practice/practice-scenarios.ts` | tracked-unchanged | 12088 | `48eb78f530f6a4f12f3f96f9c61c145f23f2319e522385235dc74beb58ab7341` |
| 307 | `src/runtime/visual/css-var-batch.ts` | tracked-unchanged | 2030 | `5cd7e053f01f4964f9fb7726f67c4f2bce8519c075695646e6c246b7356178c0` |
| 308 | `src/sandbox702/PianoKeyboardS702.tsx` | tracked-unchanged | 10986 | `bf26fbe92254a43ae7aea443f421855b833d87c82fd993c0bd83473435ecead9` |
| 309 | `src/sandbox702/PianoRoll.tsx` | tracked-unchanged | 8908 | `775fce75e4e1b2fc1f33f8b03c27ea9a5e65c8dd5eaef6784025a3e57da1e3e6` |
| 310 | `src/sandbox702/PitchVizBridge.tsx` | modified | 21114 | `4aa633e89b117100f6e804d24a0a8556e9094e3dafe6f5adc4abe174e2815ff6` |
| 311 | `src/sandbox702/R3LivePanel.tsx` | untracked | 7178 | `0319dd7b60cda691e00ceeb78fe6a48ff05953d44e6ef8fd72799a24069a2803` |
| 312 | `src/sandbox702/RollCanvas.tsx` | tracked-unchanged | 21356 | `c96264891a7524b66cb1bd41f2bcd0dd40cca6d9d9745dab0c26675b6d6f500a` |
| 313 | `src/sandbox702/Sandbox702Layer.tsx` | modified | 10571 | `72654fb41b1542f1681866ad9de48646f24ffcd52ca3065a58ad816ec1da2e34` |
| 314 | `src/sandbox702/TelemetryRail.tsx` | tracked-unchanged | 8593 | `5c43a303e6d80dbfef1b17483022cf75aeb8aa69d4c5065c19d0af8c6338d19b` |
| 315 | `src/sandbox702/__tests__/boundary-following.test.ts` | untracked | 4138 | `4d610b1b750a5617338f5b7f360a1681d081941b6e6b5435479e195fc4a3e318` |
| 316 | `src/sandbox702/__tests__/decision-gate.test.ts` | untracked | 3613 | `771c7dcbbb5f9f45cd66689fcbd69265ebcd6dbf96b4ea64bf7973c711ad5aa3` |
| 317 | `src/sandbox702/__tests__/granularity.test.ts` | untracked | 4306 | `d6b2d1256b02e8e922a808d4b017c86dea433f03b662914cb05869325e3e73b1` |
| 318 | `src/sandbox702/__tests__/miss-decomposition.test.ts` | untracked | 4360 | `77511db54c84db5a674d396e4e6c0ed28bf7796e8956570bd5b457d4e42c5c26` |
| 319 | `src/sandbox702/__tests__/odd-comb.test.ts` | untracked | 7111 | `4c497ced9e226348bd10241bd78894c7f6f6bf045dff3391d909e63a9862f724` |
| 320 | `src/sandbox702/__tests__/piano-keyboard-s702.test.ts` | tracked-unchanged | 2574 | `f546c66a0b696cee1f87d3c9a557dde0fcee0032ee207b44c8410d857ff2bde9` |
| 321 | `src/sandbox702/__tests__/pitch-roll-geometry.test.ts` | tracked-unchanged | 9987 | `74fd60559a40381fda2f1419f83d445e70ce301370e5df1d5b6683c569eb40e6` |
| 322 | `src/sandbox702/__tests__/ref-boundary-evidence.test.ts` | untracked | 4156 | `67f35a049cbed1eb63b9deae9f37fee259e412052ee9e8feebec642ef8cb5440` |
| 323 | `src/sandbox702/__tests__/ref-period-probe.test.ts` | untracked | 5939 | `20e81b329f2810bd7ebea25f67648ce67f988fd935723da6dbdaf1f3c0fc10fa` |
| 324 | `src/sandbox702/__tests__/run-populations.test.ts` | untracked | 5157 | `5d93b4dd2d79e4ca21aa0a6b76a68a45bc7547803e955b14e38988d1bf55c5cc` |
| 325 | `src/sandbox702/__tests__/spectral-curvature.test.ts` | untracked | 2904 | `307d85524b76b6de866000cf057b788f4307da6015fc3757305c07bfbbf5b05c` |
| 326 | `src/sandbox702/__tests__/upcoming-notes.test.ts` | modified | 10679 | `3535200a6de295a4e8a2eae50fbd13cac0ed057e739975813e54a7f670e90137` |
| 327 | `src/sandbox702/__tests__/upcoming-windows.test.ts` | tracked-unchanged | 2408 | `3bff4181f5565ca21b2a5781d46f4c62453daa1deceb75b452ec68282d29f4cf` |
| 328 | `src/sandbox702/latencyProbe.ts` | tracked-unchanged | 9251 | `b695e8fe169cd10aeb8b18ff387dd153f6b276093f3119228f9f55313528746d` |
| 329 | `src/sandbox702/pitch/LatencyModel.ts` | tracked-unchanged | 3128 | `c690f1a4ecb574d71033853b6b3b42cc609872edb1040a26d09d1a271d708477` |
| 330 | `src/sandbox702/pitch/PitchEngineV2Adapter.ts` | modified | 25725 | `b6ce697fc6face3c7d1157698c080efaa44187542d13881084561e2353b115c5` |
| 331 | `src/sandbox702/pitch/RefTrack.ts` | tracked-unchanged | 3448 | `df4a4992323656713218bea53d30359aa1b9d0d2adb25e2762ddd174dbfd9260` |
| 332 | `src/sandbox702/pitch/__tests__/analyze-log.test.ts` | tracked-unchanged | 4616 | `23986acb72e519053e266e5c59cb5a7ee46f9bb1b52c9eaf93ba6343e7caac10` |
| 333 | `src/sandbox702/pitch/__tests__/clock-domain.test.ts` | untracked | 6066 | `1ae74b101cc81764746f66236979df1e2053274c8dbd82723d6e1b7b29e4941a` |
| 334 | `src/sandbox702/pitch/__tests__/dip-select.test.ts` | untracked | 5966 | `94ab11bf5512aa6ee405cbce3e7a0e3e8337cdf6f7779070c73408afde4c3a4d` |
| 335 | `src/sandbox702/pitch/__tests__/hit-signal.test.ts` | untracked | 7583 | `f69bfecef267f6df63c082c6230d194070004e17800b15d09a3001cb347525b9` |
| 336 | `src/sandbox702/pitch/__tests__/latency-model.test.ts` | tracked-unchanged | 1431 | `aab6127afc07c814f167ed9cbe71996498815387bf8a31536dd36e6a0090b729` |
| 337 | `src/sandbox702/pitch/__tests__/live-clock.test.ts` | untracked | 6069 | `973e2af8bffecba548d1d1d75d76fc27eb215936516610935bfe459fccb8b131` |
| 338 | `src/sandbox702/pitch/__tests__/metrics.test.ts` | tracked-unchanged | 1755 | `eb4f74fa55382a8b54bac3a7e832606d3214dcea4164ed2c903928ae98787fd1` |
| 339 | `src/sandbox702/pitch/__tests__/note-score.test.ts` | tracked-unchanged | 4278 | `a2c7ccb8a58276e7feffc491014a89cac11f8024fb38b193295bddeb38696b4e` |
| 340 | `src/sandbox702/pitch/__tests__/octave-evidence.test.ts` | untracked | 5513 | `d2fcc72e28ce4f6f6989022daa6f181a72e3590c7415e77723ba304b86084daa` |
| 341 | `src/sandbox702/pitch/__tests__/pass-digest.test.ts` | untracked | 1812 | `8221b5339bf474f8bdc30b61c41b37867ca9bcd4e233771f92e79cfd18378ced` |
| 342 | `src/sandbox702/pitch/__tests__/pitchviz.test.ts` | tracked-unchanged | 12942 | `aa579155edf34900aab1451237cca0dcc8a12dc4aad307217220416a25c62788` |
| 343 | `src/sandbox702/pitch/__tests__/r3-live-cadence.test.ts` | untracked | 2589 | `5f128da15d4f29f863f3234e931b16db33d41c78d0fb8ccae88180753e592694` |
| 344 | `src/sandbox702/pitch/__tests__/ref-track.test.ts` | tracked-unchanged | 1347 | `8b88071ff4ea55abb4a5651da81b7913e3e614ea813eccce3fea7ac81e4f27b7` |
| 345 | `src/sandbox702/pitch/__tests__/reference-line.test.ts` | tracked-unchanged | 8304 | `33795564e8399abcf6736db5e8f8e6cbfef4d526b32c24a3d9ad0861f50fa07e` |
| 346 | `src/sandbox702/pitch/__tests__/s1-wiring.test.ts` | tracked-unchanged | 4680 | `4286163d05bff0d49b63e32e57d6f432744006a13d96004a2daaa6d71d13680c` |
| 347 | `src/sandbox702/pitch/__tests__/source-gate.test.ts` | tracked-unchanged | 4557 | `f8c6236079b950834b7f507c2a7f952f7c6b156a76f6674fa58185dc126d0000` |
| 348 | `src/sandbox702/pitch/__tests__/verdict-adapter.test.ts` | untracked | 1260 | `c96685b1180de97f18df9bfc6abd9315b9db1460826774affe9eecc49095ce42` |
| 349 | `src/sandbox702/pitch/__tests__/window-v2-octave.test.ts` | tracked-unchanged | 2552 | `d79534b1dedcea3100cb46e36e5139d002bfdd50357a5f1397067182c517e1e5` |
| 350 | `src/sandbox702/pitch/__tests__/window-v2.test.ts` | tracked-unchanged | 5528 | `334fe668db3190c8e75f64595b331a2d0fb1826e672554e96a93973d987da827` |
| 351 | `src/sandbox702/pitch/analyze-log.ts` | tracked-unchanged | 7758 | `2bd3f4a63197208d8d81b05954dd7538189be942de228c539c6726874613cfd5` |
| 352 | `src/sandbox702/pitch/boundary-following.ts` | untracked | 7082 | `8881c914e2e02288d332b8a36013f435b05eb13b7edceab37328167252124fdb` |
| 353 | `src/sandbox702/pitch/card-params.ts` | untracked | 12120 | `1dad2f11f7722db6d1149fb1f63b7ee15df3c5ef162adfd1fbb03ab221d84f1b` |
| 354 | `src/sandbox702/pitch/card-source.ts` | untracked | 2482 | `aa5fa40beb7c92756d12fe5dc5fac5c2068e51489d2115206fedcd716c1b755c` |
| 355 | `src/sandbox702/pitch/clock-domain.ts` | untracked | 8524 | `3fecc41c5b3f028c45b2d89b77f7a652551f0edfa7fb1b2788fe5ea17653c347` |
| 356 | `src/sandbox702/pitch/config.ts` | tracked-unchanged | 1586 | `2723a912466d7cc65f49934eecb4ea3c026f7a1012387665e8662906535e4162` |
| 357 | `src/sandbox702/pitch/context.ts` | tracked-unchanged | 1448 | `b0fd5f9e0c206abf4e59e6a39c2d4e8d3947d6e3add15ac727ffe34dfe5ef0db` |
| 358 | `src/sandbox702/pitch/createPitchEngine.ts` | tracked-unchanged | 1037 | `5942f0f2c838fb7bba1bc89cf004226d198d48ae911ee7f79fcafdc07e6679f7` |
| 359 | `src/sandbox702/pitch/decision-gate.ts` | untracked | 6197 | `6ca021205e75ea8e360e062d3bf9912bc88637fedcc07781c7b3606de255db9c` |
| 360 | `src/sandbox702/pitch/dip-select.ts` | untracked | 5563 | `fac8a8b5bab04a3093bdecb9a935a1b0e5bcee8a79b49534ed39989b88d7b9b1` |
| 361 | `src/sandbox702/pitch/granularity.ts` | untracked | 7947 | `fd502187e88e9c666e574830599c3d4b2d08f74c276fd59e2dd3e5a7e5533e30` |
| 362 | `src/sandbox702/pitch/graph-components.ts` | untracked | 3418 | `84e77bf4fdff3a07e3e1919a27da468572d7257f1409b045a6606115da4cd767` |
| 363 | `src/sandbox702/pitch/hit-signal.ts` | untracked | 11404 | `c7617ad77bad4eb1ce6556261753d65cc3aa7b972e4b21a9081af414dada3918` |
| 364 | `src/sandbox702/pitch/live-clock.ts` | untracked | 8822 | `fa00afe0063fbfcab783fb34a84497e1c55076c93ed2a1ac40fbb08f41f87d20` |
| 365 | `src/sandbox702/pitch/loopback-calibration.ts` | untracked | 5991 | `8ededb9bb3a9df75b54a36647335ca6ecedea0e00dc826dce20a58cc0a809b8d` |
| 366 | `src/sandbox702/pitch/metrics.ts` | tracked-unchanged | 2969 | `5ecdeb314126ecaa034cbfd650e42e18d134db3940ca010374a905bca5bddb16` |
| 367 | `src/sandbox702/pitch/miss-decomposition.ts` | untracked | 7799 | `de9b19358b4a08654080a344eac28ca4d844db7e481c7a2ddf4707c8b50e5354` |
| 368 | `src/sandbox702/pitch/note-score.ts` | tracked-unchanged | 7420 | `157aaa85396de53dddcada3c1a7b2adfb820e54754ebd17329063b7e643df7c3` |
| 369 | `src/sandbox702/pitch/octave-evidence.ts` | untracked | 9877 | `11e915f4567efecb578c9661d6b48e0d27ae4046ea5bdc79890cf398645e0e83` |
| 370 | `src/sandbox702/pitch/odd-comb.ts` | untracked | 11299 | `01cd0c0fe436ba44d1263505bcc4091f0a1fc1ead99436669068bcb284b557b7` |
| 371 | `src/sandbox702/pitch/pass-digest.ts` | untracked | 1741 | `97e87e94ab6563a2db3882b26d0e0c43d3467a31cc430770951e89cc09fd616d` |
| 372 | `src/sandbox702/pitch/pcm-capture.processor.js` | modified | 1641 | `7d5a0117c20ab9422a101258d8d54cef9bb16fbc9528a9acebc6287c01dff8ef` |
| 373 | `src/sandbox702/pitch/period-gain.ts` | untracked | 5022 | `016017b9d178c83e497f659a9258c2ef8f41f3c12dcdac5074b10ecd1e6dae4c` |
| 374 | `src/sandbox702/pitch/pitch-core-v2.ts` | modified | 10449 | `21dfd6602fabd4ab0fa7673155935bb6c91950d9f25dc65db532f5b011bc25eb` |
| 375 | `src/sandbox702/pitch/pitchviz.ts` | tracked-unchanged | 19141 | `c3ef2bca494bd0374ac64efc5f000c1657859facf8674be82fdeb6d31b6cd982` |
| 376 | `src/sandbox702/pitch/r1-live-dump.ts` | untracked | 4654 | `d8a9d9e110599254441d542d0b4f0373acb2fbab4d3a6159c54cf6322416f7cf` |
| 377 | `src/sandbox702/pitch/r3-live-cadence.ts` | untracked | 469 | `a2344eb88ebf63c38da9201e7cec6a757086957d4c5d6271cc52045d33cd3b47` |
| 378 | `src/sandbox702/pitch/ref-boundary-evidence.ts` | untracked | 7731 | `e80ac765409fa56cc2adf86be58b8a976f9efd7215130455b61f8c9a9ba2012c` |
| 379 | `src/sandbox702/pitch/ref-period-probe.ts` | untracked | 6520 | `46a9810a283ec58210e87085297bd81ab2bd810b5a7bbda18c3d6014d2cf6042` |
| 380 | `src/sandbox702/pitch/reference-line.ts` | tracked-unchanged | 4932 | `55947703aa45c05b9d3a988c6e2adf7e37bf9dff4cbbe73e8d30ae54af8253f4` |
| 381 | `src/sandbox702/pitch/run-populations.ts` | untracked | 6746 | `d0115b436f6f0255d7ebec310511323ea93b6ba33542b4dbe755b0763d30ab91` |
| 382 | `src/sandbox702/pitch/source-gate.ts` | tracked-unchanged | 4079 | `ecc574fc37f6d64ddd14d4d52e191181c5637e3584946e2f204045bb8ee47da6` |
| 383 | `src/sandbox702/pitch/spectral-curvature.ts` | untracked | 7359 | `827e47597f1f1022b376b474a88880739cbae2378c6ea52afd5caa48da63166f` |
| 384 | `src/sandbox702/pitch/subharmonic-lift.ts` | untracked | 17269 | `ebf865131ef65cddf44256dda510904ba383dce11e83963ab10e0beb5635a5fc` |
| 385 | `src/sandbox702/pitch/types.ts` | modified | 4899 | `d9466987d9801338687dcd8e6b23693210f72f6bf69d2a1914661e6a870a1536` |
| 386 | `src/sandbox702/pitch/verdict-adapter.ts` | untracked | 642 | `8b48500f596970673781595f47c74e700d9def69f44415b580c5c191d43c65a5` |
| 387 | `src/sandbox702/pitch/window-v2.ts` | modified | 4433 | `2c8667d6c56fe1f6c1f79e77455c1a9ced9b8eef107f9fa3d10664ce845c3cf4` |
| 388 | `src/sandbox702/pitch/yin-core.ts` | tracked-unchanged | 2412 | `1382fa6427569402f9f1c45eef0d642896b822cf9c128459f28705b35c82c5fc` |
| 389 | `src/sandbox702/pitchRollGeometry.ts` | tracked-unchanged | 18589 | `b438533b231f9da551ba8e27b194739dad82b73fdaf3a614698b8ecfd17439ba` |
| 390 | `src/sandbox702/pitchTelemetry.ts` | tracked-unchanged | 3449 | `8d28eea205725681d6e3485b5d65ce13ff3c1e42430c01eb836cdbf785b620cf` |
| 391 | `src/sandbox702/pitchline/LineV2Layer.tsx` | untracked | 54533 | `bf5b7fef093892c180ca3820814582d06ca7a6d71577aa7d122cc20a75247e92` |
| 392 | `src/sandbox702/pitchline/bth-probe-fixture.ts` | untracked | 10379 | `34d903fdeb3c230dc28b1872139e3276fbce976dbf9ed8867895a1c34e7f7026` |
| 393 | `src/sandbox702/pitchline/buildContour-v1.md` | untracked | 5833 | `c662688d9ffae426c5a9b584887d1f162f9443dfea77dc3cae2e6bf59cd9d5e8` |
| 394 | `src/sandbox702/pitchline/buildContour.test.ts` | untracked | 6087 | `283800fe7b40a5a4370d5c722a0b6d8304cd8f9663d1d71337a4ccf870638f35` |
| 395 | `src/sandbox702/pitchline/buildContour.ts` | untracked | 5510 | `99492c01382701068eab1f12fafd27405d843bbc0cd2ee395b2ed229525edc90` |
| 396 | `src/sandbox702/pitchline/contract-v1.md` | untracked | 9547 | `c503a6604ab1f4acdf32c23cce6e40a493c5d2dadf2041c41cfe2f9b6e894ef6` |
| 397 | `src/sandbox702/pitchline/contract.test.ts` | untracked | 4959 | `0b28630422e37e6fc3ffc8e13b89092ca9302a5972aeaf27d49edf975216b320` |
| 398 | `src/sandbox702/pitchline/contract.ts` | untracked | 5120 | `e5b1beb03361c9245a0bd56a96c7ed2190d0d6d3ed220f33153b0a0721aef696` |
| 399 | `src/sandbox702/pitchline/curve-paths.test.ts` | untracked | 2691 | `e03e3e12062934661e19676f7f3f87fd03dbddf22371563919eace421c4ef6c9` |
| 400 | `src/sandbox702/pitchline/curve-paths.ts` | untracked | 1748 | `d8871552df194656e07efcdee6fc551019446d8dbc6778921e7706b202ca563d` |
| 401 | `src/sandbox702/pitchline/editSet-v1.md` | untracked | 4015 | `3348a11cf440abd473e0c574c03f2eabeb1f64b91fcf5066ffc1ab16703c7416` |
| 402 | `src/sandbox702/pitchline/editSet.test.ts` | untracked | 6019 | `02b46ae976a071ca1f474523e697162fdc6a2037431441a33db256f63d3b510e` |
| 403 | `src/sandbox702/pitchline/editSet.ts` | untracked | 3079 | `aaa135aba209ae6a576b4403945e7a3ffb4125a043ef2f548da2460e51a4ddb7` |
| 404 | `src/sandbox702/pitchline/envelope-v1.md` | untracked | 4248 | `b4df87a522665ec4c5294b025b394575ae2e1c49fc23019565e7a81cac3f1227` |
| 405 | `src/sandbox702/pitchline/envelope.test.ts` | untracked | 4484 | `844112afe55655687e44290af442a90d33e7ef2bf0d3713190169ac8660564d6` |
| 406 | `src/sandbox702/pitchline/envelope.ts` | untracked | 2463 | `126a98b2e6de66bc50fdce96dc1e1df0a4334a79ac97bcc237608bf7acb668bf` |
| 407 | `src/sandbox702/pitchline/hopCost-v1.md` | untracked | 4595 | `7d8a86da2be8cedfa9c794b6ae15175266d970dbd1b8c25ad54fb880dc089466` |
| 408 | `src/sandbox702/pitchline/hopCost.test.ts` | untracked | 4638 | `83aef6b0fee22ee2ef6e61e3a5ebc7f2334ee3d65327295e4f0aa272554b5d91` |
| 409 | `src/sandbox702/pitchline/hopCost.ts` | untracked | 4208 | `946794a4a8daa37b4089959a4b3f56cf1b55d98ad1e28e9a936cdf53bd0fdf3d` |
| 410 | `src/sandbox702/pitchline/matchNotes-v1.md` | untracked | 4063 | `b897c628810b3f5c1c7be2fd54b6150eb6a1ec30c0aae01351a932875fe2103e` |
| 411 | `src/sandbox702/pitchline/matchNotes.test.ts` | untracked | 4439 | `b3b883f26955b9131f70a434f721d00aa3edd59d5a2482bab3764a130f65407a` |
| 412 | `src/sandbox702/pitchline/matchNotes.ts` | untracked | 3949 | `0514d1aefc7c673ac8a5b53f0f1d04cf0abb43307d69a3eff99c9e6200778d52` |
| 413 | `src/sandbox702/pitchline/metrics-v1.md` | untracked | 6008 | `d6c77dc019e7c87230f2fc6e69bd16420ec3b09d884d22acf76146bd9a2b9a65` |
| 414 | `src/sandbox702/pitchline/metrics.test.ts` | untracked | 7539 | `4abd2415884440773da1c6b8bfc1809c3ccd1e0d4b19191925a212e31a1a947c` |
| 415 | `src/sandbox702/pitchline/metrics.ts` | untracked | 5840 | `3b7b73074b5889d6bf7a1eb66476110ba28e3354d30813788ef43a2376fffdca` |
| 416 | `src/sandbox702/pitchline/noteOps-v1.md` | untracked | 4289 | `3f8aff1dc2dba1335657f028bf2fd7f77462e8fc3e31f6005e3fe4a6b0980cf8` |
| 417 | `src/sandbox702/pitchline/noteOps.test.ts` | untracked | 5433 | `465080c8b22a2545ecc3d9ec1ffc7fbc60d5a5e4ecc2a0c2d80e3f077165c7d1` |
| 418 | `src/sandbox702/pitchline/noteOps.ts` | untracked | 3391 | `441edbf6be5bd34aa0f4185081b506ccf6e13b47669b2c971484fc74d03935b5` |
| 419 | `src/sandbox702/pitchline/operators-v1.md` | untracked | 4722 | `7bf284374230827ea829c3d60da57adf1056b6cba40e30dfecc134816b286c59` |
| 420 | `src/sandbox702/pitchline/operators.test.ts` | untracked | 6870 | `6639624aa80828251848309f166f09f3691cbe040f73dfcb4d62eb5b5fd3111c` |
| 421 | `src/sandbox702/pitchline/operators.ts` | untracked | 5669 | `e9d4652e757736739f2f95f9c94b96148155fc2dc9f5dfffd6adfadb124e7317` |
| 422 | `src/sandbox702/preview/roll-preview.tsx` | tracked-unchanged | 16328 | `c49c7285177b0d787efe75d5bbe1590ae4e4ecd23b03481eeb20356160143ce4` |
| 423 | `src/sandbox702/sandbox702.css` | tracked-unchanged | 11122 | `ca584def2c312ae92341a71ba5bf4218135bb661ae0ab86728caa77ba5cb7410` |
| 424 | `src/sandbox702/upcoming-notes.ts` | modified | 51435 | `a6a32751f97713a279ad2d883e6da580cb43b6caaab8acc5e35eb2460c949652` |
| 425 | `src/sandbox702/upcomingWindows.ts` | tracked-unchanged | 3833 | `c778dfc67ce3ecb94c9bd27a42c047a57f211e94a25f80fc10d4dfc0be2c89a2` |
| 426 | `src/sandbox702/useS702Columns.ts` | tracked-unchanged | 5747 | `56aa01ebba2c7ad326da7958b1df1ee1ec4593a8f029b06f573e2ac60eff5f21` |
| 427 | `src/sandbox702/useUpcomingNotes.ts` | modified | 6777 | `767ed2b458d2a935f4cc677a331a1cf473178cc89daad908f3bb2b60e2e5efbd` |
| 428 | `src/services/__tests__/camelot-map.test.ts` | untracked | 1603 | `3e67337869854f6b34ce28607bcef714ab3b0e3f75bc612b512c04f7718ed635` |
| 429 | `src/services/__tests__/lrclib-word-alignment.service.test.ts` | untracked | 2449 | `a3d1e5425f3a895607c298294b1b3795ebb6c3b72100199888ef8133849a16ba` |
| 430 | `src/services/__tests__/upload.service.test.ts` | modified | 7983 | `4cdf244d6ec96aecd83ada625ddd3714082f80b1491a527a74c9f354555ae9db` |
| 431 | `src/services/audio-analysis.service.ts` | modified | 9637 | `d9a6aaf977d7fcf3d922f38fc3a690ad693cf82b46b40f0cc817fc05c2cbff7c` |
| 432 | `src/services/auth.service.ts` | tracked-unchanged | 8877 | `8855134f0e35bad86d23731856d35a8fe4842f07b2b54ab8c5ad984c82c98ed2` |
| 433 | `src/services/auto-lyrics.service.ts` | tracked-unchanged | 99137 | `6db9595fb2120ef8c9cf2aa593698bfd911360aa61c24954138c5e3ec3997976` |
| 434 | `src/services/block-scene.service.ts` | tracked-unchanged | 11846 | `45344ab18c22d8b7d19923ca70a504477be36275f33ab2dfdde2706a223e79d7` |
| 435 | `src/services/cover-art.service.ts` | tracked-unchanged | 12008 | `cbf17723acbedcfbba660b102e0e4ee4eba7bf8dff7bf01b642725e8091726fc` |
| 436 | `src/services/cover-theme-applicator.ts` | tracked-unchanged | 2304 | `74c609941e40c409650d63b8cc4567fbbabd0c40237e612182119f131aa4822c` |
| 437 | `src/services/first-path.service.ts` | tracked-unchanged | 3556 | `dbb5a3796126d5b2fe12252c9554468c21ec282bf424add6294e80c980b40d6a` |
| 438 | `src/services/idb.service.ts` | tracked-unchanged | 27121 | `08efd780355e2f3d7fadace5af344526fdbe36482b6e91611de5a6d609c24107` |
| 439 | `src/services/lrclib-word-alignment.service.ts` | untracked | 10575 | `47fc5eeddc2c301ca7a577f7736e199ba3e1adb4170e61dfe9ecdd0b540e0a67` |
| 440 | `src/services/metrics-sync.service.ts` | tracked-unchanged | 4027 | `4722dd8114175184c94cce0bb40ab0ea344dc200c12d5b63e8ffbd1a305717e0` |
| 441 | `src/services/mode-switch.service.ts` | tracked-unchanged | 8206 | `7ae4bb0425ef6865651687f2deb8bac672cbc080d0606f16e77a49b2c24298e0` |
| 442 | `src/services/mvsep-polling.service.ts` | tracked-unchanged | 19994 | `b45f9150a11192aa7f408d127fc665b0262953d8800cdcd2bd665342095044a2` |
| 443 | `src/services/mvsep-queue-log.ts` | tracked-unchanged | 2973 | `36ebded4209a00bbba697f7fdd234b5f117e66818e16c5b9b8b89dcbe8101fe5` |
| 444 | `src/services/mvsep.service.ts` | tracked-unchanged | 25974 | `0a15303971f58ba3342665c90136fb5ed562c56556edd9390fcc40a699ff3dd2` |
| 445 | `src/services/playback-orchestrator.service.ts` | tracked-unchanged | 2397 | `cf42b31e9ab7eda16c245a62164f2b529a7058b59416296603b6abb8fb0f83db` |
| 446 | `src/services/practice-journal/aggregate.ts` | tracked-unchanged | 4827 | `80f17100457cd3b3198f0c093ea4f797b57b8ef0c33808055457536c1b85a661` |
| 447 | `src/services/practice-journal/date.ts` | tracked-unchanged | 835 | `dd92d56e5b66350ccb43d54525cb3e6caa0074443e6d9e0bb9284d6111465070` |
| 448 | `src/services/practice-journal/queries.ts` | tracked-unchanged | 1200 | `c8a1e434fe55dd78a95525f9f2371c5e5cc08214f27dc29252020ef68559183c` |
| 449 | `src/services/practice-journal/types.ts` | tracked-unchanged | 1212 | `c4792f8eabebff2f2c9023a423f7f63212e5fe8abceeaa7fc4f252519186f123` |
| 450 | `src/services/show.html.service.ts` | tracked-unchanged | 1937 | `770c9af6f5e3c2de2ca2e268630f777e064f0ea9d6affefe98a1c6fb5d018190` |
| 451 | `src/services/show.image.service.ts` | tracked-unchanged | 1994 | `594eb26ea4d713ce3a4510a62037081c20ceead8ac101943c6b3205d05e34bb8` |
| 452 | `src/services/tg-upload.service.ts` | tracked-unchanged | 2719 | `8f2a351a4d2a06578a9cde48f8d50a71712e293b08e232a15bbbecb509ae8228` |
| 453 | `src/services/track-facts.service.ts` | tracked-unchanged | 4479 | `c14840c3283547c007016a6c5e57ed070949bd601e6e1feac57b60e47d26a8ba` |
| 454 | `src/services/track-meta.service.ts` | tracked-unchanged | 10663 | `d028693c2122e293950dc2cb41a5c7e9ace4c79fd88798de0efda37a2362b072` |
| 455 | `src/services/track.actions.ts` | tracked-unchanged | 8059 | `cb69d691f9009f8c0b01bc0d967842ba75130e25e8ae84619df9194c4929a881` |
| 456 | `src/services/track.loader.ts` | modified | 25685 | `03eae7c279a57e5afeac3505ab8f9080ffa5519e87fc5cc3ba7d520f7c574587` |
| 457 | `src/services/upload.actions.ts` | tracked-unchanged | 1750 | `c75170c71f0e96fc6f8b208336eeb55a9b0f01669427e97876e34e89da8fa2c3` |
| 458 | `src/services/upload.service.ts` | modified | 55854 | `0d78f888acd5423ab341c6cbee78ffebb0c09029e169b5aa5dec7de9d3048579` |
| 459 | `src/services/vocal-onset.service.ts` | tracked-unchanged | 15248 | `e7d452887b6e0629f07ab7896041679ae532c4e2164cfcdd86d86ccf604e7f22` |
| 460 | `src/slot-matrix/compute-slot-matrix.ts` | tracked-unchanged | 7517 | `92abf2bd93923f144b0e3cf1c141dfd12122c0ef479ac9aa8fb33bd040a244de` |
| 461 | `src/slot-matrix/measure-next-block.ts` | tracked-unchanged | 6764 | `0b0ab59038fa15aa7db651c4d312d32468e7c43bd012a2b1bb4c146e856e7823` |
| 462 | `src/slot-matrix/slot-matrix.types.ts` | tracked-unchanged | 10135 | `699bb81e90a161a7bd50a712db9c5405804cf244957506a185959c122c0cd6c7` |
| 463 | `src/slot-matrix/slot-matrix.utils.ts` | tracked-unchanged | 5491 | `f8dca05de276b43ff9d931e17e3739e17cff8f407278daad3787a901ccda9f63` |
| 464 | `src/slot-matrix/transition-preset.types.ts` | tracked-unchanged | 4899 | `cfcef38f60fb9f0b50a83dea0e64795ea757287be395ee4a90f74f563becbb42` |
| 465 | `src/slot-matrix/use-slot-matrix.ts` | tracked-unchanged | 7787 | `735dec53818fe088fe1ff400320b9a40cfe164cd535e3b4925899de6072b978c` |
| 466 | `src/stem/stem.store.ts` | tracked-unchanged | 11813 | `bd4e2646fea1167183d55e489e44155bf952843e97eb4358556f7b5411521820` |
| 467 | `src/stem/stemTypes.ts` | tracked-unchanged | 16235 | `7df723b8048f609b439f0891fa6846d1d26d9e6975eb06e792cfc5d36432b0e3` |
| 468 | `src/stores/__tests__/app.store.test.ts` | tracked-unchanged | 1974 | `a2d26ddf3d5b5ca62a7e4b9dc642ab0b94e1beb3a875d0715446bbc2ac7e9a35` |
| 469 | `src/stores/__tests__/audio.store.test.ts` | tracked-unchanged | 2286 | `1ecfbc81fcbecc145d45f696f04be165cd93d61e04b2eb78d5aaeb89e549d2ec` |
| 470 | `src/stores/__tests__/batch-remain.test.ts` | tracked-unchanged | 4152 | `bff56159363e42c581e3997e142d039e217b401c002da505cdf72437e6421198` |
| 471 | `src/stores/__tests__/lyrics-structure-gate.test.ts` | tracked-unchanged | 6719 | `7c01f3668cae93a7b58b7e29f128f90c76b8e149ced8f7a90f050a7537cd392f` |
| 472 | `src/stores/__tests__/markers.addMarker.test.ts` | tracked-unchanged | 2554 | `4de223219cc0a3ed3a145f64e3345a6322fc64f29cee802fba4c648252df8a52` |
| 473 | `src/stores/__tests__/medium-stores.test.ts` | tracked-unchanged | 4802 | `790dcc8a83731d5b0ad5f10f9d698cb462158800f40c8a63ce149367ff3c862b` |
| 474 | `src/stores/__tests__/mode.store.test.ts` | tracked-unchanged | 1557 | `92c62a4fa053383679776ea95241477d928e6b5bde42b7be0c0efe374f546daf` |
| 475 | `src/stores/__tests__/mvsep-key.store.test.ts` | tracked-unchanged | 3372 | `173b74302e35d4aa1bb6c308d1cb6053a2e54e9c81ffce08c05b047431755f99` |
| 476 | `src/stores/__tests__/mvsep.store.test.ts` | tracked-unchanged | 2207 | `1874091ee95a576512ae84a314ebd40ccd7fdcacbdbf51e0a7b39cd3595fcbb0` |
| 477 | `src/stores/__tests__/pitch-store.test.ts` | tracked-unchanged | 2854 | `f60ce558f517d571dbf3263daa55477aef9f264c7afcb4071bdccc605c22f330` |
| 478 | `src/stores/__tests__/practice-session.store.test.ts` | tracked-unchanged | 2970 | `bbd9313a328edef08abec105cd59026b8f564d46089af863ab97a5483f537a72` |
| 479 | `src/stores/__tests__/show.store.test.ts` | tracked-unchanged | 2206 | `561bb7f56c3ec8a63972a6e7a1f4831607c6d590ea2b7a157d40d339f0e1b462` |
| 480 | `src/stores/__tests__/simple-stores.test.ts` | tracked-unchanged | 3127 | `1dfb9bdc841f3246a99cceb316a1ccd0c4864fe544b9f316ecae0953f834580e` |
| 481 | `src/stores/__tests__/track.store.test.ts` | tracked-unchanged | 2930 | `b34c1078a0e188abc2df7d491200e7b0ad04b603dd76df379a29af422373a0ef` |
| 482 | `src/stores/__tests__/ui.store.test.ts` | tracked-unchanged | 1526 | `f9bc62a7ee43f4339454aba3bf3aee0eb37b2db701408ebd70b11a5ccb4391c2` |
| 483 | `src/stores/__tests__/wordSync.store.fill.test.ts` | untracked | 3761 | `d75fc7f69d6c0a2bfaf890b785e8fae4d5913a8f8b517dd53f2dee75eba512ce` |
| 484 | `src/stores/__tests__/wordSync.store.usable.test.ts` | untracked | 1691 | `bf50f86b5f7fd415e2efeac40bee6e4873ebc656364807e309cde896c93c8548` |
| 485 | `src/stores/ai-settings.store.ts` | tracked-unchanged | 3419 | `e526d802734b4cebdd634005ba7803c232100a0b83d7f4b85096b2480628a48d` |
| 486 | `src/stores/ai.store.ts` | tracked-unchanged | 1701 | `08f19b86c37be3d3036b90faa10b70ca861b69cd915d37663c6a0145260eadd8` |
| 487 | `src/stores/app.store.ts` | tracked-unchanged | 687 | `2f5070965f90eb23b25ae00a67f175b601db188efa8d809bf7abb8c331693430` |
| 488 | `src/stores/audio.store.ts` | tracked-unchanged | 2255 | `903fda7e24b248e74207e8b0f3f8fd9ca8f3c6e93ef57580a8a93142bf5daba0` |
| 489 | `src/stores/blockScene.store.ts` | tracked-unchanged | 1075 | `9654ea33f984d85842511b6af14b83028e3761ae79f723f5ea64430d898d1b61` |
| 490 | `src/stores/blocks.store.ts` | tracked-unchanged | 1525 | `95694e0d9761bd69f5bda3977041688a2e922b645325f71282a79bc7e8896696` |
| 491 | `src/stores/camera.store.ts` | tracked-unchanged | 1524 | `1c187387be79b109cef98c8ff283c8b3a37cf4395d365badf313f9fe2cc56ef6` |
| 492 | `src/stores/deck.store.ts` | tracked-unchanged | 1073 | `a398d05b89cdb6481a0b1cac6fa48d637468368f55e0dcda3d408b4900d62672` |
| 493 | `src/stores/ghost.store.ts` | tracked-unchanged | 837 | `139ea46f9d0d25d7baa3ead628a8f0240187ee46594dce7eadeee270841598ac` |
| 494 | `src/stores/loop.store.test.ts` | tracked-unchanged | 2329 | `4d3b71d3877c750762b4f7f65db3063e12635080c9b33ea4ff7ae32a2efd30e9` |
| 495 | `src/stores/loop.store.ts` | tracked-unchanged | 11361 | `1e1613d8e1741a4424414ef8891fffae300c1069cb4eaa41143180e157f43e98` |
| 496 | `src/stores/lyrics.store.ts` | tracked-unchanged | 5771 | `edffc5c52f4cb8b19ae4d358edabdbdfe85067788db5de9a041669a7958c21c4` |
| 497 | `src/stores/markers.store.ts` | tracked-unchanged | 2759 | `dd62ad8811dc3dc73527141a52b76184bb107c4d6e5fc531a9dbef9aa263d43a` |
| 498 | `src/stores/metrics.store.ts` | tracked-unchanged | 3533 | `cdff655cfe50d0e8d0a78e321dd9eec6a0b645d50e1669f469c014b626d58614` |
| 499 | `src/stores/mode.store.ts` | tracked-unchanged | 293 | `e6b0831fb9b2dc58725b5b7434d937265cd2d0283abfcb5d15b693c88c502cd1` |
| 500 | `src/stores/monitor.devices.test.ts` | tracked-unchanged | 2917 | `92ab6265a5f3e88bcbbfab62643d31e3e36af98d8078e3eec0fd6b837c239990` |
| 501 | `src/stores/monitor.store.ts` | tracked-unchanged | 19001 | `0d683146e549c6b6504f6f721baaf737e380690d03349d95387d6dd3bc961cc6` |
| 502 | `src/stores/mvsep-key.store.ts` | tracked-unchanged | 2735 | `e96c55021ec7c4ed5459500bcf56e1e6ab2288fc2d725d2a22128200a837e068` |
| 503 | `src/stores/mvsep.store.ts` | tracked-unchanged | 5595 | `2cf942780598578e745c65dda13f214c6f9a638ad892c93e36f91933a5f84158` |
| 504 | `src/stores/notify.store.ts` | tracked-unchanged | 1013 | `ba0ad1c95778758a452f239a06824d9ef0fbbbfde3d90444e0be378f859bee3b` |
| 505 | `src/stores/piano.store.ts` | tracked-unchanged | 512 | `407c393eeb80c828fd0bc78b9491f5d69fe4e71a1bcba821359022f6e747b6d6` |
| 506 | `src/stores/pitch.store.ts` | modified | 4743 | `5cef26b6139fb7e4f519eb7ef4878f7380b93880d7612daf60c2c30ddf916805` |
| 507 | `src/stores/pitchViz.store.ts` | tracked-unchanged | 7438 | `9766eb0e3bb0bd47ff98d55395e7f42895e0ef8c485f13ee28b6401b78afd558` |
| 508 | `src/stores/plate.store.ts` | tracked-unchanged | 1567 | `8e5ea3e673a4a79a747cfca0b2f24c0682c45a9d66770702c8c7f192c1418f72` |
| 509 | `src/stores/practice-session.store.ts` | tracked-unchanged | 16744 | `344552580b83b023c769facfc95d8ae6d6652db722aa6dd4e80d93384836872b` |
| 510 | `src/stores/recording.store.ts` | tracked-unchanged | 4400 | `c2a6bb8e97b6d904c55ae3b526f7ab4502771ec623d0589c09979217ae4bfa19` |
| 511 | `src/stores/show-editor.store.ts` | tracked-unchanged | 21926 | `4d614cae7ab526c84ce69975d07939587a1c96478622925af8dd39ab42b411d0` |
| 512 | `src/stores/show-presentation.store.ts` | tracked-unchanged | 1607 | `0d4d7d012779264c3ba887847123cdd2e42dea8f7d661c916fe415caf5b41e96` |
| 513 | `src/stores/show.store.ts` | tracked-unchanged | 364 | `b0d2b7b4a850510c814e2874f06c2fb53747222257a0ffd2369328276c106eb9` |
| 514 | `src/stores/textStyle.store.ts` | tracked-unchanged | 11846 | `ce6a1500ec3f217d4f13142a5775b938c8e92e6863792ccc482db2cf7d3a7d79` |
| 515 | `src/stores/track.store.ts` | tracked-unchanged | 2883 | `872897be947041e5f4541e79d80b617b73ecb24e9a2be3b83e26f14f446c9576` |
| 516 | `src/stores/trackInfo.store.ts` | tracked-unchanged | 3547 | `2447b1f3de758036048edfb87eae953b1a39af09351bc534af8fd5b1f36342fa` |
| 517 | `src/stores/ui.store.ts` | tracked-unchanged | 3351 | `639e853c11a0baa312d588638582b82117416103cda0e9b2da8f7fec3c8ceec3` |
| 518 | `src/stores/user-profile.store.ts` | modified | 8777 | `dfb2d9371d15350cd7366786229d3840ea37a0cdf717b12ff68b7e1f97d30f69` |
| 519 | `src/stores/wordSync.store.ts` | modified | 5371 | `7ca41ddc0390182249a7a55c31ea7d06f3e21279b7b1c5bae8404a855b5e8c99` |
| 520 | `src/structure/block-colors.ts` | tracked-unchanged | 2883 | `9eadd229937660c88f077f5a54d1c6f589acb0e9e7467aaa9f7ca194a891fcc0` |
| 521 | `src/sync/canvas/draw-grid.ts` | tracked-unchanged | 1353 | `ce344af8815d8bc5b67e5f67db38a015444b1361856016ab62ba6564d9e6eaf4` |
| 522 | `src/sync/canvas/draw-markers.ts` | tracked-unchanged | 4272 | `c45af8fa9b39016c2640bc22348e09502cfea67c12c3457b08ee6b70312dad11` |
| 523 | `src/sync/canvas/draw-waveform.ts` | tracked-unchanged | 1680 | `59b7256d85857840a1bc512aa9bf4ac49009d2b34b7f8f8b861d975d6384c6ec` |
| 524 | `src/sync/canvas/hit-testing.ts` | tracked-unchanged | 2370 | `8c9671db5ae078f055970d904c6f33b403768f170ae10cfa3a5f3394f5c9d584` |
| 525 | `src/sync/canvas/peaks.ts` | tracked-unchanged | 881 | `444a9cf94edfce6d9595c772cd4673362737329f3f904c372f4f0e69d06477a7` |
| 526 | `src/sync/components/SyncEditorPanel.tsx` | tracked-unchanged | 49919 | `ceb0ed2462b2cb3891828368231394d22b059d622fd9357be3c04618b101c2b4` |
| 527 | `src/sync/components/SyncLyrics.tsx` | modified | 8240 | `0be3ec6cfeb577d4786750caee8c320e61f77a99ad5d133c06a42d27bfa716d6` |
| 528 | `src/sync/components/WaveformCanvas.tsx` | tracked-unchanged | 23853 | `ccba30a1a6f8863b32d6e963a73544695289be8438908b2155f275851edf14d3` |
| 529 | `src/sync/hooks/useWaveformData.ts` | tracked-unchanged | 6531 | `0d48ecf1790a441ed3669e9be361e8f121bdf439bbba21ac829885b2ffaf30f1` |
| 530 | `src/sync/hooks/useWaveformRender.ts` | tracked-unchanged | 4263 | `e64c5adbdfe7bf5f18bb76bf3a4714a230154d23af274966ad665e9190cdb7cc` |
| 531 | `src/sync/hooks/useWaveformViewport.ts` | tracked-unchanged | 2710 | `f99044dcadc1f29ccc24dbe1c099bb060f90c203dd8b1e4d5ae70a73af0c8aa1` |
| 532 | `src/sync/selectors/word-selectors.ts` | tracked-unchanged | 1175 | `85aa60b6ac386aa0a48e6393830c52811726a82c9bb5c8ecc71cf03dea8897cc` |
| 533 | `src/sync/services/batch-publish.service.ts` | tracked-unchanged | 3261 | `67b180c89ee9ad2a35763c3ee511be818c0a1083dec18d78ccaf2bc7f441862d` |
| 534 | `src/sync/services/zip-export.service.ts` | tracked-unchanged | 8717 | `6db6e3eb2efc912f06e94a8d11329a03212be7db592a9c98574fdc834f7cc93a` |
| 535 | `src/sync/store/sync.store.ts` | tracked-unchanged | 3594 | `edfeae915246840e1ed9ad6cb0432af16c95ce681cc939ddfb3fa03e74ca9457` |
| 536 | `src/sync/word-sync/confidence.ts` | tracked-unchanged | 617 | `de476a319d7feeea6a068634e80e5d733921605c08bd47c31e5c28c9cc5640f0` |
| 537 | `src/sync/word-sync/config.ts` | tracked-unchanged | 373 | `010bc368415f3f6afe92b69cd1f9d66183fe05a5ab280f4927f737d5fa8f66f3` |
| 538 | `src/sync/word-sync/hash.ts` | tracked-unchanged | 462 | `9fc27cd195bb6bf14e450c4ecd6e6eb64f35ea989055d0059c013fb797f1dc11` |
| 539 | `src/sync/word-sync/line-map.builder.ts` | tracked-unchanged | 2192 | `c324e17845952de5b7d0af4cea5bfaf97d8c1be7c2c3f64e8c3bd9857d43ff86` |
| 540 | `src/sync/word-sync/line-map.types.ts` | tracked-unchanged | 222 | `33833c0c70920753a58c466aa60a0f364d07f841ad52962ec7533a993f0e6f65` |
| 541 | `src/sync/word-sync/providers/base.ts` | tracked-unchanged | 968 | `a17ced34755d2a98cc911f02b9648a94975bd3d41f50055c285e9ee367e7077e` |
| 542 | `src/sync/word-sync/providers/gateway-align.provider.ts` | tracked-unchanged | 1858 | `5ba9d7e5fc405e474739548edd374b81285b63c6700e2e6183fd7958862ad224` |
| 543 | `src/sync/word-sync/services/ai-lyrics-sync.service.ts` | tracked-unchanged | 3497 | `807082424e993fd44fb682d73202e1291dd70884b353810ef9c0b481a04f3eb9` |
| 544 | `src/sync/word-sync/services/alignment-cache.service.ts` | tracked-unchanged | 2091 | `057fe03ce40a148c678fd821aed9dc6dce9a07ad326bd6e83573828b8169373f` |
| 545 | `src/sync/word-sync/services/alignment-request.builder.ts` | tracked-unchanged | 1555 | `174d7f1d2529157fbc1ceb331224272e0b495ae13719cd706e4291a63a732a5c` |
| 546 | `src/sync/word-sync/services/lyrics-align.service.ts` | tracked-unchanged | 734 | `73b8a95d82fe5e2a9fe161632f3dfb6e8e0d4a51bbae3b2968e9f23921b9c140` |
| 547 | `src/sync/word-sync/types.ts` | modified | 1808 | `c7c1dfacbdcf0bd20dacc308c2654b40c588a2566d0357772002fe43ace10c8e` |
| 548 | `src/takes/takes.assets.ts` | tracked-unchanged | 2728 | `3e28612062c4b86eff1ab980f529da363c3f56594df2c5271c6097a1240524fe` |
| 549 | `src/takes/takes.store.ts` | tracked-unchanged | 4872 | `f9ad58e5a97c50d246218e0b9a94499a7d873a54167505a1d5cd654c7158080b` |
| 550 | `src/takes/takes.types.ts` | tracked-unchanged | 2059 | `bfd4071e6631d4b1605f9fac020b94874a0ce0dc325266932d17bcf1700fe309` |
| 551 | `src/theme/engine/css-injector.ts` | tracked-unchanged | 5080 | `5569997125581a691922b7db295d67295fe5f854f5bebd1edf115bf8026333ba` |
| 552 | `src/theme/engine/resolver.ts` | tracked-unchanged | 1396 | `4709af472fd945ce318f2c8e63ddc98e667aebfcdf480d014fc40a4dd7b787bc` |
| 553 | `src/theme/store/theme-store.ts` | tracked-unchanged | 2160 | `a388ef4afedd1f1e8e597939e28c06ab45a710e07878d476c4487afa315803cb` |
| 554 | `src/theme/themes/default.ts` | tracked-unchanged | 2577 | `ce5e536d933c14e4dfb817d848f7db3b8f84e33e4a4fadac7c5ecd746c47b57d` |
| 555 | `src/theme/themes/index.ts` | tracked-unchanged | 512 | `613ff64a0ca28d934c4a18df946e48d9b36bc46e5f96635d73092da39d31ebf8` |
| 556 | `src/theme/themes/neon-night.ts` | tracked-unchanged | 1128 | `2b7cf0199f4b30f25f51a629f1c63d789e951a28a1c1b8dd05a550ce97a02803` |
| 557 | `src/theme/tokens/component.ts` | tracked-unchanged | 890 | `9febe04df9b61428c7532b8f2cba119ec62b94e7b0b31ebf8351ae6f1b51979a` |
| 558 | `src/theme/tokens/primitive.ts` | tracked-unchanged | 1430 | `e48c111d074fbeab85225f9252d97fff4b7f0d63ba3f2e8e3f1933f67437d18e` |
| 559 | `src/theme/tokens/semantic.ts` | tracked-unchanged | 1581 | `184e6514aad54f911e7e181bb7d60b980c20ce1c4de1cdbfd5665e53de439815` |
| 560 | `src/theme/types.ts` | tracked-unchanged | 5976 | `f85f353d3ddd8e05a63440eaf2440d445a13d02e09325027e9e7a10b60af7205` |
| 561 | `src/trackmap/trackmap-fx.registry.ts` | tracked-unchanged | 4544 | `8923047ea0015d235efb708825a11e5eaa4447d4f94569430062c925cbe67143` |
| 562 | `src/trackmap/trackmap.store.ts` | tracked-unchanged | 2696 | `a2d7ea262952d95ddbe57844e6a6b22822a47061080d5e73cc7cf02feaa325aa` |
| 563 | `src/trackmap/use-trackmap-fx.ts` | tracked-unchanged | 6450 | `268e6943a60a0549ec56f013c3971954b6beb24635cfd77f9c585a3e52b98eb8` |
| 564 | `src/transitions/concertTransitions.ts` | tracked-unchanged | 16825 | `08a2137e37a4a8344f2611dca66f578d6b78944c785cfe4dcd543956e3fba093` |
| 565 | `src/triggers/TriggerDebugOverlay.tsx` | tracked-unchanged | 4190 | `9dbb1af244491e0dbdb4389d55faae578571128e13cc48e24a5cf39d455faba3` |
| 566 | `src/triggers/WordHighlightLine.tsx` | tracked-unchanged | 3735 | `e761086f53604ad827fb6efbc09228df65bb995a387c51ccad31a75d5c2dd3f0` |
| 567 | `src/triggers/detectors/__tests__/word-line.detector.timebase.test.ts` | untracked | 1803 | `85ba5e4d91a4b73c6c5eb0c1713f485ff2e62c5e6517ef7e2f15c3c1c2ff162d` |
| 568 | `src/triggers/detectors/word-line.detector.ts` | modified | 4368 | `b5a370bf240ce73e94ace38123d4fb33414292fabb13e6b3382cad11e5b839a3` |
| 569 | `src/triggers/trigger-visual.service.ts` | tracked-unchanged | 8199 | `df73467fd2a940f0a5a1fed47a8b69109d2f86be3af1ae1b58e08cc44c4bf367` |
| 570 | `src/triggers/trigger.bus.ts` | tracked-unchanged | 947 | `b41670a96a57c604f06b390aee3ef52dee450cab7f9517023542a3f693abe34a` |
| 571 | `src/triggers/trigger.engine.ts` | tracked-unchanged | 1045 | `b2bbe9fb84dde4e167145ba8e828f009a3b0912f94df356ae0b0eb6416fd96b0` |
| 572 | `src/triggers/trigger.store.ts` | tracked-unchanged | 746 | `f07cc2a74010129c3fbddd85d222ee0a990f10f2aafa8c4812bf53d298b2b7d6` |
| 573 | `src/triggers/trigger.types.ts` | tracked-unchanged | 1743 | `fe6494ddc4dc1b0f1dbac63afa95bc70a3e1aad1df21889a92bf4e5ae2811535` |
| 574 | `src/types/cover-theme.types.ts` | tracked-unchanged | 322 | `9c76eba690394686510af6f9f5d211eeac695981272911e8d9df4313851417aa` |
| 575 | `src/types/metrics.types.ts` | tracked-unchanged | 605 | `ff22fd70a3fdbdfb353318d751734a7337629a73d2437ac300ee33ea6354f9d4` |
| 576 | `src/types/persistence.types.ts` | tracked-unchanged | 3555 | `0aef9b50e261581c4fbe5fcdc38b648f484310d006c04da01111e9b792d55520` |
| 577 | `src/types/show.types.ts` | tracked-unchanged | 2749 | `ad5b6cfacdbb344a0770efcdac3d29e19e4cc7fe1f48c05414044f597e5b3c4a` |
| 578 | `src/types/textStyle.types.ts` | tracked-unchanged | 5929 | `803fb740165516f18bc198f684acd2e707ed623f7c8aed86a5c872d516a1180c` |
| 579 | `src/types/track-meta.types.ts` | tracked-unchanged | 1375 | `d81b090bc8c7bd3331fabbe3ef57856830ce6ad629764f9639ae563b14f9fc71` |
| 580 | `src/types/user.types.ts` | modified | 4464 | `91732cf786e6d2540b721be3f229b67218cee42d3b42e6ce2fd8677c07f06ee1` |
| 581 | `src/utils/audio-context-manager.ts` | tracked-unchanged | 1431 | `69224b2d9bf7f24352d247787554b758f4a6f53f779d7a990ee11585c97766ee` |
| 582 | `src/utils/block-time-range.ts` | tracked-unchanged | 3622 | `abcc7e07a2b670ce1f3cfdd78ad57f8a8d2cf7dad14e9731e234d6d0da924553` |
| 583 | `src/utils/block-utils.ts` | tracked-unchanged | 21166 | `409f7ad4149ee3293b7966bed73abe1cbb84776f1bd3b6035647552cd1b32f06` |
| 584 | `src/utils/image-resize.ts` | tracked-unchanged | 1844 | `6f4ab114b1ed4214c00ef55b8a99aed93c641793687b6c29d34755f7f43888bd` |
| 585 | `src/utils/markerUtils.ts` | tracked-unchanged | 4245 | `d00d9e3182aaf45c7becf7621535e38add26e73d6ec55abc2f8afeb3d1b95c9c` |
| 586 | `src/utils/mp3-transcoder.ts` | tracked-unchanged | 6882 | `83ab8ec3bf9aa99ebc9bbe3139a889a1ff99bca28a4a6cbeac5f0d5d6d3c3649` |
| 587 | `src/utils/notification.ts` | tracked-unchanged | 9157 | `93f659ec0751866a264c5e78a07294383d9d119f8e8c4a633af0b3c8aa6bf88b` |
| 588 | `src/utils/roundel-pulse.ts` | tracked-unchanged | 1617 | `64651ec13c4ce77fa3f611febdbacd173c2dba72b5eb8007b42aa013ac91b222` |
| 589 | `src/utils/slugify.ts` | tracked-unchanged | 1291 | `338342fd8099cd3f00faacde75ab9b6ea6d048129ab0074c6be3d051a9879cf8` |
| 590 | `src/utils/storage-quota.ts` | tracked-unchanged | 1301 | `1c889f5e3ca38f6930770045b4e59950bba1825773c8561ec1e10beba606a331` |
| 591 | `src/utils/structure-formula.ts` | tracked-unchanged | 913 | `4939cb086bf9458c763c0ba985a406529a549344334a05ef3e7fea35b4cd5d5d` |
| 592 | `src/utils/subblocks.ts` | tracked-unchanged | 3662 | `75d6f120a14c7c797f04d74ebe3dfabc8a35e48c64ba9ac93267e008c3310b4c` |
| 593 | `src/utils/zip-logger.ts` | tracked-unchanged | 2996 | `bad17a51844b4f7dc04726ecf562150ae91595598b412973dd5fbb4e91b7f263` |
| 594 | `src/utils/zip-preflight.ts` | tracked-unchanged | 3865 | `b73412ddf30e941ca864b7bd3b725b3c08fbfe9369cefb3e03f3ea4d93e18a3a` |
| 595 | `src/utils/zip-transcode-pipeline.ts` | tracked-unchanged | 4925 | `93ebac84b0ddfce176062c01dd688b0c0002f7caf5cb7460397f39b30b95ca09` |
| 596 | `package.json` | modified | 2705 | `4226dee914033bc063d1c50d62817c9f4816c8195829b19a62b73a394f9794ed` |

## 7. Исключено из snapshot
| Категория | Причина |
|---|---|
| 178 удалений и 29 divergent-коммитов локальной ветки | review-ветка отделена от истории `pitch-a8-sandbox`;base — `origin/main` |
| `.tmp-mockup`, `.tmp-v`, `.tmp-m4`, `.codebuddy`, `.opencode`, `inbox`, `PACK-*`, локальные логи | временные/персональные артефакты, не исходники |
| `docs/audit/04-SECRETS.md`, `07-SECRETS-FULL-SWEEP.md`, `team-m/*TOKENROUTER*` | документы с секретной тематикой; содержимое не читалось и не публиковалось |
| аудио, видео, пользовательские материалы | отсутствуют в allowlist |
| `node_modules` | зависимости не публикуются; junction/hardlink в клоуне не создан |
| посторонние modified/untracked вне разрешённого графа импортов | не relate к PitchLine/Billy |

## 8. Проверки и реальные результаты
| Проверка | Результат | Статус |
|---|---|---|
| `git diff --check` в клоне | exit 0 | **CONFIRMED** |
| Статический import resolution по `.ts/.tsx` | 828 файлов, 0 неразрешённых relative/alias-импортов в `src/` | **CONFIRMED** |
| Исторические `docs/modernization/handoff` с битыми импортами | присутствуют в base `main` до snapshot, не являются частью разрешённого графа | **CONFIRMED** (pre-existing) |
| Имена allowlist на секреты/артефакты | 0 попаданий (`src/theme/tokens/*` — ложные срабатывания по слову tokens) | **CONFIRMED** |
| `tsc --noEmit` / `vitest run` в изолированном клоне | **NOT AVAILABLE** — `node_modules` не удалось смонтировать через UNC/9P (hardlink и junction запрещены средой) | **NOT AVAILABLE** |
| Проверка Actions | deploy.yml / deploy-rehearsal / deploy-seo → `push: [main]`; pr-gate → PR в main; roadmap → main/PR/dispatch; frozen-guard → `workflow_run` | **CONFIRMED** — push в review-ветку деплой не запускает |
| Branch protection / rulesets | удалённые настройки локально не читаются | **NOT AVAILABLE** |

## 9. Непроверенные области и риски
- Реальный browser runtime PitchLine/Billy в этой ветке — **NOT AVAILABLE**; GO-01 браузер ещё не запущен владельцем.
- Автоматические тесты в клоне — **NOT AVAILABLE** по причине выше; запуск в исходном репо не подменяет проверку snapshot.
- Сборка (build) не выполнялась: нет зависимостей в клоне.
- Если GPT_11/Gwen5 обнаружат пропущенный файл, он добавляется отдельным commit с новым SHA.

## 10. Правило ветки
`review/pitchline-billy-gpt11-gwen5` — review-only. Запрещены: merge в Main, production push, deploy, release/tag,автоматическое слияние, изменение GitHub settings и секретов. Решения принимает Никита.
