# 007 · ПАСПОРТ REF-ПУТИ 04 (статический, Phase 3.1-prep) · 2026-12-14

**Режим:** read-only по коду, без запусков. **Канонический runtime:** `/home/nikit/projects/beLive`
· ветка `pitch-solutions-2026-12-10` · HEAD `334538d` (`_h`-снимок 2026-12-14; erratum: в первой редакции
ошибочно стоял `b2c77fc`) · DIRTY 455 (на момент чтения).
**Назначение:** вход для решения CEO/OWNER «что считать каноном 04» и для будущего runner parity proof.
Это НЕ вывод, какой вариант выбрать — только факты и SHA.

---

## 1. Три пути, которые производят/могли бы производить Reference-линию 04

| | Путь A · offline (видимый) | Путь B · dev-live V2 | Путь C · fallback V1 (live) |
|---|---|---|---|
| Вход | `useLivePitchFeed.ts:379` `analyzeVocalsFrames(url, { chunkSec: 0.25 })` | `PitchVizBridge.tsx:389` `createPitchEngine(true, ctx, 'vocal')` | `useLivePitchFeed.ts:215` `createPitchEngine(false, …, 'vocal')` |
| Алгоритм | `upcoming-notes.ts:204` `detectFrameMidi` → `yin-core.computeCmnd` | `PitchEngineV2Adapter` → `pitch-core-v2.ts:122` `processFrame` | `src/audio/pitch/pitch-engine.ts` (V1) |
| Частота | 48 000 Hz (`decodeVocals:855`, `OfflineAudioContext(1,1,48000)` + resample) | ctx pipeline (обычно 44.1/48k — из `ctx.sampleRate`) | ctx pipeline |
| Окно / шаг | 2048 / 1024 (`upcoming-notes.ts:655–656`) | hop = `buf.length` (2048), `PitchEngineV2Adapter.ts:261`; `config.hop=512` в адаптере не участвует | V1 параметры |
| Выход в линию | `toOfflineFrames:55–74`: `f0Cents = midi × 100` (квантование 100¢!), `conf = 1 − depth`, t в ms (`baseSr = 1000`) | live Frame-поток адаптера | live Frame-поток V1 |
| Приоритет | **`useLivePitchFeed.ts:334, 536`: `_offlineFrames.length > 0 ? _offlineFrames : live`** — перетирает live, когда offline-кадры готовы | работает только при `import.meta.env.DEV` и флаге `?s702PitchV2=1` (`createPitchEngine.ts:16–18`) | если `bridgeOwns()==false` (`:173–175`, `:202`) и offline ещё пуст |
| Кто пишет | рендер-хук `useLivePitchFeed` | `PitchVizBridge` (ставит `window.__pitchOwner='bridge'`) | `useLivePitchFeed` |
| Статус в проде | основной видимый путь (асинхронный предрасчёт всего стема) | выключен DEV-гейтом в prod | fallback/DEV |

## 2. SHA-256 модулей (рабочее дерево, 2026-12-14 ~23:45 MSK)

```text
c8777aeccab6109b2152823c7c111be086d92c236085e4ee79823a067d638f14  src/components/pitchviz/useLivePitchFeed.ts   (M — dirty)
ec4e4f900e7fbe27017e9396760c5ee1a1dd732a0d1b8e5c5e8c0f646045ccf4  src/sandbox702/upcoming-notes.ts
1382fa6427569402f9f1c45eef0d642896b822cf9c128459f28705b35c82c5fc  src/sandbox702/pitch/yin-core.ts
5942f0f2c838fb7bba1bc89cf004226d198d48ae911ee7f79fcafdc07e6679f7  src/sandbox702/pitch/createPitchEngine.ts
7957719ab5f869d9fca87c9e7d956d7edbdc778a88e2bc98a2edf44b9a2020b5  src/sandbox702/pitch/PitchEngineV2Adapter.ts
21dfd6602fabd4ab0fa7673155935bb6c91950d9f25dc65db532f5b011bc25eb  src/sandbox702/pitch/pitch-core-v2.ts
2723a912466d7cc65f49934eecb4ea3c026f7a1012387665e8662906535e4162  src/sandbox702/pitch/config.ts
5d242130668c8294f75296d6d5f9029f07c6ba776a7b6fecdd92b7713d29669b  src/sandbox702/PitchVizBridge.tsx             (M — dirty)
758eb65357563e052acc71d658cfb9f04ae9124a4c3f68978ee1403afef33b67  src/audio/pitch/pitch-engine.ts
28dfbf2cd95f1b679a24c3291ea30eb7900de8842eaf98e828064462063b2820  src/components/pitchviz/reference-line-feed.ts
```

## 3. Что из этого следует для Phase 3 (без выбора за CEO)

1. **Если канон = A (то, что реально рисуется):** parity runner должен повторять
   decode(48k) → frameStream(2048/1024) → detectFrameMidi → **упаковку toOfflineFrames** (квантованный `midi`,
   `conf=1−depth`, t=ms). Иначе 0-расхождений не выйдет по построению. 44.1 kHz из плана Phase 3 убрать.
2. **Если канон = B (`pitch-core-v2`):** нужно принять DEV-live зависимость (включение только DEV+флаг),
   hop=2048 в адаптере, producer эталонной трассы = браузерный прогон (отдельное разрешение OWNER), а видимая
   линия по умолчанию всё равно рисуется путём A.
3. **Если гибрид C (предложение 009):** эталон = сырой браузерный выход A, Phase 3 = порт
   `detectFrameMidi/frameStream`; `pitch-core-v2` — отдельная гипотеза-кандидат (Phase 3b).
4. **Вход 16 kHz FLAC ≠ вход продукта:** продукт декодирует стем в 48 kHz; для parity runner обязан
   декодировать так же (`OfflineAudioContext`-эквивалент / ресемпл 48k), иначе кадры разной длины и тайминг.

## 3a. Дополнительный путь (alternate): TON·LAB

- `useLivePitchFeed.ts` tick-effect (`~:519`): если `useTonStore.getState().ref` не null, публикуется
  `tonPayload(tonRef, buf)` (`toneFrames:226`, `tonPayload:260`) и `return` — **перекрывает** offline/live
  Reference. `useTonStore.ref = null` по умолчанию; ставится только из `TonOverlay.tsx:21` по сообщению
  `beLive.noteEvents` (`parseTonRef`).
- Для golden/parity: путь A предполагает `tonStore.ref === null`; это состояние обязательно фиксировать
  в шапке golden (precondition) и проверять перед захватом.

## 4. Что НЕ проверялось

- Реальный runtime-выход любой из веток (без OWNER GO).
- Точное поведение V1-параметров (не разворачивал; для A/B не требуется).
- Какой путь был активен в Controlled Run 01 (трек был instrument-без vocals → `_offlineFrames` пуст,
  Reference не рисовался — отдельная проверка при следующем GO).

— 007 / Пич_о, 2026-12-14
