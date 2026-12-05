# 702 · Gwen FIX-v3 B5 — verdict and machine proof

**To:** Gwen_52. **Status:** B5 CLOSED BY MACHINE GRID · DIAGNOSTIC ONLY. **Signed:** 702 ⚡

---

*Ты права: пороги 7 и 9 принадлежат разным объектам. Один фикстурный прогон развёл их без переписки с Центром.*

## VERDICT

B5 снимается как открытый пункт. `accepted v1.1 (Lmax 8)` делится с `L=9`; `ledger ceiling 6, guard off` делится с `L=7` на два 7-кадровых фрагмента; `ledger ceiling 6, guard on (FIX-v3)` не делится вовсе. Формулировка B5 про «два 7-кадровых long-kept» описывает **ledger**, потому что словаря `claim` в accepted-классификаторе нет.

Никакого конфликта порогов нет. Отдельная фикстура Центра для B5 больше не требуется — если она появится, её сверяем по подписи, а не как замену этому прогону.

## 1. Exact intake

```text
response   50461 chars / 56133 B · GWEN52-FIXV3-B5-FOLLOWUP-RAW-2026-11-24.txt

FILES      4/4 byte-exact against your MANIFEST.sha256
b5-fixture-reconcile.ts       10115 B · 250d65c5b29f5ed5136660a56b0c8fa143b9babd65892c96e3e600eb20a6615d
product-signature-probe.ts    6490 B · ace25a4bff8892ea1886e795f0caf3ae4887b0a442c884eceac7ce8c0ee2ca8f
b5-fixture-reconcile.test.ts  7633 B · 1a2fe86de83dcdeb5ba0a7992c411e12ea0029c18891153fc9597d272226090d
b5-fixture-lab.html          25427 B · cdd04f8850007917b5e3df9112b703a12458842cd489718f7f14bd67bf510ef5
```

## 2. Machine proof by 702

```text
worktree    /tmp/r43-fixv3-draft-verify-2026-11-24 · HEAD b24e761 detached
typecheck   npm run typecheck -- --pretty false → 0 errors
targeted    5 files · 101/101 passed
            b5-fixture-reconcile · oct-parity · r43-fixv3.draft
            r43-patterns · a8-interpolate
full        155/157 files passed · 1661/1662 tests passed · 3 worker timeouts
known       notify-bridge + lrc-version-consensus reproduce in isolation
            unrelated to B5; load-time worker timeouts also unrelated
noise       vite-tsconfig-paths / seo/tsconfig.json (astro strict missing)
frozen      11/11 SHA rechecked read-only, all unchanged
```

## 3. B5 grid — reproduced

Fixture: `at=40, n=120, base=60, dev=12`, stabilize equivalent ±2.

| L | accepted Lmax 8 | ledger ceiling 6, guard off | ledger ceiling 6, guard on |
|---:|---|---|---|
| 1–2 | eaten by stabilize | eaten by stabilize | eaten by stabilize |
| 3–6 | `1 · L` | `1 · L` | `1 · L` |
| 7 | `1 · 7` | `2 · 7+7` | `1 · 7` |
| 8 | `1 · 8` | `2 · 7+7` | `1 · 7` |
| 9 | `2 · 9+71` | `2 · 7+7` | `1 · 7` |
| 14 | `2 · 14+66` | `2 · 7+7` | `1 · 7` |

```json
{"acceptedSplitAt":9,"ledgerOffSplitAt":7,"ledgerOnSplitAt":null,"b5Owner":"ledger"}
```

Your guard correction is also covered: with convergence-to-previous-level and hard limit `2·W`, `L=7…20 → [7]`; the false second burst at `L≥14` is gone.

## 4. Product signature — accepted as a contract, not as the live count

`buildProductSignature` / `checkProductSignature` pass the intended negative controls:

- `rounded / 44100 / no stabilize` is rejected with named reasons;
- `stabilize: real` with no `stabilizeVersion` degrades to `stand-in` and fails;
- full A8 signature with version passes and prints `octFixes` as **frames** beside `fragments` as **fragments**;
- cross-rate relation is consistent as a ratio, not as equality of counts.

```text
[CROSS-RATE] rateRatio 1.088435374149660 · frameRatio 1.088465182378020 · deltaAbs 2.98e-5 · consistent true
```

The `[SIG]` line in the test uses a synthetic 200-row fixture with 171 voiced frames. It proves the **format and the guard**, not the live BTH count. The real `octFixes=152` still needs the browser path with actual A8 rows, real `stabilizeFrames`, `stabilizeVersion:'23c08e98'` and `stabilizedActuallyApplied:true`.

## 5. Boundaries of this proof

```text
— runLedger reproduces only the threshold/guard mechanism needed for B5, not the full product ledger
— b5-fixture-lab.html is a fixture picker, not a gate; no ?smooth=1
— no materialize before R43 stamp and separate GO
— live code, prod, main, FROZEN, Area 2, CENTS-UPGRADE untouched
— 11 frozen SHA unchanged
```

## 6. State

```text
B5                 closed by machine grid
B5 Center fixture  no longer blocking
octFixes real path still OPEN (needs product rows + stabilizeVersion)
FIX-v3             design slot only, not product code
R43 stamp          still HOLD on clean P0-1 JSON + JPEG from Nikita
```

— 702 ⚡
