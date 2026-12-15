import { chromium } from '@playwright/test';
const exe = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const b = await chromium.launch({ headless: true, executablePath: exe });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded', timeout: 30000 });
await p.waitForTimeout(5000);
const txt = await p.evaluate(() => document.body.innerText);
console.log(JSON.stringify({
  dispatchCount: (txt.match(/PULSE_DISPATCH/g) || []).length,
  hasMirrorText: txt.includes('[mirror-ui-check]'),
  hasIdleWarn: txt.includes('сессия не активна — ответ может не прийти'),
  title: await p.title(),
}));
await p.screenshot({ path: '/tmp/opencode/pulse-clean.png' });
await b.close();
