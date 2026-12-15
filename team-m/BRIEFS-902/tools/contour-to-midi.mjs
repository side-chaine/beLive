/**
 * 902 · контур → настоящий .mid (чтобы можно было открыть в DAW и послушать/посмотреть).
 *
 * Зачем: «свой MIDI-генератор» надо не обсуждать, а показать. Этот скрипт превращает наши ноты
 * в SMF, который открывается в любой DAW / MuseScore, и умеет положить рядом второй трек —
 * эталон, чтобы разница была видна глазами.
 *
 * Использование:
 *   node contour-to-midi.mjs <notes.json> <out.mid>                     — только наш контур
 *   node contour-to-midi.mjs <notes.json> <out.mid> --truth <truth.mid> — наш + эталон двумя дорожками
 *
 * Тайминг: division 480, tempo 120 BPM ⇒ 1 с = 960 тиков, точность до 1 мс.
 * Каналы: 0 — эталон (программа 53 Voice Oohs), 1 — наш контур (программа 54 Synth Voice).
 */
import { readFileSync, writeFileSync } from 'node:fs';

const DIV = 480;
const US_PER_Q = 500000;               // 120 BPM
const TICKS_PER_SEC = (DIV * 1e6) / US_PER_Q; // 960

function varLen(v, out) {
  const buf = [v & 0x7f];
  let x = v >>> 7;
  while (x > 0) { buf.unshift((x & 0x7f) | 0x80); x >>>= 7; }
  for (const b of buf) { out.push(b); }
}

/** Простейший парсер SMF (running status обязателен: реальные .mid его используют). */
export function parseMidi(buf) {
  const hlen = buf.readUInt32BE(4);
  const nTracks = buf.readUInt16BE(10);
  const division = buf.readUInt16BE(12);
  let p = 8 + hlen;
  const tempos = [];
  const raw = [];
  for (let t = 0; t < nTracks && p + 8 <= buf.length; t++) {
    if (buf.toString('ascii', p, p + 4) !== 'MTrk') { break; }
    const len = buf.readUInt32BE(p + 4);
    let q = p + 8;
    const end = q + len;
    let tick = 0, running = 0;
    const open = new Map();
    while (q < end) {
      let dt = 0;
      for (;;) {
        const b = buf[q++];
        dt = (dt << 7) | (b & 0x7f);
        if ((b & 0x80) === 0) { break; }
      }
      tick += dt;
      let status = buf[q];
      if (status & 0x80) {
        q++;
        if (status < 0xf0) { running = status; }
      } else { status = running; }
      if (status === 0xff || status === 0xf0 || status === 0xf7) { running = 0; }
      if (status === 0xff) {
        const type = buf[q++];
        let ln = 0;
        for (;;) { const b = buf[q++]; ln = (ln << 7) | (b & 0x7f); if ((b & 0x80) === 0) { break; } }
        if (type === 0x51 && ln === 3) { tempos.push(buf.readUIntBE(q, 3)); }
        q += ln;
      } else if (status === 0xf0 || status === 0xf7) {
        let ln = 0;
        for (;;) { const b = buf[q++]; ln = (ln << 7) | (b & 0x7f); if ((b & 0x80) === 0) { break; } }
        q += ln;
      } else {
        const cmd = status & 0xf0, ch = status & 0x0f;
        const a = buf[q++];
        if (cmd === 0xc0 || cmd === 0xd0) { continue; }
        const b = buf[q++];
        if (cmd === 0x90 && b > 0) { open.set(`${ch}:${a}`, tick); }
        else if (cmd === 0x80 || (cmd === 0x90 && b === 0)) {
          const k = `${ch}:${a}`;
          const s = open.get(k);
          if (s !== undefined) { raw.push({ startTick: s, endTick: tick, midi: a }); open.delete(k); }
        }
      }
    }
    p = end;
  }
  const us = tempos.length ? tempos[0] : US_PER_Q;
  const secPerTick = us / 1e6 / division;
  return raw
    .map(r => ({ startSec: r.startTick * secPerTick, endSec: r.endTick * secPerTick, midi: r.midi }))
    .filter(n => n.endSec - n.startSec >= 0.03)
    .sort((a, b) => a.startSec - b.startSec);
}

/** Собираем SMF: один трек, события по каналам (program change на канал). */
function writeMidi(path, lanes) {
  const events = [];
  for (const lane of lanes) {
    events.push({ t: 0, order: 0, bytes: [0xc0 | lane.channel, lane.program] });
    events.push({ t: 0, order: 1, bytes: [0xb0 | lane.channel, 0x07, lane.volume ?? 100] });
    for (const n of lane.notes) {
      const on = Math.round(n.startSec * TICKS_PER_SEC);
      const off = Math.max(on + 1, Math.round(n.endSec * TICKS_PER_SEC));
      events.push({ t: on, order: 3, bytes: [0x90 | lane.channel, Math.round(n.midi), lane.velocity ?? 100] });
      events.push({ t: off, order: 2, bytes: [0x80 | lane.channel, Math.round(n.midi), 0] });
    }
  }
  events.sort((a, b) => a.t - b.t || a.order - b.order);
  const track = [];
  track.push(0, 0xff, 0x51, 0x03, (US_PER_Q >> 16) & 0xff, (US_PER_Q >> 8) & 0xff, US_PER_Q & 0xff);
  track.push(0, 0xff, 0x03, 0x02, 0x42, 0x4c); // имя трека "BL"
  let last = 0;
  for (const e of events) {
    varLen(e.t - last, track);
    last = e.t;
    for (const b of e.bytes) { track.push(b); }
  }
  varLen(0, track);
  track.push(0xff, 0x2f, 0x00);
  const head = Buffer.alloc(14);
  head.write('MThd', 0); head.writeUInt32BE(6, 4); head.writeUInt16BE(0, 8);
  head.writeUInt16BE(1, 10); head.writeUInt16BE(DIV, 12);
  const chunk = Buffer.alloc(8);
  chunk.write('MTrk', 0); chunk.writeUInt32BE(track.length, 4);
  writeFileSync(path, Buffer.concat([head, chunk, Buffer.from(track)]));
}

/* ── CLI ── */
const [, , notesPath, outPath] = process.argv;
const truthIdx = process.argv.indexOf('--truth');
const truthPath = truthIdx > 0 ? process.argv[truthIdx + 1] : null;
if (!notesPath || !outPath) {
  console.error('нужно: node contour-to-midi.mjs <notes.json> <out.mid> [--truth <truth.mid>]');
  process.exit(2);
}
const data = JSON.parse(readFileSync(notesPath, 'utf8'));
const ours = (data.notes ?? data).map(n => ({ startSec: n.startSec, endSec: n.endSec, midi: n.midi }));
const lanes = [];
if (truthPath) {
  lanes.push({ channel: 0, program: 53, volume: 80, velocity: 90, notes: parseMidi(readFileSync(truthPath)) });
}
lanes.push({ channel: 1, program: 54, volume: 100, velocity: 110, notes: ours });
writeMidi(outPath, lanes);
const dur = Math.max(...lanes.flatMap(l => l.notes.map(n => n.endSec)), 0);
console.log(JSON.stringify({
  out: outPath, lanes: lanes.length, notes: ours.length,
  truthNotes: truthPath ? lanes[0].notes.length : null,
  durationSec: +dur.toFixed(1), bytes: readFileSync(outPath).length,
}));
