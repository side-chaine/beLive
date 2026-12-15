# RUN A · WAVE 1 · PASS 2 · 002 (ADVERSARIAL)

**Session:** `ses_d8bcbd772ffeb8rretvYVpODjx` · **Model:** `opencode-go/qwen4-max` · **Date:** 2026-12-14
**Input:** 4 файла пакета Wave 1 + ровно два разрешённых исходника. Ответ PASS 1 не передан.
**Execution datum:** `pitchviz.ts` `60143857…` · `config.ts` `2723a912…`.
**Blind:** процедурный (PASS 1 не в промпте). Технически артефакт PASS 1 был доступен в дереве при `read: allow`; откроет ли его агент — по самоотчёту 002: «Отчёты PASS 1 не открывались», журнала доступа нет → NOT-VERIFIABLE.

---

TRUNCATED: NO — оба файла прочитаны целиком (pitchviz.ts 372 строки, config.ts 39 строк; совпадает с WHITELIST-MAP). SHA независимо не пересчитан: `bash: deny` по правилам пакета; сверка ограничена полнотой и построчным совпадением с картой. Третий файл не открывался. Отчёты PASS 1 не открывались.

---

# A · Ref monotonicity

Единственная проверка ref — `validatePublish`, pitchviz.ts:360–364:
```ts
let prev = -Infinity;
for (const f of input.ref) {
  if (!(f.tContent > prev)) {errs.push('ref не монотонен по tContent'); break;}
  prev = f.tContent;
}
```

ID: A1
CLAIM: Проверка покрывает всю последовательность только в «зелёном» случае; при первом нарушении стоит `break` (:362) — дальше последовательность не смотрится. Обходных ветвей (условий, пропускающих цикл) нет; цикл безусловный.
STATUS: CONFIRMED
TYPE: FACT
SELF-VERIFIABLE: да — тело :360–364 читается целиком.
EVIDENCE: `break` внутри тела if; иных входов в цикл/пропусков нет.
COUNTERARGUMENT: для решения accept/reject достаточно первого нарушения — полнота диагностики не влияет на исход. Контраргумент валиден для исхода, но не для полноты отчёта об ошибках.
MISSING: ничего в пределах вопроса.
IMPACT ON PREVIOUS CLAIMS: любой вывод «валидатор проверяет каждый кадр всегда» должен быть ослаблен до «до первого нарушения».

ID: A2
CLAIM: Поведение краевых входов: пустой `ref: []` — проходит (цикл не итерируется; пусто разрешено явно, комментарий T1.4 :358–359). Один элемент — проходит при любом конечном `tContent`, включая отрицательный и дробный (`prev = -Infinity`). Повторяющийся timestamp — отклоняется: сравнение строгое `>`, при `t === prev` условие `!(t > prev)` истинно. NaN в любом `tContent` — отклоняется (`NaN > x` всегда false). `-Infinity` первым элементом — отклоняется (`-Infinity > -Infinity` false). `+Infinity` единственным элементом (или первым из одного) — **проходит** (`Infinity > -Infinity` true); второй любой конечный после `+Infinity` — отклоняется.
STATUS: CONFIRMED
TYPE: FACT (семантика IEEE-754 сравнений)
SELF-VERIFIABLE: да.
EVIDENCE: :360–364; строгое `>` и инициализация `-Infinity`.
COUNTERARGUMENT: `+Infinity` в `tContent` — экзотика, реальный экспортёр таких значений может не порождать. Это ограничение эксплуатационной значимости, не логики: дыра в проверке существует.
MISSING: порождает ли runtime `Infinity`/отрицательные tContent — вне whitelist.
IMPACT ON PREVIOUS CLAIMS: «монотонность проверена» ≠ «временные данные корректны»: `ref: [{tContent: +Infinity}]` и `ref: [{tContent: -5}]` — accepted.

ID: A3
CLAIM: Presence-проверка и проверка корректности разделены непоследовательно. Обязательные meta-поля (:348–350) проверяются только на `undefined/null`: `frameSamples: 0`, `frameSamples: NaN`, `confFloor: -1`, `stemSha: ''` проходят. Числовая корректность проверяется только у `sr` (:351, `!(m.sr > 0)` — ловит также NaN) и `hopSamples` (:352). У `tContent` нет проверки целочисленности/неотрицательности; у `frameSamples`/`confFloor` нет проверки диапазона.
STATUS: CONFIRMED
TYPE: FACT
SELF-VERIFIABLE: да.
EVIDENCE: :348–352 против :360–364.
COUNTERARGUMENT: типы `Meta` могут ограничивать значения на этапе компиляции — но `Meta` импортирован из contract.ts (:16), вне whitelist; runtime-валидатор этих ограничений не дублирует.
MISSING: REQUEST: `src/components/pitchviz/contract.ts` · состав обязательных полей `Meta`/`Frame` и их типы (не открывал).
IMPACT ON PREVIOUS CLAIMS: «payload прошёл validatePublish» не гарантирует валидность временных/конфигурационных данных beyond sr>0, hop>0 и строгой монотонности ref.

ID: A4
CLAIM: Монотонность voice не проверяется (нет цикла по `input.voice`), generation не проверяется, timestamp domain не проверяется. seams проверяются только на членство `reason` в списке (:365–370, тоже `break` на первом); порядок `t0 < t1` и монотонность seams не проверяются. Cross-check units (:355) срабатывает только при одновременно truthy `unitsSha`, `analyzerSha`, их неравенстве и наличии `input.units`; при отсутствии `unitsSha` units не сверяются вовсе.
STATUS: CONFIRMED
TYPE: FACT
SELF-VERIFIABLE: да — полное тело :345–372.
EVIDENCE: перечисленные строки; иных проверок в теле нет.
COUNTERARGUMENT: часть инвариантов может обеспечиваться вызывающей стороной — не опровергает факт отсутствия проверок здесь.
MISSING: проверки за пределами файла — NOT-DETERMINABLE.
IMPACT ON PREVIOUS CLAIMS: подтверждает узость контракта «падаем здесь, а не на полотне» (:344): комментарий обещает больше, чем тело делает.

ID: A5
CLAIM: При `input.ref === undefined` или `input.meta === undefined` функция **бросает TypeError** (for..of по undefined :361; обращение `m[k]` :349), а не возвращает список ошибок. Это отдельный класс отказа, отличный от rejection через errs.
STATUS: CONFIRMED (throw — FACT); доходит ли такой вход до функции — NOT-DETERMINABLE
TYPE: FACT / INFERENCE
SELF-VERIFIABLE: да для механики; нет для достижимости.
EVIDENCE: :347–349, :361; guards на input/meta/ref отсутствуют.
COUNTERARGUMENT: TypeScript-тип `PublishInput` требует поля — но типовая гарантия не runtime-гарантия (данные из сети/стора).
MISSING: вызывающая сторона.
IMPACT ON PREVIOUS CLAIMS: «валидатор возвращает ошибки» верно только для структурно целых входов.

Разграничение: монотонность ref — свойство последовательности `tContent` в сэмплах контента (:12); она ничего не говорит о clock domain (perf vs ctx) и о корректности `sr`. Смешения нет.

---

# B · Commit > hop

ID: B1
CLAIM: В config.ts значения — литералы единственного объекта `as const`: `frameSize: 2048` (:21), `hop: 512` (:22), `lag: 3` (:27), `tickMs: 46` (:23). Переопределений, env-ветвей, DEV/PROD-ветвей в файле нет. `WINDOW_V2_CONFIG` (:33–39) переносит только thetaWin/tolerance/halfLagFloor/halfLagSpan/octMargin. Это **определения**, не доказательство эффективных runtime-значений: handoff вне whitelist.
STATUS: CONFIRMED (как literal/default); эффективные значения — NOT-DETERMINABLE
TYPE: FACT
SELF-VERIFIABLE: да.
EVIDENCE: строки выше; иных определений этих имён в файле нет.
COUNTERARGUMENT: `as const` freezes объект, но потребитель может не использовать его вовсе.
MISSING: потребители `PITCH_V2_CONFIG`, `captureHopSamples`, `sampleRate`.
IMPACT ON PREVIOUS CLAIMS: любой вывод «runtime работает с lag=3» условен.

PARAMETER-сводка:
```text
PARAMETER: frameSize | hop | lag | tickMs
VALUE: 2048 (:21) | 512 (:22) | 3 (:27) | 46 (:23)
SOURCE TYPE: literal (объект `as const`, единственное определение)
DEFINITION LOCATION: config.ts:21 / :22 / :27 / :23
OVERRIDE LOCATION: в файле отсутствует
RUNTIME HANDOFF LOCATION: outside whitelist — NOT-DETERMINABLE
DEV/PROD CONDITION: отсутствует в файле
CONFIDENCE: высокая для литерала; нулевая для эффективного runtime-значения
LIMITATIONS: captureHopSamples и sampleRate в config.ts отсутствуют; config.hop ≠ captureHopSamples автоматически не равен
```

ID: B2
CLAIM: Алгебра условия (при sr>0): `commitLatency > hopDuration` ⟺ `F/(2·sr) + lag·H/sr > H/sr` ⟺ `F/2 + lag·H > H` ⟺ **`F > 2H·(1 − lag)`**. sr сокращается. При lag ≥ 1 правая часть ≤ 0, и любое F>0, H>0 даёт commit > hop. При lag=0 условие становится `F > 2H`. При F=2048: инверсия (commit ≤ hop) возможна только если lag ≤ 0 и H ≥ F/(2·(1−lag)); конкретный исполняемый вариант: **lag=0, H=1024 → равенство; lag=0, H=2048 → commit=1024/sr < hop=2048/sr**.
STATUS: CONFIRMED (алгебра); применимость формулы к runtime — NOT-DETERMINABLE
TYPE: FACT (преобразование), INFERENCE (варианты)
SELF-VERIFIABLE: да, символьно.
EVIDENCE: формула дана в W2-Q2 как «Дано»; её происхождение (почему F/2, почему lag·H) в whitelist не подтверждается — ни одного исполняемого выражения commitLatency в двух файлах нет.
COUNTERARGUMENT: «при любых H>0 commit>hop» верно **только при зафиксированных lag≥1 и F>0**; без фиксации lag вывод невалиден.
MISSING: доказательство формулы и эффективных F/H/lag в runtime.
IMPACT ON PREVIOUS CLAIMS: ограничивает любые прежние безусловные утверждения об отсутствии инверсии.

ID: B3
CLAIM: Численный вариант на видимых литералах (H гипотетически = config.hop = 512, sr гипотетически = 44100 — **оба вне подтверждения**): commit = 1024/sr + 3·512/sr = 2560/sr; hop = 512/sr; отношение ровно 5, инверсии нет. При sr=44100: commit ≈ 58.05 ms, hop ≈ 11.61 ms. Вариант с H=captureHopSamples: при lag=3 инверсия возможна для любого H>0 (B2), но сами значения H и sr — NOT-DETERMINABLE.
STATUS: CONFIRMED как условная арифметика; NOT-DETERMINABLE как runtime-факт
TYPE: INFERENCE
SELF-VERIFIABLE: да (2560/512 = 5; 2560/44100 ≈ 0.058050; 512/44100 ≈ 0.011610).
EVIDENCE: config.ts:21,22,27 + формула W2-Q2.
COUNTERARGUMENT: подстановка config.hop вместо captureHopSamples — частое место смешения hop/frame/sr; здесь она помечена гипотетической.
MISSING: captureHopSamples, sampleRate устройства.
IMPACT ON PREVIOUS CLAIMS: числа 58.05/11.61 ms нельзя цитировать без пометки «гипотетический sr».

ID: B4 (W2-Q3, атрибуция 7168)
CLAIM: Декомпозиция `7168 = 2048/2 + 3·2048` арифметически верна (1024 + 6144). F=2048 и lag=3 совпадают с текущими литералами config.ts; **H=2048 не совпадает с config.hop=512** и требует captureHopSamples=2048 — источник вне whitelist. 7168 допускает иные разложения при тех же F: (lag=6, H=1024), (lag=12, H=512), (lag=2, H=3072). `7168/44100 ≈ 162.54 ms` арифметически верно, но sr=44100 в config.ts отсутствует. Атрибуция к историческому прогону: NOT-DETERMINABLE.
STATUS: арифметика CONFIRMED; атрибуция NOT-DETERMINABLE
TYPE: FACT (арифметика) / INFERENCE (варианты)
SELF-VERIFIABLE: арифметика да; атрибуция нет.
EVIDENCE: config.ts:21,22,27; WHITELIST-MAP §3.
COUNTERARGUMENT: совпадение двух параметров из трёх повышает правдоподобие, но не является доказательством.
MISSING: дамп исторического прогона, его sr/H; история config.
IMPACT ON PREVIOUS CLAIMS: согласуется с ERRATA: арифметическая воспроизводимость ≠ историческая атрибуция.

---

# C · clockMap={sr:0} — исполняемый контрпример

## 1) Полный минимальный payload

```js
const input = {
  meta: {
    stemSha: 'aaaaaaaa',
    analyzerSha: 'aaaaaaaa',
    sr: 44100,
    hopSamples: 512,
    frameSamples: 2048,
    confFloor: 0.12,
    maskId: 'M1',
    clockMap: { tContent0: 0, offsetSec: 0, sr: 0, fwd: '', inv: '' },
  },
  ref: [],
};
```

Оговорка типизации: `MetaV1 extends Meta`, `RefFrame extends Frame` — базовые типы из contract.ts (:16, вне whitelist). Runtime-тело валидатора их не проверяет. REQUEST: `src/components/pitchviz/contract.ts`.

## 2) Пошаговая трасса validatePublish (:345–372)

| Шаг | Строка | Проверка | Значение | Результат |
|---|---|---|---|---|
| 1 | :348–350 | 6 ключей на undefined/null | все заданы | ошибок нет |
| 2 | :351 | `!(m.sr > 0)` | `!(44100>0)` = false | нет |
| 3 | :352 | `!(m.hopSamples > 0)` | `!(512>0)` = false | нет |
| 4 | :353 | `!m.maskId` | `!'M1'` = false | нет |
| 5 | :354 | `!m.clockMap` | объект truthy | **нет; cm.sr не читается** |
| 6 | :355 | units cross-check | unitsSha undefined → skip | нет |
| 7 | :360–364 | монотонность ref | `ref: []` | нет |
| 8 | :365–370 | seams | `?? []` | нет |

## 3) Итог L1

ID: C1
CLAIM: **L1 ACCEPTED**: `validatePublish(input)` возвращает `[]`. `clockMap.sr = 0` (а также −44100, NaN или рассогласование с meta.sr) не отклоняется: единственная проверка clockMap — truthiness (:354). Дополнительно `buildClockMap` (:143–154) принимает `sr: 0` без проверки.
STATUS: CONFIRMED · TYPE: FACT · SELF-VERIFIABLE: да
EVIDENCE: :344–372, :143–154.
COUNTERARGUMENT: пустой errs ≠ публикация: решение принимает вызывающая сторона. Ослабляет L3, не L1.
MISSING: вызывающая сторона.
IMPACT: «validatePublish защищает от плохого clockMap» опровергнуто в части sr.

## 4–6) cm.sr и арифметика

ID: C2
CLAIM: Обращения к `cm.sr` исполняемо ровно два: :158 и :163. При `cm={tContent0:0, offsetSec:0, sr:0}`:
- :158 `tContent===0` → `0/0` → `NaN`;
- :158 `tContent>0` → `+Infinity`; `<0` → `−Infinity`;
- потребитель `unitsToTransport` :301–302: `+NaN.toFixed(4)` → `NaN`, `+Infinity.toFixed(4)` → `Infinity`; клампов и throw нет;
- :163 при конечном transportSec: `(t−0)·0 = 0` → `Math.round(0)+0 = 0` — все времена коллапсируют в tContent0 (тихий конечный неверный результат); при Infinity → `Infinity·0 = NaN`.
STATUS: CONFIRMED · TYPE: FACT · SELF-VERIFIABLE: да
EVIDENCE: :157–164, :297–310.
COUNTERARGUMENT: `toFixed` для не-конечных не бросает (проверено). 
MISSING: ничего для арифметики.
IMPACT: отказ тихий (NaN/коллапс), не исключение.

## 7) L1/L2/L3

ID: C3
CLAIM: **L2 NOT-DETERMINABLE**: `tContentToTransportSec` вызывается внутри файла только из `unitsToTransport` (:301–302), у которого внутри файла нет вызовов; нужен `input.units` со spans и внешний вызов. **L3 NOT-DETERMINABLE**: попадание в display/lookup зависит от store/полотна вне whitelist.
STATUS: NOT-DETERMINABLE (L2, L3); L1 CONFIRMED (C1)
TYPE: INFERENCE · SELF-VERIFIABLE: нет
EVIDENCE: :291–311 — единственный внутрифайловый call-site.
COUNTERARGUMENT: «валидатор пропустил → дойдёт до полотна» — запрещённое смешение L1=L2=L3.
MISSING: REQUEST: потребители `unitsToTransport`/`tContentToTransportSec`/`transportSecToTContent`.
IMPACT: дыра валидатора доказана; реализованный инцидент в runtime — нет.

---

# D · Границы выводов и measured

ID: D1
CLAIM: `FACT — внутри изученного файла measured=false не блокирует вычитание latencySec > 0.` :117 вычитает безусловно. `measured` встречается только :96/:103/:109; исполняемых условий по нему нет. `buildLiveClockMap({latencySec:0.05, measured:false})` → :117 вычтет 0.05; :122 безусловно прибавит. Вывод не распространяется на вызывающую сторону и runtime.
STATUS: CONFIRMED · TYPE: FACT · SELF-VERIFIABLE: да
EVIDENCE: :102–123; отсутствие иных вхождений `measured`.
COUNTERARGUMENT: вызывающая сторона может не передавать latencySec>0 при measured=false — гипотеза о внешнем коде.
MISSING: производители opts.
IMPACT: «неизмеренная задержка не влияет» опровергнуто для файла.

ID: D2
CLAIM: Кратность latency в файле: вычитание ровно одно (:117), прибавление одно (:122). Lookup-выражения нет. Однократность display **не доказывает** однократность lookup в системе.
STATUS: CONFIRMED для файла; NOT-DETERMINABLE для системы · TYPE: FACT
SELF-VERIFIABLE: да для файла.
EVIDENCE: :115–123; :111 — текст, не исполнение.
COUNTERARGUMENT: `fwd` содержит «− latencySec», но это строка.
MISSING: REQUEST: модули lookup-пути.
IMPACT: RC-13 в системном объёме открыт.

ID: D3
CLAIM: В файле нет исполняемого perf→ctx: нет `performance.now`, `perfAnchor`, пар якорей; `getOutputTimestamp` только в комментарии :79–81. Это доказывает отсутствие в файле, не во всей системе. :116–118 и :157–158 не различают происхождение входа. Ветви no_pitch нет; фильтрация voiced/generation отдельно (:126–128, :177–178).
STATUS: CONFIRMED для файла; NOT-DETERMINABLE для системы · TYPE: FACT
SELF-VERIFIABLE: да.
EVIDENCE: :116–123, :157–164.
COUNTERARGUMENT: конверсия может выполняться до входа в функции.
MISSING: движок/бридж.
IMPACT: «pitchviz конвертит домены» не доказано; «различает домены» опровергнуто для файла.

ID: D4
CLAIM: Отсутствие проверки `clockMap.sr` (C1) **не доказывает**, что некорректное значение реально приходит из runtime. `buildClockMap` лишь пробрасывает `opts.sr` (:150). Контрпример C — исполняемая возможность, не наблюдённый инцидент.
STATUS: CONFIRMED как граница; runtime-приход sr≤0 — HYPOTHESIS/NOT-DETERMINABLE
TYPE: INFERENCE · SELF-VERIFIABLE: нет
EVIDENCE: :143–154.
MISSING: производители ClockMap.
IMPACT: дыра реальна, эксплуатация не доказана.

---

# Роль 002 · атаки и вердикт

УДАР 1: payload C1 проходит валидатор → при внешнем вызове конвертеров тихий NaN/±Infinity в units или коллапс lookup-времён в tContent0 → патч-условие: одна проверка `clockMap.sr > 0 && clockMap.sr === meta.sr` (описываю условие, не предлагаю код). Проверка удара: ломается на :354; L2/L3 честно NOT-DETERMINABLE.
УДАР 2: `buildLiveClockMap({latencySec:0.05, measured:false})` → :117 вычитает неизмеренную задержку → патч-условие: consistency-проверка measured/latencySec.
УДАР 3: `validatePublish({meta: undefined})` или `ref: undefined` → TypeError вместо errs; плюс `ref:[{tContent:+Infinity}]` accepted → патч-условие: guard формы входа + finite-проверка tContent.
УСИЛЕНИЕ: cross-check `cm.sr === m.sr` закрывает класс C дешевле downstream-фильтров.
ВЕРДИКТ: ТРЕБУЕТ ПАТЧА — валидатор и конвертеры держат только при недоказанных внешних условиях (cm.sr>0 от продюсера, measured-consistency у билдера, целая форма входа); в пределах whitelist эти условия не установлены.

---

ЗАКРЫТЫЕ NOT-DETERMINABLE: W1-Q3 (тело проверок, краевые ref, clockMap-проверки); W1-Q2 в объёме файла (кратность :117/:122, measured-независимость); W1-Q1/Q4 в объёме файла; W2-Q1 в объёме литералов; W2-Q2 алгебра и условные варианты.
ОСТАВШИЕСЯ NOT-DETERMINABLE: эффективные runtime F/H/lag/sr; captureHopSamples; L2/L3 контрпримера C; lookup-кратность и семантика deltaSec; историческая атрибуция 7168/162.54 ms; проверки вне validatePublish.
CLAIMS СО СМЕНОЙ СТАТУСА: «validatePublish отвергает некорректный clockMap» → REJECTED (C1); «measured=false защищает от вычитания» → REJECTED для файла (D1); «commit>hop при любом H>0» → CONFIRMED только при lag≥1, F>0, sr>0 (B2).
COUNTEREXAMPLES: payload C1 (принят, sr=0); `ref:[{tContent:+Infinity}]` (принят); `frameSamples:0, stemSha:''` (приняты); lag=0, H=1024, F=2048 (commit=hop); `buildLiveClockMap(latencySec>0, measured=false)`.
НОВЫЕ ВОПРОСЫ: кто и с какими opts вызывает buildClockMap/buildLiveClockMap; обрабатывает ли вызывающая сторона throw из validatePublish; проверяет ли store NaN в Units.
СЛЕДУЮЩАЯ МИНИМАЛЬНАЯ ВОЛНА: whitelist + `src/components/pitchviz/contract.ts` + один модуль-потребитель конвертеров (store/адаптер) — закрыть L2/L3 и типовую полноту Meta; runtime H/sr — только живым логом.
