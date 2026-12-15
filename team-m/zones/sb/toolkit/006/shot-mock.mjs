import { chromium } from '@playwright/test';

const exe = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const browser = await chromium.launch({ headless: true, executablePath: exe });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
await page.goto('file:///tmp/opencode/pulse-skin-mock.html', { waitUntil: 'load', timeout: 15000 });
await page.waitForTimeout(1200);
await page.screenshot({ path: '/tmp/opencode/pulse-skin-mock.png' });
console.log('shot ok');
await browser.close();
