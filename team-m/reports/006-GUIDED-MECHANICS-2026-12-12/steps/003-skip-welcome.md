# STEP 003 · skip welcome

- **owner_instruction:** «показывай мне все что видишь»
- **action:** click `button.bl-welcome__skip-btn` («Пропустить →»)
- **state_before:** Welcome-экран поверх студии
- **state_after:** Welcome закрыт; студия активна; панель CATALOG открыта.

## Артефакты и SHA-256

| artifact | sha256 |
|---|---|
| screenshots/003-skip-welcome.png | `46d313eaba679476042cc5ef2558c7abaa5c56d50920a24820690c33e31b9fac` |
| dom/003-skip-welcome.json | `e2e0cffbac8656103c2147ae50264199863feca67b7ff8eb3a202f622ac1088d` |
| console/003-skip-welcome.log | `5b2b1d40bcf1ed49cd7c77c9b7aaae8cad7fc852d9cc47da07f2a9a811ef4bd1` |

## Что видно после шага (bodyText)

```text
beLive · Concert · Karaoke · beLive · Rehearsal · Live · Catalog
CATALOG · Close · ВСЕ ТРЕКИ (0) · Нет треков
МОЯ МУЗЫКА · ЗАГРУЗКА · Нажмите + на треке в каталоге
ПЛЕЙЛИСТЫ (0) · Prev · Next
Studio · Quest · Show · Split · Styles · Notes
Inst 100 · Voc 100 · −5 · 100% · +5 · VMix OFF · 🎤 OFF · Sync · Тон
```

- `welcome: false`; `catalogVisible` для `#catalog-btn`: false (кнопка скрыта, т.к. панель уже открыта).
- В каталоге **0 треков**.
