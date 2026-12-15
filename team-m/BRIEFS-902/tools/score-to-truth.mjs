#!/usr/bin/env node
/**
 * 902 · score-to-truth — лист с нотами (MusicXML) → истина с триггерами.
 *
 * Зачем: пользовательские песни листов не имеют, а там, где лист ЕСТЬ, не нужно выдумывать
 * MIDI-генератор — ноты уже размечены человеком. Здесь мы их просто читаем.
 *
 * Даёт: ноты с высотой и длительностью (в долях и в секундах по темповой карте),
 * слоги текста, такты, смены темпа — то есть готовые триггеры для продукта.
 *
 * Использование:
 *   node score-to-truth.mjs <файл.musicxml|.xml|.mxl> [--out truth.json]
 *   node score-to-truth.mjs --selftest
 *
 * Ноль зависимостей. .mxl (это zip) распаковывается через `unzip` или `python3`.
 */
import { readFileSync, writeFileSync, mkdtempSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const STEP_SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** «ступень+альтерация+октава» → MIDI */
export function midiOf(step, alter, octave) {
  return 12 * (Number(octave) + 1) + STEP_SEMI[step] + Number(alter || 0);
}

function tags(xml, name) {
  const re = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'g');
  const out = [];
  let m;
  while ((m = re.exec(xml))) {out.push(m[1]);}
  return out;
}
function firstText(xml, name) {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return m ? m[1].trim() : null;
}

/** Разбор одной партии: курсор по долям, ноты, лиги, паузы, смены темпа. */
function parsePart(partXml) {
  const divisionsPerQuarter = Number(firstText(partXml, 'divisions') || 1);
  const notes = [];
  const tempos = [];
  let cursor = 0;

  const measureRe = /<measure\s*([^>]*)>([\s\S]*?)<\/measure>/g;
  let mMeas;
  while ((mMeas = measureRe.exec(partXml))) {
    const measureAttrs = mMeas[1];
    const measureXml = mMeas[2];
    const numAttr = measureAttrs.match(/number="([^"]+)"/);
    const measure = numAttr ? numAttr[1] : '?';
    const children = [];
    const re = /<([a-zA-Z]+)(?:\s[^>]*)?>([\s\S]*?)<\/\1>|<([a-zA-Z]+)(?:\s[^>]*)?\/>/g;
    let m;
    while ((m = re.exec(measureXml))) {
      if (m[1]) {children.push({ name: m[1], body: m[2] });}
      else if (m[3]) {children.push({ name: m[3], body: '' });}
    }
    for (const ch of children) {
      if (ch.name === 'note') {
        const dur = Number(firstText(ch.body, 'duration') || 0) / divisionsPerQuarter;
        if (/<rest\s*\/>|<rest>/.test(ch.body)) {cursor += dur; continue;}
        const pitchXml = ch.body.match(/<pitch>([\s\S]*?)<\/pitch>/);
        if (!pitchXml) {cursor += dur; continue;}
        const step = firstText(pitchXml[1], 'step');
        if (!step) {cursor += dur; continue;}
        const alter = firstText(pitchXml[1], 'alter');
        const octave = firstText(pitchXml[1], 'octave');
        const tieStop = /<tie[^>]*type="stop"/.test(ch.body) || /<tied[^>]*type="stop"/.test(ch.body);
        const lyric = firstText(ch.body, 'text');
        const chord = /<chord\s*\/>|<chord>/.test(ch.body);
        notes.push({ midi: midiOf(step, alter, octave), startQ: cursor, durQ: dur, tieStop, lyric, chord, measure });
        if (!chord) {cursor += dur;}
      } else if (ch.name === 'backup') {
        cursor = Math.max(0, cursor - Number(firstText(ch.body, 'duration') || 0) / divisionsPerQuarter);
      } else if (ch.name === 'forward') {
        cursor += Number(firstText(ch.body, 'duration') || 0) / divisionsPerQuarter;
      } else if (ch.name === 'direction') {
        const t = ch.body.match(/<sound[^>]*tempo="([\d.]+)"/);
        if (t) {tempos.push({ q: cursor, bpm: Number(t[1]) });}
      } else if (ch.name === 'sound') {
        const t = ch.body.match(/tempo="([\d.]+)"/) || ch.body.match(/<sound[^>]*tempo="([\d.]+)"/);
        const own = measureXml.match(/<sound[^>]*tempo="([\d.]+)"/);
        if (t) {tempos.push({ q: cursor, bpm: Number(t[1]) });}
        else if (own && ch.body === '') {tempos.push({ q: cursor, bpm: Number(own[1]) });}
      }
    }
  }
  return { divisionsPerQuarter, notes, tempos };
}

/** Лиги: note с tieStop продолжает предыдущую ноту той же высоты. */
function mergeTies(notes) {
  const out = [];
  for (const n of notes) {
    const prev = out[out.length - 1];
    if (n.tieStop && prev && prev.midi === n.midi
        && Math.abs(prev.startQ + prev.durQ - n.startQ) < 1e-6) {
      prev.durQ += n.durQ;
      if (!prev.lyric && n.lyric) {prev.lyric = n.lyric;}
      continue;
    }
    out.push({ ...n });
  }
  return out;
}

/** Доли → секунды по темповой карте. */
function toSeconds(notes, tempos) {
  const points = tempos.slice().sort((a, b) => a.q - b.q);
  const segs = [];
  let prevQ = 0, bpm = points.length ? points[0].bpm : 120;
  for (const p of points) {
    if (p.q > prevQ) {segs.push({ from: prevQ, to: p.q, bpm }); prevQ = p.q;}
    bpm = p.bpm;
  }
  segs.push({ from: prevQ, to: Infinity, bpm });
  const secAt = (q) => {
    let s = 0;
    for (const g of segs) {
      if (q <= g.from) {break;}
      s += (Math.min(q, g.to) - g.from) * (60 / g.bpm);
      if (q <= g.to) {break;}
    }
    return s;
  };
  return notes.map(n => ({
    startSec: +secAt(n.startQ).toFixed(4),
    endSec: +secAt(n.startQ + n.durQ).toFixed(4),
    midi: n.midi,
    lyric: n.lyric ?? null,
    measure: n.measure,
  }));
}

/** Разбор MusicXML: выбираем ВОКАЛЬНУЮ партию (где больше текста). */
export function parseMusicXml(xml) {
  const parts = tags(xml, 'part');
  if (!parts.length) {throw new Error('в файле нет <part> — это не MusicXML?');}
  const parsed = parts.map((px, i) => ({ i, ...parsePart(px) }));
  const scored = parsed.map(p => ({
    p,
    lyrics: p.notes.filter(n => n.lyric && n.lyric.trim()).length,
    mono: (() => {
      const n = p.notes;
      let busy = 0;
      for (const x of n) {
        if (n.some(y => y !== x && y.startQ < x.startQ && y.startQ + y.durQ > x.startQ + 1e-9)) {busy++;}
      }
      return 1 - busy / Math.max(1, n.length);
    })(),
  }));
  scored.sort((a, b) => (b.lyrics - a.lyrics) || (b.mono - a.mono));
  const chosen = scored[0];
  const sung = mergeTies(chosen.p.notes).filter(n => n.durQ > 0);
  const distinct = new Set(sung.map(n => n.midi)).size;
  return {
    parts: parsed.length,
    partIndex: chosen.p.i,
    byLyrics: chosen.lyrics > 0,
    monophony: +chosen.mono.toFixed(2),
    tempos: chosen.p.tempos,
    divisionsPerQuarter: chosen.p.divisionsPerQuarter,
    notesSung: sung.length,
    distinctPitches: distinct,
    timeline: toSeconds(sung, chosen.p.tempos),
  };
}

/** Чтение файла: .mxl — это zip с MusicXML внутри. */
export function readScoreXml(path) {
  if (!path.toLowerCase().endsWith('.mxl')) {return readFileSync(path, 'utf8');}
  const dir = mkdtempSync(join(tmpdir(), 's902-'));
  try {
    execFileSync('unzip', ['-o', '-q', path, '-d', dir]);
  } catch {
    execFileSync('python3', ['-c', `import zipfile;zipfile.ZipFile(r"${path}").extractall(r"${dir}")`]);
  }
  const files = [];
  const walk = (d) => {
    for (const f of readdirSync(d)) {
      const full = join(d, f);
      if (statSync(full).isDirectory()) {walk(full);}
      else if (f.toLowerCase().endsWith('.xml')) {files.push(full);}
    }
  };
  walk(dir);
  const score = files.find(f => /score|musicxml/i.test(f)) ?? files[0];
  if (!score) {throw new Error('внутри .mxl не найден .xml');}
  return readFileSync(score, 'utf8');
}

/* ───────── selftest ───────── */
const SELFTEST_XML = `<?xml version="1.0"?>
<score-partwise version="4.0">
 <part-list><score-part id="P1"><part-name>Voice</part-name></score-part></part-list>
 <part id="P1">
  <measure number="1">
   <attributes><divisions>2</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>
   <direction><direction-type><metronome><beat-unit>quarter</beat-unit></metronome></direction-type><sound tempo="100"/></direction>
   <note><pitch><step>C</step><octave>4</octave></pitch><duration>2</duration><tie type="start"/><lyric><text>Crawl</text></lyric></note>
   <note><pitch><step>C</step><octave>4</octave></pitch><duration>2</duration><tie type="stop"/><lyric><text>ing</text></lyric></note>
   <note><pitch><step>E</step><octave>4</octave></pitch><duration>2</duration><lyric><text>in</text></lyric></note>
   <note><rest/><duration>2</duration></note>
  </measure>
  <measure number="2">
   <direction><sound tempo="120"/></direction>
   <note><pitch><step>G</step><octave>4</octave></pitch><duration>2</duration><lyric><text>my</text></lyric></note>
   <note><pitch><step>D</step><alter>1</alter><octave>4</octave></pitch><duration>2</duration><lyric><text>skin</text></lyric></note>
   <note><pitch><step>D</step><alter>1</alter><octave>4</octave></pitch><duration>4</duration><lyric><text>now</text></lyric></note>
  </measure>
 </part>
</score-partwise>`;

function selftest() {
  const r = parseMusicXml(SELFTEST_XML);
  const t = r.timeline;
  const checks = [
    ['голос выбран по тексту', r.byLyrics === true],
    ['нот после склейки лиг = 5 (C+E в такте 1, G+D#+D# в такте 2)', r.notesSung === 5],
    ['первая нота C4 = MIDI 60', t[0].midi === 60],
    ['лига склеена: 2 доли при 100 BPM = 1,20 с', Math.abs((t[0].endSec - t[0].startSec) - 1.2) < 1e-6],
    ['после темпа 120: нота 2 доли = 1,00 с', t.some(x => Math.abs((x.endSec - x.startSec) - 1.0) < 1e-6)],
    ['слоги прочитаны', t[0].lyric === 'Crawl' && t.some(x => x.lyric === 'skin')],
    ['такты проставлены (1 и 2)', t.every(x => x.measure === '1' || x.measure === '2')],
    ['паузы не стали нотами', t.length === 5],
  ];
  let ok = true;
  for (const [name, v] of checks) {console.log(`${v ? '✓' : '✗'} ${name}`); if (!v) {ok = false;}}
  return ok;
}

/* ───────── CLI ───────── */
const args = process.argv.slice(2);
if (args.includes('--selftest')) {process.exit(selftest() ? 0 : 1);}
const inPath = args[0];
if (!inPath) {
  console.error('нужно: node score-to-truth.mjs <файл.musicxml|.xml|.mxl> [--out truth.json]');
  process.exit(2);
}
const res = parseMusicXml(readScoreXml(inPath));
const outIdx = args.indexOf('--out');
const outPath = outIdx > 0 ? args[outIdx + 1] : null;
const payload = {
  source: inPath, partIndex: res.partIndex, byLyrics: res.byLyrics,
  tempos: res.tempos, notes: res.timeline,
};
if (outPath) {writeFileSync(outPath, JSON.stringify(payload, null, 1));}
const dur = res.timeline.length ? res.timeline[res.timeline.length - 1].endSec : 0;
console.log(`# лист → истина · ${inPath}`);
console.log(`партий ${res.parts} · голос выбран по ${res.byLyrics ? 'тексту под нотами' : 'монофонии'} · нот **${res.notesSung}**`);
console.log(`различных высот ${res.distinctPitches} · длина ${dur.toFixed(1)} с · смен темпа ${res.tempos.length}`);
const lyr = res.timeline.filter(n => n.lyric).map(n => n.lyric);
console.log(`слогов ${lyr.length}${lyr.length ? ` · первые: ${lyr.slice(0, 8).join(' · ')}` : ''}`);
if (outPath) {console.log(`→ ${outPath}`);}
