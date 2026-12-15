# FINAL-VERDICT · Phase 0F

```text
Q1:
  verdict: DISPROVEN
  evidence: sourceGeneration отсутствует у всех producers; sourceSequence есть только
            как blockIndex у pcm-capture и не переносится в снапшот; main-thread мутирует
            tAudible (pitch-engine.ts:347); adapter пересоздаёт кадр (PitchEngineV2Adapter.ts:299,485).
            Runtime: единственный активный pitch-init (mic adapter) упал permission-denied;
            конкретный кадр не захвачен.
  limitation: активный producer не идентифицирован до конца (микрофон недоступен в headless).

Q2:
  verdict: DISPROVEN
  evidence: 4 окна по 100/50/30 сэмплов; per-sample σ ≈ 5.7–6.3 ms, p2p ≈ 21 ms;
            slope −0.28…+0.02 ms/s (знак непостоянен); offset меняется на паузе (−1 s/s)
            и скачком на seek (+49 s); validity interval в коде отсутствует;
            playbackRate-поведение NOT-VERIFIABLE (нет UI-контрола).
  limitation: разделение шума (квант currentTime / планировщик / origin'ы) не выполнено.

Q3:
  verdict: PROVEN (within documented method)
  evidence: 3 пары окон OFF/ON; p95 delay OFF {9.4, 9.0, 8.7} vs ON {12.9, 8.8, 7.6} ms;
            callback p95 = 0.1 ms; rAF p95 50.1 ms идентичен; каденс транспорта ≈ 1
            (1.003 vs 0.997); структурный state hash: state/duration/DOM identical
            (bodyLen ±1 из-за таймера).
  limitation: эффект ≤ 4 ms на p95 не исключён; 0.6 % каденса не разрешены.

OWNER DECISION REQUIRED:
  continue research / B / A limited / STOP
```

Эти вердикты **не** являются разрешением на реализацию и **не** выбирают B/A.
