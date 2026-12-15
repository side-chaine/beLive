// Пич_Визуал — макет 50/50 на РЕАЛЬНОМ контуре BTH (окно 20..50 с из bth-contour-902.json).
// Полотно: «плато» на каждый озвученный фрагмент (медиана) + точки кадров позади.
// Рендер: playwright/chromium, 1920x872, dsf=2.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const DATA = JSON.parse(readFileSync(new URL('./pitch.json', import.meta.url), 'utf8'));
const W = 1920, H = 872;

const PANEL = { x: 980, y: 144, w: 920, h: 390 };
const [W0, W1] = DATA.window;

// шкала — по медианам фрагментов (не по сырым кадрам: там октавные артефакты)
const meds = DATA.segs.map((s) => {
  const v = s.map((p) => p[1]).sort((a, b) => a - b);
  return v[v.length >> 1];
}).sort((a, b) => a - b);
const q = (arr, p) => arr[Math.min(arr.length - 1, Math.floor(p * arr.length))];
const YMIN = q(meds, 0.05) - 250, YMAX = q(meds, 0.95) + 250;

const P = { x: 1034, y: 206, w: 846, h: 226 };
const x = (t) => P.x + ((t - W0) / (W1 - W0)) * P.w;
const y = (c) => P.y + ((YMAX - c) / (YMAX - YMIN)) * P.h;

const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const noteName = (cents) => {
  const m = Math.round(cents / 100);
  return NOTE[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
};

let grid = '';
for (let c = Math.ceil(YMIN / 600) * 600; c <= YMAX; c += 600) {
  const major = c % 1200 === 0;
  grid += `<line x1="${P.x}" x2="${P.x + P.w}" y1="${y(c).toFixed(1)}" y2="${y(c).toFixed(1)}" stroke="#ffffff" stroke-opacity="${major ? 0.13 : 0.05}"/>`;
  if (major) {
    grid += `<text x="${P.x - 10}" y="${(y(c) + 4.5).toFixed(1)}" text-anchor="end" fill="#ffffff" fill-opacity="0.40" font-size="13" font-family="ui-monospace,monospace">${noteName(c)}</text>`;
  }
}
let tgrid = '';
for (let t = W0; t <= W1; t += 5) {
  tgrid += `<line x1="${x(t).toFixed(1)}" x2="${x(t).toFixed(1)}" y1="${P.y}" y2="${P.y + P.h}" stroke="#ffffff" stroke-opacity="0.05"/>`;
  tgrid += `<text x="${x(t).toFixed(1)}" y="${P.y + P.h + 21}" text-anchor="middle" fill="#ffffff" fill-opacity="0.26" font-size="12.5" font-family="ui-monospace,monospace">${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}</text>`;
}

// швы
let seams = '';
const big = DATA.gaps.filter((g) => g[1] >= 0.4).sort((a, b) => b[1] - a[1]);
const labeled = new Set(big.slice(0, 2).map((g) => g[0]));
for (const [g0, glen] of DATA.gaps) {
  const gx = x(g0), gw = Math.max(2, x(g0 + glen) - gx);
  if (glen >= 0.35) {
    seams += `<rect x="${gx.toFixed(1)}" y="${P.y}" width="${gw.toFixed(1)}" height="${P.h}" fill="url(#hatch)"/>`;
  } else {
    seams += `<line x1="${gx.toFixed(1)}" x2="${gx.toFixed(1)}" y1="${P.y}" y2="${P.y + P.h}" stroke="#FF8C00" stroke-opacity="0.30" stroke-width="1" stroke-dasharray="2 3"/>`;
  }
  if (labeled.has(g0) && gw > 22) {
    seams += `<text x="${(gx + gw / 2).toFixed(1)}" y="${P.y + 15}" text-anchor="middle" fill="#FF8C00" fill-opacity="0.9" font-size="12" font-family="ui-sans-serif,system-ui">${glen.toFixed(2).replace('.', ',')} с</text>`;
    seams += `<text x="${(gx + gw / 2).toFixed(1)}" y="${P.y + 29}" text-anchor="middle" fill="#FF8C00" fill-opacity="0.5" font-size="10" font-family="ui-sans-serif,system-ui">эталона нет</text>`;
  }
}

// ВНУТРИ фрагмента: соединяем только «ядро» — кадры в пределах ±6 полутонов от медианы фрагмента.
// Кадры, которые расходятся с собственным фрагментом больше чем на 6 полутонов (октавные артефакты),
// линией НЕ соединяем — они остаются точками. Ничего не удаляем и не сглаживаем.
const CORE = 600;
let dots = '';
let core = '';
for (const s of DATA.segs) {
  const v = s.map((p) => p[1]).sort((a, b) => a - b);
  const med = v[v.length >> 1];
  let run = [];
  const flush = () => {
    if (run.length > 1) {
      core += `<polyline points="${run.map(([t, c]) => `${x(t).toFixed(1)},${y(c).toFixed(1)}`).join(' ')}"
        fill="none" stroke="#FFB020" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (run.length === 1) {
      dots += `<circle cx="${x(run[0][0]).toFixed(1)}" cy="${y(run[0][1]).toFixed(1)}" r="1.8" fill="#FFB020" fill-opacity="0.55"/>`;
    }
    run = [];
  };
  for (const [t, c] of s) {
    if (Math.abs(c - med) <= CORE) run.push([t, c]);
    else {
      flush();
      if (c >= YMIN - 80 && c <= YMAX + 80) {
        dots += `<circle cx="${x(t).toFixed(1)}" cy="${y(c).toFixed(1)}" r="1.7" fill="#FF8C00" fill-opacity="0.55"/>`;
      }
    }
  }
  flush();
}

// голос: то же ядро, смещённое вверх («тяни вверх»)
let rnd = 11;
const nx = () => ((rnd = (rnd * 1103515245 + 12345) % 2147483648) / 2147483648);
let voice = '';
for (const s of DATA.segs) {
  const v = s.map((p) => p[1]).sort((a, b) => a - b);
  const med = v[v.length >> 1];
  const off = 95 + 55 * Math.sin(s[0][0] * 0.6) + (nx() - 0.5) * 40;
  const pts = s.filter(([, c]) => Math.abs(c - med) <= CORE).map(([t, c]) => [t, c + off]);
  if (pts.length > 1) {
    voice += `<polyline points="${pts.map(([t, c]) => `${x(t).toFixed(1)},${y(c).toFixed(1)}`).join(' ')}"
      fill="none" stroke="#60A5FA" stroke-width="2.4" stroke-opacity="0.95" stroke-linecap="round"/>`;
  }
}
// в швах голос продолжается, эталона нет — blind
let blind = '';
for (const [g0, glen] of DATA.gaps) {
  for (let t = g0 + 0.08; t < g0 + glen - 0.03; t += 0.27) {
    const cv = (YMIN + YMAX) / 2 + 300 * Math.sin(t * 0.8) + (nx() - 0.5) * 160;
    blind += `<circle cx="${x(t).toFixed(1)}" cy="${y(cv).toFixed(1)}" r="1.9" fill="#60A5FA" fill-opacity="0.26"/>`;
  }
}

const T_NOW = 41.2;
const cx = x(T_NOW);
const cyV = y(5623 + 40);

const plotSvg = `
<svg viewBox="${PANEL.x} ${PANEL.y} ${PANEL.w} ${PANEL.h}" preserveAspectRatio="none"
     style="position:absolute;inset:0;width:100%;height:100%" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <pattern id="hatch" width="7" height="7" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="7" stroke="#FF8C00" stroke-opacity="0.10" stroke-width="2.5"/>
    </pattern>
    <clipPath id="plotclip"><rect x="${P.x}" y="${P.y - 2}" width="${P.w}" height="${P.h + 4}"/></clipPath>
  </defs>
  <rect x="${P.x - 38}" y="${P.y - 8}" width="${P.w + 46}" height="${P.h + 38}" rx="10"
        fill="#080a14" fill-opacity="0.55" stroke="#ffffff" stroke-opacity="0.06"/>
  ${grid}${tgrid}
  <g clip-path="url(#plotclip)">${seams}${blind}${dots}${core}${voice}</g>
  <line x1="${cx}" x2="${cx}" y1="${P.y - 2}" y2="${P.y + P.h}" stroke="#ffffff" stroke-opacity="0.45" stroke-width="1.4" stroke-dasharray="5 5"/>
  <circle cx="${cx}" cy="${cyV}" r="11" fill="#60A5FA" fill-opacity="0.18"/>
  <circle cx="${cx}" cy="${cyV}" r="4.6" fill="#ffffff" fill-opacity="0.95"/>
  <rect x="${cx - 26}" y="${P.y + P.h - 22}" width="52" height="17" rx="8" fill="#ffffff" fill-opacity="0.10"/>
  <text x="${cx}" y="${P.y + P.h - 10}" text-anchor="middle" fill="#ffffff" fill-opacity="0.85" font-size="10.5" font-family="ui-sans-serif,system-ui">сейчас</text>
</svg>`;

const ANNOT = [
  [P.x + 8, P.y + 40, P.x + 16, P.y + 58, 'линия = где прибор согласен сам с собой', 250],
  [x(28.35) + 4, P.y + 92, x(28.35) + 12, P.y + 112, 'шов 1,42 с: рвём, а не врём', 198],
  [x(33.8), y(6100), x(33.8) + 16, y(6100) - 24, 'точка = кадр вне медианы фрагмента', 226],
  [cx, cyV + 12, cx - 130, cyV + 52, 'курсор отстаёт на 116 мс', 170],
  [x(24.31), P.y + P.h - 28, x(24.31) + 20, P.y + P.h - 2, 'точки без линии = blind', 162],
  [x(46.4), y(5450), x(46.4) - 252, y(5450) - 18, '10,9 % пар кадров скачут на октаву:\nпоэтому кадровую линию не рисуем', 258],
];
const annoSvg = (on) =>
  !on ? '' : `<svg viewBox="${PANEL.x} ${PANEL.y} ${PANEL.w} ${PANEL.h}" preserveAspectRatio="none"
     style="position:absolute;inset:0;width:100%;height:100%" xmlns="http://www.w3.org/2000/svg">
  ${ANNOT.map(([ax, ay, tx, ty, text, aw]) => {
    const lines = text.split('\n');
    return `<line x1="${ax}" y1="${ay}" x2="${tx}" y2="${ty}" stroke="#22D3EE" stroke-opacity="0.5" stroke-dasharray="3 3"/>
      <rect x="${tx}" y="${ty - 12}" width="${aw}" height="${12 + lines.length * 14}" rx="5" fill="#07080f" fill-opacity="0.92" stroke="#22D3EE" stroke-opacity="0.3"/>
      ${lines.map((l, i) => `<text x="${tx + 7}" y="${ty + 1 + i * 14}" fill="#7DE3F4" font-size="11.5" font-family="ui-sans-serif,system-ui">${l}</text>`).join('')}`;
  }).join('')}
  </svg>`;

const html = (annot) => `<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:${W}px;height:${H}px;overflow:hidden;background:#05060b;color:#fff;
    font-family:'Segoe UI',system-ui,-apple-system,'DejaVu Sans',sans-serif;-webkit-font-smoothing:antialiased}
  .bg{position:absolute;inset:0;background:
      radial-gradient(90% 70% at 88% 62%, rgba(120,80,40,.20), transparent 60%),
      radial-gradient(70% 60% at 18% 40%, rgba(120,90,30,.14), transparent 65%),
      linear-gradient(180deg,#07080f 0%,#0a0b12 55%,#05060b 100%)}
  .bgphoto{position:absolute;inset:0;opacity:.26;background:
      radial-gradient(45% 55% at 74% 56%, rgba(255,255,255,.07), transparent 70%),
      repeating-linear-gradient(101deg, transparent 0 46px, rgba(255,255,255,.03) 46px 49px, transparent 49px 96px)}
  .stage{position:relative;width:${W}px;height:${H}px}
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
  .phead{position:absolute;left:0;right:0;top:0;height:48px;display:flex;align-items:center;gap:12px;padding:0 18px;z-index:2}
  .ptitle{font-size:15px;font-weight:700}
  .badge{font-size:11px;padding:4px 10px;border-radius:999px;border:1px solid rgba(96,165,250,.55);
    color:#93C5FD;background:rgba(96,165,250,.12)}
  .legend{margin-left:auto;display:flex;gap:13px;align-items:center;font-size:11.5px;color:rgba(255,255,255,.50)}
  .lg{display:flex;align-items:center;gap:6px}
  .sw{width:16px;height:4px;border-radius:2px}
  .sw.h{width:12px;height:12px;background:repeating-linear-gradient(45deg,rgba(255,140,0,.55) 0 2px,transparent 2px 5px);border-radius:2px}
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
  .zoom{position:absolute;left:16px;right:170px;bottom:10px;height:3px;border-radius:2px;background:rgba(255,255,255,.10)}
  .zoom i{position:absolute;left:0;top:0;bottom:0;width:22%;border-radius:2px;background:#FF8C00}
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
          <div class="legend">
            <div class="lg"><span class="sw" style="background:#FF8C00"></span>эталон</div>
            <div class="lg"><span class="sw" style="background:#60A5FA"></span>твой голос</div>
            <div class="lg"><span class="sw h"></span>не сужу</div>
          </div>
        </div>
        ${plotSvg}
        ${annoSvg(annot)}
        <div class="billy">
          <div class="face">◕‿◕</div>
          <div class="bsay">На <i>«wanna»</i> чуть выше — тяни вверх. Дальше по фразе ровно.</div>
        </div>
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
  <div class="zoom"><i></i></div>
  <div class="time">0:45 / 6:36</div>
</div></body></html>`;

const outDir = resolve(process.argv[2] || '.');
const dsf = Number(process.argv[3] || 2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf });
for (const [name, annot] of [['pitch-viz-mockup-B-clean.png', false], ['pitch-viz-mockup-B-annot.png', true]]) {
  const base = `${outDir}/${name.replace('.png', '')}`;
  writeFileSync(base + '.html', html(annot));
  await page.goto('file://' + base + '.html');
  await page.waitForTimeout(250);
  await page.screenshot({ path: base + '.png' });
  console.log('render:', base + '.png');
}
await browser.close();
