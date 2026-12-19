# 20 · G1-RESULT · Hurt · Tier A parity smoke · 2026-12-19

Пакет для CEO review: результат G1 Hurt (Tier A parity smoke), runner, статический review и completeness check 702_1.

## Итог прогона (один прогон, после OWNER GO)
- **verdict: PASS**; STOP нет (`stop_condition: null`, `findings: []`); exit 0.
- counts: frames **10 150**, frame.voiced **4 986**, point.voiced **4 415**, segments **218**, notes **151**.
- `midi==null && midiF!=null`: raw 0 / stabilized 0. `midi!=null && midiF==null`: raw 0 / stabilized **70 = 69 unvoiced + 1 voiced**.
- tSec mismatch **0**; compared 4 986; **max|Δcents| 1.8189894035458565e-12** (tol 1e-3), mean 2.19e-15, p95 0, mismatch 0.
- invalid_depth 0; Tier B `NOT_RUN`; E — только counts 218/151.

## Файлы (SHA-256)
- `G1-RESULT-Hurt-2026-12-19.json` — `1fe4613f3bb895315a61f271c3e5e10c44a53cc0dca9e4ae34042806b6ea0690` (5 394 Б)
- `G1-RESULT-Hurt-2026-12-19.md` — `2d3a512ceb314a0a605c9008415e4457c175401c502bce31c6898eb09aac2f91` (5 357 Б; внутри `<!-- json_sha256:1fe4613f… -->`)
- `006-G1-RESULT-2026-12-19.md` — `65bfe5e75608baf9e7df12e27e709e30a7cf3c625e4e27883decf9232cf1e87e`
- `006-G1-RESULT-2026-12-19.json` — `90251fd1865ec3e4fe54a4e7bbfa4de62901d23f83ea779f335e24874e895f2e`
- `g1-runner-hurt.mjs` — `d1ec7df404b7fd72bb4fd8ef3e3eb7c79cd998f292946f70637d6e90bcd6b03e` (683 стр., не менялся после review)
- `README-G1-RUNNER-HURT.md` — `618078d05e76d9f5b18a4e0db02585e1a12c106c15b7418dcd9deb87b282bd1d`
- `702_1-REVIEW-G1-RUNNER-2026-12-19.md` — `05283f998cae7ccc2b793117d823a9a9cbda6371eac8102e39dea56bd82f0493` (статический review до запуска, ACCEPT FOR OWNER GO)
- `702_1-CHECK-G1-RESULT-2026-12-19.md` — completeness check 702_1
- `702_1-006-TASK-G1-RUNNER-EXEC-2026-12-19.md` — `c4feb2e42029c2c5e74e5e3717cc663600c517b72c4bcb2f21a862513c22cf6e` (задание, по которому сделан runner)

## Процессное замечание (прозрачно)
Перед запуском HEAD был `b11097c` (`_h`-снимок 006 от 10:40, только `team-m/HANDOFFS/HANDOFF-CURRENT.md`). 006 выполнил `git reset --mixed b3d125d8…` (HEAD → pinned; файл остался в дереве), один прогон, затем вернул `_h` коммитом `bb72966` (tree `72e5304e…` идентичен `b11097c`, parent `b3d125d8`). `b11097c` dangling, не пушился. На момент прогона runner проверил HEAD=b3d125d8 и SHA всех входов; `src/` porcelain 88, dirty 471.

## Границы
G1 PASS не открывает следующие эксперименты: 5 треков и EXP-01R/01b/01c/02R/03R — вне scope до отдельного решения OWNER/CEO. CEO ACCEPT ≠ OWNER GO.

— 702_1 · 2026-12-19
