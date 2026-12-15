# STEP 004 · catalog click attempt (FAILED)

- **owner_instruction:** «показывай мне все что видишь»
- **action:** попытка click `#catalog-btn`
- **state_before:** студия, каталог уже открыт (шаг 003)
- **state_after:** приложение размонтировалось (пустая страница).

## Артефакты и SHA-256

| artifact | sha256 |
|---|---|
| screenshots/004-catalog.png | `e1df003377f513090ae587b6090a58f0fa49a77a6c3da2979ee6395c347d0e98` |
| dom/004-catalog.json | `4da61f252ed0e2008270a964c5a12943019f361c5a31855c3db560d63e8f1a01` |
| console/004-catalog.log | `15a50393986eba810f60a9cf4fa3ca18996fada743e4c72900f1388fd4c7ea26` |

## Ошибка клика (retry НЕ делался)

```text
TimeoutError: browserBackend.callTool: Timeout 5000ms exceeded.
waiting for locator('#catalog-btn')
locator resolved to <button id="catalog-btn">Catalog</button>
element is not visible
```

Кнопка невидима, потому что панель каталога уже открыта. Клик не произошёл.

## Параллельное падение приложения

Консоль того же окна:

```text
[ERROR] 500 (Internal Server Error) @ http://localhost:3000/beLive/src/hints/HintLayer.tsx:1
Failed to fetch dynamically imported module: .../hints/HintLayer.tsx
[WARNING] An error occurred in one of your React components...
[LOG] [TriggerVisualService] disposed
[LOG] [BillyBridge] disposed
```

Причина та же: мёртвый esbuild в dev server → `.tsx` не трансформируется → dynamic import падает → React размонтировал приложение.

## Состояние DOM после падения

```json
{ "catalogVisible": false, "bodyText": "BPM data by GetSongBPM" }
```

## Вывод

До перезапуска dev server дальнейшие шаги BLOCKED. Failed-артефакты сохранены, не удалены.
