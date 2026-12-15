// Chrome-runner snippet (006) — executed via Playwright MCP browser_run_code_unsafe(page.evaluate).
// Opened separate page http://localhost:3000/beLive/ ; dev server Vite serves /beLive/src/... modules.
// Result: exact parity R/C/L (ε=0) against golden excerpt (i_abs 9797..11061); writes 3 NDJSON excerpt layers.
async (page) => {
  const fs = await import('node:fs');
  const hash = async (s) => { const c = await import('node:crypto'); return c.createHash('sha256').update(s).digest('hex'); };
  const p2 = await page.context().newPage();
  await p2.goto('http://localhost:3000/beLive/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  const res = await p2.evaluate(async () => {
    const up = await import('/beLive/src/sandbox702/upcoming-notes.ts');
    const rl = await import('/beLive/src/components/pitchviz/reference-line-feed.ts');
    const buf = await (await fetch('/beLive/team-m/reports/phase3a-golden-2026-12-15/golden-04-offline-pcm.f32')).arrayBuffer();
    const pcm = new Float32Array(buf);
    const SR=48000, FS=2048, HOP=1024, I0=9797;
    const rows=[];
    for (let off=0; off+FS<=pcm.length; off+=HOP) {
      const d = up.detectFrameMidi(pcm.subarray(off, off+FS), SR, {chunkSec:0.25});
      const l = Math.round(off/HOP); const iAbs = I0 + l;
      rows.push({i:iAbs, timeSec:(iAbs*HOP + FS/2)/SR, midiF: d.midiF ?? null, midi: d.midi ?? null, rms: d.rms ?? null, depth:d.depth, amb:d.amb, octFlag: d.octFlag ?? null, octProven: d.octProven ?? null});
    }
    const cframes = rows.map(r => { const voiced = r.midi !== null; return { i:r.i, tContent: Math.round(r.timeSec*1000), f0Cents: voiced ? r.midi*100 : null, source: voiced ? 'ref' : 'none', unconfirmed:false, conf: voiced ? Math.max(0.05, Math.min(1, 1-r.depth)) : 0, depth:r.depth, rms:0, octUp:false, kStar:null, vetoReason: voiced ? null : 'no-ref', creak:false, residue:false, voiced }; });
    const lres = rl.applyReferenceLine(cframes.map(f=>({...f})), 1000, rl.LIVE_REFERENCE_OPTIONS);
    const lframes = lres.frames.map((f,idx)=>({ i:I0+idx, tContent:f.tContent, f0Cents:f.f0Cents, source:f.source, unconfirmed:f.unconfirmed, conf:f.conf, depth:f.depth, rms:f.rms, octUp:f.octUp, kStar:f.kStar, vetoReason:f.vetoReason, creak:f.creak, residue:f.residue, voiced:f.voiced }));
    const R_KEYS=['i','timeSec','midiF','midi','rms','depth','amb','octFlag','octProven'];
    const F_KEYS=['i','tContent','f0Cents','source','unconfirmed','conf','depth','rms','octUp','kStar','vetoReason','creak','residue','voiced'];
    const ser = (arr, keys) => arr.map(r => JSON.stringify(Object.fromEntries(keys.map(k=>[k, r[k] ?? null])))).join('\n')+'\n';
    return { R: ser(rows, R_KEYS), C: ser(cframes, F_KEYS), L: ser(lframes, F_KEYS), n: rows.length, ua: navigator.userAgent };
  });
  await p2.close();
  const out='/home/nikit/projects/beLive/team-m/reports/phase3a-runner-2026-12-15';
  fs.writeFileSync(`${out}/chrome-recomputed-layer-R-excerpt.ndjson`, res.R);
  fs.writeFileSync(`${out}/chrome-recomputed-layer-C-excerpt.ndjson`, res.C);
  fs.writeFileSync(`${out}/chrome-recomputed-layer-L-excerpt.ndjson`, res.L);
  return { ua: res.ua, n: res.n, sha: { R: await hash(res.R), C: await hash(res.C), L: await hash(res.L) } };
}
