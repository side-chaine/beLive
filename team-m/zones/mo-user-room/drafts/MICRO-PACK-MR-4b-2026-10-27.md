# MICRO-PACK · MR-4b «Визуал: 6 полировок Q10 + готовность к данным Q8 + хвост Q2»
**2026-10-27 · 007 · для operator · источник: MERGE-MAP-007-TO-USER-ROOM.md (§2a-хвост, §6, §8-частично) + ревью Q8/Q10**
> Логику данных НЕ трогаем (rollup/TempoList — след. пак). Здесь: CSS-подача + добивка detail событий.

## 1. Q10 — шесть CSS-полировок (`UserRoom.css`)
1.1 Крупные числа: на классы крупных значений (`--value`/числовой кант) → `letter-spacing:-0.02em`.
1.2 Метки: 11px → 12px, letter-spacing 0.08em → 0.1em (метки-лейблы карточек).
1.3 Ghost-ось: базовая линия `border-bottom:1px rgba(255,255,255,.08)` на спарк-полосе (ось «стоит», не висит).
1.4 Старение спарка: `.bl-userroom__bar:nth-child(-n+3){opacity:.5}` — внимание к «сегодня».
1.5 Google-кнопка → ghost: прозрачный фон, `border:1px rgba(255,255,255,.25)`, текст белый, белым остаётся только логотип G (если эмодзи/иконка — оставить как есть). Убрать текущий solid white.
1.6 Карточки: `box-shadow: inset 0 1px 0 rgba(255,255,255,.03)` на базу карточки.
+ focus-visible ghost-обводка (outline 2px rgba(139,122,255,.75), offset 2px) на всех интерактивных кнопках комнаты.
+ тихий скроллбар: `scrollbar-width:thin; scrollbar-color:rgba(255,255,255,.15) transparent`.
+ `@media (prefers-reduced-motion:reduce){ animation:none; transition:none }` на кнопки комнаты.
## 2. Ghost-глиф пустого «Продолжить»
Слева от текста пустого состояния — нота (псевдоэлемент `::before`, conteúdo '🎵' ИЛИ CSS-маска; muted opacity .3). Полоса перестаёт быть слепой зоной.
## 3. Q8-готовность (данные придут — высота не прыгнет)
3.1 «Продолжить» (ContinueCard): заготовить ДВУХстрочный метаблок (строка 2: rel-time · блок · rate%), стиль muted, даже при пустых данных держит высоту.
3.2 «Твой темп»: при данных показывать топ-3 блока + строка «ещё N →» (кнопка-степпер без логики, disabled), скролл внутри карточки НЕ заводить. Сейчас данных нет — просто не ломать skeleton.
3.3 WeekStrip минуты: humanize-форматтер — ≥60 → «X ч Y м», иначе «N м» (функция в WeekStrip.tsx; `tabular-nums` уже есть).
3.4 «Совместные сессии»: свернуть в одну строку высотой строки (не карточка 110px) — «∅ пока пусто · позже: спой с другом или педагогом» слева, стилем футера; освобождённую высоту отдать строке tempo/sessions (grid rows поправить).
3.5 Мобильный (<768px): gap 12→10px, radius 16→14px.
## 4. Хвост Q2 — все эмитеры через `practiceDetail()` (`practice-session.store.ts`)
Заменить скудные detail НА `practiceDetail(...)`: `started:261`, `ended:283`, `completed-kept:297`, `cancelled:314`, `cancelled partial-failure:333` (+`{reason:'partial-failure'}`), `pass-complete:417` (+ `{passesCount:newPasses,currentRate:newRate}`), `completed:428` (+ счётчики). НЕ трогать `auto-paused/auto-resumed/paused/resumed` (уже готовы).
`init.ts` — уже читает detail c fallback; проверить, что ничего не падает от новых полей.
## 5. ПРИЁМКА
- [ ] Визуал: скрин при 1920×1080 и при 1366×768 (скролл vui везде, ничего не обрезано)
- [ ] Google-кнопка больше не «второй акцент»
- [ ] Гейты: `TMPDIR=$HOME/.cache/tmp npx vitest run` → 910+; `npx tsc --noEmit` → 181; `TMPDIR=... npm run build` → exit 0
- [ ] JSON ROADMAP-MO-user-room.json: MR-4b → status done
## 6. НЕ ДЕЛАТЬ
❌ rollup/TempoList/«Освоено» (этап 4) ❌ BroadcastChannel ❌ lease ❌ индексы by_track/by_at (v11) ❌ resume-логика (MR-5) ❌ смена схемы IDB ❌ коммит/пуш
