import fs from 'node:fs';
import path from 'node:path';
import { loadDump } from '/mnt/c/Users/nikit/beLive-bridge/board/CENTER-36-RESULT/sandbox/src/parse.js';
import { mmodel, validatePartition } from '/mnt/c/Users/nikit/beLive-bridge/board/CENTER-36-RESULT/sandbox/src/model.js';

const DIR = '/home/nikit/projects/beLive/team-m/research/blocks-dump';
const FILES = [
  'metallica-i-disappear.json',
  'metallica-the-unforgiven-ii.json',
  'mj-real.json',
  'runaway.json',
];

for (const f of FILES) {
  const dump = loadDump(JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')));
  const res = mmodel(dump.geniusBlocks, dump.lrcLines);
  const title = `${dump.track?.artist} — ${dump.track?.title}`;
  console.log(`\n── ${title} (${dump.goldStatus}) ──`);
  if (res.failed) { console.log('  MODEL FAILED'); continue; }
  const exp = dump.expectedBlocks ?? [];
  const problems = validatePartition(res.blocks, dump.geniusBlocks, dump.lrcLines.length);
  let exact = 0, withExp = 0;
  const hist = { '0': 0, '+1': 0, '-1': 0, other: 0 };
  dump.geniusBlocks.forEach((b, i) => {
    const got = res.blocks[i];
    const e = exp[i];
    const gotS = got ? `${got.startIdx}..${got.endIdx}` : '—';
    let mark = ' ', delta = '';
    if (e && e.startIdx != null) {
      withExp++;
      const ds = got ? got.startIdx - e.startIdx : null;
      const de = got ? got.endIdx - e.endIdx : null;
      if (got && ds === 0 && de === 0) { exact++; mark = '='; }
      else if (got) {
        delta = `${ds >= 0 ? '+' : ''}${ds}/${de >= 0 ? '+' : ''}${de}`;
        if (ds === 0) hist['0']++; else if (ds === 1) hist['+1']++; else if (ds === -1) hist['-1']++; else hist.other++;
      }
    }
    const expS = e && e.startIdx != null ? `${e.startIdx}..${e.endIdx}` : '—';
    console.log(`  ${String(b.label).padEnd(16)} genius ${String(b.lines.length).padStart(2)} | эталон ${expS.padEnd(10)} | модель ${gotS.padEnd(10)} ${mark} ${delta}`);
  });
  console.log(`  итог: ${exact}/${withExp} · cost=${res.cost === null ? 'null' : res.cost.toFixed(4)} · partition ${problems.length ? 'BROKEN: ' + problems.join('; ') : 'valid'}`);
  console.log(`  delta start: 0=${hist['0']} +1=${hist['+1']} -1=${hist['-1']} other=${hist.other}`);
  const empty = dump.geniusBlocks.map((b, i) => ({ b, i })).filter(({ b }) => b.lines.length === 0);
  if (empty.length) console.log('  пустые блоки: ' + empty.map(({ b, i }) => `${b.label}(${i})→${res.blocks[i] ? 'СТРОКИ!' : 'пусто'}`).join(' · '));
}
