# 🗄 МАТРИЦА ИМЁН: модель-строитель vs продуктовая данность

**Зачем:** «убрать имена моделей из кода» нельзя делать грепом по слову. Одно и то же имя встречается в трёх разных смыслах:
**(A) подпись агента-строителя в комментарии** → убрать;
**(B) продуктовая данность** (список LLM у пользователя, источник генерации пресета) → оставить/переименовать осознанно;
**(C) ложное срабатывание** (аудиокодек, шрифт, персона) → не трогать.

Замер: `grep` по `src/` без тестов, 11.12.

---

## 1. Сводка по именам

| Имя | Всего | Класс по большинству |
|---|---:|---|
| Центр / Центр_72 / Центр_12 | 33 + 8 + 1 | **A** — подписи в комментариях |
| Гвен / Gwen / Gwen_iss_2 | 31 + 2 + 24 | **A** |
| Sonnet / Соннет | 18 + 8 | **A** |
| GPT | 13 | **B** (UI-тексты StartCarousel) + **A** (team-m) |
| Пич_з / ZCode | 8 + 2 | **A** |
| Gemini / Claude / DeepSeek / Llama / Grok | 7 / 6 / 5 / 4 / 2 | **B** в AI-провайдерах и настройках; **A** в доке transition-пресетов |
| Agent_202 | 3 | **A** |
| ОПУС / Opus | 2 + 2 | **A** (агент) / **C** (кодек Opus в `takes.recorder.ts`) |

---

## 2. Класс A — снести (подпись агента-строителя в комментарии)

| Файл | Строки (примеры) | Что |
|---|---|---|
| `sandbox702/upcoming-notes.ts` | шапки и §octMode | Гвен×10, Gwen_iss_2×3, Центр_72×3, Соннет×2, Пич_з×2, ZCode×1 |
| `sandbox702/pitch/octave-evidence.ts` | :1-15 | Gwen_iss_2×4 |
| `sandbox702/pitch/odd-comb.ts` | :1-113 | Gwen_iss_2×3, Центр×1 |
| `sandbox702/pitch/subharmonic-lift.ts` | :1-60 | Центр_72 |
| `sandbox702/pitch/live-clock.ts` | :1-140 | Гвен×3, Центр×1 |
| `sandbox702/pitch/clock-domain.ts` | :1-7 | Gwen_iss_2, Центр |
| `sandbox702/pitch/period-gain.ts` | :1-23 | Gwen_iss_2, Гвен |
| `sandbox702/pitch/spectral-curvature.ts` | :1-47 | Gwen_iss_2, Гвен |
| `sandbox702/pitch/ref-boundary-evidence.ts` | :1-19 | Gwen_iss_2, Гвен |
| `sandbox702/pitch/ref-period-probe.ts` | :1-15 | Gwen_iss_2, Гвен |
| `sandbox702/pitch/PitchEngineV2Adapter.ts` | :61 | Центр_12, Sonnet, Гвен |
| `sandbox702/PitchVizBridge.tsx` | шапка | Соннет×2, Sonnet×1 |
| `stores/pitchViz.store.ts` | :32, :77, :149 | Гвен×2, Sonnet×2, Центр×1 |
| `components/pitchviz/oct-event-ledger.ts` | шапка | Центр×4, Гвен×1 |
| `components/pitchviz/a8-raw-source.ts` | :1, :149 | Пич_з×2, Центр_72, Гвен |
| `components/pitchviz/oct-fragment-classifier.ts` | шапка | Центр_72×2 |
| `sandbox702/pitchline/LineV2Layer.tsx` | шапка | Пич_з×2, ZCode |
| `audio/engine-v3/core/TransportV3.ts` | :41,67,230 | Sonnet×3, Agent_202×1 |
| `audio/engine-v3/pipeline/HybridPipelineService.ts` | :7,56,58 | Agent_202, ОПУС, Sonnet |
| `audio/engine-v3/pipeline/StretchInstancePool.ts` | :3,12 | ОПУС, Sonnet |
| `audio/engine-v3/integration/V3DataInterceptor.ts` | шапка | Центр, Соннет |
| `audio/engine-v3/integration/StemDegradedBanner.tsx` | шапка | Центр, Соннет |
| `components/MonitorMixPanel.tsx` | :560,622 | Sonnet×2 |
| `services/auto-lyrics.service.ts` | :2176 | Центр |
| `services/mvsep-polling.service.ts` | — | Центр, Соннет |
| `Rehearsal/bridge/rehearsal-trigger.bridge.ts` | шапка | Центр, Соннет |
| `utils/block-utils.ts`, `slot-matrix/compute-slot-matrix.ts`, `stores/plate.store.ts`, `components/SubSegmentRow.tsx`, `components/CoverArt.tsx`, `services/cover-theme-applicator.ts`, `performance/performance.types.ts` | по 1 | Центр |

**Правило замены:** оставить дату, замер и решение; убрать имя агента/модели. Пример: `«Gwen_iss_2, раунд 3: зазор 56.8×»` → `«замер 01.12: зазор 56.8×»`.

---

## 3. Класс B — продуктовая данность (осознанно)

| Файл | Что | Решение |
|---|---|---|
| `js/ai/providers/gateway-provider.ts:...` | список LLM-провайдеров | **оставить** — это каталог моделей продукта |
| `stores/ai-settings.store.ts`, `js/ai/providers/openrouter-direct.provider.ts` | те же имена как опции | **оставить** |
| `components/start/StartCarousel.tsx:38,265,405` | «GPT-генерации» в UI-тексте | решить: продуктовый текст или внутренний жаргон |
| `types/textStyle.types.ts:39,109-138` | `source: 'claude' \| 'gemini'` у 31 transition-пресета | **переименовать** в нейтральное (`source: 'ai-a' \| 'ai-b'` или `generator`), если это не показывается пользователю |
| `components/StylesDeck.tsx:329,340` | `randomSet === 'A' ? 'claude' : 'gemini'` | связан с предыдущим |
| `transitions/concertTransitions.ts` | Gemini×2, Claude×1 | проверить: если это названия пресетов — переименовать |
| `structure/block-colors.ts`, `sandbox702/PianoKeyboardS702.tsx` | GPT×1 | скорее подпись — проверить |

---

## 4. Класс C — ложные срабатывания (не трогать)

| Файл | Слово | Почему |
|---|---|---|
| `takes/takes.recorder.ts:15-19` | `Opus` | аудиокодек `audio/webm;codecs=opus` |
| `practice/billy-action-runner.ts` | Billy | персона продукта |
| любые `702`/`902`/`007` | номера | это ещё и числовые константы, ID зон и счётчики; удаляются только в комментариях, вручную |

---

## 5. Порядок чистки (безопасный)

1. Сначала **B**: переименовать `source: 'claude'|'gemini'` → нейтральное (код + типы + тесты).
2. Потом **A** по зонам: pitch (52 вхождения) → engine-v3 (8) → foundation/sync (3) → components (6).
3. Каждую зону отдельным коммитом: `chore(names): убрать подписи агентов из комментариев <зона>`.
4. После каждого коммита: `tsc --noEmit` + `vitest run <зона>`.
5. `702/902/007` в комментариях чистить последними и вручную, с проверкой, что это не часть имени функции/ключа.
