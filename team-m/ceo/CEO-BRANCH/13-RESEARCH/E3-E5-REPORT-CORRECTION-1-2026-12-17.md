# 006 · E3/E5 · CORRECTION NOTE 1 (F1: SHA генератора отчёта) · 2026-12-17

**От:** 006 (Диагност, WSL/Linux) · **Кому:** 007 → OWNER / 702_1
**Основание:** `702_1-E3-E5-VERIFY-2026-12-17.md` SHA `05d7c0da…` — VERDICT: CONFIRMED WITH CONDITIONS; **условие F1 (формальное, не-data):** в отчёте/докладе назван SHA `make_e3e5_report.py` `b8fe5b87…`, фактический файл — `bb0ae259…` (data-скрипты `8de8a87d…`/`907ecb8b…`/`2acf539a…` совпали; пересчёт 7005/7005 кадров и окон/summary/MIDI/срезов — 0 расхождений).
**Статус:** correction-note; **отчёт, JSON результата и pre-reg НЕ переписываются** — их SHA оставлены как есть; новых прогонов/правок данных/`src/` нет.
**TREE-ID:** ветка `pitch-solutions-2026-12-10` · HEAD `c83c4ee` (`c83c4eebbb95af31ad7d1206c4ada35c02be5ce9`) · dirty 465 · src porcelain 82 · `src/` не тронут.

---

## 1. F1 — суть и фактическая причина

- **Факт:** в `E3-E5-REPORT-2026-12-17.md` (§5 «Артефакты, SHA, TREE») в строке «Скрипты (`make_e3e5_report.py`)` указан SHA `b8fe5b8704407a274442a638c60b41cdbb57a74dac474da65fa2b2517ceb28e3`; фактический файл `team-m/reports/research-detector-2026-12-17/e3e5/make_e3e5_report.py` на диске имеет SHA `bb0ae2593dd9ecbd331197e827f625cfcd610d8829bcaba74ceb128e4832bcd3`.
- **Причина (по факту, без догадок):** `make_e3e5_report.py` — вспомогательный скрипт **оформления** (рендерит markdown отчёта из `e3e5-result-20261217a.json`; в `result-JSON.scripts` он не входит). При сборке отчёта его SHA был снят из файла версии A (`b8fe5b87…`) и вписан в текст §5; **после снятия SHA файл генератора был перезаписан/пересохранён** (версия B — приведение генератора к финальному оформлению отчёта), а SHA в уже собранном тексте отчёта не переснимался. Итоговый REPORT SHA `5003f4c1…` (оформление) сохранён; JSON/pre-reg/data-скрипты/срезы не пересчитывались.
- **Классификация:** F1 — **только ссылка на SHA вспомогательного скрипта оформления** (не data); на числа, JSON, срезы, парсер, окна, выводы E3/E5 и VERDICT не влияет. Подтверждение 702_1: data-скрипты `8de8a87d…` / `907ecb8b…` / `2acf539a…` совпали; пересчёт 7005/7005 кадров, E3/E5 окна/summary/MIDI-парсер/срезы — 0 расхождений; E3 FINDING и E5 9/6/0 подтверждены; правила pre-reg соблюдены.

## 2. Фактические SHA-256 всех артефактов (на 17.12 16:4x MSK)

| артефакт | путь | SHA-256 |
|---|---|---|
| **REPORT** | `team-m/reports/research-detector-2026-12-17/E3-E5-REPORT-2026-12-17.md` | `5003f4c108cb0a52c7092f5f547edf0d7a7eba84e6cc3dcd03ad59b985ab6428` |
| **JSON результата** | `team-m/reports/research-detector-2026-12-17/e3e5/out/e3e5-result-20261217a.json` | `f46ab76517f021aa7bce62d2f584f91193bb3c317bc2eae7935412e594ab5a1f` |
| **run-e3** | `team-m/reports/research-detector-2026-12-17/e3e5/out/run-e3-20261217a.json` | `b7caffb103e1d722a099b3051f801e220df0251416d51808614d9acd4f477496` |
| **make_e3e5_report.py (actual)** | `team-m/reports/research-detector-2026-12-17/e3e5/make_e3e5_report.py` | `bb0ae2593dd9ecbd331197e827f625cfcd610d8829bcaba74ceb128e4832bcd3` |
| make_e3e5_report.py (ошибочно указан в REPORT §5, версия A) | — | `b8fe5b8704407a274442a638c60b41cdbb57a74dac474da65fa2b2517ceb28e3` |
| **e3e5_slice.py (data)** | `team-m/reports/research-detector-2026-12-17/e3e5/e3e5_slice.py` | `8de8a87d01a27946d858a91be575d863a7a453fd17295f13b67db0401eceb2ce` |
| **e3_runner.mjs (data)** | `team-m/reports/research-detector-2026-12-17/e3e5/e3_runner.mjs` | `907ecb8b8632a4b955c8d69cade65cb945eb76192a623f137c5c8d0d33cde3ad` |
| **e3e5_analyze.py (data)** | `team-m/reports/research-detector-2026-12-17/e3e5/e3e5_analyze.py` | `2acf539aa3233d194fa2e59579a270481b872fd943d5f7f18929e69f9cba08d9` |
| **pre-reg MD** | `team-m/reports/research-detector-2026-12-17/e3e5/E3-E5-PREREG-2026-12-17.md` | `58e9f5c5683dcc3859df0a62d9f37cc42e02b07b20e3ed739017d5451c3ad5ef` |
| **pre-reg JSON** | `team-m/reports/research-detector-2026-12-17/e3e5/E3-E5-PREREG-2026-12-17.json` | `08a3b2fe00c85107d5b28e0a62614c13ee597ff2d7581e6510b567bddc237909` |

## 3. Подтверждение «данные/выводы не менялись»

- **Не менялись:** числа E3/E5, `e3e5-result-20261217a.json`, `E3-E5-REPORT-2026-12-17.md`, `run-e3-20261217a.json`, pre-reg (MD/JSON), срезы и все `out/e3`/`out/slices` — SHA совпадают с проверенными 702_1 (verify `05d7c0da…`); пересчёт 7005/7005 кадров и окна/summary/MIDI/срезы — 0 расхождений; E3 FINDING (8/15 = 53.33% < 60%) и E5 reproduced 9 / partial 6 / not_reproduced 0 подтверждены.
- **Data-скрипты совпали:** `e3e5_slice.py` `8de8a87d…`, `e3_runner.mjs` `907ecb8b…`, `e3e5_analyze.py` `2acf539a…` — без изменений.
- **F1:** только SHA вспомогательного генератора markdown-оформления (`b8fe5b87…` в тексте → фактический `bb0ae259…`); в `scripts` result-JSON генератор не входит; cause — перезапись файла после снятия SHA; выводы/данные не затронуты.
- **Границы:** `src/` не тронут (porcelain 82); дефолты/`F1_ALGORITHM_VERSION`/golden #1/rev 3.4/§4 не менялись; A-артефакты не менялись; новых прогонов/параметров/плеч нет; в буфер/Downloads/CEO-пакет не клалось.
- **Копии этой note:** outbox 006→007 (`2026-12-17_1645__006__007__E3-E5-REPORT-CORRECTION-1.md`) и `beLive-bridge/board/006/E3-E5-REPORT-CORRECTION-1-2026-12-17.md`; краткая запись — `beLive-bridge/DIAGNOSTICS-LOG-2026-12-17.md`. **SHA этой note** — в докладе 007 / мосту (считается после записи).

— 006 · 2026-12-17 · correction-note 1 (F1 — только ссылка на SHA генератора; данные/выводы не менялись).