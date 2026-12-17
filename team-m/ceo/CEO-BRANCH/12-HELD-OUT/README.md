# 12 · HELD-OUT COMMITMENT · 2026-12-17 (S1 DONE — commitment SHA зафиксирован; PLAN ONLY)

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

## Вопросы — **[SUPERSEDED 17.12 15:10: Q2–Q6 DECIDED (CEO REPLY 10), Q1/Q5 закрыты OWNER GO; актуальное — раздел «Q2–Q6 DECIDED» ниже]**. История:
- ~~Q1 (OWNER):~~ подтвердить пул 5 треков (Crawling, One Step Closer, Papercut, Points of Authority, With You) и что они **не использовались в baseline/тюнинге**; или выбрать «вне LP» (OWNER предоставляет трек/срез).
- ~~Q2 (CEO):~~ k и правило сегментов (≥2 трека, ≥3 непересекающихся сегмента; предложение — целые треки или равные трети по duration-метаданным, без анализа контента).
- ~~Q3 (CEO/OWNER):~~ reference для held-out — MIDI / второй трекер / pYIN comparator / OWNER-адъюдикация (вторично).
- ~~Q4 (CEO/OWNER):~~ pipeline — F1 runtime R1+R0 / offline R+L / оба раздельно.
- ~~Q5 (OWNER):~~ отдельный GO на excerpt-проход (PCM вне golden #1) и прогон.
- ~~Q6 (CEO):~~ подтвердить, что пороги §4 остаются DRAFT и вердикт held-out — PASS/FAIL/INCONCLUSIVE по ним (не gate до review).

## Рекомендации 007 для CEO (не решения; для ответа на Q2/Q3/Q4/Q6)
- **Q3 reference:** MIDI — основной; pYIN — только comparator (comparator-only); OWNER-адъюдикация — вторично.
- **Q4 pipeline:** F1 runtime R1+R0 — primary; offline R/L — раздельной таблицей, не смешивать.
- **Q2 k:** ≥3 трека **или** ≥3 сегмента × ≥1000 paired voiced frames из ≥2 треков.
- **Q6:** пороги §4 **DRAFT — не менять**; вердикт по ним PASS/FAIL/INCONCLUSIVE, не gate.
- **Позиция 702_1 (история):** PLAN READY; pool manifest + commitment SHA выпущены (S1 DONE `80579b06…`).

## Остальные статусы (без изменений)
A-корпус — ACCEPT · CONFIRMED WITH 1 FINDING (порог A MET; Level 2 PASS — NOT ACCEPTED; ADJ-45 NEEDS_REVIEW — за OWNER; schema v1.1 + clarification приняты); S — SYN PASS 9 / FAIL 3; F1 runtime — CONFIRMED + CEO ACCEPT (draft FAIL 11 PASS/1 FAIL SYN-08); QG v0.2.3 — DRAFT/DESIGN INPUT; RESEARCH-цепочка 001→002→001→009 идёт параллельно (read-only дизайн).

## S1 DONE — commitment SHA зафиксирован (17.12 14:38)
- **`HELD-POOL-2026-12-17.json`** — SHA `80579b060db284ac4ac0e9a1ab2cb975b23e1721ee4b90565f670b9bf0b57c07` (5 117 Б; pool_id `HELD-POOL-2026-12-17`; created_at 2026-12-17T14:38:00+03:00; 5 треков CRA/OSC/PAP/POA/WYU с mp3/MIDI SHA; `in_A:false`; total 5 / 38 163 024 Б / 953.733333 с; exclusions_note; canonicalization) — **это commitment SHA** (фиксируется в CEO-view ДО прогона).
- **`702_1-HELD-OUT-COMMITMENT-2026-12-17.md`** — SHA `a592e8a57066776b873420e8683af195177a2e8e36f7a76a057c9ef8617259d4` (64 стр.).
- **Статус:** **S1 DONE · PLAN ONLY (измерений не было); S2–S3 PENDING; S4 — GO Q5 дан (исполнение после S2/S3); S5–S7 NOT STARTED.** Пул 5 треков (SHA перепроверены); A/CTRL/REG/baseline и OneDrive/Runaway исключены; пересечений по трекам нет. TREE `c83c4eeb`/465/82 (внешний `_h` 14:14, src не тронут).
- **OWNER Q1/Q5 — закрыты GO** (пул подтверждён; GO на excerpt-проход дан, исполнение после S2/S3).
- **Ждут решений CEO (перед freeze/прогоном):** **Q2** — k=3 трека из пула (сегменты = целые треки; ≥5000 paired voiced frames / ≥3 сегмента × ≥1000 / ≥2 трека — проверка после прогона; недобор → INCONCLUSIVE); **Q3** — reference = MIDI основной + pYIN comparator-only; **Q4** — pipeline = F1 runtime R1+R0 primary + offline R/L отдельно; **Q6** — пороги §4 остаются DRAFT (не менять). Рекомендации 007 совпадают с предложением 702_1.
- **Порядок:** ответы CEO → freeze конфигурации → отдельное подтверждение готовности → один прогон (006) → reveal+verify SHA → отчёт. Перевыбор запрещён; пересечение → INCONCLUSIVE. **Новых GO у CEO нет** (нужны ответы Q2/Q3/Q4/Q6).

## Файлы папки
- `702_1-HELD-OUT-COMMITMENT-PLAN-2026-12-17.md` (`115f56e1…`, 119 стр.) — план S1–S7.
- `HELD-POOL-2026-12-17.json` (`80579b06…`) — commitment SHA (pool).
- `702_1-HELD-OUT-COMMITMENT-2026-12-17.md` (`a592e8a5…`, 64 стр.) — S1 отчёт/манифест.
- `README.md` — этот файл.

## Q2–Q6 DECIDED (CEO REPLY-10, 17.12 ~15:00; `2edb6821…`) — обновлено 17.12 15:10
- **Q2 — k и сегменты:** **k=5, весь зафиксированный пул** (CRA, OSC, PAP, POA, WYU); каждый **целый трек = один сегмент**; никакого выбора фрагментов. После единственного прогона: ≥5000 paired voiced frames, ≥1000 минимум в ≥3 сегментах, ≥2 трека — иначе **INCONCLUSIVE**; никаких resegmentation/замен.
- **Q3 — reference:** **MIDI (MORNINGDAW_MIDI) основной reference**; pYIN — только comparator; OWNER-адъюдикация — дополнительно; MIDI — операционный эталон, не автоматически абсолютная истина (отдельно показать alignment problems / ambiguous notes / MIDI omissions; не путать ошибку MIDI с ошибкой детектора).
- **Q4 — pipeline:** **F1 runtime R1 primary** (Chrome `ensureF1Source`); R0 — контроль на том же raw; R0/R1 идентичные PCM с зафиксированным SHA; offline R/L — отдельная описательная таблица; никакого объединения offline-S и F1RT; сохранять отдельно SHA исходных и served-модулей + конфигурацию + `F1_ALGORITHM_VERSION`.
- **Q6 — пороги:** **§4 остаётся DRAFT, пороги не менять**; результат held-out — только проектный PASS/FAIL/INCONCLUSIVE по §4, **не gate и не Level 2 PASS**.
- **Стратегия:** held-out — **экзамен для версии после research**: 1) E2-SYN+E7 (в работе); 2) при необходимости E3/E5 — после отдельного решения OWNER; 3) при рычаге — отдельный OWNER GO на реализацию; 4) полный регресс-гейт + фиксация версии и SHA; 5) S3 freeze; 6) один held-out прогон на зафиксированной версии. Если research не даёт разрешённых изменений — экзаменуется текущая версия. После раскрытия held-out — никаких исправлений/повторного экзамена на этом пуле.
- **S1 commitment неизменен:** `80579b06…`. **S3 freeze и прогон — PENDING** (после research/регресс-гейта). **OPEN (OWNER):** объём A-выборки E3/E5 (10–15 окон vs 30).
