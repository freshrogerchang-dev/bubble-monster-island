// 換新版檢查：node tools/update.mjs <舊的 dist> [新的 dist]。開過舊版的手機，要自動看到新版；玩到一半不能被打斷
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
const [old, now = 'dist'] = process.argv.slice(2);
let root = old;
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp' };
const srv = createServer((q, r) => { let f = join(root, decodeURIComponent(q.url.split('?')[0])); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html'); if (!existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPE[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }); r.end(readFileSync(f)); }).listen(4192, '127.0.0.1');
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] }), url = 'http://127.0.0.1:4192/';
const main = (p) => p.evaluate(() => document.querySelector('script[type=module]').src.split('/').pop());
const wanted = readFileSync(join(now, 'index.html'), 'utf8').match(/assets\/(index-[^"]+\.js)/)[1];
let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t); };
for (const playing of [false, true]) {
  root = old; const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage();
  await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller);
  await p.reload(); await p.locator('.go').waitFor(); const before = await main(p);
  root = now; await p.reload(); await p.locator('.go').waitFor(); const first = await main(p);
  if (playing) await p.locator('.go').dispatchEvent('click');
  let auto = false; for (let k = 0; k < 40 && !auto; k++) { await p.waitForTimeout(250); auto = await main(p).then((x) => x === wanted, () => false); }
  console.log(`  舊 ${before}｜第一次打開 ${first}｜自動換新 ${auto}`);
  if (playing) say(!auto && !(await p.locator('.go').count()), '玩到一半不會被打斷'); else say(auto, '在開始畫面自動換新');
  await p.reload(); await p.locator('.go').waitFor(); say(await main(p) === wanted, '再打開一次就是新版');
  await ctx.close();
}
await b.close(); srv.close(); process.exit(bad ? 1 : 0);
