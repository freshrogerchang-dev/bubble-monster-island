// 流程檢查：node tools/check.mjs <網址> [只跑哪幾項,逗號分隔；或 1/2、2/2 分兩半同時跑]
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync } from 'node:fs';
const url = process.argv[2] ?? 'http://127.0.0.1:4190/';
const half = process.argv[3]?.match(/^(\d+)\/(\d+)$/), only = half ? undefined : process.argv[3]?.split(',');
mkdirSync('.cache/shots', { recursive: true });
const KEY = 'bubble-monster-island';
const P = { width: 390, height: 844 }, L = { width: 844, height: 390 }, T = { width: 1024, height: 768 };
const EVENTS = ['bark', 'knock', 'rain', 'flower', 'ball', 'cry', 'sleep', 'angry', 'jar', 'loud'];
const GOOD = { cry: 'tissue', sleep: 'blanket', angry: 'wait' }, BAD = { cry: 'laugh', sleep: 'drum', angry: 'poke' };
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
const results = [];

async function open(vp, query, save) {
  const ctx = await b.newContext({ viewport: vp, hasTouch: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(12000);
  const errors = [];
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text().slice(0, 160)); });
  p.on('pageerror', (e) => errors.push(e.message));
  if (save) await p.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, [KEY, JSON.stringify(save)]);
  await p.goto(url + query);
  await p.waitForSelector('.go');
  await p.locator('.go').dispatchEvent('click');
  const st = () => p.evaluate(() => window.__island());
  const until = async (f, what, ms = 25000) => {
    const end = Date.now() + ms; let s;
    while (Date.now() < end) { s = await st(); if (await f(s)) return s; await p.waitForTimeout(60); }
    throw new Error(`等不到「${what}」 ${JSON.stringify(s)}`);
  };
  const saved = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);
  const card = (id) => p.locator(`.cards .card[data-id="${id}"]`);
  return { ctx, p, st, until, saved, card, errors };
}
/** 像孩子一樣玩：點目標、戳泡泡、點果凍、選卡 */
async function play(h, id, { bad } = {}) {
  const { p, st, until, card } = h;
  let s = await until((x) => x.event === id && x.target && x.level !== null, `${id} 出現`);
  await p.mouse.click(s.target.x, s.target.y);
  await until((x) => x.level === null, `${id} 被注意到`);
  const end = Date.now() + 22000;
  while (Date.now() < end) {
    s = await st();
    if (s.stage || !s.counting) break;
    const j = s.jellies[0], o = s.bubbles[0], hit = j ?? o;
    if (hit) await p.mouse.click(hit.x, hit.y);
    await p.waitForTimeout(90);
  }
  await until((x) => x.stage, `${id} 小動畫`);
  if (GOOD[id]) {
    if (bad) { await card(BAD[id]).dispatchEvent('click'); await p.waitForTimeout(300); if (await card(BAD[id]).count()) throw new Error('不合適的卡沒有收起來'); }
    await card(GOOD[id]).waitFor();
    if (bad && (await card(BAD[id]).count())) throw new Error('選過的不合適做法不該再出現');
    await card(GOOD[id]).dispatchEvent('click');
  }
  if (id === 'jar' || id === 'loud') {
    await p.locator('.cards .card').first().waitFor();
    await p.locator('.cards .card').nth(1).dispatchEvent('click');
    if (bad) { await card('hug').waitFor(); await card('hug').dispatchEvent('click'); await p.waitForTimeout(200); }
    const need = id === 'jar' ? 'help' : 'quiet';
    await card(need).waitFor(); await card(need).dispatchEvent('click');
  }
  await until((x) => !x.stage && !x.busy && x.event === null, `${id} 結束`);
}

const tests = {};
for (const [i, id] of EVENTS.entries())
  tests[id] = async () => {
    const h = await open([P, L, T][i % 3], `?speed=6&event=${id}`);
    await play(h, id, { bad: true });
    const s = await h.saved();
    if (s.counts[id] !== 1) throw new Error('沒有存檔');
    await h.p.screenshot({ path: `.cache/shots/after-${id}.png` });
    return h;
  };
for (const id of ['bark', 'cry', 'jar'])
  tests[`idle-${id}`] = async () => { // 完全不操作也要能完成
    const h = await open(P, `?speed=12&event=${id}`);
    await h.until(async () => (await h.saved()).counts?.[id] === 1, '不操作也完成', 40000);
    const s = await h.saved();
    const lv = Object.values(s.noticed)[0][0];
    if (lv !== 4) throw new Error(`提示應走到 4，實際 ${lv}`);
    return h;
  };
tests.night = async () => { // 天黑 → 任務 → 早安
  const h = await open(P, '?speed=10&event=cry', { settings: { eventsPerDay: 2 } });
  await play(h, 'cry');
  const s = await h.until((x) => x.event && x.target && x.level !== null, '第二件事');
  if (s.event === 'cry') throw new Error('連續重複');
  await play(h, s.event);
  await h.p.locator('.mission').waitFor();
  await h.p.waitForTimeout(200);
  await h.p.screenshot({ path: '.cache/shots/night.png' });
  await h.p.locator('.mission').dispatchEvent('click');
  await h.until((x) => x.day === 2 && !x.busy, '新的一天');
  return h;
};
tests.tv = async () => {
  const h = await open(L, '?speed=8', { counts: { bark: 1, rain: 2, angry: 1 } });
  await h.p.waitForTimeout(200);
  const s = await h.st(); await h.p.mouse.click(s.tv.x, s.tv.y - 8);
  await h.p.locator('.tvpick .card').first().waitFor();
  if ((await h.p.locator('.tvpick .card').count()) !== 3) throw new Error('只該有看過的 3 段');
  await h.p.screenshot({ path: '.cache/shots/tv.png' });
  await h.p.locator('.tvpick .card').nth(1).dispatchEvent('click');
  await h.until((x) => x.stage, '播放');
  await h.until((x) => !x.stage && !x.busy, '不點也會播完');
  return h;
};
tests.talk = async () => { // 我要說：小聲 → 音量真的變小；停 → 事件真的停
  const h = await open(P, '?speed=6&event=cry');
  let s = await h.until((x) => x.event === 'cry' && x.level !== null, '事件'); await h.p.mouse.click(s.target.x, s.target.y);
  await h.p.locator('.cards .card').first().waitFor();
  const say = async (f, n) => { await h.p.locator('.talk').dispatchEvent('click'); await h.p.locator(`.feelings [aria-label="${f}"]`).dispatchEvent('click'); await h.p.locator(`.needs [aria-label="${n}"]`).dispatchEvent('click'); await h.p.locator('.board').waitFor({ state: 'detached' }); };
  await say('不舒服', '小聲一點');
  const v = (await h.saved()).settings.volume; if (!(v < 0.5)) throw new Error(`音量沒變小 ${v}`);
  if (!(await h.st()).stage) throw new Error('說小聲不該中斷故事');
  await say('生氣', '停下來');
  s = await h.st(); if (s.stage || s.event || s.busy || (await h.p.locator('.cards').count())) throw new Error('停下來沒有停');
  await h.p.waitForTimeout(700); s = await h.st(); if (s.stage) throw new Error('停了又跑出來');
  await say('累了', '休息'); await h.p.locator('.breathe').dispatchEvent('click');
  const said = (await h.saved()).said; if (said.pain !== 1 || said.rest !== 1) throw new Error('沒有記錄');
  return h;
};
tests.rotate = async () => { // 旋轉螢幕不會壞
  const h = await open(P, '?speed=6&event=knock');
  const s = await h.until((x) => x.event === 'knock' && x.level !== null, '事件'); await h.p.mouse.click(s.target.x, s.target.y);
  await h.until((x) => x.counting, '數量');
  await h.p.setViewportSize(L); await h.p.waitForTimeout(500);
  await play(h, 'knock');
  return h;
};
tests.math = async () => { // 拖曳合併、點兩下拆開
  const h = await open(P, '?speed=1');
  for (let i = 0; i < 3; i++) { const s = await h.until((x) => x.bubbles.length, '泡泡'); await h.p.mouse.click(s.bubbles[0].x, s.bubbles[0].y); await h.p.waitForTimeout(650); }
  let s = await h.st(); const before = s.jellies.reduce((a, j) => a + j.v, 0);
  if (s.jellies.length < 2) throw new Error('沒有果凍 ' + JSON.stringify(s.jellies));
  const [a, c] = s.jellies; await h.p.mouse.move(a.x, a.y); await h.p.mouse.down(); await h.p.mouse.move((a.x + c.x) / 2, a.y - 30, { steps: 5 }); await h.p.mouse.move(c.x, c.y, { steps: 5 }); await h.p.mouse.up();
  await h.p.waitForTimeout(600); s = await h.st();
  const big = s.jellies.find((j) => j.v === a.v + c.v); if (!big) throw new Error('沒有合併 ' + JSON.stringify(s.jellies));
  await h.p.mouse.click(big.x, big.y); await h.p.waitForTimeout(500); await h.p.mouse.click(big.x, big.y); await h.p.waitForTimeout(500);
  s = await h.st(); if (s.jellies.some((j) => j.v === big.v)) throw new Error('沒有拆開');
  if (s.jellies.reduce((x, j) => x + j.v, 0) !== before) throw new Error('總數變了');
  return h;
};
tests.parent = async () => { // 短按不會進家長區，長按才會
  const h = await open(P, '?speed=1'); const g = h.p.locator('.gear');
  await g.dispatchEvent('pointerdown'); await h.p.waitForTimeout(400); await g.dispatchEvent('pointerup'); await h.p.waitForTimeout(1900);
  if (await h.p.locator('.parent').count()) throw new Error('短按就進去了');
  await g.dispatchEvent('pointerdown'); await h.p.waitForTimeout(2200); await h.p.locator('.parent').waitFor();
  await h.p.screenshot({ path: '.cache/shots/parent.png' });
  await h.p.locator('[data-tab="settings"]').click(); await h.p.locator('[data-k="kind:sound"]').uncheck();
  if (!(await h.saved()).settings.disabledKinds.includes('sound')) throw new Error('設定沒存');
  await h.p.locator('.close').click(); return h;
};
tests.text = async () => { // 孩子端的國字都有注音；觸控目標夠大
  const h = await open(P, '?speed=1');
  const bad = async (where) => {
    const r = await h.p.evaluate(() => {
      const ui = document.getElementById('ui'), han = /\p{Script=Han}/u, bare = [];
      const w = document.createTreeWalker(ui, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode()); ) if (han.test(n.data) && !n.parentElement.closest('.zy b')?.querySelector('i')?.textContent.trim()) bare.push(n.data);
      return { bare, small: [...ui.querySelectorAll('button:not(.gear)')].map((x) => [x.className, Math.round(x.offsetWidth)]).filter(([, v]) => v < 72) };
    });
    if (r.bare.length || r.small.length) throw new Error(`${where}: ${JSON.stringify(r)}`);
  };
  await bad('島'); await h.p.locator('.talk').dispatchEvent('click'); await bad('我要說'); await h.p.locator('.board .round').last().dispatchEvent('click');
  await h.p.locator('.board').waitFor({ state: 'detached' });
  await h.p.locator('.townbtn').dispatchEvent('click'); await h.p.locator('.place').first().waitFor(); await bad('小鎮'); return h;
};
const ALL = JSON.parse(readFileSync('src/data/scenarios.json', 'utf8'));
const size = (s) => s.q.length + s.choices.reduce((a, c) => a + c.text.length + 8 * Math.ceil(c.text.length / 11), 0);
const LONG = [...ALL].sort((x, y) => size(y) - size(x)).slice(0, 2).map((s) => s.id);
for (const [n, vp] of Object.entries({ s: { width: 360, height: 640 }, p: P, l: L, t: T, tp: { width: 768, height: 1024 } }))
  tests[`fit-${n}`] = async () => { // 字最多的題目也不會切掉，且不蓋到動畫
    let h;
    for (const id of LONG) {
      if (h) await h.ctx.close();
      h = await open(vp, `?speed=10&town=${id}`); await h.p.locator('.option').first().waitFor(); await h.p.waitForTimeout(500);
      await h.p.screenshot({ path: `.cache/shots/fit-${n}.png` });
      const r = await h.p.evaluate(() => [...document.querySelectorAll('.option, .caption')].flatMap((x) => {
        const a = x.getBoundingClientRect(), z = x.querySelector('.zy').getBoundingClientRect(), css = getComputedStyle(document.getElementById('ui')), wide = innerWidth > innerHeight;
        const out = [];
        if (a.bottom > innerHeight + 1 || a.right > innerWidth + 1) out.push(['超出螢幕', x.className, Math.round(a.bottom)]);
        if (z.top < a.top - 1 || z.bottom > a.bottom + 1 || x.scrollWidth > x.clientWidth + 2) out.push(['字被切到', x.className]);
        if (wide ? a.left < parseFloat(css.getPropertyValue('--stage-right')) : a.top < parseFloat(css.getPropertyValue('--stage-bottom'))) out.push(['蓋到動畫', x.className]);
        return out;
      }));
      if (r.length) throw new Error(id + JSON.stringify(r));
    }
    return h;
  };
const ID = 'home.bedtime', OK = 'brush_sleep';
tests['town-idle'] = async () => { // 完全不操作也會演完
  const h = await open(P, `?speed=14&town=${ID}`);
  await h.until(async () => (await h.saved()).town?.[ID] === 1, '不操作也完成', 40000); return h;
};
tests['town-stop'] = async () => {
  const h = await open(P, `?speed=6&town=${ID}`); await h.p.locator('.option').first().waitFor();
  await h.p.locator('.talk').dispatchEvent('click'); await h.p.locator('.feelings [aria-label="累了"]').dispatchEvent('click'); await h.p.locator('.needs [aria-label="停下來"]').dispatchEvent('click');
  await h.p.locator('.board').waitFor({ state: 'detached' }); await h.p.waitForTimeout(900);
  const s = await h.st(); if (s.stage || s.town || s.busy || (await h.p.locator('.quiz, .town').count())) throw new Error('沒有停 ' + JSON.stringify(s));
  if ((await h.saved()).town?.[ID]) throw new Error('停下來不該算看完'); return h;
};
tests['town-rotate'] = async () => {
  const h = await open(P, `?speed=6&town=${ID}`); await h.p.locator('.option').first().waitFor();
  await h.p.setViewportSize(L); await h.p.waitForTimeout(700); await h.p.locator(`.option[data-id=${OK}]`).waitFor();
  await h.p.locator(`.option[data-id=${OK}]`).dispatchEvent('click');
  await h.until(async () => (await h.saved()).town?.[ID] === 1, '旋轉後完成'); return h;
};
for (const stage of ['出現', '數數'])
  tests[`town-interrupt-${stage === '出現' ? 'cue' : 'count'}`] = async () => { // 島上有事時，小鎮也要一按就開；回來後那件事還在
    const h = await open(P, '?speed=6&event=bark');
    const s = await h.until((x) => x.event === 'bark' && x.target && x.level !== null, '事件');
    if (stage === '數數') { await h.p.mouse.click(s.target.x, s.target.y); await h.until((x) => x.counting, '數量'); }
    await h.p.locator('.townbtn').click(); await h.p.locator('.town').waitFor({ timeout: 1500 });
    await h.p.locator('.town .round').first().dispatchEvent('click'); await h.p.locator('.town').waitFor({ state: 'detached' });
    await play(h, 'bark'); return h;
  };
tests['town-tv'] = async () => {
  const h = await open(P, '?speed=8', { town: { [ID]: 1 } }); await h.p.waitForTimeout(200);
  const s = await h.st(); await h.p.mouse.click(s.tv.x, s.tv.y - 8); await h.p.locator('.tvpick .card').first().dispatchEvent('click');
  await h.until((x) => x.stage, '播放'); await h.until((x) => !x.stage && !x.busy, '不點也會播完'); return h;
};
tests['town-nozhuyin'] = async () => { // 家長關閉文字後，只用圖也能玩
  const h = await open(P, `?speed=6&town=${ID}`, { settings: { zhuyin: false } }); await h.p.locator('.option').first().waitFor();
  if (await h.p.locator('.zy:visible').count()) throw new Error('關掉了還有字');
  await h.p.waitForTimeout(400); await h.p.screenshot({ path: '.cache/shots/nozhuyin.png' });
  await h.p.locator(`.option[data-id=${OK}]`).dispatchEvent('click'); await h.until(async () => (await h.saved()).town?.[ID] === 1, '完成'); return h;
};

const queue = Object.entries(tests).filter(([n], i) => (half ? i % half[2] === half[1] - 1 : !only || only.includes(n)));
await Promise.all([0, 1, 2, 3].map(async () => {
  for (let t; (t = queue.shift()); ) {
    const [name, fn] = t; const t0 = Date.now();
    try { const h = await fn(); results.push([!h.errors.length, name, Date.now() - t0, h.errors.join(' | ')]); await h.ctx.close(); }
    catch (e) { results.push([false, name, Date.now() - t0, e.message.slice(0, 420)]); }
  }
}));
await b.close();
for (const [ok, n, ms, m] of results) console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${(ms / 1000).toFixed(1)}s ${m}`);
console.log(`${results.filter((r) => r[0]).length}/${results.length} 通過`);
process.exit(results.every((r) => r[0]) ? 0 : 1);
