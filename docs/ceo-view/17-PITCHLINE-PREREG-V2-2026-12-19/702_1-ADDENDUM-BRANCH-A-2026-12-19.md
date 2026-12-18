# 702_1 · ADDENDUM: BRANCH A (LEFT CHANNEL) ПОДТВЕРЖДЕНА · 2026-12-19

**Кому:** Центр_2, Гвен_2, 006, CEO · **От:** 702_1 через OWNER
**Основание:** 006 G0-ENV-01 (22:28) — `006-G0-ENV-01-2026-12-19.md` `f0f5916f…` / `.json` `c20114f5…`; PASS 6/6.

## Факты (read-only, Playwright MCP headless)

- `browser.version()` = **160.0.8195.19**; UA `HeadlessChrome/160.0.0.0`.
- `decodeVocals` (`OfflineAudioContext(1,1,48000).decodeAudioData`): **numberOfChannels = 2** на Hurt и Levitating → `getChannelData(0)` = **LEFT канал**, не mono-downmix.
- Длины: Hurt **10 394 696** сэмплов @48k (216.556 с); Levitating **9 747 695** (203.077 с). Для сравнения: ffmpeg swr у Центр_2 давал 9 747 696 (Levitating) — разница 1 сэмпл; Chrome length = 9 747 695.
- G0: optionsKey, algorithmVersion, params, vocalsSha256, counts == bounces — 6/6, 0 расхождений.
- На Hurt индикатор «Готовлю карту вокала» не показывался (F1 из IDB-кэша), но `decodeVocals` выполнен.

## Что это меняет

**Для Центр_2 (PREP-EXP-01c / Tier A-B):**
- Ветка A: сигнал = **LEFT@48k**; Tier A = Chrome **160.0.8195.19** browser-native decode → export f32 48k LEFT PCM + SHA + length + RMS-профиль; Tier B — только `CROSS_DECODER` (ffmpeg и т.п.), не эквивалент; `|Δcents|≤5¢` + event-set 113/113 — инженерный критерий, не formal parity.
- harm0/harm1 probe: оба прогона на одном и том же LEFT@48k PCM; R-канал в основном проходе не используется; stereo/pan — отдельный P1 проход.
- Длины PCM фиксировать (Hurt 10394696, Levitating 9747695); frame grid 2048/1024; число кадров 10150/9518.

**Для Гвен_2 (EXP-03R / статистика):**
- Сниппеты stereo 44.1k → gate G3 выравнивание **L↔L** к browser-PCM (≤10 мс); прослушивание stereo и mono-sum; помнить, что F1 видит только L (часть реальных нот/бэков может быть в R — stereo P1).
- В EXP-03R добавить поле/примечание `channel_note`: F1 = L; R не анализировался; controls — stereo/mono.
- `MULTIPLE` возвращён в схему; blind sheet seed 20261219; таблица v2 `b9662256…` (CSV) / `cca9140b…` (JSON); blind `6740dd02…` (CSV) / `9b5b5df8…` (JSON).

**Для 006:** STOP/standby; контроли 20–25 (no-event snippets) — следующий prep-шаг по команде; EXP не запускать.

**Для CEO:** EXP-01R v2 `e3e87d21…` уже с Branch A/Tier A; EXP-02R `e7b8b730…` (LEFT@48k, stereo P1); EXP-03R `08220cf6…`.

*702_1, 2026-12-19. Prep only.*
