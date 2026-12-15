// P4 deterministic visual fixtures for states missing from live PULSE.
// Synthetic, clearly marked: not live data.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('team-m/zones/006/artifacts');
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
const page = await browser.contexts()[0].newPage();
await page.setViewportSize({ width: 1672, height: 941 });

const base = (state, title, body, tone = 'accent') => `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><style>
:root{--bg:#050d16;--surface:#0b171d;--surface2:#0c171d;--line:#1b2a2f;--text:#e6edf3;--muted:#7d8a8f;--accent:#98e050;--warning:#e0a45a;--danger:#f06a5a;--r:12px;--font:Inter,system-ui,sans-serif;--mono:"JetBrains Mono",monospace}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--text);font-family:var(--font)}
.shell{width:1672px;height:941px;padding:16px;display:grid;grid-template-columns:300px 940px 356px;grid-template-rows:60px 106px 1fr;gap:16px}
.top{grid-column:1/4;border:1px solid var(--line);border-radius:var(--r);display:flex;align-items:center;padding:0 18px;gap:24px;background:var(--surface)}
.brand{font-weight:800;color:var(--accent);letter-spacing:.02em}.muted{color:var(--muted);font-size:12px}.mono{font-family:var(--mono);font-size:11px}
.road{grid-column:1/4;border:1px solid var(--line);border-radius:var(--r);background:var(--surface);padding:14px 18px;display:flex;align-items:center;justify-content:space-between}
.left{grid-row:3;border:1px solid var(--line);border-radius:var(--r);background:var(--surface);padding:14px}
.stage{grid-row:3;border:1px solid var(--line);border-radius:var(--r);background:var(--surface2);padding:22px;position:relative}
.right{grid-row:3;border:1px solid var(--line);border-radius:var(--r);background:var(--surface);padding:14px}
.h2{font-size:24px;font-weight:700;margin:0 0 6px}.h1{font-size:30px;font-weight:700;margin:0 0 8px}
.k{font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)}
.card{border:1px solid var(--line);border-radius:var(--r);background:var(--surface);padding:22px;margin-top:18px}
.row{display:flex;gap:16px;padding:12px 0;border-bottom:1px solid var(--line);font-size:14px}.row:last-child{border:0}
.row b{width:150px;color:var(--muted);font-weight:500}.btn{display:inline-block;margin-top:18px;background:${tone};color:#071008;border:0;border-radius:8px;padding:12px 20px;font-weight:700}
.badge{display:inline-block;padding:6px 12px;border:1px solid ${tone};border-radius:999px;color:${tone};font-size:11px;font-weight:700}
.banner{border:1px solid ${tone};background:${tone}18;color:${tone};border-radius:10px;padding:10px 14px;margin-bottom:14px;font-size:13px}
</style></head><body><div class="shell">
<header class="top"><span class="brand">Pulse Harness <span style="color:var(--muted);font-size:12px">2.0</span></span><span class="muted">ENV: local</span><span class="muted">Сессия: 003_Dock</span></header>
<section class="road"><div><div class="k">Дорожная карта</div><div style="font-weight:700;margin-top:5px">Ф0 · Фиксация месяца</div></div><div class="muted">29% · 4/8</div></section>
<aside class="left"><div class="k">ШТАБ · 2</div><div style="margin-top:14px;font-weight:700">003_Dock</div><div class="muted" style="margin-top:4px">координатор</div><div class="k" style="margin-top:24px">АКТИВНЫЕ · 3</div><div style="margin-top:10px;color:var(--accent);font-size:13px">B08 · fix · 65%</div><div style="margin-top:8px;color:var(--warning);font-size:13px">B08 · markers · ждёт</div></aside>
<main class="stage"><div class="banner" style="border-color:${tone};color:${tone}">${state.toUpperCase()} · synthetic fixture</div><h1 class="h1">${title}</h1><div class="muted">${body}</div><div class="card"><div class="k">СОСТОЯНИЕ</div><h2 class="h2" style="margin-top:8px">${state}</h2><div class="row"><b>Вывод</b><span>${body}</span></div><div class="row"><b>Следующий шаг</b><span>Проверить evidence и решить.</span></div><button class="btn">Открыть</button></div></main>
<aside class="right"><div class="k">СОСТОЯНИЕ</div><div style="margin-top:14px" class="badge">${state}</div><div style="margin-top:18px;color:var(--muted);font-size:12px">Назначение, карта и шаги проверяются по одному источнику.</div></aside>
</div></body></html>`;

const fixtures = [
  ['report-ready', 'Отчёт готов', 'Отчёт привязан к A-5 и ждёт решения BRO.', '#98e050'],
  ['error', 'Ошибка доставки', 'Дверь не смогла доставить briefing.', '#f06a5a'],
  ['waiting', 'Ждёт подтверждения', 'Permission-wait: нужно решение BRO.', '#e0a45a'],
];
const result = [];
for (const [name, title, body, tone] of fixtures) {
  await page.setContent(base(name, title, body, tone), { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const p = path.join(OUT, `fixture-${name}.png`);
  await page.screenshot({ path: p });
  result.push({ name, title, tone, screenshot: p, synthetic: true });
}
fs.writeFileSync(path.join(OUT, 'state-fixtures.json'), JSON.stringify({ fixtures: result, note: 'synthetic visual fixtures, not live data' }, null, 2));
console.log(JSON.stringify(result, null, 2));
await page.close();
await browser.close();
