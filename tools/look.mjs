// 目視檢查：node tools/look.mjs <網址>，截圖存到 .cache/shots
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const url = process.argv[2] ?? 'http://127.0.0.1:4190/';
mkdirSync('.cache/shots', { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const errors = [];
const all = { bark: 1, knock: 1, rain: 1, flower: 1, ball: 1, cry: 1, sleep: 1, angry: 1, jar: 1, loud: 1 };
async function shot(name, vp, { event, full, steps }) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(12000);
  p.on('console', (m) => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
  p.on('pageerror', (e) => errors.push(`${name}: ${e.message.slice(0, 140)}`));
  if (full) await p.addInitScript((c) => localStorage.setItem('bubble-monster-island', JSON.stringify({ counts: c })), all);
  await p.goto(`${url}?speed=3${event ? `&event=${event}` : ''}`);
  await p.waitForSelector('.go');
  await steps(p, (n) => p.screenshot({ path: `.cache/shots/${name}-${n}.png` }));
  await ctx.close();
}
const P = { width: 390, height: 844 }, L = { width: 844, height: 390 }, T = { width: 1024, height: 768 };
const info = (p) => p.evaluate(() => window.__island());
const until = async (p, f) => { for (let i = 0; i < 80; i++) { const s = await info(p); if (f(s)) return s; await p.waitForTimeout(120); } throw new Error('等不到：' + f); };
const flow = (kind) => async (p, snap) => {
  await p.locator('.go').dispatchEvent('click'); await until(p, (s) => s.event); await p.waitForTimeout(700); await snap('1cue');
  const s = await until(p, (x) => x.target && x.level !== null); await p.mouse.click(s.target.x, s.target.y);
  if (kind === 'count') { await until(p, (x) => x.counting); await p.waitForTimeout(500); await snap('2count'); }
  await until(p, (x) => x.stage); if (kind !== 'count') await p.waitForSelector('.cards .card'); await p.waitForTimeout(400); await snap('3stage');
};
const jobs = [
  ['p-start', P, { full: true, steps: async (p, s) => { await p.waitForTimeout(400); await s('0'); await p.locator('.go').dispatchEvent('click'); await p.waitForTimeout(1500); await s('1'); await p.locator('.talk').dispatchEvent('click'); await p.waitForTimeout(200); await s('2talk'); } }],
  ['l-start', L, { full: true, steps: async (p, s) => { await p.locator('.go').dispatchEvent('click'); await p.waitForTimeout(1500); await s('1'); await p.locator('.talk').dispatchEvent('click'); await p.waitForTimeout(200); await s('2talk'); } }],
  ['p-knock', P, { event: 'knock', steps: flow('count') }],
  ['p-cry', P, { event: 'cry', steps: flow('act') }],
  ['l-jar', L, { event: 'jar', steps: flow('say') }],
  ['t-rain', T, { event: 'rain', full: true, steps: flow('count') }],
];
const only = process.argv[3]?.split(',');
const queue = jobs.filter(([n]) => !only || only.includes(n));
await Promise.all([0, 1, 2].map(async () => { for (let j; (j = queue.shift()); ) await shot(...j).catch((e) => errors.push(`${j[0]}: ${e.message.slice(0, 140)}`)); }));
await b.close();
console.log(errors.length ? errors.join('\n') : '沒有錯誤');
