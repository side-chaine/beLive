# ПРОМТ ДЛЯ 006 · NEWTRACKS-PILOT-01 · 2026-12-18

**Кому:** 006 (Verification Engineer / оператор прогонов)
**От:** 702_1 через OWNER/007
**Задача:** первый пилот на новых треках — разведка + один трек в beLive UI, скриншоты, список кандидатов в отскоки, отчёт.

---

## 0. Жёсткие границы (read-only)

- Не менять `src/`, конфиги, пороги, настройки приложения; не делать commit/push/checkout/reset/stash.
- Не трогать A-корпус, held-out (Crawling, One Step Closer, Papercut, Points of Authority, With You), golden #1, rev3.4, §4.
- Не использовать/не генерировать reference MIDI для новых треков. `ref_run`/`ref_kinds` = `NOT_AVAILABLE`.
- Не называть найденные события подтверждёнными: статус только `OBSERVATION` / `NEEDS_REVIEW`. `OWNER_CONFIRMED` — запрещено (только OWNER вручную).
- Не менять каноническую метрику (`vj_metric_v2.py`) и не писать свои метрики/пороги.
- Если dev-сервер `http://localhost:3000/beLive/` не отвечает — STOP, не поднимать его самостоятельно, сообщить 007.
- Если для шага нужна правка кода/настроек — STOP и описать, что нужно.

## 1. Шаг 0 — разведка (без изменений в приложении)

Проверь и коротко отчитайся:
1. Playwright MCP работает? Открой `http://localhost:3000/beLive/`, сделай 1 скриншот, запиши title и console errors.
2. Какие треки сейчас видны в списке приложения (скриншот списка)? Ожидаются: Dua Lipa — Levitating, Johnny Cash — Hurt, Amy Winehouse — Back To Black, Radiohead — Creep, Земфира — ИСКАЛА, Jeff Buckley — Hallelujah.
3. Умеешь ли загружать трек из ZIP (`C:\Users\nikit\Downloads\Johnny Cash-Hurt.zip`)? Если трек уже в списке — загрузка не нужна, зафиксируй это.
4. Где в UI отображается F1-контур/полоса трека и можно ли получить данные контура из DOM/JS (не ломая приложение)? Если нет — работаем по скриншотам.
5. Какие твои прошлые Playwright-скрипты/подходы можно переиспользовать: `team-m/reports/006-GUIDED-MECHANICS-2026-12-12/`, `team-m/reports/auto-tests/acorpus_probe.mjs`.
6. Таймбокс шага 0: 10 минут. Если что-то не работает — фиксируй и иди к отчёту, не зависай.

## 2. Шаг 1 — пилот на одном треке

Трек: **Johnny Cash — Hurt**. Если его нет в приложении и загрузить не удалось — **Dua Lipa — Levitating** (уже в списке).

1. Открой трек, запусти полный прогон/анализ, дождись готовности контура.
2. Сделай скриншот полного контура трека.
3. Найди визуально **кандидатов в октавные отскоки**: резкий скачок примерно на 12 полутонов и возврат (короткий «шип»/ступенька), направление вверх или вниз. Не считай реальные смены нот и длинные участки.
4. Для каждого кандидата (максимум 10, самые явные):
   - `t_start`, `t_end` (сек, по шкале приложения);
   - направление: `up` / `down`;
   - примерная длительность (кадры/сек);
   - уверенность `high|medium|low`;
   - скриншот-кроп с этим местом.
5. Ничего в приложении не меняй: не крути пороги, не переключай режимы, не редактируй ноты.

## 3. Артефакты и отчёт

Скриншоты: `C:\Users\nikit\Desktop\Референсы\_inbox\2026-12-18\006-pilot\Johnny Cash - Hurt\`
(имена: `01_list.png`, `02_full_contour.png`, `03_bounce_<t>.png`; в WSL это `/mnt/c/Users/nikit/Desktop/Референсы/...`).

Отчёт (MD + JSON) в репозитории:
`team-m/reports/observations/newtracks-2026-12-18/006-PILOT-01-2026-12-18.md` и `.json`

JSON-поля (минимально): `id, task_id, track, track_sha256, window_sec, policy_version, branch, raw_stab, metric_family, vj_values, events[], status, evidence[], run_id, agent, dedup_key`.
Для каждого события: `t_start, t_end, direction, duration_frames_approx, confidence, screenshot, status="NEEDS_REVIEW"`.

SHA256 всех скриншотов и JSON — в отчёт. Копии: `C:/Users/nikit/opencode-bridge/outbox/YYYY-MM-DD_HHMM__006__007__NEWTRACKS-PILOT-01.md` и `C:/Users/nikit/beLive-bridge/board/006/`.

В отчёте 007 (≤15 строк): что сработало, что нет, сколько кандидатов, пути к скриншотам, блокеры, что нужно от 007/702_1.

**STOP** после отчёта. Верификация кандидатов — 702_1 по канону `vj_metric_v2.py`; сам себя не верифицируй. Следующий шаг (runner/батч 6 треков) — только после разбора пилота.
