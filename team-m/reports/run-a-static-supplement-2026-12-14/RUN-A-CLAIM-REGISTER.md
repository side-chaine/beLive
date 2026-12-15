# RUN A · CLAIM REGISTER · 2026-12-14

**Правило:** все существенные утверждения трёх проходов Run A с итогом после PASS 3. Тексты — в `RUN-A-001-INITIAL.md`, `RUN-A-002-ADVERSARIAL.md`, `RUN-A-001-RECONCILIATION.md`.
**Легенда итога:** CONFIRMED · NOT-DETERMINABLE · RUNTIME-REQUIRED · HYPOTHESIS. `REJECTED` среди исходных утверждений нет (0).
**Модели:** 001 и 002 = `opencode-go/qwen4-max`. Совпадение не является независимым модельным подтверждением.

## A. PASS 1 · 001 (22)

| ID | Тема | Итог после PASS 3 |
|---|---|---|
| A1.1 | Mic-V2 timestamp = content-center штампа (ctx samples) | CONFIRMED (≡ R2-01) |
| A1.2 | Vocal-V2 timestamp = perf-fallback | CONFIRMED механизм (RC-01), величина RUNTIME-REQUIRED |
| A1.3 | Canvas читает tContent/meta.sr; bridge конвертирует | CONFIRMED (≡ R2-04) |
| A1.4 | perf-метка попадает в ctx-якорную карту | INFERENCE · NOT-DETERMINABLE (величина) |
| A2.1 | Реестр преобразований (9) | CONFIRMED по whitelist |
| A2.2 | perf→ctx конверсии в whitelist нет | CONFIRMED (scoped) — RC-10 |
| A3.1 | Компоненты latency и точки применения | CONFIRMED (формула); применение NOT-DETERMINABLE |
| A3.2 | Двойной commit в lookup | HYPOTHESIS · NOT-DETERMINABLE (RC-13) |
| A3.3 | Единый latencySec применяется к ref | INFERENCE · NOT-DETERMINABLE; DEV-only по 002 |
| A3.4 | Взаимоисключающие ветви | CONFIRMED |
| A4.1 | Приоритет источников reference | CONFIRMED (≡ R2-12) |
| A5.1 | Соответствие f0↔timestamp после Viterbi | NOT-DETERMINABLE (RC-14) |
| A5.2 | Медиана не гарантирует сохранение времени | NOT-DETERMINABLE (RC-14) |
| A6.1 | `retarget` не сбрасывает `_core` | CONFIRMED (отсутствие reset); эффект HYPOTHESIS |
| A6.2 | Legacy `retarget` не сбрасывает `_detector` | CONFIRMED |
| A6.3 | Reanchor без чистки буферов; фильтр generation | CONFIRMED |
| A7.1 | Единственный технический writer — pitchVizPublish | CONFIRMED |
| A7.2 | `publishVoice` мимо валидации | CONFIRMED (латентно) |
| A7.3 | Владелец показа: feed; presentation — Canvas prop | CONFIRMED |
| A8.1 | Что вызывает store по валидации | CONFIRMED |
| A8.2 | Тело validatePublish (sr↔clockMap, voice) | NOT-DETERMINABLE (RC-16) |
| A9.1 | 162.540 мс арифметически воспроизводится | CONFIRMED (арифметика); атрибуция NOT-DETERMINABLE |

## B. PASS 2 · 002 (23)

| ID | Тема | Итог после PASS 3 |
|---|---|---|
| R2-01 | Mic-V2 timestamp ctx | CONFIRMED |
| R2-02 | Vocal-V2 perf vs ctx (удар 1) | CONFIRMED механизм · RUNTIME-REQUIRED величинa |
| R2-03 | no_pitch без timestamp → инверсия → отказ публикации (удар 2) | CONFIRMED механизм · RUNTIME-REQUIRED эффект · принят без оговорок (RC-02) |
| R2-04 | Canvas: tContent/sr, курсор X(now) | CONFIRMED |
| R2-05 | PROD V1: timestamp=ctx, latency=0 | CONFIRMED; yin-семантика REQUEST |
| R2-06 | Реестр преобразований (12) | CONFIRMED кроме п.6 (ctx→transport) NOT-DETERMINABLE |
| R2-07 | perf→ctx в whitelist нет | CONFIRMED (scoped) |
| R2-08 | Компоненты latency, performer не вычитается | CONFIRMED |
| R2-09 | Нет двойного commit в display по конструкции; кратность применения | CONFIRMED (формула) · NOT-DETERMINABLE (применение) |
| R2-10 | Двойной commit в lookup (удар 3) | HYPOTHESIS · RUNTIME-REQUIRED (не добит) |
| R2-11 | Один liveMap на ref и voice | CONFIRMED (механизм) · NOT-DETERMINABLE (эффект) |
| R2-12 | Три места приоритета reference; meta наследует stemSha | CONFIRMED |
| R2-13 | Список источников неполон (TON/stem/mic) | CONFIRMED |
| R2-14 | Соответствие f0↔timestamp после медиан | NOT-DETERMINABLE |
| R2-15 | Pause → рассинхрон штампа (удар 4) | INFERENCE · RUNTIME-REQUIRED; усилен (RC-08: постоянный сдвиг) |
| R2-16 | `retarget` без reset | CONFIRMED (факт) · эффект HYPOTHESIS |
| R2-17 | Generation-контур и две дыры | CONFIRMED |
| R2-18 | `publishVoice` без валидации | CONFIRMED (латентно) |
| R2-19 | Tick feed без bridgeOwns (удар 5) | CONFIRMED (гард отсутствует) · RUNTIME-REQUIRED (эффект); stem-ветвь усилена (RC-06) |
| R2-20 | Presentation выбирается дважды | CONFIRMED (by design noted) |
| R2-21 | Тело validatePublish | NOT-DETERMINABLE в обе стороны |
| R2-22 | setData мимо стора/валидатора | CONFIRMED (структурно) |
| R2-23 | Арифметика 162.540 | CONFIRMED (арифметика); атрибуция NOT-DETERMINABLE |

## C. PASS 3 · 001 (18)

| ID | Тема | Итог |
|---|---|---|
| RC-01 | Принят R2-02 | ПРИНЯТО |
| RC-02 | Принят R2-03 (пропущен в PASS 1) | ПРИНЯТО · сильнейшая находка |
| RC-03 | Принят R2-05 | ПРИНЯТО |
| RC-04 | Принят R2-12 (meta наследует stemSha) | ПРИНЯТО |
| RC-05 | Принят R2-17б (cleanup не чистит стор) | ПРИНЯТО |
| RC-06 | Принят R2-19 + stem-ветвь | ПРИНЯТО/УСИЛЕНО |
| RC-07 | Принят R2-22 | ПРИНЯТО |
| RC-08 | Принят R2-15 с усилением (постоянный сдвиг D·H/sr) | ПРИНЯТО/УСИЛЕНО |
| RC-09 | Совпадающие клеймы | ПРИНЯТО |
| RC-10 | A2.2 выжил (scoped) | ЗАЩИЩЕНО |
| RC-11 | Кратность display: конструкция держится, применение нет | ЗАЩИЩЕНО |
| RC-12 | Арифметика A9 двумя разложениями | ЗАЩИЩЕНО |
| RC-13 | Кратность latency в display/lookup | НЕ РЕШЕНО |
| RC-14 | f0↔timestamp после Viterbi/медиан | НЕ РЕШЕНО |
| RC-15 | Эффекты ударов 1/2/4/5 | RUNTIME-REQUIRED |
| RC-16 | Тело validatePublish | НЕ РЕШЕНО |
| RC-17 | Подтверждение Q-A9 | ПРИНЯТО |
| RC-18 | Расширение whitelist — рекомендация | РЕКОМЕНДАЦИЯ (не решение) |

## D. Сводка

- Записей: **63** (22 + 23 + 18).
- CONFIRMED: **34** · NOT-DETERMINABLE: **9** · RUNTIME-REQUIRED/HYPOTHESIS: **7** · ПРИНЯТО/ЗАЩИЩЕНО/УСИЛЕНО: **13**.
- REJECTED: **0**.
- Ни один файл вне whitelist не открывался; расширение whitelist не давалось.
- Модельная независимость не заявляется: 001 и 002 на одной модели.
