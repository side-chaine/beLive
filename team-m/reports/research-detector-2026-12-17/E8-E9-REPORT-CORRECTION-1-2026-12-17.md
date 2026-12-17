# 006 · E8/E9 · CORRECTION NOTE 1 (формальные условия verify: C1–C3 + Notes N1–N3) · 2026-12-17

**От:** 006 (Диагност, WSL/Linux) · **Кому:** 007 → OWNER / 702_1
**Основание:** `702_1-E8-E9-VERIFY-2026-12-17.md` SHA `cded83f4b704c807fbd34c00…` (полный SHA в §5) — **CONFIRMED WITH CONDITIONS**; независимый пересчёт: 0 расхождений; **E8 FINDING и E9 FINDING подтверждены** (E8 parity C4 7005/7005, probe C3 24+5/0, 7/15=46.67%<9/15; E9 triggers 10, fixed_down 24, guard worsened_same 31>0 → SIGNAL=NO; чувствительность floor 0/5/10/15 false).
**Статус:** correction-note; **REPORT, JSON результата, pre-reg, OWNER-GO, скрипты, run-meta/parity/run-e9 НЕ переписываются** (их SHA заморожены и подтверждены ниже); новых прогонов/пересчёта данных нет; `src/`/golden #1/§4 не тронуты.
**TREE-ID:** ветка `pitch-solutions-2026-12-10` · HEAD `c83c4ee` (`c83c4eebbb95af31ad7d1206c4ada35c02be5ce9`) · dirty 465 · src porcelain 82 · 2026-12-17 18:47 MSK.

---

## C1. `e8e9/SHA256SUMS.txt` — исправлен относительный путь к отчёту; 12/12 OK

- **Было:** строка `4f6a8cbb…  ../../E8-E9-REPORT-2026-12-17.md` — путь на уровень выше, чем нужно (отчёт лежит в родительской `research-detector-2026-12-17/`, а SHA256SUMS — в `e8e9/`).
- **Исправлено:** `../E8-E9-REPORT-2026-12-17.md` (только эта строка; остальные 11 строк не менялись). Проверка `cd e8e9 && sha256sum -c SHA256SUMS.txt` → **12/12 OK** (вкл. `../E8-E9-REPORT-2026-12-17.md: OK`).
- **Новый SHA-256 `e8e9/SHA256SUMS.txt`:** `016ea4bd9c11105d0f3c8f5223f3cb5e156da7a5b866be38c5709bedc3f44a73` (старый `b213428f…` заменён только в этом файле; SHA отчёта/JSON/pre-reg не менялись).
- Отчёт/JSON/копии в outbox/board/006 не перезаписывались.

## C2. Вторичные C6 — заявление о сокращении (не критерий)

- **Факт:** в `out/e8e9-result-20261217b.json` вторичные C6 посчитаны **только 5 voiced-счётчиками** (`voiced_base, voiced_arm, voiced_both, voiced_lost, voiced_gained`) для `allvoiced_raw`, `allvoiced_contour`, `allvoiced_stabilize` (окно ±0.5 с) и для `slicewide` (5 счётчиков × raw/contour/stabilize, контекст-колонка).
- **Сокращение:** shift-счётчики (all-voiced octave-shift ±12 semitones / contour-shift диапазоны) и **slice-wide переходный раздел C5** (переходы disappeared/new_opposite/worsened_same/fixed_down/fixed_up/new_other/unchanged на ±5 с) **НЕ считались**. Они объявлены pre-reg как **вторичные/контекст, не критерий**; на primary E8/E9 FINDING не влияют: E9 SIGNAL=NO определён guard-суммой по 15 окнам (worsened_same 31>0; fixed_down 24; triggers 10), E8 — parity/probe/7/15. Пересчёт данных не требуется; ограничение фиксируется этой note.

## C3. `ownerGo` SHA и хронология GO < запуск (закрытие ссылки; мета-файлы не переписываются)

- **`ownerGo` SHA-256:** `5bfc64ba764fa102b0df543632cd0d9bd2231fa20900945c706e8e3c0b9bd286` (`e8e9/OWNER-GO-2026-12-17.md`).
- **Где есть:** в `e8e9/OWNER-GO-2026-12-17.md`, в `out/run-e9-20261217b.json` (`ownerGo`), в `out/e8e9-result-20261217b.json` (`ownerGo`). **Где нет (заморожены, не переписывались):** `out/e8-run-meta.json` (`keys: probe,runId,script,scriptSha,preregMdSha,preregJsonSha,tree,slices,parity_pass,framesTotal,nullCounts,branchCounts,e8ParitySha256`) и `out/e8-parity.json` (`keys: probe,runId,runner,scriptSha,prereg,tree,frames_total,…,parity_pass,slices,sha256`) — `ownerGo` в них не входил на момент записи; closed by reference здесь.
- **Хронология:** `OWNER-GO-2026-12-17.md` mtime **2026-12-17 18:15:03 MSK** < официальный E8 run **18:18:36** (по verify 702_1; `out/e8-run-meta.json`/`out/e8-parity.json` mtime **18:19:09 MSK**) < `out/run-e9-20261217b.json` mtime **18:21:09 MSK**. GO на точный SHA pre-reg (`b4997781…`/`0ed1e247…`) был до запуска E8/E9.

## Notes N1–N3

- **N1 (retry):** `ADJ-59 / harm0` — `attempts=2` (записано в `out/e9/ADJ-59/call-meta-harm0.json` и `out/run-e9-20261217b.json` `cases.ADJ-59.harm0.attempts=2`); остальные **29/30** запусков — `attempts=1`; retry успешен (467 rows, `optionsKey harm0`, `f1-v2-2026-12-11-ab`, `variant Y`), на данные/выводы не влияет. `ADJ-59` transitions: fixed_down 9, worsened_same 8, unchanged 29 (guard worsened_same 31 сохраняется).
- **N2 (runId/имена):** pre-reg выпущен с плановыми именами-примерами `out/e8e9-result-20261217a.json` / `out/run-e8e9-20261217a.json` (MD строка 66 / JSON `planned_artifacts_after_GO`; ссылки `…20261217a` в `sources` — это подписанные артефакты E3/E5, не E8/E9). Фактический короткий цикл — **2026-12-17b**, прогон выполнен с `E8E9_RUN_ID=20261217b`: `out/e8e9-result-20261217b.json`, `out/run-e9-20261217b.json`, `out/e8-run-meta.json`, `out/e8-parity.json`, `out/e8/ADJ-xx/mirror-frames.ndjson`, `out/e9/ADJ-xx/*`; `run-e8e9-…` как отдельный файл не создавался (роль run-meta выполняют `out/e8-run-meta.json` + `out/run-e9-20261217b.json`, объединены в result). Соответствие имён — в этой note; pre-reg не переписывался.
- **N3 (ULP):** раскрытие корректно — официальный E8 выполнен in-page JS в Chromium (pre-reg inputs `page.evaluate`): parity **0/7005 exact** по midi/tauPick/midiF/null/coverage; вспомогательный offline Node-тест (`e8_mirror.test.ts`/`vitest.mirror.config.ts`, в официальный результат не входит) дал 0 расхождений по C4-полям midi/tauPick/null/coverage и 17/7005 midiF отличий на 1 ULP (libm Node vs Chromium Math.log2). Официальный результат/числа не менялись.

## Подтверждение SHA (не менялись) и факты verify

| артефакт | SHA-256 / значение |
|---|---|
| REPORT `E8-E9-REPORT-2026-12-17.md` | `4f6a8cbb0042e22485cb4da670cd5eff1772ae374c597dfa58f0e035527695a6` |
| JSON `out/e8e9-result-20261217b.json` | `5d1012bec96f13eb0b47f0df79eb14a383a22dc70e355c468325c2012aea7029` |
| pre-reg MD / JSON | `b4997781381d9882762d721c08b0bc5052875d5303560d20b33367f3eb8cc3aa` / `0ed1e2474f5ee897165a579148714301b640863b1547ab1f3dc5bc63bc450855` |
| OWNER-GO `OWNER-GO-2026-12-17.md` | `5bfc64ba764fa102b0df543632cd0d9bd2231fa20900945c706e8e3c0b9bd286` |
| `e8_mirror.mjs` / `e8e9_runner.mjs` / `e8e9_analyze.py` / `make_e8e9_report.py` | `2d5346b550eb4231c4784dcdc38db673e6822790c6646c7dcae5cc2c348c28bd` / `74917c1a78a1c0fb6d6358b968e137924abb9b205c0cc5856f46d565d3098c8e` / `b5e2a49f79b47f762606cc90c5700a797ce2fd6b51d36b76219134dac115a8c1` / `af6f22dd44ce6dbd048ff207c7ba9dc72b6cf7cb7abbb5feef24139b05c29c74` |
| `out/e8-run-meta.json` / `out/e8-parity.json` / `out/run-e9-20261217b.json` | `83bbb0ae1f3a92833dc1e48c845a64e97234a08f8297cd68d2867fc41fe9d2ee` / `ea5e9a19344b6949047a44598fab7ed46bffa0ec1dc05748dd3075cd06e67db1` / `bdd6b1a6c6d57494af97487f52dbe52a8c8c336c2107ea60b106c69cb536d287` |
| `702_1-E8-E9-VERIFY-2026-12-17.md` | `cded83f4b704c807fbd34c00e733bcc9c4472744b965f6bcd01e1b9d12b66028` (98 стр.; 0 расхождений) |
| **новый `e8e9/SHA256SUMS.txt`** | `016ea4bd9c11105d0f3c8f5223f3cb5e156da7a5b866be38c5709bedc3f44a73` (12/12 OK; путь `../E8-E9-REPORT-2026-12-17.md`) |

- **Числа/выводы не менялись:** E8 — parity C4 PASS 7005/7005 (0 mismatch), probe C3 PASS (50 event-кадров: H_fired 24/0, deepest_diff 5/0), однозначных 7/15 = 46.67% < 9/15 → **FINDING**; E9 — triggers 10, fixed_down 24, guard worsened_same 31>0 (disappeared/new_opposite/new_other 0) → SIGNAL=NO → **FINDING**; чувствительность floor 0/5/10/15 → signal false.
- **TREE:** `c83c4ee`/465/82; `src/` не тронут; `e3e5/*`, `e2e7/*`, golden #1/rev 3.4/§4/`tolerance` не тронуты; новых прогонов/пересчёта данных нет.
- **Доставка:** копии этой note — outbox 006→007 и `beLive-bridge/board/006/`; краткая запись — `beLive-bridge/DIAGNOSTICS-LOG-2026-12-17.md`. SHA этой note — в докладе 007/мосту (считается после записи).

— 006 · 2026-12-17 · correction-note 1 (C1 путь SHA256SUMS, C2 сокращение вторичных, C3 ownerGo/хронология, N1–N3; REPORT/JSON/pre-reg не переписывались).
