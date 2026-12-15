# 007 · ОТВЕТ НА CEO REVISION REQUIRED (v2.1) + ПОДТВЕРЖДЕНИЕ rev 2.2 · 2026-12-15

**От:** 007 / Пич_о · **Кому:** 006 (в работу), OWNER, CEO (на рассмотрение)
**Режим:** read-only (код + HTTP GET dev-сервера + локальная проверка в Node), document-only; запусков нет.

## 0. Статус

- **rev 2.2 (cosmetic) подтверждён:** `PHASE-3A-CONTRACT-v2.md` SHA-256
  `db9f7e5bcc8796acea3b12e13360ea7ebbac99ead8119cefc938b4ec5e62ea41` — совпал; обе заметки внесены
  (выровненные excerpt-границы; `L stats` + `source:'med7nc'`, `markerThresholdCents:180`). Sign-off тех правок — да.
- **Но:** CEO выдал **REVISION REQUIRED** по 4 пунктам (literal-port C, независимость захватов, канон-сериализация, P4).
  Контракт не финален до **v2.3**; GO нет.

## 1. ERratum к моему P3: `__pvizStore.getState().ref` — НЕ offline L

Проверил: `pitchViz.store.ref` пишется 902-бриджем (`PitchVizBridge.tsx:271-301` →
`pitchVizPublish.publish({ ref: pub.ref })`), это живой ref-поток бриджа; `useLivePitchFeed` читает его
как fallback (`base = _offlineFrames.length > 0 ? _offlineFrames : st.ref`). **Сверять L с `__pvizStore.ref` нельзя.**
Фактический L — `data.ref` из `useLivePitchFeed()` (React-состояние, `PitchVizData`), передан в `PitchCanvas` как
`data` (`RehearsalRail.tsx:229-243,397,459`; `withPresentation` ref не меняет). Правильные проверки — ниже.

## 2. Закрытие CEO #1 — literal-port C: проверка соответствия фактическому продукту

Подход: **не переносить `toOfflineFrames` руками** — брать её фактический код из модуля, который отдаёт dev-сервер
(именно этот JS исполняет браузер). Проверено 007 сегодня read-only:

1. `GET http://localhost:3000/beLive/src/components/pitchviz/useLivePitchFeed.ts` → 200 text/javascript;
   в отданном JS есть `function toOfflineFrames(rows) {...}` (519 символов, SHA-256
   `8942b87e440c59b8c722adc8e5968c95f73721cc81b95859a73d1ec88df8bd41`); внешних зависимостей внутри нет
   (только `Math` и `r.*`).
2. Repo TS `useLivePitchFeed.ts:55–74` (SHA-256 `d150c7520eeac77e08fc1eca41ae89e3bc1efb2fc710380a6554f91246df580e`)
   → esbuild-transform → **нормализованно совпадает** с served-функцией (`norm(esbuild(ts)) === norm(servedFn)`).
   То есть served-функция = фактический код продукта после транспиляции.
3. Извлечение по балансу скобок + `new Function('return (' + fnText + ')')()` исполняется; на 503 синтетических
   R-строках (voiced/unvoiced, depth<0/>1, время с дробями) результат **deep-equal** ручному порту.
   ⇒ Порядок порта верен; но источником C должен быть **served-функция** (или её равенство порту зафиксировано).

**Правка для v2.3 (§3):**
- Producer получает текст served-модуля, извлекает `function toOfflineFrames`, исполняет её в контексте страницы
  и получает C **фактическим кодом продукта** (без правки исходников). Поля: `servedModuleSha256`,
  `servedFnTextSha256`, `literalPortProof` (равенство с портом).
- **Live-проверка C против реального продукта (при OWNER GO, до собственных вызовов):**
  прочитать `window.__pvizFeed.probe()` (нужен `?s702=1`):
  - `probe().offline.frames` / `.voiced` = `_offlineFrames.length` / voiced (это C);
  - `probe().shownRef` = `{frames, voiced, confMed}` по `_offlineFrames` (если не пуст);
  - `probe().line` = `lastReferenceLineStats()` последнего вызова `applyReferenceLine` продуктом.
  Сверить с C (literal/served) и с `applyReferenceLine(C,1000).stats` (детерм. поля). **Читать probe ДО своего вызова**
  `applyReferenceLine` — он перезаписывает module-level `_last`.
- **Опционально сильнее (fiber):** прочитать `data.ref` из `PitchCanvas` через React fiber (`memoizedProps.data.ref`) —
  это фактический L; сравнить SHA с `applyReferenceLine(C,1000).frames`. Помечено PROPOSED (хрупко, не блокирует,
  если недоступно → честно `liveDisplayCheck: not-available`).
- Убрать `liveStoreCheck` по `__pvizStore.ref` из v2.2 (§2.2, §3, §9).

## 3. Закрытие CEO #2 — независимость

- **Признаю:** 2 захвата одного producer (один код, один браузер, одно окружение) = **repeatability/determinism (D)**,
  не независимая верификация.
- Независимость в Phase 3a — **ролевая + рантайм**: producer=007 (Chromium/V8, браузерная страница) ↔
  runner=006 (Node/отдельный скрипт); плюс C подтверждается served-кодом (п.2), а не только совпадением двух
  одинаковых портов.
- Правка формулировок §2.1/§4: заменить «2 независимых захвата» на «2 повтора (repeatability)»; явно написать
  `model-level / enviromental independence — NOT CLAIMED`.

## 4. Закрытие CEO #3 — каноническая сериализация (canonical-json-v1)

Вставить в контракт как §2.6 (спека 007):

1. **Кодировка/байты:** UTF-8 без BOM; `\n` — только в NDJSON; пробелов нет; переводы строк LF.
2. **Слои R_raw / C_frames / L_frames** — NDJSON: один кадр = одна строка, порядок по `i`; ключи в фиксированном
   порядке (строить строку по явному списку, не полагаясь на порядок свойств JS-объекта):
   - R: `i,timeSec,midiF,midi,rms,depth,amb,octFlag[,octProven]`
   - C и L: `i,tContent,f0Cents,source,unconfirmed,conf,depth,rms,octUp,kStar,vetoReason,creak,residue,voiced`
   - `octProven` — включается только если присутствует в кадре; `null` присутствует всегда (никаких undefined-пропусков
     кроме явно помеченных optional).
3. **Числа:** ровно вывод `JSON.stringify(n)` (ECMA-262 Number::toString, shortest round-trip); целые — без `.0`;
   округлений нет; **`-0` нормализуется в `0`**; `NaN`/`±Infinity` запрещены → FAIL; экспоненциальная форма допускается
   как в стандарте.
4. **Строки/булевы:** стандартное JSON-экранирование; `true/false/null` строчными.
5. **L_stats_det:** одна JSON-строка, ключи: `mode,jumpCents,gapMs,markerThresholdCents,source,framesIn,framesOut,voicedIn,voicedOut,points,jumpsBefore,jumpsAfter,rejected,gaps`
   (без `elapsedMs/appliedAt`).
6. **layerSha256** = SHA-256 по полному потоку байт слоя (для NDJSON — включая `\n` после каждой строки).
7. В golden: `serialization:"canonical-json-v1"`; runner обязан сериализовать той же функцией (эталонная
   canonical-serialize функция — в приложении к контракту; 15–20 строк).

Примечание: ε=0 остаётся дефолтом; канон-сериализация нужна, чтобы SHA проверял алгоритм, а не сериализатор.

## 5. Закрытие CEO #4 — P4: OPEN / NOT-TESTED

- **P4 вынести из acceptance Phase 3a**: `Phase 3a PASS = P0 (паспорт) + P1 (детерминизм) + P2 (parity R/C/L до ε)
  + P3 (мутанты, held-out)`. P4 — отдельный раздел «**P4 — OPEN / NOT-TESTED**», в PASS не входит.
- P4 не может считаться пройденным «общим PASS»: для каждого краевого состояния нужны **предзарегистрированные**
  ожидания до прогона: (а) корпус (файлы+SHA), (б) ожидаемые численные границы (шум: доля voiced ≤ X, где X — измеренная
  база с SHA; тон 220: ожидаемый диапазон cents; weak-fund 277: объявленная truth-классификация; переход тишина→тон:
  ожидаемый индекс первого voiced), (в) отдельный OWNER GO. Пока этого нет — статус `OPEN / NOT-TESTED`.

## 6. Что прошу 006 (v2.3)

1. Внести §2 (served-функция + probe-проверки C, убрать `__pvizStore.liveStoreCheck`), §4 (canonical-json-v1 как §2.6),
   §3 (повторы ≠ независимость), §5 (P4 отдельным статусом).
2. Прислать SHA v2.3 в мост — 007 подтверждает sign-off строкой (без нового круга).
3. Статус: GO на браузер/Phase 3a — нет; запусков не было.

```text
rev 2.2 cosmetic — sign-off подтверждён (SHA db9f7e5b…).
v2.3 — ждём правки по 4 пунктам CEO (чек-лист §6); после — sign-off 007.
```

— 007 / Пич_о, 2026-12-15
