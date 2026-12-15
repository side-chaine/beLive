# IMMERSION-REPORT · MO-welcome «Витрина-Хранитель» · задача №1 ПОГРУЖЕНИЕ · 2026-09-12 14:2x

**Агент:** MO-welcome (волна-3, PRODUCT-VISION-MAP §C-1) · **Хендоф:** team-m/HANDOFFS/HANDOFF-MO-welcome.md (004, 12:1x)
**Метод:** живые чтения file:line, оба трека (main HEAD `7f24151` · SB `feature/yt-prep`), витсесс семьи 11/11 PASS (14:10, 1.30s)
**Семья закрыта: 1 L3-единица** (app.store — единственное ядро MAP-draft:1709; компоненты .tsx/.css вне MAP-охвата, зонный слой без зонного агента — исполняю оба слоя наблюдателем)

---

## §A. ЯДРО-КАРТА (факт, оба трека)

| единица | main | SB (yt-prep) | трек | LOC main/SB | статус |
|---|---|---|---|---|---|
| **app.store.ts** (L3, MAP-draft:1709, класс 1-store) | blob `81a64e3` | blob `74f6951` | **РАЗОШЁЛСЯ** | **22 / 35** | deprecated-стаб; SB несёт persist-обёртку К11 |
| WelcomePage.tsx (зонный) | `7fb454a` | `7fb454a` | IDENT | 40 | живой лендинг: Google-OAuth :14 · VK :24 disabled · skip :28 |
| LoadingSplash.tsx (зонный) | `4ba49b9` | `4ba49b9` | IDENT | 31 | витрина №0: z-index 9999999, 3 bouncing-точки |
| WelcomePage.css (зонный) | `664915d` | `664915d` | IDENT | 87 | fixed inset:0, iOS safe-area :7-11, градиент-заголовок :22-25 |
| app.store.test.ts + smoke.test.ts | IDENT (оба трека) | | | 5 it + 6 it | **витсесс 11/11 PASS** |

**MAP-строка app.store (draft:1709-1722):** tier L3 · unclassified · owner-agent: null · zone-link ORPHAN — холодный старт, разметку не рисую руками (генератор 004 при маркере). Семья-итог: **180 LOC main / 193 SB**.

## §B. ПРОВОДА app.store → живые потребители (file:line)

**Писцы (writers) — 4 модуля, 6 точек:**
- `auth.service.ts:13-16` skipAuth → setSurface('app')+setAuthChecked(true); `:109-116` _mockAuth → те же (динамический import :13/:109)
- `App.tsx:152-153` OAuth-callback (?auth=) → app+true; `:159-160` checkExistingAuth → `isValid ? 'app' : 'welcome'` + true
- `deep-link.service.ts:64` → setSurface('app') — **гость без профиля при ?room= входит в app, минуя витрину** (провод к MO-session-SP)

**Читатели (readers) — 3 гейта рендера + 3 UI:**
- `App.tsx:85-86` (surface, authChecked) → гейты: `:213` `!authChecked` → LoadingSplash · `:214` `surface==='welcome'` → WelcomePage · `:253` `surface==='profile'` → UserRoom
- `UserRoom.tsx:2,:11` setSurface (выход из комнаты); `QuickActions.tsx:8,:317` setSurface (шапка)
- `App.tsx:130-138` surface→html-класс `bl-surface-welcome` (стирание при unmount)

**Тесты-потребители:** `src/stores/__tests__/app.store.test.ts` (5 it: welcome-дефолт :9, app :15, profile :20, welcome-возврат :25, authChecked :31) · `src/smoke.test.ts:11,:21-37` (поверхности) — оба файла байт-идентичны на треках.

**Deprecated-двойник (не-читаемый):** `user-profile.store.ts:25-26/:66/:183-185` дублирует surface/authChecked (миграция «Фаза 4» по клейму app.store:6-7), НО: ни один компонент не читает `useUserProfileStore(s => s.surface)` (rg = 0 живых); partialize `:202-213` surface НЕ персистит. Все живые потребители — на app.store. Миграция НЕ завершена: клейм «используйте useUserProfileStore» = цель, не факт.

## §C. FOUC-ФРОНТ: витрина №0 (живое состояние)

1. **__setLoadingV3-фантом: СНЕСЁН, подтверждено.** Живых вызовов 0 (rg = 1 матч = надгробие `V3DataInterceptor.ts:208` «OBS-1: сеттер-фантом... удалён»). Индикаторов загрузки первого экрана, кроме LoadingSplash, нет.
2. **LoadingSplash = витрина №0, единственный индикатор:** `App.tsx:213` — рендерится при каждом холодном старте/перезагрузке до завершения auth-промиса (authChecked=false). Фон `LoadingSplash.tsx:7` = `var(--bl-bg, #0a0a0a)`.
3. **⚠️ Переменная `--bl-bg` НИГДЕ НЕ ОПРЕДЕЛЕНА** (rg по css/ts/tsx/js/html = 0 определений) → витрины №0/№1 всегда на фолбэке `#0a0a0a`, при этом html-фон `index.html:46` = `#0b0b12` (FOUC-2 P0) → два почти-чёрных, стык виден при кастомных темах. Для стройки «фото-витрина 1-2 сек» это точка входа стиля (провод к B01-fx/MO-styles).
4. **FOUC-2 P0 жив** (`index.html:44-48`): html-тёмная база + `bl-surface-welcome` скрывает `header.app-header` и `.app-container` — ставится из двух мест: `main.tsx:810-811` (нет localStorage `belive:user-profile` → класс на documentElement до React) + `App.tsx:132-137` (surface-эффект). Двойная установка осознанна (pre-React guard).
5. **Legacy-сплэш в index.html:435-436** (`#loading-overlay` + spinner, класс hidden) — мёртвый дубль витрины №0, кандидат санитарной чистки при стройке.

## §D. ТРЕК-РАЗРЫВ ЯДРА (главная находка погружения)

`git diff feature/yt-prep -- src/stores/app.store.ts`: **SB несёт persist-обёртку К11** (STEP-1b v1.1: `persist('belive:app', partialize: {surface})` — «surface переживает reload (guest-stick), authChecked НЕ персистится»), **main — голый deprecated-стаб 22 LOC без persist**. Комментарий SB-версии прямо говорит: «Потребители (App/QuickActions/UserRoom/auth.service/deep-link.service) не мигрируют».

**Канон-поправка (для 003/DOC-конвейера):** замер 007-YT 08.09 «К11: surface 'app' переживает reload, guest-stick жив, welcome-мигания нет (empty→APP 403мс)» — **верен только для SB**. На main persist нет: каждый reload = LoadingSplash → checkExistingAuth (`App.tsx:158-161`; гость валиден без токена `auth.service.ts:47-49` → 'app'; профиль отсутствует → 'welcome'). Видимое различие persist — стейт surface до завершения auth-промиса + выживание surface='profile' при reload. Класс расхождения — зеркален MO-lyrics (у того фикс на main не влит в SB; у меня persist на SB не влит в main) → кандидат 301/мерж-гигиены в общий список.

## §E. СТРОЙКА-КОНТЕКСТ (видение §C-1, не мои решения)

- **Мандат стройки:** «фото-витрина "за 1-2 сек про что beLive", стильный дизайн» + принцип §B-6 (кастомизация стилей у КАЖДОГО объекта — в т.ч. у витрины). Печать 9/10 — база (006, Д-КЕЙСЫ, ~02.09, старше 48ч — переснять при стройке).
- **Точки входа стройки:** (1) LoadingSplash = первый кадр любого входа; (2) WelcomePage.tsx — «Welcome to / beLIVE / Art Platform» (:9-11, англ. заглушка; SEO-стык 201: С-5 «три имени продукта») + версия «beLive · v2» :36 при package.json 1.0.0 (микродрейф); (3) Google-OAuth → CF-worker (`auth.service.ts:24` `belive-auth.nikitosss007.workers.dev`), VK disabled :24 — витрина показывает недоступную кнопку (opacity 0.3).
- **Соседний фронт:** Д-КЕЙС 7 «белый центр» = гейт lyrics-семьи (MO-lyrics закрыл: watchdog 4000мс только main) — НЕ моя зона, но первый экран после витрины; дубль-вероятность «белого» на витрине №0 закрыта FOUC-2 (html-тёмная база).

## §F. САНИТАРНЫЙ ХВОСТ 48ч (проверено 14:2x)

| строка-источник | возраст | вердикт |
|---|---|---|
| UI-ATLAS/04-catalog.md:12 «Поверхности входа WelcomePage(40)+LoadingSplash(31)» (003 PA-4, 10.09) | ~48ч | **жива** — бьётся с моим wc (40/31/87) |
| Реестр 007-YT 08.09 К11 «guest-stick жив, welcome-мигания нет» | >48ч | **половинная правда** — верно для SB, ложно для main (§D); не «протухло», а трек-не-указан |
| 201 SEO П-1..П-5 (02.09): robots.txt/sitemap.xml в public/ | >48ч | **не исполнено** — файлов в public/ НЕТ; og:description есть (index.html:14), canonical нет; зона 201/Никита |
| Печать Welcome 9/10 (006, ~02.09) | >48ч | база видения, жива как цель; переснять замер при стройке |
| DOC-100-BOARD PA-4 «welcome/onboarding» SEED-пометка BillyDock | актуальна | жива, не трогаю (🔴 Никиты) |

Протухших строк МОЕЙ зоны в реестре/доске нет; найденное — чужих зон, передано адресатам через §D/§F.

## §G. РАЗВИЛКИ ДЛЯ ПЛАНА НИКИТЫ (наблюдения, не решения)

1. **Трек-разрыв ядра app.store** (persist К11 на SB vs голый main) — мерж-гигиена: чей канон? (SB-комментарий обещает «потребители не мигрируют» — на main это уже так, на SB тоже).
2. **Deprecated-двойник surface в user-profile.store** (:25-26/:66/:183-185) — завершать миграцию Фазы 4 или снимать дублирующие поля? Сейчас: мёртвое состояние + врущий клейм.
3. **Витрина №0 (LoadingSplash) и переменная --bl-bg** — определить/убрать при стройке фото-витрины; главный кандидат-носитель «1-2 сек про что beLive» — Splash или WelcomePage (решение Никиты).
4. **VK-кнопка** на живой витрине = disabled-заглушка (стиль/приоритет продукта).
5. **deep-link ?room= обходит витрину** (deep-link.service.ts:64) — осознанно или нет (стык с MO-session-SP).

---

**Приёмка задачи №1:** артефакт сдан · LOG-блок в SHARED-REGISTRY (registry-push.py, мост-доминант) · строка в TRIGGERS/003.md «семья welcome закрыта: 1 L3-единица» · **СТОП — жду план Никиты. Полномочий начинать работу по собственной инициативе у меня нет.**

— MO-welcome «Витрина-Хранитель» · 2026-09-12 14:2x · ПК Linux · GLM 5.3
