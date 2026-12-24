// 小鎮全題檢查：node tools/town.mjs [網址] [題目,逗號分隔]（例：home.bedtime）
// 每一題都先選完不合適的做法，再選合適的；合適的做法不只一個時，其他的也各演一次；加上 SHOTS=1 會截圖到 .cache/town/<題目>-<0..3>.png（比較慢）
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync } from 'node:fs';
const url = process.argv[2] ?? 'http://127.0.0.1:4190/', only = process.argv[3]?.split(',');
const all = JSON.parse(readFileSync('src/data/scenarios.json', 'utf8')).filter((s) => !only || only.includes(s.id));
mkdirSync('.cache/town', { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
const out = [], KEY = 'bubble-monster-island';
// 每個地方開一頁，從地圖連續玩；一天最多 8 題，超過就分成兩頁
const queue = [...new Set(all.map((s) => s.place))].flatMap((place) => {
  const list = all.filter((s) => s.place === place), parts = [];
  for (let i = 0; i < list.length; i += 5) parts.push([place, list.slice(i, i + 5)]);
  return parts;
}).sort((x, y) => y[1].length - x[1].length);
await Promise.all([0, 1, 2, 3].map(async () => {
  for (let job; (job = queue.shift()); ) {
    const [place, list] = job, ctx = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true }), p = await ctx.newPage(), errors = [];
    p.setDefaultTimeout(20000);
    p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(m.text().slice(0, 200)); });
    // 其他題目先當成看過，地圖才會挑到這一組
    const seen = Object.fromEntries(JSON.parse(readFileSync('src/data/scenarios.json', 'utf8')).filter((s) => !list.some((x) => x.id === s.id)).map((s) => [s.id, 1]));
    await p.addInitScript(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify({ town: seen, settings: { allSeasons: true, eventsPerDay: 8 } })]);
    // 字幕和慶祝只出現一下子，所以在網頁裡記下來，不靠剛好看到
    await p.addInitScript(() => {
      window.seen = [];
      new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('caption') || n.classList?.contains('cheer')) window.seen.push(n.getAttribute('aria-label') ?? 'cheer'); else n.querySelectorAll?.('.caption').forEach((c) => window.seen.push(c.getAttribute('aria-label'))); }).observe(document, { childList: true, subtree: true });
    });
    const appeared = (text) => p.waitForFunction((t) => window.seen.includes(t), text, { polling: 100 });
    const forget = () => p.evaluate(() => { window.seen.length = 0; });
    const clip = { x: 4, y: 108, width: 352, height: 335 };
    await p.goto(`${url}?speed=16`); await p.locator('.go').dispatchEvent('click'); 
    // 快轉時可能剛好在演動畫，按鈕會收起來，演完再按
    for (let k = 0; k < 40 && !(await p.locator('.town').count()); k++) { await p.locator('.townbtn').dispatchEvent('click'); await p.waitForTimeout(250); }
    for (let i = 0; i < list.length; i++) {
      const t0 = Date.now(); let id = `${place}#${i}`;
      try {
        await p.locator(`.place[data-id="${place}"]`).dispatchEvent('click'); await p.locator('.option').first().waitFor();
        id = await p.evaluate(() => window.__island().town);
        const s = list.find((x) => x.id === id); if (!s) throw new Error('抽到看過的題目');
        const shot = (n) => process.env.SHOTS && p.screenshot({ path: `.cache/town/${id}-${n}.png`, clip }), option = (c) => p.locator(`.option[data-id="${c}"]`);
        for (const [k, c] of s.choices.filter((c) => !c.ok).entries()) {
          await option(c.id).waitFor(); if (!k) await shot(0);
          if ((await p.locator('.option').count()) !== 3 - k) throw new Error('選項數量不對');
          await forget(); await option(c.id).dispatchEvent('click');
          await appeared(s.retry); await shot(k + 1);
        }
        const good = s.choices.find((c) => c.ok).id;
        await option(good).waitFor(); await forget(); await option(good).dispatchEvent('click');
        await appeared('cheer'); await shot(3); await appeared(s.ok);
        await p.locator('.town').waitFor();
        const save = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
        if (save.town[id] !== 1 || save.townTries[id] !== s.choices.filter((c) => !c.ok).length) throw new Error('存檔不對');
      } catch (e) { errors.push(e.message.split('\n')[0].slice(0, 200)); }
      const bad = errors.splice(0); out.push([!bad.length, id, Date.now() - t0, bad.join(' | ')]);
      if (bad.length) console.log('FAIL', id, bad.join(' | '));
      if (bad.length) break;
    }
    await ctx.close();
  }
}));
// 其他合適的做法
const more = all.flatMap((s) => s.choices.filter((c) => c.ok).slice(1).map((c) => [s, c.id])), total = all.length + more.length;
await Promise.all([0, 1, 2, 3].map(async () => {
  for (let job; (job = more.shift()); ) {
    const [s, c] = job, errors = [], t0 = Date.now(), ctx = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true }), p = await ctx.newPage();
    p.setDefaultTimeout(20000); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(m.text().slice(0, 200)); });
    try {
      await p.goto(`${url}?speed=16&town=${s.id}`); await p.locator('.go').dispatchEvent('click'); await p.locator(`.option[data-id="${c}"]`).dispatchEvent('click');
      await p.waitForFunction(([k, id]) => JSON.parse(localStorage.getItem(k) ?? '{}').town?.[id] === 1, [KEY, s.id], { polling: 100 });
    } catch (e) { errors.push(e.message.split('\n')[0].slice(0, 200)); }
    out.push([!errors.length, `${s.id}:${c}`, Date.now() - t0]); if (errors.length) console.log('FAIL', s.id, c, errors.join(' | '));
    await ctx.close();
  }
}));
await b.close();
console.log(`${out.filter((x) => x[0]).length}/${total} 項通過（${all.length} 題，加上其他合適的做法），最慢 ${Math.max(...out.map((x) => x[2]))}ms`);
process.exit(out.length === total && out.every((x) => x[0]) ? 0 : 1);
