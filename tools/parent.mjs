// 家長後台的檢查：node tools/parent.mjs [網址]。截圖在 .cache/shots
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
const url = process.argv[2] ?? 'http://127.0.0.1:4190/', KEY = 'bubble-monster-island', ID = 'friend.last_cookie', now = Date.UTC(2026, 11, 25);
mkdirSync('.cache/shots', { recursive: true });
const bad = { t: now, w: 1, p: ['eat'], h: false }, ok = { t: now, w: 0, p: [], h: false }, helped = { t: now, w: 0, p: [], h: true };
const save = { town: { [ID]: 3, 'guess.ball': 2, 'say.time_up': 2 }, log: { [ID]: [bad, ok, bad], 'play.turn': [{ ...bad, p: ['grab'] }, { ...bad, p: ['grab'] }, ok, ok], 'park.angry': [{ ...bad, p: [] }], 'bus.give_seat': [helped, helped], 'guess.ball': [{ ...bad, p: ['rain'] }, { ...bad, p: ['back'] }] } };
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
const errors = []; let n = 0; const must = (c, t) => { if (!c) throw new Error(t); n++; };
const page = async (w, h, data, speed = 16) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await c.newPage(); p.setDefaultTimeout(20000);
  p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
  await p.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [KEY, JSON.stringify(data)]); await p.goto(`${url}?speed=${speed}`); await p.locator('.grownup').waitFor(); return p; };
const enter = async (p, s) => { await p.locator(s).dispatchEvent('pointerdown'); await p.waitForTimeout(2200); await p.locator('.parent .sheet').waitFor(); };
const wide = (p) => p.evaluate(() => { const x = document.querySelector('.parent'); return x.scrollWidth - x.clientWidth; });
try {
  const p = await page(390, 844, save);
  await p.locator('.grownup').dispatchEvent('pointerdown'); await p.waitForTimeout(500); await p.locator('.grownup').dispatchEvent('pointerup'); await p.waitForTimeout(1800);
  must(!(await p.locator('.parent').count()), '短按就進去了');
  await enter(p, '.grownup');
  const st = await p.locator('.topic').evaluateAll((l) => l.map((e) => [e.dataset.id, e.className.split(' ')[1]]));
  must(JSON.stringify(st) === JSON.stringify([[ID, 'often'], ['bus.give_seat', 'help'], ['park.angry', 'watch'], ['play.turn', 'better'], ['guess.ball', 'often']]), `清單不對 ${JSON.stringify(st)}`);
  must((await p.locator(`.topic[data-id="${ID}"]`).innerText()).includes('「趕快全部吃掉」2 次'), '沒有列出選過的做法');
  must((await wide(p)) <= 0, '左右超出'); await p.screenshot({ path: '.cache/shots/parent-stuck.png' });
  for (const t of ['record', 'teach', 'settings']) { await p.locator(`[data-tab="${t}"]`).click(); if (t === 'teach') await p.locator('summary').first().click(); must((await wide(p)) <= 0, `${t} 左右超出`); await p.screenshot({ path: `.cache/shots/parent-${t}.png` }); }
  // 直接玩那一題：先選不合適的，再選合適的，紀錄要多一筆
  await p.locator('[data-tab="stuck"]').click(); await p.locator(`.topic[data-id="${ID}"] .again`).click();
  await p.locator('.option[data-id="eat"]').waitFor(); must((await p.evaluate(() => window.__island().town)) === ID, '開到別的題目');
  await p.locator('.option[data-id="eat"]').dispatchEvent('click'); await p.locator('.option[data-id="eat"]').waitFor({ state: 'detached' }); await p.locator('.option[data-id="half"]').dispatchEvent('click');
  await p.locator('.town').waitFor(); const log = await p.evaluate(([k, i]) => JSON.parse(localStorage.getItem(k)).log[i], [KEY, ID]);
  must(log.length === 4 && log[3].w === 1 && log[3].p[0] === 'eat' && !log[3].h, `紀錄不對 ${JSON.stringify(log)}`);
  await p.context().close();
  // 平常的速度：在島上可以直接玩；正在演的時候只看不能玩，並且有說明
  const r = await page(390, 844, save, 1); await r.locator('.go').dispatchEvent('click'); await r.waitForTimeout(300); await enter(r, '.gear'); must((await r.locator('.topic .again').count()) === 5, '在島上不能直接玩'); await r.locator(`.topic[data-id="play.turn"] .again`).click(); await r.locator('.quiz').waitFor();
  await enter(r, '.gear'); must(!(await r.locator('.topic .again').count()) && (await r.locator('.empty').innerText()).includes('正在演短片'), '正在演的時候沒有說明'); await r.locator('.parent .close').click(); await r.context().close();
  // 沒有紀錄、橫向
  const q = await page(844, 390, {}); await enter(q, '.grownup'); must((await q.locator('.empty').innerText()).includes('還沒有紀錄'), '沒有紀錄時沒有說明'); must((await wide(q)) <= 0, '橫向左右超出'); await q.screenshot({ path: '.cache/shots/parent-empty.png' });
  await q.locator('.parent .close').click(); must(await q.locator('.start').count(), '關掉後沒有回到開始畫面'); await q.screenshot({ path: '.cache/shots/start-l.png' }); await q.setViewportSize({ width: 360, height: 640 }); await q.waitForTimeout(300); await q.screenshot({ path: '.cache/shots/start-s.png' });
  must(await q.evaluate(() => [...document.querySelectorAll('.start > *')].every((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })), '開始畫面放不下');
} catch (e) { errors.push(e.message.split('\n')[0]); }
await b.close();
console.log(errors.length ? `FAIL ${errors.join(' | ')}` : `PASS 家長後台 ${n} 項`); process.exit(errors.length ? 1 : 0);
