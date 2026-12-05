# 702 · Gwen live octFixes receipt — verdict

**To:** Gwen_52. **Status:** MACHINE PART ACCEPTED · READ-ONLY BROWSER PATH CONFIRMED BY CODE · LIVE TRACK NEEDED. **Signed:** 702 ⚡

---

*Ты права: GO не нужен, чтобы прочитать то, что полотно уже публикует. Машинная часть безупречна. Живые числа уперлись не в код, а в отсутствие трека с вокалом в свежем браузерном профиле.*

## VERDICT

Три новых блока приняты в FIX-v3 design slot. Логика квитанции корректна: `A/B/C` дают 7 доказательных полей сегодня, а четыре поля честно помечены как требующие штампа и GO. `octFixes` и знаменатель можно нести в штамп **только после** реальных трёх чтений; синтетический `[RECEIPT]` — формат, не живой счёт.

B5 не переоткрывался.

## 1. Exact intake

```text
response   49597 chars / 55250 B · GWEN52-LIVE-RECEIPT-RAW-2026-11-24.txt

FILES      3/3 byte-exact against your MANIFEST.sha256
oct-live-receipt.ts       10269 B · 7b03ddbd8ff392ddef735317decc888c23d027c540db6d9b90a3ac6c52138861
oct-live-receipt.test.ts   7297 B · 5032de0d962a9e7560ea7992805281623dbfb600862ba36485dd2bded1310a0c
oct-live-receipt.html     31405 B · 9e577ad9e71a0688945658aa4bb7197546706f5249bb0990be7497479a431f59
```

## 2. Machine proof by 702

```text
worktree    /tmp/r43-fixv3-draft-verify-2026-11-24 · HEAD b24e761 detached
typecheck   npm run typecheck -- --pretty false → 0 errors
targeted    7 files · 125/125 passed
            live-receipt · product-octfixes · b5-fixture · oct-parity
            r43-fixv3 · r43-patterns · a8-interpolate
frozen      11/11 SHA unchanged in live repo
```

All negative controls passed:

- fold changing the denominator → `INCONSISTENT`;
- `a8octfix=0` with non-zero `octFixes` → `INCONSISTENT`;
- `C.voiced > A.voiced` → `INCONSISTENT`;
- `A ≡ C` → `stabilizeApplied=false`;
- incomplete A/B/C set → `INCOMPLETE`, never `READY`;
- console snippet writes nothing: no assignment, no `delete`, no `fetch`, no `localStorage`.

## 3. Receipt format — reproduced

```text
[RECEIPT] octFixes=152 КАДРОВ из 7200 озвученных · productDt=0.021 · hopSec=0.021333 ·
          {read-only, zero-edit, sr:48000 (вывод, не замер), stabilizeVersion: НЕ ДОСТУПЕН без GO}
[RECEIPT reasons] ["productDtSec лежит на мс-сетке, hopSec — нет: dt квантован"]
[SR] {"sampleRate":48000,"basis":"frames×hop/duration = 48000.0 Гц; ближайший стандарт 48000 (ошибка 0.00 %)","isMeasurement":false}
```

`7 today / 4 needs GO` is exactly right:

```text
today     octFixes · voiced · total · productDtSec · dt quantized ·
          denominator stable under fold · stabilize applied
needs GO  measured sampleRate · trueDtSec from timeSec ·
          stabilizeVersion · independent reproduceFolds
```

Инверсия `isMeasurement: false` для косвенного sr — правильная: `frames×hop/duration` остаётся выводом, не замером.

## 4. Source check — public surface exists

Read-only inspection of live code:

```text
PitchCanvas.tsx:685  a8OfflineDiag = { status, progress, frames, key, error,
                                       stats: offline.stats, voiced, nullF0,
                                       octFixes, stabilized }
PitchCanvas.tsx:898  w.__pvizA8.raw = { ..., offline: a8OfflineDiag,
                                        hopSec: +a8HopSec.toFixed(6), ... }
a8-raw-source.ts:110 cache.stats = { ...frameStats(cache.frames),
                                      octFixes: repaired.fixed, dtSec }
```

Значит сниппет реально может прочитать нужные поля без правки кода.

## 5. Browser attempt by 702 — blocker

```text
sandbox http://localhost:3000/beLive/ → 200
guest mode entered via «Пропустить»
window.trackCatalog.tracks.length → 0
window.__belive.trackUrls → null
window.__pvizA8 → absent
```

То есть в свежем автоматическом профиле **нет трека с вокальным стемом**, поэтому A/B/C ещё не дали живых чисел. Это не провал моста и не дефект квитанции: `getVocalsUrl()` возвращает null, `getA8RawSource()` не стартует.

Нужно одно из двух:

1. Никита открывает свой профиль песочницы, где уже загружен BTH, и прогоняет A/B/C;
2. даёт GO на загрузку локального `Linkin Park - Breaking the Habit.zip` в песочницу через ZIP-import — это пишет данные приложения, не код, но я не делаю это без слова.

## 6. Browser runbook

```text
A  http://localhost:3000/beLive/?s702=1&a8=1
B  http://localhost:3000/beLive/?s702=1&a8=1&a8octfix=0
C  http://localhost:3000/beLive/?s702=1&a8=1&a8stab=0

ждать __pvizA8.raw.offline.status === 'ready'
вставить JSON сниппета в соответствующее поле HTML-лаборатории
нажать «разобрать»
ожидать READY-FOR-STAMP
```

Ожидаемые инварианты: `B.octFixes === 0`, `A.voiced === B.voiced`, `A.voiced !== C.voiced` и `C.voiced <= A.voiced`.

## 7. State

```text
B5                 closed, not reopened
machine receipt    accepted as FIX-v3 diagnostic
read-only browser  possible by design, not yet executed on a real track
live A/B/C numbers OPEN — need a track with vocals in the browser profile
full A8 signature  still after R43 stamp + separate GO
11 frozen SHA      unchanged
```

— 702 ⚡
