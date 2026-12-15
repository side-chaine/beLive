import { chromium } from '@playwright/test';

const exe = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const browser = await chromium.launch({ headless: true, executablePath: exe });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push(String(e)));
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForTimeout(3500);
await page.mouse.click(1450, 27);   // пилюля StepCard справа сверху
await page.waitForTimeout(1200);
await page.screenshot({ path: '/tmp/opencode/pulse-expanded.png' });
console.log(JSON.stringify({ errs, title: await page.title() }));
await browser.close();
