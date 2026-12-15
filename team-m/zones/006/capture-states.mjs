// P2 state capture — real PULSE states only; missing states are reported, not faked.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('team-m/zones/006/artifacts');
const URL = process.env.PULSE_URL || 'http://localhost:5173';
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
const page = await browser.contexts()[0].newPage();
await page.setViewportSize({ width: 1672, height: 941 });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 30_000 });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(3000);
// ждём данные BUNDLES: без них все состояния выглядят одинаково
await page.waitForFunction(() => document.querySelectorAll('[data-visual="row"],[data-visual="staff-row"],[data-visual="active-row"]').length > 3, null, { timeout: 10_000 }).catch(() => {});

const profiles = [
  { name: 'default', action: null },
  { name: 'working', visual: 'staff-row', text: '003_Dock' },
  { name: 'no-session', visual: 'row', text: 'MO-dock' },
  { name: 'active-assignment', visual: 'active-row', text: 'MO-sync-word' },
  { name: 'report-ready', visual: 'active-row', text: 'MO-release' },
];
const notCaptured = [
  { name: 'error', reason: 'нет deterministic fixture ошибки доставки' },
  { name: 'waiting', reason: 'нет deterministic fixture permission-wait' },
];
const result = [];
for (const p of profiles) {
  if (p.visual) {
    const loc = page.locator(`[data-visual="${p.visual}"]`).filter({ hasText: p.text }).first();
    if ((await loc.count()) === 0) {
      result.push({ name: p.name, status: 'not-found', selector: p.visual, text: p.text });
      continue;
    }
    await loc.click();
    await page.waitForTimeout(800);
  }
  const data = await page.evaluate(() => ({
    body: document.body.innerText.slice(0, 1500),
    active: document.querySelector('.an-row.on')?.getAttribute('data-agent') || null,
    link: document.querySelector('[data-visual="stage"] .agent-sub')?.innerText || null,
    rows: document.querySelectorAll('[data-visual="row"],[data-visual="active-row"],[data-visual="staff-row"]').length,
  }));
  await page.screenshot({ path: path.join(OUT, `state-${p.name}.png`) });
  const rec = { name: p.name, status: 'captured', data };
  result.push(rec);
  fs.writeFileSync(path.join(OUT, `state-${p.name}.json`), JSON.stringify(rec, null, 2));
}
const out = { capturedAt: new Date().toISOString(), url: URL, states: result, notCaptured, consoleErrors: errors };
fs.writeFileSync(path.join(OUT, 'state-matrix.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
await page.close();
await browser.close();
