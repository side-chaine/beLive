# PITCHLINE BASELINE · PUBLICATION ALLOWLIST · 2026-12-14

**Основание:** OWNER GO 2026-12-14 18:10 · архитектурный документ `PITCHLINE-ARCHITECTURE.md` (SHA-256 `ca62d11498c1f74a6c5e0cc1f869ce6e1393485b487f62b7aa38ad342ef63e56`, 112 строк) · REV01 (`21f562d4…`).
**Канонический runtime (TREE-ID):** `/home/nikit/projects/beLive` · HEAD `b2c77fc` · DIRTY 453 · `PitchCanvas.tsx` `02c643f9…` · `RehearsalRail.tsx` `3a16af09…`.
**Целевая ветка:** `pitchline-baseline-2026-12-14`, база `origin/pitch-solutions-2026-12-10` = `d4b3ade`.
**Правило:** `git add .` запрещён; каноническое рабочее дерево не переключается и не чистится.

## Решения по mount/boot

| Файл | diff base→worktree | Решение | Причина |
|---|---|---|---|
| `src/main.tsx` | +3/−0: import/install/dispose F1 precompute | **ВКЛЮЧЁН** | все три строки относятся к PitchLine |
| `src/App.tsx` | +60/−8: PitchVizBridge mount + rehearsalSceneReady + StartCarousel и др. | **ИСКЛЮЧЁН** | смешанный diff; копировать целиком = протащить несвязанные правки. Минимальный mount-патч этим движением не разрешён. Следствие: boot-smoke NOT AVAILABLE |
| `src/sandbox702/Sandbox702Layer.tsx` | нет изменений | **НЕ НУЖЕН** | база уже содержит нужную версию |

## Включено: 61 RUNTIME-REQUIRED

| # | path | SHA-256 |
|---|---|---|
| 1 | `src/audio/pitch/note-quantizer.ts` | `9c3e3ee7cff58fd6e2f12d9128e7f49898696d1dc062391ba45b79e019f417b7` |
| 2 | `src/audio/pitch/octave-shift.ts` | `48a2c26ebc525a07d1dcba4293595ffdc7c6471f533f789fb7cca989314aa27d` |
| 3 | `src/audio/pitch/pitch-engine.ts` | `758eb65357563e052acc71d658cfb9f04ae9124a4c3f68978ee1403afef33b67` |
| 4 | `src/audio/pitch/pitch-visual-bridge.ts` | `fabd62e7bc952839ebd1f2cd100e4aa3835e602631a5554a55442d3ad24b4e8f` |
| 5 | `src/audio/pitch/reference-service.ts` | `505c58d64f0a68a11316529a6188cab193ff5afd47cde1e3f0631eefb5896f96` |
| 6 | `src/audio/pitch/ring-buffer.ts` | `3691319b32e785175f0ab624f8795027e074622851b41efa05ff8f68e5298e6f` |
| 7 | `src/audio/pitch/truth-frame.ts` | `a81f7a8e1b262271aa5d22e06be47f6a06230c9dc5c50e95a285ceaea163f059` |
| 8 | `src/audio/pitch/types.ts` | `3ae35d8acc2ccf3151b27558557908621d46ba83a4679447ce48531148f533f2` |
| 9 | `src/audio/pitch/yin-detect.ts` | `fc8c7884388a350f137453cbcf30a6c9f884aa17eba41eab4d4dddaba044d2fa` |
| 10 | `src/audio/pitch/yin-processor.js` | `1dbafde1d2306886dbac0f282b67d28e51b2317001c9b2024db297702208f0be` |
| 11 | `src/components/RehearsalRail.tsx` | `3a16af09c332e41359d8b98c59844dfbd29f1bc85632cf7faaa4002676a2cd05` |
| 12 | `src/components/pitchviz/PitchCanvas.tsx` | `02c643f987188c4f54492db6b2e8bb1122680fd1c34479ae8c2959840fc1691e` |
| 13 | `src/components/pitchviz/PitchFullscreen.tsx` | `e9bf3e15902de250293d0937d82e455bc7dd57176ae0af87429111e0c4842b0b` |
| 14 | `src/components/pitchviz/VizBoundary.tsx` | `b9cde0d9f53be433dd7833ae5d1dc395a2bc775c9add925a9005da3c153c0c8a` |
| 15 | `src/components/pitchviz/blend-contours.ts` | `aabd42958e8141555e5bb0a8ebbcfb92c2639729a79fd3aff85d73a8601b6e0d` |
| 16 | `src/components/pitchviz/contract.ts` | `927492c8220a040e93b13bea1c2edf0ebb81eb651e1111d0a9f2a501b5587ea8` |
| 17 | `src/components/pitchviz/core.ts` | `b37c8de173517040e948410230d7fbf22b1211e9da2d62b53997197c5891734f` |
| 18 | `src/components/pitchviz/note-checks.ts` | `c6326f385839be63f66018be3f0e7a43dacc23280d083f2fd3f753926098300d` |
| 19 | `src/components/pitchviz/notes-render.ts` | `53246cbc418e2912d0d7edf3242c13f7d7d5a286b9dd81eee3dea4922fe9b376` |
| 20 | `src/components/pitchviz/notes.ts` | `6c27e3d68d6fb5017daa200343a57b5ad8498818dd69ec647cbdaf276c3656fe` |
| 21 | `src/components/pitchviz/oct-event-ledger.ts` | `e2d8d694720ac7a826944d8fcbf93df8672444ee7d4d99a586f0f527ae5151d9` |
| 22 | `src/components/pitchviz/oct-fragment-classifier.ts` | `9ed91d21e7fc7e8e43b3266bf8f40579f6fd0ebb4b5373007bf1ce9d7927d72a` |
| 23 | `src/components/pitchviz/octave-consistency.ts` | `2853b8caf1ce78f4dee840470e7a563c516d189b02dc07477ffc12f584ada555` |
| 24 | `src/components/pitchviz/reference-line-feed.ts` | `28dfbf2cd95f1b679a24c3291ea30eb7900de8842eaf98e828064462063b2820` |
| 25 | `src/components/pitchviz/session-viewport.ts` | `a6013bc5ea710429eec8b9691ecfdba8b756fe95e4fb12ce80053545d1659af8` |
| 26 | `src/components/pitchviz/uncertainty-lod.ts` | `9590754603f4ff754bdacf4720f49d817cef34fc8df990490c052ab6eaac8e0f` |
| 27 | `src/components/pitchviz/useLivePitchFeed.ts` | `c8777aeccab6109b2152823c7c111be086d92c236085e4ee79823a067d638f14` |
| 28 | `src/components/pitchviz/value-witness.ts` | `8bbac0fa83a7d2fda24d96000d48a798cb96e84ba71934e3e786271080d3667d` |
| 29 | `src/sandbox702/PitchVizBridge.tsx` | `5d242130668c8294f75296d6d5f9029f07c6ba776a7b6fecdd92b7713d29669b` |
| 30 | `src/sandbox702/pitch/PitchEngineV2Adapter.ts` | `7957719ab5f869d9fca87c9e7d956d7edbdc778a88e2bc98a2edf44b9a2020b5` |
| 31 | `src/sandbox702/pitch/RefTrack.ts` | `df4a4992323656713218bea53d30359aa1b9d0d2adb25e2762ddd174dbfd9260` |
| 32 | `src/sandbox702/pitch/analyze-log.ts` | `2bd3f4a63197208d8d81b05954dd7538189be942de228c539c6726874613cfd5` |
| 33 | `src/sandbox702/pitch/clock-domain.ts` | `3fecc41c5b3f028c45b2d89b77f7a652551f0edfa7fb1b2788fe5ea17653c347` |
| 34 | `src/sandbox702/pitch/config.ts` | `2723a912466d7cc65f49934eecb4ea3c026f7a1012387665e8662906535e4162` |
| 35 | `src/sandbox702/pitch/context.ts` | `b0fd5f9e0c206abf4e59e6a39c2d4e8d3947d6e3add15ac727ffe34dfe5ef0db` |
| 36 | `src/sandbox702/pitch/createPitchEngine.ts` | `5942f0f2c838fb7bba1bc89cf004226d198d48ae911ee7f79fcafdc07e6679f7` |
| 37 | `src/sandbox702/pitch/dip-select.ts` | `fac8a8b5bab04a3093bdecb9a935a1b0e5bcee8a79b49534ed39989b88d7b9b1` |
| 38 | `src/sandbox702/pitch/octave-evidence.ts` | `11e915f4567efecb578c9661d6b48e0d27ae4046ea5bdc79890cf398645e0e83` |
| 39 | `src/sandbox702/pitch/odd-comb.ts` | `01cd0c0fe436ba44d1263505bcc4091f0a1fc1ead99436669068bcb284b557b7` |
| 40 | `src/sandbox702/pitch/pcm-capture.processor.js` | `7d5a0117c20ab9422a101258d8d54cef9bb16fbc9528a9acebc6287c01dff8ef` |
| 41 | `src/sandbox702/pitch/period-gain.ts` | `016017b9d178c83e497f659a9258c2ef8f41f3c12dcdac5074b10ecd1e6dae4c` |
| 42 | `src/sandbox702/pitch/pitch-core-v2.ts` | `21dfd6602fabd4ab0fa7673155935bb6c91950d9f25dc65db532f5b011bc25eb` |
| 43 | `src/sandbox702/pitch/pitchviz.ts` | `60143857cffcf5739c8970e3b5a160402d60bb2ddf35301c13fe2de6332ca9bf` |
| 44 | `src/sandbox702/pitch/reference-line.ts` | `55947703aa45c05b9d3a988c6e2adf7e37bf9dff4cbbe73e8d30ae54af8253f4` |
| 45 | `src/sandbox702/pitch/source-gate.ts` | `ecc574fc37f6d64ddd14d4d52e191181c5637e3584946e2f204045bb8ee47da6` |
| 46 | `src/sandbox702/pitch/subharmonic-lift.ts` | `ebf865131ef65cddf44256dda510904ba383dce11e83963ab10e0beb5635a5fc` |
| 47 | `src/sandbox702/pitch/types.ts` | `d9466987d9801338687dcd8e6b23693210f72f6bf69d2a1914661e6a870a1536` |
| 48 | `src/sandbox702/pitch/window-v2.ts` | `2c8667d6c56fe1f6c1f79e77455c1a9ced9b8eef107f9fa3d10664ce845c3cf4` |
| 49 | `src/sandbox702/pitch/yin-core.ts` | `1382fa6427569402f9f1c45eef0d642896b822cf9c128459f28705b35c82c5fc` |
| 50 | `src/sandbox702/pitchline/ab-variant.ts` | `a82ef5d42f4604d1cf9813723e1eeb863980c68724fd65dd2a02986d13781f24` |
| 51 | `src/sandbox702/pitchline/buildContour.ts` | `6aad1aac756d01227d6acb11c9b005061f0327560131b549128bcccff249ee46` |
| 52 | `src/sandbox702/pitchline/contract.ts` | `e5b1beb03361c9245a0bd56a96c7ed2190d0d6d3ed220f33153b0a0721aef696` |
| 53 | `src/sandbox702/pitchline/curve-paths.ts` | `d8871552df194656e07efcdee6fc551019446d8dbc6778921e7706b202ca563d` |
| 54 | `src/sandbox702/pitchline/envelope.ts` | `126a98b2e6de66bc50fdce96dc1e1df0a4334a79ac97bcc237608bf7acb668bf` |
| 55 | `src/sandbox702/pitchline/f1-persistent-cache.ts` | `5eb4228111ddc384f00eeb6989facc34eb88106a55466ae49c8fe92d01c92b9b` |
| 56 | `src/sandbox702/pitchline/f1-precompute.service.ts` | `b01a2a2c31bbe9c3f033bed2a9055f2027e2f5a4e8136897973ce6680938a446` |
| 57 | `src/sandbox702/pitchline/f1-source.ts` | `76a67a6bc29437d726f84bc0a7e2fb53578e7c78ee49305209c6d67b9349890a` |
| 58 | `src/sandbox702/pitchline/smoothing.ts` | `19078f72faad56ff597a332a17a5c7d0438aa3446d971451dd7f215261751fcd` |
| 59 | `src/sandbox702/upcoming-notes.ts` | `ec4e4f900e7fbe27017e9396760c5ee1a1dd732a0d1b8e5c5e8c0f646045ccf4` |
| 60 | `src/stores/pitch.store.ts` | `5cef26b6139fb7e4f519eb7ef4878f7380b93880d7612daf60c2c30ddf916805` |
| 61 | `src/stores/pitchViz.store.ts` | `c9c779769be2f8341152c4f23bd210998532ead1b381ae6b4f8b41bcc3b807e1` |

## Включено: tests для verification gate (66 + 3 file)

| # | path | SHA-256 |
|---|---|---|
| 1 | `src/components/pitchviz/__tests__/accept11-axis-independence.test.ts` | `f831fce47b80c62c49ab41ff230b7af2fb9ea4999fb60efaeb02b5f042c61bec` |
| 2 | `src/components/pitchviz/__tests__/blind-provenance.test.ts` | `53c0471c5a1f6e4352dc5fee5d2c5a0e65134b4272401f5f279870dc1c0b7ca1` |
| 3 | `src/components/pitchviz/__tests__/canvas-payload-clear.test.tsx` | `37f8793d9b70f713154c28e188a95f8e889724a1887263a5c87890544d32739e` |
| 4 | `src/components/pitchviz/__tests__/canvas-reference-integration.test.tsx` | `23e6836960f8cd081396a97a7c8fed72a05c476edbfece69c6be7a0092144a77` |
| 5 | `src/components/pitchviz/__tests__/canvas-split-temporal-safety.test.tsx` | `33ee15df38b09b90a64b178a41f316b13c653aa56f4fabbf555db41c5397dbd9` |
| 6 | `src/components/pitchviz/__tests__/explicit-loader.test.tsx` | `5a90fadba19bc32f00b9a35c3591897eb00934327f7cef6f3da2298243c5be45` |
| 7 | `src/components/pitchviz/__tests__/explicit-parity.test.ts` | `e1c7d55854ff95989ee74175d489f9ef38d08b92113d15aaefa6a1b8a6314c68` |
| 8 | `src/components/pitchviz/__tests__/f1-own-view.test.ts` | `c5f003dbb3a0ab91a2b1b0d2f8baf16950371f3cb9d8aa24ce560db89e8e0f9b` |
| 9 | `src/components/pitchviz/__tests__/f1-product-states.test.ts` | `038a01b28e80b249f0657c6bba6f6090487ee1a2f3cfd875514fb2880080273c` |
| 10 | `src/components/pitchviz/__tests__/f1-reference-input.test.ts` | `c6e4fb298be9002845420ffbb0e573f3c8e5b0591d6a4b9309c814fb2883b25f` |
| 11 | `src/components/pitchviz/__tests__/presentation-resolver.test.ts` | `e31ac463ce63f291800c36d4c3d6451b66d8bf86a735649ca5886ac675befa0f` |
| 12 | `src/components/pitchviz/__tests__/raf-lifecycle.test.ts` | `32d950e27b48d3bff94986be9c41b8e6a97bc8e47e40821151900b590aa27088` |
| 13 | `src/components/pitchviz/__tests__/rail-to-canvas-arbitration.test.tsx` | `e370b19a1239f730dbedcff91f886b44ff85e478a6f0e7acabb4ef3862a18802` |
| 14 | `src/components/pitchviz/__tests__/reference-arbitration.test.ts` | `53255708430c064935e2e097bd1c703228fad56b22dae5b3290ab0c17ed78101` |
| 15 | `src/components/pitchviz/__tests__/rehearsal-rail-f1-lifecycle.test.tsx` | `0391efd583fb2ca4f4a9fe1ec25bf14e7ad7ac8a6a64b987a8f532627fcadaa7` |
| 16 | `src/components/pitchviz/__tests__/rehearsal-rail-wiring.test.tsx` | `423962320d5bce9fde7e34abcc6b482d551e7b9a8f9d374b767b7d4517ce0ab2` |
| 17 | `src/components/pitchviz/__tests__/rehearsal-scene-readiness.test.ts` | `15688b790c55a111d352005e71d19e892c556158d5bb3f70c9717ef5736ab5bf` |
| 18 | `src/components/pitchviz/__tests__/session-viewport.test.ts` | `2b7d9239e4e7834010e546ba4c8acca8ec5a11b31232d0a74a590329a3db001d` |
| 19 | `src/components/pitchviz/__tests__/surface-state.test.ts` | `aa355bb6d9f9a45b6406fde0924e801f8abe37e735ba989c6efb90d03e580f79` |
| 20 | `src/components/pitchviz/__tests__/use-live-pitch-feed.test.tsx` | `8740b48eeee67b85e1fad319607e8b656da336d7d26b8dd8773c64ec85a4ec9e` |
| 21 | `src/components/pitchviz/__tests__/viewport-owner-wiring.test.tsx` | `c9435aee841ba24217f5165b6d53443337006b8d5df74cbb78c3fa56aebd4667` |
| 22 | `src/sandbox702/pitch/__tests__/analyze-log.test.ts` | `23986acb72e519053e266e5c59cb5a7ee46f9bb1b52c9eaf93ba6343e7caac10` |
| 23 | `src/sandbox702/pitch/__tests__/clock-domain.test.ts` | `1ae74b101cc81764746f66236979df1e2053274c8dbd82723d6e1b7b29e4941a` |
| 24 | `src/sandbox702/pitch/__tests__/dip-select.test.ts` | `94ab11bf5512aa6ee405cbce3e7a0e3e8337cdf6f7779070c73408afde4c3a4d` |
| 25 | `src/sandbox702/pitch/__tests__/hit-signal.test.ts` | `f69bfecef267f6df63c082c6230d194070004e17800b15d09a3001cb347525b9` |
| 26 | `src/sandbox702/pitch/__tests__/latency-model.test.ts` | `aab6127afc07c814f167ed9cbe71996498815387bf8a31536dd36e6a0090b729` |
| 27 | `src/sandbox702/pitch/__tests__/live-clock.test.ts` | `973e2af8bffecba548d1d1d75d76fc27eb215936516610935bfe459fccb8b131` |
| 28 | `src/sandbox702/pitch/__tests__/metrics.test.ts` | `eb4f74fa55382a8b54bac3a7e832606d3214dcea4164ed2c903928ae98787fd1` |
| 29 | `src/sandbox702/pitch/__tests__/note-score.test.ts` | `a2c7ccb8a58276e7feffc491014a89cac11f8024fb38b193295bddeb38696b4e` |
| 30 | `src/sandbox702/pitch/__tests__/octave-evidence.test.ts` | `d2fcc72e28ce4f6f6989022daa6f181a72e3590c7415e77723ba304b86084daa` |
| 31 | `src/sandbox702/pitch/__tests__/pass-digest.test.ts` | `8221b5339bf474f8bdc30b61c41b37867ca9bcd4e233771f92e79cfd18378ced` |
| 32 | `src/sandbox702/pitch/__tests__/pitchviz.test.ts` | `943a66bda6fb1d4fe3b15c4ef5892dad806f960ceb1396415c67a3ba5b925c7c` |
| 33 | `src/sandbox702/pitch/__tests__/r3-live-cadence.test.ts` | `5f128da15d4f29f863f3234e931b16db33d41c78d0fb8ccae88180753e592694` |
| 34 | `src/sandbox702/pitch/__tests__/ref-track.test.ts` | `8b88071ff4ea55abb4a5651da81b7913e3e614ea813eccce3fea7ac81e4f27b7` |
| 35 | `src/sandbox702/pitch/__tests__/reference-line.test.ts` | `33795564e8399abcf6736db5e8f8e6cbfef4d526b32c24a3d9ad0861f50fa07e` |
| 36 | `src/sandbox702/pitch/__tests__/s1-wiring.test.ts` | `4286163d05bff0d49b63e32e57d6f432744006a13d96004a2daaa6d71d13680c` |
| 37 | `src/sandbox702/pitch/__tests__/source-gate.test.ts` | `f8c6236079b950834b7f507c2a7f952f7c6b156a76f6674fa58185dc126d0000` |
| 38 | `src/sandbox702/pitch/__tests__/verdict-adapter.test.ts` | `c96685b1180de97f18df9bfc6abd9315b9db1460826774affe9eecc49095ce42` |
| 39 | `src/sandbox702/pitch/__tests__/window-v2-octave.test.ts` | `d79534b1dedcea3100cb46e36e5139d002bfdd50357a5f1397067182c517e1e5` |
| 40 | `src/sandbox702/pitch/__tests__/window-v2.test.ts` | `334fe668db3190c8e75f64595b331a2d0fb1826e672554e96a93973d987da827` |
| 41 | `src/sandbox702/pitchline/__tests__/dev-diagnostics.test.ts` | `b473e328359f0b23571a402d153402cee9018ee7cc47a349d97515f0de3c3b19` |
| 42 | `src/sandbox702/pitchline/__tests__/f1-diag.test.ts` | `13ea5936692c18d45b9411adb3a66fd703f1dd7baf9f0bced120388c70bfeb47` |
| 43 | `src/sandbox702/pitchline/__tests__/f1-persistent-cache.test.ts` | `05c6d1e98be59a7418acf22e3ee0a39b2844e3318974d92c9c0b7430eb55ced6` |
| 44 | `src/sandbox702/pitchline/__tests__/f1-precompute.service.test.ts` | `ae64587afa4fa48a5cd11dff40afeea2bedd4a0cd99badb601ededd003aeba74` |
| 45 | `src/sandbox702/pitchline/__tests__/f1-source.test.ts` | `29387f36e32dd0128f1ca7fdb4ecf82a228ecdac9329a580f7a06974e9765ea8` |
| 46 | `src/sandbox702/pitchline/__tests__/oct2-guard.test.ts` | `8487d273160d156a06690fe4d0d5a308d74857239ad02ebc6a58c46bbea2660e` |
| 47 | `src/sandbox702/pitchline/__tests__/options-key.test.ts` | `061284004cb019f53678bf2a1a668c1336171ed240acb03c4ca7022b546348aa` |
| 48 | `src/stores/__tests__/app.store.test.ts` | `a2d26ddf3d5b5ca62a7e4b9dc642ab0b94e1beb3a875d0715446bbc2ac7e9a35` |
| 49 | `src/stores/__tests__/audio.store.test.ts` | `1ecfbc81fcbecc145d45f696f04be165cd93d61e04b2eb78d5aaeb89e549d2ec` |
| 50 | `src/stores/__tests__/batch-remain.test.ts` | `bff56159363e42c581e3997e142d039e217b401c002da505cdf72437e6421198` |
| 51 | `src/stores/__tests__/lyrics-structure-gate.test.ts` | `7c01f3668cae93a7b58b7e29f128f90c76b8e149ced8f7a90f050a7537cd392f` |
| 52 | `src/stores/__tests__/markers.addMarker.test.ts` | `4de223219cc0a3ed3a145f64e3345a6322fc64f29cee802fba4c648252df8a52` |
| 53 | `src/stores/__tests__/medium-stores.test.ts` | `790dcc8a83731d5b0ad5f10f9d698cb462158800f40c8a63ce149367ff3c862b` |
| 54 | `src/stores/__tests__/mode.store.test.ts` | `92c62a4fa053383679776ea95241477d928e6b5bde42b7be0c0efe374f546daf` |
| 55 | `src/stores/__tests__/mvsep-key.store.test.ts` | `173b74302e35d4aa1bb6c308d1cb6053a2e54e9c81ffce08c05b047431755f99` |
| 56 | `src/stores/__tests__/mvsep.store.test.ts` | `1874091ee95a576512ae84a314ebd40ccd7fdcacbdbf51e0a7b39cd3595fcbb0` |
| 57 | `src/stores/__tests__/pitch-store.test.ts` | `f60ce558f517d571dbf3263daa55477aef9f264c7afcb4071bdccc605c22f330` |
| 58 | `src/stores/__tests__/pitchViz.store.test.ts` | `533bfd9fe4bc639aa2ddd34bc429066da452e09dde2b005b63d77aba1d95b6f3` |
| 59 | `src/stores/__tests__/plate.store.layout.test.ts` | `47dd9f6dd3d29806ad9e50e2ffd70fe9c425532a232b163f87a7b062662c59af` |
| 60 | `src/stores/__tests__/practice-session.store.test.ts` | `bbd9313a328edef08abec105cd59026b8f564d46089af863ab97a5483f537a72` |
| 61 | `src/stores/__tests__/show.store.test.ts` | `561bb7f56c3ec8a63972a6e7a1f4831607c6d590ea2b7a157d40d339f0e1b462` |
| 62 | `src/stores/__tests__/simple-stores.test.ts` | `1dfb9bdc841f3246a99cceb316a1ccd0c4864fe544b9f316ecae0953f834580e` |
| 63 | `src/stores/__tests__/track.store.test.ts` | `b34c1078a0e188abc2df7d491200e7b0ad04b603dd76df379a29af422373a0ef` |
| 64 | `src/stores/__tests__/ui.store.test.ts` | `f9bc62a7ee43f4339454aba3bf3aee0eb37b2db701408ebd70b11a5ccb4391c2` |
| 65 | `src/stores/__tests__/wordSync.store.fill.test.ts` | `d75fc7f69d6c0a2bfaf890b785e8fae4d5913a8f8b517dd53f2dee75eba512ce` |
| 66 | `src/stores/__tests__/wordSync.store.usable.test.ts` | `bf50f86b5f7fd415e2efeac40bee6e4873ebc656364807e309cde896c93c8548` |
| 67 | `src/sandbox702/__tests__/r2.test.ts` | `129328d98af00a3a6d6d8399c38787c552e21cb55bae90974800c900bc7234bb` |
| 68 | `src/sandbox702/__tests__/pitch-p1-bench.test.ts` | `bb350b80631e8b36f4835f6162b9102506e4e0bbe346ae3574054cdcd7bc802b` |
| 69 | `src/sandbox702/__tests__/pitch-viz-bridge-wiring.test.tsx` | `b28634f7ee8d9e9c89f96aec55317d310b87441f30df7bdc591d47056b029271` |

## Включено: boot и документ

| path | SHA-256 |
|---|---|
| `src/main.tsx` | `c056a4cda8c2d1ea337006710dd9a56f1b5ac8c6c3a0031e4addc35b0d9727df` |
| `team-m/reports/PITCHLINE-ARCHITECTURE.md` | `ca62d11498c1f74a6c5e0cc1f869ce6e1393485b487f62b7aa38ad342ef63e56` |

## Исключено и почему

| Класс | Кол-во | Примеры | Причина |
|---|---:|---|---|
| DIAGNOSTIC / TEST ONLY | 27 | `fixtures.ts`, `p0-coverage-probe.ts`, `p0-jitter-probe.ts`, `r43-diagnostics.ts`, `a8-*.ts`, `dev-diagnostics.ts`, `f1-diag.ts`, `perf-probe.ts`, `r1-live-dump.ts`, `metrics.ts`, `truth-metrics.ts`, `LineV2Layer.tsx`, `bth-probe-fixture.ts`, `editSet.ts`, `hopCost.ts`, `matchNotes.ts`, `operators.ts`, `boundary-following.ts`, `decision-gate.ts`, `graph-components.ts`, `miss-decomposition.ts`, `pass-digest.ts`, `ref-boundary-evidence.ts`, `ref-period-probe.ts`, `spectral-curvature.ts` | диагностика/фикстуры/dev-слои; не нужны для runtime baseline |
| UNCERTAIN | 15 | `LatencyModel.ts`, `card-params.ts`, `card-source.ts`, `granularity.ts`, `hit-signal.ts`, `live-clock.ts`, `loopback-calibration.ts`, `note-score.ts`, `note-tracker.ts`, `r3-live-cadence.ts`, `run-populations.ts`, `verdict-adapter.ts`, `metrics.ts`, `noteOps.ts`, `r2.ts` | доказанной runtime-зависимости нет; basename-коллизии делают grep-сигнал ненадёжным |
| `src/App.tsx` | 1 | — | смешанный diff (+60/−8): PitchLine mount вместе с несвязанными правками; минимальный mount-патч не разрешён этим движением |
| Agent prompts | 27 | `.opencode/agent/*.md` | промпты агентов, не код приложения |
| Docs deletions | 181 | `docs/*.md` (D) | не код; не относятся к baseline |
| `package.json` | 1 | — | посторонний diff (`prebuild`), прямо запрещён |
| `.gitignore`, `index.html` | 2 | — | корневые файлы вне allowlist |
| Untracked artifacts | 171 | `public/`, `scripts/`, `tools/`, `.tmp-*`, `.codebuddy/`, `.dsh/`, `Metallica*` | мусор/артефакты, не исходники baseline |
| `src/audio/engine-v3/**` | frozen | — | frozen boundary; читать можно, копировать/менять нельзя без OVERRIDE |
| R2 / thresholds / `F1_ALGORITHM_VERSION` | — | `hit-signal.ts`, `config.ts`, `f1-source.ts` | НЕ вырезать константы из копируемых файлов: это изменило бы runtime. Отдельных правок и решений о них не делается |

## Сводка

```text
included:  61 runtime + 69 tests + main.tsx + PITCHLINE-ARCHITECTURE.md = 132 файла
excluded:  27 diagnostic + 15 uncertain + App.tsx + прочие классы выше
base:      origin/pitch-solutions-2026-12-10 = d4b3ade
tree:      каноническое рабочее дерево не переключается (DIRTY 453)
```
