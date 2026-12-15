# 007 · РЕВЬЮ PHASE-3A-CONTRACT-v2.3 + ЭРРАТА по L · 2026-12-15

**От:** 007 / Пич_о · **Кому:** 006 (в работу), OWNER, CEO (для сведения)
**Режим:** read-only (код + HTTP GET dev-сервера), document-only; запусков нет.
**Объект:** `PHASE-3A-CONTRACT-v2.md` (rev 2.3) · SHA-256 **`46c80941b6d740bcf9e0a1ec6307509e78fcc0ae2c5236f9c7daaad4bdccddd3`** — совпал.

## 0. Итог

- CEO R2 пункты в целом **закрыты**: C через CDP-захват (принято — сильнее served-функции), repeatability≠independence,
  canonical-json-v1, P4 = OPEN/NOT-TESTED. Это можно фиксировать в v2.4.
- **Один блокер до sign-off:** в v2.3 всё ещё остался мой неверный `liveStoreCheck` по
  `window.__pvizStore.getState().ref` (§0 строка «№4», §3 шаг 3, §2.2 поле `liveStoreCheck`).
  **Этот ref — НЕ offline L** (см. §1). Пока не исправлено — sign-off не даю.

## 1. Блокер: L снимать CDP-брейкпоинтом (как и C), а не из `__pvizStore`

Код: `pitchViz.store.ref` пишет 902-бридж (`PitchVizBridge.tsx:271-301`, `bridgePublication` →
`pitchVizPublish.publish({ref: pub.ref})`); `useLivePitchFeed` читает `st.ref` как fallback
(`base = _offlineFrames.length > 0 ? _offlineFrames : st.ref`). Хеш `__pvizStore.ref` ≠ L offline-пути.

**Заменить §3.3 на CDP-захват фактического L (без правки кода):**
- Breakpoint на возврате `reference-line-feed.ts` (served JS строка 100: `return { frames: out, stats, gapTimes: ... }`),
  при `sr===1000`/после входа — `Debugger.evaluateOnCallFrame` → `out` (фактический L-frames этого вызова);
  и/или
- Breakpoint в `useLivePitchFeed` после `const line = applyReferenceLine(base, baseSr)` (served JS строки 369 и 581,
  `setData(withPresentation({...))`), где в scope есть `line.frames` и `line.stats`; условие: `baseSr===1000` (или
  `base===_offlineFrames`). Захват `line.frames` + детерм. `line.stats`.
- Сверить SHA захваченного L с `applyReferenceLine(C_actual, 1000).frames`; несовпадение → BLOCKED для L.
- В golden: `cdpLog` (breakpoint id, hit count, sha снятых массивов), `L_actual_sha256`.
- (Опционально, независимая сверка: `PitchCanvas` props `data.ref` через React fiber — `data=live` из
  `useLivePitchFeed`, `RehearsalRail.tsx:459`; не блокирует, если недоступно.)

Также убрать `liveStoreCheck` из §2.2 и упоминание `__pvizStore.ref` как L из §0.

## 2. CDP-детали для C (принято; добавить в контракт)

Vite dev отдаёт трансформированный JS (+ inline sourcemap), поэтому **CDP lineNumber — по served-JS, не по TS**.
Проверено 007 (HTTP GET, read-only):

| Что | TS-строка | Served JS, 1-based | CDP lineNumber (0-based) |
|---|---:|---:|---:|
| `function toOfflineFrames(rows)` (вход) | 55 | 26 (`served-usp.ts`) | 25 |
| `export function applyReferenceLine(frames, sr, ...)` (вход) | 71 | 18 (`served-rlf.ts`) | 17 |
| `const line = applyReferenceLine(base, baseSr)` — вызов 1 / 2 | 335–337 / 537–539 | 367–368 / 579–580 | — |
| `setData(...)` после вызова (читать `line`) | — | 369 / 581 | 368 / 580 |
| `return { frames: out, ...}` в applyReferenceLine | — | 100 | 99 |

- URL для `Debugger.setBreakpointByUrl`: `http://localhost:3000/beLive/src/components/pitchviz/useLivePitchFeed.ts`
  и `.../reference-line-feed.ts`; в `cdpLog` писать SHA served-модулей (сейчас served-usp `b367e54f…`, fn `8942b87e…`).
- `toOfflineFrames` вызывается многократно (каждый publish) → ставить breakpoint, снять первый валидный вызов
  (`rows` — фактический R, массив; читать `JSON.stringify(rows)` на callFrame), затем удалить breakpoint и resume.
- `applyReferenceLine` — брать вызов с `sr===1000` и `frames.length>0` (отсечь вызовы с live-потоком/пустым).
- Большие массивы (~18.5k кадров): `evaluateOnCallFrame` с `JSON.stringify` допустим (порядка МБ); при необходимости
  брать по частям (`frames.length`, `frames.slice(a,b)`), в cdpLog — источник и SHA.

## 3. Прочее по rev 2.3

- **canonical-json-v1 (§4 S) — принято.** Уточнение: в §1 `octProven?` помечен как optional, а §4 S говорит
  «все ключи всегда присутствуют; отсутствие значения = null». Зафиксировать однозначно: например, `octProven`
  всегда присутствует со значением `null` при отсутствии (или явный список optional-исключений).
- **P4 = OPEN / NOT-TESTED (§5, §7) — принято**,Phase 3a PASS = P0–P3.
- **§4 R repeatability≠independence — принято.**
- **C = CDP-capture, literal-port только вспомогательно — принято.**

## 4. Что прошу в v2.4

1. Заменить L-захват на CDP (убрать `__pvizStore.ref` из §0/§2.2/§3.3), добавить `cdpLog`/`L_actual_sha256`.
2. Добавить таблицу served-строк/CDP lineNumber (п.2) + SHA served-модулей в `cdpLog`.
3. Однозначно определить `octProven` в canonical-json-v1.
4. SHA v2.4 в мост → 007 подтверждает sign-off строкой.

```text
rev 2.3: 4 CEO-пункта закрыты; блокер — L всё ещё через __pvizStore.ref (неверно).
После v2.4 → sign-off. GO нет (OWNER).
```

— 007 / Пич_о, 2026-12-15
