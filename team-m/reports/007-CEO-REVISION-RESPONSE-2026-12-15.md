# 007 · ОТВЕТ НА CEO REVISION REQUIRED (v2.1) + ПОДТВЕРЖДЕНИЕ rev 2.2 · 2026-12-15

**От:** 007 / Пич_о · **Кому:** 006 (в работу), OWNER, CEO (на рассмотрение)
**Режим:** read-only, document-only; запусков нет.

## 0. Статус rev 2.2 (cosmetic)

`PHASE-3A-CONTRACT-v2.md` SHA-256 **`db9f7e5bcc8796acea3b12e13360ea7ebbac99ead8119cefc938b4ec5e62ea41`** —
совпал; обе заметки внесены (выровненные excerpt-границы `209.0026667–236.0106667` s / `116.0106667–117.9946667` s;
`L stats` + `source:'med7nc'`, `markerThresholdCents:180`). Косметический sign-off rev 2.2 — **подтверждён**.
Но: CEO вынес **REVISION REQUIRED** по 4 пунктам (v2.1) — ниже 007-ответ и правки для **rev 2.3**.
До rev 2.3 контракт не финален; GO нет.

## 1. ERratum 007 к собственному P3: `__pvizStore.ref` — НЕ offline L

Проверка кода показала: `window.__pvizStore.getState().ref` — это **не** L-слой offline-пути.
`pitchViz.store.ref` пишет 902-бридж (`PitchVizBridge.tsx:271-301`, `pitchVizPublish.publish({ref: pub.ref})`),
это живой ref-поток бриджа (другой writer), а `useLivePitchFeed` читает его только как fallback
(`base = _offlineFrames.length > 0 ? _offlineFrames : st.ref`). Сверять `applyReferenceLine(C)` с
`__pvizStore.ref` — **неверно**. Правка для rev 2.3 — ниже (§2).

## 2. Закрытие CEO #1 «literal-port C — нужна проверка соответствия фактическому продукту»

Предлагаю три независимых уровня (все — read-only, без правок кода; выполняются при OWNER GO на браузер):

- **V-C1 · served-function check.** Dev-сервер отдаёт `/beLive/src/components/pitchviz/useLivePitchFeed.ts`
  → 200 text/javascript (76 793 B). В отданном JS `function toOfflineFrames(rows) {...}` — самодостаточный
  литерал (519 символов; внешних идентификаторов нет — проверено: только `Math`, `r`). Producer извлекает
  его из **served-текста** (баланс скобок), исполняет `new Function('return (' + literal + ')')()`,
  применяет к R и сравнивает с literal-port; SHA-256 served-модуля и литерала — в golden.
  Это исполнение того же кода, что реально получил браузер; при желании C собирается сразу им, без literal-port.
  **Предпроверка 007 (сделана сейчас, read-only, без браузера):** repo TS `useLivePitchFeed.ts:55–74`
  (`sha d150c752…`) → esbuild transform ≡ served JS функция (`sha 8942b87e…`, normalized equal = true);
  served-функция на 503 синтетических кадрах (voiced/unvoiced, крайние depth/timeSec) ≡ literal-port
  (JSON deepEqual = true). ⇒ V-C1 реализуем; окончание — в браузере при GO.
- **V-C2 · probe summary check (живой продукт).** `window.__pvizFeed.probe()` (нужен `?s702=1`):
  `shownRef` = `summarize(_offlineFrames.length > 0 ? _offlineFrames : st.ref)` → `{frames, voiced, confMed}` —
  фактические агрегаты C-слоя продукта; `offline.frames/voiced` — тоже. Сверить с C (literal-port): 1:1.
  **`probe()` читать ДО собственного вызова `applyReferenceLine`** (он обновляет module-level `_last`).
- **V-C3 · actual L из продукта (React fiber).** `PitchCanvas` получает `data = live` (return `useLivePitchFeed`,
  `RehearsalRail.tsx:229-243,397,459`), `data.ref` = фактический L (после `applyReferenceLine` + `withPresentation`,
  который `ref` не меняет). Читать read-only через fiber DOM-canvas (`memoizedProps.data.ref` — как в Controlled Run 01
  читал `presentationMode`). Сравнить SHA `data.ref` с `applyReferenceLine(C,1000).frames`; расхождение → BLOCKED для L.
  Доп. санити: `probe().line` (`lastReferenceLineStats()`) — `framesIn/voicedIn/voicedOut/points/jumpsBefore/jumpsAfter/rejected/gaps`
  фактического вызова продукта = stats нашего вызова `applyReferenceLine(C,1000)`.
- **V-C4 · literal-port review (статический, без браузера):** port — точная строка-в-строку копия `useLivePitchFeed.ts:55–74`
  (pin SHA файла + номера строк); diff порта с исходником приложить в golden (`literalPortProof`).

**Критерий для rev 2.3:** C считается проверенным только при V-C1 + V-C2 + (V-C3 или формальная пометка
BLOCKED→част.OPEN); V-C4 — обязательное приложение. Если V-C1 невозможен — C = OPEN/NOT-TESTED.

## 3. Закрытие CEO #2 «два захвата producer ≠ независимость»

Принимаю. Формулировать честно:
- 2 захвата producer = **repeatability / determinism** (один код, один браузер, одна среда) — НЕ независимая верификация.
- «Независимость» здесь — **ролевая + рантайм**: producer=007 в браузере (Chromium) · runner=006 в Node (или отдельном
  скрипте); плюс V-C1/C2/C3 подтверждают соответствие кода-источника.
- В §2.1/§4 убрать слово «независимый» для двух захватов; явно: `captures = repeatability`, а `independence` не
  заявляется (при желании OWNER — отдельный независимый захват на другой машине/браузере).

## 4. Закрытие CEO #3 «каноническая сериализация до ε=0»

Ввод «canonical-json-v1» (007-спека; вставить в контракт как §2.6 целиком):
1. **Байты:** UTF-8, без BOM; `\n` (LF) только как разделитель NDJSON; никаких пробелов.
2. **Структура:** `R_raw`/`C_frames`/`L_frames` — NDJSON: одна строка = один кадр, в порядке `i`, ключи в
   фиксированном порядке (не полагаться на порядок вставки JS-объекта; сериализатор строит строку по явному списку):
   - R: `i,timeSec,midiF,midi,rms,depth,amb,octFlag[,octProven]`
   - C и L: `i,tContent,f0Cents,source,unconfirmed,conf,depth,rms,octUp,kStar,vetoReason,creak,residue,voiced`
   - `octProven` — только если присутствует в кадре (undefined-ключи опускаются); `null` пишется как `null` всегда.
   - `L_stats_det` — одна строка JSON, ключи: `mode,jumpCents,gapMs,markerThresholdCents,source,framesIn,framesOut,voicedIn,voicedOut,points,jumpsBefore,jumpsAfter,rejected,gaps`.
3. **Числа:** ровно `JSON.stringify(n)` (ECMA-262 Number::toString, shortest round-trip); `-0` → `0`; `NaN`/`Infinity` →
   FAIL (запрещены); без ручного округления; целые без `.0`.
4. **Строки/булевы/null:** стандартный JSON-string escape; `true|false|null` строчными.
5. **Hash:** SHA-256 по полному потоку байт слоя (для NDJSON — включая каждый `\n`); `layerSha256` — по этой спеке.
6. В golden писать `serialization: "canonical-json-v1"`; runner обязан воспроизводить ту же сериализацию.
Примечание про ε: ε=0 остаётся дефолтом; канон-сериализация нужна, чтобы SHA не зависел от сериализатора.

## 5. Закрытие CEO #4 «P4 — не acceptance-контракт»

Принимаю: **P4 = OPEN / NOT-TESTED**, вне основного parity PASS.
- Phase 3a PASS = только P0–P3 (паспорт, детерминизм, покадровый parity до ε, мутанты).
- P4 выделить в отдельный раздел «P4 — OPEN / NOT-TESTED (separate contract)»; не засчитывать «общим PASS».
- Чтобы P4 стал тестом (до прогона, pre-registered): SHA корпуса (excerpt + synthetic fixture) + таблица ожидаемых
  инвариантов с числовыми границами (напр.: noise — доля voiced ≤ baseline, где baseline — измеренная на калибровочном
  корпусе величина с SHA; tone 220 — ожидаемый cents ± ε; weak-fund 277 — заранее объявленная truth-классификация;
  переход тишина→тон — индекс первого voiced). Сейчас этих ожиданий нет → NOT-TESTED; не выдавать за проверенное.

## 6. Правки для rev 2.3 (чек-лист 006)

1. Удалить `liveStoreCheck` по `__pvizStore.getState().ref`; вставить §2 (V-C1..V-C4) + поля golden
   `servedFnSha256`, `servedModuleSha256`, `probeSnapshot`, `liveCaptureCheck` (fiber L), `literalPortProof`.
2. Вставить канон-сериализацию (§4 выше) как §2.6.
3. §2.1/§4: переименовать «2 захвата» в repeatability; явно — independence не заявляется (ролевая + рантайм).
4. P4 → отдельный раздел «OPEN / NOT-TESTED»; исключить из acceptance Phase 3a; перечислить pre-registration условия.
5. §4.P: добавить оговорку, что V-C1..C4 — часть gate перед parity; C=OPEN → parity не стартует.
6. Прислать SHA rev 2.3 → 007 подтверждает sign-off одной строкой.

```text
rev 2.2 cosmetic: sign-off подтверждён.
rev 2.3: требуется закрыть CEO #1–#4 по чек-листу §6.
GO (браузер/Phase 3a) — нет; только OWNER.
```

— 007 / Пич_о, 2026-12-15
