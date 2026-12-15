import { chromium } from '@playwright/test';
const exe = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const b = await chromium.launch({ headless: true, executablePath: exe });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded', timeout: 30000 });
await p.waitForTimeout(5000);
const r = await p.evaluate(() => {
  const vp = document.querySelector('.msgs, .chat-scroll, .center-scroll, [class*=messages]');
  const body = document.body.innerText;
  return {
    hasUserText: body.includes('ну вот пишу'),
    hasMirror: body.includes('[mirror-ui-check]'),
    hasDispatch: (body.match(/PULSE_DISPATCH/g) || []).length,
    vp: vp ? { cls: vp.className, st: vp.scrollTop, sh: vp.scrollHeight, ch: vp.clientHeight } : null,
  };
});
console.log(JSON.stringify(r));
await b.close();
