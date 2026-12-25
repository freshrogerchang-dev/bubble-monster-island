// 遊戲屋六種玩法的檢查：node tools/plays.mjs [網址] [題目,逗號分隔]
// 每段猜猜看猜對、猜錯各一次；每句換你說第一次玩和第三次玩各一次；其他玩法做對和做錯各一次；再加上從地圖進去，和完全不操作
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
const url = process.argv[2] ?? 'http://127.0.0.1:4190/', only = process.argv[3]?.split(','), KEY = 'bubble-monster-island';
const ids = [...(readFileSync('src/data/plays.ts', 'utf8') + readFileSync('src/data/games.ts', 'utf8')).matchAll(/^ {4}id: '(\w+\.\w+)'/gm)].map((m) => m[1]).filter((i) => !only || only.includes(i));
const jobs = ids.flatMap((id) => (id.startsWith('guess') ? [[id, 'right'], [id, 'wrong']] : /^(say|chat)/.test(id) ? [[id, 'first'], [id, 'third']] : [[id, 'right'], [id, 'wrong']]));
if (!only) jobs.push(['guess.ball', 'map'], ['say.time_up', 'map'], ['guess.clock', 'idle'], ['say.time_up', 'idle'], ['look.water', 'idle'], ['stop.light', 'idle'], ['chat.dino', 'idle'], ['voice.baby', 'idle'], ['look.water', 'map'], ['chat.dino', 'map']);
const total = jobs.length, b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
let ok = 0;
await Promise.all([0, 1, 2, 3].map(async () => {
  for (let j; (j = jobs.shift()); ) {
    const [id, how] = j, errors = [], t0 = Date.now(), ctx = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true }), p = await ctx.newPage();
    p.setDefaultTimeout(25000); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(m.text().slice(0, 200)); });
    let seen = '';
    const before = how === 'third' ? 2 : 0, FIT = Object.fromEntries([...readFileSync('src/data/games.ts', 'utf8').matchAll(/id: '(voice\.\w+)'.*fit: '(\w+)'/g)].map((m) => [m[1], m[2]])), option = (c) => p.locator(`.option[data-id="${c}"]`);
    try {
      await p.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [KEY, JSON.stringify({ town: before ? { [id]: before } : {} })]);
      await p.addInitScript(() => { window.said = []; new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('speech')) window.said.push(n.textContent); }).observe(document, { childList: true, subtree: true }); });
      if (how === 'map') {
        await p.goto(`${url}?speed=16`); await p.locator('.go').dispatchEvent('click');
        for (let k = 0; k < 40 && !(await p.locator('.town').count()); k++) { await p.locator('.townbtn').dispatchEvent('click'); await p.waitForTimeout(250); }
        await p.locator('.place[data-id="games"]').dispatchEvent('click'); await p.locator(`.booth[data-id="${id.split('.')[0]}"]`).dispatchEvent('click'); await p.waitForFunction(() => window.__island().town);
        if ((await p.evaluate(() => window.__island().town)) !== id) throw new Error('從地圖進去不是第一段');
      } else { await p.goto(`${url}?speed=16&town=${id}`); await p.locator('.go').dispatchEvent('click'); }
      if (how !== 'idle') {
        if (id.startsWith('guess')) {
          await option('next').waitFor(); if ((await p.locator('.option').count()) !== 3) throw new Error('選項數量不對');
          await p.locator(how === 'wrong' ? '.option:not([data-id="next"])' : '.option[data-id="next"]').first().dispatchEvent('click');
        } else if (id.startsWith('look')) {
          for (let n = 0; n < 2; n++) {
            const now = () => p.evaluate(() => window.__island().taps), key = (t) => JSON.stringify(t?.map((x) => x.hit));
            await p.waitForFunction((l) => { const t = window.__island().taps; return t && JSON.stringify(t.map((x) => x.hit)) !== l; }, seen); const taps = await now(); seen = key(taps);
            if (n === 0 && how === 'wrong') { const w = taps.find((x) => !x.hit); await p.mouse.click(w.x, w.y); await p.waitForTimeout(150); }
            const h = taps.find((x) => x.hit); await p.mouse.click(h.x, h.y);
          }
        } else if (id.startsWith('stop')) { // 綠的時候一直按；wrong：停下來以後多按一次
          await p.evaluate((bad) => { let was = '1', due = 0; setInterval(() => { const b = document.querySelector('.walker'); if (!b) return; const go = b.dataset.go; if (go !== was) { was = go; due = go === '0' && bad ? performance.now() + 260 : 0; bad = bad && go === '0' ? false : bad; } if (go === '1') b.click(); else if (due && performance.now() > due) { due = 0; b.click(); } }, 15); }, how === 'wrong');
        } else if (id.startsWith('chat')) {
          await option('0').waitFor(); if ((await p.locator('.option').count()) !== 2) throw new Error('回答數量不對'); await option('0').dispatchEvent('click');
          await p.locator('.mysay').waitFor(); const heard = await p.evaluate(() => window.said.filter((t) => /呢/.test(t)).length); await p.locator('.mysay').dispatchEvent('click');
          if ((id === 'chat.dino') && (heard > 0) !== (before === 0)) throw new Error(`示範次數不對：${heard}`);
          await option('1').waitFor(); await option('1').dispatchEvent('click');
        } else if (id.startsWith('voice')) {
          const fit = FIT[id]; await option(fit).waitFor();
          if (how === 'wrong') { const other = fit === 'mid' ? 'loud' : 'mid'; await option(other).dispatchEvent('click'); await option(other).waitFor({ state: 'detached' }); await option(fit).waitFor(); }
          await option(fit).dispatchEvent('click');
        } else {
          await option('1').waitFor(); await option('1').dispatchEvent('click'); // 先點後面那張：不會壞，前面那張亮起來
          if (await p.locator('.said').count()) throw new Error('順序不對也放進去了'); await p.locator('.option.hint[data-id="0"]').waitFor();
          await option('0').dispatchEvent('click'); await p.evaluate(() => { window.said.length = 0; }); await option('1').dispatchEvent('click');
          await p.locator('.mysay').waitFor(); const heard = await p.evaluate(() => window.said.length);
          if ((heard > 0) !== (before === 0)) throw new Error(`示範次數不對：${heard}`);
          await p.locator('.mysay').dispatchEvent('click');
        }
      }
      await p.waitForFunction(([k, i, n]) => JSON.parse(localStorage.getItem(k) ?? '{}').town?.[i] === n, [KEY, id, before + 1], { polling: 100, timeout: how === 'idle' ? 60000 : 25000 });
      const tries = await p.evaluate(([k, i]) => JSON.parse(localStorage.getItem(k)).townTries[i], [KEY, id]);
      if (tries !== (how === 'wrong' ? 1 : 0)) throw new Error('存檔不對');
      await p.locator('.arcade').waitFor();
    } catch (e) { errors.push(e.message.split('\n')[0].slice(0, 200)); }
    if (errors.length) console.log('FAIL', id, how, errors.join(' | ')); else { ok++; console.log('PASS', id, how, `${((Date.now() - t0) / 1000).toFixed(1)}s`); }
    await ctx.close();
  }
}));
await b.close();
console.log(`${ok}/${total} 項通過`); process.exit(ok === total ? 0 : 1);
