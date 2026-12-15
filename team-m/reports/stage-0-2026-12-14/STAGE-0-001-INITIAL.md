# STAGE-0 · PASS 1 · 001 · INITIAL ARCHITECTURE MAP

**Session:** `ses_d8c5ba4c9ffeHHRQ8ZcQg5Vg2J` · **Model:** `opencode-go/qwen4-max` · **Date:** 2026-12-14
**Input:** `STAGE-0-EVIDENCE-PACKET.md` SHA-256 `a03078e8e442f52ad953771415deef7d49b6e51d2aa5f4f3915eff21cd8c9a93`
**Blind:** PASS 2 (002) получил только пакет; этот ответ в рабочем дереве до завершения PASS 2 не сохранялся.

---

TRUNCATED: no

РЕШЕНИЕ: Pitch = стор с единственным писателем + бридж-якорь клока + вьюпорт вне React. Три опасных места: sr-фолбэк/частичные публикации (ошибочный вывод), живой якорь без rate-компенсации (ошибочный вывод), F1-provenance на честном слове (необратимость). Все ссылки ниже прочитаны мной сегодня в рабочем дереве.

КАРТА
M1 · Живые данные пишутся только через `pitchVizPublish`; стор создан без сеттеров, все `setState` внутри publish-объекта · src/stores/pitchViz.store.ts:119,125-198 · FACT · VERIFIED
M2 · Бридж владеет буферами и клоком: якорь ctx→transport, generation++ при seek/pause/rate/смене tap, публикация по таймеру · src/sandbox702/PitchVizBridge.tsx:243-244,265-304,372-377,449,452-477 · FACT · VERIFIED
M3 · RehearsalRail владеет вьюпортом (вне React), surface и presentation; `shared` только при VERIFIED, а значение — литерал `'PROVISIONAL'` (структурный запрет MTA §5) · src/components/RehearsalRail.tsx:44,370,373-386,417 · FACT · VERIFIED
M4 · Цепь времени: ctx-сек → транспорт-сек (src/sandbox702/pitch/pitchviz.ts:116-118) → tContent: live=мс sr1000 (Bridge:134,281), F1=сэмплы (f1-source.ts:53-55) → tSec=tContent/meta.sr → X через окно вьюпорта (session-viewport.ts:60-99) · FACT · VERIFIED
M5 · F1: singleton сервиса + IDB `f1_vocal_map_v1:<key>`, ключ = trackId+sha+версия+params · f1-precompute.service.ts:64,171-177; f1-persistent-cache.ts:12,92-114 · FACT · VERIFIED
M6 · Границы: аудио-граф вне репо (`window.audioEngine`/`__belive.pipeline`, Bridge:109-117); V2-движок только DEV, прод = legacy PitchEngine (createPitchEngine.ts:18); frozen-список принят по пакету §E без перепроверки · FACT · VERIFIED (кроме frozen — PARTIAL)

ОПАСНОЕ МЕСТО 1 — смешение клоков на границе стора (ошибочный вывод, латентно)
D1a · `requireMeta` молча подставляет sr=44100 при отсутствии sr/clockMap — тот же класс, что инцидент B1 «уезд в 44 раза», описанный в самом коде · src/components/pitchviz/contract.ts:112; pitchViz.store.ts:154-157 · FACT · VERIFIED
D1b · `publishRef` заменяет meta целиком, но оставляет прежний voice; `publishVoice` пишет без validatePublish/isMonotonic — INV-01/03 закрыты не на всём API · pitchViz.store.ts:167-173,186-188 · FACT · VERIFIED
D1c · В проде у обоих методов нет вызывающих (grep по src: только `__tests__`) — ружьё заряжено, не стреляет; риск активирует любой новый писатель · grep `publishRef(|publishVoice(` · FACT · VERIFIED; последствие INFERENCE · NOT-TESTED

ОПАСНОЕ МЕСТО 2 — живой якорь времени (ошибочный вывод, активный путь)
D2a · `ctxTimeToTransportSec` без члена playbackRate: при rate≠1 голос дрейфует на (rate−1)·Δt между переякорями; rate-событие якорит один раз, дальше дрейф копится · pitchviz.ts:116-118; Bridge:466-469 · формула FACT · VERIFIED; дрейф INFERENCE · NOT-TESTED (QA seek/rate NOT-REACHABLE, пакет §D)
D2b · Seek |Δ|≤0.35 с не переякоривает — до 350 мс ошибки времени кадра (~30 px при 11.4 мс/px из пакета §C) · Bridge:462 · порог FACT · VERIFIED; px-оценка INFERENCE
D2c · latencySec=0/measured=false по умолчанию; неизвестный inputLatency молча становится 0; R1b «один ctx» доказан только для V2/DEV, прод-клок legacy не проверен · Bridge:260-261,426-427; PitchEngineV2Adapter.ts:524-525,550-553; createPitchEngine.ts:18 · FACT · VERIFIED; прод-последствие NOT-TESTED

ОПАСНОЕ МЕСТО 3 — F1 provenance и персистентный кэш (необратимость/утечка состояния)
D3a · `ensureF1Source` не заполняет contentHash/algorithmVersion — provenance появляется только на границе сервиса; INV-10 PARTIAL подтверждён кодом · f1-source.ts:36-37,173-181; f1-precompute.service.ts:230-235 · FACT · VERIFIED
D3b · IDB-запись проверяется на самосогласованность, не на истинность: самосогласованная запись с чужим контуром будет принята; хэша самого контура нет нигде · f1-persistent-cache.ts:53-90,168-173 · FACT · VERIFIED; приём подложной записи INFERENCE · NOT-TESTED
D3c · `F1_ALGORITHM_VERSION` — ручной литерал, ключ кэша зависит от него; смена детектора без bump = старый контур живёт в IDB вечно через сессии, машинного гейта нет (INV-15/16) · f1-source.ts:13-14; f1-persistent-cache.ts:105-113 · FACT · VERIFIED; последствие INFERENCE · NOT-TESTED

ПОПРАВКА К ПАКЕТУ: §C «sr=44100/48000 у F1» неточно для продуктового пути — decode запинен на rate OfflineAudioContext `opts.sampleRate ?? 48000` (upcoming-notes.ts:855), params кэша из того же default (service:54) → совпадают, механизм INV-09 жив · FACT · VERIFIED.

ПОЧЕМУ ИМЕННО ЭТИ ТРИ: по одному на каждый класс риска диспатча — D2 ошибочный вывод на активном пути, D1 ошибочный вывод через открытую API-границу, D3 необратимое персистентное состояние. Реализацию не предлагаю, код не менял.
