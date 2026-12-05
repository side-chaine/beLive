# 702 · P0-1 stamp — пошагово для Никиты

**Цель:** получить две честные половины штампа — полный JSON из браузера и JPEG того же места. Код не меняется, 11 SHA не трогаются, push/deploy нет.

---

## 0. Что уже решено

Center verdict разрешает 48 kHz path через append-only erratum. Значит в JSON ждём `dtSec=0.021`, а не `0.023197`. `0.023197` остаётся только как 44.1-эталон в документации.

`0.048` в `rawHopSec` — брак (живой тап). Ожидаемо `0.021` или `0.022` — это мс-квантовка True dt `1024/48000 = 0.021333`.

---

## 1. Подготовка браузера

1. Открой свой обычный залогиненный профиль, не guest.
2. Вставь в адресную строку:

```text
http://localhost:3000/beLive/?s702=1&a8=1&oct=1&octTier=1&solo=vocal&a8octfix=1
```

3. Enter → hard reload (`Ctrl+F5`).
4. В каталоге выбери **Linkin Park — Breaking the Habit** с бейджем `FULL`. Ручная загрузка не нужна.
5. Закрой каталог → **Rehearsal** → открой **AI Coach (🤖)**, чтобы PitchCanvas был смонтирован.
6. Дождись, пока офлайн-контур дойдёт до `ready / 100`. **После готовности F5 не делать** — иначе можно снова поймать живой тап.
7. Поставь курсор/время в заведомо озвученном месте. Удобно: `0:21` (`Memories consume…`) или `1:03` (`Breaking the habit`). Главное — чтобы в кадре была линия и `decisionVoiced > 0`.

---

## 2. Проверка готовности — перед замером

В консоли:

```js
(() => {
  const a8 = window.__pvizA8;
  const r43 = typeof window.__pviz?.r43 === 'function' ? window.__pviz.r43() : null;
  const st = r43?.status?.() ?? null;
  const o = a8?.raw?.offline;
  const hasVocalsUrl = !!(
    window.__belive?.trackUrls?.vocalsUrl
    || window.__belive?.hybridEngine?.vocalsUrl
    || window.__belive?.pipeline?.vocalsUrl
  );
  return {
    href: location.href,
    source: a8?.raw?.source ?? null,
    offlineStatus: o?.status ?? null,
    offlineProgress: o?.progress ?? null,
    offlineFrames: o?.frames ?? null,
    decisionVoiced: st?.input?.decisionVoiced ?? null,
    statusReady: st?.ready ?? null,
    offlineStatsDtSec: o?.stats?.dtSec ?? null,
    hopSec: a8?.raw?.hopSec ?? null,
    octFixes: o?.stats?.octFixes ?? null,
    hasVocalsUrl
  };
})()
```

Ожидаемо:

```text
source            offline
offlineStatus     ready
offlineProgress   100
offlineFrames     9191
decisionVoiced    > 0
statusReady       true
offlineStatsDtSec 0.021
hopSec            0.021 или 0.022
octFixes          152
hasVocalsUrl      true
```

Если видишь `loading`, `frames=0`, `source='live'` или `hopSec=0.048` — **не штампуем**, скажи мне, что вывелось.

---

## 3. Сам P0-1 JSON

Когда проверка зелёная, в консоли:

```js
(() => {
  const r43 = typeof window.__pviz?.r43 === 'function' ? window.__pviz.r43() : null;
  const a8 = window.__pvizA8;
  const o = a8?.raw?.offline;
  const out = {
    capturedAt: new Date().toISOString(),
    href: location.href,
    status: r43 ? r43.status() : null,
    offlineStatsDtSec: o?.stats?.dtSec ?? null,
    rawHopSec: a8?.raw?.hopSec ?? null,
    source: a8?.raw?.source ?? null,
    offline: {
      status: o?.status ?? null,
      progress: o?.progress ?? null,
      frames: o?.frames ?? null,
      stats: o?.stats ?? null
    },
    hasVocalsUrl: !!(
      window.__belive?.trackUrls?.vocalsUrl
      || window.__belive?.hybridEngine?.vocalsUrl
      || window.__belive?.pipeline?.vocalsUrl
    ),
    snapshot: r43 && typeof r43.snapshot === 'function' ? r43.snapshot() : null,
    denominatorSignature: {
      decode: '48 kHz',
      hop: '1024/48000 = 0.021333 s',
      frames: 9191,
      durationSecApprox: 196.07,
      note: 'append-only erratum 48 kHz; 44.1 recipe 0.023197 is a reference, not a gate'
    }
  };
  copy(JSON.stringify(out, null, 2));
  return out;
})()
```

`copy()` напечатает `undefined` в консоли — это нормально. **Вставь `Ctrl+V` сюда в чат.** Я сверю поля и скажу, переходить ли к JPEG.

---

## 4. JPEG того же места

1. Не двигай курсор и не обновляй страницу после замера.
2. Сделай скрин **всего окна браузера**, чтобы были видны:
   - полный URL в адресной строке со всеми `?...`;
   - время трека `mm:ss` в плеере;
   - линия вокала в AI Coach;
   - название трека/бейдж, если видно.
3. Сохрани как `.jpg`. Если получился `.png` — пришли сюда PNG, я честно конвертирую в JPEG без изменения содержимого и зафиксирую SHA.

Запрещено: склеивать, рисовать, дописывать URL/время, брать другое место трека. Синтетика не принимается.

---

## 5. Что будет дальше

Когда придут JSON + JPEG:

1. Я проверю гейт по полям из раздела 2.
2. Соберу штамповочный пакет: JSON · JPEG · P0-1 verdict · erratum 48 kHz · цепочка R43 · таблица 11 SHA · LEGAL-HOLD-STATUS.
3. Посчитаю manifest и SHA ZIP.
4. Отдам пакет тебе. Push/deploy/main/FROZEN не трогаются.

— 702 ⚡
