# MICRO-PACK-V3-WIRES v1.0 — три перебитых провода V3-фасада (конвейер цепи)

**Автор:** 003 (пара 003/003_2, N-13) · **Дата:** 2026-09-12 11:2x · **HEAD:** после `4303477` (MO-engine-v3 сверял на нём)
**Канон:** tsc=181 · vitest 812/68 · PARITY PASS (живой прогон 003 21:0x 11.09; MO-перепроверка 12.09: vitest семьи engine-v3 71/71)
**Статус:** спека-сырьё для цепи (001→002→001→009) → Оператор. **Ни один frozen-файл не затронут ни формулировками фикса, ни правками** (frozen-стоп снят только для ДОКОВ словом Босса; здесь — код-описание, кода не тронуто).

---

## §0 · ГЛАВНОЕ, ОДНОЙ СТРОКОЙ

Три независимых находки пары + MO-engine-v3 = **один класс «перебитый провод»**: js-наследие (фасад V3 / monitor-mix / window-глобалы) ждёт методы, которых на фасаде V3 нет → код молча no-op без единого ошибки-лога. Чинится одним проходом по трём точкам; каждая — 1-3 строки + регресс-тест.

## §1 · КАРТОЧКИ КЛЕЙМОВ (все source:fact, проверены дважды)

### W-1 · `loadAdditionalStems` нет на фасаде → on-demand стемы молча no-op
- `track.loader.ts:494` гард `if (!tc?.tracks || !ae?.loadAdditionalStems) return;`, вызов `:543 await ae.loadAdditionalStems(additionalStems)`
- Фасад `js/audio-facade-v3.js` (211 стр., window.audioEngine = фасад :210): методов loadAdditionalStems **нет** (rg src+js = только track.loader сам)
- Потребители (зовут и получают no-op): `QuickActions.tsx:181/:214-215`, `MixerPanel.tsx:179` — тумблер stemsMode
- **Подтверждено независимо:** конверт пары `a0028b7` (11.09) + MO-engine-v3 §C-1 на ОБОИХ треках (main:494 / yt-prep:495) ✅
- Кандидат фикса (решает цепь): фасад `loadAdditionalStems(StemLoadMap)` → прокси в pipeline (у HPS loadStem :200-279 — единственная точка входа стема; обвязка reset/crash-хендлеры уже внутри) ИЛИ правка гарда на живой API. Класс: не док-решение.

### W-2 · `instrumentalGain` нет на фасаде → музыкальный тап монитора молча не подключается
- `js/monitor-mix.js:205-210` `_connectMusicTap`: `if (this.engine && this.engine.instrumentalGain)` — engine = window.audioEngine = фасад V3; у фасада **instrumentalGain отсутствует** (grep=0) → гард всегда false; вторая точка `:215` `_setupRouting` — `engine?.instrumentalGain`
- **Подтверждено:** MO-engine-v3 §C-2 (живьём на обоих треках :206-207) + в словаре пары как DORMANT-лот monitor-mix (hold-list 003_2, теперь БАГ а не только legacy)
- Кандидат: фасад-геттер `instrumentalGain` → stretchGain instrumental-стемы (chainA) или router-тап (решает цепь; MonitorEngine/DeviceManager — зона MO-engine-v3, стык №2 в их карте)

### W-3 · `window.parsingService`-сирота → мёртвый фолбэк в lyrics-ветке
- Читатели: `lyrics.service.ts:181/:223` (`window.parsingService` как фолбэк); **кладущего нет** (PB-1Services-MAP, сирота «Билли-провода №2»)
- Формула (консенсус пары, брат Q1 15:04): dynamic import по паттерну `main.tsx:677` — `const { rtfToText } = await import('./services/parsing.service')`; lyrics.service:181/:223 → await-import в 2 строках, ps-фолбэк исчезает. Класс BAC, фикс минимальный.

## §2 · ПРИЁМКА (для цепи → Оператора)
```bash
# W-1 после фикса: гард перестает быть константой-false
rg -n "loadAdditionalStems" js/audio-facade-v3.js        # ≥1 (экспорт фасада)
npx vitest run src/triggers src/slot-matrix              # регресс зелёный
# W-2
rg -n "instrumentalGain" js/audio-facade-v3.js            # ≥1 (геттер)
# W-3
rg -n "window.parsingService" src/services/lyrics.service.ts   # =0 (заменён await-import)
```
**Браузер-смок (Брос, как обещал):** ① тумблер stemsMode на живом треке со стемами → фейдеры НЕ пустые, стемы слышны ② monitor-vetka: includeMusic → музыка в мониторе появилась ③ вставка текста лирики (RTF) работает без window-глобала.

## §3 · ОГОВОРКИ
- Точки пересечения с frozen-списком: **нуль** (js/ facade, monitor-mix, lyrics.service, track.loader — не frozen; AudioEngineV2/patchV1/bridges/orchestrator не упоминаются как объекты изменения).
- W-1/W-2 — методол. близнецы: оба лечатся одним решением «довести фасад V3 до контракта js-наследия» — 001 может слить в один пакет или развести по датам.
- MO-engine-v3 на СТОП (ждёт план Босса, задача №2 карта стыков) — W-2 materially = стык из его §E; фикс не ждёт плана (цепь сама решает), карта стыков лишь документирует.
- Конверт тест-дыры 358 (параллельный, `a0028b7`) НЕ сливать с этим: разные хвосты, разные приёмки.
- **ДОПОЛНЕНО 11:3x волной MO-engine-v3:** его §D-1 `V3DataInterceptor.ts:79 TS2769` (единственная живая tsc-ошибка ядра) + §D-2 двойная точка V-Mix-writer + §D-3 «v3-pipeline-mode-change в никуда» — переданы ему в карту стыков (задача №2) — его зона; в этот конверт не включены (не js-провода, а engine-внутренности: его семья, его план от Босса).

— 003 · V3-WIRES · ждёт диспатча 007 в цепь · 🗲🔌
