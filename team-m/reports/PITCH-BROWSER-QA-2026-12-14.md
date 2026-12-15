# PITCH · BROWSER QA · 2026-12-14 · 007

**OWNER GO:** Browser QA only. F1 Accuracy, Performance QA, T3.3 не открывались.
**Стенд:** локальный Vite `http://localhost:5173/beLive/` (поднят и погашен после прогона).
**Браузер:** Playwright Chromium (headless), окно 1440×900 → 1400×870.
**Код:** не менялся. HEAD `b2c77fc`, ветка `pitch-solutions-2026-12-10`. Commit/push/deploy не выполнялись.
**Данные:** локальный `team-m/pitch-audio/bth_vocals_orig.mp3` загружен через штатный UploadPanel (два трека в `TextAppDB_DEV`; у одного есть lyrics и 2 markers). R2 / FROZEN / engine-v3 не трогались.

## 1. Таблица сценариев

| # | сценарий | результат | evidence |
|---|---|---|---|
| 1 | explicit ready (`?pvizFix`) | **NOT-REACHABLE** (визуально) · структурно PASS | Реальный Canvas получил фикстуру: fiber props `mode=reference-only`, `explicitPayload` присутствует; в рейле текст «фикстура · проверка формы». Линия Reference в песочнице намеренно не штрихуется: `refInvisible = clean && !r3Ref` (`PitchCanvas.tsx:755`); `?r3=1` дал пустую страницу и 145 console errors (причина не установлена). F1 в этом прогоне нет — подмену F1 проверить нельзя. Скрин: `01-explicit-ready.png` |
| 2 | explicit error | **PASS** (терминальность) · визуальный текст NOT-VERIFIABLE | In-session переход: explicit ready → `?pvizSrc=<bad>` → после перерендера `explicitPayload=null`, `presentationMode='empty'`, fallback нет, старый Reference в модели не остаётся. Свежая навигация на bad URL дала то же. Красный текст ошибки в clean-режиме песочницы не виден. Скрин: `02-explicit-error.png` |
| 3 | explicit loading | **NOT-REACHABLE** | Нет управляемого медленного эндпоинта в этом прогоне; мигание требует контролируемой задержки ответа. |
| 4 | voice-only (микрофон) | **NOT-REACHABLE** | `getUserMedia({audio:true})` → `NotAllowedError: Permission denied` в headless. |
| 5 | F1 ready | **NOT-REACHABLE** | У загруженного трека нет vocals-стема; F1 precompute не запускался. |
| 6 | split | **NOT-REACHABLE** | Voice не ready без микрофона → презентация `reference-only`; split требует обеих дорожек. Скрин полотна песочницы: `06-split-fixture.png`, `06-split-fixture-canvas.png` |
| 7 | pin | **PASS** | Fullscreen-клик ставит pin (`isPinned=true`, кнопка «Снять пин» появилась); Play → `false`, кнопка исчезла; повторный pin → кнопка → `false`. Смена трека покрыта unit-тестом, не браузером. |
| 8 | WholeSong close | **PASS** | Цель вьюпорта до открытия: span `8.00`; в whole: `11.46` (`w0=-0.3, w1=11.16`); после Escape: снова `8.00`. В whole не остаётся. |
| 9 | смена трека | **NOT-REACHABLE** | Продуктовая сцена с живым бриджем не монтируется в этом окружении; в песочнице данные фикстуры не привязаны к треку. |
| 10 | seek назад | **NOT-REACHABLE** | Нет живого источника кадров питча; разрыв/замирание линии проверить не на чем. |
| 11 | Fullscreen плавность | **NOT-VERIFIABLE** | Headless + субъективная оценка; содержательного контура питча нет. |
| 12 | mini-PitchLine в чате Билли | **NOT-REACHABLE** | Второго канваса в чате не обнаружено (единственный canvas — в рейле); плавность headless не измеряется. |

## 2. Что проверялось программно (без правок кода)

- Canvas bitmap читался через реальный `getImageData` 2D-контекста.
- Методы контекста инструментировались на лету для атрибуции операций (moveTo/lineTo/stroke/fillRect/clearRect) по цвету и alpha.
- Режим вьюпорта читался из реальных props `PitchCanvas` через React fiber (`viewport.getTarget()`, `viewport.isPinned()`).
- Pin-сценарий прокликан реальными mouse-событиями в Fullscreen.

## 3. Console errors (за прогон)

- `401` на `https://auth.mybelive.com/auth/refresh` — ожидаемо в незалогиненной сессии (внешний сервис, не код).
- `403` / `ERR_NETWORK_CHANGED` на `ws.audioscrobbler.com` — внешний метаданные-сервис, не код.
- Предупреждения `tsconfig-paths` о чужих `tsconfig.json` (`.codebuddy/worktrees`, `team-m/PACK-…`, `tmp/wt-906-lrc`, `seo/`) — предсуществующий шум конфигурации, не runtime-ошибки.
- Наблюдение: `?r3=1` в песочнице → пустая страница + 145 console errors в момент прогона; причина не установлена, повтор не проводился (NOT-VERIFIABLE).

## 4. Чего этот прогон не доказал

- Это **визуальная проверка, а не доказательство**.
- **Runtime RAF proof и viewport parity без T3.3 = NOT-RUN.**
- Mic/voice, F1, split, seek, track change, loading-мигание, плавность Fullscreen и mini-PitchLine не проверены; F1 accuracy и performance не измерялись и не заявляются.
- Продуктовая сцена репетиции с рейлом не монтировалась: `rehearsalSceneReady` остался false даже при треке с lyrics и markers в IndexedDB; вход в каталог в этом окружении требует логина. Проверки сделаны в штатном sandbox-режиме `?s702Test=1`.

## Одна строка

**PASS 3 · FAIL 0 · NOT-REACHABLE/NOT-VERIFIABLE 9** (pin и WholeSong close прошли; остальное недостижимо без микрофона, F1-источника или продуктовой сцены; runtime proof = NOT-RUN).

— 007 / Пич_о, 2026-12-14
