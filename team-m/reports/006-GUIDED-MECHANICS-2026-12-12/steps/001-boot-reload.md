# STEP 001 · boot reload (base sandbox)

- **owner_instruction:** open base sandbox `http://localhost:3000/beLive/`
- **action:** navigate (fresh reload) in isolated Playwright profile
- **state_before:** boot splash only (step 000, module graph failed)
- **state_after:** app fully loaded — splash gone (`hasSplash: false`), console: `Application fully loaded, components initialized`, AETHER/HybridPipeline/TransportV3 active.

## Артефакты и SHA-256

| artifact | sha256 |
|---|---|
| screenshots/001-boot-reload.png | `cb184ac6cb76d86870c7b3d3bae8d2938a5a64fae0f99446ce5e5600c6069b07` |
| dom/001-boot-reload.json | `73119dc562786bf8da6185c3b3fcb290ffea22e6c83bdda365fb2cf4cc0d06f1` |
| console/001-boot-reload.log | `f8f1aa1adf8765dd358da29721ea343b1a1672d6cb41faaa363c5d1a7506ab3c` |

## Наблюдения

- console: 23 сообщения, **2 error**, 0 warnings:
  - `500 (Internal Server Error)` на `http://localhost:3000/beLive/src/services/parsing.service.ts:1`;
  - `Failed to fetch dynamically imported module: .../parsing.service.ts`.
- network: 527 запросов; внешних хостов 2 (инициированы приложением, не мной):
  - `fonts.googleapis.com` → 200;
  - `auth.mybelive.com/auth/refresh` → POST. Аккаунт не трогал, креды не вводил.
- DOM: 410 KB, readyState complete. Видимые контролы (из DOM): режимы «Концертный / Караоке / Репетиция / LIVE», кнопки Catalog / Play / Operator / Sync, темп −5% / +5%, «Upload Track», «Import Markers», плейлисты, поиск треков, чат-поле «Спроси меня что-нибудь...».
- Playwright profile: isolated; `chrome-belive-real` не использовался.
