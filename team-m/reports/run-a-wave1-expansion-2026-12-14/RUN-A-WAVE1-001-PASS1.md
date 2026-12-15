# RUN A · WAVE 1 · PASS 1 · 001

**Session:** `ses_d8bd8be15ffewFIHx20bOBQopp` · **Model:** `opencode-go/qwen4-max` · **Date:** 2026-12-14
**Input:** WAVE1-TASK/WHITELIST-MAP/QUESTIONS/ERRATA + Run A PASS 1/2/3 как история + ровно два исходника.
**Execution datum:** `pitchviz.ts` `60143857cffcf5739c8970e3b5a160402d60bb2ddf35301c13fe2de6332ca9bf` · `config.ts` `2723a912466d7cc65f49934eecb4ea3c026f7a1012387665e8662906535e4162`.
**Blind:** PASS 2 не запускался; этот отчёт не передавался никому.

---

TRUNCATED: NO

Протокол: прочитаны 4 файла пакета, 3 отчёта Run A (как история), W1 `pitchviz.ts` (372 строки) и W2 `config.ts` (39 строк) целиком; третий исходник не открывал; код не менял. Строки 372/39 совпадают с WHITELIST-MAP; SHA byte-level не пересчитывал (bash deny по MAP §4) — опираюсь на execution datum `60143857…`/`2723a912…`. Формат-конфликт канона «≤40 строк» с диспатчем (9 полей × claim) решаю как Run A PASS 1: следую диспатчу, плотно. Расхождений с диспатчем по сути нет. Легенда: **W1** = pitchviz.ts, **W2** = config.ts; ссылки Run A — только история, не доказательства.

---

## W1-Q1 · Time-domain conversion

ID: W1-01
CLAIM: В файле ровно 5 мест преобразования времени: `ctxTimeToTransportSec` W1:116-118 (live, ctx-сек→транспорт), `transportSecToCtxTime` W1:121-123 (обратная), `tContentToTransportSec` W1:157-159 (offline, сэмплы→сек), `transportSecToTContent` W1:162-164 (обратная, `Math.round`), `unitsToTransport` W1:291-311 (границы единиц через offline-формулу + `toFixed(4)`).
STATUS: CONFIRMED · TYPE: FACT · SELF-VERIFIABLE: YES
EVIDENCE: W1:117 `m.transportAnchor + (ctxTime - m.ctxAnchor) - m.latencySec`; W1:122 `transportSec - m.transportAnchor + m.ctxAnchor + m.latencySec`; W1:158 `(tContent - cm.tContent0) / cm.sr + cm.offsetSec`; W1:163 `Math.round((transportSec - cm.offsetSec) * cm.sr) + cm.tContent0`; W1:298-302 (fallback `cm.tContent0 + span[i]*hopSamples` при отсутствии кадра, `Math.min(span[1], frames.length-1)` — кламп индекса, не кадров).
COUNTERARGUMENT: полнота — только в пределах файла; вызывающие могут конвертировать до/после.
MISSING: граф вызовов (BR/ADP вне области).
IMPACT ON PREVIOUS CLAIMS: закрывает «формула вне whitelist» для A1.3/A2.1(3)/R2-06(6).

ID: W1-02
CLAIM: Преобразования perf-origin → AudioContext-origin в файле НЕТ: `LiveClockMap` не содержит perf-якоря (поля :88-100: ctxAnchor/transportAnchor/latencySec/measured/generation/fwd); `performance.now`/`perfAnchor` не встречаются нигде; `ctxTimeToTransportSec` принимает голое число без тега домена и без ветвлений по происхождению.
STATUS: CONFIRMED (scoped: этот файл) · TYPE: FACT · SELF-VERIFIABLE: YES (негативный поиск по 372 строкам)
EVIDENCE: W1:88-100, W1:116-118 — тело аффинное, единственная операция над входом: вычитание ctxAnchor.
COUNTERARGUMENT: конверсия может выполняться вызывающим ДО подачи в функцию — файл этого не исключает.
MISSING: BR/ADP (вне области; история A1.3/R2-02 утверждает, что не выполняется — как история, не доказательство).
IMPACT ON PREVIOUS CLAIMS: усиливает A2.2/R2-07/RC-10 до 9 файлов; снимает контраргумент R2-02/RC-01 «конвертер может нормализовать perf» — внутри конвертера нормализации нет.

ID: W1-03
CLAIM: Для входа любого происхождения формула ведёт себя одинаково: аффинное отображение с наклоном 1; perf-вход даёт результат, сдвинутый на постоянную (perfSec−ctxSec) = задержка создания ctx + suspended-периоды; ошибок/клампов/проверок диапазона нет; NaN/Infinity проходят насквозь.
STATUS: CONFIRMED (поведение формулы) / NOT-DETERMINABLE (величина сдвига — runtime) · TYPE: FACT+INFERENCE · SELF-VERIFIABLE: YES (формула), NO (величина)
EVIDENCE: W1:117 — нет условий; W1:108 default `latencySec ?? 0`, W1:109 `measured ?? false` — единственные «защиты» это дефолты, не ветви.
COUNTERARGUMENT: если ctx создан при навигации и не suspend-ился, сдвиг мал и дефект невидим («счастливый прогон»).
MISSING: runtime perf−ctx; время создания ctx.
IMPACT ON PREVIOUS CLAIMS: механизм A1.4/R2-02 теперь статически замкнут на стороне конвертера; величина остаётся RUNTIME-REQUIRED.

ID: W1-04
CLAIM: Отдельной ветви для `no_pitch`/не-pitch в преобразованиях НЕТ: все конвертеры — скалярные функции числа, кадра не видят. Покадровые функции файла (`isVoicedFrame` :177-178, `refusedByMask` :182-185, `maskStats` :187-197, `seamReason` :234-239, `buildSeams` :254-288) классифицируют отказ/озвученность, но НЕ трогают timestamp и порядок кадров. `isLiveFrameFresh` :126-128 фильтрует только по `generation === m.generation` (undefined → false), не по pitch-статусу.
STATUS: CONFIRMED · TYPE: FACT · SELF-VERIFIABLE: YES
EVIDENCE: перечисленные тела; ни одно не принимает решение по `f0/voiced` в отношении времени.
COUNTERARGUMENT: вызывающий может отбрасывать отказы до конвертации — файл этого не видит.
MISSING: ADP/BR (кто и с каким timestamp подаёт отказы).
IMPACT ON PREVIOUS CLAIMS: см. W1-14/16 (RC-02).

## W1-Q2 · Latency multiplicity

ID: W1-05
CLAIM: Display-путь в этом файле: `latencySec` применяется РОВНО ОДИН раз за вызов — единственное исполняемое вычитание W1:117. Прочие вхождения: :94 (поле), :103 (тип opts), :108 (присвоение c дефолтом 0), :111 (текст fwd — не исполняется), :122 (ПРИБАВЛЕНИЕ в обратной функции). Других вычитаний latency в файле нет; offline-путь (:158) latency-члена не содержит вовсе, `ClockMap` (:131-141) поля latency не имеет.
STATUS: CONFIRMED (кратность на вызов, scoped) · TYPE: FACT · SELF-VERIFIABLE: YES
EVIDENCE: полный список вхождений `latencySec` выше; `tContentToTransportSec` :158 — без latency.
COUNTERARGUMENT: кратность НА КАДР зависит от числа вызовов в графе (round-trip ctx→transport→ctx дал бы net 0); вызывающие вне файла.
MISSING: BR (сколько вызовов на кадр; история BR:124 — один, как история).
IMPACT ON PREVIOUS CLAIMS: закрывает display-половину RC-13 в границах файла; A3.1(d)/R2-09 «формула вычитания не видна» — теперь видна.

ID: W1-06
CLAIM: Вычитание :117 БЕЗУСЛОВНО: флаг `measured` в файле нигде не читается исполняемо (только запись :109 и объявления :96/:103); гейта по measured/source-role/типу кадра нет. Нулевой эффект при неизмеренной задержке достигается значением (default 0, :108), а не ветвью.
STATUS: CONFIRMED · TYPE: FACT · SELF-VERIFIABLE: YES
EVIDENCE: W1:108-109, :117; негативный поиск чтений `measured`.
COUNTERARGUMENT: потребитель `measured` может жить вне файла и не вызывать конвертер при measured=false — файл этого не исключает.
MISSING: вызывающие.
IMPACT ON PREVIOUS CLAIMS: закрывает условие RC-18 «если gated по measured» — НЕ gated; контраргумент A3.3 «при inputKnown=false эффект нулевой» подтверждается механизмом дефолта, но только если вызывающий передаёт 0.

ID: W1-07
CLAIM: Lookup/reference-пути в файле НЕТ; выражение `look = tContentSec - deltaSec` отсутствует (негативный поиск). Семантика второго аргумента lookup и кратность commit в lookup по этому файлу НЕ определимы. Offline reference-конвертация (:158) latency не применяет (0 раз).
STATUS: NOT-DETERMINABLE (lookup) / CONFIRMED (отсутствие в файле; 0 применений в offline-пути) · TYPE: FACT · SELF-VERIFIABLE: YES (отсутствие), NO (семантика)
EVIDENCE: W1:131-164 — весь offline-блок без latency; тела :345-372 и :254-288 lookup не содержат.
COUNTERARGUMENT: «reference-путь» может означать offline-конвертацию — тогда ответ 0; но вопрос про `look=…` — это другой модуль.
MISSING: семантика `RefTrack.lookup/push`, состав `deltaSec`.
REQUEST: `src/sandbox702/pitch/context.ts` · реализация lookup и deltaSec — закрыть удар 3 (A3.2/R2-10/RC-13 lookup).
IMPACT ON PREVIOUS CLAIMS: RC-13 остаётся открытым наполовину; контраргумент R2-10 «lookup как диапазон» не снят.

ID: W1-08
CLAIM: Input- и output-latency в файле НЕ разделяются: единый скаляр `latencySec`, состав неизвестен (композиция вне файла). Конвертер роле-агностичен: параметра source-role нет, ветвей нет — любой вход (voice или ref) получает одно и то же вычитание. Применяется ли input-плечо к ref — зависит от того, передаёт ли вызывающий одну карту на оба потока (вне файла).
STATUS: CONFIRMED (роле-агностичность, отсутствие разделения) / NOT-DETERMINABLE (состав скаляра; общая карта) · TYPE: FACT+INFERENCE · SELF-VERIFIABLE: YES (тело), NO (предпосылка общей карты)
EVIDENCE: W1:94, :117 — скаляр без структуры; история BR:339-342/426 (одна карта, latencySec=output+input) — как история.
COUNTERARGUMENT: вызывающий может строить две карты с разными latencySec — тогда дефект A3.3 не активируется.
MISSING: BR (построение карт), CLK (состав).
IMPACT ON PREVIOUS CLAIMS: A3.3/R2-11: механизм на стороне конвертера подтверждён (безусловность), предпосылка «одна карта» остаётся вне доказательной базы этой волны.

## W1-Q3 · validatePublish

ID: W1-09
CLAIM: Полное исполняемое тело W1:345-372 (комментарии опущены) и исчерпывающий список проверок:
```ts
const errs: string[] = []; const m = input.meta;
for (const k of ['stemSha','analyzerSha','sr','hopSamples','frameSamples','confFloor'] as const)
  if (m[k] === undefined || m[k] === null) errs.push(`meta.${k} пуст`);      // :348-350
if (!(m.sr > 0)) errs.push(…);                                             // :351
if (!(m.hopSamples > 0)) errs.push(…);                                     // :352
if (!m.maskId) errs.push(…);                                               // :353
if (!m.clockMap) errs.push(…);                                             // :354
if (m.unitsSha && m.analyzerSha && m.unitsSha !== m.analyzerSha && input.units) errs.push(…); // :355-357
let prev = -Infinity;
for (const f of input.ref) { if (!(f.tContent > prev)) { errs.push('ref не монотонен по tContent'); break; } prev = f.tContent; } // :360-364
for (const s of input.seams ?? []) { if (!SEAM_REASONS.includes(s.reason as SeamReason)) { errs.push(…); break; } }              // :365-370
return errs;
```
8 проверок: (1) presence 6 полей meta (только undefined/null; `''` и `0` проходят); (2) sr>0; (3) hopSamples>0; (4) maskId truthy; (5) clockMap truthy; (6) unitsSha≠analyzerSha при наличии units; (7) строгая монотонность ref `>` c break на первом нарушении; (8) reason швов ∈ `SEAM_REASONS` (:213-214: residue/mix/scream/depth/low-conf) c break.
STATUS: CONFIRMED · TYPE: FACT · SELF-VERIFIABLE: YES
EVIDENCE: W1:345-372 дословно выше.
COUNTERARGUMENT: нет — тело замкнуто в файле.
MISSING: решение «отклонить/принять» принимает вызывающий (store вне области); функция только возвращает список.
IMPACT ON PREVIOUS CLAIMS: RC-16 закрыт в обе стороны.

ID: W1-10
CLAIM: Согласованность `meta.sr ↔ clockMap.sr` НЕ проверяется; про clockMap проверяется только truthy-присутствие (:354). `clockMap={}` проходит; содержимое (sr/tContent0/offsetSec) не валидируется. Следствие: `meta.sr>0` (:351) не защищает offline-конвертацию — `tContentToTransportSec` делит на `cm.sr` (:158), который может быть 0 (±Infinity/NaN), отрицательным (инверсия порядка) или undefined (NaN) при payload, прошедшем валидатор.
STATUS: CONFIRMED · TYPE: FACT (отсутствие проверки) + INFERENCE (следствие, арифметически точно) · SELF-VERIFIABLE: YES
EVIDENCE: W1:354 против W1:158; в теле нет ни одного обращения к полям clockMap.
COUNTERARGUMENT: вызывающие могут строить clockMap конструктивно согласованным (история BR:281/296: sr=1000=clockMap.sr) — дыра структурная, не обязательно наблюдаемая.
MISSING: runtime-meta на стыках; store-политика.
IMPACT ON PREVIOUS CLAIMS: закрывает A8.2/R2-21/RC-16 («нельзя утверждать ни наличие, ни отсутствие») — отсутствия; усиливает RC-07 (презентационный путь мимо валидатора) новым вектором: валидатор и сам не ловит рассогласование sr.

ID: W1-11
CLAIM: НЕ проверяются: timestamp domain, generation, монотонность voice (цикла по `input.voice` нет вовсе), диапазоны frameSamples/confFloor, maskId∈{M1,M2} (любое truthy, включая снятый 'M3', проходит), порядок/пересечение швов, unitsClock. Нормализации НЕТ: функция чистая, вход не мутирует, возвращает `string[]`. Пустые ref/seams проходят; при отсутствии `input.meta`/`input.ref` — TypeError (гардов нет).
STATUS: CONFIRMED · TYPE: FACT · SELF-VERIFIABLE: YES
EVIDENCE: W1:345-372 — absence-поиск по телу; :360-364 только ref; :353 `!m.maskId`.
COUNTERARGUMENT: часть инвариантов может обеспечиваться store/контрактом вне файла (история ST:132-135 — voice-монотонность в store).
MISSING: store, contract.ts.
IMPACT ON PREVIOUS CLAIMS: уточняет A7.2/A8.1: voice-монотонность действительно не здесь; «дыра» publishVoice остаётся (обход всего валидатора).

ID: W1-12
CLAIM: Поведение при отсутствии полей: `clockMap`→ошибка :354; `maskId`→:353; `sr`→:349+:351; `hopSamples`→:349+:352; `frameSamples`/`confFloor`/`stemSha`/`analyzerSha`→только :349 (диапазонных проверок нет); `voice`/`seams`/`units` отсутствуют → проходят (опциональны; unitsSha-кросс-чек пропускается без units). Отклоняются: неположительные sr/hopSamples, немонотонный ref (строгое `>`, равенство соседних = ошибка), шов с reason вне списка. Нормализуемых входов нет.
STATUS: CONFIRMED · TYPE: FACT · SELF-VERIFIABLE: YES
EVIDENCE: тело W1:345-372; `?? []` :365; условный кросс-чек :355.
COUNTERARGUMENT: break в циклах ref/seams даёт максимум одну ошибку на категорию — список не исчерпывающий.
MISSING: политика вызывающего при errs.length>0.
IMPACT ON PREVIOUS CLAIMS: закрывает W1-Q3.5 полностью.

ID: W1-13
CLAIM: СМЕНА СТАТУСА исторического вывода: «монотонность ref не проверяется нигде / publishRef без проверки порядка» (A8.1, R2-21) — в расширенной области ОПРОВЕРГНУТО: validatePublish сам проверяет строгую монотонность ref (:360-364), следовательно любой путь через validatePublish (включая publishRef по истории ST:162) порядок ref проверяет. Не проверяется монотонность VOICE (W1-11); обход publishVoice (без валидатора) остаётся.
STATUS: REJECTED (историческая формулировка) / CONFIRMED (новый факт) · TYPE: FACT · SELF-VERIFIABLE: YES
EVIDENCE: W1:360-364; история ST:127/162 (вызовы валидатора) — как история.
COUNTERARGUMENT: в 8-файловой области Run A вывод был корректен как scoped-отрицание («не видно»); опровергается его содержательное следствие, не аккуратность формулировки.
MISSING: store для подтверждения, что publishRef действительно вызывает validatePublish в текущем дереве.
IMPACT ON PREVIOUS CLAIMS: A8.1/R2-21 требуют ревизии в PASS 3; «дыра валидации» сужается до voice-пути и publishVoice.

## W1-Q4 · RC-02 converter interaction

ID: W1-14
CLAIM: Конвертеры файла НЕ могут отбрасывать, клампить или переупорядочивать кадры (в т.ч. no_pitch): это чистые скалярные аффинные функции без кадровой логики. Наклон 1 (live) и 1/sr>0 (offline) сохраняют строгий порядок; `Math.round` (:163) и `toFixed(4)` (:301-302) — слабо монотонны: могут схлопнуть убывание меньше кванта в РАВЕНСТВО (tie), но не в возрастание; против строгого `>` (:362) tie всё равно ошибка. Немонотонную последовательность в монотонную преобразователь не превращает.
STATUS: CONFIRMED · TYPE: FACT · SELF-VERIFIABLE: YES
EVIDENCE: W1:117/122/158/163 — тела без ветвлений по кадрам; монотонность round — математический факт.
COUNTERARGUMENT (контрпример): при `cm.sr<0` наклон offline-формулы отрицателен → порядок ИНВЕРТИРУЕТСЯ; валидатор это не ловит (W1-10). Единственный кламп в файле — `Math.min` индекса span в unitsToTransport (:299), не кадров; fallback :298-299 ФАБРИКУЕТ время `tContent0+index·hop` при отсутствии кадра.
MISSING: фактические cm/liveMap значения runtime.
IMPACT ON PREVIOUS CLAIMS: контраргумент R2-03(б)/RC-02 «конвертер может отбрасывать/клампить не-pitch» — REJECTED для этого файла.

ID: W1-15
CLAIM: Раздельная обработка отказов и voiced существует ТОЛЬКО в классификаторах: `isVoicedFrame` :177-178 (`voiced ?? (source!=='none' || f0Cents!==null)`), `refusedByMask` :182-185 (M1: `source!=='ref' || depth≥0.5`; M2: M1‖conf<cut), `seamReason` :234-239 (vetoReason∈списку, иначе f0≠null∧conf<cut→'low-conf', иначе null), `buildSeams` :254-288 (склейка ≤minGapSamples одной причины). Ни одна не изменяет timestamp/порядок кадров.
STATUS: CONFIRMED · TYPE: FACT · SELF-VERIFIABLE: YES
EVIDENCE: тела перечисленных функций.
COUNTERARGUMENT: buildSeams отбрасывает швы длиной ≤0 (:262) — это фильтрация ШВОВ, не кадров.
MISSING: нет в границах вопроса.
IMPACT ON PREVIOUS CLAIMS: нет (маски/швы вне временных вопросов Run A).

ID: W1-16
CLAIM: Механизм RC-02 проходит через конвертер БЕЗ препятствий: если на вход подаются чередующиеся клоки (pitch≈now−commit, отказ≈now), аффинная формула :117 сохраняет убывание точно; квантование round(··1000) (sr=1000 по истории) маскирует только убывания <1 мс, а commit при lag=3 — десятки/сотни мс (W2-02). Полное замыкание RC-02 требует внеобластных посылок: отсутствие timestamp у no_pitch, fallback на время приёма, каденция эмиссии, строгая voice-монотонность в store.
STATUS: CONFIRMED (поведение конвертера) / NOT-DETERMINABLE (посылки и эффект) · TYPE: INFERENCE · SELF-VERIFIABLE: YES (конвертер), NO (цепочка)
EVIDENCE: W1:117, :163; W2:21/27; история ADP:302-304/413, BR:338, ST:63-66 — как история.
COUNTERARGUMENT: lag мог быть иным в историческом прогоне; `as const` не freeze (W2-01) — runtime-мутация lag не исключена файлом.
MISSING: ADP/BR/ST/worklet.
IMPACT ON PREVIOUS CLAIMS: RC-02 усилен в части конвертера; триггер по lag решён (W2-02), эффект остаётся RUNTIME-REQUIRED.

---

## W2-Q1 · Effective configuration

ID: W2-01
CLAIM: Все четыре параметра — литералы единственного объекта `PITCH_V2_CONFIG` (W2:10-31, `as const`); переопределений, env-переменных, DEV/PROD-ветвей в файле НЕТ; единственный импорт — type-only `WindowV2Config` (W2:1), runtime-значения извне не поступают. `WINDOW_V2_CONFIG` (W2:33-39) производный и F/H/lag/tickMs не содержит. `captureHopSamples` и `sampleRate` в файле ОТСУТСТВУЮТ. `as const` — compile-time冻结, не `Object.freeze`: мутация импортирующим модулем файлом не запрещена.
STATUS: CONFIRMED (scoped) · TYPE: FACT · SELF-VERIFIABLE: YES
EVIDENCE: W2:1-39 целиком.
COUNTERARGUMENT: внешний модуль может мутировать объект или подменять параметры при передаче в движок.
MISSING: все импортёры PITCH_V2_CONFIG.
IMPACT ON PREVIOUS CLAIMS: закрывает «lag/F не прочитаны из config» (A9.1/R2-23/RC-17) для ТЕКУЩЕГО дерева.

PARAMETER: frameSize (F)
VALUE: 2048 · SOURCE TYPE: literal · DEFINITION LOCATION: W2:21 · OVERRIDE LOCATION: в файле нет · RUNTIME HANDOFF LOCATION: outside whitelist — NOT-DETERMINABLE · DEV/PROD CONDITION: ветвей нет · CONFIDENCE: HIGH (значение в файле) / runtime-effective NOT-DETERMINABLE · LIMITATIONS: не доказывает F исторического прогона; мутация извне не исключена.

PARAMETER: hop (config.hop)
VALUE: 512 · SOURCE TYPE: literal · DEFINITION LOCATION: W2:22 · OVERRIDE LOCATION: в файле нет · RUNTIME HANDOFF LOCATION: outside whitelist — NOT-DETERMINABLE · DEV/PROD CONDITION: ветвей нет · CONFIDENCE: HIGH (в файле) · LIMITATIONS: НЕ тождествен captureHopSamples (H); тождество H=config.hop файлом не доказано и историей (ADP:261 hop=buf.length) оспаривается.

PARAMETER: lag (lagFrames)
VALUE: 3 · SOURCE TYPE: literal · DEFINITION LOCATION: W2:27 · OVERRIDE LOCATION: в файле нет · RUNTIME HANDOFF LOCATION: outside whitelist — NOT-DETERMINABLE · DEV/PROD CONDITION: ветвей нет · CONFIDENCE: HIGH (в файле) · LIMITATIONS: runtime-эффективное значение и историческое значение не подтверждены.

PARAMETER: tickMs
VALUE: 46 · SOURCE TYPE: literal · DEFINITION LOCATION: W2:23 · OVERRIDE LOCATION: в файле нет · RUNTIME HANDOFF LOCATION: outside whitelist — NOT-DETERMINABLE · DEV/PROD CONDITION: ветвей нет · CONFIDENCE: HIGH (в файле) · LIMITATIONS: кто использует tickMs как каденцию эмиссии — вне области; совпадение 46 мс ≈ 2048/44100·1000=46.44 мс — наблюдение, не доказательство связи.

PARAMETER: H (captureHopSamples) / sr (sampleRate)
VALUE: NOT-DETERMINABLE · SOURCE TYPE: SOURCE OUTSIDE WHITELIST — NOT-DETERMINABLE · DEFINITION LOCATION: вне области · OVERRIDE LOCATION: вне области · RUNTIME HANDOFF LOCATION: вне области · DEV/PROD CONDITION: не установимо · CONFIDENCE: — · LIMITATIONS: W2 не содержит ни одного из двух; подстановка config.hop вместо H запрещена условием вопроса.

## W2-Q2 · RC-02 trigger

ID: W2-02
CLAIM: Алгебра: `commitLatency > hopDuration` ⇔ `F/2 + lag·H > H` ⇔ **`F/2 + (lag−1)·H > 0`** (sr>0 сокращается; F=H не предполагалось). Случаи: lag≥1 → истинно при ЛЮБЫХ F,H>0; lag=0 → ⇔ F>2H; lag<0 → F>2H(1+|lag|). Текущая конфигурация F=2048, lag=3 (W2:21/27): условие выполняется для любого H>0 — инверсия алгебраически возможна независимо от неизвестного H. Варианты (sr и H гипотетические, явно): H=512 (=config.hop): commit=2560/sr против hop=512/sr, отношение 5:1 (58.050/11.610 мс @44100; 53.333/10.667 @48000); H=2048 (=frameSize): commit=7168/sr против 2048/sr, 3.5:1 (162.540/46.440 @44100; 149.333/42.667 @48000). Граничный случай commit=hop (lag=0, F=2H) даёт tie чередующихся клоков — против строгого `>` тоже ошибка.
STATUS: CONFIRMED (алгебра и условие при текущем lag) / NOT-DETERMINABLE (runtime-эффект) · TYPE: FACT (алгебра) + INFERENCE (варианты) · SELF-VERIFIABLE: YES
EVIDENCE: W2:21/22/27; формула дана в вопросе; арифметика вручную: 2560/44100=0.0580498…; 7168/44100=0.16253968…; 2048/44100=0.0464399….
COUNTERARGUMENT: полная инверсия требует внеобластных посылок (отказы без timestamp, fallback приёма, каденция ≈H/sr, строгий voice-чек); при lag=0 и F≤2H триггер исчезает — но это не текущая конфигурация; runtime-мутация lag файлом не запрещена (W2-01).
MISSING: H, sr, ADP/BR/ST/worklet.
IMPACT ON PREVIOUS CLAIMS: триггер RC-02 «lag≥1 при hop=F» обобщён: при lag=3 условие не зависит ни от hop=F, ни от H; контраргумент R2-03(а) «lag=0 убивает инверсию» сохранён как условный, но текущим config не активирован.

## W2-Q3 · Q-A9 attribution

ID: W2-03
CLAIM: Текущая конфигурация подтверждает ДВА из трёх параметров декомпозиции `7168 = F/2 + lag·H`: F=2048 (W2:21) и lag=3 (W2:27) — теперь FACT из config, не из комментария. H=2048 в config НЕТ (config.hop=512≠2048); sr=44100 в config НЕТ. При текущих F/lag бюджет 7168 однозначно вынуждает H=(7168−1024)/3=2048 (целое) — условное усиление, но посылка «дамп снят на текущих F/lag» не доказана. Арифметика независимо перепроверена: 7168/44100=1792/11025; 11025·0.1625=1791.5625, остаток 0.4375/11025=0.0000396825… ⇒ 0.1625396825… с ⇒ 162.540 мс ✓. Без фиксации F/lag бюджет неоднозначен: 7168=7·1024=3.5·2048; подходят и (F=2048,H=1024,lag=6), и (F=4096,H=512,lag=10), и analyser-путь (lag+0.5)·hop при hop=2048,lag=3. Историческая атрибуция НЕ подтверждается: config чист относительно нынешнего HEAD (MAP), что ничего не говорит о моменте дампа; W1 имеет статус `M` — текущее дерево ≠ гарантированно исторический код. Различить текущую/историческую конфигурацию можно: (а) meta самого дампа — validatePublish требует `sr/hopSamples/frameSamples` (W1:348), опубликованный payload несёт F/H/sr; (б) git-история config.ts на момент дампа (bash deny); (в) исходник дампа.
STATUS: CONFIRMED (F/lag текущего дерева; арифметика; вынужденность H при текущих F/lag) / NOT-DETERMINABLE (H, sr, атрибуция прогона) · TYPE: FACT+INFERENCE · SELF-VERIFIABLE: YES (расчёт), NO (история)
EVIDENCE: W2:21/22/27; W1:348; MAP §1 (статусы M/чистый, HEAD b2c77fcd).
COUNTERARGUMENT: когерентность трёх чисел комментария (149.333/162.540/53.333) — сильная косвенная улика, но три свободных параметра подгоняются под три числа почти гарантированно (аргумент R2-23 сохраняется).
MISSING: дамп и его meta; git-история.
REQUEST: `src/sandbox702/pitch/r1-live-dump.ts` · meta дампа (sr/hopSamples/frameSamples) — историческая атрибуция Q-A9.
REQUEST: `src/sandbox702/pitch/pcm-capture.processor.js` · фактический captureHopSamples (H) — замыкание W2-02 численно.
IMPACT ON PREVIOUS CLAIMS: A9.1/R2-23/RC-17: декомпозиция частично повышена INFERENCE→FACT (F/lag текущего дерева); вердикт «арифметика CONFIRMED, атрибуция NOT-DETERMINABLE» СОХРАНЯЕТСЯ без изменений.

---

ЗАКРЫТЫЕ NOT-DETERMINABLE:
- RC-16 / A8.2 / R2-21 — тело validatePublish: sr↔clockMap НЕ проверяется; generation/domain/voice НЕ проверяются; ref — строгая монотонность (W1-09…13).
- RC-13 display-половина — ровно одно вычитание latencySec на вызов (:117), безусловное, без measured-гейта (W1-05/06).
- RC-18 условия «если конвертер клампит / gated по measured / содержит perf-конверсию» — все три REJECTED внутри файла (W1-02/06/14).
- A1.3/A2.1(3)/R2-06(6) «формула вне whitelist» — формулы прочитаны (W1-01).
- Q-A9 происхождение F/lag — config-литералы текущего дерева (W2-03).
- Триггер RC-02 по lag — lag=3 ⇒ commit>hop при любом H>0 (W2-02).

ОСТАВШИЕСЯ NOT-DETERMINABLE:
- RC-13 lookup-половина / удар 3: семантика `look = tContentSec - deltaSec`, `RefTrack.lookup/push` → REQUEST context.ts.
- RC-14 f0↔timestamp (Viterbi/медианы) — вне области, не тронут.
- H=captureHopSamples, sr устройства → REQUEST pcm-capture.processor.js; runtime-значения effective config (handoff вне whitelist).
- Посылки RC-02: timestamp у no_pitch, fallback приёма, каденция, voice-монотонность store; «одна liveMap на оба потока»; кратность вызовов на кадр; потребитель `measured`.
- Историческая атрибуция дампа → REQUEST r1-live-dump.ts.
- Эффекты ударов 1/2/4/5 — RUNTIME-REQUIRED, статикой не закрываются.

CLAIMS СО СМЕНОЙ СТАТУСА:
- A8.1/R2-21 «монотонность ref не проверяется» → REJECTED в расширенной области (W1-13): проверяется внутри validatePublish.
- R2-03(б)/RC-02 «конвертер может отбрасывать/клампить не-pitch» → REJECTED (W1-14/16).
- R2-02/RC-01 контраргумент «конвертер может нормализовать perf» → REJECTED внутри конвертера (W1-02); механизм смешения доменов усилен.
- A9-декомпозиция F/lag: INFERENCE→FACT (текущее дерево); атрибуция без изменений (W2-03).
- A3.3/R2-11: безусловность вычитания подтверждена; предпосылка общей карты осталась вне области (W1-08).

COUNTEREXAMPLES:
- `clockMap={sr:0}` или `{sr:-1}` проходит validatePublish (presence-only :354) → NaN/инверсия порядка в offline-конвертации (:158); гард `meta.sr>0` не покрывает clockMap.sr.
- `maskId='M3'` (снятая маска, :60-63) проходит :353 — проверка truthy, не членства.
- `Math.round`/`toFixed(4)`: убывание <кванта → tie, против строгого `>` всё равно ошибка; «починить» инверсию квантование не может.
- 7168 допускает (F=2048,H=1024,lag=6) и analyser-разложение 3.5·2048 — бюджет без config не фиксирует путь.
- lag=0 ∧ F≤2H — конфигурация без триггера RC-02 (не текущая).
- `as const` не freeze: runtime-мутация PITCH_V2_CONFIG импортирующим не запрещена файлом.

НОВЫЕ ВОПРОСЫ:
- Кто читает `measured` (в файле мёртвый флаг)? Есть ли вызывающие `transportSecToCtxTime` в display (round-trip)?
- `isLiveFrameFresh` (:126-128, undefined→false) реально подключён, или фильтр generation живёт только в store (история R2-17: undefined пропускается — поведение противоположное)?
- Doc-комментарий :200-205 перечисляет reason'ы ('no-ref'/'creak'/'octave'), отсутствующие в исполняемом SEAM_REASONS :213-214 — устаревший комментарий; :14 «применяется в ОДНОМ месте» не соответствует наличию двух направлений+unitsToTransport.
- unitsToTransport фабрикует время при отсутствии кадров (:298-299) и клампит индекс span — приемлемо ли для контракта единиц?

СЛЕДУЮЩАЯ МИНИМАЛЬНАЯ ВОЛНА:
Один файл — `src/sandbox702/pitch/context.ts`: закрывает lookup-половину RC-13 (удар 3) — единственный центральный NOT-DETERMINABLE, оставшийся статически закрываемым. Вторым приоритетом — `r1-live-dump.ts` (атрибуция Q-A9 через meta дампа), третьим — `pcm-capture.processor.js` (H). Runtime-эффекты (величина perf−ctx, инверсии в живом буфере) статикой не закрываются ни одной волной — нужен отдельный runtime-прогон по решению OWNER. Патчей не предлагаю; whitelist не расширял; PASS 2/3 не запускаю.
