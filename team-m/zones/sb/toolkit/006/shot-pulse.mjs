import { chromium } from '@playwright/test';

const exe = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const browser = await chromium.launch({ headless: true, executablePath: exe });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = [];
page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
page.on('pageerror', e => errs.push('PAGEERROR: ' + String(e).slice(0, 200)));

await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(e => errs.push('GOTO: ' + e.message));
await page.waitForTimeout(4000);
await page.screenshot({ path: '/tmp/opencode/pulse-now.png', fullPage: false });
const info = await page.evaluate(() => ({
  title: document.title,
  bodyClass: document.body.className,
  text: document.body.innerText.slice(0, 400),
  buttons: Array.from(document.querySelectorAll('button')).map(b => (b.textContent || '').trim()).filter(Boolean).slice(0, 20),
}));
console.log(JSON.stringify({ ...info, errs }, null, 2));
await browser.close();
