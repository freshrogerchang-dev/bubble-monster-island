// 語音檔管理
//   node tools/voice.mjs import <清單.json>   清單是 [[文字, 音檔路徑], ...]，轉檔後放進 src/assets/voice-tw
//   node tools/voice.mjs missing              列出還沒有錄音的句子（遊戲會改用裝置內建語音）
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
const run = promisify(execFile), OUT = 'src/assets/voice-tw/', MAP = 'src/data/voice.json';
const [cmd, file] = process.argv.slice(2);
const map = existsSync(MAP) ? JSON.parse(readFileSync(MAP, 'utf8')) : {};
if (cmd === 'import') {
  mkdirSync(OUT, { recursive: true });
  const jobs = JSON.parse(readFileSync(file, 'utf8'));
  await Promise.all([0, 1, 2, 3, 4, 5].map(async () => {
    for (let j; (j = jobs.pop()); ) {
      const [text, from] = j, id = createHash('sha1').update(text).digest('hex').slice(0, 10);
      // 音量統一，避免有的句子突然比較大聲
      await run('ffmpeg', ['-y', '-v', 'error', '-i', from, '-af', 'loudnorm=I=-19:TP=-2:LRA=9', '-ac', '1', '-ar', '24000', '-c:a', 'aac', '-b:a', '40k', `${OUT}${id}.m4a`]);
      const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', `${OUT}${id}.m4a`]);
      map[text] = [id, Math.round(Number(stdout) * 1000)];
    }
  }));
  writeFileSync(MAP, '{\n' + Object.entries(map).sort(([a], [b]) => a.localeCompare(b, 'zh-TW')).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
  console.log(`已有 ${Object.keys(map).length} 句`);
} else {
  const { createServer } = await import('vite');
  const v = await createServer({ server: { middlewareMode: true }, logLevel: 'error' });
  const { childTexts } = await v.ssrLoadModule('/src/data/texts.ts'); await v.close();
  const all = childTexts(), miss = all.filter((t) => !map[t]);
  console.log(miss.join('\n')); console.error(`共 ${all.length} 句，缺 ${miss.length} 句`);
}
