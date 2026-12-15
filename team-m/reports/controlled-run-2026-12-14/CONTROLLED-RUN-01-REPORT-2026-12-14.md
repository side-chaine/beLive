# CONTROLLED RUN 01 · PITCHLINE · 2026-12-14

**Режим:** OWNER GO на первый контролируемый прогон. Только наблюдение; код не менялся.
**Версия под тестом:** canonical runtime `/home/nikit/projects/beLive` · HEAD `b2c77fc` · DIRTY 454 · стенд `http://localhost:3000/beLive/` (PID 219357).
**Не тестировалось:** GitHub baseline `0a5570a7` (архивный снимок, не запускается как приложение).

## 1. TREE-ID

```text
START 2026-12-14T17:13:57Z           END (после прогона)
PitchCanvas.tsx   e3e10f7cd963       e3e10f7cd963   MATCH
RehearsalRail.tsx 7ffb56690dd4       7ffb56690dd4   MATCH
pitchviz.ts       60143857cffc       60143857cffc   MATCH
config.ts         2723a912466d       2723a912466d   MATCH
agent 001/002/007/009               MATCH
HEAD b2c77fc · DIRTY 454 → 454
```

## 2. Результаты сценариев

| ID | Сценарий | Результат | Evidence |
|---|---|---|---|
| T01 | запуск | **PASS** | приложение загрузилось, заголовок `beLive — вокальная студия…`, URL `:3000/beLive/`; скрин `T01-launch.png` |
| T03 | transport · play | **PASS** | `t0=1.885 s → t1=3.388 s` за 1.5 с (≈1.0×) |
| T03 | transport · pause | **PASS** | `paused0=3.427 s → paused1=3.427 s` за 1 с (заморожено) |
| T03 | transport · resume | **PASS** | после resume `4.616 s` (растёт) |
| T03 | rate | **PARTIAL** | кнопка «Speed up 5 percent» → подпись `105%`; фактический playbackRate на слух/по кадрам не измерялся |
| T03 | seek | **NOT-REACHABLE** | у инструментального трека нет TrackMap-блоков (`blocks=0`), отдельного seek-контрола в доступном UI нет |
| T07 | PitchLine компакт | **PARTIAL** | рейл смонтирован, `presentationMode='reference-only'`, одна область, `hasF1=false`; синие пиксели Reference в песочнице не видны из-за clean-режима |
| T07 | Fullscreen | **PARTIAL** | Fullscreen открылся/закрылся; тот же `presentationMode`; скрин `T07-fullscreen.png` |
| T07 | split explicit (`?pvizSplit`) | **NOT-REACHABLE** | `presentationMode` остался `reference-only`: voice не ready без микрофона; две полосы визуально не проверить |
| T08 | reference switch → битый `?pvizSrc` | **PASS** | `presentationMode='empty'`, `explicitPayload=null`, старый Reference не остаётся |

**Сводка:** PASS 4 · PARTIAL 3 · FAIL 0 · NOT-REACHABLE 2.

## 3. Что реально установлено

- Приложение стартует и транспорт работает: play/pause/resume подтверждены числами `transport.currentTime`.
- Termal error explicit-источника: payload очищается, режим `empty`.
- Одна область по умолчанию — подтверждена в песочнице (`reference-only`, без нижней полосы).
- `pvizSplit` без voice не создаёт вторую полосу.

## 4. Что НЕ установлено

- F1 accuracy, октавные ошибки, медиана YIN: без vocals-стема и трассы.
- Синяя Reference визуально: clean-режим песочницы скрывает live Reference; F1 отсутствует.
- User-контур и отсечение у плейхэда: нет микрофона.
- Плавность Fullscreen и mini Billy: mini-компонент не найден, субъективно.
- Seek: нет блоков/контрола.
- Причинность скачков: без T3.3.

## 5. Console errors

`401` на `auth.mybelive.com/auth/refresh` (незалогиненная сессия) и `403` на `ws.audioscrobbler.com` (внешние метаданные). Ошибок приложения в прогоне не зафиксировано.

## 6. Артефакты

```text
team-m/reports/controlled-run-2026-12-14/screenshots/
  T01-launch.png            cc5c584b01e0a616…
  T03-transport.png         b28f67cbe092852e…
  T03-transport-loaded.png  f9fb10f674cb5227…
  T07-compact.png           02f38d77960881d5…
  T07-fullscreen.png        e865279768b3d7ca…
```

## 7. Ограничения

Headless Playwright, свежий профиль, один инструментальный трек без vocals/lyrics/markers. Продуктовая сцена репетиции не монтировалась; T07/T08 выполнены в sandbox-режиме (`?s702Test=1`), что помечено в таблице. Визуальные выводы не делались по пикселям, кроме скриншотов.

```text
ИТОГ: первый контролируемый прогон выполнен на зафиксированной версии;
      транспорт и терминальный explicit-error подтверждены;
      F1 accuracy, user-контур, seek, split-визуал и плавность остаются NOT-REACHABLE.
```

— 007 / Пич_о, 2026-12-14
