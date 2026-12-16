// 006 · PHASE 3a D1 · NEW producer capture script (successful run 2026-12-16 ~12:33 MSK)
// Executed via Playwright MCP browser_run_code_unsafe(code) against the persistent Chromium page context.
// Steps: (1) upload .playwright-mcp/uploads/Metallica - The Unforgiven II.zip -> TextAppDB_DEV.tracks in SAME context
//        (2) new page + CDP Debugger breakpoints B0..B3 before navigation to /beLive/?rehearseTrack=<newTrackId>
//        (3) save raw dumps through local save server http://127.0.0.1:3992/save?name=<file> into ./raw/
//        (4) save capture-run.json (hits, real callFrameId/breakpointId, cdp metadata, served SHAs, track/pcm info)
// This file is the exact code passed to browser_run_code_unsafe in the successful run.
async (page) => {
  const log = []; const t0 = Date.now(); const ts = () => ((Date.now() - t0) / 1000).toFixed(1) + 's';
  const SAVE = 'http://127.0.0.1:3992/save?name=';
  const save = async (name, body) => { try { const r = await fetch(SAVE + encodeURIComponent(name), { method: 'POST', body: String(body) }); log.push(['save', name, String(body).length, r.status, ts()]); } catch (e) { log.push(['saveErr', name, String(e).slice(0,120)]); } };
  const ctx = page.context();
  await ctx.grantPermissions(['microphone'], { origin: 'http://localhost:3000' }).catch(() => {});
  let trackId = null, vocalsInfo = null, uplog = [];
  const up = await ctx.newPage();
  up.on('dialog', (d) => { d.accept().catch(() => {}); });
  up.on('console', (m) => { const t = m.text(); if (/zip|ZIP|saved|error|Error|Upload/i.test(t)) uplog.push(t.slice(0, 120)); });
  try {
    await up.goto('http://localhost:3000/beLive/', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await up.waitForTimeout(9000);
    await up.evaluate(() => { const b = Array.from(document.querySelectorAll('button')).find(x => /Пропустить/i.test(x.innerText || '')); if (b) b.click(); });
    await up.waitForTimeout(1500);
    const cat = up.getByRole('button', { name: /^Catalog$/i });
    if (await cat.count() > 0) { await cat.first().click(); await up.waitForTimeout(1500); }
    const input = up.locator('input[accept=".zip,audio/*"]').first();
    if (await input.count() > 0) await input.setInputFiles('/home/nikit/projects/beLive/.playwright-mcp/uploads/Metallica - The Unforgiven II.zip');
    for (let k = 0; k < 40; k++) {
      await up.waitForTimeout(1200);
      const keys = await up.evaluate(async () => { const db = await new Promise(res => { const r = indexedDB.open('TextAppDB_DEV'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); }); if (!db) return []; try { const tx = db.transaction('tracks', 'readonly'); const st = tx.objectStore('tracks'); const ks = await new Promise(res => { const r = st.getAllKeys(); r.onsuccess = () => res(r.result); r.onerror = () => res([]); }); db.close(); return ks; } catch (e) { db.close(); return []; } });
      if (keys && keys.length) { trackId = keys[keys.length - 1]; break; }
    }
    if (trackId) vocalsInfo = await up.evaluate(async (tid) => { const db = await new Promise(res => { const r = indexedDB.open('TextAppDB_DEV'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); }); if (!db) return null; try { const tx = db.transaction('tracks', 'readonly'); const st = tx.objectStore('tracks'); const t = await new Promise(res => { const r = st.get(tid); r.onsuccess = () => res(r.result); r.onerror = () => res(null); }); if (!t) return null; const b = t.vocalsData; const ab = b instanceof ArrayBuffer ? b : b && b.buffer ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : null; const h = ab ? await crypto.subtle.digest('SHA-256', ab) : null; db.close(); return { id: t.id, title: t.title, vocalsLen: ab ? ab.byteLength : null, vocalsSha256: h ? Array.from(new Uint8Array(h)).map(x => x.toString(16).padStart(2, '0')).join('') : null }; } catch (e) { db.close(); return null; } }, trackId).catch(() => null);
  } catch (e) { log.push(['uploadErr', String(e).slice(0, 200)]); }
  log.push(['uploadDone', trackId, ts()]);
  try { await up.close(); } catch (e) {}
  if (!trackId) return { result: 'no-track', log, uplog };

  const np = await ctx.newPage();
  const cons = [];
  np.on('console', (m) => { const t = m.text(); if (/pviz|bridge|mic|V3|dev-rehearsal|offline|Error|error/i.test(t)) { cons.push(t.slice(0, 120)); if (cons.length > 25) cons.shift(); } });
  np.on('dialog', (d) => { d.accept().catch(() => {}); });
  const cdp = await ctx.newCDPSession(np);
  await cdp.send('Debugger.enable');
  const scriptUrls = {};
  cdp.on('Debugger.scriptParsed', (e) => { if (e && e.scriptId) scriptUrls[e.scriptId] = e.url; });
  const bps = {}; const bpDetails = {}; const hits = []; const captured = {};
  let resolveDone; const doneP = new Promise((res) => { resolveDone = res; });
  const addBp = async (tag, urlRegex, lineNumber, condition) => { const res = await cdp.send('Debugger.setBreakpointByUrl', { urlRegex, lineNumber, columnNumber: 0, condition }); bps[res.breakpointId] = tag; bpDetails[res.breakpointId] = { tag, breakpointId: res.breakpointId, urlRegex, lineNumber, lineNumberServed: lineNumber + 1, condition, locations: res.locations || [], resolvedLocations: [] }; log.push(['bp', tag, res.breakpointId, ts()]); };
  cdp.on('Debugger.breakpointResolved', (e) => { const d = bpDetails[e.breakpointId]; if (d) d.resolvedLocations.push(e.location); });
  await addBp('B0', '.*upcoming-notes\\.ts.*', 396, 'opts && opts.chunkSec===0.25');
  await addBp('B1', '.*useLivePitchFeed\\.ts.*', 25, 'rows && rows.length>10000');
  await addBp('B2', '.*reference-line-feed\\.ts.*', 99, 'sr===1000 && frames.length>10000');
  await addBp('B3', '.*useLivePitchFeed\\.ts.*', 368, 'baseSr===1000 && base && base.length>10000');
  const evaluate = async (frameId, expression) => { const r = await cdp.send('Debugger.evaluateOnCallFrame', { callFrameId: frameId, expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('evalExc ' + JSON.stringify(r.exceptionDetails).slice(0, 240)); return r.result && r.result.value; };
  let chain = Promise.resolve();
  const finishIfReady = () => { if (captured.B0 && captured.B1 && captured.B2 && captured.B3) resolveDone('ok'); };
  const handlePause = async (params) => {
    const ids = params.hitBreakpoints || [];
    const tags = ids.map((id) => bps[id]).filter(Boolean);
    const tag = tags[0] || 'UNKNOWN';
    const top = params.callFrames && params.callFrames[0];
    const callerFrame = (params.callFrames || []).find((f) => /analyzeVocalsFrames/.test(f.functionName || '')) || (params.callFrames || [])[1] || null;
    const loc = top && top.location || {};
    const hitBreakpointId = ids.find((id) => bps[id] === tag) || ids[0] || null;
    const servedUrl = (top && top.url) || (loc.scriptId ? scriptUrls[loc.scriptId] : null) || null;
    const bp = hitBreakpointId ? bpDetails[hitBreakpointId] : null;
    log.push(['pause', tag, loc.lineNumber, top && top.functionName, hitBreakpointId, ts()]);
    const rec = { hitId: tag, hitNumber: (hits.filter(h => h.hitId === tag).length + 1), breakpointId: hitBreakpointId, hitBreakpoints: ids.slice(), callFrameId: top && top.callFrameId || null, callerCallFrameId: callerFrame && callerFrame.callFrameId || null, url: servedUrl, servedUrl: servedUrl, line: bp ? bp.lineNumberServed : (loc.lineNumber != null ? loc.lineNumber + 1 : null), cdpPausedLineNumber: loc.lineNumber ?? null, pausedLineServed: loc.lineNumber != null ? loc.lineNumber + 1 : null, breakpointLineNumberCDP: bp ? bp.lineNumber : null, breakpointLineNumberServed: bp ? bp.lineNumberServed : null, columnNumber: loc.columnNumber ?? null, scriptId: loc.scriptId ?? null, functionName: top && top.functionName || null, caller: callerFrame && callerFrame.functionName || null, baseSr: null, shaC: null, shaL: null, sameCall: null, at: new Date().toISOString() };
    try {
      if (!captured[tag]) {
        if (tag === 'B0') {
          await save('B0-meta.json', await evaluate(top.callFrameId, 'JSON.stringify({opts: opts, sampleRate: sampleRate, pcmLen: pcm.length, byteOffset: pcm.byteOffset, byteLength: pcm.byteLength, fn: "frameStream"})'));
          const caller = (params.callFrames || []).find((f) => /analyzeVocalsFrames/.test(f.functionName || ''));
          if (caller) await save('B0-caller.json', await evaluate(caller.callFrameId, 'JSON.stringify({pcmLen: dec.pcm.length, decSr: dec.sampleRate, byteOffset: dec.pcm.byteOffset, byteLength: dec.pcm.byteLength, fn: "analyzeVocalsFrames"})'));
          let strictEq = null;
          try { const pcmObj = await cdp.send('Debugger.evaluateOnCallFrame', { callFrameId: top.callFrameId, expression: 'pcm', returnByValue: false }); const decObj = caller ? await cdp.send('Debugger.evaluateOnCallFrame', { callFrameId: caller.callFrameId, expression: 'dec.pcm', returnByValue: false }) : null; if (pcmObj.result && pcmObj.result.objectId && decObj && decObj.result && decObj.result.objectId) { const eq = await cdp.send('Runtime.callFunctionOn', { objectId: pcmObj.result.objectId, functionDeclaration: 'function(o){ return this === o; }', arguments: [{ objectId: decObj.result.objectId }], returnByValue: true }); strictEq = eq.result ? eq.result.value : null; } } catch (e) { log.push(['B0','strictEqErr',String(e).slice(0,120)]); }
          rec.strictEq = strictEq; await save('B0-f1.json', JSON.stringify({ strictEq, callerFrameFound: !!caller }));
        } else if (tag === 'B1') {
          await save('R.json', await evaluate(top.callFrameId, 'JSON.stringify(rows)'));
          await save('B1-meta.json', await evaluate(top.callFrameId, 'JSON.stringify({len: rows.length, first: rows[0] && rows[0].timeSec, last: rows[rows.length-1] && rows[rows.length-1].timeSec, keys: Object.keys(rows[0]||{})})'));
        } else if (tag === 'B2') {
          await save('B2-out.json', await evaluate(top.callFrameId, 'JSON.stringify(out)'));
          await save('B2-stats.json', await evaluate(top.callFrameId, 'JSON.stringify(stats)'));
          const b2m = await evaluate(top.callFrameId, 'JSON.stringify({sr: sr, framesLen: frames.length, outLen: out.length})'); await save('B2-meta.json', b2m); try { rec.baseSr = JSON.parse(b2m).sr; } catch (e) {}
        } else if (tag === 'B3') {
          await save('C.json', await evaluate(top.callFrameId, 'JSON.stringify(base)'));
          await save('L.json', await evaluate(top.callFrameId, 'JSON.stringify(line.frames)'));
          const b3m = await evaluate(top.callFrameId, 'JSON.stringify({baseLen: base.length, lineLen: line.frames.length, baseSr: baseSr, isOffline: base === _offlineFrames, stats: line.stats, offlineKey: _offlineKey})'); await save('B3-meta.json', b3m); try { const p = JSON.parse(b3m); rec.baseSr = p.baseSr; rec.sameCall = p.baseSr === 1000 && p.baseLen === p.lineLen; } catch (e) {}
        }
        captured[tag] = true;
      } else log.push(['dupPause', tag]);
    } catch (e) { log.push(['evalErr', tag, String(e).slice(0, 300)]); }
    hits.push(rec);
    for (const id of ids) { if (bps[id]) { try { await cdp.send('Debugger.removeBreakpoint', { breakpointId: id }); } catch (e) {} delete bps[id]; } }
    try { await cdp.send('Debugger.resume'); } catch (e) { log.push(['resumeErr', String(e)]); }
    finishIfReady();
  };
  cdp.on('Debugger.paused', (p) => { chain = chain.then(() => handlePause(p)).catch((e) => { log.push(['chainErr', String(e)]); cdp.send('Debugger.resume').catch(() => {}); }); });
  let ua = null, pageUrl = null, servedShas = null;
  try { await np.goto('http://localhost:3000/beLive/?rehearseTrack=' + trackId, { waitUntil: 'domcontentloaded', timeout: 30000 }); } catch (e) { log.push(['gotoErr', String(e)]); }
  await np.waitForTimeout(6000);
  try {
    const state = await np.evaluate(() => ({ welcome: /Welcome to/.test(document.body.innerText), play: Array.from(document.querySelectorAll('button')).some(b => /^(Play|▶|Играть)$/i.test((b.getAttribute('aria-label')||b.textContent||'').trim())) }));
    log.push(['pageState', JSON.stringify(state), ts()]);
    if (state.welcome) { const skip = np.getByRole('button', { name: /Пропустить/ }); if (await skip.count() > 0) { await skip.first().click(); await np.waitForTimeout(1500); } await np.evaluate(async (id) => { try { const idb = await import('/beLive/src/services/idb.service.ts'); const recs = await idb.getAllTracks(); const idx = recs.findIndex(r => String(r.id) === String(id)); if (idx >= 0) { const ta = await import('/beLive/src/services/track.actions.ts'); await ta.loadTrack(idx, { autoplay: false, openSyncEditor: false }); } if (typeof window.beLiveSwitchMode === 'function') window.beLiveSwitchMode('rehearsal'); } catch (e) {} }, trackId).catch(() => {}); await np.waitForTimeout(2000); }
    ua = await np.evaluate(() => navigator.userAgent); pageUrl = np.url();
    servedShas = await np.evaluate(async () => { const files = { 'useLivePitchFeed.ts': '/beLive/src/components/pitchviz/useLivePitchFeed.ts', 'reference-line-feed.ts': '/beLive/src/components/pitchviz/reference-line-feed.ts', 'upcoming-notes.ts': '/beLive/src/sandbox702/upcoming-notes.ts' }; const out = {}; for (const [k, u] of Object.entries(files)) { const buf = await (await fetch(u)).arrayBuffer(); const h = await crypto.subtle.digest('SHA-256', buf); out[k] = Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2, '0')).join(''); } return out; }).catch((e) => ({ err: String(e).slice(0, 200) }));
  } catch (e) { log.push(['metaErr', String(e)]); }
  await np.waitForTimeout(200);
  try { const clicked = await np.evaluate(() => { const bs = [...document.querySelectorAll('button')].filter((b) => /^(Play|▶|Играть)$/i.test((b.getAttribute('aria-label') || b.textContent || '').trim())); if (bs[0]) { bs[0].click(); return (bs[0].getAttribute('aria-label') || bs[0].textContent || '').trim(); } return null; }); log.push(['clickedPlay', String(clicked), ts()]); } catch (e) { log.push(['clickErr', String(e)]); }
  const result = await Promise.race([doneP, new Promise((r) => setTimeout(() => r('timeout'), 260000))]);
  log.push(['done', result, ts()]);
  try { await cdp.send('Debugger.resume'); } catch (e) {}
  try { await cdp.send('Debugger.disable'); } catch (e) {}
  let pcmInfo = null;
  try { pcmInfo = await np.evaluate(async () => { try { const up = await import('/beLive/src/sandbox702/upcoming-notes.ts'); const url = typeof up.getVocalsUrl === 'function' ? up.getVocalsUrl() : null; const dec = await up.decodeVocals(url, {}); if (!dec || !dec.pcm) return { url, err: 'no-dec' }; const pcm = dec.pcm; const view = new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength); const h = await crypto.subtle.digest('SHA-256', view); return { url, sampleRate: dec.sampleRate, pcmLen: pcm.length, byteOffset: pcm.byteOffset, byteLength: pcm.byteLength, pcmSha256: Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2, '0')).join('') }; } catch (e) { return { err: String(e).slice(0, 200) }; } }); } catch (e) { log.push(['pcmInfoErr', String(e)]); }
  const summary = { result, captured, hits, log, cons, uplog, ua, pageUrl, servedShas, trackId, vocalsInfo, pcmInfo, bpDetails, remainingBps: Object.values(bps), scriptUrls: Object.fromEntries(Object.entries(scriptUrls).filter(([k,v]) => /useLivePitchFeed|reference-line-feed|upcoming-notes/.test(String(v)))), startedAt: new Date(t0).toISOString(), endedAt: new Date().toISOString(), elapsedMs: Date.now() - t0 };
  await save('capture-run.json', JSON.stringify(summary, null, 1));
  await np.close().catch(() => {});
  return { result, captured, hits, log, uplog, cons: cons.slice(-5), servedShas, trackId, vocalsInfo, pcmInfo, bpDetails, elapsedMs: summary.elapsedMs };
}
