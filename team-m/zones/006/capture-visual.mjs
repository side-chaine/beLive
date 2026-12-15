// P1 Visual capture — Playwright over CDP.
// Usage: node team-m/zones/006/capture-visual.mjs
// Captures 1672×941 (reference), 1440×900, 1280×800.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('team-m/zones/006/artifacts');
const REF = JSON.parse(fs.readFileSync('team-m/zones/006/reference/visual-reference.json', 'utf8'));
const URL = process.env.PULSE_URL || 'http://localhost:5173';
const VIEWPORTS = [
  { w: REF.canvas.width, h: REF.canvas.height, checkTarget: true },
  { w: 1440, h: 900, checkTarget: false },
  { w: 1280, h: 800, checkTarget: false },
];
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
const ctx = browser.contexts()[0];
const page = await ctx.newPage();
const consoleErrors = [];
const pageErrors = [];
let axTree = null;
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
page.on('pageerror', (e) => pageErrors.push(e.message));

async function measure() {
  return page.evaluate(() => {
    const box = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return {
        x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
        bg: s.backgroundColor, border: s.borderColor, radius: s.borderRadius,
        font: s.fontFamily, size: s.fontSize, weight: s.fontWeight, color: s.color,
        padding: s.padding,
      };
    };
    const textStyle = (el) => {
      const s = getComputedStyle(el);
      return {
        text: (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 80),
        font: s.fontFamily, size: s.fontSize, weight: s.fontWeight,
        lineHeight: s.lineHeight, letterSpacing: s.letterSpacing, color: s.color,
        tag: el.tagName.toLowerCase(), cls: String(el.className || '').slice(0, 80),
      };
    };
    const rgb = (value) => {
      const m = String(value || '').match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
      return m ? { r: +m[1], g: +m[2], b: +m[3], a: m[4] == null ? 1 : +m[4] } : null;
    };
    const lum = (c) => {
      const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
    };
    const contrast = (fg, bg) => {
      if (!fg || !bg) return null;
      const L1 = lum(fg), L2 = lum(bg);
      return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    };
    const bgOf = (el) => {
      let n = el;
      while (n && n !== document.documentElement) {
        const c = rgb(getComputedStyle(n).backgroundColor);
        if (c && c.a > 0.5) return c;
        n = n.parentElement;
      }
      return { r: 5, g: 13, b: 22, a: 1 };
    };
    const skin = document.querySelector('.pulse-skin');
    const cs = skin ? getComputedStyle(skin) : null;
    const headings = Array.from(document.querySelectorAll('h1,h2,h3')).slice(0, 20).map(textStyle);
    const labels = Array.from(document.querySelectorAll('.an-gtitle,.an-agent,.an-status,.an-task,.brick,button'))
      .filter((e) => (e.innerText || '').trim())
      .slice(0, 30).map(textStyle);
    const focusables = Array.from(document.querySelectorAll('a,button,input,textarea,select,[tabindex]'))
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && !e.hasAttribute('disabled');
      })
      .slice(0, 40)
      .map((e) => ({
        tag: e.tagName.toLowerCase(),
        text: (e.innerText || e.getAttribute('aria-label') || e.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ').slice(0, 60),
        tabindex: e.getAttribute('tabindex'),
      }));
    const lowContrast = Array.from(document.querySelectorAll('span,p,div,button,a,strong,b'))
      .filter((e) => {
        const r = e.getBoundingClientRect();
        const text = (e.innerText || '').trim();
        return r.width > 0 && r.height > 0 && text.length > 0 && e.children.length === 0
          && !e.closest('[aria-hidden="true"]');
      })
      .map((e) => {
        const s = getComputedStyle(e);
        const cr = contrast(rgb(s.color), bgOf(e));
        return cr == null ? null : {
          text: (e.innerText || '').trim().slice(0, 50),
          color: s.color, size: s.fontSize, weight: s.fontWeight,
          contrast: Math.round(cr * 100) / 100,
        };
      })
      .filter(Boolean)
      .filter((x) => x.contrast < 4.5)
      .sort((a, b) => a.contrast - b.contrast)
      .slice(0, 15);

    return {
      url: location.href,
      title: document.title,
      viewport: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio },
      overflow: { doc: document.documentElement.scrollWidth, body: document.body.scrollWidth, inner: innerWidth },
      boxes: {
        shell: box('[data-visual="shell"]'),
        topbar: box('[data-visual="topbar"]'),
        roadmap: box('[data-visual="roadmap"]'),
        left: box('[data-visual="left"]'),
        stage: box('[data-visual="stage"]'),
        right: box('[data-visual="right"], [data-visual="right-full"]'),
        group: box('[data-visual="active-group"], [data-visual="contact-group"]'),
        row: box('[data-visual="active-row"], [data-visual="row"]'),
        staffRow: box('[data-visual="staff-row"]'),
        taskCard: box('[data-visual="task-card"]'),
        stepCard: box('[data-visual="step-card"]'),
        statusStrip: box('[data-visual="status-strip"]'),
        statusRow: box('[data-visual="status-row"]'),
        primaryButton: box('[data-visual="primary-button"]'),
        brick: box('[data-visual="brick"]'),
        lamp: box('.an-lamp'),
        sigil: box('.an-sigil'),
      },
      typography: { headings, labels },
      focusables,
      lowContrast,
      a11y: {
        focusableCount: focusables.length,
        ariaLabelCount: document.querySelectorAll('[aria-label]').length,
        roleCount: document.querySelectorAll('[role]').length,
        headingCount: document.querySelectorAll('h1,h2,h3,h4,h5,h6').length,
        imagesWithoutAlt: Array.from(document.images).filter((i) => !i.hasAttribute('alt')).length,
      },
      tokens: cs ? {
        bg: cs.getPropertyValue('--bg').trim(), bg2: cs.getPropertyValue('--bg2').trim(),
        panel: cs.getPropertyValue('--panel').trim(), panel2: cs.getPropertyValue('--panel2').trim(),
        ink: cs.getPropertyValue('--ink').trim(), mut: cs.getPropertyValue('--mut').trim(),
        dim: cs.getPropertyValue('--dim').trim(), acc: cs.getPropertyValue('--acc').trim(),
        line: cs.getPropertyValue('--line').trim(), gold: cs.getPropertyValue('--gold').trim(),
        red: cs.getPropertyValue('--red').trim(), font: cs.getPropertyValue('--font').trim(),
      } : null,
      bodyText: document.body.innerText.slice(0, 1200),
    };
  });
}

const matrix = [];
await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 30_000 });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(3000);
// P18: full accessibility tree via CDP (Playwright accessibility.snapshot may be null)
try {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Accessibility.enable')
  const tree = await cdp.send('Accessibility.getFullAXTree')
  const roles = {}
  for (const n of tree.nodes || []) {
    const r = n.role?.value || 'unknown'
    roles[r] = (roles[r] || 0) + 1
  }
  axTree = { nodes: (tree.nodes || []).length, roles }
} catch { axTree = null }
// P17: keyboard-only focus order sample (first 12 stops)
const focusOrder = [];
try {
  await page.locator('body').click({ position: { x: 4, y: 4 } });
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    focusOrder.push(await page.evaluate(() => {
      const e = document.activeElement;
      if (!e) return null;
      return { tag: e.tagName.toLowerCase(), text: (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 60) };
    }));
  }
} catch { /* focus order is best-effort */ }
for (const vp of VIEWPORTS) {
  await page.setViewportSize({ width: vp.w, height: vp.h });
  await page.waitForTimeout(1500);
  const data = await measure();
  let a11y = null;
  try { a11y = await page.accessibility.snapshot({ interestingOnly: true }); } catch { a11y = null; }
  const shot = path.join(OUT, `current-${vp.w}x${vp.h}.png`);
  const captured = path.join(OUT, `capture-${vp.w}x${vp.h}.json`);
  await page.screenshot({ path: shot });
  const checks = vp.checkTarget ? [
    ['left.width', data.boxes.left?.w, REF.layout.left, 2],
    ['right.width', data.boxes.right?.w, REF.layout.right, 2],
    ['stage.width', data.boxes.stage?.w, REF.layout.center, 2],
    ['topbar.height', data.boxes.topbar?.h, REF.layout.header, 2],
    ['roadmap.height', data.boxes.roadmap?.h, REF.layout.roadmapHeight, 4],
  ] : [];
  const diffs = checks.filter(([, got, want, tol]) => got == null || Math.abs(got - want) > tol);
  const result = {
    capturedAt: new Date().toISOString(), url: URL, viewport: vp,
    reference: vp.checkTarget ? REF : null, measured: data,
    checks: checks.map(([name, got, want, tol]) => ({ name, got, want, tol, ok: got != null && Math.abs(got - want) <= tol })),
    diffs, a11y: a11y ? { role: a11y.role, name: a11y.name, children: a11y.children?.length ?? 0 } : null,
    consoleErrors, pageErrors, focusOrder, axTree,
    states: { captured: ['default'], notCaptured: ['free', 'working', 'waiting', 'blocked', 'report-ready', 'error', 'empty'] },
  };
  fs.writeFileSync(captured, JSON.stringify(result, null, 2));
  matrix.push({ viewport: `${vp.w}x${vp.h}`, shot, captured, checks: result.checks, diffs, overflow: data.overflow, lowContrast: data.lowContrast.length });
}
fs.writeFileSync(path.join(OUT, 'capture-matrix.json'), JSON.stringify({ reference: REF, matrix, consoleErrors, pageErrors }, null, 2));
console.log(JSON.stringify({ matrix, consoleErrors: consoleErrors.length, pageErrors: pageErrors.length }, null, 2));
await page.close();
await browser.close();
