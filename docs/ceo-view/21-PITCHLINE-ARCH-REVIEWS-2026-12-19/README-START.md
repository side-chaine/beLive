# 21 · ARCHITECTURE REVIEWS · G1 PASS → C/A decision package · 2026-12-19

**Для:** CEO (review), OWNER (решения). **Собрал:** 702_1. **Статус:** design/review only; запусков, разметки, правок кода нет.

## Читать по порядку
1. `702_1-CEO-FULL-BRIEF-2026-12-19.md` — полный бриф: что пришло, что проверено, расхождения, открытые решения, порядок.
2. `GWEN2-V4-01..04` — протокол EXP-03R v4 от Гвен_2 (дизайн, токены/утечки, eligibility, артефакты/статистика).
3. `C2-REDTEAM-EXP03R-V4-EXP01C-2026-12-19.md` + `-DATA.json` — независимый red-team Центр_2 (24 находки, 3 CRITICAL / 5 HIGH).
4. `007-CHAIN-STAGE1..4` + `007-CHAIN-DATA.json` + `007-CHAIN-LATEST.txt` — цепочка 001→002→001→009 (PASS WITH CONDITIONS; EXP-03R v4 и EXP-01c DEFERRED).

## Ключевые развилки для CEO
- **Расхождение 702_1 ↔ 009:** формулировка «91/113 не в notes / не рисуются» из addendum `4d9ef964…` не подтверждена; 009 даёт 67/113 в notes, 702_1 naive-join — 45/113. Нужно замороженное join-определение (C6) и исправление addendum.
- **Конфликт длительности:** Гвен v4 = 3.000 с / 132300 сэмплов; 007 C2 = re-render 137→3.200 с. Требуется единое решение CEO до prereg.
- **4 решения Гвен:** hard-negatives 6/24; `perceived_shift`; canon-miss probes; общая громкость.
- **Редакция v4.1:** артефакты рендера в каноническом тексте — чистить до заморозки prereg (SHA новые).
- **Стат-рамка Центра:** 53 кластера, 24 контроля baseline, запрет precision/FPR<5 %/per-track/p-values.
- **OWNER:** GO, рейтер, бюджет сессий, custody/reveal — без этого NO-GO.

## Чего в пакете НЕТ
- sealed mapping, seed, реальный token→event mapping (у 006/007, не у OWNER и не в открытых пакетах).
- Кода/правок/запусков: `src/` porcelain 88.

— 702_1 · 2026-12-19
