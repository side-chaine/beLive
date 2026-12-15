# beLive · что изменилось с rev3 (2026-12-03) → снимок 2026-12-04

Предыдущий пакет `007-GPT11-BELIVE-ENGINE-PACKAGE-2026-12-03.zip` (rev3, 268 файлов, SHA `8dcedf30…`, корень `beLive-GPT11-2026-12-03`). **Не отдавать как есть — концептуально мы ушли.** Старый взят как скелет `code/`+`docs/`+`data/`, всё ниже — сверху текущего состояния `pitch-a8-sandbox@ea858cd`. Старая ревизия `05-MANIFEST-SHA256.txt` сохранена как `.prev-rev3`, регенерирован `05-MANIFEST-SHA256.txt`.

## Питч-движок / ПичЛайн
- `hit-signal.ts` **канон 702 от 03.12.2026**, `R2`; `ZONE_IN_CENTS=35.8`,`ZONE_ANCHOR=50`,`THETA_GAP=14.17`, `maxGapFrames=max(0,floor(gapBreakMs/hopMs))`, `unusable`, `statAt` по индексу+`targetCents!==t`, **octave не исключается из медианы**, `octave own+window`, `gap`,`pending`,`no-window`,`reason==='ok'`-знаменатель, `zone==='unclear'⇔reason!=='ok'`, `hitAt`, `hitParamsFrom`, `ZONE_OUT=50`.
- **+ `r3-live-cadence.ts` (untracked, 11:53):** `R3_LIVE_CADENCE hop=frame=PITCH_V2_CONFIG.frameSize=2048`,`lag=3`,`sr=48000`,`hop=frame=2048`, + `r3-live-cadence.test`. `PitchEngineV2Adapter` `hop=buf.length`,`frameSize=PITCH_V2_CONFIG.frameSize`, `commitLatencySec=F/(2sr)+lag·H/sr=149.333`. **`R3LivePanel`** (untracked) исторически hop=1024→**исправлен**; использует `R3_LIVE_CADENCE`. **`R3LivePanel`-числа до 11:53 недействительны.**
- **+ `verdict-adapter.ts` (untracked):** `verdictOf`, F3 `'in'|'off'|'unjudged'`, `near`выключен, `reason==='ok'`,`zone unclear→unjudged`, `keyMemberOf→null`. +test. `data-verdict` в `R3LivePanel`. **`data-w`/`data-sync` — нет в repo.**
- `card-params.ts`,`contract.ts`,`hit-signal`,`pitchline` обновлены; `pitchline DEFAULT_PARAMS` `44100/1024/0.12/lineConfFloor0.5/jumpCents300/confirm2/gapBreak34.829932/minNoteMs/ windowMs/depthScale/transitionMs`, `GAP_BREAK_HOPS=1.5`, «detector-level confFloor remains 0.12».
- `hopCost` `1024/44100`; `dtSec 1024/48000=0.0213333`; ARCH-02 `0.021` (расхождение); `tContent` сэмплы vs `tContentMs`; `unitsToTransport` **индексы кадров**, секунды→fallback+0.429с; `ClockMap sr=1000` live vs `48000` offline.
- `wordSync.store.ts` **+ `getLineTimeOffset`** (untracked/modified, **не committed**); `markerType≠M2`,`|delta|≤3`,+0.770 Papercut,`i=43`. C-G7 anchor `hasUsableWordSyncForLine` `words.length>0 && shouldEnableWordHighlight`,`band≥0.55`,5 consumers.

## Гвен5 r5 + канон Ф2c (новое с 12-03)
- `PROGRESS-01` r-реестр K1–K40/M1–M3/D-r8/O1–O4 SHA `8dbede56…`; `PROGRESS-02` r14 + **§9 тела r14** + **§10 §10.1–§10.5 финальная ревизия** SHA `32aad3c2…`, `stillOpen` выводится, `F.requirementIds`/`limitReasons`, `aggregate`/`phaseClosure`, `closedOnStand`, `C-G4b`, **C-G7 owner 702**; **§4/§5 исторические r11**.
- **r5 HTML `GWEN5` r5**: `CANON`,`R3`,`HitTrack`,`agg`,`gates`,`C-G1…C-G8`,`C-G4b`,`C-G7`,`matchPairs`,`verdictOf3`,`flap4`,`disclaimer`,`showPass`,`BILLY_TOKENS`,`EXPECTED_TOKEN_SHA`,`TOKENS_MATCH`, `targetSource`, `exercise`, `live.numbers=0`. **r5 ≠ repo** (r5 `HitTrack`/`agg`/C-G6 vs repo `hitTrack`/r14/C-G6!). **r5-файл source-of-record pending Gwen5 r6 + byte-SHA** (`4989ec…` заявлен; из чата не считано).
- **Аудит Ф2c 007:** **41 PASS / 4 FAIL / 2 NOT-VERIFIABLE / 47 ID, K26 отсутствует**; 4 FAIL (K16,K37,K39,K40) фикс r14; **4 круга r14**; Ф2c закрыта по C-G1…C-G6+C-G8, **C-G7 открыт**. `F2C-INDEPENDENT-AUDIT`.
- **Q1–Q6 вердикты 007** → `gwen5/007-VERDICTS-Q1-Q6-2026-12-04.md`. 
- **Q6 `flap4Rate≤1.80` ОТОЗВАНА** `gwen5/00-DECISIONS-AFTER-GWEN.md` **Gate I line15** SHA `41f82945…`; замена `flapTau`/`2·targetChangeRate`; **R5-19 отдельно**; мои `concept-centrum75` MD02/04 по Q6 **под сведение**. 
- **P1→P1B** (`line` нейтральная, ни одного `data-w`; `none` статичный); **П2**; цвет слова `in/near/off` `near`выключен; 2-канал; контраст; **no цвет вердикта на `line`** (C-G4+нет агрегации); **вариант B после line-only**; отклонение кадровое; `live.numbers=0`; **not invent**. **C-G4 K37 F-05**; **C-G2/C-G3/C-G8 пустышки** + **C-G5 PASS на нуле пар** + `matchPairs` жадный + `provider`. 
- **Упражнение** = генератор `targetCents`, `hitTrack` не меняется; `Meta.targetSource='exercise'`,id/version/**SHA**; пауза `null`. **7 классов трека** не двигают пороги. **C-G7 5 consumers** + 4 уровня + 2 мутации. 
- **702 plan** (два объекта/два слоя; r5-stand file:// headless мутации; WSL `pitch-a8-sandbox@ea858cd` `src/sandbox702/r5`+`?s702=1`; MICRO-PACK+**operator-702**+GO; targeted vitest; **r5≠repo**; Q1–Q6 приняты; **Q6 `00-DECISIONS-AFTER-GWEN.md` SHA`41f82945…` line15 «пока не отправлял»**; r6). 

## Замер (rev3 + актуальное)
- BTH 9191/5110/4080/0.740196, +3020/1060 0.259804, `flap4 1.012`, `flap4Rate`, +3181/−984/−679, `above719/below341`, `inSec87.04`,`judgedSec`, `oct502/0.098239`,`glide472/0.115686`,`under408/0.100000`,`rhythm104/289/0.359862`,`voiced6113/2057/169`, `depth`-round3/+4, `aperiodic`, классы. 
- **корпус9** `25976/18472/0.711118`; слой-база `measure-2026-12-02` `3674/2727/0.742243/0.210397/0.04736`→`4080`; **разные знаменатели** `addressed/judged/in/voiced`, `oct addressed`,`glide/under judged`,`rhythm boundaries`. **`addressed=5110`** no вывода линейки. **9191×0.021=193.01 vs ×0.0213333=196.08 +3.07**. 
- **ловушка `7×21.333=149.333=commit`**. **два gap** `50`/`34.829932`. **Q2-timing** `windowFrames=7 live298.7/offline149.3`. `PARITY`. **NOT-VERIFIABLE≠PASS**. 
- **FROZEN:** `src/audio/core/AudioEngineV2.ts`,`src/audio/compat/patchV1.ts`,`src/bridges/*`,`src/services/track.orchestrator.ts`,`_`; +`main`,`engine-v3/*`,`vendor/*`; frozen→stop. **ничего не применено/commit/push.** 

## Концепция
- `concept-centrum75/` мои **5 MD Центр_75** (01 система/02 замер/03 гейты/04 продукт/05 вопросы). `docs-current/PACK-CENTRUM75` канон пакета. `docs-current/` PROGRESS+notes+ARCH+brief. `gwen5/`. `concept-centrum75` MD **Q6 reconciliation pending**. 
- **Триада/П1B/П2/дисклеймер/классы/упражнение/Гвен5-гейт/6 дополнений/Билли/`live.numbers=0`/not-invent.**
