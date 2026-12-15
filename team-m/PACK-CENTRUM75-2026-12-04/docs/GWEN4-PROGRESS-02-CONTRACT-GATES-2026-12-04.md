# GWEN4 · PROGRESS · 02 · КОНТРАКТ: ГЕЙТЫ, СХЕМЫ, ЛОГИКА

**Источник:** `GWEN4-F3-FIXTURE-CONTRACT.json`, ревизия r11, и `BILLY-F2C-PLATE.html` (выдержка кода гейтов).
**Задача ревьюера:** проверить, что предикаты действительно проверяют то, что обещает заголовок, и что ни один гейт не проходит вхолостую.

---

## 1. Логика вердикта — основание всего

Причин 13: `ok, pending, gap, no-pitch, no-target, not-ref, unconfirmed, veto, low-conf, creak, aperiodic, octave, no-window`.
Зон 4: `in, above, below, unclear`.

```js
function verdictOf(v){
  if(v.reason !== 'ok') return 'unjudged';
  if(v.zone === 'unclear') return 'unjudged';
  if(v.zone === 'in') return 'in';
  return v.keyMember === true ? 'near' : 'off';
}
```

Две импликации, обе проверяемы:
- `reason === 'ok'` ⇒ `zone !== 'unclear'` — потому что движок ставит `reason = zone === 'unclear' ? 'pending' : 'ok'`;
- `reason === 'pending'` ⇒ `zone === 'unclear'`.

Зону при не-`ok` причине держит **только** `gap`. Остальные десять причин всегда дают `unclear`.

**Проверка, которую надо сделать самим:** перебрать 13 × 4 = 52 пары.
- запрещено импликациями — 4: `ok∧unclear`, `pending∧in`, `pending∧above`, `pending∧below`;
- implication-admissible — 48;
- reachable — 18: `ok` × 3 зоны + `gap` × 4 + **11 причин × `unclear`** (включая `pending`);
- разница 30 = 10 × 3.

Если у вас получаются другие числа — считайте заново, не подгоняйте.

На Ф3: `nearEnabled = false`, `keyMemberOf → null`. Ветка `zone === 'unclear'` в `verdictOf` недостижима и остаётся защитой, а не гейтом.

---

## 2. Гейты Ф2c — C-G1 … C-G8

### C-G1 · три режима на одном треке

```js
(function(){ var m = fx.lines.map(syncOf); var miss = ['word','line','none'].filter(function(x){ return m.indexOf(x) < 0; });
  if(miss.length) return 'fail';
  return new Set(fx.lines.map(function(l){ return l.trackId; })).size === 1 ? 'pass' : 'fail'; })()
```

### C-G2 · в line/none ноль word-вердиктов, в word есть

```js
(function(){ if(!plate.lines.length) return 'not-verifiable';
  var bad = plate.lines.filter(function(l){ return l.sync !== 'word' && l.el.querySelectorAll('[data-w][data-verdict]:not([data-verdict="unjudged"])').length > 0; });
  var empty = plate.lines.filter(function(l){ return l.sync === 'word' && l.el.querySelectorAll('[data-w][data-verdict]:not([data-verdict="unjudged"])').length === 0; });
  return (bad.length || empty.length) ? 'fail' : 'pass'; })()
```

### C-G3 · data-sync на каждой видимой строке

```js
(function(){ if(!plate.visibleLines.length) return 'not-verifiable';
  return plate.visibleLines.every(function(l){ return ['word','line','none'].indexOf(l.el.getAttribute('data-sync')) >= 0; }) ? 'pass' : 'fail'; })()
```

### C-G4 · line нейтральна, цвет вердикта запрещён, стилизация существует

```js
(function(){ var act = plate.lines.filter(function(l){ return l.sync === 'line' && l.active; });
  var inact = plate.lines.filter(function(l){ return l.sync === 'line' && !l.active; });
  if(!act.length || !inact.length) return 'not-verifiable';
  var tk = T.styles[S.base].tokens;
  var allow = ['ink.primary','ink.secondary','ink.tertiary'].map(function(k){ return toRgbTriple(tk[k].v); });
  var ban = ['state.in','state.near','state.off'].map(function(k){ return toRgbTriple(tk[k].v); });
  if(allow.concat(ban).some(function(v){ return v === null; })) return 'not-verifiable';
  var read = function(l){ var cs = getComputedStyle(l.el); return { c: toRgbTriple(l.el.style.color || cs.color), o: cs.opacity, f: cs.fontSize }; };
  var A = act.map(read), B = inact.map(read);
  var bad = 0, unk = 0;
  A.concat(B).forEach(function(r){ if(r.c === null){ unk++; return; } if(ban.indexOf(r.c) >= 0){ bad++; return; } if(allow.indexOf(r.c) < 0){ bad++; } });
  if(bad) return 'fail';
  if(unk) return 'not-verifiable';
  var differs = A.some(function(a){ return B.some(function(b){ return a.c !== b.c || a.o !== b.o || a.f !== b.f; }); });
  if(!differs) return 'fail';
  return 'pass'; })()
```

Три клаузы, каждая проверяема отдельно: чернила канона, запрет цвета вердикта, наличие active-line styling хотя бы по одному каналу (color / opacity / font-size).

### C-G5 · границы один-к-одному

```js
(function(){ var src = sourceWordBoundaries(fx); var got = plate.wordBoundaries;
  if(!src.starts.length) return 'not-verifiable';
  if(!got.length) return 'fail';
  var a = matchBijection(src.starts, got.map(function(b){ return b.start; }), 1e-3);
  var b = matchBijection(src.ends,   got.map(function(x){ return x.end; }),   1e-3);
  return (a.ok && b.ok) ? 'pass' : 'fail'; })()
```

```js
function matchBijection(src, got, tol){ var used = src.map(function(){ return false; }); var unmatched = [];
  got.forEach(function(g){ var best = -1, bd = null;
    src.forEach(function(s, i){ if(used[i]) return; var d = Math.abs(g - s); if(d <= tol && (bd === null || d < bd)){ best = i; bd = d; } });
    if(best < 0){ unmatched.push(g); } else { used[best] = true; } });
  var missing = src.filter(function(s, i){ return !used[i]; });
  return { ok: !unmatched.length && !missing.length, unmatched: unmatched, missing: missing }; }
```

### C-G6 · время приведено: WordTiming через getLineTimeOffset, Units через unitsToTransport

```js
(function(){ var wl = fx.lines.filter(function(l){ return syncOf(l) === 'word' && l.words.length; });
  if(!wl.length) return 'not-verifiable';
  var bad = 0, nonZero = 0;
  fx.expectedGateInputs.cG6wordProbes.forEach(function(p){
    var off = offsetOf(fx, p.lineIndex); if(Math.abs(off) > 1e-9) nonZero++;
    plate.setQueryTime(p.queryTime);
    if(plate.liveWordIndex(p.lineIndex) !== p.expectedLiveWordIndex) bad++; });
  if(bad) return 'fail';
  if(!nonZero) return 'not-verifiable';
  var pr = fx.units && fx.units.probes;
  if(!pr || !pr.length) return 'not-verifiable';
  var ubad = 0;
  pr.forEach(function(p){ plate.setQueryTime(p.t); if(plate.activeLineIndex() !== p.expectLine) ubad++; });
  return ubad ? 'fail' : 'pass'; })()
```

### C-G7 · hasUsableWordSyncForLine не единственный word-флаг

```js
(function(){ if(typeof patch === 'undefined' || patch == null || patch.wordFlagExpression == null) return 'not-verifiable';
  var e = patch.wordFlagExpression;
  return (/words\.length\s*>\s*0/.test(e) && /shouldEnableWordHighlight|band\s*!==\s*'low'/.test(e)) ? 'pass' : 'fail'; })()
```

Текущее состояние: **not-verifiable**, патч-контракт ещё не написан.

### C-G8 · confidence 1 не даёт word-режим без слов

```js
(function(){ if(fx.provider !== 'lrclib-word-timed') return 'not-verifiable';
  var empty = fx.lines.filter(function(l){ return l.words.length === 0; });
  if(!empty.length) return 'not-verifiable';
  return empty.every(function(l){ return syncOf(l) !== 'word'; }) ? 'pass' : 'fail'; })()
```

**Честная граница, вписанная самой Гвен4:** гейт сторожит формулу, а не LRCLIB. `syncOf` провайдера не читает, поэтому проверка пройдёт на любой метке. Реальное доказательство даст только настоящий LRCLIB-артефакт — U29 открыт.

---

## 3. Схема фикстура 200 кадров (Ф3) — восстановлена в r11

```json
{
  "required": ["source","sourceSha256","cadence","params","frames"],
  "properties": {
    "source": { "enum": ["r1b-live-dump","bth-offline"] },
    "sourceSha256": { "type": "string", "pattern": "^[0-9a-f]{64}$" },
    "fixtureSha256": { "type": "null" },
    "addressed": { "type": ["integer","null"], "minimum": 0 },
    "corpusLimitations": { "type": "array", "items": { "type":"object", "required":["requirement","reason"],
      "properties": { "requirement": {"type":"string"}, "reason": {"type":"string"} } } },
    "cadence": { "type":"object", "required":["hopSamples","rate","hopMs"],
      "properties": { "hopSamples": {"type":"integer","const":1024}, "rate": {"type":"integer","const":48000}, "hopMs": {"type":"number"} } },
    "params": { "type":"object", "required":["zoneInCents","zoneAnchorCents","gapBreakMs","confirmFrames","windowFrames"],
      "properties": { "zoneInCents": {"const":35.8}, "zoneAnchorCents": {"const":50}, "gapBreakMs": {"type":"number"},
        "confirmFrames": {"type":"integer"}, "windowFrames": {"const":7} } },
    "frames": { "type":"array", "minItems": 200,
      "items": { "type":"object",
        "required": ["tContent","f0Cents","targetCents","depth","source","unconfirmed","conf","reason","zone","devCents","statCents","n","keyMember"],
        "properties": {
          "tContent": {"type":["number","null"]}, "f0Cents": {"type":["number","null"]},
          "targetCents": {"type":["number","null"]}, "depth": {"type":["number","null"]},
          "source": {"enum":["ref","mic"]}, "unconfirmed": {"type":"boolean"}, "conf": {"type":["number","null"]},
          "reason": {"enum":["ok","pending","gap","no-pitch","no-target","not-ref","unconfirmed","veto","low-conf","creak","aperiodic","octave","no-window"]},
          "zone": {"enum":["in","above","below","unclear"]},
          "devCents": {"type":["number","null"]}, "statCents": {"type":["number","null"]},
          "n": {"type":"integer","minimum":0}, "keyMember": {"type":"null"} } } }
  }
}
```

Резолвер паспорта — потому что `passport` это массив, а не объект:

```js
function resolveFixturePassport(input, name){
  if(input.fixturePassport) return input.fixturePassport;
  var rec = (input.passport || []).find(function(r){ return r.name === name; });
  return rec ? { fixtureSha256: rec.sha, fixtureBytes: rec.bytes } : null; }
```

Правило разделения хешей: `sourceSha256` — SHA исходного дампа, обязателен, 64 hex, `null` запрещён. `fixtureSha256` — SHA тела фикстура, внутри тела **только** `null`, значение проставляет приёмщик после записи.

---

## 4. Код стенда — дословная выдержка

Полное тело `BILLY-F2C-PLATE.html` в пакет не включено (см. `00 §3`). Ниже — то, что реализует решения и подлежит проверке.

### Режим строки и полоса confidence

```js
function band(c){ return (c===null || c < 0.55) ? 'low' : (c < 0.8 ? 'medium' : 'high'); }

function syncOf(l){
  if(l.words.length > 0 && band(l.confidence) !== 'low'){ return 'word'; }
  return (l.start !== null && l.end !== null) ? 'line' : 'none';
}
```

Порог 0.55 — литерал, не константа из токенов. Это соответствует `confidence.ts` (`LOW = 0.55`, `HIGH = 0.8`), но в стенде продублирован числом.

### Offset из маркеров

```js
function offsetOf(fx, i){
  const l = fx.lines[i]; if(!l || !l.words.length){ return 0; }
  let off = 0;
  (fx.markers || []).forEach(function(m){
    if(m.lineIndex !== i || m.kind === 'M2'){ return; }
    const delta = m.time - l.words[0].start;
    if(Math.abs(delta) <= 3){ off = Math.round(delta * 1000) / 1000; } });
  return off; }
```

### Живое слово и активная строка

```js
function liveWordAt(l, t){
  const wt = t - offsetOf(MIX, l.rawLineIndex); let idx = -1;
  l.words.forEach(function(w){ if(wt >= w.start && wt < w.end){ idx = w.wordIndex; } });
  return idx; }

function activeLineAt(fx, t){
  let idx = -1;
  (fx.units && fx.units.lines ? fx.units.lines : []).forEach(function(sp){ if(t >= sp.start && t < sp.end){ idx = sp.lineIndex; } });
  if(idx < 0){ (fx.units && fx.units.lines ? fx.units.lines : []).forEach(function(sp){ if(sp.end <= t){ idx = sp.lineIndex; } }); }
  return idx; }
```

### Коуч из пары (режим, вердикт)

```js
function coachText(mode, v){
  if(mode === 'none'){ return 'Текст без синхронизации. Следи за линией.'; }
  if(mode === 'line'){
    if(v === 'unjudged'){ return 'Пауза. Строка не красится.'; }
    return (v === 'in' ? 'Строка в зоне.' : 'Строка вне зоны.') + ' Точное слово недоступно — синхронизация по строкам.'; }
  if(v === 'in'){ return 'В зоне. Слово подсвечено.'; }
  if(v === 'unjudged'){ return 'Пауза. Слово не крашу.'; }
  return 'Проблемное слово подчёркнуто.'; }
```

### Нормализация цвета

```js
function toRgbTriple(v){
  if(v === null || v === undefined){ return null; }
  v = String(v).trim();
  if(!v || v.indexOf('var(') >= 0){ return null; }
  if(v[0] === '#'){ let h = v.slice(1);
    if(h.length === 3){ h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2]; }
    if(h.length !== 6){ return null; }
    return [0,2,4].map(function(i){ return parseInt(h.slice(i,i+2),16); }).join(','); }
  const m = v.match(/rgba?\(([^)]+)\)/);
  if(!m){ return null; }
  const p = m[1].replace(/\//g,',').split(',');
  return [0,1,2].map(function(i){ return Math.round(parseFloat(p[i])); }).join(','); }
```

### Инъекции дефекта — то, чем гейт проверяется на слепоту

| Дефект | Что делает | Ожидаемый вердикт C-G4 |
|---|---|---|
| `none` | норма | pass |
| `verdict` | `state.in` на активной строке | fail |
| `unresolved` | `var(--ink-missing)` на активной | not-verifiable |
| `flat` | активная и неактивная совпадают по всем трём каналам | fail |
| `unresolved-flat` | нерезолвнутый токен **и** отсутствие стилизации | not-verifiable (доказывает порядок K33) |

Стенд с этими инъекциями — главный аргумент, что гейт не слепой. Именно так проверяют гейт, а не чтением кода.

---

## 5. Гейты фикстура Ф3 — A-G1a … A-G10

Приведены сжато; проверяются после появления тела.

| Гейт | Что проверяет | Состояние |
|---|---|---|
| `A-G1a` | SHA исходного дампа: `null` или не-hex → fail; нет байтов → not-verifiable | ждёт дамп |
| `A-G1b` | SHA тела против `fixturePassport` | ждёт тело |
| `A-G1c` | внутри тела нет самореференции: `fixtureSha256 == null → pass` | ждёт тело |
| `A-G1d` | `fixturePassport` и запись массива согласованы; оба пусты → not-verifiable, один пуст → fail | ждёт тело |
| `A-G2` | ≥ 200 кадров, hop 1024, rate 48000, `|hopMs − 21.3333…| ≤ 1e-4` | ждёт тело |
| `A-G3` | покрытие требований A1–A9; отсутствие свидетеля — fail, если не объявлено в `corpusLimitations` | ждёт тело |
| `A-G4` | `keyMember === null` во всех кадрах | ждёт тело |
| `A-G5` | медиана не подменена мгновенным отклонением; нет кандидатов → not-verifiable | ждёт тело |
| `A-G6` | `pending` даёт `unjudged` | ждёт тело |
| `A-G7` | внезональные `ok` дают `off`, `near` не встречается | ждёт тело |
| `A-G8` | `addressed` вычислен, не объявлен; `== null` покрывает отсутствие и JSON null | ждёт тело |
| `A-G9` | импликации причины и зоны | ждёт тело |
| `A-G10` | достижимость пары по правилу движка; включает A-G9 | ждёт тело |

---

## 6. Что здесь проверять в первую очередь

1. **C-G4** — самый переделанный гейт (дважды). Проверить порядок `bad → unk → differs` и allowlist из трёх чернил.
2. **C-G5** — биекция по `starts` и `ends` **раздельно**: пара «начало слова A с концом слова B» формально пройдёт. Это место в `04` вынесено как открытый вопрос.
3. **C-G6** — что `nonZero` действительно требуется, и что units-пробы не вычитают offset.
4. **C-G8** — что гейт не выдаёт себя за проверку LRCLIB.
5. **A-G3** — что `corpusLimitations` не превращает любой провал в not-verifiable без основания.

---

## 7. Блоки контракта, которых не было в ревизии 1

Ревью Гвен3 справедливо поставило NOT-VERIFIABLE решениям K5, K31, K34, M2 и D-r8: они опираются на поля контракта, а контракт был пересказан, а не предъявлен. Ниже — эти блоки.

### 7.1. Статус и закрытие фазы (для K34)

```json
{
  "status": "K31–K35 внесены · Ф2c закрыта по C-G1…C-G6 и C-G8 · C-G7 открыт и ждёт патч-контракт после стенда",
  "phases": { "Ф2c": {
    "started": true,
    "closedGates": ["C-G1","C-G2","C-G3","C-G4","C-G5","C-G6","C-G8"],
    "stillOpen": ["C-G7 — патч-контракт после стенда"],
    "closureDecision": "Никита" } }
}
```

Проверка: `status` и `stillOpen` согласованы — оба называют C-G7 открытым.

### 7.2. Отдача (для D-r8)

```json
{
  "delivery": {
    "format": "HTML + JSON",
    "transport": "chat-body-only",
    "writtenBy": "приёмщик",
    "files": [
      { "name": "BILLY-F2C-PLATE.html", "revision": "r1", "role": "стенд фазы Ф2c", "onDisk": false },
      { "name": "GWEN4-F3-FIXTURE-CONTRACT.json", "revision": "r11", "role": "контракт", "onDisk": false },
      { "name": "GWEN4-F2C-LRCLIB-PROBE.json", "revision": "r2", "role": "проба провайдера", "onDisk": false }
    ],
    "pathNote": "имена для сохранения приёмщиком; пути на диске не заявляются"
  }
}
```

`transport` живёт в объекте `delivery`, а не в теле фикстуры — это и было причиной NOT-VERIFIABLE. Здесь он предъявлен.

### 7.3. Паспорт и allowlist (для M2)

```json
{
  "passport": [
    { "name": "GWEN4-F3-FIXTURE-CONTRACT.json", "revision": "r11", "bytes": null, "sha": null, "self": true, "src": "самореференция · allowlist · файл несёт свой паспорт" },
    { "name": "GWEN4-F2C-MIXED-FIXTURE-r3.json", "revision": "r3", "bytes": 9624, "sha": "555c577061135f9c", "self": false, "src": "замер 702 · префикс" },
    { "name": "GWEN4-F2C-LRCLIB-PROBE.json", "revision": "r2", "bytes": null, "sha": null, "self": false, "src": "не вычислял · песочница не сохранила тело" }
  ],
  "selfAllowlist": ["GWEN4-F3-FIXTURE-CONTRACT.json"],
  "namingRule": "name — точное имя файла; ревизия только в поле revision"
}
```

**Дефект, найденный ревью:** в паспорте ключ хеша называется `sha`, а в телах фикстур — `sha256` (`previousBody.sha256`, `previousBodies[*].sha256`). Резолвер `resolveFixturePassport` читает `rec.sha`, поэтому работает только с записями паспорта и молча даст `undefined` на записи из тела. Имена ключей надо привести к одному.

### 7.4. Хеши фикстура Ф3 (для K5, K31)

```json
{
  "hashes": {
    "sourceSha256": { "where": "внутри тела, обязательное, 64 hex, null запрещён" },
    "fixtureSha256": { "where": "в fixturePassport и записи passport по имени; внутри тела только null", "stampedBy": "приёмщик" },
    "mustNotConflate": true
  },
  "fixturePassport": { "recordName": "тело фикстура 200 кадров", "fixtureSha256": null, "fixtureBytes": null, "sourceSha256": null, "stampedBy": null }
}
```

### 7.5. Чего в пакете всё ещё нет

**Происхождение числа 5110.** Ни в контракте, ни в фикстурах его вывода нет: `addressed = 5110` взято из замеров, а не вычислено из переданных данных. Гвен3 в своём ревью восстановила его как `9191 − 4081`, но 9191 — это число кадров BTH, которого в пакете тоже нет. Значит **K3 остаётся условно проверенным**: сходится арифметика вокруг 5110 (4080 + 1030? нет — 3020 + 1060 = 4080, coverage 4080/5110 = 0.798434), но само 5110 предъявлено как факт.

Это надо либо принять как факт приёмки, либо потребовать выгрузку линейки. Пока — NOT-VERIFIABLE по существу, PASS по согласованности.

**Тело HTML-стенда.** См. `00 §3`. Выдержка кода в `02 §4` покрывает гейты, но не разметку и не транспорт.

---

## 8. Предикаты A-гейтов дословно и канон коуча

Ревью Центр_72 поставило K7 NOT-VERIFIABLE: «предикат A-G5 в пакете не приведён». Справедливо — A-гейты были сведены в таблицу `§5`, а не процитированы. Ниже спорные приведены полностью.

### A-G5 · медиана не подменена мгновенным отклонением (K7)

```js
(function(){ var c = fx.frames.filter(x => x.n > 1 && x.statCents !== null && x.devCents !== null);
  if(!c.length) return 'not-verifiable';
  return c.some(x => x.statCents !== x.devCents) ? 'pass' : 'fail'; })()
```

Дефект, подтверждённый обоими ревьюерами: на стабильном f0 медиана честно равна мгновенному значению, и гейт даёт `fail`. Третий исход — K39.

### A-G3 · покрытие требований (K40)

```js
(function(){ var res = requirementResults(fx);
  var lim = (fx.corpusLimitations||[]).map(function(l){ return l.requirement; });
  var ids = Object.keys(res);
  var fail = ids.filter(function(k){ return !res[k] && lim.indexOf(k) < 0; });
  var nv   = ids.filter(function(k){ return !res[k] && lim.indexOf(k) >= 0; });
  return fail.length ? 'fail' : (nv.length ? 'not-verifiable' : 'pass'); })()
```

Лазейка: `corpusLimitations[].reason` — свободный текст, поэтому любое неудобное требование закрывается формулировкой.

### A-G8 · знаменатель вычислен, не объявлен (K3)

```js
(function(){ var a = fx.frames.filter(x => x.f0Cents !== null && x.targetCents !== null).length;
  return (fx.addressed == null || fx.addressed === a) ? 'pass' : 'fail'; })()
```

Гейт сверяет объявленное с вычисленным **на срезе**. Число 5110 из него не выводится — оно приходит из замера полного корпуса.

### A-G2 · объём и такт (K4)

```js
(fx.frames.length >= 200 && Number.isInteger(fx.cadence.hopSamples) && fx.cadence.hopSamples === 1024 &&
 Number.isInteger(fx.cadence.rate) && fx.cadence.rate === 48000 &&
 Math.abs(fx.cadence.hopMs - fx.cadence.hopSamples / fx.cadence.rate * 1000) <= 1e-4) ? 'pass' : 'fail'
```

### Канонические строки коуча (M1)

Ревью Центр_72 поставило M1 NOT-VERIFIABLE: «канонические строки — в пакете ARCH, его нет». Привожу здесь, чтобы сверка стала возможной.

| Пара (режим, вердикт) | Каноническая строка |
|---|---|
| `word` / `off` | «Проблемное слово подчёркнуто.» |
| `line` / `off` | «Строка вне зоны. Точное слово недоступно — синхронизация по строкам.» |
| `none` / любой | «Текст без синхронизации. Следи за линией.» |

Остальные клетки — предложение, не канон: `word/in` «В зоне. Слово подсвечено.», `word/unjudged` «Пауза. Слово не крашу.», `line/in` «Строка в зоне. Точное слово недоступно — синхронизация по строкам.», `line/unjudged` «Пауза. Строка не красится.»

### Паспорт и отдача (M2, D-r8)

Уже приведены в `§7.2` и `§7.3`. Ревью Центр_72 их не видело: оно читало ревизию 1.

---

## 9. ТЕЛА r14 — заменяют выдержки §4 и §5

**Аудит 007 показал:** решения в пакете от r13/r14, а тела кода — от r11. Оператор, применяющий выдержки §4/§5, соберёт старые гейты. Разделы §4 и §5 объявляются **историческими** (r11). Ниже — тела из стенда r4 / реестра r2, текущие.

### 9.1 Нормализация цвета (K16, r14)

```js
function parseColor(v){
  if(v === null || v === undefined) return null;
  v = String(v).trim();
  if(!v || v.indexOf('var(') >= 0) return null;
  if(v[0] === '#'){
    let h = v.slice(1);
    if(h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
    if(h.length !== 6 || !/^[0-9a-fA-F]{6}$/.test(h)) return null;
    return { rgb:[0,2,4].map(i => parseInt(h.slice(i,i+2),16)).join(','), alpha:1 };
  }
  const m = v.match(/rgba?\(([^)]+)\)/);
  if(!m) return null;
  const p = m[1].trim().split(/[\s,\/]+/).filter(x => x !== '');
  if(p.length < 3) return null;
  const ch = [0,1,2].map(i => parseFloat(p[i]));
  if(!ch.every(c => isFinite(c))) return null;
  let a = 1;
  if(p.length > 3){ const s = p[3]; a = s.slice(-1) === '%' ? parseFloat(s.slice(0,-1))/100 : parseFloat(s); if(!isFinite(a)) return null; }
  return { rgb: ch.map(c => Math.round(c)).join(','), alpha:a };
}
function toRgbTriple(v){ const c = parseColor(v); return c ? c.rgb : null; }
function alphaOf(v){ const c = parseColor(v); return c ? c.alpha : null; }
```

`rgb(243 241 236)` → `243,241,236`; `rgb(243, 241)` → `null`; `var(--ink-missing)` → `null`.

### 9.2 Парная биекция (K37, r14)

```js
function matchPairs(src, got, tol){
  const inv = got.filter(g => !(g[0] < g[1]));
  if(inv.length) return { ok:false, kind:'инверсия', inverted:inv.length, unmatched:0, missing:0 };
  const used = src.map(function(){ return false; }), un = [];
  got.forEach(function(g){
    let best = -1, bd = null;
    src.forEach(function(s,i){
      if(used[i]) return;
      const d = Math.max(Math.abs(g[0]-s[0]), Math.abs(g[1]-s[1]));
      if(d <= tol && (bd === null || d < bd)){ best = i; bd = d; }
    });
    if(best < 0) un.push(g); else used[best] = true;
  });
  const miss = src.filter(function(s,i){ return !used[i]; });
  return { ok:!un.length && !miss.length, kind:(!un.length && !miss.length) ? 'ok' : 'несовпадение', inverted:0, unmatched:un.length, missing:miss.length };
}
```

### 9.3 Три исхода A-G5 (K39, r14)

```js
function ag5(frames, tol){
  const c = frames.filter(f => f[2] > 1 && f[0] !== null && f[1] !== null);
  if(!c.length) return 'not-verifiable';
  if(c.some(f => f[0] !== f[1])) return 'pass';
  const d = c.map(f => f[1]);
  return (Math.max.apply(null,d) - Math.min.apply(null,d)) > tol ? 'fail' : 'not-verifiable';
}
```

### 9.4 Валидатор оговорок (K40, r14)

```js
function limitVerdict(l){
  if(!l || F.requirementIds.indexOf(l.requirement) < 0) return 'fail';
  if(F.limitReasons.indexOf(l.reason) < 0) return 'fail';
  if(!l.owner || !String(l.owner).trim()) return 'fail';
  return 'pass';
}
```

### 9.5 Агрегация (R14-AGG)

```js
function aggregate(rows){
  const ids = rows.map(function(r){ return r.id; });
  if(new Set(ids).size !== ids.length) return 'fail';              // дубль id подменяет гейт
  const known = CLOSED.concat(MEAS, stillOpenIds());
  if(rows.some(function(r){ return known.indexOf(r.id) < 0; })) return 'fail'; // неизвестный id
  const present = new Set(rows.filter(function(r){ return CLOSED.indexOf(r.id) >= 0; }).map(function(r){ return r.id; }));
  if(!CLOSED.every(function(id){ return present.has(id); })) return 'not-verifiable'; // множества, не длина
  const sc = rows.filter(function(r){ return CLOSED.indexOf(r.id) >= 0; });
  if(sc.some(function(r){ return r.state === 'fail'; })) return 'fail';
  if(sc.some(function(r){ return r.state === 'not-verifiable'; })) return 'not-verifiable';
  return 'pass';
}
```

`CLOSED = ['C-G1'…'C-G6','C-G8']`; `MEAS = ['C-G4b']`; измерители и `stillOpen` в агрегат не входят. `stillOpen` выводится как `PHASE_GATES` без `CLOSED` и `MEAS` — правило и код говорят одно и то же.

### 9.6 C-G7 — слабое место, найденное аудитом

Текущий предикат проверяет **строку-декларацию** двумя регексами. 007 прогнал: `patch.wordFlagExpression = "words.length > 0 || shouldEnableWordHighlight(c)"` даёт `true true` и проходит, хотя `||` сохраняет баг. Требуется замена на поведенческий гейт:

1. выражение компилируется в функцию от `line`, `shouldEnableWordHighlight`, `band`;
2. прогоняется на трёх строках фикстура: L0 → `word`, L1 (`words:[]`, 0.72) → `line`, L3 (0.92, нулевой тайминг) → `none`;
3. обязательный мутационный тест: заменить `&&` на `||` — гейт **обязан** уйти в `fail`.

### 9.7 Слепые гейты, найденные аудитом

- **C-G6 units-половина** проверяет `activeLineAt` — функцию стенда. В продукте активной строки нет (`plate.store.ts` — 0 совпадений по `active`).
- **C-G6 фильтр M2** в стенде читает `m.kind`, в продукте — `m.markerType`. Свидетель из `legacyHost.ts:74,92,129`: расхождение ловится только на реальном артефакте.
- **A-G1c** обречён быть `null` схемой (`fixtureSha256` внутри тела только `null`) — тавтология, не проверка.

### 9.8 Смешение тактовостей — подтверждено в репо

`R3LivePanel.tsx:57-69`: `hopSamples:1024`, `frameSamples:2048`, `lagFrames:0`, `sr:48000`. `PitchEngineV2Adapter.ts:257`: `hop = buf.length` = 2048. Итог 007: `judgedSec` вдвое меньше, `maxGapFrames=2` даёт 85.3 мс вместо 50, окно 7 — 298.7 мс вместо 149.3. Новая цифра: 7 офлайн-кадров = 149.333 мс = живой commit — числовая коллизия. `unitsToTransport` на небрендированных секундах уводит строку 20 с на 0.429 с.

Это **не риск и не часть Ф2c** — это факт в продукте. Вынесено отдельным пунктом плана.

---

## 10. Дозаполнение по аудиту 007 (r14)

### 10.1 Объект gateModel — данные, а не только функция

Раздел §7.1 исторический: там нет `gateModel`. Ниже объект из реестра r2, текущий.

```json
{
  "gateModel": {
    "closedOnStand": ["C-G1","C-G2","C-G3","C-G4","C-G5","C-G6","C-G8"],
    "measurers": ["C-G4b"],
    "stillOpen": ["C-G7"],
    "derivedRule": "stillOpen выводится как PHASE_GATES без CLOSED и MEAS; список не хранится вручную",
    "aggregationScope": "closedOnStand",
    "aggregationRule": "fail если есть хоть один fail в closedOnStand; иначе not-verifiable если есть хоть один not-verifiable или набор неполон; иначе pass",
    "measurersExcluded": "measurers не входят в агрегацию: C-G4b всегда not-verifiable до решения владельца",
    "stillOpenTracked": "C-G7 учитывается отдельно как открытая работа, не как член агрегата",
    "phaseClosureRule": "закрытие фазы = агрегат closedOnStand pass И каждый выводимый stillOpen-гейт имеет строку pass; список stillOpen вычисляется, не редактируется вручную; решение за Никитой"
  }
}
```

**Закрытие — не то же, что агрегат.** C-G7 не входит в `CLOSED`, поэтому `aggregate()` вернёт `pass` при открытом гейте. Всегда вызывать:

```js
const PHASE_GATES = ['C-G1','C-G2','C-G3','C-G4','C-G4b','C-G5','C-G6','C-G7','C-G8'];
function stillOpenIds(){
  return PHASE_GATES.filter(function(id){ return CLOSED.indexOf(id) < 0 && MEAS.indexOf(id) < 0; });
}
function phaseClosure(rows){
  if(aggregate(rows) !== 'pass') return false;
  return stillOpenIds().every(function(id){                // список выводится, не хранится
    const row = rows.find(function(r){ return r.id === id; });
    return !!row && row.state === 'pass'; });
}
function measurerReview(rows){
  return rows.filter(function(r){ return MEAS.indexOf(r.id) >= 0 && r.state !== 'pass'; })
             .map(function(r){ return { id:r.id, owner:'702 / Никита', due:'до закрытия Ф2c' }; });
}
```

### 10.2 K40 — схема с owner и enum

В §7.3 схема `corpusLimitations` была без `owner` и без enum. Текущая:

```json
{
  "required": ["requirement","reason","owner"],
  "properties": {
    "requirement": { "enum": ["A1","A2","A3","A5","A6","A7","A8","A9"] },
    "reason": { "enum": ["unreachable-by-construction","reason-absent-in-corpus","transition-absent-in-corpus","null-field-absent-in-corpus","pending-absent-in-corpus","slice-too-short","window-not-exported"] },
    "owner": { "type": "string", "minLength": 1 },
    "evidence": { "type": "string" }
  }
}
```

Оба массива предъявлены здесь же, в теле реестра `F` — без них валидатор падает по `indexOf(undefined)`:

```json
{
  "requirementIds": ["A1","A2","A3","A5","A6","A7","A8","A9"],
  "limitReasons": ["unreachable-by-construction","reason-absent-in-corpus","transition-absent-in-corpus","null-field-absent-in-corpus","pending-absent-in-corpus","slice-too-short","window-not-exported"]
}
```

`A4` намеренно отсутствует: требование «ok ∧ unclear» удалено как недостижимое по построению и не переводится в оговорку — это исполнение правила K40 «технически проверяемое требование нельзя закрывать ограничением».

### 10.3 C-G7 — поведенческий гейт вместо регекса

Текущий гейт проверяет строку-декларацию и проходит на `"words.length > 0 || shouldEnableWordHighlight(c)"`. Замена:

1. не компилировать строку через `new Function` — импортировать продуктовый предикат;
2. прогон на четырёх строках, включая **L4**: `words: 2`, `confidence: 0.40`, тайминг заполнен → ожидаемо `line`;
3. две мутации: `&& → ||` и удаление `words.length` — обе обязаны дать `fail`.

Три строки недостаточно: L1 с `confidence 0.72` ловит `||` только случайно, потому что `0.72 > 0.55`. С `0.5` мутация проходит.

### 10.4 Якорь word-флага — исправлен

Пять потребителей: `wordSync.store.ts:86` (сам предикат), `word-selectors.ts:10`, `SyncLyrics.tsx:151`, `WordHighlightLine.tsx:34`, `word-line.detector.ts:62`. `RehearsalLyrics.tsx` — не потребитель предиката: он импортирует `hasUsableWordSync` и вызывает его в трёх местах (строки 911, 999, 1112).

Проверено в репо на `ea858cd`. **Якорь патча — `wordSync.store.ts:86`, а не `RehearsalLyrics.tsx`.** Правка вызывающего кода лечит один экран из четырёх путей.
