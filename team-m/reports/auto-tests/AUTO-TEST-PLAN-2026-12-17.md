# AUTO-TEST PLAN · 006 · 2026-12-17

**006 (Диагност) · read-only.** План автономного тест-стенда на ночь/без OWNER. Скрипты-заготовки: `nightly.sh`, `scan_references.py`, шаблон `NIGHTLY-DIGEST-TEMPLATE.md`. **Первый ночной запуск НЕ выполнялся** — нужен GO OWNER/007.

## 1. Что гонять автономно (battery, ~≤60–90 мин)

### Stage 1 — без новых прогонов (готово сейчас; безопасный дефолт)

Работает только с существующими подписанными/read-only артефактами; ничего не переписывает.

1. **REFERENCES rescan** (`scan_references.py`): новый `REFERENCES-REGISTRY-<date>.md/.json`; новые загрузки OWNER появляются как `new/other`. Оригиналы не трогаются. ~1–2 мин (17 аудио-файлов ffprobe + SHA).
2. **SHA-манифесты подписанных наборов**: проверить `sha256sum -c` для `e8e9/SHA256SUMS.txt`, `SHA256SUMS.txt` (если есть) A-корпуса `cases/`, F1RT-out; расхождение → stop-on-failure, отчёт.
3. **Консистентность результатов (read-only JSON checks, без перезаписи)**: `e8e9-result-20261217b.json` (E9: сумма переходов == |U| по всем 15; guard == сумме worsened/new_opposite/new_other/disappeared; E8: parity counts 7005, coverage), `e3e5-result-20261217a.json` (сумма классов == знаменатели; V3 runs), `e2e7-result` (SYN-07 sub6 counts). Это «регресс-валидаторы по готовым out».
4. **validate_f1rt.py в песочнице**: копия `f1rt/out` + `syn/truth` (JSON, без WAV) в `auto-tests/<date>/sandbox/`, запуск там; подписанный `f1rt/out` не перезаписывается. Сравнить `validation.json` песочницы с подписанным (должно быть идентично по числам) — regression check.
5. **MIDI-эталонные лисы**: парсинг 15 MIDI-файлов референсов (читает только файлы; SHA в отчёт).

Ожидаемое время Stage 1: **~5–10 мин**. Лимит: 10 мин; память ≤1 ГБ.

### Stage 2 — быстрый прогон по референсным трекам (требует GO; новые прогоны)

- **Метод:** по каждому треку (A-корпус: FTI/ITE/BTH/MET; прочие новые, кроме held-out) — полный raw-прогон `analyzeVocalsFrames` (dev-сервер, fresh browser/context, кэши очищены, `octMode:'off'`, `octaveDipLift:false`, harm1 default) + прямой `detectFrameMidi(octDebug:true)` на тех же кадрах + MIDI-эталон (SMF-parser) → `e` по кадрам.
- **Метрики (наблюдения, БЕЗ твёрдых порогов):** класс-счётчики (ok/small/gross/far/octave-down/octave-up/missed, range-edge, depth>0.5), доли от paired/refActive, V3-события n≥2/≥3/≥8 с `D_cov_ms`, per-track профиль по BP-профилям; harm0 — сравнительная колонка (как E9: transitions) только как описание.
- **Лимиты:** не более **4 треков** за ночь (A: FTI/ITE/BTH + MET или 1 новый), ≤90 мин CPU, память ≤2 ГБ, `stop-on-failure`, без `?octmode/?variant`, без записи в подписанные директории, без push.
- **Не трогать:** held-out (CRA/OSC/PAP/POA/WYU) до экзамена; SYN-наборы не смешивать с A; golden #1/rev 3.4/§4/`src/` не менять.
- **Сколько новых прогонов:** Stage 2 = 1 raw-прогон на трек (до 4) + опционально harm0 (ещё до 4). Без GO Stage 2 не запускается.

## 2. Как запускать

```bash
# вручную (Stage 1)
cd /home/nikit/projects/beLive && bash team-m/reports/auto-tests/nightly.sh
# Stage 2 (после GO): NIGHTLY_ALLOW_RUNS=1 bash team-m/reports/auto-tests/nightly.sh
```

Планировщик (первый запуск только после GO OWNER/007):

```cron
# crontab -e (WSL)
0 2 * * * cd /home/nikit/projects/beLive && bash team-m/reports/auto-tests/nightly.sh >> team-m/reports/auto-tests/cron.log 2>&1
```

или через OpenCode automation (007 регистрирует): расписание `02:00 MSK daily`, промпт:
«Запусти ночной автотест 006: `bash team-m/reports/auto-tests/nightly.sh` в /home/nikit/projects/beLive; по завершении пришли 5–10-строчный дайджест из auto-tests/<date>/DIGEST.md; при ошибке stage приложи хвост лога; ничего не пушить и не менять src/».

## 3. Выходы

- `team-m/reports/auto-tests/<YYYY-MM-DD>/{LOG.md,DIGEST.md,result.json,artifacts/…,sandbox/…}`.
- Копия `DIGEST.md` в мост: `outbox/<ts>__006__007__AUTO-TEST-DIGEST.md` и `beLive-bridge/board/006/`.
- Утренний дайджест 007/OWNER: 5–10 строк (см. шаблон).
- История по профилям: записи в `team-m/reports/bug-profiles/BUG-PROFILES-2026-12-17.md` §журнал (append-only) по BP-профилям, к которым относится результат.

## 4. Ограничения

- Ничего не внедряем: только наблюдение/диагностика; `src/` не меняем; подписанные артефакты/срезы/golden не переписываем.
- Новые параметры не подбираем post-hoc; SYN/A/held-out не смешиваем; held-out не трогаем до экзамена.
- При любом расхождении SHA/консистентности — stop-on-failure и отчёт, без автопочинки.
- Первый ночной прогон — только после подтверждения 007/OWNER.
