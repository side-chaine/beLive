async (page) => {
  const log = [];
  const t0 = Date.now();
  const ts = () => ((Date.now() - t0) / 1000).toFixed(1) + 's';
  const save = async (name, body) => {
    try {
      const r = await fetch('http://127.0.0.1:3987/save?name=' + encodeURIComponent(name), { method: 'POST', body: String(body) });
      log.push(['save', name, String(body).length, r.status, ts()]);
    } catch (e) { log.push(['saveErr', name, String(e)]); }
  };
  const ctx = page.context();
  await ctx.grantPermissions(['microphone'], { origin: 'http://localhost:3000' }).catch((e) => log.push(['permErr', String(e)]));
  // close other pages to reduce load
  for (const p of ctx.pages()) { if (p !== page) { await p.close().catch(() => {}); } }
  const np = await ctx.newPage();
  const cons = [];
  np.on('console', (m) => { const t = m.text(); if (/pviz|bridge|mic|V3|dev-rehearsal|offline|Error/i.test(t)) { cons.push(t.slice(0, 150)); if (cons.length > 25) cons.shift(); } });
  const cdp = await ctx.newCDPSession(np);
  await cdp.send('Debugger.enable');
  const bps = {};
  const captured = {};
  let resolveDone;
  const doneP = new Promise((res) => { resolveDone = res; });
  const addBp = async (tag, urlRegex, lineNumber, condition) => {
    const res = await cdp.send('Debugger.setBreakpointByUrl', { urlRegex, lineNumber, columnNumber: 0, condition });
    bps[res.breakpointId] = tag;
    log.push(['bp', tag, (res.locations || []).length, ts()]);
  };
  await addBp('B0', '.*upcoming-notes\\.ts.*', 396, 'opts && opts.chunkSec===0.25');
  await addBp('B1', '.*useLivePitchFeed\\.ts.*', 25, 'rows && rows.length>10000');
  await addBp('B2', '.*reference-line-feed\\.ts.*', 99, 'sr===1000 && frames.length>10000');
  await addBp('B3', '.*useLivePitchFeed\\.ts.*', 368, 'baseSr===1000 && base && base.length>10000');

  const evaluate = async (frameId, expression) => {
    const r = await cdp.send('Debugger.evaluateOnCallFrame', { callFrameId: frameId, expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) { throw new Error('evalExc ' + JSON.stringify(r.exceptionDetails).slice(0, 240)); }
    return r.result && r.result.value;
  };
  let chain = Promise.resolve();
  const finishIfReady = () => { if (captured.B0 && captured.B1 && captured.B3) { resolveDone('ok'); } };
  const handlePause = async (params) => {
    const ids = params.hitBreakpoints || [];
    const tags = ids.map((id) => bps[id]).filter(Boolean);
    const tag = tags[0] || 'UNKNOWN';
    const top = params.callFrames && params.callFrames[0];
    log.push(['pause', tag, top && top.location && top.location.lineNumber, top && top.functionName, ts()]);
    try {
      if (tag === 'B0') {
        await save('B0-meta.json', await evaluate(top.callFrameId, 'JSON.stringify({opts: opts, sampleRate: sampleRate, pcmLen: pcm.length, fn: "frameStream"})'));
        const caller = (params.callFrames || []).find((f) => /analyzeVocalsFrames/.test(f.functionName || ''));
        if (caller) {
          await save('B0-caller.json', await evaluate(caller.callFrameId, 'JSON.stringify({pcmLen: dec.pcm.length, decSr: dec.sampleRate, byteOffset: dec.pcm.byteOffset, byteLength: dec.pcm.byteLength, fn: "analyzeVocalsFrames"})'));
        } else { log.push(['B0', 'noCaller']); }
        captured.B0 = true;
      } else if (tag === 'B1') {
        await save('R.json', await evaluate(top.callFrameId, 'JSON.stringify(rows)'));
        await save('B1-meta.json', await evaluate(top.callFrameId, 'JSON.stringify({len: rows.length, first: rows[0] && rows[0].timeSec, last: rows[rows.length-1] && rows[rows.length-1].timeSec, keys: Object.keys(rows[0]||{})})'));
        captured.B1 = true;
      } else if (tag === 'B2') {
        await save('B2-out.json', await evaluate(top.callFrameId, 'JSON.stringify(out)'));
        await save('B2-stats.json', await evaluate(top.callFrameId, 'JSON.stringify(stats)'));
        captured.B2 = true;
      } else if (tag === 'B3') {
        await save('C.json', await evaluate(top.callFrameId, 'JSON.stringify(base)'));
        await save('L.json', await evaluate(top.callFrameId, 'JSON.stringify(line.frames)'));
        await save('B3-meta.json', await evaluate(top.callFrameId, 'JSON.stringify({baseLen: base.length, lineLen: line.frames.length, baseSr: baseSr, isOffline: base === _offlineFrames, stats: line.stats, offlineKey: _offlineKey})'));
        captured.B3 = true;
      } else {
        log.push(['unknownPause', JSON.stringify(params.hitBreakpoints || [])]);
      }
    } catch (e) { log.push(['evalErr', tag, String(e).slice(0, 320)]); }
    for (const id of ids) {
      if (bps[id]) { try { await cdp.send('Debugger.removeBreakpoint', { breakpointId: id }); } catch (e) {} delete bps[id]; }
    }
    try { await cdp.send('Debugger.resume'); } catch (e) { log.push(['resumeErr', String(e)]); }
    finishIfReady();
  };
  cdp.on('Debugger.paused', (p) => { chain = chain.then(() => handlePause(p)).catch((e) => { log.push(['chainErr', String(e)]); cdp.send('Debugger.resume').catch(() => {}); }); });

  try {
    await np.goto('http://localhost:3000/beLive/?rehearseTrack=1797320042798', { waitUntil: 'domcontentloaded', timeout: 30000 });
  } catch (e) { log.push(['gotoErr', String(e)]); }
  await np.waitForTimeout(8000);
  try {
    const clicked = await np.evaluate(() => {
      const bs = [...document.querySelectorAll('button')].filter((b) => {
        const t = (b.getAttribute('aria-label') || b.textContent || '').trim();
        return /^(Play|▶|Играть)$/i.test(t);
      });
      if (bs[0]) { bs[0].click(); return (bs[0].getAttribute('aria-label') || bs[0].textContent || '').trim(); }
      return null;
    });
    log.push(['clickedPlay', String(clicked), ts()]);
  } catch (e) { log.push(['clickErr', String(e)]); }
  const result = await Promise.race([doneP, new Promise((r) => setTimeout(() => r('timeout'), 110000))]);
  log.push(['done', result, ts()]);
  // make sure we're not left paused
  try { await cdp.send('Debugger.resume'); } catch (e) {}
  try { await cdp.send('Debugger.disable'); } catch (e) {}
  await np.close().catch(() => {});
  return { result, captured, remainingBps: Object.values(bps), log, cons };
}
