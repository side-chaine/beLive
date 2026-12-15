import fs from 'node:fs';
import { parseGeniusRaw, containment, wcontain } from '/mnt/c/Users/nikit/beLive-bridge/board/CENTER-36-RESULT/sandbox/src/parse.js';
import { mmodel, makeBlockCost, DEFAULTS } from '/mnt/c/Users/nikit/beLive-bridge/board/CENTER-36-RESULT/sandbox/src/model.js';

const dump = JSON.parse(fs.readFileSync(
  '/home/nikit/projects/beLive/team-m/research/blocks-dump/metallica-i-disappear.json','utf8'));
const blocks = parseGeniusRaw(dump.geniusRaw);
function parseKeepEmpty(raw){const o=[];for(const line of raw.split('\n')){const m=/^\[(\d{1,2}):(\d{2})\.(\d{2,3})\](.*)$/.exec(line.trim());if(!m)continue;o.push({t:+m[1]*60+ +m[2]+ +m[3]/(m[3].length===3?1000:100),text:m[4].trim()});}return o;}
const all=parseKeepEmpty(dump.lrcRaw);
const noEmpty=all.filter(l=>l.text);
const iInt=blocks.findIndex(b=>b.label==='Interlude');
const { blockCost } = makeBlockCost(blocks, all, DEFAULTS);
// в all: 23 = пустая 120.66, 24 = реальная 128.4
console.log('all[23] =', JSON.stringify(all[23]));
console.log('all[24] =', JSON.stringify(all[24]));
console.log('blockCost(Interlude, пустая 23..23) =', blockCost(iInt, 23, 23).toFixed(4));
console.log('blockCost(Interlude, реальная 24..24) =', blockCost(iInt, 24, 24).toFixed(4));
console.log('blockCost(Verse3, 25..33) =', blockCost(iInt+1, 25, 33).toFixed(4));
console.log('blockCost(Verse3, 24..33) =', blockCost(iInt+1, 24, 33).toFixed(4));
console.log('---');
console.log('вариант «Interlude на пустой строке»:', (blockCost(iInt,23,23)+blockCost(iInt+1,24,33)).toFixed(4));
console.log('вариант «Interlude на реальной»:      ', (blockCost(iInt,24,24)+blockCost(iInt+1,25,33)).toFixed(4));
console.log('---');
console.log('anchor Interlude vs пустая:', containment(blocks[iInt].lines[0], all[23].text).toFixed(3));
console.log('wcontain Interlude vs пустая:', wcontain(blocks[iInt].lines[0], all[23].text, null).toFixed(3));
console.log('anchor Interlude vs реальная:', containment(blocks[iInt].lines[0], all[24].text).toFixed(3));
