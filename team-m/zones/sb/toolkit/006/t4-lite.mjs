import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CAPTURES = path.resolve(__dirname, '../../captures');
fs.mkdirSync(CAPTURES, { recursive: true });

const URL = 'http://localhost:3000/beLive/';
const shot = (name) => path.join(CAPTURES, name);

const consoleErrors = [];
const consoleWarnings = [];
const steps = { catalogClicked: false, trackClicked: false, playClicked: false };
const timestamps = { startedAt: new Date().toISOString() };

const browser = await chromium.launch({
  headless: true,
  // Local cache has chromium 1243 while @playwright/test 1.60 expects 1223.
  // Point at the installed binary instead of downloading anything.
  executablePath: path.join(
    os.homedir(),
    '.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
  ),
});
const context = await browser.newContext({
  viewport: { width: 1600, height: 900 },
  deviceScaleFactor: 1,
});
const page = await context.newPage();

page.on('console', (msg) => {
  const type = msg.type();
  if (type === 'error') consoleErrors.push(msg.text());
  else if (type === 'warning') consoleWarnings.push(msg.text());
});
page.on('pageerror', (err) => {
  consoleErrors.push(`pageerror: ${err.message}`);
});

const audioFacts = async () =>
  page.evaluate(() => {
    const els = Array.from(document.querySelectorAll('audio'));
    return {
      count: els.length,
      paused: els.length ? els[0].paused : null,
      currentTime: els.length ? els[0].currentTime : null,
      src: els.length ? els[0].currentSrc || els[0].src || null : null,
      elements: els.slice(0, 10).map((a) => ({
        paused: a.paused,
        currentTime: a.currentTime,
        src: a.currentSrc || a.src || null,
      })),
    };
  });

const visibleButtons = async () => {
  const loc = page.locator('button, [role="button"]');
  const total = await loc.count();
  const names = [];
  for (let i = 0; i < total && names.length < 40; i++) {
    const el = loc.nth(i);
    if (!(await el.isVisible().catch(() => false))) continue;
    const name = await el
      .evaluate((node) => {
        const aria = node.getAttribute('aria-label');
        if (aria) return aria.trim();
        const labelledby = node.getAttribute('aria-labelledby');
        if (labelledby) {
          const ref = document.getElementById(labelledby);
          if (ref) return (ref.textContent || '').trim();
        }
        return (node.textContent || '').replace(/\s+/g, ' ').trim();
      })
      .catch(() => '');
    if (name) names.push(name);
  }
  return names;
};

let title = null;
let bodyClass = null;
let buttons = [];
let audioBefore = { count: 0, paused: null, currentTime: null, src: null, elements: [] };
let audioAfter = audioBefore;
let localStorageKeys = [];
let sessionStorageKeys = [];
let afterSkip = null;
let dialogInfo = null;

try {
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(3000);

  await page.screenshot({ path: shot('t4-lite-01-home.png'), fullPage: false });

  title = await page.title();
  bodyClass = await page.evaluate(() => document.body.className);
  buttons = await visibleButtons();
  audioBefore = await audioFacts();
  localStorageKeys = await page.evaluate(() => Object.keys(localStorage));
  sessionStorageKeys = await page.evaluate(() => Object.keys(sessionStorage));

  try {
    await page
      .getByRole('button', { name: /Пропустить/ })
      .click({ timeout: 5000 });
    steps.skipped = true;
  } catch (err) {
    steps.skipped = false;
    steps.skipError = err.message;
  }
  await page.waitForTimeout(2000);
  await page.screenshot({ path: shot('t4-lite-01b-after-skip.png'), fullPage: false });

  const bodyText = await page.evaluate(() => document.body.innerText || '');
  afterSkip = {
    title: await page.title(),
    bodyClass: await page.evaluate(() => document.body.className),
    buttons: await visibleButtons(),
    hasCatalogText: /CATALOG/i.test(bodyText) || /каталог/i.test(bodyText),
  };

  // Detect a modal/dialog opened by the skip action.
  const dialog = page
    .locator('[role="dialog"], dialog[open], .modal, .modal-overlay')
    .first();
  const dialogVisible = await dialog.isVisible().catch(() => false);
  if (dialogVisible) {
    const dialogButtonsLoc = dialog.locator('button, [role="button"]');
    const dialogButtonCount = await dialogButtonsLoc.count();
    const dialogButtons = [];
    for (let i = 0; i < dialogButtonCount && dialogButtons.length < 40; i++) {
      const el = dialogButtonsLoc.nth(i);
      if (!(await el.isVisible().catch(() => false))) continue;
      const name = await el
        .evaluate((node) => {
          const aria = node.getAttribute('aria-label');
          if (aria) return aria.trim();
          return (node.textContent || '').replace(/\s+/g, ' ').trim();
        })
        .catch(() => '');
      if (name) dialogButtons.push(name);
    }
    dialogInfo = {
      visible: true,
      buttons: dialogButtons,
      textFirst500: (await dialog.innerText().catch(() => '')).slice(0, 500),
    };
    steps.modalDetected = true;
  } else {
    dialogInfo = { visible: false };
  }
  afterSkip.dialog = dialogInfo;
  afterSkip.bodyTextFirst500 = bodyText.slice(0, 500);

  if (!dialogVisible) {
    try {
      await page
        .getByRole('button', { name: /catalog/i })
        .click({ timeout: 5000 });
      steps.catalogClicked = true;
      await page.waitForTimeout(1500);
      await page.screenshot({ path: shot('t4-lite-02-catalog.png'), fullPage: false });
    } catch (err) {
      steps.catalogError = err.message;
      await page.screenshot({ path: shot('t4-lite-02-catalog.png'), fullPage: false }).catch(() => {});
    }

    try {
      await page
        .getByText(/Linkin Park/i)
        .first()
        .click({ timeout: 5000 });
      steps.trackClicked = true;
      await page.waitForTimeout(3000);
      await page.screenshot({ path: shot('t4-lite-03-track.png'), fullPage: false });
    } catch (err) {
      steps.trackError = err.message;
      await page.screenshot({ path: shot('t4-lite-03-track.png'), fullPage: false }).catch(() => {});
    }

    // Re-read buttons after navigation into catalog/track for the report.
    buttons = await visibleButtons();

    try {
      await page
        .getByRole('button', { name: /play/i })
        .first()
        .click({ timeout: 5000 });
      steps.playClicked = true;
    } catch (err) {
      steps.playError = err.message;
    }
    await page.waitForTimeout(2500);
    audioAfter = await audioFacts();
    await page.screenshot({ path: shot('t4-lite-04-play.png'), fullPage: false });
  } else {
    steps.skippedDueToDialog = true;
    audioAfter = await audioFacts();
  }
} catch (err) {
  steps.fatalError = err.message;
  await page.screenshot({ path: shot('t4-lite-fatal.png'), fullPage: false }).catch(() => {});
} finally {
  timestamps.finishedAt = new Date().toISOString();

  const report = {
    url: URL,
    title,
    bodyClass,
    buttons,
    audioBefore,
    audioAfter,
    consoleErrors,
    consoleWarnings,
    localStorageKeys,
    sessionStorageKeys,
    afterSkip,
    steps,
    timestamps,
  };

  fs.writeFileSync(
    path.join(CAPTURES, 't4-lite-report.json'),
    JSON.stringify(report, null, 2),
  );

  console.log(
    JSON.stringify({
      track_clicked: steps.trackClicked,
      play_clicked: steps.playClicked,
      audio_count: audioAfter.count,
      audio_paused_after: audioAfter.paused,
      console_error_count: consoleErrors.length,
    }),
  );

  await browser.close();
}
