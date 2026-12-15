import { chromium } from '@playwright/test';
const exe = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const b = await chromium.launch({ headless: true, executablePath: exe });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(6000);
const t = await p.evaluate(() => document.body.innerText);
console.log(JSON.stringify({
  roadmapF0: t.includes('Ф0 · Фиксация месяца'),
  assignment: t.includes('B08 · исследование месяца'),
  trackLoader: t.includes('MO-track-loader'),
  upload: t.includes('MO-upload'),
  stem: t.includes('MO-stem'),
  placeholder: t.includes('ОЖИДАНИЕ CEO'),
}));
await p.screenshot({ path: '/tmp/opencode/pulse-a2.png' });
await b.close();
