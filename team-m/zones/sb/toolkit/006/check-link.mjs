import { chromium } from '@playwright/test';
const exe = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const b = await chromium.launch({ headless: true, executablePath: exe });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const errs = [];
p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
p.on('pageerror', e => errs.push('PAGEERROR ' + String(e).slice(0, 200)));
await p.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(7000);
const t = await p.evaluate(() => document.body.innerText);
console.log(JSON.stringify({
  noLink: t.includes('Связи с системой нет'),
  hasIdle: t.includes('003_Dock · idle'),
  hasLive: t.includes('003_Dock · live'),
  hasNoSession: t.includes('нет сессии'),
  errs: errs.slice(0, 5),
}));
await p.screenshot({ path: '/tmp/opencode/pulse-link.png' });
await b.close();
