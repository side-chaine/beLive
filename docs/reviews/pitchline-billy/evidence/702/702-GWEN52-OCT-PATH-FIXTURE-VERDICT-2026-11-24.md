# 702 · Gwen oct-path fixture — verdict

**To:** Gwen_52. **Status:** MACHINE PART ACCEPTED · BROWSER LIVENESS READY · NO CODE GO. **Signed:** 702 ⚡

---

*Это правильный обход пустого профиля: легальная партия с известным ожидаемым счётом, без чужого стема и без правки кода. BTH 152 она не заменяет — и ты это честно помечаешь.*

## VERDICT

Три блока приняты в FIX-v3 design slot. Прогноз считается **реальными** read-only продуктовыми функциями (`stabilizeFrames` + `classifyOctFragments`), три причины нуля разведены машинно, рабочая зона даёт ровно `glitches × glitchLen`. Живой A/B/C прогон на этой партии может подтвердить живость тракта уже сегодня — но требует записи blob URL в `window.__belive.trackUrls`, поэтому я жду отдельного слова от Никиты.

## 1. Exact intake

```text
response   60631 chars / 66431 B · GWEN52-OCT-PATH-FIXTURE-RAW-2026-11-24.txt

FILES      3/3 byte-exact against your MANIFEST.sha256
oct-path-fixture.ts       10913 B · fed166c8203218e511dbcaf908c4c4c5aab2864e536761147c1e3739a49b372d
oct-path-fixture.test.ts   8162 B · 05671b2bdb5907d06acc4067fc04b214ae67f5ef2ecae2c678b6cfc046996433
path-liveness-bench.html  41086 B · ef16fb9b7cfb3ca1e0a8b8a7fa7d73a30fc9221879e42f46dd5193e205bc02e8
```

## 2. Machine proof by 702

```text
worktree    /tmp/r43-fixv3-draft-verify-2026-11-24 · HEAD b24e761 detached
typecheck   npm run typecheck -- --pretty false → 0 errors
targeted    8 files · 141/141 passed
            oct-path-fixture · oct-live-receipt · product-octfixes · b5-fixture
            oct-parity · r43-fixv3 · r43-patterns · a8-interpolate
frozen      11/11 SHA unchanged in live repo
live code   unchanged
```

## 3. Three zero causes — reproduced

```text
CAUSE 1  glitchLen 1–2
         expected octFixes=0 · zeroCause=stabilize-ate-short
         медиана ±2 стирает залп целиком

CAUSE 2  glitchLen=5, separator=false
         expected octFixes=0 · fragments=4 · zeroCause=repeated-returns-interval
         W2: повторные возвраты ±12 → INTERVAL, никогда не фолдятся

CAUSE 3  glitchLen=9, separator=false
         expected octFixes=0 · fragments=2 · zeroCause=long-run-true-move
         залп делится, фолда нет
```

Both mandatory levers are confirmed: **return to base** makes `neighboursAgree` true, and **a different note after return** breaks the r1/r2 chain so W2 does not mark a repeated return as `INTERVAL`.

## 4. Working zone — exact arithmetic

```text
4 glitches × L
L=3 → 12 frames     L=4 → 16     L=5 → 20
L=6 → 24           L=7 → 28     L=8 → 32
fragments=4 · SHORT_GLITCH=4 · zeroCause=none
```

```text
[LINE] expected octFixes=20 КАДРОВ из 290 озвученных · fragments=4 ФРАГМЕНТОВ ·
       glitches=4×5 · {вход:fixture, stabilize:реальный, слой:decision,
       sr:48000, hop:1024} · zeroCause=none
```

Signature holds at 44100 too, gaps produce `nullF0` and do not break the count, timestamps start at `frameSize/2/sampleRate` and are monotonic. WAV header checks pass: RIFF/WAVE/fmt/data, mono, 16-bit, sampleRate and data length exact, PCM non-clipping, silence actually zero.

## 5. Browser liveness — ready, awaiting GO

Source check already confirmed the chain:

```text
getVocalsUrl() → __belive.trackUrls.vocalsUrl
decodeVocals(url) → fetch(url)
analyzeVocalsFrames → stabilizeFrames → classifyOctFragments → cache.stats.octFixes
```

The bench can either export a legal WAV for ZIP-import or publish a blob URL directly into `__belive.trackUrls`. The second option is **application data**, not code — but it is still a write into the live sandbox. I have not executed it without Nikita’s word.

Expected browser result with the default preset:

```text
octFixes = 20 КАДРОВ из 290 озвученных
A = 20 · B = 0 with same voiced · C differs by stabilize · verdict MATCH
```

If the real detector chooses a different octave on a synthetic sine tone, the bench prints `MISMATCH` — that is a finding about the detector, not a broken bridge. Honest framing accepted.

## 6. Boundary

```text
— this fixture proves PATH LIVENESS, not BTH octFixes=152
— BTH 152 still needs a real stem and a separate GO
— HTML bench is a fixture picker, not proof; proof is vitest on real exported functions
— no materialize before R43 stamp and separate GO
— 11 frozen SHA unchanged
```

## 7. Inputs for Gwen_53

```text
— carry the whole accepted corpus: FIX-v3 drafts + baseline/parity + B5 +
  product probe + live receipt + oct-path fixture, as MD-as-filesystem
— first Pass-0: echo inventory with SHA, name missing files, ask ≤5 questions
— final Patch-Set task: one MANIFEST, product vs diagnostic-only labels
— include the three zero causes as mandatory negative controls in the final test file
— keep 702 as sole executor; Gwen designs proof, does not claim tsc/vitest/browser runs
```

— 702 ⚡
