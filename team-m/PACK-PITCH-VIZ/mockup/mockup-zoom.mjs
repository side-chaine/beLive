// Пич_Визуал — макет 50/50 с ЖИВЫМ зумом питча: слово / строка / блок.
// Остальное — статичный макет. Данные: реальный контур BTH + единицы по правилам 902.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const F = JSON.parse(readFileSync(new URL('./frames.json', import.meta.url), 'utf8'));
const U = JSON.parse(readFileSync(new URL('./units.json', import.meta.url), 'utf8'));
const FR = F.frames; // [t, cents| null, rms, conf]
const W = 1920, H = 872;
const PANEL = { x: 980, y: 144, w: 920, h: 390 };
const P = { x: 1034, y: 206, w: 846, h: 226 };
const T_NOW = 41.2;

const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const noteName = (c) => { const m = Math.round(c / 100); return NOTE[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); };

const win = (a, b) => FR.filter((f) => f[0] >= a && f[0] <= b);
const segsOf = (frames, gap = 0.150) => {
  const out = []; let cur = []; let last = null;
  for (const f of frames) {
    if (f[1] === null) continue;
    if (last !== null && f[0] - last > gap) { if (cur.length) out.push(cur); cur = []; }
    cur.push([f[0], f[1]]); last = f[0];
  }
  if (cur.length) out.push(cur);
  return out;
};
const med = (arr) => { const v = [...arr].sort((a, b) => a - b); return v[v.length >> 1]; };
const holesOf = (frames, gap = 0.150) => {
  const out = []; let s = null;
  for (const f of frames) {
    if (f[1] === null) { if (s === null) s = f[0]; }
    else if (s !== null) { if (f[0] - s > gap) out.push([s, f[0] - s]); s = null; }
  }
  return out;
};
// «ядро»: кадры в пределах ±6 полутонов от медианы своего фрагмента
const coreOf = (segs) => {
  const vals = []; const keep = [];
  for (const s of segs) {
    const m = med(s.map((p) => p[1]));
    for (const p of s) if (Math.abs(p[1] - m) <= 600) { vals.push(p[1]); keep.push(p); }
  }
  return { vals: vals.sort((a, b) => a - b), keep };
};
const qq = (v, q) => v[Math.min(v.length - 1, Math.floor(q * (v.length - 1)))];
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

// ── уровни ──
const line = U.lines.find(([a, b]) => T_NOW >= a && T_NOW <= b) || U.lines[0];
const lineIdx = U.lines.indexOf(line) + 1;
const block = U.blocks.find(([a, b]) => T_NOW >= a && T_NOW <= b) || U.blocks[0];
const blockIdx = U.blocks.indexOf(block) + 1;
const linesInBlock = U.lines.filter(([a, b]) => a >= block[0] - 0.01 && b <= block[1] + 0.01);
const phrasesInLine = U.phrases.filter(([a, b]) => a >= line[0] - 0.01 && b <= line[1] + 0.01);

const LEVELS = {
  word:  { t0: T_NOW - 0.75, t1: T_NOW + 0.75, unit: 'word' },
  line:  { t0: line[0] - 0.25, t1: line[1] + 0.25, unit: 'line' },
  block: { t0: block[0] - 0.4, t1: block[1] + 0.4, unit: 'block' },
};

function build(lvl) {
  const { t0, t1, unit } = LEVELS[lvl];
  const frames = win(t0, t1);
  const segs = segsOf(frames);
  const { vals } = coreOf(segs);
  const lo = vals.length ? qq(vals, 0.05) : 6000, hi = vals.length ? qq(vals, 0.95) : 7200;
  const YMIN = Math.min(lo, hi) - 200, YMAX = Math.max(lo, hi) + 200;
  const x = (t) => P.x + ((t - t0) / (t1 - t0)) * P.w;
  const y = (c) => P.y + ((YMAX - c) / (YMAX - YMIN)) * P.h;

  let grid = '';
  for (let c = Math.ceil(YMIN / 600) * 600; c <= YMAX; c += 600) {
    const major = c % 1200 === 0;
    grid += `<line x1="${P.x}" x2="${P.x + P.w}" y1="${y(c).toFixed(1)}" y2="${y(c).toFixed(1)}" stroke="#fff" stroke-opacity="${major ? 0.13 : 0.05}"/>`;
    if (major) grid += `<text x="${P.x - 10}" y="${(y(c) + 4.5).toFixed(1)}" text-anchor="end" fill="#fff" fill-opacity=".4" font-size="13" font-family="ui-monospace,monospace">${noteName(c)}</text>`;
  }
  let tgrid = '';
  const step = unit === 'word' ? 0.5 : unit === 'line' ? 1 : 5;
  for (let t = Math.ceil(t0 / step) * step; t <= t1; t += step) {
    tgrid += `<line x1="${x(t).toFixed(1)}" x2="${x(t).toFixed(1)}" y1="${P.y}" y2="${P.y + P.h}" stroke="#fff" stroke-opacity=".05"/>`;
    tgrid += `<text x="${x(t).toFixed(1)}" y="${P.y + P.h + 21}" text-anchor="middle" fill="#fff" fill-opacity=".26" font-size="12" font-family="ui-monospace,monospace">${unit === 'block' ? clock(t) : t.toFixed(unit === 'word' ? 1 : 0).replace('.', ',') + ' с'}</text>`;
  }

  const holes = holesOf(frames);
  let seams = '';
  let labelBudget = unit === 'block' ? 3 : 2;
  for (const [g0, glen] of holes) {
    const gx = x(g0), gw = Math.max(2, x(g0 + glen) - gx);
    if (glen >= 0.35) {
      seams += `<rect x="${gx.toFixed(1)}" y="${P.y}" width="${gw.toFixed(1)}" height="${P.h}" fill="url(#hatch)"/>`;
      if (glen >= (unit === 'block' ? 0.9 : 0.6) && gw > (unit === 'block' ? 34 : 24) && labelBudget-- > 0) {
        seams += `<text x="${(gx + gw / 2).toFixed(1)}" y="${P.y + 15}" text-anchor="middle" fill="#FF8C00" fill-opacity=".9" font-size="12" font-family="ui-sans-serif,system-ui">${glen.toFixed(2).replace('.', ',')} с</text>`;
        seams += `<text x="${(gx + gw / 2).toFixed(1)}" y="${P.y + 29}" text-anchor="middle" fill="#FF8C00" fill-opacity=".5" font-size="10" font-family="ui-sans-serif,system-ui">эталона нет</text>`;
      }
    } else {
      seams += `<line x1="${gx.toFixed(1)}" x2="${gx.toFixed(1)}" y1="${P.y}" y2="${P.y + P.h}" stroke="#FF8C00" stroke-opacity=".3" stroke-dasharray="2 3"/>`;
    }
  }

  let dots = '', core = '', voice = '';
  let rnd = 11;
  const nx = () => ((rnd = (rnd * 1103515245 + 12345) % 2147483648) / 2147483648);
  if (unit === 'word') {
    // слово: кадры как есть, соединены внутри фрагмента
    for (const s of segs) {
      for (const [t, c] of s) dots += `<circle cx="${x(t).toFixed(1)}" cy="${y(c).toFixed(1)}" r="2.4" fill="#FF8C00" fill-opacity=".5"/>`;
    }
    for (const s of segs) {
      const m = med(s.map((p) => p[1]));
      const keep = s.filter(([, c]) => Math.abs(c - m) <= 600);
      if (keep.length > 1) core += `<polyline points="${keep.map(([t, c]) => `${x(t).toFixed(1)},${y(c).toFixed(1)}`).join(' ')}" fill="none" stroke="#FFB020" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  } else if (unit === 'line') {
    // строка: плато по фрагментам (медиана) + бледные кадры
    for (const s of segs) for (const [t, c] of s) dots += `<circle cx="${x(t).toFixed(1)}" cy="${y(c).toFixed(1)}" r="1.5" fill="#FF8C00" fill-opacity=".2"/>`;
    for (const s of segs) {
      const m = med(s.map((p) => p[1]));
      const x0 = x(s[0][0]), x1 = x(s[s.length - 1][0]);
      core += `<rect x="${x0.toFixed(1)}" y="${(y(m) - 2.4).toFixed(1)}" width="${Math.max(3, x1 - x0).toFixed(1)}" height="4.8" rx="2.4" fill="#FF8C00"/>`;
    }
  } else {
    // блок: плато по строкам + точки медиан фрагментов (текстура, без спагетти)
    for (const s2 of segs) {
      const m = med(s2.map((p) => p[1]));
      dots += `<circle cx="${x((s2[0][0] + s2[s2.length - 1][0]) / 2).toFixed(1)}" cy="${y(m).toFixed(1)}" r="2" fill="#FF8C00" fill-opacity=".35"/>`;
    }
    for (const [a, b] of linesInBlock) {
      const flat = segsOf(win(a, b)).flat();
      if (!flat.length) continue;
      const m = med(flat.map((p) => p[1]));
      const x0 = x(a), x1 = x(b);
      core += `<rect x="${x0.toFixed(1)}" y="${(y(m) - 3).toFixed(1)}" width="${Math.max(4, x1 - x0).toFixed(1)}" height="6" rx="3" fill="#FF8C00" fill-opacity=".92"/>`;
      core += `<text x="${((x0 + x1) / 2).toFixed(1)}" y="${(y(m) - 9).toFixed(1)}" text-anchor="middle" fill="#FF8C00" fill-opacity=".55" font-size="10" font-family="ui-sans-serif,system-ui">${(b - a).toFixed(1).replace('.', ',')} с</text>`;
    }
  }

  // голос — та же единица, что и эталон на этом уровне
  if (unit === 'block') {
    for (const [a, b] of linesInBlock) {
      const flat = segsOf(win(a, b)).flat();
      if (!flat.length) continue;
      const m = med(flat.map((p) => p[1]));
      voice += `<rect x="${x(a).toFixed(1)}" y="${(y(m + 115) - 1.6).toFixed(1)}" width="${Math.max(4, x(b) - x(a)).toFixed(1)}" height="3.2" rx="1.6" fill="#60A5FA" fill-opacity=".9"/>`;
    }
  } else {
    for (const s of segs) {
      const m = med(s.map((p) => p[1]));
      const off = 95 + 55 * Math.sin(s[0][0] * 0.6) + (nx() - 0.5) * 40;
      const pts = s.filter(([, c]) => Math.abs(c - m) <= 600).map(([t, c]) => [t, c + off]);
      if (pts.length > 1) voice += `<polyline points="${pts.map(([t, c]) => `${x(t).toFixed(1)},${y(c).toFixed(1)}`).join(' ')}" fill="none" stroke="#60A5FA" stroke-width="${unit === 'word' ? 2.6 : 2.2}" stroke-opacity=".95" stroke-linecap="round"/>`;
    }
  }

  const cx = x(T_NOW);
  const near = segs.find((s) => s[0][0] <= T_NOW + 0.3 && s[s.length - 1][0] >= T_NOW - 0.3) || segs[0];
  const cyV = near ? y(med(near.map((p) => p[1])) + 120) : y((YMIN + YMAX) / 2);

  const svg = `<svg viewBox="${PANEL.x} ${PANEL.y} ${PANEL.w} ${PANEL.h}" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <pattern id="hatch" width="7" height="7" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="7" stroke="#FF8C00" stroke-opacity=".1" stroke-width="2.5"/>
    </pattern>
    <clipPath id="clip-${lvl}"><rect x="${P.x}" y="${P.y - 2}" width="${P.w}" height="${P.h + 4}"/></clipPath>
  </defs>
  <rect x="${P.x - 38}" y="${P.y - 8}" width="${P.w + 46}" height="${P.h + 38}" rx="10" fill="#080a14" fill-opacity=".55" stroke="#fff" stroke-opacity=".06"/>
  ${grid}${tgrid}
  <g clip-path="url(#clip-${lvl})">${seams}${dots}${core}${voice}</g>
  <line x1="${cx}" x2="${cx}" y1="${P.y - 2}" y2="${P.y + P.h}" stroke="#fff" stroke-opacity=".45" stroke-width="1.4" stroke-dasharray="5 5"/>
  <circle cx="${cx}" cy="${cyV}" r="11" fill="#60A5FA" fill-opacity=".18"/>
  <circle cx="${cx}" cy="${cyV}" r="4.6" fill="#fff" fill-opacity=".95"/>
  <rect x="${cx - 26}" y="${P.y + P.h - 22}" width="52" height="17" rx="8" fill="#fff" fill-opacity=".1"/>
  <text x="${cx}" y="${P.y + P.h - 10}" text-anchor="middle" fill="#fff" fill-opacity=".85" font-size="10.5" font-family="ui-sans-serif,system-ui">сейчас</text>
</svg>`;

  const meta = unit === 'word'
    ? `слово · фрагмент ${((segs[0] ? segs[0][segs[0].length - 1][0] - segs[0][0][0] : 0) * 1000).toFixed(0)} мс · ${T_NOW.toFixed(1).replace('.', ',')} с`
    : unit === 'line'
      ? `строка ${lineIdx} / 25 · ${(line[1] - line[0]).toFixed(1).replace('.', ',')} с · фраз ${phrasesInLine.length}`
      : `блок ${blockIdx} / 5 · ${(block[1] - block[0]).toFixed(1).replace('.', ',')} с · строк ${linesInBlock.length}`;
  const billy = unit === 'word'
    ? 'На <i>«wanna»</i> чуть выше — тяни вверх. Дальше по слову ровно.'
    : unit === 'line'
      ? 'Вторая половина строки ровно. Шов посередине — там эталона нет, по нему не сужу.'
      : `В блоке ${linesInBlock.length} строк, рвётся ${holes.filter((h) => h[1] >= 0.35).length} раза — по этим местам не сужу.`;
  return { svg, meta, billy, lvl };
}

const BUILT = { word: build('word'), line: build('line'), block: build('block') };

const CHIP = (l, label, on) =>
  `<button class="zchip${on ? ' on' : ''}" data-lvl="${l}">${label}</button>`;

const layer = (l) => `<div class="layer${l === 'line' ? ' active' : ''}" data-lvl="${l}">
  ${BUILT[l].svg}
  <div class="lmeta">${BUILT[l].meta}</div>
  <div class="billy"><div class="face">◕‿◕</div><div class="bsay">${BUILT[l].billy}</div></div>
</div>`;

const html = () => `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>beLive · питч-визуал 50/50 — макет</title><style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:100%;height:100%;overflow:hidden;background:#05060b;color:#fff;
    font-family:'Segoe UI',system-ui,-apple-system,'DejaVu Sans',sans-serif;-webkit-font-smoothing:antialiased;user-select:none}
  .bg{position:absolute;inset:0;background:
      radial-gradient(90% 70% at 88% 62%, rgba(120,80,40,.20), transparent 60%),
      radial-gradient(70% 60% at 18% 40%, rgba(120,90,30,.14), transparent 65%),
      linear-gradient(180deg,#07080f 0%,#0a0b12 55%,#05060b 100%)}
  .bgphoto{position:absolute;inset:0;opacity:.26;background:
      radial-gradient(45% 55% at 74% 56%, rgba(255,255,255,.07), transparent 70%),
      repeating-linear-gradient(101deg, transparent 0 46px, rgba(255,255,255,.03) 46px 49px, transparent 49px 96px)}
  .stage{position:absolute;left:50%;top:50%;width:${W}px;height:${H}px;transform:translate(-50%,-50%) scale(var(--s,1));transform-origin:center center}
  .top{position:absolute;left:0;right:0;top:0;height:56px;display:flex;align-items:center;gap:14px;
    padding:0 18px;border-bottom:1px solid rgba(255,255,255,.06);background:rgba(6,7,13,.72)}
  .logo{font-size:22px;font-weight:800;letter-spacing:-.02em}.logo b{color:#FF8C00}
  .track{display:flex;align-items:center;gap:9px;padding:6px 12px;border-radius:10px;
    border:1px solid rgba(255,140,0,.45);background:rgba(255,140,0,.10);font-size:13px}
  .cover{width:26px;height:26px;border-radius:5px;background:linear-gradient(135deg,#FF8C00,#7c3aed)}
  .modes{display:flex;gap:9px;margin-left:6px}
  .chip{padding:7px 18px;border-radius:999px;border:1px solid rgba(255,255,255,.14);font-size:13px;color:rgba(255,255,255,.72)}
  .chip.on{border-color:rgba(255,140,0,.55);color:#fff;background:rgba(255,140,0,.12)}
  .right{margin-left:auto;display:flex;align-items:center;gap:10px}
  .sq{width:30px;height:30px;border-radius:8px;border:1px solid rgba(255,255,255,.14);display:grid;place-items:center}
  .wagon{position:absolute;left:0;right:0;top:56px;height:66px;display:flex;gap:9px;align-items:center;padding:0 12px;overflow:hidden}
  .w{flex:0 0 auto;padding:9px 16px;border-radius:11px;border:1px solid rgba(255,255,255,.10);
    background:rgba(255,255,255,.045);font-size:13px;color:rgba(255,255,255,.80);display:flex;flex-direction:column;gap:3px;min-width:104px}
  .w small{font-size:10px;color:rgba(255,255,255,.42)}
  .w.on{border-color:rgba(74,222,128,.55);background:rgba(74,222,128,.16)}
  .main{position:absolute;left:0;right:0;top:122px;height:660px;display:flex}
  .half{width:960px;height:660px;position:relative}
  .glow{position:absolute;left:-40px;top:110px;width:900px;height:390px;filter:blur(70px);
    background:radial-gradient(60% 60% at 40% 45%, rgba(255,150,30,.30), transparent 70%),
               radial-gradient(50% 50% at 70% 70%, rgba(190,60,40,.20), transparent 70%)}
  .plate{position:absolute;left:40px;right:40px;top:24px;bottom:44px;border-radius:16px;
    background:rgba(0,0,0,.30);border:1px solid rgba(255,255,255,.07);backdrop-filter:blur(10px);
    display:flex;flex-direction:column;justify-content:center;gap:16px;padding:30px 44px}
  .meta{position:absolute;left:44px;top:34px;font-size:11.5px;letter-spacing:.06em;text-transform:uppercase;color:rgba(255,255,255,.42)}
  .lines-toggle{position:absolute;right:44px;top:30px;font-size:11px;padding:4px 9px;border-radius:7px;
    border:1px solid rgba(255,255,255,.16);color:rgba(255,255,255,.55)}
  .ln{font-size:31px;font-weight:600;color:rgba(122,199,122,.62);letter-spacing:-.01em}
  .ln.now{font-size:44px;font-weight:700;color:#fff;text-shadow:0 0 26px rgba(255,255,255,.16)}
  .ln.far{color:rgba(122,199,122,.34)}
  .word{padding:0 3px;border-radius:8px}
  .word.on{background:rgba(96,165,250,.18);box-shadow:0 0 0 2px rgba(96,165,250,.35) inset}
  .side-note{position:absolute;bottom:14px;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,140,0,.55)}

  .panel{position:absolute;left:20px;right:20px;top:22px;height:390px;border-radius:16px;
    background:rgba(10,12,22,.72);border:1px solid rgba(255,255,255,.09);backdrop-filter:blur(14px)}
  .phead{position:absolute;left:0;right:0;top:0;height:48px;display:flex;align-items:center;gap:12px;padding:0 18px;z-index:3}
  .ptitle{font-size:15px;font-weight:700}
  .badge{font-size:11px;padding:4px 10px;border-radius:999px;border:1px solid rgba(96,165,250,.55);
    color:#93C5FD;background:rgba(96,165,250,.12)}
  .zoom{display:flex;gap:6px;margin-left:6px}
  .zchip{cursor:pointer;font:inherit;font-size:12px;padding:5px 13px;border-radius:999px;
    border:1px solid rgba(255,255,255,.16);background:transparent;color:rgba(255,255,255,.6);transition:all .12s}
  .zchip:hover{border-color:rgba(255,140,0,.55);color:#fff}
  .zchip.on{border-color:rgba(255,140,0,.7);background:rgba(255,140,0,.16);color:#fff;font-weight:600}
  .legend{margin-left:auto;display:flex;gap:13px;align-items:center;font-size:11.5px;color:rgba(255,255,255,.50)}
  .lg{display:flex;align-items:center;gap:6px}
  .sw{width:16px;height:4px;border-radius:2px}
  .sw.h{width:12px;height:12px;background:repeating-linear-gradient(45deg,rgba(255,140,0,.55) 0 2px,transparent 2px 5px);border-radius:2px}

  .layer{position:absolute;inset:0;opacity:0;pointer-events:none;transition:opacity .14s}
  .layer.active{opacity:1}
  .lmeta{position:absolute;left:${P.x - 980}px;top:${P.y + P.h + 30 - 144}px;font-size:11px;
    letter-spacing:.06em;text-transform:uppercase;color:rgba(255,255,255,.42);z-index:2}
  .billy{position:absolute;left:16px;right:16px;bottom:12px;display:flex;align-items:center;gap:11px;
    padding:9px 13px;border-radius:12px;background:rgba(96,165,250,.10);border:1px solid rgba(96,165,250,.30);z-index:2}
  .face{width:24px;height:24px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#7ef0a8,#1f9d55);
    display:grid;place-items:center;font-size:10px;color:#06301a;font-weight:700;flex:0 0 auto}
  .bsay{font-size:14.5px;color:#E8F4FF}.bsay i{font-style:normal;color:#93C5FD;font-weight:700}

  .chat{position:absolute;left:20px;right:20px;top:428px;height:214px;border-radius:16px;
    background:rgba(10,12,22,.72);border:1px solid rgba(255,255,255,.09);backdrop-filter:blur(14px);
    display:flex;flex-direction:column;overflow:hidden}
  .chead{display:flex;align-items:center;gap:9px;padding:9px 14px;border-bottom:1px solid rgba(255,255,255,.07);flex:0 0 auto}
  .chead .nm{font-size:13.5px;font-weight:700}
  .aitag{font-size:9.5px;padding:2px 6px;border-radius:5px;background:#7c3aed;letter-spacing:.05em}
  .feed{flex:1;min-height:0;padding:9px 14px;display:flex;flex-direction:column;justify-content:flex-end;gap:7px;overflow:hidden}
  .msg{max-width:92%;font-size:12.5px;line-height:1.38;padding:7px 10px;border-radius:11px}
  .msg.b{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.06)}
  .msg.u{align-self:flex-end;background:rgba(96,165,250,.16);border:1px solid rgba(96,165,250,.25)}
  .quick{display:flex;gap:7px;padding:0 14px 7px;flex:0 0 auto}
  .q{font-size:11.5px;padding:5px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.14);color:rgba(255,255,255,.72)}
  .inp{display:flex;align-items:center;margin:0 12px 10px;padding:7px 11px;border-radius:11px;flex:0 0 auto;
    border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);font-size:12.5px;color:rgba(255,255,255,.40)}
  .send{margin-left:auto;color:#93C5FD}
  .deck{position:absolute;left:0;right:0;bottom:0;height:90px;border-top:1px solid rgba(255,255,255,.08);
    background:rgba(6,7,13,.94);display:flex;align-items:center;gap:12px;padding:0 16px 16px}
  .dchip{font-size:12px;color:rgba(255,255,255,.58)}
  .dchip.on{color:#fff;background:rgba(96,165,250,.18);padding:5px 12px;border-radius:7px}
  .wave{height:22px;border-radius:6px;flex:0 0 auto}
  .rec{width:11px;height:11px;border-radius:50%;background:#e74c3c;flex:0 0 auto}
  .play{width:42px;height:42px;border-radius:50%;border:2px solid rgba(255,140,0,.6);display:grid;place-items:center;font-size:15px;color:#FF8C00;flex:0 0 auto}
  .bpm{font-size:15px;font-weight:800;letter-spacing:.14em;color:#FFB020}
  .zoomline{position:absolute;left:16px;right:170px;bottom:10px;height:3px;border-radius:2px;background:rgba(255,255,255,.10)}
  .zoomline i{position:absolute;left:0;top:0;bottom:0;width:22%;border-radius:2px;background:#FF8C00}
  .time{position:absolute;right:16px;bottom:3px;font-size:11px;color:rgba(255,255,255,.45)}
  .split{position:absolute;left:958px;top:122px;width:3px;height:660px;
    background:linear-gradient(180deg,transparent,rgba(255,140,0,.30) 12%,rgba(255,140,0,.30) 88%,transparent)}
</style></head><body><div class="stage">
  <div class="bg"></div><div class="bgphoto"></div>
  <div class="top">
    <div class="logo">be<b>Live</b></div>
    <div class="track"><div class="cover"></div>Metallica - The Unfor…</div>
    <div class="modes"><div class="chip">Concert</div><div class="chip">Karaoke</div><div class="chip">bL</div>
      <div class="chip on">Rehearsal</div><div class="chip">Live</div></div>
    <div class="right"><div class="chip">◂ AI Coach</div><div class="chip">Catalog</div><div class="sq">≡</div></div>
  </div>
  <div class="wagon">
    <div class="w on">Verse 1<small>1 / 4</small></div><div class="w">Verse 2<small>0 / 4</small></div>
    <div class="w">Pre-Chorus<small>0 / 4</small></div><div class="w">Chorus 1<small>0 / 4</small></div>
    <div class="w">Verse 3<small>0 / 4</small></div><div class="w">Pre-Chorus<small>0 / 4</small></div>
    <div class="w">Chorus 2<small>0 / 4</small></div><div class="w">Solo<small>0 / 4</small></div>
    <div class="w">Bridge<small>0 / 4</small></div><div class="w">Chorus 3<small>0 / 4</small></div>
    <div class="w">Outro<small>0 / 4</small></div>
  </div>
  <div class="main">
    <div class="half">
      <div class="glow"></div>
      <div class="plate">
        <div class="meta">Verse 1 · 1/4 · фраза 3/8</div>
        <div class="lines-toggle">4→2</div>
        <div class="ln far">Lay beside me</div>
        <div class="ln">Tell me what they've done</div>
        <div class="ln now">Speak the words I <span class="word on">wanna</span> hear</div>
        <div class="ln far">To make my demons run</div>
      </div>
      <div class="side-note" style="left:44px">50 % · текст</div>
    </div>
    <div class="half">
      <div class="panel">
        <div class="phead">
          <div class="ptitle">Питч</div>
          <div class="badge">● сейчас пишу</div>
          <div class="zoom">
            ${CHIP('word', 'слово', false)}${CHIP('line', 'строка', true)}${CHIP('block', 'блок', false)}
          </div>
          <div class="legend">
            <div class="lg"><span class="sw" style="background:#FF8C00"></span>эталон</div>
            <div class="lg"><span class="sw" style="background:#60A5FA"></span>твой голос</div>
            <div class="lg"><span class="sw h"></span>не сужу</div>
          </div>
        </div>
        ${layer('word')}${layer('line')}${layer('block')}
      </div>
      <div class="chat">
        <div class="chead"><div class="face">◕‿◕</div><div class="nm">Билли</div><div class="aitag">AI</div></div>
        <div class="feed">
          <div class="msg b">Прошлая фраза: ниже на двух словах, выше на «wanna». Вход в припев — как надо.</div>
          <div class="msg u">Громче сделать?</div>
          <div class="msg b">Громкость не трогай. Здесь эталона нет полсекунды — по этому месту я не сужу, а на «wanna» тяни выше.</div>
        </div>
        <div class="quick"><div class="q">↻ Повторить фразу</div><div class="q">▶ Эталон</div><div class="q">→ Следующая строка</div></div>
        <div class="inp">Написать Билли…<div class="send">➤</div></div>
      </div>
      <div class="side-note" style="right:44px">50 % · питч + Билли</div>
    </div>
  </div>
  <div class="split"></div>
  <div class="deck">
    <div class="cover" style="width:30px;height:30px"></div>
    <div class="dchip">Studio</div><div class="dchip">Quest</div><div class="dchip">Show</div>
    <div class="dchip">Split</div><div class="dchip on">Styles</div><div class="dchip">Notes</div>
    <div class="rec"></div>
    <div class="wave" style="width:230px;background:linear-gradient(90deg,#e74c3c22,#e74c3c99,#e74c3c22)"></div>
    <div class="play">▶</div>
    <div class="wave" style="width:224px;background:linear-gradient(90deg,#3b82f622,#3b82f6aa,#3b82f622)"></div>
    <div class="bpm">B P M</div><div class="dchip">VMix OFF</div><div class="dchip">AF OFF</div>
    <div class="dchip" style="margin-left:auto">Sync</div><div class="dchip">⤢</div>
  </div>
  <div class="zoomline"><i></i></div>
  <div class="time">0:45 / 6:36</div>
</div>
<script>
  const fit = () => document.documentElement.style.setProperty('--s', String(Math.min(innerWidth / ${W}, innerHeight / ${H})));
  addEventListener('resize', fit); fit();
  // единственные живые кнопки макета — зум питча
  document.querySelectorAll('.zchip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lvl = btn.dataset.lvl;
      document.querySelectorAll('.zchip').forEach((b) => b.classList.toggle('on', b === btn));
      document.querySelectorAll('.layer').forEach((l) => l.classList.toggle('active', l.dataset.lvl === lvl));
    });
  });
</script>
</body></html>`;

const outDir = resolve(process.argv[2] || '.');
const dsf = Number(process.argv[3] || 2);
const file = `${outDir}/pitch-viz-mockup-zoom.html`;
writeFileSync(file, html());

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf });
await page.goto('file://' + file);
await page.waitForTimeout(300);
for (const lvl of ['word', 'line', 'block']) {
  await page.click(`.zchip[data-lvl="${lvl}"]`);
  await page.waitForTimeout(220);
  await page.screenshot({ path: `${outDir}/pitch-viz-zoom-${lvl}.png` });
  console.log('render:', `${outDir}/pitch-viz-zoom-${lvl}.png`);
}
await browser.close();
console.log('html:', file);
