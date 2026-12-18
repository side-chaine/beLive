# ПРОМТ ДЛЯ 006 · TIMELINE-VERIFY-01 + LEVITATING · 2026-12-18

**Кому:** 006 · **От:** 702_1 через OWNER/007 · **Основание:** OWNER GO 18:32 (таймлайн в песочнице), отчёт `702_1-PITCHLINE-TIMELINE-2026-12-18.md` `90b5595e…`.
**Режим:** read-only для кода; `src/` не менять, commit/push нет; A/held-out/golden/rev3.4/§4 не трогать; OWNER_CONFIRMED не присваивать.

## ФАЗА A — верификация таймлайна на Johnny Cash — Hurt

1. ZIP `Johnny Cash-Hurt.zip` → Upload Track → открыть → дождаться «карта вокала готова».
2. Нажать ⛶ `Fullscreen PitchLine` → дождаться таймлайна → скриншот:
   `C:\Users\nikit\Desktop\Референсы\_inbox\2026-12-18\006-pilot\Johnny Cash - Hurt\timeline_practice.png`
3. В консоли страницы прочитать `window.__pitchlineAnalyzer`:
   - `counts` должен быть ровно `{points:10150, voiced:4415, segments:218, notes:151, events:9, series:6}`;
   - `events`: E1 `21.461 ↑ 149мс S1` (frame), E2 `21.611 ↓ 64мс S1` (frame), E3 `36.480 ↓ 64мс S2` (frame), E4 `37.525 ↓ 107мс S2` (frame), E5 `42.731 ↓ 107мс S3` (frame), E6 `48.107 ↓ 64мс S4` (frame), E7 `63.872 ↓ 64мс S5` (segment), E8 `141.525 ↓ 85мс S6` (frame), E9 `142.485 ↓ 128мс S6` (note);
   - `series`: S1×2, S2×2, S3×1, S4×1, S5×1, S6×2.
   Записать фактические значения в отчёт; любое расхождение — `DISPUTED`, STOP, точный diff.
4. Нажать `⤓ JSON` → сохранить файл в `team-m/reports/observations/newtracks-2026-12-18/raw/pitchline-bounces-JohnnyCash-Hurt-2026-12-18.json`, посчитать SHA. Сверить `events`/`series` с `raw/vj-check-JohnnyCash-Hurt-2026-12-18.json` (`88ce3a69…`): 9 событий, те же времена/длительности/направления; E9 `142.485–142.592`, 128 мс; серии S1/S2/S6 по 2.
5. Whole-track: чип «весь трек» скрыт (`data-s702=on`), открыть через DOM-клик кнопки с текстом `весь трек` (как 702_1) → скриншот `timeline_whole.png`; проверить: линейка `00:00.000 … 03:30.000`, 9 подписей не перекрываются, скобки `S1×2 S2×2 S6×2`, плейхед `t = … s (mm:ss.mmm)`.
6. Проверить в шапке: `F1-контур: 4415 озвученных из 10150 кадров · 218 сегм. · 151 нот · отскоков: 9 (серий: 6)`; в статусе — `окно … · шаг …`; при наведении — `курсор = … s`.
7. Зафиксировать console errors (известные 401 / mic / lrclib можно не считать) и, если недорого, longtask/heap за прогон.
8. Отчёт: `team-m/reports/observations/newtracks-2026-12-18/006-TIMELINE-VERIFY-01-2026-12-18.{md,json}` + outbox + `beLive-bridge/board/006/`; 007 ≤15 строк. Статус: `VERIFIED` по каждому пункту или `DISPUTED` с diff.

## ФАЗА B — один новый трек: Dua Lipa — Levitating (только если фаза A = VERIFIED)

1. ZIP `C:\Users\nikit\Downloads\Dua Lipa feat. DaBaby - Levitating.zip` → Upload Track → открыть → дождаться «карта вокала готова».
2. ⛶ `Fullscreen PitchLine` → скриншот таймлайна (`Референсы\_inbox\2026-12-18\006-pilot\Dua Lipa - Levitating\timeline_practice.png`).
3. Прочитать `window.__pitchlineAnalyzer`: `counts`, `events[]`, `series[]`; нажать `⤓ JSON` → сохранить в `raw/pitchline-bounces-DuaLipa-Levitating-2026-12-18.json` + SHA.
4. Для канонического Python-пересчёта дампить F1-запись из IDB в `raw/f1-contour-DuaLipa-Levitating.json` (как для Hurt) + SHA.
5. Отчёт `006-TIMELINE-VERIFY-02-LEVITATING-2026-12-18.{md,json}`: counts, список событий (tStart, tEnd, мс, направление, источник, серия), скриншоты, console errors; статус `OBSERVATION` / `NEEDS_REVIEW`.
6. **STOP** после Levitating. Остальные 4 трека (Back To Black, Creep, ИСКАЛА, Hallelujah) — только после разбора 702_1/OWNER.
