import { chromium } from '@playwright/test';
const exe = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const b = await chromium.launch({ headless: true, executablePath: exe });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(5000);
const t = await p.evaluate(() => document.body.innerText);
console.log(JSON.stringify({
  hasSync: t.includes('Sync · связь'),
  hasCeo: t.includes('CEO · beLive'),
  hasDock: t.includes('003_Dock'),
  dispatch: (t.match(/PULSE_DISPATCH/g) || []).length,
}));
await p.screenshot({ path: '/tmp/opencode/pulse-staff.png' });
await b.close();
