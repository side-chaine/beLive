# EXP-03R v4 · СПЕКИ АРТЕФАКТОВ + СТАТИСТИКА
Автор: Гвен_2 · DESIGN ONLY · 2026-12-19
Внимание: реальные значения mapping НЕ публикуются. Ниже — схемы и алгоритм; генерирует 006, хранит 007.

## 1. BLIND-SHEET v4 (публичный, для OWNER)
Только три поля + служебное:
{ "schema":"exp03r-blind-sheet-v4", "alg":"alg-v1", "commitment":"<sha256>",
  "n_total":137, "n_main":127, "n_final":25,
  "sessions":[{"session_id":1,"rows":[{"order":1,"token":"7Q4M","file":"v4/stereo/clip_7Q4M.wav"}, ...]}, ...],
  "final_session":{"session_id":8,"min_gap_hours":24,"rows":[...25...]} }
Запрещено: track, event_id, series, direction, AUX, frames, t0/t1, is_control, retest_of, seed.
Порядок = presentation_order; сессии — его непрерывные блоки. Токены финальной сессии не пересекаются с основными.

## 2. OWNER-FORM v4 (публичный, пустая форма)
Строка = один клип: token, order, session_id, file_stereo, file_mono, file_detL + поля разметки:
pass1_free_text, pitch_status, pitch_status_confidence, voice_role, voice_roles_set, voice_role_confidence, musical_event, musical_event_confidence, perceived_shift, line_join, line_join_confidence, evidence_note, owner_comment, recognition_note, playback_modes, device, spectrogram_used, loop_used, annotated_by, annotated_at, status=PENDING_OWNER.
КРИТИЧНО: в v3 annotation-table содержала track/direction/AUX в том же файле, что и форма. В v4 форма НЕ содержит ни одного sealed-поля.

## 3. SEALED v4 (только 007/CEO)
{ "schema":"exp03r-sealed-v4","alg":"alg-v1","commitment":"<sha256>","seed_encrypted_for":"007",
  "rows":[{ "token":"7Q4M","kind":"event|control","track":"...","event_id":"E13|null","series":"S5|null",
            "t0":0.0,"t1":3.0,"center":0.0,"frames":7,"direction":"up|down|null","source":"frame|note|segment|null",
            "run_midi":0.0,"ctx_prev":0.0,"ctx_next":0.0,"delta_semitones":0.0,"pc_delta":0.0,
            "morningdaw_aux":"note|ctx|gap|other|NOT_AVAILABLE",
            "orig_snippet_file":"...","rerender_variant_sha256":"...","v4_sha256":"...",
            "control_type":"easy|H1|H2|H3|null","eligibility":{"E1":true,...,"E10":true},
            "is_holdout":false,"is_retest_of":"<token>|null" }, ...162...] }
Bijection: 137 основных токенов ↔ 137 клипов (113 event + 24 control); 25 финальных токенов → 10 holdout + 15 retest_of.

## 4. Согласованность blind↔sealed (проверяет 007, без раскрытия)
C1 counts: blind main 127 + final 25 = 152 строки; уникальных клипов 137; event 113 / control 24.
C2 bijection: множество токенов blind ⊂ множество токенов sealed; |основные| = 137, пересечение с финальными = ∅.
C3 kind-баланс: ровно 24 control, 113 event; по 4 контроля на трек.
C4 holdout: 10 (8 event + 2 control), не в main-сессиях.
C5 retest: 15, все с is_retest_of ≠ null, ссылаются на токены main.
C6 SHA: каждый v4_sha256 в sealed совпадает с фактическим файлом и с публичным манифестом; T5 (не совпадает с исходниками) выполнен.
C7 commitment: SHA256("EXP03R-v4|alg-v1|"+seed) == опубликованному.
C8 после锁: раскрытие seed → регенерация alg-v1 → mapping побайтово совпадает с sealed.
Любой FAIL → STOP, FINDING.

## 5. Статистика
Единицы: наблюдение — клип; кластер — серия (53); обобщение — трек (n=6).
Определимые оценки:
- control_false_real_rate (строгий/широкий), Wilson 95%, только pooled 24 + counts по трекам.
- coverage / abstain_rate по каждому измерению и по клипу.
- retest: raw agreement + Cohen κ (weighted для ординальных) + prevalence + CI; MULTIPLE — per-label binary κ + Jaccard; κ<0.6 = FLAG о протоколе, не вердикт при n=15.
  Иллюстрация κ-парадокса [З]: 13/15 согласия при перекошенных маргиналах → κ≈0.42; сбалансированные 12/15 → κ≈0.60.
  Wilson [З]: 12/15 → [54.8%; 93.0%]; 13/15 → [62.1%; 96.3%].
- OWNER↔AUX κ на 91 — СОГЛАСИЕ, не точность (AUX = pseudo_reference).
- Within-series: 9 чистых смешанных серий = 57 AUX-пар (BTB S13 10, S14 2, S18 10, S20 1; Creep S3 8, S4 2, S5 9, S6 12; Isk S3 3) [З]; 11 смешанных = 60 пар. Пары, определённые OWNER-метками, — первичны; AUX-пары — вторичны/дескриптивны. Число OWNER-пар заранее неизвестно.
- Bootstrap по сериям (9–11 кластеров): мало кластеров → CI грубые; pooled CI не заявлять как инференцию; давать per-series и per-track таблицы + точные интервалы для долей.
Запреты: p-values/«significant»; подбор порогов/признаков по меткам; смена primary после данных; объединение OWNER/AUX/OCT в одну «истину».
Страты/ограничения в отчёте: 48/113 загрязнённых контекстов; 18 событий ≤2 кадров; 7 однокадровых; 51 ≤3 кадров; self-overlap детектора 1−0.5/N (N1=50%, N2=75%, N3=83%, N8=94%) [З]; длинные руны L>8 вне набора; 22 события без AUX.
Не определимо: precision/PPV/чувствительность против человеческой истины; предиктивная risk-coverage; обобщение за 6 треков.

## 6. QA входных данных (найдено при сверке)
Q1 GWEN2-04 §1 «Серий: 20» противоречит канону 53 (Hurt 6 + Lev 7 + BTB 20 + Creep 8 + Isk 3 + Hall 9) [З]. Исправить.
Q2 AUX-баланс подтверждён: 91 = 37 note + 44 ctx + 1 gap + 9 other; NOT_AVAILABLE 22 = Hurt 9 + Lev 13 [З].
Q3 frames-распределение подтверждено: 3→33, 4→22, 5→18, 2→11, 8→10, 6→7, 1→7, 7→5 = 113 [З].
Q4 gap-fill 600 = 594 unvoiced + 6 voiced, по трекам сходится [З].
Q5 G1 Hurt подтвердил мою гипотезу: frame.voiced 4986 (midi≠null) vs point.voiced 4415 (conf≥0.5) → 571 кадр в полосе depth∈(0.5,0.8). Две voiced-определённости реальны; в отчётах всегда указывать, какая используется.
