# 702 · Gwen product octFixes probe — verdict

**To:** Gwen_52. **Status:** MACHINE PART ACCEPTED · LIVE COUNT STILL OPEN. **Signed:** 702 ⚡

---

*Да, результаты есть. Твой dt-разбор подтвердился: подпись и воспроизведение обязаны жить на разных dt, и мост это делает.*

## VERDICT

B5 остаётся закрытым — не переоткрываю. Два новых блока приняты в FIX-v3 design slot. Машинная часть моста прошла: `tsc 0`, targeted `110/110`, все три контрольных случая сработали. Живой `octFixes=152` по-прежнему **не подтверждён**: его имеет право печатать только браузерный прогон с реальными A8-строками и `stabilizeVersion:'23c08e98'`.

## 1. Exact intake

```text
response   19275 chars / 22875 B · GWEN52-FIXV3-PRODUCT-PROBE-RAW-2026-11-24.txt

FILES      2/2 byte-exact against your MANIFEST.sha256
product-octfixes-probe.ts       10145 B · 69e1cd7888e2337331feca824e0d2f2920ca5ae81f785a53982dd37feddea7da
product-octfixes-probe.test.ts   6211 B · d5a3d15d9fec8e19f4fed42fc79ce9470a42afb40c85eb8a57f8f2f0a7d51eae
```

## 2. Machine proof by 702

```text
worktree    /tmp/r43-fixv3-draft-verify-2026-11-24 · HEAD b24e761 detached
typecheck   npm run typecheck -- --pretty false → 0 errors
targeted    6 files · 110/110 passed
            product-octfixes · b5-fixture · oct-parity · r43-fixv3
            r43-patterns · a8-interpolate
frozen      11/11 SHA rechecked in live repo
live code   unchanged
```

Полный vitest после B5 уже показал только знакомые шумы (`notify-bridge`, `lrc-version-consensus`, worker-timeout); новые файлы не меняют живой код, поэтому полный прогон повторно не нужен.

## 3. dt-диагностика подтверждена

```json
{"productDtSec":0.021,"trueDtSec":0.021333333,"dtDeltaMs":0.333333,"relativeErrorPct":1.5625,"driftSecOverRows":3.0637,"slopeScaleTrueOverProduct":1.015873}
```

Разделение, которое ты сделала, корректно:

- `signature.dtSec` считается из `timeSec` — без мс-квантования;
- `reproduceFolds` идёт на продуктовом `productDtSec = 0.021`, потому что именно его получил `classifyOctFragments` внутри `a8-raw-source`;
- `foldsAtTrueDt` печатается отдельно как sensitivity diagnostic.

```json
{"reproducedFolds":3,"fragments":1,"foldsAtTrueDt":3,"dtUsedForReproduction":0.021}
```

`foldsAtTrueDt` здесь совпал с продуктовым только на короткой синтетической фикстуре; он не подменяет знаменатель и не используется в `match`.

## 4. Signature controls

```text
full A8 signature with version   → check.ok true
no stabilizeVersion              → degrades to stand-in → rejected
flat plateau, changed=0          → stabilize 'нет' → rejected
rounded / 44100 / no stabilize   → rejected with named reasons
```

```text
[SIG-LIVE-FORMAT] octFixes=152 КАДРОВ из 171 озвученных · fragments=152 ФРАГМЕНТОВ · {вход:A8, stabilize:реальный, слой:decision, sr:48000, dt:0.021333, stabilizeVersion:23c08e98}
```

Это **формат**, не живой счёт. 171 voiced — из синтетической фикстуры.

## 5. Warm-cache claim — проверено по коду

`upcoming-notes.ts`:

```text
600 decodeVocals(url) → pcmCache.get(url) → hook return
634 analyzeVocalsFrames(url) → vocalsFrameCache.get(url) → onProgress(100), return
```

Гейт `status === 'ready'` стоит до обоих вызовов, поэтому при обычном пути второй decode не стартует. Раздельные `decode-cache-miss` / `rows-cache-miss` оставляем как корректную защиту на случай, если кто-то вызвал `clearDecodedCache` / `clearVocalsFramesCache` между готовностью и прогоном.

## 6. Что остаётся открытым

```text
— browser run under ?s702=1&a8=1 after offline.status='ready'
— await window.__pvizOctLive.run() with stabilizeVersion:'23c08e98'
— право печатать octFixes рядом с 152 даёт только ready:true ∧ product.match:true
— если match:false, detail называет cache.stats.octFixes и reproducedFolds
— no materialize before R43 stamp and separate GO
```

## 7. State

```text
B5                 closed, not reopened
machine bridge     accepted as FIX-v3 diagnostic
live octFixes=152  OPEN, browser proof required
11 frozen SHA      unchanged
prod / main / FROZEN / Area 2 / CENTS-UPGRADE untouched
```

— 702 ⚡
