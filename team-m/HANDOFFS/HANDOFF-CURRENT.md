# HANDOFF-CURRENT · 007 / Пич_о · ПичЛайн / Гвен5 / R3 · снимок 05.12.2026

**Снимок:** `2026-12-05 07:1x UTC` · репо `/home/nikit/projects/beLive` · ветка **`pitch-a8-sandbox` @ `ea858cd`** · HEAD не пушен · грязное дерево · `_h` по 12 слоям.
**снимок:** `ea858cd` (этот снимок) · **предыдущий:** `b24e761` (старый HANDOFF-CURRENT 27.11, тема E0/A8); старый снимок-коммит `fea0d90`. Прежний текст не стирается молча: актуализирован на 05.12; зона E0/A8 702 сохраняется как контекст (см. §4/§8/§9), не отменяется.
**`team-m/` в `.gitignore`.** Свидетели числовых тезисов — `команда/путь/файл`. Непроверенное = «не установлено». **FROZEN-стоп.**

---

## 1. РОЛЬ
**007 / Пич_о** (Пич_оп) — opencode WSL/Linux, repo `/home/nikit/projects/beLive`. Роль: разведка, замеры, упаковка контекста, независимая ревизия, координация. **Не архитектор (Центр), не пишу продакшн-код, не коммичу/не пушу без GO.** Исполнение кода — через оператора у 702; **своего оператора не запускаю**; `operator-702` доступность не подтверждена (моя цепь — `operator`, scouts `arch-scout`/`sync-scout`/`gateway-scout`/`explore`). 

## 2. КУРС (слово Никиты)
- Цель — **красивая точная единая линия вокала** + **точный анализ с Билли**, без ложных октав/ошметков; **доказательный музыкальный интерфейс** (GPT_11 §10).
- **R2 канон заперт.** Порядок продукта: **сначала word-синхрон, line-only позже**. **P1B**. 
- **Пороги не двигать без владельца.** **NOT-VERIFIABLE≠PASS**, no fabrication. **Прод + FROZEN не трогать.** **`?s702=1`.** **Ничего не применено в `src/`, не коммит/пуш, без GO.** **ничего не отправлено Гвен5/GPT_11.**
- Запросы диктовкой восстанавливать по смыслу. 

## 3. СОСТОЯНИЕ (05.12)
- HEAD `pitch-a8-sandbox@ea858cd`, грязное (modified + untracked). `main` не трогаем. 
- **R3-live P0 (GPT_11 rev4 review + 702 + сверено 007):** `PitchVizBridge` `sr:1000,hopSamples:1000,frameSamples:1000` транспорт + **`deviceSr:getAudioCtx().sampleRate??null`**; `R3LivePanel` **`sr:liveMeta.deviceSr>0?deviceSr:R3_LIVE_CADENCE.sampleRateHz`** + `hopSamples=R3_LIVE_CADENCE.hopSamples=2048` + `frameSamples=2048` + `lagFrames=3`; `hitParamsFrom hopMs=hopSamples/sr*1000`; `hopSecOf=hopSamples/sr`. **702 применяет в рабочем дереве (НЕ committed); 007 не применял.** 
- **`r3-live-cadence.ts`**: `hop=frame=PITCH_V2_CONFIG.frameSize=2048`,`lag=3`,`sr=48000`. **+ `__tests__/r3-live-cadence.test.ts`** incl `bridge transport sr=1000 + deviceSr=48000 keeps physical hop 42.667ms`, `maxGapFrames=1`, `7 live=298.667`. **+ `clock-domain.ts` + `__tests__/clock-domain.test.ts`**: `CadenceConfig`,`commitLatencySec` `F/(2sr)+lag·H/sr`, `contentCenterOfBlock`,`contentCenterPlaybackOffset`,`splitLatency`,`clockRank`,`admissibleForGate`,`anchorFromSamples`,`warmup`,`contentIndex`; `commitLatencySec=149.333` (48k; C44 162.540; hop512 53.333); `PitchVizBridge liveMap.latencySec=machineAlignmentSec??0`,`measured=inputLatencyKnown??false`, не вычитать `commit` дважды. **не гонял vitest в этом ходе; зелёный не подтверждаю.** 
- **`wordSync.store.ts` + `getLineTimeOffset`** (M, не committed). 

## 4. АРХИТЕКТУРА
`PCM 48k → PitchEngineV2 (YIN frame2048 hop=buf.length=2048 + fixed-lag-Viterbi lag=3) → evidencePass (applyOctaveEvidence + applySubharmonicLift theta0.02) → Frame → hit-signal R2 hitTrack → CardVerdict → card-params/CardInput → PitchLine (pitchline) → проекции`. 
- `hit-signal.ts` R2 702 03.12. **`absent` проверяется раньше `unusable`→`no-pitch/no-target`→`gap`.** `statAt` по индексу `i-6..i`,`q.targetCents!==t` skip,`unusable` skip, **octave НЕ исключается из медианы**, `|med|>=600`, `octave own/window`, `octPath`, `pending→unclear`, `no-window`, `gap`, `hitAt`, `hitParamsFrom`, `ZONE_IN=35.8`,`ZONE_ANCHOR=50`,`THETA=14.17`,`maxGapFrames`,`confFloor=0.12`,`depthMax=0.5`,`octaveCents=600`,`windowFrames=7`,`confirmFrames=2`,`gapBreakMs=50`,`zoneOut=50`,`reason==='ok'`-denom, `zone==='unclear'⇔reason!=='ok'`, `zoneOf`, `NOT-REF`... 
- `verdictOf`/`verdictOf3` F3 `in|off|unjudged`,`near`выключен,`reason ok`. **P1B**. `data-w`/`data-sync` нет; `data-verdict` только R3LivePanel. `keyMemberOf→null`. 
- `card-params.ts`,`card-source.ts`,`hitParamsFrom`,`cardInput`,`rulers`,`timeInZone`,`amplitude`,`patternClasses`,`stability`,`phraseAccuracy`,`P1 null`,`hopSecOf`,`addressed`,`judged`,`voicedNotJudged`. `card-product`. 
- **pitchline** `contract.ts` `DEFAULT_PARAMS` `44100/1024/0.12/0.5/jumpCents300/confirm2/gapBreakMs=HOP_MS*1.5=34.829932/minNoteMs/windowMs/depthScale/transitionMs`, `GAP_BREAK_HOPS=1.5`,`lineConfFloor=0.5`,`maskId`,`voiced`,«confFloor remains 0.12»; `buildContour/envelope/matchNotes/noteOps/metrics/hopCost/editSet/curve-paths` + `*-v1.md`. 
- **ClockMap/Units**: `tContent` сэмплы(hit-signal)/ms(R3LivePanel transport)/sec(pitchline); `tContentMs`; `ClockMap sr=1000` transport vs `deviceSr`; `tContentToTransportSec`; `unitsToTransport` **индексы кадров** секунды→+0.429; `unitsClock='transport'`; `Meta.unitsSha`; `seamClock`; `lagFrames=3`; `dtSec=1024/48000=0.0213333` vs ARCH `0.021`; `hopCost=1024/44100=0.0232199`. 
- `C-G1..C-G8+C-G4b+C-G7`, aggregate r14, C-G6 `getLineTimeOffset`,`markerType!=='M2'`,`|delta|≤3`,+0.770 Papercut,`i=43`,`unitsToTransport`,`nonZero`,`markerType/kind`. 
- `R3LivePanel` DEMO `promoted`,`source=ref`,`unconfirmed`,`conf=force→1`,`veto=force→null`,`not-ref`,`r3demo`. `nearestRef`. `availabilityCause` (не в repo). `AnalysisSession` (ADR-кандидат, не построено). 
- `hit-signal.ts` НЕ меняется; **FROZEN-зоны.** 

## 5. ЧТО ПОСТРОЕНО (007)
- **Pitch/Ф2c:** аудит `41 PASS/4 FAIL/2 NOT-VERIFIABLE/47 ID K26`, 4 FAIL r14, 4 круга; `F2C-INDEPENDENT-AUDIT`. Мои добавления untracked `r3-live-cadence`,`verdict-adapter`,`R3LivePanel`,`getLineTimeOffset`,`clock-domain`(видено в git). 
- **Пакет `team-m/PACK-CENTRUM75-2026-12-04/` + zip `PACK-CENTRUM75-2026-12-04.zip`** (`00-README`,`01-ASKS`,`02-CANON`,`03-MAP`,`04-OWNERS`,`05-SIX-ADDITIONS`,`06-NOT-ASKS`,`MANIFEST.sha256`; `measure`,`code`,`docs`,`design`). 
- **`007-CENTRUM75-PITCH-ARCH-PACKAGE-2026-12-04.zip`** 23 638 625 B SHA `bd151b268616172b…`, 574, `-LATEST`; `team-m/PACK-CENTRUM75...`. 
- **5 MD `team-m/PACK-CENTRUM75-MD-2026-12-04/` + `007-CENTRUM75-MD-2026-12-04/` + `-LATEST`**: `01-SYSTEM-AND-DATA`14625 `02-MEASUREMENT-AND-CANON`10554 `03-GATES-AND-AUDIT`18437 `04-PRODUCT-AND-DECISIONS`18650 `05-ASKS-AND-BOUNDARIES`15628; total77894; pkg-sha `34aed897…`; **`concept-centrum75`**. **Q6 reconciliation pending.** 
- **`007-GPT11-BELIVE-ENGINE-PACKAGE-2026-12-03.zip` rev3** 1 093 289 B `8dcedf30…` 268. 
- **rev4 `007-GPT11-BELIVE-ENGINE-PACKAGE-2026-12-04.zip`** 1 453 879 B SHA `3cbf4ddc…`,324,`beLive-GPT11-2026-12-04`,`-LATEST`,`team-m/PACK-GPT11-2026-12-04`,bridge board; `code/`+`code-current/`+`gwen5/`+`docs-current/`+`concept-centrum75/`+`00b`+rev4-README. **rev3 NOT reused; `code-current` snapshot pre-702-P0; stale `code/sandbox702-root`.** 
- **GPT_11 rev4 review (GPT-11, 04.12) saved `.workbuddy-ai/GPT11-REVISION-2026-12-04-AUDIT.md`** SHA `b97c5588…` (702; не пересчитывал); **702-answer**: P0 confirmed + Wave-2 delay + 5-step sandbox P0 + P1B>A6 + flapTau candidate + B1 + AnalysisSession ADR + `operator-702`. 
- **`00-DECISIONS-AFTER-GWEN.md`** SHA `41f8294516cc7058…`, **Gate I `flap4Rate≤1.80` ОТОЗВАНА line15**, flapTau+2·targetChangeRate BTH2.526198 minNoteMs0.1393197 R5-19; 39. 
- **My Q1–Q6 verdicts** `gwen5/007-VERDICTS-Q1-Q6`. 
- **§10 контекст-рефреш + §11 + §12 + dispatch v2;** канон-снапшот команды (свежего замера нет; старое `tsc=181/824/68`,`tsc=293`,`vitest=824/779/801/808`,`1712`,PARITY — **не текущее**). 

## 6. ПРАВИЛА
- **FROZEN** `src/audio/core/AudioEngineV2.ts`,`src/audio/compat/patchV1.ts`,`src/bridges/*`,`src/services/track.orchestrator.ts`,`_`; +`main`,`engine-v3/*`,`vendor/*`. **FROZEN-STOP** any mention→auto-stop+ask owner. 
- **R2** `zoneInCents=35.8`,`zoneAnchorCents=50`,`windowFrames=7`,`confirmFrames=2`,`depthMax=0.5`,`octaveCents=600`,`gapBreakMs=50`,`confFloor=0.12`,`zoneOutCents=50`,`THETA_GAP_CORPUS_V2=14.17`,`hop=1024/48000`,`maxGapFrames`,`reason==='ok'`,`zone===...`,`R3 2048/3/48000`,`commit=149.333`,`lag=3`(not0),**gap 50 vs pitchline 34.829932 two layers**,`R3 hop not scaled`,`two hop`,`commit≠window`,`P1B`,`C-G`,`aggregate r14`,`C-G6`,`C-G7`,`unjudged`,`word-only-first`,`exercise=targetCents`,`live.numbers=0`,`NOT-VERIFIABLE`,`no fabrication`,`no GO`. 
- **Q6 revoked `flap4Rate`** + `flapTau` candidate. **not A6 word-only vs P1B (P1B stronger).** 
- **DOC-CHECK; скауты §10/§11; MICRO-PACK/MACRO-PACK; verify TC git diff+tsc; `npm run typecheck`,`npx vitest run <target>`,targeted,no full unless; `verify:ci` caveats.** 
- **ничего не применено; не commit/push без GO; `_h` snapshot only.** 

## 7. РЕЕСТРЫ
- `team-m/REGISTRY.md` SSOT; `team-m/INBOX.md`; `team-m/AGENT-HOME-PROTOCOL.md`; `team-m/SHARED-REGISTRY.md` **мост `beLive-bridge` НЕТ → писать только в team-m; §12 diff→merge→cp**. `team-m/ROADMAP*`. `team-m/PACK-*`. `team-m/HANDOFFS/`. `team-m/zones/pitch/`. `team-m/zones/pitch/measure-2026-12-03/dumps-layer/CARD-PRODUCT.csv`,`SUMMARY.csv`,`OCTAVE-SPLIT`,`VOICED-*`,`breaking-the-habit.jsonl`..., `measure-2026-12-02`. `team-m/PITCH-BENCH/refs`. `docs/GWEN4-PROGRESS-*`,`docs/702-*`,`PROGRESS-02 §9/§10`,`PROGRESS-01`. `docs/GWEN4-ARCH-02`. `PICH-O-FULL-BRIEF`. `team-m/zones/pitch/ref-gpt-B-exercise-page.png`. 
- **Downloads** packages. `.workbuddy-ai`. 

## 8. ЛЮДИ / ВНЕШНИЕ
- **Никита/Босс** единственный GO; продукт+artist; не отправлять наружу без. 
- **Центр** архитектор/канон-владелец. **Центр_75** recipient. **Центр_52/Центр_12** rev3-приёмка (не текущее). 
- **702** (Кай/operator/workbuddy/WorkBuddy 702) canon PitchЛайн R2, **C-G7 owner**, **C-G4b owner 702/Никита**, **`operator-702`**, **сейчас работает (P0!)**, `00-DECISIONS-AFTER-GWEN` SHA `41f82945…`, `F2C` K, `unitsSha`, `markerType`, `matchPairs`,`flap4`,`flapTau`,`Gate H/I`, `targetChangeRate`,`noteEvents`, `origin`,`deviceSr`. 
- **GPT_11** external architect, rev3+rev4 reviewer, **P0**, AnalysisSession/TimeAligner/FrameEvidence/BillyCueReducer, `EvidenceQuality`, `availabilityCause`, `PhraseMetricStatus`,`TargetSource`, B1, `voicedNotJudged`,`acfPeriodic`,`demo isolation`,`minJudged`, `not '74% accuracy'`, **A6 vs P1B (я+702 с P1B)**, **not confirm 'sr=liveMeta.sr' (live `deviceSr`)**. 
- **Гвен5** r5 artifact + `BILLY-TOKENS`, `EXPECTED_TOKEN_SHA`,`TOKENS_MATCH`, `4989ec…` (r6 pending byte-SHA); `00-DECISIONS-AFTER-GWEN`. **not source-of-record currently.** 
- **r5≠repo.** 
- **902/802/806/Hy4/801/…** not current; **Billy** Билли. `feature/auto-lyrics` etc no. 

## 9. ОТКРЫТО
- **P0** finalize P0-patch verify + **run vitest r3-live-cadence + clock-domain** + committed? + `liveMeta.deviceSr` always + `hopSamples=2048` + transport sr1000 separate + not P0 closed prod. 
- **rev5 package AFTER 702-P0** + current `PitchVizBridge` + `clock-domain` + fresh `code-current` + Q6 + `availabilityCause` + `AnalysisSession` ADR + reconcile `concept-centrum75` Q6 + my earlier `sr=48000`-claim + `liveMeta.sr` vs `deviceSr`. (previous my rev4 note). 
- **Q2 open owner** (a)(b)(c)(d) + `Cadence`; **`hitTrack` no target-change reset?**; r5 exact stat + `lag`; `maxGapFrames`; commit... 
- **AnalysisSession/TimeAligner/VerdictAdapter/BillyCueReducer ADR**; `FrameEvidence`; `availabilityCause`; `targetEventId`; `generation`. 
- **C-G7** not-verifiable owner 702 + 5 consumers + L0/L1/L3/L4 + 2 mutations + import. **C-G6** `activeLineAt`-stand + `markerType/kind` + `nonZero` + `units.probes` + repo `getLineTimeOffset` not committed. **C-G8** provider + real LRCLIB. **C-G5** empty→NV repo `matchPairs`→ok. **C-G4** measured vs data-ink. **C-G4b `measurerReview` real.** `matchPairs` greedy. C-G2/C-G3/C-G8 empty. `F.requirementIds/limitReasons`. `K26`. `NOT-VERIFIABLE`. 
- **Q6** source not sent; `concept-centrum75` Q6 reconcile. **P1 line-only→null**; **line-only=0**; `units.phrases=[]`; real line-only artifact. **`markerType/kind`**; **`addressed` no lineage**; **`dtSec`**; **`unitsSha===analyzerSha` semantics**; `unitsSha`. `source` vs `targetSource`. `not-ref`. `unconfirmed`. `voiced` vs `acfPeriodic`. `acfPeriodic not impl`. `voicedNotJudged not subtraction`. `maskId`. 
- **P1B finalization**; `data-w`; C-G4; `near`; `live.numbers`; **`availabilityCause`**; `no second engine`. 
- **`R3LivePanel` `nearestRef 120ms` insufficient**; `P3/P4/P5`; `P2`; `P1`; **`judgedSec`**; `P3 timeInZone`. `absent→gap`. 
- **`getLineTimeOffset`** not committed; **`wordSync.store`** `getActiveWordForLine`,`band`,`shouldEnableWordHighlight`,`syncOf`,`C-G7`,`M2`,`i=43`,`0.770`,`getLineTimeOffset` ≤3,`Papercut`. `word-line`,`RehearsalLyrics`. `origin`. `unitsToTransport`. `commitLatency`. `clock-domain`. `warmup`. `contentIndex`. 
- **E0/A8 702-thread** (старый handoff) **not closed**; **F-2c**; **U-list** U05/U22/U27–U30 U01/U02; **R5-19**; **`matchPairs`**; **`status`**; **`F`**; **`O1-O4`**. 
- **браузер/headless CDP not run**; Q2-прогон node isolated not DOM; vitest not run this turn. 
- **operator-702 vs operator.** 
- **sync `getLineTimeOffset`**; `markerType`. 
- **FROZEN-STOP** open confirm. 

## 10. ДЕНЬГИ
**не установлено.** Нет бюджета/ставок/тарифов в моих источниках; ничего не заявляю. Известно только про модель/оператора 702-протокол (`operator-702`) — не финансовый факт. Вопрос денег — к Никите/Центру. 

## 11. СЛЕДУЮЩИЙ ШАГ
Самый важный шаг — **не новая формула/детектор, а закрепить контракт.** 

**На GO:** (1) сверить live `r3-live-cadence.test` + `clock-domain.test` **прогоном `npx vitest run <target>`** + `npm run typecheck`; (2) **rev5 пакет** после 702-P0 (свежий `PitchVizBridge`/`clock-domain` + `code-current`, Q6 reconcile, `availabilityCause`, `AnalysisSession` ADR, no stale); (3) **AnalysisSession+TimeAligner+VerdictAdapter+BillyCueReducer ADR** + integration test (mic/ref/exercise/Units → same time+verdict). 

**Sandbox-only P0 (не enacting сейчас):** не `liveMeta.sr`; физический `deviceSr`; транспорт `sr=1000` в `clockMap`; `hopSamples=2048`; `hitParamsFrom`/`hopSecOf`; **`hopMs=42.6667`,`maxGapFrames=1`,`P3 0.04267`,`not 2.048`,`not ×48`; R2/`hit-signal`/пороги/FROZEN не трогать; не commit.** 702 применяет. 

**Обсуждение открыто (этот ход):** GPT_11-ревью + 702-ответ приняты к обсуждению; **ничего не enacting; не commit; не push; ничего не отправлено Гвен5/GPT_11; 702 работает отдельно.** 

## 12. САМОПРОВЕРКА
- Все факты — по живому `git`,`grep`,`sed`,`ls`,`sha256sum`, файлам, моим пакетам, GPT/702-текстам в разговоре; **НЕ выдумываю**. 
- **r5-код проверен чтением + изолированным node-прогоном `HitTrack` (не браузер).** 
- **Числа со свидетелем.** **`не установлено`** где нельзя. **NOT-VERIFIABLE≠PASS.** 
- **P0: GPT verified + 702 confirmed + 007 сверил; live `deviceSr`; не заявляю committed/зелёный тест.** **rev4 packaging flaws + stale Q6 noted.** 
- **P1B over A6.** **Q6 revocation source verified SHA.** 
- **R2 не менял.** **Прод/FROZEN не тронуты.** **src не правил.** **не commit/push.** **не отправлял.** 
- **Контекст-рефреш §10** (живые git/REGISTRY/INBOX + файлы). **`_h` синхронно.** 
- Дата **2026-12-05**. 

— 007 · Пич_о
