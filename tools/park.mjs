// 立體公園檢查：node tools/park.mjs [網址] [只跑哪幾項,逗號分隔]；SHOTS=1 會截圖到 .cache/park
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync } from 'node:fs';
const url = process.argv[2] ?? 'http://127.0.0.1:4190/', only = process.argv[3]?.split(','), KEY = 'bubble-monster-island';
mkdirSync('.cache/park', { recursive: true });
const ALL = JSON.parse(readFileSync('src/data/scenarios.json', 'utf8')), FIRST = ['play.ask_join', 'play.said_no', 'play.turn'], SECOND = ['play.alone', 'play.stop', 'play.i_say_no'];
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--enable-unsafe-swiftshader'] });
async function open(vp, speed, seen = []) {
  const ctx = await b.newContext({ viewport: vp, hasTouch: true }), p = await ctx.newPage(), errors = [];
  p.setDefaultTimeout(20000); p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|GL Driver/i.test(m.text())) errors.push(m.text().slice(0, 200)); });
  if (seen.length) await p.addInitScript(([k, ids]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ town: Object.fromEntries(ids.map((i) => [i, 1])) })); }, [KEY, seen]);
  await p.goto(`${url}?speed=${speed}`); await p.locator('.go').dispatchEvent('click');
  for (let k = 0; k < 20 && !(await p.locator('.town').count()); k++) { await p.locator('.townbtn').dispatchEvent('click'); await p.waitForTimeout(150); }
  await p.locator('.place[data-id="park3d"]').dispatchEvent('click');
  const st = () => p.evaluate(() => window.__park());
  const until = async (f, what, ms = 30000) => { const end = Date.now() + ms; let s; while (Date.now() < end) { s = await st(); if (f(s)) return s; await p.waitForTimeout(70); } throw new Error(`等不到「${what}」${JSON.stringify(s)}`); };
  return { ctx, p, errors, st, until, saved: () => p.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY) };
}
/** 玩完三段。wrong：先選不合適的；alt：選第二個合適的做法 */
async function story(name, vp, { wrong = true, alt = false, again = false } = {}) {
  const IDS = again ? SECOND : FIRST, h = await open(vp, 6, again ? FIRST : []), { p, until } = h, shot = (n) => process.env.SHOTS && p.screenshot({ path: `.cache/park/${name}-${n}.png` });
  for (const [i, id] of IDS.entries()) {
    const sc = ALL.find((x) => x.id === id), ok = sc.choices.filter((c) => c.ok), bad = sc.choices.filter((c) => !c.ok);
    await until((x) => x?.phase === 'roam' && x.done === i, `${id} 出現`); await p.waitForTimeout(500); await shot(`${i}a`);
    const s = await h.st(); if (!s.goal || s.goal.x < 0 || s.goal.x > vp.width || s.goal.y < 0 || s.goal.y > vp.height) throw new Error('發亮的圈在畫面外 ' + JSON.stringify(s.goal));
    const hid = await p.evaluate((g) => [...document.querySelectorAll('.speech')].some((x) => { const a = x.getBoundingClientRect(); return g.x > a.left && g.x < a.right && g.y > a.top && g.y < a.bottom; }), s.goal); if (hid) throw new Error('說話泡泡蓋住發亮的圈');
    await p.mouse.click(s.goal.x, s.goal.y); await until((x) => x.meet === id, `走到 ${id}`);
    await p.locator('.option').first().waitFor(); await p.waitForTimeout(350); await shot(`${i}b`);
    const cut = await p.evaluate(() => [...document.querySelectorAll('.option, .caption')].filter((x) => { const a = x.getBoundingClientRect(); return a.bottom > innerHeight + 1 || a.right > innerWidth + 1 || x.scrollWidth > x.clientWidth + 2; }).length); if (cut) throw new Error('選項超出畫面');
    await seen(h, vp, id);
    if (wrong) for (const c of bad) { await p.locator(`.option[data-id="${c.id}"]`).dispatchEvent('click'); await p.waitForTimeout(260); await shot(`${i}c-${c.id}`); await p.locator('.option').first().waitFor(); if (await p.locator(`.option[data-id="${c.id}"]`).count()) throw new Error('選過的不合適做法還在'); }
    const good = ok[alt && ok[1] ? 1 : 0]; await p.locator(`.option[data-id="${good.id}"]`).dispatchEvent('click'); await p.locator('.cheer').waitFor(); await shot(`${i}d`);
    await until((x) => x.done === i + 1, `${id} 完成`); const v = await h.saved(); if (v.town?.[id] !== 1 || v.townTries?.[id] !== (wrong ? bad.length : 0)) throw new Error('存檔不對');
  }
  await until((x) => x.phase === 'dance', '跳舞'); await p.waitForTimeout(3200); await shot('9dance');
  await until((x) => x.phase === 'free', '自由玩'); await p.waitForTimeout(400);
  const f = await h.st(); await p.mouse.click(f.five.x, f.five.y); await until((x) => x.counting, '數球'); await p.waitForTimeout(330); await shot('9count'); await seen(h, vp, '數球', 'ball5');
  await until((x) => !x.counting, '數完'); await leave(h); return h;
}
/** 角色（每一顆球）都要在舞台裡，臉不能被左上的按鈕蓋住 */
async function seen(h, vp, what, who) {
  const s = await h.st(), q = await h.p.evaluate(() => { const r = (x) => { const a = document.querySelector(x)?.getBoundingClientRect(); return a && { l: a.left, t: a.top, r: a.right, b: a.bottom }; }; return { quiz: r('.quiz'), btn: [r('.parkexit'), r('.talk')].filter(Boolean) }; });
  const tall = vp.height > vp.width, right = q.quiz && !tall ? q.quiz.l : vp.width, bottom = q.quiz && tall ? q.quiz.t : vp.height;
  for (const a of s.cast) if (!who || a.w === who) a.balls.forEach((c, i) => {
    if (c.x < a.size * 0.8 || c.x > right - a.size * 0.8 || c.y < a.size || c.y > bottom - a.size) throw new Error(`${what}：${a.w} 第 ${i + 1} 顆不在畫面裡 ${JSON.stringify([c, right, bottom, a.size])}`);
    if (!i && q.btn.some((k) => c.x > k.l && c.x < k.r && c.y > k.t && c.y < k.b)) throw new Error(`${what}：${a.w} 的臉被按鈕蓋住`);
  });
}
async function leave(h) { await h.p.locator('.parkexit').dispatchEvent('click'); await h.p.locator('.town').waitFor(); if (await h.p.locator('.park-canvas, .parkexit').count()) throw new Error('公園沒有收乾淨'); }
const tests = {
  phone: () => story('phone', { width: 390, height: 844 }),
  wide: () => story('wide', { width: 844, height: 390 }, { wrong: false, alt: true }),
  small: () => story('small', { width: 360, height: 640 }, { wrong: false }),
  tablet: () => story('tablet', { width: 1024, height: 768 }, { wrong: false }),
  phone2: () => story('phone2', { width: 390, height: 844 }, { again: true }), // 第二次來，換三段新的
  wide2: () => story('wide2', { width: 844, height: 390 }, { wrong: false, alt: true, again: true }),
  small2: () => story('small2', { width: 360, height: 640 }, { wrong: false, again: true }),
  start: async () => { // 開始畫面直接進 3D
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage(), h = { ctx, p, errors: [] }; await p.goto(`${url}?speed=6`); await p.locator('.go3d').dispatchEvent('click'); await p.waitForFunction(() => window.__park()?.phase === 'roam', null, { timeout: 15000 }); await leave(h); return h;
  },
  fail: async () => { // 3D 打不開時要說明，不能默默回到地圖
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), p = await ctx.newPage(), h = { ctx, p, errors: [] }; await p.route('**/*.glb', (r) => r.abort()); await p.goto(`${url}?speed=6`); await p.locator('.go3d').dispatchEvent('click'); await p.locator('.notice').waitFor({ timeout: 12000 }); await p.locator('.notice .back').dispatchEvent('click'); await p.locator('.town').waitFor({ timeout: 6000 }); if (await p.locator('.park-canvas, .parkexit').count()) throw new Error('公園沒有收乾淨'); return h;
  },
  idle: async () => { const h = await open({ width: 390, height: 844 }, 16); await h.until((x) => x?.done >= 1, '完全不操作也會演完一段', 40000); await leave(h); return h; },
  talk: async () => { // 公園裡隨時可以說「停下來」；打開面板時公園會等
    const h = await open({ width: 390, height: 844 }, 4); await h.until((x) => x?.phase === 'roam', '開始'); await h.p.locator('.talk').dispatchEvent('click'); await h.p.locator('.board').waitFor();
    const a = await h.st(); await h.p.waitForTimeout(500); const c = await h.st(); if (a.bobo.x !== c.bobo.x || a.phase !== c.phase) throw new Error('沒有暫停');
    await h.p.locator('.board .needs .card[aria-label*="停"]').dispatchEvent('click'); await h.p.locator('.town').waitFor(); if (await h.p.locator('.park-canvas').count()) throw new Error('沒有停'); return h;
  },
};
let bad = 0; const queue = Object.entries(tests).filter(([n]) => !only || only.includes(n));
await Promise.all([0, 1].map(async () => { for (let t; (t = queue.shift()); ) { const t0 = Date.now(); let e = '', s = null; try { const h = await t[1](); e = h.errors.join(' | '); await h.ctx.close(); } catch (x) { e = x.message.slice(0, 400); } if (e) bad++; console.log(e ? 'FAIL' : 'PASS', t[0], ((Date.now() - t0) / 1000).toFixed(1) + 's', e); } }));
await b.close(); process.exit(bad ? 1 : 0);
