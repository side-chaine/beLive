# STEP 005 · dev server restart + sandbox reload

- **owner_instruction:** «перезапускай»
- **action:** kill vite (pids 1018/1031/1032) → `nohup npm run dev` → reload sandbox
- **state_before:** dev server с мёртвым esbuild; приложение размонтировано
- **state_after:** Vite v5.4.21 поднят, HTTP 200; песочница загружена без ошибок.

## Артефакты и SHA-256

| artifact | sha256 |
|---|---|
| screenshots/005-reload-after-restart.png | `beb093950ece32d1f856eaff2906e2c04e491db8bb4c664cae150f2dbb7422e2` |
| dom/005-reload-after-restart.json | `9a2c9d9769dd76efa57a962c446997fcfa1efc8ff2e20c406b0bb7d4d18f4b8c` |
| console/005-reload-after-restart.log | `dd59e16552102cc8623b0e19396df00bf86c7d7029b193374d094ca1b0b65b52` |
| screenshots/005b-stable.png (через 3с) | `f09bf525f743efe2b5b50fde03c65a9b4309d29e5b8880ef955574b04ef5e4e2` |

## Наблюдения

- dev server: `VITE v5.4.21 ready`, `http://localhost:3000/beLive/` → HTTP 200. В логе старта один безвредный ENOENT по `team-m/PACK-CENTRUM75-2026-12-04/root/tsconfig.node.json`.
- console после рестарта: **0 errors, 0 warnings** (21 сообщение) — `parsing.service.ts` больше не падает, Vite-плашка ушла.
- через 3 секунды: `hasSplash: false`, Welcome не показался, каталог закрыт (`#catalog-btn` невидим).
- Видимый экран (bodyText): студия — режимы Concert / Karaoke / Rehearsal / Live, панели Studio / Quest / Show / Split / Styles / Notes; Inst 100 · Voc 100 · −5 · 100% · +5 · VMix OFF · 🎤 OFF · Sync · Тон; онбординг-подсказки «У нас есть 01 Split · 02 Rehearsal · 03 TrackMap · 04 Vocal-Mix»; хинт «This is where the tracks live».
- network: 528 запросов; внешних 3, все инициированы приложением: `fonts.googleapis.com` 200, `fonts.gstatic.com` 200, `auth.mybelive.com/auth/refresh` POST. Аккаунт не трогал.
- в каталоге 0 треков (из шага 003) — для «включить трек» трек сначала должен появиться.
