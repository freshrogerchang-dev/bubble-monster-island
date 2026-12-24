import table from '../data/zhuyin.json';

/** 國字右邊加直排注音。讀音由 tools/zhuyin.mjs 產生，整句對照，破音字才會對。 */
const ZY = table as Readonly<Record<string, string>>;
const HAN = /\p{Script=Han}/u;
const OPENING = '「（';
const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

function mark(z: string): string {
  const tone = /[ˊˇˋ]$/.exec(z)?.[0] ?? '';
  const letters = [...z.replace(/[ˊˇˋ˙]/g, '')];
  const cells = letters.map((l, i) => `<s>${l}${tone && i === letters.length - 1 ? `<u>${tone}</u>` : ''}</s>`);
  return `<i>${z.includes('˙') ? '<s class="light">˙</s>' : ''}${cells.join('')}</i>`;
}

/** 標點跟著前一個字、開引號跟著下一個字，換行時才不會落單 */
export function zy(text: string): string {
  const readings = (ZY[text] ?? '').split(' ');
  let k = 0;
  const groups: string[] = [];
  let lead = '';
  for (const ch of text) {
    if (HAN.test(ch)) {
      const z = readings[k++];
      groups.push(`${lead}<b>${ch}${z ? mark(z) : ''}</b>`);
      lead = '';
    } else if (OPENING.includes(ch) || !groups.length) lead += esc(ch);
    else groups[groups.length - 1] += esc(ch);
  }
  return `<span class="zy">${groups.map((g) => `<span>${g}</span>`).join('')}${lead}</span>`;
}
