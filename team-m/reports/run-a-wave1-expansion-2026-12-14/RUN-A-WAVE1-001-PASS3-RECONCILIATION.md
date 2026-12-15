# RUN A · WAVE 1 · PASS 3 · 001 · FINAL RECONCILIATION

**Session:** `ses_d8bd8be15ffewFIHx20bOBQopp` (продолжение PASS 1) · **Model:** `opencode-go/qwen4-max` · **Date:** 2026-12-14
**Input:** PASS 1 context + `RUN-A-WAVE1-002-PASS2.md` + WAVE1 пакет + ровно два разрешённых исходника.
**Execution datum:** `pitchviz.ts` `60143857…` · `config.ts` `2723a912…`.
**Usage:** кумулятив сессии PASS 1 + PASS 3; per-pass split NOT-VERIFIABLE.

---

TRUNCATED: NO

## 1) Scope и preflight
PASS 3 · 001 · reconciliation. Прочитан отчёт 002 `RUN-A-WAVE1-002-PASS2.md` (261 строка) целиком; перечитаны оба whitelisted-исходника в этой сессии (pitchviz.ts 372 строки, config.ts 39 строк) — построчно совпадают с PASS 1 и WHITELIST-MAP, дрейфа нет. SHA byte-level не пересчитывал (`bash: deny` по MAP §4); опираюсь на execution datum `60143857…`/`2723a912…`. Третий файл НЕ открывал (context.ts/contract.ts — нет). Код не менял, патчей не предлагаю, новую волну не начинаю. Формат-конфликт канона «≤40 строк» с диспатчем (разделы 1–10 + матрица по каждому claim) решаю как PASS 1: следую диспатчу, плотно. Расхождений с диспатчем по сути нет. Все ссылки 002 перепроверены по коду ниже.

## 2) Рассмотренные источники
- W1 `src/sandbox702/pitch/pitchviz.ts` (372) — перечитаны :88–167, :290–372 (ключевые тела).
- W2 `src/sandbox702/pitch/config.ts` (39) — перечитан целиком.
- Отчёт 002 PASS 2 (A1–A5, B1–B4, C1–C3, D1–D4, УДАР 1–3, УСИЛЕНИЕ, ВЕРДИКТ).
- Пакет: WAVE1-TASK / WHITELIST-MAP / QUESTIONS / ERRATA. Отчёты Run A — только история, не доказательства.

## 3) Claim reconciliation matrix
Статусы: ACCEPTED / REJECTED / NOT-DETERMINABLE (ND) / OPEN-OWNER / NOT-SET. «ΔP1/ΔP2» — изменение относительно моего PASS 1 / относительно 002 PASS 2.

### PASS 1 (001)
| ID | Фин.статус | Тип | Строки | Контраргумент | Ограничения | ΔP1 | ΔP2 |
|---|---|---|---|---|---|---|---|
| W1-01 | ACCEPTED | FACT | W1:116-118,121-123,157-159,162-164,291-311 | полнота только в файле | вызывающие вне | — | подтв. D3/C2 |
| W1-02 | ACCEPTED | FACT | W1:88-100,116-118 | конверсия до входа вне файла | scoped | — | ≡ D3 |
| W1-03 | ACCEPTED | FACT+INF | W1:117 | «счастливый» ctx маскирует | величина ND | — | ≡ D3 |
| W1-04 | ACCEPTED | FACT | W1:126-128,177-178,234-288 | вызывающий фильтрует отказы | scoped | — | ≡ D3 |
| W1-05 | ACCEPTED | FACT | W1:117,122,108,111 | кратность на кадр = граф вне | per-call | — | ≡ D2 |
| W1-06 | ACCEPTED | FACT | W1:96,103,109,117 | потребитель measured вне | scoped | — | ≡ D1 |
| W1-07 | ND (lookup) / ACCEPTED (отсутствие) | FACT | W1:131-164,345-372 | offline≠lookup | context.ts не открыт | — | ≡ D2 |
| W1-08 | ACCEPTED (файл) / ND (система) | FACT+INF | W1:94,117 | две карты у вызывающего | состав скаляра вне | — | ≡ D1/D3 |
| W1-09 | ACCEPTED | FACT | W1:345-372 | решение accept/reject вне | — | — | ≡ A1-A4/C1 |
| W1-10 | ACCEPTED (L1+арифм.) / ND (L2/L3) | FACT+INF | W1:354,158,163 | продюсер строит cm согласованным | L2/L3 вне (C3) | уточнено L1/L2/L3 | ≡ C1/C2/C3 |
| W1-11 | ACCEPTED | FACT | W1:345-372 | инварианты у вызывающего | — | — | ≡ A4/A5 |
| W1-12 | ACCEPTED | FACT | W1:348-354,360-364 | break→1 ошибка на категорию | — | расширено A2/A3 | ≡ A2/A3 |
| W1-13 | ACCEPTED | FACT | W1:360-364 | scoped-отрицание Run A было корректно | store вне | — | ≡ A1/A2 |
| W1-14 | ACCEPTED | FACT | W1:117,158,163,301-302 | sr<0 инверсия; sr=0 коллапс | degenerate sr | — | C2 подтв. sr=0 |
| W1-15 | ACCEPTED | FACT | W1:177-185,234-288 | buildSeams фильтрует швы, не кадры | — | — | не опровергнут |
| W1-16 | ACCEPTED (конвертер) / ND (посылки) | INF | W1:117,163 | lag иной в истории; мутация | посылки вне | — | ≡ B2/D2 |
| W2-01 | ACCEPTED | FACT | W2:10-39 | внешний потребитель/мутация | runtime ND | — | B1 ≡; исправляю «as const freezes» |
| W2-02 | ACCEPTED | FACT(алгебра)+INF | W2:21,27 | формула «Дано», не runtime-доказана | H/sr ND | уточнено: provenance + условность lag | ≡ B2/B3 |
| W2-03 | ACCEPTED | FACT+INF | W2:21,22,27; W1:348 | когерентность≠атрибуция | дамп/история вне | — | B4 добавляет разложения |

### PASS 2 (002)
| ID | Фин.статус | Тип | Строки | Контраргумент | Ограничения | ΔP1 | ΔP2 |
|---|---|---|---|---|---|---|---|
| A1 | ACCEPTED | FACT | W1:360-364 | break достаточен для исхода | полнота диагностики | ≡ W1-09/12 | — |
| A2 | ACCEPTED | FACT | W1:360-364 | +Infinity экзотика | runtime-порождение ND | расширяет W1-12 | — |
| A3 | ACCEPTED | FACT | W1:348-352 | типы Meta compile-time | contract.ts вне | расширяет W1-09/12 | — |
| A4 | ACCEPTED | FACT | W1:345-372 | инварианты у вызывающего | — | расширяет W1-11 | — |
| A5 | ACCEPTED (механика) / ND (достижимость) | FACT+INF | W1:347-349,361 | TS-тип≠runtime-гард | вызывающий вне | ≡ W1-11 | — |
| B1 | ACCEPTED (основное) | FACT | W2:21-23,27,33-39 | потребитель может не использовать | runtime ND | ≡ W2-01 | контраргумент «as const freezes» → REJECTED (см. §4) |
| B2 | ACCEPTED | FACT(алгебра)+INF | формула «Дано»; W2:21,27 | без фиксации lag вывод невалиден | provenance формулы ND | уточняет W2-02 | — |
| B3 | ACCEPTED | INF | W2:21,22,27 | подстановка hop вместо H помечена | sr/H гипотетич. | ≡ W2-02 | — |
| B4 | ACCEPTED | FACT(арифм.)+INF | W2:21,22,27 | совпадение 2/3≠доказательство | атрибуция ND | ≡ W2-03 | доп. разложения |
| C1 | ACCEPTED (L1) | FACT | W1:344-372,143-154 | пустой errs≠публикация | L3 вне | ≡ W1-10 | — |
| C2 | ACCEPTED | FACT | W1:157-164,297-310 | toFixed не бросает (верно) | арифметика замкнута | уточняет W1-10/14 | — |
| C3 | ACCEPTED (L2/L3 ND) | INF | W1:291-311 | L1≠L2≠L3 | потребители вне | уточняет W1-10 | — |
| D1 | ACCEPTED | FACT | W1:102-123 | вызывающий не передаёт latency>0 | scoped | ≡ W1-06 | — |
| D2 | ACCEPTED (файл) / ND (система) | FACT | W1:115-123 | fwd — строка | lookup вне | ≡ W1-05/07 | — |
| D3 | ACCEPTED (файл) / ND (система) | FACT | W1:116-123,157-164 | конверсия до входа | scoped | ≡ W1-02/04 | — |
| D4 | ACCEPTED (граница) | INF | W1:143-154 | runtime-приход sr≤0 не доказан | продюсеры вне | ≡ W1-10 | — |
| УДАР1 | факт ACCEPTED; фикс OPEN-OWNER | FACT+HYP | W1:354,158,163 | «lookup-коллапс» — ассоциация ND | L2/L3 вне | ≡ W1-10 | условие `cm.sr>0 && ===meta.sr` = HYPOTHESIS (§9) |
| УДАР2 | факт ACCEPTED; фикс OPEN-OWNER | FACT+HYP | W1:108-109,117 | measured-consistency у билдера вне | scoped | ≡ W1-06 | патч-условие = HYPOTHESIS |
| УДАР3 | факт ACCEPTED; фикс OPEN-OWNER | FACT+HYP | W1:347-349,360-364 | достижимость вне | runtime ND | ≡ W1-11/12 | guard+finite = HYPOTHESIS |
| УСИЛЕНИЕ | OPEN-OWNER | HYP | W1:354 | равенство cm.sr/meta.sr не доказано как инвариант | contract.ts вне | — | «дешевле downstream» = мнение |
| ВЕРДИКТ | OPEN-OWNER | HYP | — | «ТРЕБУЕТ ПАТЧА»≠доказательство необходимости | решение OWNER | — | не доказательство |

## 4) Разрешённые расхождения PASS1/PASS2
1. **`as const freezes` (002 B1 COUNTERARGUMENT) — REJECTED.** `as const` (W2:31) — compile-time type assertion, НЕ `Object.freeze`; runtime-мутация `PITCH_V2_CONFIG` импортирующим файлом не запрещена. Мой PASS 1 W2-01 это фиксировал верно. Основное тело B1 (литералы, отсутствие override/ветвей) — ACCEPTED; ошибочна только формулировка контраргумента. Следствие: «lag не может быть мутирован» из `as const` не следует.
2. **L2/L3 контрпримера C.** Мой PASS 1 W1-10 назвал арифметическое следствие (NaN/±Infinity/инверсия) без явного call-graph. 002 C3 добавляет точный факт: `tContentToTransportSec` вызывается в файле ТОЛЬКО из `unitsToTransport` (:301-302), у которого нет внутрифайловых вызовов; `transportSecToTContent` (:163) внутрифайловых вызовов не имеет. ПРИНЯТО: разделяю L1 (доказано) / L2/L3 (ND). Следствие — исполняемая возможность, не наблюдённый инцидент.
3. **Provenance формулы commit.** Мой PASS 1 W2-02 принял формулу как «Дано». 002 B2 верно фиксирует: ни в одном из двух файлов нет исполняемого выражения `commitLatency`; формула — предпосылка вопроса, не доказанная runtime-реализация. ПРИНЯТО как ограничение (§8).
4. **«Коллапс lookup-времён» (002 УДАР1).** Арифметика коллапса доказана для `transportSecToTContent` (:163, sr=0 → все конечные времена → tContent0). Но ассоциация этой функции с «lookup» не доказана: lookup-путь вне whitelist (W1-07/D2). ПРИНЯТО арифметику; ассоциацию с lookup понижаю до HYPOTHESIS (§9).
5. Прочих содержательных противоречий нет: по ref-монотонности, measured, clockMap-дыре, литералам, атрибуции — оба сходятся. Разногласия только в формулировках/скоупинге, не в фактах.

## 5) Неразрешённые вопросы и причины
- **L2/L3 контрпримера C** — потребители `unitsToTransport`/`tContentToTransportSec`/`transportSecToTContent` вне whitelist. Причина: store/полотно/адаптер не открывались.
- **Эффективные runtime F/H/lag/sr; captureHopSamples** — handoff и worklet вне whitelist. Причина: config.ts содержит только литералы-определения.
- **Семантика lookup / `deltaSec` / кратность commit в системе** — `context.ts` вне whitelist, НЕ открыт. Причина: запрет диспатча.
- **Историческая атрибуция 7168/162.54 ms** — дамп и git-история config вне whitelist. Причина: нет первичного артефакта прогона.
- **Типовая полнота Meta/Frame; является ли `cm.sr===meta.sr` инвариантом контракта** — `contract.ts` вне whitelist, НЕ открыт. Причина: запрет диспатча.
- **Производители clockMap/liveMap opts; потребители `measured`; достижимость undefined meta/ref и sr≤0 в runtime** — вне whitelist. Причина: вызывающая сторона не открывалась.
- **Проверки за пределами validatePublish (voice/generation/domain в store)** — вне whitelist.

## 6) L1/L2/L3 по clockMap (окончательный статус контрпримера meta.sr=44100, clockMap.sr=0)
- **L1 — прошёл validatePublish: ACCEPTED (CONFIRMED, FACT).** Payload 002 §C (meta.sr=44100, hopSamples=512, frameSamples=2048, confFloor=0.12, maskId='M1', clockMap={tContent0:0,offsetSec:0,sr:0,fwd:'',inv:''}, ref=[]) → трасса :348-350 (все 6 заданы) / :351 !(44100>0)=false / :352 !(512>0)=false / :353 !'M1'=false / :354 объект truthy → **cm.sr не читается** / :355 unitsSha undefined→skip / :360-364 ref=[] / :365-370 seams=[] ⇒ возвращает `[]`. `buildClockMap` :150 `sr: opts.sr` — проброс без гарда. Рассогласование meta.sr≠cm.sr и cm.sr∈{0,−44100,NaN} не отклоняются.
- **L2 — конвертер вызывается: NOT-DETERMINABLE.** Единственный внутрифайловый call-site `tContentToTransportSec` — `unitsToTransport` :301-302; у `unitsToTransport` нет внутрифайловых вызовов; `transportSecToTContent` :163 — нет внутрифайловых вызовов. Нужен внешний вызов + `input.units` со spans. Вне whitelist.
- **L3 — результат дошёл до потребителя: NOT-DETERMINABLE.** Попадание в display/lookup зависит от store/полотна вне whitelist. Пустой errs ≠ публикация (решает вызывающая сторона).
- **Арифметика при sr=0 (поведение функций, независимо от L2/L3) — ACCEPTED (FACT), перепроверено вручную:**
  - :158 `(t−0)/0+0`: t=0 → 0/0=**NaN**; t>0 → **+Infinity**; t<0 → **−Infinity**.
  - :163 `Math.round((t−0)·0)+0`: конечный t → t·0=0 (вкл. −0) → **0 = tContent0** (тихий коллапс всех конечных времён); t=±Infinity → Infinity·0=**NaN**; t=NaN → NaN.
  - :301-302 `+x.toFixed(4)`: NaN.toFixed(4)="NaN"→NaN; ±Infinity.toFixed(4)="±Infinity"→±Infinity; **не бросает** (RangeError только при digits∉0..100). Клампов/throw нет.
  - Ср. с W1-14: при sr=0 наклон offline-карты 0 → любая последовательность коллапсирует в константу (ties); против строгого `>` (:362) ties всё равно ошибка. Degenerate-случай, не противоречие «порядок сохраняется при 1/sr>0».
- **Итог R2:** дыра валидатора (L1) доказана; реализованный runtime-инцидент (L2/L3) — NOT-DETERMINABLE. Смешение L1=L2=L3 запрещено.

## 7) Итог measured/latency
- **FACT (файл):** :117 вычитает `m.latencySec` **безусловно**; исполняемого guard по `measured` нет — `measured` встречается только :96 (поле), :103 (тип opts), :109 (запись `?? false`), нигде не читается в условии. :122 **безусловно прибавляет** `m.latencySec` (обратное направление). Конкретно: `buildLiveClockMap({latencySec:0.05, measured:false})` → :117 вычтет 0.05, :122 прибавит 0.05. Кратность в файле: вычитание ровно одно (:117), прибавление одно (:122); :111 fwd — строка, не исполнение.
- **Смягчение через значение, не ветвь:** default `latencySec ?? 0` (:108) — при неизмеренной задержке вызывающий обычно передаёт 0 ⇒ эффект нулевой по значению, а не по guard.
- **Граница (НЕ переносить на систему):** поведение вызывающей стороны (передаёт ли latency>0 при measured=false; одна ли карта на voice/ref; сколько вызовов на кадр; есть ли round-trip) — NOT-DETERMINABLE. Однократность display в файле НЕ доказывает однократность lookup в системе. ACCEPTED D1/D2/D3 в файловом объёме.

## 8) Итог commit/hop
- **Литералы текущего config (FACT):** F=frameSize=2048 (W2:21), hop=512 (W2:22), lag=3 (W2:27), tickMs=46 (W2:23). Единственный объект `as const`, без override/env/DEV-PROD-ветвей; `WINDOW_V2_CONFIG` (W2:33-39) переносит только thetaWin/tolerance/halfLagFloor/halfLagSpan/octMargin. Это **определения**, не эффективные runtime-значения: handoff вне whitelist → runtime F/H/lag/sr NOT-DETERMINABLE. `captureHopSamples`/`sampleRate` в config отсутствуют; config.hop ≠ captureHopSamples автоматически.
- **Формула commit latency НЕ доказана двумя файлами как runtime-реализация:** ни в pitchviz.ts, ни в config.ts нет исполняемого выражения `commitLatency = F/(2sr)+lag·H/sr`. Она дана в W2-Q2 как «Дано» (источник — clock-domain.ts, вне этой волны). Принимаю ограничение 002 B2.
- **Алгебра (FACT, при sr>0):** `commit>hop` ⟺ `F/2+lag·H>H` ⟺ **`F>2H(1−lag)`** ⟺ `F/2+(lag−1)H>0`. lag≥1 → истинно при любых F,H>0; lag=0 → `F>2H`; lag<0 → `F>2H(1+|lag|)`. Инверсия (commit≤hop) при F=2048 возможна только если lag≤0 и H≥F/(2(1−lag)): lag=0,H=1024 → равенство; lag=0,H=2048 → commit<hop.
- **`commit>hop` только при явных предпосылках:** (а) формула — фактическая runtime; (б) lag≥1 зафиксирован (текущий литерал 3, но runtime-эффективность ND и мутация не запрещена); (в) F>0, sr>0; (г) H=captureHopSamples>0 (значение ND). При текущем литерале lag=3 условие алгебраически выполняется для любого H>0, но это условный вывод, не runtime-факт. Численные варианты (H=512, sr=44100 → 2560/sr vs 512/sr, 5:1, ≈58.05/11.61 ms; H=2048 → 7168/sr vs 2048/sr, 3.5:1) — **гипотетические**, sr/H вне подтверждения.
- **Историческая атрибуция 7168/162.54 ms — NOT-DETERMINABLE.** F=2048, lag=3 совпадают с текущими литералами; H=2048 ≠ config.hop=512 (требует captureHopSamples=2048, вне whitelist); sr=44100 в config нет. 7168 допускает иные разложения при том же F: (lag=6,H=1024), (lag=12,H=512), (lag=2,H=3072), analyser-путь 3.5·2048. Арифметика 7168/44100=0.16253968…→162.540 ms верна (перепроверено: 1792/11025, 11025·0.1625=1791.5625, остаток 0.4375/11025=0.0000396825…). Арифметическая воспроизводимость ≠ историческая атрибуция (согласуется с ERRATA).

## 9) Отдельный список HYPOTHESIS (НЕ решения, НЕ доказанные требования контракта)
- **H1 `clockMap.sr > 0` как требование контракта** — HYPOTHESIS / OPEN-OWNER. Два файла не устанавливают это как инвариант: `buildClockMap` пробрасывает любой sr (:150), валидатор не проверяет. Разумно для поведения конвертера, но не доказанное требование.
- **H2 `clockMap.sr === meta.sr` как инвариант контракта** — HYPOTHESIS / OPEN-OWNER, **возможно неверно**: meta.sr и clockMap.sr могут быть разными доменами по дизайну (напр. display sr против content sr). Равенство не доказано двумя файлами; contract.ts вне whitelist. НЕ endors'ю как требование.
- **H3 УДАР2 «consistency-проверка measured/latencySec»** — патч-условие, HYPOTHESIS / OPEN-OWNER. Факт D1 (безусловное вычитание) доказан; необходимость и форма фикса — нет.
- **H4 УДАР3 «guard формы входа + finite-проверка tContent»** — патч-условие, HYPOTHESIS / OPEN-OWNER. Факты A5/A2 доказаны; фикс — нет.
- **H5 УСИЛЕНИЕ «cross-check cm.sr===meta.sr дешевле downstream-фильтров»** — мнение о дизайне, HYPOTHESIS / OPEN-OWNER; опирается на недоказанный H2.
- **H6 ВЕРДИКТ «ТРЕБУЕТ ПАТЧА»** — рекомендация, OPEN-OWNER; НЕ доказательство необходимости конкретного изменения (прямое указание диспатча).
- **H7 «коллапс lookup-времён»** — ассоциация `transportSecToTContent` с lookup-путём, HYPOTHESIS / ND (lookup вне whitelist). Арифметика коллапса доказана (§6), ассоциация — нет.
- **H8 runtime-приход плохих значений** (cm.sr≤0, measured=false∧latency>0, undefined meta/ref, +Infinity/отрицательный tContent от экспортёра) — HYPOTHESIS / ND достижимости (D4/A2/A5). Дыры доказаны как исполняемые возможности, эксплуатация не доказана.
- **H9 формула commitLatency как runtime-реализация** — предпосылка «Дано», provenance ND (§8).

## 10) Final status и ограничения
**Доказано в whitelist (FACT, ACCEPTED обоими):**
- validatePublish: строгая монотонность ref `>` c break на первом нарушении (:360-364); пустой ref проходит; +Infinity единственным/первым — проходит, −Infinity первым — отклоняется, NaN/повторы — отклоняются, отрицательный/дробный единственный — проходит; presence-only для stemSha/analyzerSha/frameSamples/confFloor (''/0/NaN проходят), диапазон только sr>0/hopSamples>0; clockMap — только truthy (:354), sr↔clockMap.sr НЕ проверяется; voice/generation/domain/порядок seams НЕ проверяются; нормализации нет; при undefined meta/ref — TypeError (отдельный класс отказа). «Монотонность последовательности» ≠ «корректность временных данных» и ≠ clock-domain — не смешиваю.
- Конвертеры: :117 безусловное вычитание latencySec, :122 безусловное прибавление; measured не читается исполняемо; perf→ctx в файле нет; домен входа не различается; no_pitch-ветви нет; арифметика sr=0 (NaN/±Infinity/коллапс) точна.
- config: литералы F=2048/hop=512/lag=3/tickMs=46, без override/ветвей; `as const`≠freeze.
- Алгебра commit>hop ⟺ F>2H(1−lag); арифметика 7168→162.540 ms.

**NOT-DETERMINABLE:** L2/L3 контрпримера; эффективные runtime F/H/lag/sr; captureHopSamples; семантика lookup/deltaSec и кратность commit в системе; историческая атрибуция дампа; типовая полнота Meta/Frame и инвариант cm.sr===meta.sr; производители/потребители opts; достижимость плохих входов в runtime; проверки вне validatePublish.

**OPEN-OWNER / HYPOTHESIS (не решения):** все патч-условия 002 (УДАР 1–3, УСИЛЕНИЕ), вердикт «ТРЕБУЕТ ПАТЧА», условия `cm.sr>0`/`cm.sr===meta.sr`, ассоциация transportSecToTContent с lookup. Необходимость и форма любого изменения — решение OWNER, не доказательство этих двух файлов.

**Ограничения:** статика ровно двух файлов; runtime не запускался; git-история недоступна (bash deny); SHA byte-level не пересчитан (строки/полнота сверены); модельная независимость не заявляется (обе стороны qwen4-max); blind процедурный, техническая изоляция не гарантирована. context.ts/contract.ts НЕ открывал; новую волну не начинаю; реализацию/патч не предлагаю. PASS 3 завершён.
