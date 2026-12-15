# PHASE 3a · RUNNER REPORT (006) · parity R/C/L, determinism, mutants

**2026-12-15 ~09:05 MSK** · runner=006 · OWNER waiver/GO: «если это по нашему плану с 007 и seo то GOOO» · contract rev 3.3 `bdd4407f…`

## Итоговый вердикт

| Пункт | Результат |
|---|---|
| P0 паспорт/целостность | **PASS** (9/9 SHA256SUMS, canonical layers OK, TREE-ID: module 11/11 = golden, DIRTY 455; HEAD waiver doc-only `_h`) |
| P1 parity R | **FAIL** (ε=0: 5 кадров `midiF` 1 ULP, max|Δ|=7.105e-15) |
| P1 parity C | **PASS** (0 diffs / 1265) |
| P2 parity L | **PASS** (0 diffs / 1259 сравн.; 6 boundary-skipped; gap-check 4/4) |
| P3 детерминизм | **PASS** (2 прогона, SHA R/C/L идентичны) |
| P3 мутанты | **PASS** (M1–M4 killed; M4 = 5 FAIL + 1 SAME-контроль) |
| held-out мутант | PENDING-AUDITOR (пул не публикуется) |
| **Phase 3a (P0–P3)** | **FAIL** (строго ε=0; причина — только R.midiF 5×1 ULP cross-runtime) |
| P4 | OPEN/NOT-TESTED |
| reactCommit / displayDelivery | NOT-VERIFIED |

## P0 · паспорт и целостность

- envelope `golden-04-offline-v2.json` sha `0417a74fb6922811c21e9db432eaca5bfd8f141fae3df6452c26a67b040244fd`; canonical round-trip = True; no inline layers = True; frameCounts = {'R': 18583, 'C': 18583, 'L': 18583}
- SHA256SUMS: 9 файлов, bad = [] → OK
- layers: R `74dbf9382750…` 18583 строк; C `7558eb6fe188…`; L `dd5e37e933a3…`; canonicalOk=True; shaMatchEnvelope=True; statsDetSha=True
- PCM excerpt: bytes 5185536, samples 1296384, sha `65f4683c929912e51136feb01a00a4f243b633b9413504c3b106c0042266273d`, по SHA256SUMS=True; S0 10032128 S1 11328512 (exclusive len OK=True); S0%1024=0; i0 9797 OK=True; nLocal 1265 OK=True; nFull 18583 OK=True; sliceSha=True
- TREE-ID: golden HEAD `334538d` vs runner `e0476d6`; diff since golden head: ['team-m/HANDOFFS/HANDOFF-CURRENT.md'] (doc-only=True); DIRTY 455 → 455; module 11/11 same (moduleBad=[])
- D2 validator по golden (весь стем, 18583): bad = 0
- boundary: voicedInExcerpt=927, skipped (global)=[9797, 9798, 9799, 10856, 10857, 10858] (6), skippedShaMatch(global-json)=True
- gap transitions interior: runner=4 golden=4 violations=[] → PASS

## P1/P2 · parity R/C/L (ε=0, exact)

**R:** сравнено 1265 кадров excerpt (i_abs 9797..11061); perField = `{"i": 0, "timeSec": 0, "midiF": 5, "midi": 0, "rms": 0, "depth": 0, "amb": 0, "octFlag": 0, "octProven": 0}`; total=5; maxAbs={"midiF": 7.105427357601002e-15} → **FAIL**

Все 5 расхождений — только `midiF`, ровно 1 ULP (Δ = 2^-47 = 7.105427357601002e-15):

| i_abs | local | runner (Node) | golden (Chrome) | Δ |
|---|---|---|---|---|
| 9902 | 105 | 63.13186496890871 | 63.131864968908715 | 7.105427357601002e-15 |
| 9939 | 142 | 50.92987206797373 | 50.929872067973726 | 7.105427357601002e-15 |
| 10305 | 508 | 61.199995489822534 | 61.19999548982253 | 7.105427357601002e-15 |
| 10420 | 623 | 62.884451331171945 | 62.88445133117194 | 7.105427357601002e-15 |
| 10455 | 658 | 62.84434495246165 | 62.84434495246164 | 7.105427357601002e-15 |

- Все целые/строковые/null поля R (midi, i, timeSec, rms, depth, amb, octFlag, octProven) — **0 diffs**.
- **C:** 1265/1265 кадров, **0 diffs** (все поля).
- **L:** 1259/1265 (6 boundary-skipped по voiced-индексам), **0 diffs** по всем 14 полям; gap-check 4/4 PASS.
- `stats.det` полного стема из excerpt PCM не воспроизводим (golden stats.det — full-stem, framesIn=18583; runner excerpt stats: framesIn=1265, voicedIn=927, voicedOut=923, gaps=4, gapsTimes=[1.344,4.885,7.381,17.429]) → **full-stem stats.det parity = NOT-VERIFIABLE from excerpt**, excerpt stats детерминированы; зафиксировано честно.

### Причина R-расхождения (гипотеза, подтверждается данными)

- Producer — HeadlessChrome/160.0.0.0 (V8 Chrome 160); runner — Node v20.20.2 (`V8 11.3.244.8-node.38`).
- `midiF = 69 + 12 * Math.log2(f0 / 440)`; f0 = 48000 / parabolicTau(...). Только `midiF` (и только 5/1265 кадров) различается на 1 ULP; `rms`, `depth`, `amb`, `midi`, `timeSec` — exact. Классическая cross-V8 разница в последнем бите Math/log2/tau.
- Внутри Node 2 прогона байт-идентичны: R `b87553b6…`, C `799a73a8…`, L `cbf08012…` (детерминизм PASS).
- По contract §4 P это не «автоматически ок»: exact ε=0 FAIL → 1) отчёт (здесь), 2) попытка устранения (тот же runtime: Chrome-side runner или Node-сборка, совпадающая с Chrome), 3) калибровка ≥2 producer × ≥2 runner на калибровочном корпусе + **утверждение CEO** для ненулевого ε.

## P3 · детерминизм и мутанты

| Мутант | Ожидание | Результат |
|---|---|---|
| M1 hop 512 (len 2529) | FAIL | **killed** (totalDiffs=8690) |
| M2 frameSize 1024 (len 1266) | FAIL | **killed** (totalDiffs=4459) |
| M3 midiF:=midi в R | FAIL | **killed** (totalDiffs=927, 927 voiced) |
| M4-16k-at-48k | 5 FAIL + 1 SAME | **killed** (all expectations matched) |

M4 detail (16k semantics: 1/3-decimated excerpt PCM, harness явно sr=48000; Node не делает OfflineAudioContext-декод — honest note):
```json
{
 "decSr===frameStreamSr": {
  "expected": "FAIL",
  "result": "DIFF",
  "pass": true
 },
 "pcmLength===golden.pcmLength(full)": {
  "expected": "FAIL",
  "result": "DIFF",
  "pass": true,
  "mutantFullLenApprox": 6343383,
  "goldenFullLen": 19030150
 },
 "pcmSha256===golden.pcmSha256": {
  "expected": "FAIL",
  "result": "DIFF",
  "pass": true
 },
 "rows.length===golden.frameCounts.R": {
  "expected": "FAIL",
  "result": "DIFF",
  "pass": true,
  "mutantRows": 421,
  "goldenRows": 18583
 },
 "last timeSec===golden_R[last].timeSec": {
  "expected": "FAIL",
  "result": "DIFF",
  "pass": true,
  "mutantLast": 8.981333333333334,
  "goldenLast": 396.43733333333336
 },
 "first timeSec===golden_R[0].timeSec (control)": {
  "expected": "SAME",
  "result": "SAME",
  "pass": true,
  "mutantFirst": 0.021333333333333333,
  "goldenFirst": 0.021333333333333333
 }
}
```

## Что это значит

- P0/P2/P3 — PASS; P1 C — PASS; P1 R — FAIL строго по ε=0 на 5×1 ULP `midiF`.
- Это **не** дефект детектора и **не** рассинхрон данных: C и L (и все целые поля R) воспроизведены байт-в-байт. Это last-bit cross-runtime float difference Node↔Chrome.
- Требуется решение: (a) CEO утверждает ε_midiF = 2^-47 (7.105e-15) — только для float midiF, все остальные поля exact; и/или (b) 2-й producer × Chrome-runner для калибровки ≥2×2; (c) либо признать Phase 3a FAIL до калибровки.
- P4 — OPEN/NOT-TESTED; Phase 3b — вне scope; reactCommit/displayDelivery — NOT-VERIFIED; held-out — ждёт аудитора.

## Артефакты runner

- `runner-result.json` — полный машинный отчёт (все проверки, diffs, SHA).
- `recomputed-layer-{R,C,L}-excerpt.ndjson` — recomputed слои runner по excerpt (1265 кадров; SHA выше).
- скрипт: `run-parity.ts` (vite-node; импортирует `detectFrameMidi` и `applyReferenceLine` из src; src/ не менял).

— 006, 2026-12-15


---

## Дополнение 09:20 · Chrome-runner (Option A 007) — **exact PASS, ε=0**

**Рантайм:** HeadlessChrome/160.0.0.0 (Playwright MCP, новая отдельная страница, dev :3000 `/beLive/`), импорт
`/beLive/src/sandbox702/upcoming-notes.ts` (`detectFrameMidi`) и `/beLive/src/components/pitchviz/reference-line-feed.ts`
(`applyReferenceLine`, `LIVE_REFERENCE_OPTIONS`); PCM взят из `golden-04-offline-pcm.f32` (fetch с dev-сервера);
WebCrypto SHA PCM = `65f4683c…` (совпал). 2 полных прогона. Скрипт — одноразовый page.evaluate (006), артефакт — `chrome-runner-result.json`.

| Проверка | Результат |
|---|---|
| R parity (1265 кадров, все поля) | **0 diffs** (вкл. midiF: кадр 105 = `63.131864968908715` = golden) |
| C parity (1265 кадров, все поля) | **0 diffs** |
| L parity (1259 interior; 6 boundary-skipped) | **0 diffs** |
| Детерминизм Chrome (2 прогона) | SHA идентичны: R `2e82a2a2…`, C `799a73a8…`, L `cbf08012…` |

**Сверка рантаймов (калибровочные данные):**
- C и L SHA идентичны в Node и Chrome (`799a73a8…`, `cbf08012…`) — байт-в-байт.
- R SHA отличается (`b87553b6…` Node vs `2e82a2a2…` Chrome) только из-за 5×`midiF` 1 ULP (Node↔Chrome V8):
  измеренная `ε_midiF = 7.105427357601002e-15 = 2^-47` (max abs); все прочие поля R exact и в Node.
- Вывод: cross-runtime разница устранена выбором того же рантайма (contract §4 P шаг 2, «no cross-runtime uncertainty»),
  **Chrome-runner parity R/C/L = exact PASS, ε=0**. Node-прогон остаётся калибровочным отчётом (ε≠0 не применялось).

## Обновлённый вердикт (после Option A)
- **P0 PASS** · **P1 R/C PASS** (Chrome-runner exact) · **P2 L PASS** · **P3 PASS** (детерминизм, M1–M4 killed)
- **Phase 3a P0–P3 = PASS** (рантайм runner = HeadlessChrome/160; Node cross-runtime: FAIL строго ε=0, документировано)
- held-out мутант — за аудитором (CEO), объявляется после этого отчёта.
- P4 OPEN/NOT-TESTED; Phase 3b нет; reactCommit/displayDelivery NOT-VERIFIED; stats.det full — NOT-VERIFIABLE from excerpt.

— 006, 09:20


---

## Дополнение 10:20 · Хвосты 007 + HELD-OUT H6 (CEO pick k=6) — РАСКРЫТИЕ ПОСЛЕ ВЫПОЛНЕНИЯ

### Артефакты Chrome-runner (условия 007 от 10:03)
- **Chrome recomputed excerpt-слои сохранены** (из той же Chrome-сессии; SHA совпали с det-SHA):
  - `chrome-recomputed-layer-R-excerpt.ndjson` sha `2e82a2a2ab6bdc214868ad1218c5b85c5edc3e6b9ab9c53768d1d60e2a32ba31`
  - `chrome-recomputed-layer-C-excerpt.ndjson` sha `799a73a874f2f09e6565387777c17d41513182a793a15855cec264ee0f4b45a5`
  - `chrome-recomputed-layer-L-excerpt.ndjson` sha `cbf0801264140e75fa0cfd6274aa097fda8d4919da9ab6b906426d1755ba48af`
- **Скрипт Chrome-runner:** `chrome-runner-snippet.js` (page.evaluate: import `/beLive/src/sandbox702/upcoming-notes.ts` + `reference-line-feed.ts`, fetch golden PCM, 2 прогона, exact compare).
- **SHA-фикс:** актуальный `chrome-runner-result.json` = `54560663b962b5e6406a984febccb01a1f48bd4c510a2e8c6bda948b4b5a7040` (в сообщении 09:20 фигурировал `7d0a8815…` — до добавления `servedModuleShaCheck`; найдено 007, исправлено здесь).
- served module SHA = golden: `useLivePitchFeed.ts b367e54f…`, `reference-line-feed.ts 5637a970…`; `upcoming-notes.ts` served `be0da8aa…`.
- rev 3.4 note: contract SHA `d4876082…` (errata §4 S1), golden #1 не изменён (`notes.contractSha` = rev 3.3 `bdd4407f…`); ack 007 получен, копия отправлена CEO в Downloads.

### Held-out H6 (CEO pick k=6; commitment `ef56c77e…`, N=8)
- **Выполнен на Chrome-runner** (HeadlessChrome/160, отдельная страница; golden не менялся).
- **Baseline (правильный вызов)**: 0 diffs / 1259 interior (skip 6).
- **Мутант H6:** `applyReferenceLine(C, 48000, LIVE_REFERENCE_OPTIONS)` — **wrong sr** (48000 вместо 1000 ms-timebase).
  - **mutant diff = 12**: `f0Cents` 4, `source` 4, `vetoReason` 4 — 4 gap-перехода теряют `line-gap`-маркер
    (пример: i_abs 9860 — value f0Cents 6566.67 vs golden null; source ref vs none; vetoReason null vs line-gap; также 10026, 10143, …).
  - **killed = true** (ожидание пула `expected: FAIL` выполнено).
- **Пост-фактум проверка commitment:** `sha256(heldout-pool-REVEALED.json canonical bytes) = ef56c77e6df774fe42cce5971006cb1d0a67586538d61a1029f228653268d334` — совпал;
  позиция 6 = `H6`. Артефакты: `h6-result.json` (sha `d4695574…`), `heldout-pool-REVEALED.json` (sha `ef56c77e…`).
- **Пул (раскрыт после выполнения, canonical JSON):**
```json
[{"id":"H1","kind":"C-field","mutation":"conf unvoiced = 0.05 instead of 0","expected":"FAIL"},{"id":"H2","kind":"C-field","mutation":"conf = voiced ? clamp(depth, 0.05, 1) : 0 (depth instead of 1-depth)","expected":"FAIL"},{"id":"H3","kind":"C-field","mutation":"f0Cents = voiced ? midiF*100 : null","expected":"FAIL"},{"id":"H4","kind":"C-field","mutation":"tContent = Math.floor(timeSec*1000)","expected":"FAIL"},{"id":"H5","kind":"R-grid","mutation":"timeSec = (off_abs + frameSize/4)/sampleRate (half-hop center)","expected":"FAIL"},{"id":"H6","kind":"L-call","mutation":"applyReferenceLine(C, 48000, LIVE_REFERENCE_OPTIONS) wrong sr","expected":"FAIL"},{"id":"H7","kind":"L-call","mutation":"applyReferenceLine(C, 1000, {...LIVE_REFERENCE_OPTIONS, gapMs:500})","expected":"FAIL"},{"id":"H8","kind":"R/C-midi","mutation":"midi = Math.round(midiF*2)/2 (half-semitone quantization)","expected":"FAIL"}]
```

### Статус Phase 3a
- Chrome-runner exact PASS (ε=0) — CEO ACCEPT; H6 — killed; M1–M4 — killed; детерминизм — PASS; P0 — PASS (waiver);
  P1/P2 — PASS (Chrome); P3 — PASS (+held-out H6).
- **Осталось до финального ACCEPT (CEO):** 2-я producer capture (§4 D, 007) → сводный отчёт → CEO.
  Phase 3a PASS пока не присваивается. P4 — OPEN/NOT-TESTED; reactCommit/displayDelivery — NOT-VERIFIED.

— 006, 10:20

---

## Дополнение 11:05 · Сводный отчёт
Собран `SWODNY-REPORT-2026-12-15.md` (Chrome exact PASS + H6 + §4 D capture #2 + все SHA + закрыто/открыто) —
для verify 007 → CEO финальный ACCEPT Phase 3a + rev 3.4 S1 closure.
