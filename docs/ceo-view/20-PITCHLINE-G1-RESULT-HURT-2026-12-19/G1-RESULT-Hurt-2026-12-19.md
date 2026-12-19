# G1-RESULT · Johnny Cash — Hurt · Tier A parity smoke (G1) · 2026-12-19

**verdict:** `PASS`

## identity
```json
{
 "commit": "b3d125d86dcc770d276d03f6d5ba57a1dedd4ad7",
 "branch": "pitch-solutions-2026-12-10",
 "HEAD": "b3d125d86dcc770d276d03f6d5ba57a1dedd4ad7",
 "snapshot": {
  "path": "team-m/reports/quality-gate/octave-jumps-2026-12-18/CEO-F1-SNAPSHOT-2026-12-18-R2/MANIFEST.json",
  "sha256": "d5fbc0c67f618e8a5f33b5ed7994724aa995e554685b06af384cf61f95244066"
 }
}
```
## PCM
```json
{
 "path": "pcm-tier-a/hurt_left48.f32",
 "sha256": "5ae0aced48b8f006edc2b80c30cd107f1f626d2f4b957c81f51eeefaaaebcf26",
 "bytes": 41578784,
 "samples": 10394696,
 "format": "f32le raw (no header)",
 "channel": "LEFT",
 "sampleRate": 48000,
 "endianness": "LE"
}
```
## decoder
```json
{
 "chrome": "160.0.8195.19 (HeadlessChrome/160.0.0.0, X11 Linux x86_64)",
 "provenance": "Tier A PCM: decodeVocals Chrome 160.0.8195.19 → getChannelData(0) (OfflineAudioContext(1,1,48000), AudioBuffer numberOfChannels=2, LEFT), файл pcm-tier-a/hurt_left48.f32; повторное декодирование MP3 не выполняется."
}
```
## algorithm
```json
{
 "basePath": "team-m/reports/upper-fix-2026-12-17/scratch/build/base.mjs",
 "baseSha256": "5dcb1fe6ba236ef55093aaacee7d46e263382b6dcb0b79bdefa616d94138710b",
 "algorithmVersion": "f1-v2-2026-12-11-ab"
}
```
## options
`48000|2048|1024|off|harm1|res0|off|dbg0|0.15|0.012|0.8|0.1|0.1|70|2|4|0.07|oct0|sub0|leg0|dip0|spk0`
```json
[
 {
  "idx": 1,
  "field": "sampleRate",
  "value": 48000
 },
 {
  "idx": 2,
  "field": "frameSize",
  "value": 2048
 },
 {
  "idx": 3,
  "field": "hopSize",
  "value": 1024
 },
 {
  "idx": 4,
  "field": "octMode",
  "value": "off"
 },
 {
  "idx": 5,
  "field": "preferHarmonicOctave",
  "value": true
 },
 {
  "idx": 6,
  "field": "residueMode",
  "value": "legacy"
 },
 {
  "idx": 7,
  "field": "octProvenMode",
  "value": "off"
 },
 {
  "idx": 8,
  "field": "octDebug",
  "value": false
 },
 {
  "idx": 9,
  "field": "octMargin",
  "value": 0.15
 },
 {
  "idx": 10,
  "field": "minRms",
  "value": 0.012
 },
 {
  "idx": 11,
  "field": "maxDepth",
  "value": 0.8
 },
 {
  "idx": 12,
  "field": "tolerance",
  "value": 0.1
 },
 {
  "idx": 13,
  "field": "minLenSec",
  "value": 0.1
 },
 {
  "idx": 14,
  "field": "hystCents",
  "value": 70
 },
 {
  "idx": 15,
  "field": "confirmFrames",
  "value": 2
 },
 {
  "idx": 16,
  "field": "bridgeFrames",
  "value": 4
 },
 {
  "idx": 17,
  "field": "displayMinLenSec",
  "value": 0.07
 },
 {
  "idx": 18,
  "field": "octaveEvidence",
  "value": false
 },
 {
  "idx": 19,
  "field": "subharmonicLift",
  "value": false
 },
 {
  "idx": 20,
  "field": "legacySegmentation",
  "value": false
 },
 {
  "idx": 21,
  "field": "octaveDipLift",
  "value": false
 },
 {
  "idx": 22,
  "field": "keepSpikes",
  "value": false
 }
]
```
## params
```json
{
 "sampleRateHz": 48000,
 "hopSamples": 1024,
 "confFloor": 0.12,
 "lineConfFloor": 0.5,
 "jumpCents": 300,
 "confirmFrames": 2,
 "gapBreakMs": 32,
 "minNoteMs": 128,
 "windowMs": 149.33333333333331,
 "depthScale": 1,
 "transitionMs": 0
}
```
## counts
```json
{
 "frames": 10150,
 "frame_voiced": 4986,
 "point_voiced": 4415,
 "segments": 218,
 "notes": 151
}
```
## MIDI
```json
{
 "midi_null_midiF_not_null": {
  "raw": 0,
  "stabilized": 0
 },
 "gapfill_midi_not_null_midiF_null": {
  "raw": 0,
  "stabilized": {
   "total": 70,
   "unvoiced": 69,
   "voiced": 1
  }
 },
 "expected": {
  "gapfill_stabilized": {
   "total": 70,
   "unvoiced": 69,
   "voiced": 1
  }
 }
}
```
## timing
```json
{
 "expected_grid": "tSec = (off + 1024) / 48000, off = i * 1024 (сравнение по индексу)",
 "tsec_mismatch_count": 0,
 "tsec_mismatch_indices_first50": []
}
```
## pitch
```json
{
 "tol_cents": 0.001,
 "compared_points": 4986,
 "max_abs_delta_cents": 1.8189894035458565e-12,
 "mean_abs_delta_cents": 2.18891624975434e-15,
 "p95_abs_delta_cents": 0,
 "mismatch_count": 0,
 "mismatch_indices_first200": [],
 "null_cents_mismatch_count": 0,
 "voiced_mismatch_count": 0
}
```
## invalid_data
```json
{
 "invalid_depth_count": 0,
 "allowed_substitution": "none (никакой авто-подстановки)"
}
```
## tier_b
```json
{
 "status": "NOT_RUN",
 "note": "Tier B (CROSS_DECODER) в этот прогон не входит и в вердикт Tier A не входит"
}
```
## runtime
```json
{
 "node": "v20.20.2",
 "platform": "linux",
 "arch": "x64",
 "endianness": "LE",
 "timestamp": "2026-12-19T07:43:12.965Z"
}
```
## provenance
```json
{
 "pcm_sha256": "5ae0aced48b8f006edc2b80c30cd107f1f626d2f4b957c81f51eeefaaaebcf26",
 "dump_sha256": "849644abbdd07cc714a78ad63e686afa758acb92174d50e08f28b6a4c40522fc",
 "base_sha256": "5dcb1fe6ba236ef55093aaacee7d46e263382b6dcb0b79bdefa616d94138710b",
 "snapshot_manifest_sha256": "d5fbc0c67f618e8a5f33b5ed7994724aa995e554685b06af384cf61f95244066",
 "note": "SHA отчётов G1-RESULT (.json/.md) фиксируются в 006-отчёте/outbox (self-referential поле в JSON не включается)"
}
```
## findings
```json
[]
```

*006 · G1 runner · Hurt · Tier A · только counts segments/notes; границы/времена/pitch identity не проверяются и не заявляются.*

<!-- json_sha256:1fe4613f3bb895315a61f271c3e5e10c44a53cc0dca9e4ae34042806b6ea0690 -->
