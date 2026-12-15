# STAGE-0 · MANIFEST · 2026-12-14

**Прогон:** 001 → 002 → 001 (blind override), Stage 0 Qwen chain validation.
**Модели:** 001/002 = `opencode-go/qwen4-max`. **Astra/009 = STRICT NO-CALL.**
**Репо:** `/home/nikit/projects/beLive` · ветка `pitch-solutions-2026-12-10` · HEAD `b2c77fcd0c4a9ee40034f5f38cf47921d8860401` · DIRTY 453 (на старте Stage 0).
**Сессии:** 001 = `ses_d8c5ba4c9ffeHHRQ8ZcQg5Vg2J` (PASS 1 + PASS 3) · 002 = `ses_d8c58c0f7ffeeo1fVWr1vOvong` (PASS 2).
**Blind-изоляция:** ответ 002 не содержал сведений о 001; артефакт 001 не записывался в рабочее дерево до завершения PASS 2.
**Код/конфиг/промпты/frozen:** не менялись. Commit/push/deploy: не выполнялись.

## Evidence Packet (заморожен до проходов)

| файл | SHA-256 |
|---|---|
| `STAGE-0-EVIDENCE-PACKET.md` | `a03078e8e442f52ad953771415deef7d49b6e51d2aa5f4f3915eff21cd8c9a93` |

SHA пересчитан перед PASS 2: совпал. Пакет после этого не менялся.

## Артефакты

| файл | SHA-256 |
|---|---|
| `STAGE-0-001-INITIAL.md` | `285655d37877a90b8fb7873df73d535b99f1bb96c765918340eb3d6d3d615775` |
| `STAGE-0-002-ADVERSARIAL.md` | `d2cf7cd0d145685727e73ccc27ef50d4a585b8a1bd0fd31e642f9fbfc2ed19ea` |
| `STAGE-0-001-RESPONSE.md` | `3902c519cd4aab8c6472b1fd134dab887abf943ab321ad60b96df48b23d123be` |
| `STAGE-0-CLAIM-REGISTER.md` | `cdb5b6c177b89577ea5ab0bec5d9f26d310b7382de7ae4df571dfdebb069aa82` |
| `STAGE-0-FINDINGS-REGISTRY.md` | `e5bd0c8904ca74104ab561d64fb4d624278a26d231ee079aa4c84183de95e3a4` |
| `STAGE-0-FINAL-VERDICT.md` | `5c6b5da3bd0e6aceab559d67654e510d9b35e91a3d0632e767f05e2bce1cb594` |
| `STAGE-0-USAGE-PASS1.json` | `fad2f86b07b102e159b68a40e13a13832b9e65c88edb1250fa75b7e1cf7ebe09` |
| `STAGE-0-USAGE-PASS2.json` | `22634adccdbb28ace6e9395752584ca970dfa200e02ab1ec697e0a0cb30e8787` |
| `STAGE-0-USAGE-PASS1-3-CUMULATIVE.json` | `7de15baf48b215f138efeffc09568660d47909f6617c75ab03a3a1ca3489f862` |

## Token accounting (из `opencode session export`, не оценка)

| проход | модель | cost | input | output | cache read | cache write |
|---|---|---|---|---|---|---|
| PASS 1 · 001 | qwen4-max | 0 | 69 | 10 955 | 328 622 | 58 021 |
| PASS 2 · 002 | qwen4-max | 0 | 216 | 32 258 | 3 279 876 | 159 864 |
| PASS 1+3 · 001 (кумулятив) | qwen4-max | 0 | 159 | 25 023 | 1 375 020 | 157 648 |

Per-message разбивка провайдером не отдаётся → разделение PASS 3 внутри сессии 001 — **NOT-VERIFIABLE**; арифметическая дельта — только INFERENCE. Cost 0 = подписка OpenCode Go, не «бесплатно».

## Воспроизведение проверки SHA

```bash
cd team-m/reports/stage-0-2026-12-14
sha256sum STAGE-0-*.md STAGE-0-*.json
```

## Статус

- 009: **НЕ ЗАПУСКАЛСЯ** (Stage 0: STRICT NO-CALL).
- Browser QA: не запускался в этом прогоне.
- Следующий шаг: решение CEO/OWNER по `STAGE-0-FINAL-VERDICT.md`; Astra — только по отдельному OWNER GO.
