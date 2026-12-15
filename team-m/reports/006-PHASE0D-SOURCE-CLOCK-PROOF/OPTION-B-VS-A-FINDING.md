# OPTION-B-VS-A-FINDING

```text
006 OUTPUT:
  COMPARATIVE FINDING:
    Source-grade identity (sequence + generation от производителя) в инспектированном
    коде существует ТОЛЬКО частично: pcm-capture отдаёт blockIndex (source sequence),
    yin не отдаёт ни sequence, ни generation. Main-thread коллектор мутирует принятое
    сообщение (tAudible) и адаптер пересоздаёт кадр. Значит:
      - полноценный identity chain «producer → snapshot» без изменения production поведения
        НЕ доказуем на текущих поверхностях;
      - limited observer может читать доставленные кадры и audible-штампы, но НЕ может
        восстановить source sequence/generation.

  B RECOMMENDATION:
    Если B предполагает отдельный (вне production) producer/harness с собственными
    source-полями — это единственный путь к доказуемой идентичности. Если B требует
    изменений production-кода, он не может быть рекомендован без отдельного GO.
    В текущем коде у yin-пути source-полей нет; это факт, а не выбор B или A.

  A LIMITED OBSERVER RECOMMENDATION:
    A limited observer реализуем read-only уже сейчас (subscribe + PitchRingBuffer +
    truth-frame + audible stamp), но его потолок доказательства: observedSequence и
    collectorSequence без source identity. Рекомендуется только с этой оговоркой.

  PROVEN:
    - один AudioContext у worklet и main-узлов (offset ≡ 0, same context);
    - content-center = blockStartFrame + F/2 − lag·H;
    - contentIndex = blockIndex − lag (derived, не source);
    - pcm blockIndex = source sequence;
    - transportGeneration существует в pitchviz LiveClockMap;
    - tAudible добавляется после доставки (мутация).

  NOT-VERIFIABLE:
    - ACTIVE_RUNTIME_CONFIRMED для P1/P3/P4;
    - sourceSequence/sourceGeneration у yin;
    - collectorGeneration;
    - ClockMap (нет измеренного якоря и validity interval);
    - счётчики потерь в collector/display-ring;
    - TruthAccumulator.summary() ownership.

  RISKS:
    - принять adapter-derived contentIndex за source identity;
    - принять tAudible за время источника;
    - объявить ClockMap доказанным при latencySec=0, measured=false;
    - потеря состояния при рестарте isolated-браузера (наблюдено в сессии).

  REQUIRED OWNER DECISION:

OWNER DECISION:
  B
  A LIMITED OBSERVER
  STOP / FURTHER RESEARCH
```

**006 не принимает решение B/A.** Это только вывод по коду и рекомендации с явными границами.
