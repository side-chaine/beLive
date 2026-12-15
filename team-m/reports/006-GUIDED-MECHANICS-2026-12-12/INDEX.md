# INDEX · 006 Guided Mechanics · live artifact log

> Обновляется после каждого шага. Новое — сверху. Если Explorer показывает старый вид: F5.

**Последнее обновление:** 2026-12-12 13:18 · шаг 011 (state capture; зеркало переведено в режим CURRENT.png + INDEX.md)

**Зеркало (disposable):** `C:\Users\nikit\beLive-bridge\board\006-guided` · политика очистки: `CLEANUP.md`

## Шаги

| N | время | статус | screenshot | dom | console | step note | что было |
|---:|---|---|---|---|---|---|---|
| 065-075 | 14:09-14:15 | OK | `screenshots/065-m-button.png` · `066-fullscreen-pitchline.png` · `067-pitchline-esc.png` · `068-pitchline-closed.png` · `072-diagnostics-map.png` · `073-loop-transport.json.png` · `074-loop-wrap.png` · `075-rehearsal-fullpage.png` | `dom/065…075-*.json` · `dom/075-rehearsal-snapshot.yml` | `console/065…075-*.log` | `steps/RULES.md` | `⛶` = fullscreen PitchLine (11315/18583 озвученных кадров; Esc не закрывает, ✕ закрывает); `window.__belive` diagnostics API снят; `getBackendState` active=stretch/intended=direct; loop `∞` включает диапазон блока и wrap подтверждён |
| 033-064 | 13:44-14:08 | mixed | `screenshots/033-064-*.png` (33 снимка) | `dom/033-064-*.json` | `console/033-064-*.log` | `steps/033-064-exploration.md` · `steps/RULES.md` | 32 шага: seek по блокам/подсегментам, транспорт+клавиши, режимы, док-панели, Sync/DNA/Тон, диагностика недоступных контролов. Подробности и аномалии — в журнале и RULES.md |
| 065-066 | 14:09 | OK | `screenshots/065-m-button.png` · `066-fullscreen-pitchline.png` | `dom/065-m-button.json` · `066-fullscreen-pitchline.json` | `console/065-m-button.log` · `066-fullscreen-pitchline.log` | — | M-кнопка не найдена повторно; `⛶ Fullscreen PitchLine` кликнулся |
| 022 | 13:39 | OK (diag) | `screenshots/022-tempo-diag.png` | — | — | `steps/013-022-rehearsal-session.md` | `#bpm-down/#bpm-up/#bpm-value` layout 0×0 → клики невозможны; topElement `bl-header` |
| 021 | 13:38 | **FAILED** | `screenshots/021-tempo-controls.png` | `dom/021-tempo-controls.json` | `console/021-tempo-controls.log` | `steps/013-022-rehearsal-session.md` | tempo click ×4: timeout ×3 + strict violation (100% ×2); ни одного клика |
| 020 | 13:38 | OK | `screenshots/020-paused.png` | `dom/020-paused.json` | `console/018-transport-play-pause.log` | `steps/013-022-rehearsal-session.md` | пауза: позиция замерла 2:03; RULE-003 |
| 018-019 | 13:36 | OK | `screenshots/018-transport-play-pause.png` · `019-playback-state-verify.png` | — | `console/018-transport-play-pause.log` | `steps/013-022-rehearsal-session.md` | play/pause round trip; ANOMALY: aria-pressed=false при реальном воспроизведении (автозапуск) |
| 017 | 13:35 | OK | `screenshots/017-rehearsal-entered.png` | `dom/017-rehearsal-entered.json` | `console/017-rehearsal-entered.log` | `steps/013-022-rehearsal-session.md` | вход в трек → Репетиция; карта секций I/II/∞; автоплей |
| 014 | 13:32 | OK | `screenshots/014-reimport-from-downloads.png` | `dom/014-reimport-from-downloads.json` | `console/014-reimport-from-downloads.log` | `steps/013-022-rehearsal-session.md` | повторный импорт напрямую из `C:\Users\nikit\Downloads` → права подтверждены |
| 013 | 13:31 | recovery | `screenshots/013-enter-track.png` | `dom/013-enter-track.json` | `console/013-enter-track.log` | `steps/013-022-rehearsal-session.md` | после рестарта MCP браузер был about:blank; состояние IDB потеряно |
| 012 | 13:27 | OK (OWNER GO) | — | — | — | — | Playwright MCP перезапущен с `--allow-unrestricted-file-access` (подтверждено args процесса); доступ к файлам с ПК разрешён; transient: namespace исчез и вернулся |
| 011 | 13:18 | OK | `screenshots/011-current-state.png` (в зеркале = `CURRENT.png`) | `dom/011-current-state.json` | — | — | state capture; зеркало очищено: только CURRENT.png + INDEX.md |
| 010 | 13:16 | OK | `screenshots/010-file-input-upload.png` + `010b-import-final.png` | `dom/010-file-input-upload.json` + `010b-import-final.json` | `console/010-file-input-upload.log` + `010b-import-final.log` | `steps/010-upload-import.md` | ПОРТ → file chooser → setFiles(zip 106MB); импорт завершён: ВСЕ ТРЕКИ (1) · Metallica — The Unforgiven II ‹FULL› |
| 009 | 13:14 | OK (recovery) | `screenshots/009-restored-upload-tab.png` | `dom/009-restored-upload-tab.json` | `console/009-restored-upload-tab.log` | `steps/009-recovery.md` | после падения браузера: Welcome → Catalog → вкладка ЗАГРУЗКА |
| 008 | 13:11 | **FAILED** | `screenshots/008-drop-ready-zip.png` + `008b-drop-ready-zip.png` | `dom/008-drop-ready-zip.json` + `008b-drop-ready-zip.json` | `console/008-drop-ready-zip.log` + `008b-drop-ready-zip.log` | `steps/008-drop-attempts.md` | drop ×2: (1) file outside allowed roots; (2) page closed на 106MB payload; retry не делался |
| 007 | 13:04 | OK | `screenshots/007-upload-tab.png` | `dom/007-upload-tab.json` | `console/007-upload-tab.log` | `steps/007-upload-tab.md` | вкладка ЗАГРУЗКА: drop-зона, стадии ①-④ (MVSEP), 7 стемов, Ручная загрузка; 11 hidden file inputs |
| 006 | 12:56 | OK | `screenshots/006-catalog-open.png` | `dom/006-catalog-open.json` | `console/006-catalog-open.log` | `steps/006-catalog-open.md` | каталог открыт: ВСЕ ТРЕКИ (0), Нет треков, МОЯ МУЗЫКА, ЗАГРУЗКА, ПЛЕЙЛИСТЫ (0); 0 errors, 1 warning |
| 005 | 12:52 | OK | `screenshots/005-reload-after-restart.png` + `005b-stable.png` | `dom/005-reload-after-restart.json` | `console/005-reload-after-restart.log` | `steps/005-reload-after-restart.md` | dev server перезапущен (Vite 5.4.21); песочница без ошибок; студия открыта, каталог закрыт, треков 0 |
| 004 | 12:42 | **FAILED** | `screenshots/004-catalog.png` | `dom/004-catalog.json` | `console/004-catalog.log` | `steps/004-catalog-attempt.md` | попытка клика `#catalog-btn` → TimeoutError (кнопка невидима, каталог уже открыт); параллельно `HintLayer.tsx 500` → React unmount; страница пустая |
| 003 | 12:42 | OK | `screenshots/003-skip-welcome.png` | `dom/003-skip-welcome.json` | `console/003-skip-welcome.log` | `steps/003-skip-welcome.md` | клик «Пропустить →»; открылась студия, CATALOG уже развёрнут, треков 0 |
| 002 | 12:41 | OK (state) | `screenshots/002-current.png` | — | — | `steps/002-state-check.md` | сверка: splash нет, Welcome-экран поверх студии |
| 001 | 12:37 | OK | `screenshots/001-boot-reload.png` | `dom/001-boot-reload.json` | `console/001-boot-reload.log` | `steps/001-boot-reload.md` | reload песочницы; приложение загрузилось полностью |
| 000 | 12:32 | PARTIAL | `screenshots/000-boot.png` | `dom/000-boot.json` | `console/000-boot.log` | `steps/000-boot.md` | первый boot: module graph упал (ERR_NETWORK_CHANGED), splash |

## Дублирующий SHA-лог

```text
000  b08a6cef…  screenshot  |  474de937…  dom  |  8ef712c3…  console
001  cb184ac6…  screenshot  |  73119dc5…  dom  |  f8f1aa1a…  console
002  fe39f58d…  screenshot
003  46d313ea…  screenshot  |  e2e0cffb…  dom  |  5b2b1d40…  console
004  e1df0033…  screenshot  |  4da61f25…  dom  |  15a50393…  console
```

## Правила записи

- каждый шаг OWNER → один номер → screenshot + DOM + console + step note в этой папке;
- failed-артефакты не удаляются и не перезаписываются;
- нумерация только возрастает; имя = `<NNN>-<slug>.<ext>`;
- после каждого шага обновляется этот INDEX.
