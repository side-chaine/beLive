# Phase 0E · README

**TASK:** Phase 0E runtime identity / clock anchor proof
**ROLE:** 006 Diagnostic Supervisor · **MODE:** READ-ONLY RUNTIME RESEARCH
**GO:** CEO ACCEPTED · OWNER GO-I GRANTED · **Implementation GO: NOT GRANTED**
**Date:** 2026-12-12 · Isolated Playwright profile, local artifacts only.

```text
Вывод: цепочка identity на runtime уровне НЕ доказана; клок-якорь D5↔D1 измерен,
       но допуск 5 ms не подтверждён (p2p ≈ 21 ms, net drift ≈ 3.3 ms/10 s).
       Точная причина: отсутствие source sequence/generation у yin и невозможность
       инструментировать production без GO.
Проверено: см. E1–E4; runtime-консоль, in-page сэмплирование 100 Гц, seek/pause/resume.
Риск: смещение D5−D1 непостоянно во времени и скачком меняется на seek; без validity
      interval ClockMap нельзя считать доказанным.
Следующий шаг: OWNER DECISION REQUIRED (B / A LIMITED / STOP / FURTHER RESEARCH).
```

## Артефакты

```text
README.md
E1-ACTIVE-PRODUCER-PROOF.md
E2-RUNTIME-IDENTITY-CHAIN.md
E3-CLOCK-ANCHOR-MEASUREMENT.md
E4-INSTRUMENTATION-NON-INTERFERENCE.md
CLOCK-SUFFICIENCY-CRITERIA.md
NOT-VERIFIABLE-REGISTER.md
B-A-DECISION-INPUT.md
SHA256SUMS.txt
screenshots/    001-runtime-start · 002-state-debug · 003-clock-sampling · 004-pause-resume · 005-clock-inpage-sampling
diagnostics/    E1-import.json/.log · E1E2-runtime-console.log · E3-samples-{playing-10s,paused-3s,after-seek-5s}.json
```

## Метод

- Изолированный профиль Playwright, приложение `http://localhost:3000/beLive/`, подтверждённый ZIP импортирован штатным file chooser.
- Runtime-наблюдение без правок кода: чтение существующих глобалов (`window.__belive`, `window.audioEngine`, `window.__pviz*`), консольных сообщений приложения и `performance.now()`.
- Никакой PCM/микрофонной записи, никакой внешней передачи.
