// 把一次錄好的一長串語音切成一句一檔：node tools/cut.mjs <音檔> <文字檔，一行一句> <輸出資料夾>
// 用停頓長度加上每句的字數，找出最合理的切點。輸出 list.json，再交給 node tools/voice.mjs import
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const [src, txt, out] = process.argv.slice(2);
const lines = readFileSync(txt, 'utf8').split(/\r?\n/).filter(Boolean), N = lines.length;
mkdirSync(out, { recursive: true });
const log = spawnSync('ffmpeg', ['-hide_banner', '-i', src, '-af', 'silencedetect=noise=-36dB:d=0.09', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
const total = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src], { encoding: 'utf8' }));
const st = [...log.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => Math.max(0, +m[1])), en = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);
const gaps = st.map((s, i) => ({ s, e: en[i] ?? total }));
if (gaps[0]?.s < 0.05) gaps[0].s = 0; else gaps.unshift({ s: 0, e: 0 });
if (gaps.at(-1).e < total - 0.05) gaps.push({ s: total, e: total });
const M = gaps.length, hanzi = (t) => (t.match(/\p{Script=Han}/gu) ?? []).length, inner = (t) => (t.slice(0, -1).match(/[，。！？、：]/g) ?? []).length;
// 語速從這段錄音自己估
const speech = total - gaps.reduce((a, g) => a + g.e - g.s, 0), rate = speech / lines.reduce((a, t) => a + hanzi(t) + 0.6, 0);
const want = lines.map((t) => (hanzi(t) + 0.6) * rate + inner(t) * 0.3);
const best = Array.from({ length: N + 1 }, () => Array(M).fill(Infinity)), from = Array.from({ length: N + 1 }, () => Array(M).fill(-1));
best[0][0] = 0;
for (let i = 1; i <= N; i++) for (let j = i; j < M; j++) for (let k = Math.max(i - 1, j - 14); k < j; k++) {
  if (best[i - 1][k] === Infinity) continue;
  const len = gaps[j].s - gaps[k].e; if (len < 0.12) continue;
  const c = best[i - 1][k] + (Math.log(len / want[i - 1]) ** 2) * 9 - Math.min(gaps[j].e - gaps[j].s, 1) * 5;
  if (c < best[i][j]) { best[i][j] = c; from[i][j] = k; }
}
const cut = [M - 1]; for (let i = N; i > 0; i--) cut.unshift(from[i][cut[0]]);
const list = [], odd = [], used = new Set(cut), pauses = cut.slice(1, -1).map((j) => gaps[j].e - gaps[j].s);
const inside = gaps.filter((_, j) => !used.has(j)).map((g) => g.e - g.s);
lines.forEach((t, i) => {
  // 停頓很短時，頭尾都不可以碰到隔壁那一句
  const [g, h] = [gaps[cut[i]], gaps[cut[i + 1]]];
  const a = Math.max(0, g.s, g.e - 0.06), z = Math.min(total, h.s + 0.14, Math.max(h.s, h.e - 0.02)), f = `${out}/${String(i).padStart(3, '0')}.wav`;
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-ss', String(a), '-to', String(z), '-i', src, '-af', `afade=t=in:d=0.02,afade=t=out:st=${Math.max(0, z - a - 0.06)}:d=0.06`, f]);
  list.push([t, f]); const r = (z - a - 0.2) / want[i]; if (r > 1.5 || r < 0.65) odd.push(`${i} ${t} ${(z - a).toFixed(2)}s（預估的 ${r.toFixed(2)} 倍）`);
});
writeFileSync(`${out}/list.json`, JSON.stringify(list));
console.log(`${N} 句，${total.toFixed(1)}s，每字 ${rate.toFixed(3)}s；句間停頓最短 ${Math.min(...pauses).toFixed(2)}s，句內停頓最長 ${Math.max(0, ...inside).toFixed(2)}s`);
const big = Math.max(0.3, ...inside);
lines.forEach((t, i) => { if (i && pauses[i - 1] <= big) odd.push(`停頓短 ${pauses[i - 1].toFixed(2)}s：${lines[i - 1]}｜${t}`); });
console.log(odd.length ? '要檢查：\n' + odd.join('\n') : '語速都正常');
