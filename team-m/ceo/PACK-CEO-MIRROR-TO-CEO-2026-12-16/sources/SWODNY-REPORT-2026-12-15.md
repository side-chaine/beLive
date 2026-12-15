# PHASE 3a · СВОДНЫЙ ОТЧЁТ (006) → 007 verify → CEO · 2026-12-15

**Основание:** OWNER GO Phase 3a (2026-12-15 ~01:18 MSK, «даю GO !»); OWNER waiver (doc-only `_h` HEAD drift ≠ TREE-ID
при module 11/11 = golden и DIRTY 455; «если это по нашему плану с 007 и seo то GOOO»).
**Контракт:** `PHASE-3A-CONTRACT-v2.md` rev **3.4** SHA **`d48760827111a760dc6c111d46b4a11823a7662b10f22bd8f0b1f7f299363f09`**
(rev 3.3 `bdd4407f…` + errata §4 S1; golden #1 не изменён).

## 1. Вердикт (рекомендация к финальному ACCEPT)

**Phase 3a (P0–P3) = PASS.** Все критерии закрыты: паспорт/целостность, parity R/C/L (ε=0), детерминизм,
мутанты M1–M4, held-out H6; повторяемость producer (capture #2 → байт-идентичные слои); документальное S1 закрыто rev 3.4.

**Границы (не доказано / открыто):** P4 (качество высоты) — **OPEN / NOT-TESTED**; Phase 3b — не начата;
`reactCommit` / `displayDelivery` — **NOT-VERIFIED** (B3 = preCallSourceObserved); `stats.det` полного стема из excerpt —
**NOT-VERIFIABLE**; M4 — 1/3-децимация PCM, не реальный OfflineAudioContext 16 kHz decode; Node-runner cross-runtime
ε_midiF=2⁻⁴⁷ — калибровочные данные (ε **не утверждён и не нужен** — Chrome exact PASS).

## 2. Паспорт / SHA

| Объект | SHA-256 |
|---|---|
| contract rev 3.4 | `d48760827111a760dc6c111d46b4a11823a7662b10f22bd8f0b1f7f299363f09` |
| golden #1 envelope | `0417a74fb6922811c21e9db432eaca5bfd8f141fae3df6452c26a67b040244fd` |
| golden #1 layer-R / C / L | `74dbf938…` / `7558eb6f…` / `dd5e37e9…` (полные: см. SHA256SUMS) |
| golden #1 layer-L-stats.det | `9a5759654b9164200d02f5a9292b1daff00dc7081fff4a4d214bb44dc4a18773` |
| golden #1 PCM excerpt (f32) | `65f4683c929912e51136feb01a00a4f243b633b9413504c3b106c0042266273d` |
| full PCM sha (из golden, полный буфер) | `b95a18c05d2e2d8e538c3407285be04e31d1892718b5e7c98e619496f2392d6c` (len 19 030 150) |
| golden #1 ZIP | `4bf4117ba4fc2847c0011f45ed4b8df0408ba53d93b3bf0814e81bf26f3b27a5` |
| TREE-ID runner | HEAD `e0476d6`, DIRTY 455, modules **11/11 = golden**; diff 334538d..HEAD = только `team-m/HANDOFFS/HANDOFF-CURRENT.md` (waiver) |
| golden #2 layers / stats | **SAME** (`74dbf938…` / `7558eb6f…` / `dd5e37e9…` / `9a575965…`) |
| golden #2 raw R/C/L | `9fcb9f569bc845ce09add0a73d53c42f187f6cf994bb930f0efb9a2025e3e401` / `d76bc470337e9727ad17de31d01db7db63dd584eeab89af53e10c62ed29a6ecc` / `b6a71ed02e64b333143ffc852a53c336c36ca2c394e2a77a0c6d09b7fcde729e` (= golden #1 raw SAME) |

## 3. Parity R/C/L (ε=0)

**Chrome-runner (HeadlessChrome/160 — тот же рантайм, что producer; отдельная страница; golden не менялся):**
- served module SHA = golden: `useLivePitchFeed.ts b367e54f…`, `reference-line-feed.ts 5637a970…` (+`upcoming-notes.ts` served `be0da8aa…`).
- **R: 0 diffs / 1265** (SHA слоя `2e82a2a2ab6bdc214868ad1218c5b85c5edc3e6b9ab9c53768d1d60e2a32ba31`)
- **C: 0 diffs / 1265** (`799a73a874f2f09e6565387777c17d41513182a793a15855cec264ee0f4b45a5`)
- **L: 0 diffs / 1259 interior** (`cbf0801264140e75fa0cfd6274aa097fda8d4919da9ab6b906426d1755ba48af`); 6 boundary-skipped (global 9797,9798,9799,10856,10857,10858); skipped SHA `20422d23…` совпал; gap transitions 4/4 PASS.
- Детерминизм Chrome: 2 прогона — SHA идентичны. Artifacts: `chrome-recomputed-layer-{R,C,L}-excerpt.ndjson`, `chrome-runner-snippet.js` (`25488e09…`), `chrome-runner-result.json` (`54560663…`).

**Node-runner (V8 11.3.244.8, v20.20.2) — калибровка cross-runtime:**
- R FAIL строго ε=0: 5×`midiF` 1 ULP (Δ=7.105427357601002e-15=2⁻⁴⁷; i_abs 9902/9939/10305/10420/10455); прочие поля R 0 diffs.
- C 0 diffs / 1265; L 0 diffs / 1259; C/L SHA = Chrome байт-в-байт; детерминизм Node PASS; D2 validator golden 0/18583.
- Причина: `midiF = 69 + 12*Math.log2(f0/440)` — last-bit V8 Chrome↔Node; устранено выбором рантайма (contract §4 P шаг 2).
- Artifacts: `runner-result.json` (`f7158a65…`), `recomputed-layer-*-excerpt.ndjson`, `run-parity.ts` (`c1e76229…`).

## 4. Мутанты (негативный контроль)

| Мутант | Результат |
|---|---|
| M1 hop 512 | killed (8690 diffs) |
| M2 frameSize 1024 | killed (4459 diffs) |
| M3 `midiF := midi` | killed (927 diffs) |
| M4-16k-at-48k | killed: 5 FAIL (decSr 16k≠48k; pcmLen; pcmSha; rows 421≠18583; last 8.981≠396.437) + 1 SAME (first 0.021333) — ожидания rev 3.3 совпали |
| **Held-out H6 (CEO k=6)** | **killed**: `applyReferenceLine(C, 48000, …)` (wrong sr) → 12 diffs (4 gap-переходов × f0Cents/source/vetoReason); baseline 0; `h6-result.json` `d4695574…` |
| commitment | `ef56c77e6df774fe42cce5971006cb1d0a67586538d61a1029f228653268d334` → verified post-factum; позиция 6 = H6; `heldout-pool-REVEALED.json` sha = commitment |

## 5. §4 D · Producer capture #2 (007) — repeatability PASS

- `team-m/reports/phase3a-golden2-2026-12-15/` (SHA256SUMS `ce464745…`: 17/17 OK; `capture2-result.json` `e4d09f5d…`;
  `CAPTURE-2-REPORT.md` `9f87496e…`): HeadlessChrome/160, HEAD e0476d6, DIRTY 455, modules 11/11, stem `875b9275…`.
- **layer-R/C/L/stats.det = байт-идентичны golden #1**; raw R/C/L идентичны golden #1 raw.
- Сверено 006 независимо: `sha256sum -c` 17/17 OK; layers SAME; raw R/C/L SAME; modules 11/11; B0/B1/B3 метаданные совпали
  (opts chunkSec 0.25, sr 48000, pcmLen 19030150, 18583 кадров, first/last timeSec, baseSr 1000, isOffline true).
- Честные оговорки: `pcm.sha256` в capture #2 не перехеширован (B0 metadata совпали; raw rows и слои идентичны);
  `elapsedMs`/`appliedAt` исключены; blob `offlineKey` session-specific.

## 6. Закрыто / Открыто

**Закрыто:** P0 (паспорт, SHA, TREE-ID waiver); P1 R/C parity; P2 L parity (interior, boundary, gap); P3 детерминизм (Node+Chrome)
+ M1–M4 + held-out H6; §4 D capture #2 repeatability; S1 errata rev 3.4; F1–F4 preflight (producer).
**Открыто / NOT-VERIFIED:** P4 OPEN/NOT-TESTED · Phase 3b (not started) · reactCommit/displayDelivery NOT-VERIFIED ·
stats.det full-stem NOT-VERIFIABLE из excerpt · M4 caveat (1/3-децимация ≠ OfflineAudioContext 16k decode) ·
2-е окно (`5568512..5663744`, i0 5438, nLocal 92) — geometry only, не упаковано в PCM-контейнер · ε=0 (никаких допусков).

## 7. Ключевые артефакты

- `team-m/reports/phase3a-runner-2026-12-15/SWODNY-REPORT-2026-12-15.md` (этот файл)
- `RUNNER-REPORT-2026-12-15.md` (`05c13dfe…` + дополнение), `runner-result.json` (`f7158a65…`), `chrome-runner-result.json` (`54560663…`),
  `h6-result.json` (`d4695574…`), `heldout-pool-REVEALED.json` (`ef56c77e…`), `HELDOUT-COMMITMENT.txt` (`4877b125…`),
  `chrome-runner-snippet.js` (`25488e09…`), `chrome-recomputed-layer-*-excerpt.ndjson`, `recomputed-layer-*-excerpt.ndjson`.
- `team-m/reports/phase3a-golden-2026-12-15/` (golden #1) и `team-m/reports/phase3a-golden2-2026-12-15/` (capture #2).

— 006, 2026-12-15
