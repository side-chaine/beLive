# 12 · HELD-OUT COMMITMENT · план процедуры · 2026-12-17

**Что это.** План процедуры held-out commitment для QG F1 (Level 3, §7.3 QG v0.2.3; закрытый экзамен Q3) — выпущен 702_1 17.12 ~13:55 по OWNER GO на этап «held-out commitment → QG validation».
**Статус: PLAN ONLY · NOT A RUN · NOT A PASS.** Измерений/прослушивания/прогонов на held-out **не было** — только метаданные файлов и SHA-256. Код/Git/runtime/пороги/golden #1/rev 3.4 не тронуты. Измерения не начинаются до зафиксированного commitment и отдельного GO OWNER на прогон.

**Файл:** `702_1-HELD-OUT-COMMITMENT-PLAN-2026-12-17.md` — SHA `115f56e1c2d1c8e06e5057532820498c7a0da546c43acde2ca56324c4689fc41` (119 стр., 22 418 B).

## Пул кандидатов (5 неиспользованных треков из `C:\Users\nikit\Desktop\Референсы\`; только метаданные/SHA)
| Код | Трек | Длит. | mp3 SHA-256 | MIDI SHA-256 |
|---|---|---:|---|---|
| CRA | Linkin Park — Crawling | 209.000 с | `4d7e63df…` | `d0142094…` |
| OSC | Linkin Park — One Step Closer | 155.693 с | `6a3535f8…` | `1b38cc4e…` |
| PAP | Linkin Park — Papercut | 185.533 с | `b00bc577…` | `6ce84038…` |
| POA | Linkin Park — Points of Authority | 200.267 с | `2a3371bd…` | `177da5ee…` |
| WYU | Linkin Park — With You | 203.240 с | `484b665d…` | `1e74be09…` |

5 треков / 38 163 024 Б / 953.73 с; пересечения с A (FTI/ITE/BTH/Unforgiven II) и CTRL/REG/baseline по трекам нет (guard ±0.25с — при выборе/verify). OneDrive `Linkin Park` — рабочий корпус Q3 (не анализировался; Runaway.mp3 — только опция «вне Референсы/вне LP»).

## Commitment-процедура S1–S7 (кратко)
1. pool manifest; 2. **SHA-256 commitment в repo + `docs/ceo-view` до прогона**; 3. **CEO выбирает k**: ≥2 трека / ≥3 непересекающихся сегмента / ≥5000 paired voiced frames (≥1000 на сегмент); 4. freeze конфигурации (config freeze manifest); 5. **отдельный GO OWNER** на excerpt PCM (вне golden #1); 6. один прогон; 7. reveal + verify SHA → отчёт. **Перевыбор запрещён; пересечение → INCONCLUSIVE.**
- Дословные §7.3/R6 — в плане; reference/pipeline/пороги фиксируются до прогона.
- Метрики: N треков/сегментов/paired voiced frames, octave-like, sustained n≥3 observed vs expected ≥20; **пороги §4 — DRAFT**; INCONCLUSIVE при <5000 / <3 сегмента / <2 трека / пересечении.

## Вопросы (ждут решений; **ответы нужны — новых GO у CEO нет**)
- **Q1 (OWNER):** подтвердить пул 5 треков (Crawling, One Step Closer, Papercut, Points of Authority, With You) и что они **не использовались в baseline/тюнинге**; или выбрать «вне LP» (OWNER предоставляет трек/срез).
- **Q2 (CEO):** k и правило сегментов (≥2 трека, ≥3 непересекающихся сегмента; предложение — целые треки или равные трети по duration-метаданным, без анализа контента).
- **Q3 (CEO/OWNER):** reference для held-out — MIDI / второй трекер / pYIN comparator / OWNER-адъюдикация (вторично).
- **Q4 (CEO/OWNER):** pipeline — F1 runtime R1+R0 / offline R+L / оба раздельно.
- **Q5 (OWNER):** отдельный GO на excerpt-проход (PCM вне golden #1) и прогон.
- **Q6 (CEO):** подтвердить, что пороги §4 остаются DRAFT и вердикт held-out — PASS/FAIL/INCONCLUSIVE по ним (не gate до review).

## Рекомендации 007 для CEO (не решения; для ответа на Q2/Q3/Q4/Q6)
- **Q3 reference:** MIDI — основной; pYIN — только comparator (comparator-only); OWNER-адъюдикация — вторично.
- **Q4 pipeline:** F1 runtime R1+R0 — primary; offline R/L — раздельной таблицей, не смешивать.
- **Q2 k:** ≥3 трека **или** ≥3 сегмента × ≥1000 paired voiced frames из ≥2 треков.
- **Q6:** пороги §4 **DRAFT — не менять**; вердикт по ним PASS/FAIL/INCONCLUSIVE, не gate.
- **Позиция 702_1:** PLAN READY; требует решений Q1–Q6; pool manifest + commitment SHA — после подтверждения пула (Q1); измерения не начинаются до commitment и отдельного GO OWNER.

## Остальные статусы (без изменений)
A-корпус — ACCEPT · CONFIRMED WITH 1 FINDING (порог A MET; Level 2 PASS — NOT ACCEPTED; ADJ-45 NEEDS_REVIEW — за OWNER; schema v1.1 + clarification приняты); S — SYN PASS 9 / FAIL 3; F1 runtime — CONFIRMED + CEO ACCEPT (draft FAIL 11 PASS/1 FAIL SYN-08); QG v0.2.3 — DRAFT/DESIGN INPUT; RESEARCH-цепочка 001→002→001→009 идёт параллельно (read-only дизайн).
