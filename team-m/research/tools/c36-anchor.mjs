import fs from 'node:fs';
import { parseGeniusRaw, containment } from '/mnt/c/Users/nikit/beLive-bridge/board/CENTER-36-RESULT/sandbox/src/parse.js';
import { mmodel } from '/mnt/c/Users/nikit/beLive-bridge/board/CENTER-36-RESULT/sandbox/src/model.js';

const dump = JSON.parse(fs.readFileSync(
  '/home/nikit/projects/beLive/team-m/research/blocks-dump/metallica-i-disappear.json', 'utf8'));
const blocks = parseGeniusRaw(dump.geniusRaw);

/** Сырой LRC → строки, ПУСТЫЕ сохраняются. */
function parseKeepEmpty(raw) {
  const out = [];
  for (const line of raw.split('\n')) {
    const m = /^\[(\d{1,2}):(\d{2})\.(\d{2,3})\](.*)$/.exec(line.trim());
    if (!m) continue;
    const t = +m[1] * 60 + +m[2] + +m[3] / (m[3].length === 3 ? 1000 : 100);
    out.push({ t, text: m[4].trim() });
  }
  return out;
}

const all = parseKeepEmpty(dump.lrcRaw);
const empties = all.filter((l) => !l.text);
console.log('сырой LRC: строк', all.length, '| пустых', empties.length);
empties.forEach((l) => console.log(`  пустая: t=${l.t.toFixed(2)}`));

const noEmpty = all.filter((l) => l.text);
console.log('после парсера (как в проде): строк', noEmpty.length);

function show(title, lrc) {
  const res = mmodel(blocks, lrc);
  console.log(`\n── ${title} · lrcLines ${lrc.length} · cost ${res.cost === null ? 'null' : res.cost.toFixed(4)} ──`);
  if (res.failed) { console.log('  FAILED'); return; }
  blocks.forEach((b, i) => {
    const g = res.blocks[i];
    if (b.lines.length === 0) {
      console.log(`  ${b.label.padEnd(18)} пустой Genius → ${g ? 'СТРОКИ ' + g.startIdx + '..' + g.endIdx : 'пусто'}`);
      return;
    }
    if (!g) { console.log(`  ${b.label.padEnd(18)} NOT MAPPED`); return; }
    const first = lrc[g.startIdx];
    const last = lrc[g.endIdx];
    console.log(`  ${b.label.padEnd(18)} ${String(g.startIdx).padStart(3)}..${String(g.endIdx).padEnd(3)}` +
      ` t=${first.t.toFixed(1)}..${last.t.toFixed(1)} anchor=${containment(b.lines[0], first.text).toFixed(2)}` +
      ` | «${first.text.slice(0, 34)}»`);
  });
}

show('A · как в проде: пустые выброшены', noEmpty);
show('B · все пустые сохранены', all);

// C: только пустая строка перед Verse 3
const iChorusEnd = noEmpty.findIndex((l) => l.text.startsWith('Then it\'s time I disappear'));
const withOne = [...noEmpty.slice(0, iChorusEnd + 1), empties.find((l) => Math.abs(l.t - 120.66) < 1) ?? empties[1], ...noEmpty.slice(iChorusEnd + 1)];
show('C · сохранена только пустая перед Verse 3', withOne);
