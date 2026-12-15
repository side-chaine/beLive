# PHASE 3a · RUNNER (006) · STOP REPORT — TREE-ID mismatch (§6.3)

**2026-12-15 08:35 MSK** · runner=006 · read-only checks; parity НЕ запускался.

## stop_reason
**§6 TREE-ID STOP, п.3:** «TREE-ID изменился между producer и runner (или во время прогона) → STOP».

- golden.producer.treeId.head = `334538dae2347b649ee4e947a2b45f2fd31686d4` (съём golden ~05:18 MSK)
- runner.treeId.head (сейчас, 08:35) = `d954067a71b578883319cc91bfb8afba2a31f83d`
- Причина: коммит `_h: снимок 2026-12-15 · 007/Пич_о · Phase 3a OWNER GO + golden (F1-F3 PASS) + contract rev3.3 · снимок 334538d→handoff` (2026-12-15 08:31:17 +0300) — изменён **только** `team-m/HANDOFFS/HANDOFF-CURRENT.md` (1 file, +84/−52).

## Что проверено (факты)
| Пункт | Golden (producer) | Runner (сейчас) | Вердикт |
|---|---|---|---|
| HEAD | 334538d… | d954067… | **DIFF → STOP** |
| DIRTY (`git status --short \| wc -l`) | 455 | 455 | SAME |
| SHA 11 модулей (§2.2) | (список golden) | все 11 совпали байт-в-байт (sha256) | SAME |
| diff коммита d954067 | — | только HANDOFF-CURRENT.md | документ |

Совпавшие модули (sha256 начала): useLivePitchFeed c8777aec / upcoming-notes ec4e4f90 / yin-core 1382fa64 /
createPitchEngine 5942f0f2 / PitchEngineV2Adapter 7957719a / pitch-core-v2 21dfd660 / config 2723a912 /
PitchVizBridge 5d242130 / pitch-engine 758eb653 / reference-line-feed 28dfbf2c / reference-line 55947703.

## Чего НЕ сделано
- Parity R/C/L, детерминизм, мутанты M1–M4, held-out — **НЕ запускались** (STOP до выполнения).
- Golden не изменялся; артефакты не удалялись.

## Нужно решение (OWNER/CEO)
1) **Waiver-аддендум к §6:** при неизменных 11 module SHA и неизменном DIRTY HEAD-коммит, меняющий только
   документацию (`team-m/HANDOFFS/*`), не считать изменением TREE-ID → runner стартует на d954067 (модули те же).
2) либо **пере-выпуск golden** на текущем HEAD d954067 (producer 007 повторяет съём) → новый treeId.
3) либо иное указание OWNER.

Продолжение — только по решению; до него runner стоит. **OWNER GO (01:18) покрывает Phase 3a, но §6 STOP —
контрактное условие; «дорисовывать» не буду.**

— 006, 2026-12-15

---

## Дополнение 08:40 — обновлённый пакет от 007 (0830), целостность OK
- `golden-04-offline-v2.json` теперь `0417a74fb6922811c21e9db432eaca5bfd8f141fae3df6452c26a67b040244fd`
  (добавлены `input.excerptMap.sliceSha256` / `sliceByteLength`, META); слои не менялись.
- `sha256sum -c SHA256SUMS.txt` → все 9 файлов OK (R/C/L/stats/pcm/envelope/META/GOLDEN-REPORT/VALIDATION-REPORT).
- ZIP `phase3a-golden-2026-12-15.zip` 12 442 190 B sha `4bf4117ba4fc2847c0011f45ed4b8df0408ba53d93b3bf0814e81bf26f3b27a5` — совпал.
- TREE-ID в META по-прежнему HEAD 334538d → **STOP §6.3 в силе**, parity не запускался.

## Дополнение 08:55 — HEAD дрейфует doc-коммитами (3 шт. после golden)
- 334538d → d954067 → 91c52c2 → e0476d6 (08:53:56). Все три — `_h: снимок` (007), суммарный diff 334538d..e0476d6:
  **только** `team-m/HANDOFFS/HANDOFF-CURRENT.md` (63 вставки / 45 удалений), 1 файл.
- Module SHA: 11/11 совпали с golden; DIRTY 455.
- Следствие: строгий HEAD-компаратор §6.3 будет ломаться на каждом `_h`-коммите, пока 007 делает handoff-снимки.
  Вариант «пере-выпуск golden» протухнет при следующем `_h`, если не зафиксировать HEAD или не ввести waiver.

## 09:00 — WAIVER OWNER получен → runner выполнен
OWNER: «если это по нашему плану с 007 и seo то GOOO ! ! !» → waiver: doc-only `_h` HEAD drift ≠ TREE-ID change
при moduleBad=0 (11/11) и DIRTY 455. Runner выполнен; см. `RUNNER-REPORT-2026-12-15.md` и `runner-result.json`.
Итог: P0 PASS (waiver), P1 R FAIL (5×midiF 1 ULP, ε=0), P1 C PASS, P2 PASS, P3 PASS (детерминизм+мутанты M1–M4),
Phase 3a = FAIL строго ε=0 → нужен CEO-вердикт по ε_midiF=7.105e-15 (+ калибровка 2×2) или Chrome-runner.
