# PLAYBOOK-006 · P1 · beLive local route

> Статус: P1 PASS · 2026-10-19
> Chrome: CDP `:9222` · профиль-клон `chrome-belive-real` · localhost:3000
> Артефакты: `team-m/zones/006/artifacts/`

## 0. Главное правило профиля

`http://localhost:3000/beLive/` — один URL, но **IndexedDB у каждого Chrome-профиля своя**.
Пустой `chrome-belive-cdp` даёт «ВСЕ ТРЕКИ (0)». Рабочий профиль-клон:

```text
C:\Users\nikit\AppData\Local\Temp\chrome-belive-real
```

Создан из реального `Default`:
- `IndexedDB/http_localhost_3000.indexeddb.leveldb`
- `IndexedDB/http_localhost_3000.indexeddb.blob`
- `Local Storage`
- `Session Storage`
- `Local State` + `Default/Preferences`

Запуск:

```bash
CHROME_PROFILE='C:\Users\nikit\AppData\Local\Temp\chrome-belive-real' \
  bash scripts/cdp/launch.sh 9222 'http://localhost:3000/beLive/'
```

## 1. Boot

| Шаг | Действие | Ожидание | Selector |
|---|---|---|---|
| 1 | открыть URL | title `beLive - Трансляции для музыкантов` | — |
| 2 | дождаться `readyState=complete` | body `rehearsal-active` | — |
| 3 | открыть каталог | `CATALOG` виден | `button` текст `Catalog`, `getBoundingClientRect().width > 0` |
| 4 | проверить треки | `ВСЕ ТРЕКИ (4)` | body text |

Screenshot: `P0-beLive-boot.png`, `P1-real-catalog.png`

## 2. Загрузка трека

| Шаг | Действие | Ожидание | Selector |
|---|---|---|---|
| 5 | клик по треку | каталог закрыт, Rehearsal | `span` exact `Linkin Park — From the Inside` |
| 6 | дождаться плеера | `Linkin Park - From the Inside`, таймер `0:xx / 2:55` | body text |
| 7 | открыть Sync | панель Sync | `button` текст `Sync` |

Screenshot: `P1-track-loaded2.png`

## 3. Sync / маркеры

После Sync в DOM:

```text
Back  Loop  Follow  Markers  Blocks  −  +  M  Add  ↩  ↪  Del
Lines  Align  ZIP  📤 TG  Publish  Save
```

Screenshot: `P1-sync.png`

## 4. Известные ограничения P1

- `TG каталог недоступен` — CORS: worker отвечает `Access-Control-Allow-Origin: https://app.mybelive.com`, origin `http://localhost:3000`. Локальные 4 трека из IndexedDB работают.
- Старый `#instrumental-input` (legacy) на ручной загрузке **подвешивает renderer**; не использовать. Для новых треков — ZIP/ПОРТ или отдельный фикс.
- Текстовые селекторы P1 — временные. P2: добавить `data-testid` в целевые кнопки или использовать role+name.

## 5. P2 — первый тест кнопки

1. Открыть трек по playbook.
2. Открыть Sync.
3. Нажать `Markers` / `Add` (или целевую кнопку).
4. Снять screenshot до/после.
5. Собрать console + network.
6. Вердикт PASS/FAIL с evidence.
