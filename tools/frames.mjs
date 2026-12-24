// 小動畫抽格：每段動畫一列，存到 .cache/frames
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const url = process.argv[2] ?? 'http://127.0.0.1:4190/';
mkdirSync('.cache/frames', { recursive: true });
const ids = ['bark', 'knock', 'rain', 'flower', 'ball', 'cry', 'sleep', 'angry', 'jar', 'loud'];
const counts = Object.fromEntries(ids.map((i) => [i, 1]));
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
const q = ids.map((id, i) => [id, i]);
await Promise.all([0, 1, 2, 3].map(async () => {
  for (let t; (t = q.shift()); ) {
    const [id, i] = t;
    const p = await b.newPage({ viewport: { width: 600, height: 280 } }); p.setDefaultTimeout(9000);
    await p.addInitScript((c) => localStorage.setItem('bubble-monster-island', JSON.stringify({ counts: c })), counts);
    await p.goto(`${url}?speed=1.6`); await p.waitForSelector('.go'); await p.locator('.go').dispatchEvent('click'); await p.waitForTimeout(150);
    const s = await p.evaluate(() => window.__island()); await p.mouse.click(s.tv.x, s.tv.y - 6);
    await p.locator('.tvpick .card').nth(i).dispatchEvent('click');
    await p.waitForTimeout(1900); await p.screenshot({ path: `.cache/frames/${id}-0.png` });
    await p.mouse.click(250, 150);
    for (let f = 1; f < 6; f++) { await p.waitForTimeout(1000); await p.screenshot({ path: `.cache/frames/${id}-${f}.png` }); }
    await p.close();
  }
}));
await b.close();
