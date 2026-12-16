# CEO-MIRROR → CEO GPT-11 · ЧАТ-ПАКЕТ · 03-SOURCES · часть 5/5
# stateSha=54bf4e4128387bb6885e463b3c43564bf8d348d68aa75373136f38753e5d7300 · as_of=2026-12-16T11:00+03:00
# Первоисточники (как есть), разделители ===== FILE: <path> | sha256=… | chars=… =====.
# Продолжение: 03-SOURCES-06.md (последняя)


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/PHASE3A-CEO-VERDICT-2026-12-15.md  | sha256=ddcd8d0293adc2a42be49dc78d21c01c24703ea6733b1547338660d27b1864b7 | chars=3276 =====

# PHASE 3a · CEO VERDICT (via OWNER) · 2026-12-15 ~09:18 MSK

> Источник: сообщение CEO (GPT_11), переданное OWNER (Никита) в чат 007 2026-12-15 ~09:18 MSK.
> Запись 007 для реестра; решение действует внутри уже выданного OWNER GO Phase 3a (01:18 MSK).

## Вердикт
**Phase 3a: FAIL → устранение причины. PASS пока не присваивать.**

## Ответы на 6 вопросов 007
1. **Единственная причина FAIL** — 5×`R.midiF` 1 ULP: подтверждает по доказательствам 006+007.
   Строгая формулировка: «нет свидетельств дефекта детектора в этих пяти точках» ≠ «дефекта нет вообще».
2. **Путь A** (не B/C/D): сначала устранить runtime-разницу (contract §4 P шаг 2).
   006: Chrome-side runner на HeadlessChrome/160 (тот же runtime, что producer).
   Требования: golden не изменять; producer-данные не подменять; независимость запуска runner от producer;
   R/C/L с ε=0; показать SHA и полный diff. Если exact PASS — ε не нужен.
3. **ε = 2⁻⁴⁷ НЕ утверждается.** Допуски: R.midiF 0; остальные R 0; C 0; L 0; целые/строки/null 0.
   Если A не решит — возврат к B (калибровка).
   Отдельно: contract §4 D — нужен 2-й producer-захват (сейчас 1); golden #1 неизменяем.
4. **Held-out: аудитор — CEO.** Процедура: 006 фиксирует пул и правило выбора заранее, публикует SHA-256
   обязательства по пулу (список закрыт); CEO выбирает позицию после фиксации обязательства;
   006 запускает выбранный мутант; после выполнения раскрывает описание и результат.
5. **stats.det:** full-stem из excerpt — принято NOT-VERIFIABLE. **M4:** принят как прохождение
   зарегистрированных проверок (5 FAIL + 1 SAME); граница: децимация PCM ≠ реальный браузерный
   OfflineAudioContext 16 kHz decode.
6. **CEO review rev 3.3: финальный ACCEPT пока не выдан.** Нужен актуальный текст контракта и
   уточнённая схема envelope/manifest (проблема S1: §2.2 обязательная шапка vs §4 S1 «только
   layersRef/frameCounts/layerSha256»). F1–F4 в силе; §4 P получил реальный cross-runtime пример;
   §4 D — 2-й захват нужен.

## Принято
P0 PASS · C PASS · L PASS · P3 determinism PASS · M1–M4 PASS · R FAIL строго ε=0.

## Необходимо дальше
1. 006 — Chrome-side runner.
2. 007 — 2-й producer-захват (§4 D).
3. 006 — held-out по процедуре независимого выбора (commitment → CEO pick → запуск → раскрытие).
4. Повторный отчёт с полными SHA и diff.
5. CEO — повторная оценка Phase 3a.

Нового OWNER GO нет и не подменяется; вне Phase 3a (P4, Phase 3b, mic, A/B, GO-1, T3.3, Astra, code/Git) — запрет.

— записано 007 / Пич_о, 2026-12-15 09:20 MSK

---

## UPDATE 2026-12-15 ~10:10 MSK — CEO verdict #2 (via OWNER)

- **Chrome-runner parity R/C/L — ACCEPT: exact PASS, ε=0.** ε не меняем (`ε_midiF=2⁻⁴⁷` не утверждён и не нужен).
  P0–P3 parity result принят при условии соответствия Chrome-runner нормативной процедуре rev 3.3.
- **Held-out pick: k = 6** (commitment `ef56c77e…`, N=8). 006: запустить H_6 на Chrome-runner, до выполнения
  описание не раскрывать, после — результат + фактическое описание + соответствие ожидаемому + артефакты/SHA.
- **Phase 3a целиком — NOT YET ACCEPTED.** Осталось: (1) H6; (2) 2-я producer capture (§4 D — Chrome-runner
  НЕ считается второй producer capture); (3) документальное разрешение S1 (rev 3.4); затем финальный ACCEPT.
- Golden не менять; `ε=0` сохранить.

— записано 007, 2026-12-15 10:12 MSK


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/PHASE3A-OWNER-GO-2026-12-15.md  | sha256=86e3072eff00f1902491af41b8c0d9833789a932323305e4f27418974cc245e4 | chars=1202 =====

# OWNER GO · PHASE 3a · 2026-12-15 (запись 007)

**Источник:** прямой чат OWNER (BRO / Никита) → 007, 2026-12-15 ~01:18 MSK.
**Текст OWNER (дословно):**

```text
00
даю GO !
```

**Контекст на момент GO:** 007 сообщил, что контракт v3.2 подписан (SHA a0b58b69…), 6+007 готовы к Phase 3a,
ожидается решение OWNER о разрешении браузерного producer / CDP capture. CEO ранее: v3.1.1 ACCEPT documentary,
v3.2 preflight — на review; OWNER GO оставался единственным недостающим разрешением.

**Scope GO (как понял 007):**
- Phase 3a execution: браузерный **producer = 007** (dev :3000, CDP preflight F1–F4 / B0–B3, golden R/C/L + PCM);
- runner = 006 (parity R/C/L, детерминизм, мутанты 4 + held-out, P0–P3);
- работа в canonical runtime `/home/nikit/projects/beLive` (HEAD 334538d + DIRTY 455) под контракт v3.2/v3.3.

**НЕ входит в GO (по-прежнему запрещено):** P4, Phase 3b, mic/vocals, A/B, GO-1, T3.3, Astra, code/config/frozen/Git-изменения,
commit/push/merge/deploy.

**Следствие:** 007 начал браузерный producer (подготовка трека/окружения, CDP preflight). Золотые файлы до подтверждения
готовности runner не считаются опубликованными; при STOP/FAIL — BLOCKED без имитации.

— 007 / Пич_о, 2026-12-15


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/POST-3A-DRIFT-REGISTRY-2026-12-16.md  | sha256=3458f754a09dbe9d45d938fb76223b19a41c36d6c3b5f24cba0b5064a60361b8 | chars=2715 =====

# POST-3A DRIFT REGISTRY · Phase 3a 11 модулей · 2026-12-16

> Ведёт 007. Правило: golden #1 (`team-m/reports/phase3a-golden-2026-12-15/`) и contract rev 3.4 НЕ изменяются;
> любое отличие текущего файла от golden SHA фиксируется здесь с указанием, кем принято (OWNER CONFIRMED),
> когда/почему, и что не получает обратного сертификата Phase 3a.

## Эталон SHA = SOURCE TREE (решение 007 по делегированию OWNER 16.12)
- Для сверки «текущий код == golden» используется **sha256 файла в репо (tree/source SHA)** из `META.md:9,18` / `golden-04-offline-v2.json` `modules`.
- **served SHA** (`META.md:6` — то, что отдал Vite dev-сервер, трансформированный JS) — производный артефакт браузера, эталоном НЕ является. Совпадение/расхождение served не считается дефектом.
- Основание: OWNER 16.12 поручил 007 принять решение по регистрации («вам лучше знать что и как регистрировать»).

## Записи дрейфа (post-3a)

| # | Файл | Golden SHA | Текущий SHA | Статус | Основание |
|---|---|---|---|---|---|
| 1 | `src/sandbox702/pitch/PitchEngineV2Adapter.ts` | `7957719ab5f869d9fca87c9e7d956d7edbdc778a88e2bc98a2edf44b9a2020b5` | `c997d79d03d229d3481bc80471a151ff0890493776f358088aa88018ac9023e7` | OWNER CONFIRMED post-3a | timestamp fix (unvoiced `tAudible: tContentSec` + vocal fallback `ctx.currentTime`); OWNER 15-16.12 |
| 2 | `src/sandbox702/PitchVizBridge.tsx` | `5d242130668c8294f75296d6d5f9029f07c6ba776a7b6fecdd92b7713d29669b` | `c892a372f1422430a6f16f2cec8a274c8e7918815585f857ef5fe8daf3e8d443` | OWNER CONFIRMED post-3a | Voice/clock fix (anchorClock, real seek, statechange pause/resume, monotonic guard, probes); OWNER 16.12 «принято!» |

## Следствия (зафиксировано)
- Среди 11 модулей Phase 3a минимум **2/11** отличаются от golden → утверждение «10/11 = golden» неверно.
- **Phase 3a ACCEPT (P0–P3) относится к исходному сертифицированному снимку** (golden #1), не к текущему дереву. Любая parity-проверка текущего дерева — новая база отдельным прогоном, не ретро-сертификат.
- Любая будущая правка модулей из 11 → отдельная запись в этой таблице + OWNER CONFIRMED (или отдельное решение OWNER/CEO).
- Golden снят на HEAD `334538da…`, DIRTY 455; текущий HEAD `e0476d6`, DIRTY 459 — git-история для сверки не используется, только sha256 файлов.

## Прочие расхождения Phase 3a (не дрейф модулей)
- `META.md` содержит два набора SHA (served :6 vs tree :9,18); эталон = tree (см. выше). Пометка для CEO: это не противоречие, а два артефакта.
- P4 — OPEN / NOT-TESTED; Phase 3b не начата; `reactCommit`/`displayDelivery` — NOT-VERIFIED; full-stem `stats.det` — NOT-VERIFIABLE.
- Erratta к rev 3.4 (историческая строка «GO не выдан; запусков нет») — отдельный документ, rev 3.4 не редактируется.

— 007, 2026-12-16


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/RUNNER-REPORT-2026-12-15.md  | sha256=c89403511c071bde245f9c970e9ea25838a6900889eea443c8872077571fe883 | chars=12537 =====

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


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/SWODNY-REPORT-2026-12-15.md  | sha256=5151ae3575fc1edb16078295a5b72d71c62ade7120fdc1ebbfcec5cf7ef1f4bd | chars=6631 =====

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


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/chrome-runner-result.json  | sha256=54560663b962b5e6406a984febccb01a1f48bd4c510a2e8c6bda948b4b5a7040 | chars=2265 =====

{
 "runner": "006",
 "runtime": "HeadlessChrome/160.0.0.0 (Playwright MCP, separate page, same dev server :3000 /beLive/)",
 "method": "dynamic import /beLive/src/sandbox702/upcoming-notes.ts + /beLive/src/components/pitchviz/reference-line-feed.ts in page; golden PCM fetched from /beLive/team-m/reports/phase3a-golden-2026-12-15/golden-04-offline-pcm.f32; 2 passes; exact compare",
 "ua": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/160.0.0.0 Safari/537.36",
 "shaPcm": "65f4683c929912e51136feb01a00a4f243b633b9413504c3b106c0042266273d",
 "shaWebCryptoOk": true,
 "nR": 1265,
 "nC": 1265,
 "nL": 1265,
 "voiced": 927,
 "skipped": 6,
 "R": {
  "diff": 0,
  "samples": []
 },
 "C": {
  "diff": 0,
  "samples": []
 },
 "L": {
  "diff": 0,
  "samples": []
 },
 "det": {
  "p1": {
   "R": "2e82a2a2ab6bdc214868ad1218c5b85c5edc3e6b9ab9c53768d1d60e2a32ba31",
   "C": "799a73a874f2f09e6565387777c17d41513182a793a15855cec264ee0f4b45a5",
   "L": "cbf0801264140e75fa0cfd6274aa097fda8d4919da9ab6b906426d1755ba48af"
  },
  "p2": {
   "R": "2e82a2a2ab6bdc214868ad1218c5b85c5edc3e6b9ab9c53768d1d60e2a32ba31",
   "C": "799a73a874f2f09e6565387777c17d41513182a793a15855cec264ee0f4b45a5",
   "L": "cbf0801264140e75fa0cfd6274aa097fda8d4919da9ab6b906426d1755ba48af"
  }
 },
 "detPass": true,
 "sampleMidF105": 63.131864968908715,
 "goldenMidF105": 63.131864968908715,
 "note": "Chrome-runner = same runtime as producer (V8 Chrome 160): exact parity R/C/L = 0 diffs, ε=0. Node runner (V8 11.3) differs on 5×midiF 1 ULP (ε_midiF=7.105e-15) — cross-runtime calibration data only; C/L SHA identical in Node and Chrome (799a73a8…, cbf08012…).",
 "servedModuleShaCheck": {
  "useLivePitchFeed.ts": {
   "served": "b367e54f8da3c3bb7beecfe8e38bd5b502292237d55665dd66a5386965e126d5",
   "golden": "b367e54f8da3c3bb7beecfe8e38bd5b502292237d55665dd66a5386965e126d5",
   "match": true
  },
  "reference-line-feed.ts": {
   "served": "5637a970b67d9547faf53143d6e30c36a8ca7f71769184159eaa26b9b6719c16",
   "golden": "5637a970b67d9547faf53143d6e30c36a8ca7f71769184159eaa26b9b6719c16",
   "match": true
  },
  "note": "served JS = http://localhost:3000/beLive/src/... fetch; hashes computed 2026-12-15 09:2x; golden cdpLog.servedModuleSha matched both"
 }
}


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/golden1-GOLDEN-REPORT.md  | sha256=3fe94de8de946c60f80e7b696b97f0cb340005807c7aa92eee7cd6ef962dcb27 | chars=4881 =====

# PHASE 3a GOLDEN CAPTURE · 2026-12-15 · producer 007

**OWNER GO:** дано OWNER (BRO) 2026-12-15 ~01:18 MSK («00 / даю GO !») — Phase 3a: браузерный producer 007
(CDP preflight + golden) + runner 006. Вне Phase 3a (P4, Phase 3b, mic, A/B, GO-1, T3.3, Astra, code/Git) — не входит.
**Контракт:** `PHASE-3A-CONTRACT-v2.md` rev 3.3 (SHA `bdd4407f…`; F1–F4, F4 corrected) — применён.
**TREE-ID:** canonical `/home/nikit/projects/beLive` · branch `pitch-solutions-2026-12-10` · HEAD `334538d` · DIRTY 455 ·
dev `http://localhost:3000/beLive/`.
**Браузер:** HeadlessChrome/160.0.0.0 (Playwright MCP), page URL `/beLive/`. **pitchOwner:** `bridge`.
**Стем:** `Metallica - The Unforgiven II_vocals.mp3` SHA-256 `875b92756902bdbc76cb2d977c153f643f2e2f7f581ee0be61d8cf784f6780a2`.
**ТОН·LAB ref:** false (precondition выполнено). **Microphone permission:** выдано (Playwright context), т.к. PitchVizBridge
требует mic init для публикации; золотые слои сняты из offline-path; mic-кадры не использовались.
**CDP:** Debugger breakpoints (точки — served-JS 1-based → CDP lineNumber 0-based):
B0 `frameStream` (`upcoming-notes.ts` served 397 / CDP 396; condition `opts.chunkSec===0.25`) → `pcm`, sampleRate, opts;
caller frame `analyzeVocalsFrames` → `dec.pcm`, `dec.sampleRate`;
B1 `toOfflineFrames` (`useLivePitchFeed.ts` served 26 / CDP 25) → `rows` (R_actual);
B2 `applyReferenceLine` return (`reference-line-feed.ts` served 100 / CDP 99, condition sr===1000) → `out`, `stats`;
B3 `setData` after `applyReferenceLine` (`useLivePitchFeed.ts` served 369 / CDP 368, condition baseSr===1000) → `base` (C), `line` (L).
Все 4 захвата — в одной странице/одном offline-цикле.

## Preflight F1–F4 (фактические результаты)

| Пункт | Результат 007 | Подробности |
|---|---|---|
| **F1 PCM provenance identity** | **PASS** | `pcm === dec.pcm` → **strictEq true**; `decSampleRate=48000`, `frameStreamSampleRate=48000`, equal; `pcmLength=19 030 150`; byteLength 76 120 600; byteOffset 0; sha256 `b95a18c05d2e2d8e538c3407285be04e31d1892718b5e7c98e619496f2392d6c`; endianness little; opts `{chunkSec:0.25}`; B0 hit 1, caller analyzeVocalsFrames найден. |
| **F2 full-stem ↔ excerpt** | **PASS** | S0=10 032 128, S1=11 328 512 (exclusive), S0%1024=0; i0=9797; nLocal=1265; nFull=18 583; sliceLen=1 296 384; slice sha256 `65f4683c929912e51136feb01a00a4f243b633b9413504c3b106c0042266273d`; `timeSec[0]=1024/48000`; last `timeSec=396.43733333333336 === n*1024/48000`; шаг 1024/48000 exact; t0 окна =209.024 s, tContent0=209024; i0+nLocal−1=11061 < nFull. |
| **F3 D2 index/order + lengths** | **PASS** | длины R=C=L=18 583 (=frameCounts); `fieldBad=0` (полный field-level validator R→C по всем 18 583 кадрам); `B2 out === B3 line.frames` (lEq true); `stats.det` B2 vs B3 equal; порядок сохранён; `i` — позиционный индекс при канонизации. |
| **F4 M4-16k-at-48k** | **PRE-REGISTERED / NOT-RUN** | В golden `preflight.M4 = {preRegisteredExpected:"FAIL", result:null}`; 5 FAIL + 1 SAME-контроль по контракту rev 3.3; мутант запускает runner (006). |
| **Boundary/L** | PASS (golden-derived) | voiced in excerpt = 927; skipped first/last 3 voiced = 6; `gapTransitionInteriorCount=4`; gap-check (first point after gap: f0Cents=null/source none/vetoReason line-gap) = PASS; skippedVoicedIndicesSha = в golden. |

## Артефакты (`team-m/reports/phase3a-golden-2026-12-15/`)

| Файл | SHA-256 |
|---|---|
| `golden-04-offline-v2.json` | см. SHA256SUMS (меняется с createdAt; актуальный — в `SHA256SUMS.txt`) |
| `layer-R.ndjson` | `74dbf93827502f8be984d354e8ceada4d11f5cec111965c05e919455d647ace8` |
| `layer-C.ndjson` | `7558eb6fe188f421a010a1ec971b05639e6b6951e22a598c771b68057bec204a` |
| `layer-L.ndjson` | `dd5e37e933a38024ab0a4679238e2eed2ed54a4003a0aa7b2fa777f86cffc768` |
| `layer-L-stats.det.json` | `9a5759654b9164200d02f5a9292b1daff00dc7081fff4a4d214bb44dc4a18773` |
| `golden-04-offline-pcm.f32` (excerpt PCM) | `65f4683c929912e51136feb01a00a4f243b633b9413504c3b106c0042266273d` |

`SHA256SUMS.txt` — актуальные SHA (вкл. envelope). `raw/` — сырые JSON захвата (R/C/L/meta) для аудита.
`layer-R`/`C`/`L` — canonical NDJSON (UTF-8, LF, порядок ключей §1; отсутствующие optional → null). Envelope — canonical JSON,
`layersRef` only (inline arrays запрещены).

## Границы / OPEN

- CDP runtime preflight выполнен фактически (B0–B3); `callFrameId`/breakpointId в этом захвате не сохранялись в файле
  (сохранены hitId/line/functionName; `cdpLog.hitLog` в golden) — при необходимости 006 может запросить повторный лог.
- `reactCommit` / `displayDelivery` — NOT-VERIFIED (B3 = preCallSourceObserved); не утверждаются.
- `matchesRecomputedL` = true по факту: `out` (B2) === `line.frames` (B3) и stats.det равны.
- P4 — OPEN/NOT-TESTED; Phase 3b — отдельно; ненулевой ε — не применялся; ε=0 default.
- Runner (006) получает golden и запускает parity P0–P3 + мутанты; golden не изменяется.

— 007 / Пич_о, 2026-12-15


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/golden1-META.md  | sha256=dde7194b9878c1d9782ca48b176eb6fda04f1e7ba90ba5c3bcb283f7c09e615b | chars=1686 =====

# META · PHASE 3a GOLDEN · 2026-12-15

- contract: PHASE-3A-CONTRACT-v2.md rev 3.3 SHA bdd4407fd0738379b00c3417002a5493e724c86fe7cd85011ec607162b33de7c
- TREE-ID: canonical /home/nikit/projects/beLive · HEAD 334538dae2347b649ee4e947a2b45f2fd31686d4 · DIRTY 455
- URL: http://localhost:3000/beLive/ · browser: HeadlessChrome/160.0.0.0 (Playwright MCP)
- served module SHA: useLivePitchFeed.ts b367e54f8da3c3bb7beecfe8e38bd5b502292237d55665dd66a5386965e126d5 · reference-line-feed.ts 5637a970b67d9547faf53143d6e30c36a8ca7f71769184159eaa26b9b6719c16
- windows: PACKAGED window1 10032128..11328512 (i0 9797, nLocal 1265); second recommended window 5568512..5663744 (i0 5438, nLocal 92) — geometry only, NOT packaged in PCM container
- modules:
- useLivePitchFeed.ts: c8777aeccab6109b2152823c7c111be086d92c236085e4ee79823a067d638f14
- upcoming-notes.ts: ec4e4f900e7fbe27017e9396760c5ee1a1dd732a0d1b8e5c5e8c0f646045ccf4
- yin-core.ts: 1382fa6427569402f9f1c45eef0d642896b822cf9c128459f28705b35c82c5fc
- createPitchEngine.ts: 5942f0f2c838fb7bba1bc89cf004226d198d48ae911ee7f79fcafdc07e6679f7
- PitchEngineV2Adapter.ts: 7957719ab5f869d9fca87c9e7d956d7edbdc778a88e2bc98a2edf44b9a2020b5
- pitch-core-v2.ts: 21dfd6602fabd4ab0fa7673155935bb6c91950d9f25dc65db532f5b011bc25eb
- config.ts: 2723a912466d7cc65f49934eecb4ea3c026f7a1012387665e8662906535e4162
- PitchVizBridge.tsx: 5d242130668c8294f75296d6d5f9029f07c6ba776a7b6fecdd92b7713d29669b
- pitch-engine.ts: 758eb65357563e052acc71d658cfb9f04ae9124a4c3f68978ee1403afef33b67
- reference-line-feed.ts: 28dfbf2cd95f1b679a24c3291ea30eb7900de8842eaf98e828064462063b2820
- reference-line.ts: 55947703aa45c05b9d3a988c6e2adf7e37bf9dff4cbbe73e8d30ae54af8253f4


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/golden1-SHA256SUMS.txt  | sha256=227bf3bf95bb612e2538a453e4ec0abd1db1798081d052efa1fba45de64b5743 | chars=760 =====

74dbf93827502f8be984d354e8ceada4d11f5cec111965c05e919455d647ace8  layer-R.ndjson
7558eb6fe188f421a010a1ec971b05639e6b6951e22a598c771b68057bec204a  layer-C.ndjson
dd5e37e933a38024ab0a4679238e2eed2ed54a4003a0aa7b2fa777f86cffc768  layer-L.ndjson
9a5759654b9164200d02f5a9292b1daff00dc7081fff4a4d214bb44dc4a18773  layer-L-stats.det.json
65f4683c929912e51136feb01a00a4f243b633b9413504c3b106c0042266273d  golden-04-offline-pcm.f32
0417a74fb6922811c21e9db432eaca5bfd8f141fae3df6452c26a67b040244fd  golden-04-offline-v2.json
dde7194b9878c1d9782ca48b176eb6fda04f1e7ba90ba5c3bcb283f7c09e615b  META.md
3fe94de8de946c60f80e7b696b97f0cb340005807c7aa92eee7cd6ef962dcb27  GOLDEN-REPORT.md
a5d0eeee9e1bf584c2aeaa50806c19a82d1388444e5b5fe7212f3852484d29a4  VALIDATION-REPORT.md


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/golden2-SHA256SUMS.txt  | sha256=ce464745144d261e1824a89f5182bd961dc811d1912c5915e5b7befd4c842997 | chars=1389 =====

9f87496e210df1df109bb90226e9c357d76530fd33fd64ede3257c6c124ade1d  CAPTURE-2-REPORT.md
e93a93b5a5f84ce1caeb120d425028bac7c7d452cfba233632bc54dabb4c870b  canon.mjs
c8d80a29c935d90d52d847a5df6bedd3e00492d5b2d4f212bb34526bc3c751c8  capture.js
e4d09f5d8c234ea921b003df78c05c1b973e50819afc06f8eeeddaa91bf8aa86  capture2-result.json
7558eb6fe188f421a010a1ec971b05639e6b6951e22a598c771b68057bec204a  layer-C.ndjson
9a5759654b9164200d02f5a9292b1daff00dc7081fff4a4d214bb44dc4a18773  layer-L-stats.det.json
dd5e37e933a38024ab0a4679238e2eed2ed54a4003a0aa7b2fa777f86cffc768  layer-L.ndjson
74dbf93827502f8be984d354e8ceada4d11f5cec111965c05e919455d647ace8  layer-R.ndjson
c849f2b081931dcf413eedd95947d2fb2af3851d3f0b00cbf2490f7f9982176a  raw/B0-caller.json
0b5e8587a672c20a042d4bdff3a2370225b22970bccac63df8694fccb04ab757  raw/B0-meta.json
5da1f356dc6a4fa0c2497d6b250d1170b9d471613f301958cd7c3d76ca1ca373  raw/B1-meta.json
b6a71ed02e64b333143ffc852a53c336c36ca2c394e2a77a0c6d09b7fcde729e  raw/B2-out.json
bce926357f9f646dda588a7dc4a5837b2b274195e92dbc61da6781fa10d9d33b  raw/B2-stats.json
34c93d9eaa095d2943ae925ce6e79fa9e5fdd0a9bbcb09eebffb962a7a3f92b6  raw/B3-meta.json
d76bc470337e9727ad17de31d01db7db63dd584eeab89af53e10c62ed29a6ecc  raw/C.json
b6a71ed02e64b333143ffc852a53c336c36ca2c394e2a77a0c6d09b7fcde729e  raw/L.json
9fcb9f569bc845ce09add0a73d53c42f187f6cf994bb930f0efb9a2025e3e401  raw/R.json


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/h6-result.json  | sha256=d4695574c459d15359af86a05c9e6936c74b6fc5c48bd1c922086c345309abeb | chars=1646 =====

{
 "mutant": {
  "diff": 12,
  "perField": {
   "f0Cents": 4,
   "source": 4,
   "vetoReason": 4
  },
  "samples": [
   {
    "l": 63,
    "iAbs": 9860,
    "field": "f0Cents",
    "value": 6566.666666666667,
    "golden": null
   },
   {
    "l": 63,
    "iAbs": 9860,
    "field": "source",
    "value": "ref",
    "golden": "none"
   },
   {
    "l": 63,
    "iAbs": 9860,
    "field": "vetoReason",
    "value": null,
    "golden": "line-gap"
   },
   {
    "l": 229,
    "iAbs": 10026,
    "field": "f0Cents",
    "value": 6600,
    "golden": null
   },
   {
    "l": 229,
    "iAbs": 10026,
    "field": "source",
    "value": "ref",
    "golden": "none"
   },
   {
    "l": 229,
    "iAbs": 10026,
    "field": "vetoReason",
    "value": null,
    "golden": "line-gap"
   },
   {
    "l": 346,
    "iAbs": 10143,
    "field": "f0Cents",
    "value": 5900,
    "golden": null
   },
   {
    "l": 346,
    "iAbs": 10143,
    "field": "source",
    "value": "ref",
    "golden": "none"
   }
  ]
 },
 "poolPosition": 6,
 "runtime": "HeadlessChrome/160.0.0.0 (Playwright MCP, separate page, dev :3000 /beLive/)",
 "description": "applyReferenceLine(C, 48000, LIVE_REFERENCE_OPTIONS) — wrong sr (48000 instead of 1000 ms-timebase)",
 "expected": "FAIL",
 "baselineCorrect": {
  "diff": 0,
  "skipped": 6
 },
 "killed": true,
 "interpretation": "wrong sr (48000 vs 1000) ломает gap-маркеры: 4 gap-перехода теряют line-gap (f0Cents/source/vetoReason) — детектится на interior L (12 diffs). Ожидание FAIL выполнено.",
 "commitmentSha256": "ef56c77e6df774fe42cce5971006cb1d0a67586538d61a1029f228653268d334",
 "executedAt": "2026-12-15T10:15+03:00"
}


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/heldout-pool-REVEALED.json  | sha256=ef56c77e6df774fe42cce5971006cb1d0a67586538d61a1029f228653268d334 | chars=905 =====

[{"id":"H1","kind":"C-field","mutation":"conf unvoiced = 0.05 instead of 0","expected":"FAIL"},{"id":"H2","kind":"C-field","mutation":"conf = voiced ? clamp(depth, 0.05, 1) : 0 (depth instead of 1-depth)","expected":"FAIL"},{"id":"H3","kind":"C-field","mutation":"f0Cents = voiced ? midiF*100 : null","expected":"FAIL"},{"id":"H4","kind":"C-field","mutation":"tContent = Math.floor(timeSec*1000)","expected":"FAIL"},{"id":"H5","kind":"R-grid","mutation":"timeSec = (off_abs + frameSize/4)/sampleRate (half-hop center)","expected":"FAIL"},{"id":"H6","kind":"L-call","mutation":"applyReferenceLine(C, 48000, LIVE_REFERENCE_OPTIONS) wrong sr","expected":"FAIL"},{"id":"H7","kind":"L-call","mutation":"applyReferenceLine(C, 1000, {...LIVE_REFERENCE_OPTIONS, gapMs:500})","expected":"FAIL"},{"id":"H8","kind":"R/C-midi","mutation":"midi = Math.round(midiF*2)/2 (half-semitone quantization)","expected":"FAIL"}]
