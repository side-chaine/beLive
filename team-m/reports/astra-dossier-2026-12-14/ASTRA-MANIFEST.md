# ASTRA MANIFEST · 2026-12-14

**Дата сборки:** 2026-12-14 (UTC-снимок сборки)
**Repo:** `side-chaine/beLive` · `/home/nikit/projects/beLive`
**Branch:** `pitch-solutions-2026-12-10`
**HEAD:** `b2c77fcd0c4a9ee40034f5f38cf47921d8860401`
**DIRTY на момент сборки:** 453 записи `git status --porcelain` (незакоммиченные волны Pitch; Dossier их не меняет)
**Режим:** DOCUMENT ONLY / READ-ONLY · 009 не вызывался · Astra не тратилась

## 1. Артефакты и SHA-256

SHA посчитаны после окончательной сборки. Сам `ASTRA-MANIFEST.md` не может содержать собственный SHA (self-reference); его хэш фиксируется внешне при передаче.

| Артефакт | SHA-256 | Строк |
|---|---|---:|
| `ASTRA-DOSSIER.md` | `c23128abb994fae37082d8d28cd9a4fc215ec480c434ef47a4d880a6d11700b9` | 333 |
| `ASTRA-QUESTIONS.md` | `cd2ba15dcbdf10f8049e6d3c01a5fc8b76147a45dc2a372f3fd791e2065ce44a` | 55 |
| `PRIMARY-SOURCES/pitchviz.ts` | `60143857cffcf5739c8970e3b5a160402d60bb2ddf35301c13fe2de6332ca9bf` | 372 |
| `PRIMARY-SOURCES/pcm-capture.processor.js` | `7d5a0117c20ab9422a101258d8d54cef9bb16fbc9528a9acebc6287c01dff8ef` | 47 |
| `PRIMARY-SOURCES/yin-processor.js` | `1dbafde1d2306886dbac0f282b67d28e51b2317001c9b2024db297702208f0be` | 222 |
| `PRIMARY-SOURCES/CONFIG-CALCULATION.md` | `ed4e48cb09d9a5eff54d3d57d573c4832fc769d7d7f85dab16ea72ed7ab3cf5e` | 68 |
| `702_1-VERIFICATION.md` | `0bc9b780488b035522c96486f40b1cf6114509b08a1f6ed3169de15392f80a91` | 254 |

Проверка: `cd team-m/reports/astra-dossier-2026-12-14 && sha256sum ASTRA-DOSSIER.md ASTRA-QUESTIONS.md PRIMARY-SOURCES/*`.

## 2. Целостность PRIMARY-SOURCES (обязательная проверка)

| Файл | Original SHA-256 | Copy SHA-256 | Original lines | Copy lines | Result |
|---|---|---|---:|---:|---|
| `src/sandbox702/pitch/pitchviz.ts` | `60143857cffcf5739c8970e3b5a160402d60bb2ddf35301c13fe2de6332ca9bf` | `60143857cffcf5739c8970e3b5a160402d60bb2ddf35301c13fe2de6332ca9bf` | 372 | 372 | **PASS** |
| `src/sandbox702/pitch/pcm-capture.processor.js` | `7d5a0117c20ab9422a101258d8d54cef9bb16fbc9528a9acebc6287c01dff8ef` | `7d5a0117c20ab9422a101258d8d54cef9bb16fbc9528a9acebc6287c01dff8ef` | 47 | 47 | **PASS** |
| `src/audio/pitch/yin-processor.js` | `1dbafde1d2306886dbac0f282b67d28e51b2317001c9b2024db297702208f0be` | `1dbafde1d2306886dbac0f282b67d28e51b2317001c9b2024db297702208f0be` | 222 | 222 | **PASS** |

Копии — полные файлы, без вырезок и пересказов. Несовпадений нет.

## 3. Provenance-легенда

`[001-A1]` `[001-A2]` `[002-A1]` `[002-A2]` `[702_1-VERIFIED]` `[STATIC-CODE-EVIDENCE]` `[RUNTIME-NOT-VERIFIED]` `[EXTERNAL-SPECIFICATION]`; неизвестное происхождение — `PROVENANCE-NOT-ESTABLISHED`.
Внешняя спецификация не доказывает поведение нашего приложения. 001 и 002 работали на одной модели Qwen4 Max: их совпадение не является независимым модельным подтверждением.

## 4. Ограничения доказательств

- Всё статично: runtime-подтверждений findings нет. [RUNTIME-NOT-VERIFIED]
- F1 accuracy и performance не измерялись.
- PROD timestamp: NOT-DETERMINABLE по имеющимся материалам.
- Причинность видимых скачков PitchLine: NOT-PROVEN.
- Величина epoch-сдвига не измерена.
- Внутренности `toFrame`/`publish` в A2 не проверялись (были вне whitelist).

## 5. Browser QA

```text
PASS: 3 · FAIL: 0 · NOT-REACHABLE: 9
```
Источник: `team-m/reports/PITCH-BROWSER-QA-2026-12-14.md`. Отсутствие FAIL не доказывает исправность.

## 6. Использованные исходные отчёты

- `team-m/reports/stage-0-2026-12-14/STAGE-0-EVIDENCE-PACKET.md` (`a03078e8…`)
- `STAGE-0-001-INITIAL.md` (`285655d3…`)
- `STAGE-0-002-ADVERSARIAL.md` (`d2cf7cd0…`)
- `STAGE-0-001-RESPONSE.md` (`3902c519…`)
- `STAGE-0-CLAIM-REGISTER.md` (`cdb5b6c1…`)
- `STAGE-0-FINDINGS-REGISTRY.md` (`e5bd0c89…`)
- `STAGE-0-FINAL-VERDICT.md` (`5c6b5da3…`)
- `a2/A2-EVIDENCE-AUDIT.md` (`41f13f7b…`)
- `a2/A2-CLAIM-STATUS-MOVEMENT.md` (`737ad255…`)
- `a2/A2-002-CHALLENGE.md` (`578b241a…`)
- `702_1-VERIFICATION.md` — копия `702_1-CEO-BRIEFING-A1-A2-DOSSIER-2026-12-14.md` без правок (`0bc9b780…`, 254 строки); включена в Dossier по запросу OWNER, в `ASTRA-DOSSIER.md` не встраивалась.
- `STAGE-0-USAGE-PASS1.json` · `PASS2.json` · `PASS1-3-CUMULATIVE.json` · `a2/A2-USAGE.json` · `a2/A2-002-USAGE.json`

## 7. Подтверждение неизменности оригиналов

SHA всех перечисленных A1/A2/002-артефактов пересчитаны при сборке Dossier и совпадали с ранее зафиксированными значениями. Оригиналы не перезаписывались. Код, конфигурация, permissions, промпты и frozen-зоны не менялись.

## 8. Статус

**DOSSIER COMPLETE** (ожидает проверки OWNER и отдельного разрешения на Этап 2 · PRE-LAUNCH AUDIT).
