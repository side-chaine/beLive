import fs from 'node:fs';
import { loadDump } from '/mnt/c/Users/nikit/beLive-bridge/board/CENTER-36-RESULT/sandbox/src/parse.js';
import { mmodel, makeBlockCost, DEFAULTS } from '/mnt/c/Users/nikit/beLive-bridge/board/CENTER-36-RESULT/sandbox/src/model.js';

const dump = loadDump(JSON.parse(fs.readFileSync(
  '/home/nikit/projects/beLive/team-m/research/blocks-dump/metallica-i-disappear.json','utf8')));

const full = mmodel(dump.geniusBlocks, dump.lrcLines);
const iInt = dump.geniusBlocks.findIndex(b => b.label === 'Interlude');
console.log('полный: cost', full.cost.toFixed(4), '| Interlude', full.blocks[iInt], '| Verse 3', full.blocks[iInt+1]);

// вариант: Interlude разрешено остаться пустым (блок выброшен из входа)
const cut = dump.geniusBlocks.filter((_, i) => i !== iInt);
const res = mmodel(cut, dump.lrcLines);
console.log('без Interlude: cost', res.cost.toFixed(4), '| Verse 3 (сдвиг индексов)', res.blocks[iInt]);
console.log('разница стоимости:', (res.cost - full.cost).toFixed(4));

// цена варианта «пустой блок по orphan»: |g| * orphan
const { blockCost } = makeBlockCost(dump.geniusBlocks, dump.lrcLines, DEFAULTS);
console.log('blockCost(Interlude, 22..22) =', blockCost(iInt, 22, 22).toFixed(4));
console.log('blockCost(Verse 3, 22..31) =', blockCost(iInt+1, 22, 31).toFixed(4),
            '| blockCost(Verse 3, 23..31) =', blockCost(iInt+1, 23, 31).toFixed(4));
console.log('dropG =', DEFAULTS.dropG, '| orphan =', DEFAULTS.orphan);
