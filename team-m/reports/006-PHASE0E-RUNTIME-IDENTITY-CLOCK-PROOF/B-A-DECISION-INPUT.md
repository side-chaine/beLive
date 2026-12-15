# B-A-DECISION-INPUT

```text
006 OUTPUT:
  ACTIVE PRODUCER:
    Runtime-факт: mic-путь адаптера (P2) был запущен и упал (permission-denied,
    PitchVizBridge.tsx:376 → PitchEngineV2Adapter.ts:457/510). Транспорт V3 играет.
    P1 (yin), P3 (analyser), P4 (vocal) — NOT-VERIFIABLE на runtime:
    нет кадров и нет инструментации. Источник кадров в активном пути не доказан.

  IDENTITY CHAIN:
    Разрывы: у yin нет sourceSequence/sourceGeneration; main-thread мутирует
    сообщение (tAudible); ring теряет поля; адаптер пересоздаёт кадр и заменяет timestamp.
    Единственное source-поле: blockIndex у pcm-capture. Adapter-derived
    contentIndex = blockIndex − lag не является source identity.
    Runtime trace кадра: NOT-VERIFIABLE (кадров не было).

  CLOCK ANCHOR:
    D5↔D1 измерен in-page: playing 10 s → p2p ≈ 21 ms, net drift ≈ +3.3 ms;
    paused 3 s → offset уходит на −2.9 s (недействителен);
    after seek → offset скачком −66.3 s (нужен generation).
    researchTolerance 5 ms НЕ подтверждён → INSUFFICIENT_EVIDENCE.
    playbackRate-поведение: NOT-VERIFIED. Validity interval в коде отсутствует.

  SUFFICIENCY:
    INSUFFICIENT_EVIDENCE для утверждения «якорь точен до 5 ms».

  NOT-VERIFIABLE:
    ACTIVE producer P1/P3/P4 · runtime trace кадра · source seq/gen yin ·
    validity interval в коде · компоненты шума · rate-поведение · resume-окно ·
    measured latency · cross-browser · TruthAccumulator ownership.

  RISKS:
    - принять adapter-derived contentIndex за source identity;
    - принять tAudible за время источника;
    - объявить ClockMap доказанным при measured=false;
    - счесть 5 ms допуск утверждённым (ownerApprovalStatus: NOT GRANTED);
    - isolated-профиль не durable (состояние приложения терялось в этой сессии).

  B RECOMMENDATION:
    Если B означает отдельный вне-production producer/harness с собственными
    source-полями, то из инспектированного кода только такой путь может дать
    доказуемую source identity. Если B требует изменений production-кода,
    006 не рекомендует его без отдельного OWNER GO. Это рекомендация по
    доказательствам, а не выбор.

  A LIMITED OBSERVER RECOMMENDATION:
    Ограниченный наблюдатель реализуем read-only уже сейчас и даёт
    observedSequence/collectorSequence + audible-штампы + кадры движка.
    Его потолок доказательства: нет source identity и ClockMap точен только
    кусочно (нужен validity interval). Рекомендуется только с этими рамками.

OWNER DECISION REQUIRED:
  B / A LIMITED / STOP / FURTHER RESEARCH
```

006 решение **не принимает**.
