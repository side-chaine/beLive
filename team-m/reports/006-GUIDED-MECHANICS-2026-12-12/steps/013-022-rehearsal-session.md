# Rehearsal session log · steps 013–022 (autonomous watch)

**Время вахты:** старт 13:34 · лог 13:40

## Восстановление после рестарта MCP (013–016)

- MCP перезапустился после правки конфига → браузер открылся на `about:blank`, состояние (трек в IDB) потеряно: isolated profile.
- Один явный reload вылечил шторм `ERR_NETWORK_CHANGED` (~72 модуля).
- Каталог → ЗАГРУЗКА → ПОРТ → file chooser → `setFiles("/mnt/c/Users/nikit/Downloads/Metallica - The Unforgiven II.zip")` → импорт OK.
- **Права подтверждены:** прямой путь из Downloads больше не даёт `File access denied`.

## Вход в трек и транспорт (017–020)

- Клик по строке трека `M ▶ Metallica …` (`DIV[role=button]`) → открылась Репетиция.
- Экран: секции `Verse 1 (I II ∞) · Verse 2 (I II ∞) · Pre-Chorus ∞ · Chorus 1 (I II ∞) · … · Outro ∞`; транспорт `0:05 / 6:36`; панель AI Coach (Online, подсказки «Разбери структуру трека», «Где вход в припев?», «Что важно в бридже?»); «Готовлю карту вокала».

### RULE-001 · автозапуск
trigger: вход в трек из каталога → expected_ui: воспроизведение начинается само (позиция растёт; за ~50 с 0:05 → 0:55).

### RULE-002 · десинк индикатора Play/Pause
trigger: автозапуск → expected_ui: `aria-pressed` должен быть true. Факт: false при играющем треке. После явных кликов индикатор синхронизируется (`true` = играет).

### RULE-003 · пауза
trigger: клик Play/Pause при игре → позиция замирает (проверено: `2:03 → 2:03`), `aria-pressed=false`.

## Темп (021–022) · FAILED + диагностика

- `#bpm-down`, `#bpm-up`, `#bpm-value` существуют, `display:flex`, `visibility:visible`, но **layout 0×0** (`getBoundingClientRect` = нули) → Playwright timeout на кликах.
- `button:text-is("100%")` → **strict mode violation: 2 элемента** (дубль отображения 100%).
- `elementFromPoint` в (0,0) → `bl-header`. Кластер темпа в Репетиции фактически не разложен (0×0), хотя его текст попадает в `innerText`.

### ANOMALY-001
Темп-кластер нулевого размера: визуально/интерактивно недоступен, но текстово присутствует.

### ANOMALY-002
`[StemEngineSync] stem pan not supported by any engine (FR-007) — fader is inert` (console warning).

### ANOMALY-003
`[s702:v2] initFromMic failed: MicAcquireError … permission-denied` (headless, ожидаемо); внешние ресурсы (lrclib, mzstatic, telegram-widget) падают по сети.
