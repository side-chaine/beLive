# 19 · G1 TIER A PCM HURT + ADDENDUM 18 (follow-up к 17/18) · 2026-12-19

Commit 0e2e651 (пакет 17) не переписывается. Это follow-up: Addendum 18 + Tier A PCM Hurt + manifest + независимая верификация 702_1 + C3/G1-prep 006.

## Файлы
- `pcm-tier-a/hurt_left48.f32` — Tier A PCM Hurt: 41 578 784 bytes, 10 394 696 samples, f32le raw, 48k, 1ch LEFT, Chrome 160.0.8195.19; SHA-256 `5ae0aced48b8f006edc2b80c30cd107f1f626d2f4b957c81f51eeefaaaebcf26`.
- `pcm-tier-a/hurt_left48.manifest.json` — manifest 006 SHA `e5d0bce1e1a14e586d7306e06064f28662393c69b8d3de213589b6b796488eba` (RMS 1s×217, overall 0.121556, peak_abs 0.991796; browser Chrome 160.0.8195.19). В v1 нет sourceSha256 — см. verify.
- `pcm-tier-a/hurt_left48.verify.json` — независимая проверка 702_1 SHA `ace4070a6b2acde193e7d8e42e0be50b679b6ce60fab6afa333162352e26bb47`: байты/размер/SHA/samples/sr/ch/формат + source stem SHA `32d5be30…` + dump vocalsSha256.
- `EXP01R-ADDENDUM-2026-12-19.md` `a11bc80e…` / `.json` `7c0d3890…` — 22 поля optionsKey, voiced parity 4415/4986, depth null→STOP, segments/notes count-only, PCM manifest, G1 Hurt-only.
- `G1-RUNNER-CHECKLIST-2026-12-19.md` `e6096674…`.
- 006 C3/G1-prep: `006-G1PREP-C3-2026-12-19.md` `1357312b…`, `006-G1-RUNNER-PREP-2026-12-19.md` `87c8a663…`, `hurt-tierA-rawrows.json` `d2eb842d…`, `006-G0-ENV-01-2026-12-19.md` `f0f5916f…`.

## G1 HOLD / что осталось
- G1 Hurt: NO-GO до финального gate-review CEO; этот пакет даёт PCM + manifest + verify + addendum.
- Runner: проверить `midi==null && midiF!=null` (ожидается 0; по Центр_2 невозможно), `midi!=null && midiF==null` (легитимно, Hurt ожидается 70 = 69+1 gap-fill), point.voiced=4415, frame.voiced=4986, segments/notes count-only 218/151.
- 5 остальных треков — отдельный scope, не запускать.
