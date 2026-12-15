import { chromium } from '@playwright/test';
const exe = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const b = await chromium.launch({ headless: true, executablePath: exe });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(4000);
const hits = await p.evaluate(() => Array.from(document.querySelectorAll('*'))
  .filter(el => el.children.length === 0 && (el.textContent || '').includes('PULSE_DISPATCH'))
  .map(el => ({ tag: el.tagName, cls: String(el.className).slice(0, 80), text: (el.textContent || '').slice(0, 120) })));
console.log(JSON.stringify(hits.slice(0, 10), null, 2));
await b.close();
