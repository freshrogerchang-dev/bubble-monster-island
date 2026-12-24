// 產生 src/data/zhuyin.json：node tools/zhuyin.mjs
// 讀音來自 McBopomofo 小麥注音詞庫（MIT）的台灣讀音，用最長詞比對；例外寫在 FIX。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
const DIR = '.cache/bpmf/', BASE = 'https://raw.githubusercontent.com/openvanilla/McBopomofo/master/Source/Data/';
mkdirSync(DIR, { recursive: true });
const load = async (f) => { if (!existsSync(DIR + f)) writeFileSync(DIR + f, await (await fetch(BASE + f)).text()); return readFileSync(DIR + f, 'utf8').split('\n'); };
const [maps, het, base] = await Promise.all(['BPMFMappings.txt', 'heterophony1.list', 'BPMFBase.txt'].map(load));
/** 詞庫沒收、讀音有兩種、或課本習慣不同的詞 */
const FIX = {
  和: 'ㄏㄢˋ', 謝謝: 'ㄒㄧㄝˋ ㄒㄧㄝ˙', 奶奶: 'ㄋㄞˇ ㄋㄞ˙', 爺爺: 'ㄧㄝˊ ㄧㄝ˙', 爸爸: 'ㄅㄚˋ ㄅㄚ˙', 媽媽: 'ㄇㄚ ㄇㄚ˙', 抱抱: 'ㄅㄠˋ ㄅㄠˋ',
  得: 'ㄉㄜ˙', 著: 'ㄓㄜ˙', 了: 'ㄌㄜ˙', 地: 'ㄉㄧˋ', 還: 'ㄏㄞˊ', 喔: 'ㄛ˙', 囉: 'ㄌㄨㄛ˙', 啊: 'ㄚ˙', 嗎: 'ㄇㄚ˙', 呢: 'ㄋㄜ˙', 吧: 'ㄅㄚ˙', 的: 'ㄉㄜ˙', 咦: 'ㄧˊ', 哎呀: 'ㄞ ㄧㄚ', 子: 'ㄗ˙',
  ...JSON.parse(readFileSync('tools/zhuyin-fix.json', 'utf8')),
};
const dict = new Map(); let longest = 1;
for (const l of maps) { const [w, ...z] = l.trim().split(' '); if (w && z.length === [...w].length && !dict.has(w)) { dict.set(w, z); longest = Math.max(longest, z.length); } }
const single = new Map();
for (const l of base) { const [c, z] = l.split(' '); if (c && z && !single.has(c)) single.set(c, z); }
for (const l of het) { const [c, z] = l.trim().split(/\s+/); if (c && z) single.set(c, z); }
const v = await createServer({ server: { middlewareMode: true }, logLevel: 'error' });
const { childTexts } = await v.ssrLoadModule('/src/data/texts.ts'); await v.close();
const HAN = /\p{Script=Han}/u, out = {}, unsure = new Set();
for (const t of childTexts()) {
  const c = [...t], z = [];
  for (let i = 0; i < c.length; ) {
    if (!HAN.test(c[i])) { i++; continue; }
    let hit = null;
    for (let n = Math.min(8, c.length - i); n > 1 && !hit; n--) { const r = FIX[c.slice(i, i + n).join('')]; if (r) hit = [n, r.split(' ')]; }
    for (let n = Math.min(longest, c.length - i, 8); n >= 1 && !hit; n--) { const w = c.slice(i, i + n).join(''); const r = FIX[w]?.split(' ') ?? (n > 1 ? dict.get(w) : single.has(w) ? [single.get(w)] : null); if (r) hit = [n, r]; }
    if (!hit) throw new Error(`沒有讀音：${c[i]}（${t}）`);
    if (hit[0] === 1 && !FIX[c[i]] && het.some((l) => l.startsWith(c[i] + ' '))) unsure.add(`${c[i]}${hit[1][0]}：${t}`);
    // 課本標本調：一 ㄧ、不 ㄅㄨˋ
    z.push(...hit[1].map((r, k) => (c[i + k] === '一' ? 'ㄧ' : c[i + k] === '不' ? 'ㄅㄨˋ' : r))); i += hit[0];
  }
  out[t] = z.join(' ');
}
writeFileSync('src/data/zhuyin.json', '{\n' + Object.entries(out).map(([k, x]) => `  ${JSON.stringify(k)}: ${JSON.stringify(x)}`).join(',\n') + '\n}\n');
console.log(`${Object.keys(out).length} 句`);
if (process.argv.includes('-v')) console.log([...unsure].join('\n'));
