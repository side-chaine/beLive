# STEP 006 · open catalog

- **owner_instruction:** «тогда иди в каталог»
- **action:** click header-кнопки `Catalog` (единственный видимый контрол с этой подписью)
- **selector:** `button:has-text("Catalog"):not(#catalog-btn)`
- **state_before:** студия, каталог закрыт
- **state_after:** панель CATALOG открыта.

## Артефакты и SHA-256

| artifact | sha256 |
|---|---|
| screenshots/006-catalog-open.png | `73f4095d2633dfe15be8285de1d276285ccabb4681b255047bb793f84d77a78f` |
| dom/006-catalog-open.json | `498292da96f515526e0bd191bb2031423635444a4437e5aa0d500f67e7e6e89a` |
| console/006-catalog-open.log | `70ccf4f54844efbc702c699b722ab1169513f6ec5986c64dd2f0d6235f33abea` |

## Что видно в каталоге (bodyText)

```text
CATALOG · Close · ВСЕ ТРЕКИ (0) · Publish · Нет треков
МОЯ МУЗЫКА · ЗАГРУЗКА · Нажмите + на треке в каталоге
ПЛЕЙЛИСТЫ (0) · Prev · Next
```

- `catalogPanel: true`; `#catalog-btn` (нижняя панель) по-прежнему невидим.
- console: **0 errors, 1 warning** (`[auth] refreshSession failed: AbortError`, `auth.service.ts:52`).
- треков 0 → «включить трек» нечего; нужен трек в МОЯ МУЗЫКА или ЗАГРУЗКА.
