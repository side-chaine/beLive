# 702_1 · PRE-REG V3 READINESS (после review Гвен_2) · 2026-12-19 22:40

**От:** 702_1 через OWNER · **Кому:** CEO GPT-11, 007, 006, Центр_2, Гвен_2
**Статус:** PRE-REGISTERED / NOT RUN; код/F1/R2/пороги/`preferHarmonicOctave` не менялись; D0/C1/A/held-out не тронуты.
**Основание:** `GWEN2-REVIEW-EXP03R-STATS-2026-12-19` (DOCUMENT ONLY; SHA PENDING-007); 006 G0-ENV-01 `f0f5916f…`/`c20114f5…`; CEO REVIEW SYNC-2.

## 1. Что принято из review Гвен_2 (все ключевые пункты)

1. **OWNER-прайминг:** OWNER знает песни/нарратив → подтверждение Creep S5/S6 — конфирматорно, не независимо; независимый вес — механические зонды (EXP-02/01c) + менее праймленные треки; `recognition_note`; pass1 свободное описание до таксономии.
2. **Контроли:** eligibility по стабильности контура (нет ±11–13 полутоновой экскурсии в окне ±1.5 с), не «просто не в 113»; matched RMS/voiced/track; псевдо-центр; непрозрачные коды; false-alarm = REAL_PITCH+(NOTE/REGISTER_SHIFT) или LINE_JOINED; Wilson CI.
3. **Слепой лист:** непрозрачные коды `B001..B113`; никаких track/event_id/direction/source/AUX; sealed mapping отдельно; `EXP03R-OWNER-FORM.csv` для OWNER, полная таблица — sealed.
4. **risk-coverage:** двухстадийный — EXP-03 stage `reliability-coverage` (ретест-расхождение / pass1↔pass2) и join stage `predictive-coverage` (замороженное feature-правило vs OWNER); без tuning; циркулярность снята.
5. **κ:** raw agreement + prevalence + CI; κ<0.6 = FLAG (не вердикт при n=15); MULTIPLE — per-label binary κ + Jaccard; `voice_roles_set` (array) добавлен.
6. **Within-series:** 9 чистых серий = 57 пар, но эффективных кластеров = 9; bootstrap по сериям; 11 смешанных (60 пар) — sensitivity; S7/S8 transparency; n=6 треков — descriptive only.
7. **fry ≠ artifact:** REAL_PITCH+LEAD+OTHER/TRANSITION; ARTIFACT ⇒ musical_event ∈ {OTHER, UNKNOWN}; line_join не подменяет pitch_status.
8. **Playback:** −23 LUFS per snippet (внутренний баланс сохраняется); stereo + mono-sum + detector-channel L; loop-региона события (±100 мс) без time-stretch; 21-мс события могут быть неразличимы → UNCERTAIN валиден; спектрограмма только pass2.
9. **Консистентность/схема:** confidence по каждому измерению; `line_join` 6 уровней с определениями; `evidence_note`, `owner_comment`, `recognition_note`, `pass1_free_text`.

## 2. EXP-03R v3 — новые файлы и SHA

| Файл | SHA-256 |
|---|---|
| `exp03r/EXP03R-PREREG-2026-12-19-v3.json` | `3f6ed6f3d96592eaf72c87a895bd4f92d3c266c6819d0fdb1ca8f99c3d784867` |
| `exp03r/EXP03R-ANNOTATION-TABLE-v3.csv` (sealed) | `db8650dea0c2033b755b948f5248319b4397b8f65637f001c61e5cfc6ead94b6` |
| `exp03r/EXP03R-ANNOTATION-TABLE-v3.json` (sealed) | `8306b06f112f9148618e0b7f33a89e7a9c578a12a7f10507a8ec29bff03aa968` |
| `exp03r/EXP03R-OWNER-FORM.csv` (blind form) | `930b00d599b3f2261e1b1335e7497e0c09e73addb649f2a5647db21a56d94da2` |
| `exp03r/EXP03R-BLIND-SHEET-v3.csv` | `5509a1009b1111f548189c0253af91f6f24640d23008f5e83502b54aa8fa27a4` |
| `exp03r/EXP03R-BLIND-SHEET-v3.json` | `216a88042976c13f1486db5ea805f166d1dafbf930c22e513522d054b19e4db6` |
| `exp03r/EXP03R-SEALED-MAPPING-v3.json` | `b20531cd358dc3f1c95837802ea5fd97f5e63d74677df5015015084225ab40e4` |
| `exp03r/blind_audio/B001..B113.wav` | 113 файлов, 61.1 МБ (копии `exp03/snippets/...`; SHA в mapping) |

- v2 (`08220cf6…`, `b9662256…`, `6740dd02…`) — исторические; **не использовать** (там были видны track/event_id и не было `voice_roles_set`/`recognition_note`).

## 3. Addenda к EXP-02R / EXP-01C

- `exp02r/EXP02R-ADDENDUM-2026-12-19.json` SHA `4c9f9a073258c18ce1886ece74cca2c14d8c99de0713f20b5f1d976513e5fcb5`: within-series (9 кластеров/57 пар, 11 mixed sensitivity, S7/S8), track n=6 descriptive, selection bias длинных рун, страты 48/113/18/7, no leakage/no tuning, two-stage risk-coverage, fry, detector-channel L, fine-grid separate.
- `exp01c/EXP01C-ADDENDUM-2026-12-19.json` SHA `2f016fcc31e27f7711a34056a6225d0a365b1677cd7925d5d6b59203e9e73bde`: единственный переменный `preferHarmonicOctave`; optionsKey отличается только полем 5; один LEFT@48k PCM (Chrome 160.0.8195.19); канон на RAW И stabilized для обеих ветвей; falsifiable predictions; только harm1 involvement, не good/bad/фикс; cross-review Гвен_2 pending план Центр_2.

## 4. 006 G0-ENV-01 — ответы на pending Гвен_2

- `numberOfChannels = 2` (Hurt, Levitating) → **Branch A: LEFT channel**; `browser.version()` = **160.0.8195.19**; Hurt length 10 394 696, Levitating 9 747 695 @48k; G0 6/6 PASS.
- Значит: detector-channel playback = **L**; сниппеты stereo 44.1k → выравнивание L↔L (G3 ≤10 мс); stereo/pan P1.

## 5. Что осталось / следующий шаг

1. **Контроли 20–25** по критерию Гвен (стабильность контура ±1.5 с, matched, псевдо-центр) + `EXP03R-CONTROLS-MANIFEST` + подмешать в blind-проход (решить с Гвен: отдельный проход или mixed list) — до аннотации.
2. **Центр_2:** план PREP-EXP-01c → передать Гвен_2 на cross-review; свести с EXP-01C + addendum.
3. **Гвен_2:** подтвердить принятие правок / финальный review v3; дать cross-review плана Центр_2.
4. **CEO:** review EXP-01R v2 + v3-документов → GO/NO-GO на G1; финальное GO — OWNER.
5. **007:** зарегистрировать SHA (включая review Гвен_2, когда 007 его сохранит); при необходимости добавить пакет в `ceo-view`.
6. **006:** standby; после GO — G1 parity smoke Hurt, затем EXP-01b/01c и т.д.

*702_1, 2026-12-19 22:40. Prep only; no runs.*
