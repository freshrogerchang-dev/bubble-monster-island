/** 所有原創圖案。角色 = 身體 + 表情 + 可移動的瞳孔，這樣才能演出「看向那邊」。 */
export const INK = '#6b4a3a';
export const S = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
export const thin = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
/** 同一個標籤重複寫的屬性以最後一個為準；重複屬性會讓 SVG 圖片解碼失敗。 */
const dedupe = (svg: string): string =>
  svg.replace(/<([a-zA-Z]+)((?:\s+[\w:-]+="[^"]*")+)\s*(\/?)>/g, (_all, tag: string, attrs: string, end: string) => {
    const map = new Map([...attrs.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
    return `<${tag} ${[...map].map(([k, v]) => `${k}="${v}"`).join(' ')}${end}>`;
  });
export const wrap = (w: number, h: number, body: string): string =>
  dedupe(  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);

export type Species = 'bobo' | 'mimi' | 'baby' | 'dog' | 'duck' | 'frog'
  | 'mama' | 'papa' | 'grandma' | 'auntie' | 'doctor' | 'clerk' | 'teacher' | 'stranger' | 'kiki'
  | 'anan' | 'ball1' | 'ball2' | 'ball3' | 'ball4' | 'ball5';
export type Mood =
  | 'calm' | 'happy' | 'sad' | 'cry' | 'angry' | 'scared' | 'surprised' | 'tired' | 'sleep' | 'pain';
export const SPECIES: readonly Species[] = ['bobo', 'mimi', 'baby', 'dog', 'duck', 'frog'];
/** 小鎮裡的人，第一次進小鎮才載入 */
export const TOWNSFOLK: readonly Species[] = ['mama', 'papa', 'grandma', 'auntie', 'doctor', 'clerk', 'teacher', 'stranger', 'kiki', 'anan', 'ball1', 'ball2', 'ball3', 'ball4', 'ball5'];
export const MOODS: readonly Mood[] = [
  'calm', 'happy', 'sad', 'cry', 'angry', 'scared', 'surprised', 'tired', 'sleep', 'pain',
];
export const CRITTER_W = 120;
export const CRITTER_H = 130;
export const EYES = [{ x: 45, y: 62 }, { x: 75, y: 62 }] as const;
export const hasPupils = (m: Mood): boolean => m !== 'sleep' && m !== 'pain';

const feet = (c: string): string =>
  `<ellipse cx="44" cy="121" rx="13" ry="7" fill="${c}" ${S}/><ellipse cx="76" cy="121" rx="13" ry="7" fill="${c}" ${S}/>`;
const torso = (c: string, belly: string): string =>
  `<path d="M60 22C88 22 104 50 104 80C104 108 86 119 60 119C34 119 16 108 16 80C16 50 32 22 60 22Z" fill="${c}" ${S}/><ellipse cx="60" cy="97" rx="24" ry="16" fill="${belly}"/><path d="M34 42Q41 32 51 30" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="5" stroke-linecap="round"/>`;

const apron = (c: string): string => `<path d="M40 88H80L84 116Q60 122 36 116Z" fill="${c}" ${thin}/>`;
/**
 * 球球龍（原創）：有幾顆圓球，就是數字幾；肚子上也有數字。和 tools/blender/balls.py 的 3D 模型同一家人。
 * 球一樣大、一深一淺；身體往上捲，舞台才放得下五顆。
 */
const BALLS: Record<number, readonly [string, string, string]> = {
  1: ['#2fb5a8', '#8fe3d9', '#137a70'], 2: ['#4a98ea', '#a6d1fa', '#1f5fa8'], 3: ['#7cc23c', '#c6e98e', '#4a8519'],
  4: ['#9a70e4', '#d2bcf9', '#5f39a3'], 5: ['#f58c35', '#fcca92', '#b45713'],
};
const DIGIT: Record<number, string> = {
  1: 'M-6 -7L2 -12V12', 2: 'M-8 -6Q-6 -13 1 -12Q9 -11 7 -3Q5 2 -8 12H9', 3: 'M-7 -10Q0 -15 6 -9Q8 -2 -1 -1Q9 0 7 8Q2 15 -8 9',
  4: 'M4 12V-12L-9 4H10', 5: 'M7 -12H-6L-7 -2Q3 -6 7 2Q8 11 -1 12Q-6 12 -8 8',
};
const COIL = [[0, 0], [93, 0], [162, -63], [162, -156], [103, -227]] as const;
const TAIL = [[1, 0.1], [1, 0.1], [1, -0.35], [0.75, -0.65], [-0.9, -0.45]] as const;
export const countOf = (s: Species): number => (s.startsWith('ball') ? Number(s.slice(4)) : 0);
/** 球球龍的畫布比別人大；ox 是頭的中心、top 是往上多出來的高度 */
export function dinoBox(n: number, left = false): { readonly w: number; readonly h: number; readonly ox: number; readonly top: number } {
  const w = 120 + Math.max(...COIL.slice(0, n).map((c) => c[0])) + 40;
  const top = 26 + Math.max(0, ...COIL.slice(0, n).map((c) => -c[1])) + (n > 3 ? 22 : 0);
  return { w, h: CRITTER_H + top, ox: left ? w - 60 : 60, top };
}
const dino = (n: number, left = false): string => {
  const [main, light, dark] = BALLS[n] ?? ['#fff', '#fff', INK];
  const m = left ? -1 : 1;
  const at = COIL.slice(0, n).map(([x, y]) => [60 + x * m, 66 + y] as const);
  const [tx, ty] = at[n - 1] ?? [60, 66];
  const [dx, dy] = TAIL[n - 1] ?? [1, 0];
  const len = Math.hypot(dx, dy);
  const [ux, uy] = [(dx * m) / len, dy / len];
  const p = (along: number, side: number): string => `${(tx + ux * along - uy * side).toFixed(1)} ${(ty + uy * along + ux * side).toFixed(1)}`;
  const paws = (x: number): string => `<ellipse cx="${x - 19}" cy="121" rx="14" ry="8" fill="${dark}" ${S}/><ellipse cx="${x + 19}" cy="121" rx="14" ry="8" fill="${dark}" ${S}/>`;
  const orb = (i: number): string => {
    const [x, y] = at[i] ?? [60, 66];
    return `<circle cx="${x}" cy="${y}" r="52" fill="${i % 2 ? light : main}" ${S}/><path d="M${x - 34} ${y - 20}Q${x - 24} ${y - 36} ${x - 8} ${y - 40}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="6" stroke-linecap="round"/>`;
  };
  return `<path d="M${p(44, -17)}L${p(76, 0)}L${p(44, 17)}Z" fill="${dark}" ${S}/>${at.slice(0, 2).map(([x]) => paws(x)).join('')}${at.map((_, i) => orb(n - 1 - i)).join('')}`
    + `<path d="M26 26L22 -8L48 15ZM94 26L98 -8L72 15Z" fill="${dark}" ${S}/><ellipse cx="60" cy="97" rx="29" ry="20" fill="#fff6dc" ${thin}/><path transform="translate(60 97) scale(1.12)" d="${DIGIT[n] ?? ''}" fill="none" stroke="#33241e" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
};
/** 球球龍的臉小一點、高一點，把肚子留給數字 */
export const DINO_FACE = { k: 0.8, y: -30.6 } as const;
const BODY: Record<Species, string> = {
  ball1: dino(1), ball2: dino(2), ball3: dino(3), ball4: dino(4), ball5: dino(5),
  anan: `${feet('#b98a5e')}${torso('#f0d3ae', '#fff4e2')}<path d="M22 46Q26 12 60 12Q94 12 98 46Q60 32 22 46Z" fill="#7cb98c" ${S}/><path d="M18 48Q60 32 102 48" fill="none" stroke="#5a9a6d" stroke-width="9" stroke-linecap="round"/><circle cx="60" cy="10" r="8" fill="#fffbe8" ${thin}/>`,
  bobo: `<path d="M44 26Q38 12 32 10M76 26Q82 12 88 10" fill="none" ${S}/><circle cx="31" cy="10" r="7" fill="#fff3b8" ${thin}/><circle cx="89" cy="10" r="7" fill="#fff3b8" ${thin}/>${feet('#7cc9b8')}${torso('#a5e0d2', '#dcf6ef')}`,
  mimi: `<path d="M26 44L24 12L50 27ZM94 44L96 12L70 27Z" fill="#f3aebf" ${S}/>${feet('#e88fa6')}${torso('#f7c1ce', '#fdeaef')}`,
  baby: `<path d="M60 24Q52 10 62 6Q70 8 64 15" fill="none" ${S}/>${feet('#eec25e')}${torso('#fbe08f', '#fff6d6')}`,
  dog: `<path d="M98 100Q118 92 112 74" fill="none" ${S} stroke-width="8"/>${feet('#c99762')}${torso('#e6b988', '#fbecd8')}<path d="M32 34Q8 34 12 72Q28 76 36 50ZM88 34Q112 34 108 72Q92 76 84 50Z" fill="#b27e4f" ${S}/><ellipse cx="60" cy="74" rx="7" ry="5" fill="${INK}"/>`,
  duck: `<path d="M60 24Q54 8 64 8Q66 16 62 22" fill="#fff0a8" ${thin}/>${feet('#f0944d')}${torso('#fff0a8', '#fffbe2')}<path d="M18 82Q6 92 20 104M102 82Q114 92 100 104" fill="none" ${S}/><path d="M42 80Q60 70 78 80Q60 94 42 80Z" fill="#f5a65b" ${thin}/>`,
  frog: `<circle cx="42" cy="34" r="17" fill="#a9d98a" ${S}/><circle cx="78" cy="34" r="17" fill="#a9d98a" ${S}/>${feet('#86bf67')}${torso('#a9d98a', '#e6f6d8')}`,
  kiki: `<path d="M34 34L30 8L52 24ZM86 34L90 8L68 24Z" fill="#a78bd6" ${S}/>${feet('#9a82c9')}${torso('#c8b5ee', '#efe8fb')}`,
  mama: `<path d="M44 26Q38 12 32 10M76 26Q82 12 88 10" fill="none" ${S}/><circle cx="31" cy="10" r="7" fill="#fff3b8" ${thin}/><circle cx="89" cy="10" r="7" fill="#fff3b8" ${thin}/>${feet('#6bb3a3')}${torso('#92d6c6', '#dcf6ef')}<path d="M40 90H80L84 116Q60 122 36 116Z" fill="#f9b8c0" ${thin}/><g transform="translate(86 34)">${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-8" r="6" transform="rotate(${a})" fill="#ff9fb2" ${thin}/>`).join('')}<circle r="5" fill="#ffe27a"/></g>`,
  papa: `<path d="M44 26Q38 12 32 10M76 26Q82 12 88 10" fill="none" ${S}/><circle cx="31" cy="10" r="7" fill="#fff3b8" ${thin}/><circle cx="89" cy="10" r="7" fill="#fff3b8" ${thin}/>${feet('#5d9fb0')}${torso('#86c6d6', '#d9f0f5')}<path d="M54 94H66L62 102L68 116H52L58 102Z" fill="#4f86b8" ${thin}/><path d="M48 24Q54 10 62 20Q70 8 74 26" fill="#4d7f90" ${thin}/>`,
  grandma: `<circle cx="60" cy="16" r="13" fill="#e6e4ea" ${S}/>${feet('#b89fd0')}${torso('#dcc8ee', '#f6effb')}<path d="M24 48Q30 20 60 20Q90 20 96 48Q78 34 60 34Q42 34 24 48Z" fill="#e6e4ea" ${S}/><circle cx="45" cy="62" r="17" fill="#fff" fill-opacity=".35" stroke="#a8743f" stroke-width="3.5"/><circle cx="75" cy="62" r="17" fill="#fff" fill-opacity=".35" stroke="#a8743f" stroke-width="3.5"/><path d="M34 98Q60 112 86 98L90 112Q60 124 30 112Z" fill="#c48bb8" ${thin}/>`,
  auntie: `<path d="M20 74Q6 40 30 24Q60 0 90 24Q114 40 100 74Q104 88 92 90L28 90Q16 88 20 74Z" fill="#a9704a" ${S}/>${feet('#e79a7a')}${torso('#fbcfb0', '#fff0e4')}<path d="M26 46Q34 20 62 22Q88 22 94 46Q74 44 60 34Q46 46 26 46Z" fill="#a9704a" ${thin}/>`,
  doctor: `${feet('#7fa9c9')}${torso('#c3def2', '#ffffff')}<path d="M22 84Q40 92 52 90L56 118Q28 118 20 100ZM98 84Q80 92 68 90L64 118Q92 118 100 100Z" fill="#fff" ${thin}/><path d="M44 88Q46 106 58 106M76 88Q76 98 70 102" fill="none" stroke="#5b90ba" stroke-width="3.5"/><circle cx="60" cy="106" r="5" fill="#e8cf62" ${thin}/><path d="M26 40Q60 24 94 40" fill="none" stroke="#5b6f80" stroke-width="5"/><circle cx="60" cy="31" r="9" fill="#e9f3fa" ${thin}/>`,
  clerk: `${feet('#d58f56')}${torso('#f8d29c', '#fff1da')}${apron('#e8705f')}<path d="M26 40Q28 12 60 12Q92 12 94 40Z" fill="#e8705f" ${S}/><path d="M22 41Q60 30 104 44Q84 50 60 44Q40 42 22 41Z" fill="#c9503f" ${thin}/>`,
  teacher: `${feet('#93ab4e')}${torso('#d3e08c', '#f6fadf')}<path d="M34 26L50 18L60 26L70 18L86 26L76 38L60 30L44 38Z" fill="#ee9384" ${thin}/><path d="M42 92L60 100L78 92V116Q60 122 42 116Z" fill="#fff" ${thin}/><path d="M60 100V118" ${thin}/>`,
  stranger: `${feet('#8b8f9f')}${torso('#b9bdca', '#dfe1e8')}<path d="M32 34Q34 4 60 6Q86 4 88 34Z" fill="#6f7486" ${S}/><path d="M14 36Q60 22 106 36Q60 48 14 36Z" fill="#6f7486" ${S}/>`,
};

const whites = (r = 11): string => EYES.map((e) => `<circle cx="${e.x}" cy="${e.y}" r="${r}" fill="#fff" ${thin}/>`).join('');
const cheeks = (c = '#f59a8b', o = 0.55): string =>
  `<ellipse cx="29" cy="79" rx="8" ry="5" fill="${c}" opacity="${o}"/><ellipse cx="91" cy="79" rx="8" ry="5" fill="${c}" opacity="${o}"/>`;
export const line = (d: string, w = 4): string => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const mouth = (d: string, fill = '#b4553f'): string => `<path d="${d}" fill="${fill}" ${thin}/>`;

const FACE: Record<Mood, string> = {
  calm: whites() + cheeks() + line('M51 82Q60 90 69 82'),
  happy: whites() + cheeks('#f58b7a', 0.8) + mouth('M44 79Q60 84 76 79Q74 101 60 101Q46 101 44 79Z') + line('M36 45Q44 39 51 44M69 44Q76 39 84 45'),
  sad: whites() + line('M34 50L50 43M86 50L70 43', 5) + line('M48 92Q60 80 72 92', 5),
  cry: whites() + line('M34 50L50 42M86 50L70 42', 5) + mouth('M46 95Q60 74 74 95Q60 89 46 95Z')
    + `<path d="M37 72Q29 92 35 104Q43 104 43 92Z M83 72Q91 92 85 104Q77 104 77 92Z" fill="#7cc4ee" stroke="#4a90bd" stroke-width="2"/>`,
  angry: whites() + cheeks('#e4553f', 0.7) + line('M33 42L53 53M87 42L67 53', 6) + mouth('M44 94Q60 78 76 94Q60 98 44 94Z', '#fff') + line('M54 86V95M66 86V95', 2.5),
  scared: whites(13) + line('M33 44Q40 34 50 38M87 44Q80 34 70 38') + mouth('M46 88Q50 80 55 86Q60 80 65 86Q70 80 74 88Q72 99 60 99Q48 99 46 88Z')
    + `<path d="M98 36Q90 50 98 54Q106 50 98 36Z" fill="#9ad4f2" stroke="#4a90bd" stroke-width="2"/>`,
  surprised: whites(12) + line('M35 42Q43 34 51 39M85 42Q77 34 69 39') + `<ellipse cx="60" cy="90" rx="7" ry="9" fill="#b4553f" ${thin}/>`,
  tired: whites() + `<path d="M33 62A12 12 0 0 1 57 62ZM63 62A12 12 0 0 1 87 62Z" fill="#d9c3b2" ${thin}/>` + line('M52 90H68'),
  sleep: cheeks() + line('M35 62Q45 71 55 62M65 62Q75 71 85 62') + `<ellipse cx="60" cy="87" rx="5" ry="4" fill="#b4553f" ${thin}/>`,
  pain: line('M36 54L53 62L36 70M84 54L67 62L84 70', 5) + line('M44 90Q49 82 54 90Q59 98 64 90Q69 82 76 90'),
};

export const bodySvg = (s: Species, left = false): string => {
  const n = countOf(s);
  if (!n) return wrap(CRITTER_W, CRITTER_H, BODY[s]);
  const { w, h, ox, top } = dinoBox(n, left);
  return wrap(w, h, `<g transform="translate(${ox - 60} ${top})">${dino(n, left)}</g>`);
};
export const faceSvg = (m: Mood): string => wrap(CRITTER_W, CRITTER_H, FACE[m]);
export const critterSvg = (s: Species, m: Mood): string => wrap(CRITTER_W, CRITTER_H, critterPart(s, m));

/** 數字果凍：n 個圓潤小格，5 個一欄，最上面那格有臉。原創配色。 */
export const JELLY_COLORS = ['#8fd6cf', '#f4a9bd', '#c9d977', '#b9a3e3', '#f2b36b', '#8fc3ec', '#ee9384', '#96d8a4', '#e8cf62', '#c3b4ee'] as const;
export const CELL = 40;
export function jellySvg(n: number): string {
  const cols = n > 5 ? 2 : 1;
  const rows = Math.min(5, n);
  const color = JELLY_COLORS[n - 1] ?? JELLY_COLORS[0];
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = Math.floor(i / 5) * CELL + 3;
    const y = (rows - 1 - (i % 5)) * CELL + 3;
    out += `<rect x="${x}" y="${y}" width="36" height="36" rx="13" fill="${color}" ${thin}/><ellipse cx="${x + 11}" cy="${y + 9}" rx="5" ry="3" fill="#fff" opacity=".75"/>`;
    const face = i === rows - 1;
    out += face
      ? `<circle cx="${x + 12}" cy="${y + 17}" r="3.2" fill="#3b2a24"/><circle cx="${x + 24}" cy="${y + 17}" r="3.2" fill="#3b2a24"/>${line(`M${x + 13} ${y + 24}Q${x + 18} ${y + 30} ${x + 23} ${y + 24}`, 2.6)}`
      : `<circle cx="${x + 18}" cy="${y + 20}" r="4.5" fill="#fff" opacity=".6"/>`;
  }
  return wrap(cols * CELL + 2, rows * CELL + 2, out);
}

const blob = (x: number, y: number, r: number, c: string, face = 'smile'): string => {
  const e = r * 0.35;
  const mouths: Record<string, string> = {
    smile: `M${x - e} ${y + r * 0.2}Q${x} ${y + r * 0.6} ${x + e} ${y + r * 0.2}`,
    sad: `M${x - e} ${y + r * 0.5}Q${x} ${y + r * 0.1} ${x + e} ${y + r * 0.5}`,
  };
  const eyes = face === 'closed' || face === 'laugh'
    ? line(`M${x - e - 4} ${y - 2}Q${x - e} ${y + (face === 'laugh' ? -8 : 4)} ${x - e + 4} ${y - 2}M${x + e - 4} ${y - 2}Q${x + e} ${y + (face === 'laugh' ? -8 : 4)} ${x + e + 4} ${y - 2}`, 3)
    : `<circle cx="${x - e}" cy="${y - 3}" r="3" fill="#3b2a24"/><circle cx="${x + e}" cy="${y - 3}" r="3" fill="#3b2a24"/>`;
  const m = face === 'laugh'
    ? mouth(`M${x - e - 2} ${y + r * 0.15}H${x + e + 2}Q${x} ${y + r * 0.95} ${x - e - 2} ${y + r * 0.15}Z`)
    : line(mouths[face] ?? (mouths['smile'] as string), 3);
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${thin}/>${eyes}${m}`;
};
const MINT = '#a5e0d2';
const PINK = '#f7c1ce';
const waves = (x: number, y: number, n: number, c = INK): string =>
  Array.from({ length: n }, (_, i) => `<path d="M${x + i * 9} ${y - 10 - i * 6}Q${x + 9 + i * 11} ${y} ${x + i * 9} ${y + 10 + i * 6}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`).join('');
const speaker = `<path d="M16 40H32L52 24V76L32 60H16Z" fill="#9fc6e6" ${S}/>`;
const heart = (x: number, y: number, s: number): string =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6C-14 -8 -4 -18 0 -8C4 -18 14 -8 0 6Z" fill="#ee6f7c" ${thin}/>`;
const block = (x: number, y: number, c: string): string => `<rect x="${x}" y="${y}" width="28" height="28" rx="5" fill="${c}" ${thin}/>`;

/** 100×100 的圖示與道具 */
export const ICONS = {
  help: `<path d="M22 60Q30 40 46 46L60 50" fill="none" ${S} stroke-width="7"/>${blob(24, 70, 19, MINT, 'sad')}${blob(74, 56, 24, PINK)}<path d="M54 50Q48 42 40 46" fill="none" ${S} stroke-width="7"/><path d="M24 18V34M24 42V43" ${S} stroke="#e4553f" stroke-width="7"/>`,
  hug: `${blob(36, 58, 24, MINT, 'closed')}${blob(64, 58, 24, PINK, 'closed')}<path d="M30 74Q50 88 70 74" fill="none" ${S} stroke-width="7"/>${heart(50, 26, 1.2)}`,
  rest: `<rect x="8" y="62" width="84" height="22" rx="10" fill="#b9a3e3" ${S}/><rect x="10" y="50" width="32" height="18" rx="8" fill="#fff" ${thin}/>${blob(38, 48, 19, MINT, 'closed')}${line('M64 18H78L64 34H78M82 38H92L82 48H92', 4)}`,
  quiet: `${speaker}${waves(62, 50, 1)}<path d="M82 26V60M72 50L82 62L92 50" fill="none" ${S} stroke="#4f9d7c" stroke-width="7"/>`,
  more: `<path d="M78 50A28 28 0 1 1 66 27" fill="none" stroke="#4f9d7c" stroke-width="11" stroke-linecap="round"/><path d="M60 10L84 28L56 40Z" fill="#4f9d7c" ${thin}/>`,
  stop: `<path d="M33 8H67L92 33V67L67 92H33L8 67V33Z" fill="#e8705f" ${S}/><path d="M36 58V36a5 5 0 0 1 10 0V28a5 5 0 0 1 10 0V32a5 5 0 0 1 10 0V60Q66 78 50 78Q42 78 36 68L28 54a5 5 0 0 1 8 -4Z" fill="#fff" ${thin}/>`,
  tissue: `<path d="M34 46Q36 12 52 22Q66 8 66 46Z" fill="#fff" ${S}/><rect x="16" y="44" width="68" height="42" rx="8" fill="#8fc3ec" ${S}/><ellipse cx="50" cy="48" rx="22" ry="5" fill="#5b90ba"/>`,
  sit: `${blob(30, 56, 21, MINT)}${blob(70, 56, 21, PINK, 'sad')}<rect x="8" y="76" width="84" height="12" rx="6" fill="#c99762" ${S}/>${heart(50, 24, 0.9)}`,
  laugh: `${blob(56, 56, 32, MINT, 'laugh')}<path d="M28 66L6 70" ${S} stroke-width="8"/>${line('M14 20L22 28M30 10L33 21M86 10L82 20', 4)}`,
  drum: `<path d="M16 46V74Q50 94 84 74V46" fill="#ee9384" ${S}/><ellipse cx="50" cy="46" rx="34" ry="13" fill="#fff3d6" ${S}/><path d="M24 10L44 40M76 10L56 40" ${S}/><circle cx="23" cy="9" r="6" fill="#e8cf62" ${thin}/><circle cx="77" cy="9" r="6" fill="#e8cf62" ${thin}/>`,
  blanket: `<path d="M12 28Q50 14 88 28V78Q76 86 68 78Q58 88 50 78Q40 88 32 78Q22 86 12 78Z" fill="#b9a3e3" ${S}/>${[[30, 42], [54, 38], [74, 48], [40, 60], [64, 64]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#fff3b8"/>`).join('')}`,
  shout: `<path d="M12 42L56 18V82L12 58Z" fill="#f2b36b" ${S}/><path d="M20 60L26 84H38L34 66" fill="#f2b36b" ${S}/>${waves(66, 50, 3, '#e4553f')}`,
  wait: `${blob(20, 62, 17, PINK, 'sad')}${blob(80, 62, 17, MINT)}<path d="M42 62H58" stroke="${INK}" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/><circle cx="50" cy="26" r="17" fill="#fff" ${S}/>${line('M50 16V27L58 31')}`,
  poke: `${blob(66, 54, 28, PINK, 'sad')}<path d="M4 58H34a6 6 0 0 0 0 -12H4" fill="#a5e0d2" ${S}/>${line('M40 30L46 38M34 74L42 68', 4)}`,
  blocks: `${block(16, 58, '#8fc3ec')}${block(50, 58, '#ee9384')}${block(33, 29, '#c9d977')}`,
  bone: `<g transform="rotate(-25 50 50)"><path d="M28 42a11 11 0 1 0 -8 12a11 11 0 1 0 8 6H72a11 11 0 1 0 8 -6a11 11 0 1 0 -8 -12Z" fill="#fffaf0" ${S}/></g>`,
  berry: `<path d="M50 30Q54 12 70 12" fill="none" ${S}/><path d="M54 24Q70 14 78 28Q64 36 54 24Z" fill="#96d8a4" ${thin}/><circle cx="50" cy="58" r="28" fill="#e2637a" ${S}/><ellipse cx="40" cy="46" rx="7" ry="5" fill="#fff" opacity=".6"/>`,
  leaf: `<path d="M50 44V92" ${S}/><path d="M6 50Q12 12 50 12Q88 12 94 50Q80 40 66 50Q50 38 34 50Q20 40 6 50Z" fill="#86c46f" ${S}/><path d="M50 14V42" ${thin} opacity=".5"/>`,
  drop: `<path d="M50 10Q80 48 80 64A30 30 0 0 1 20 64Q20 48 50 10Z" fill="#7cc4ee" ${S}/><path d="M34 62Q34 76 46 80" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`,
  step: `<rect x="14" y="30" width="72" height="44" rx="12" fill="#c99762" ${S}/><path d="M26 44H74M26 58H60" ${thin} opacity=".4"/>`,
  ball: `<circle cx="50" cy="50" r="36" fill="#fff" ${S}/><path d="M50 14Q78 50 50 86Q22 50 50 14Z" fill="#ee9384" ${thin}/><path d="M16 40Q50 56 84 40" fill="none" ${thin}/>`,
  icecream: `<path d="M34 50L50 94L66 50Z" fill="#e6b988" ${S}/><circle cx="50" cy="36" r="24" fill="#f7c1ce" ${S}/><circle cx="50" cy="11" r="6" fill="#e2637a" ${thin}/>`,
  splat: `<path d="M8 80Q20 62 38 72Q50 56 64 72Q84 62 92 80Q70 94 50 90Q28 94 8 80Z" fill="#f7c1ce" ${S}/><path d="M52 74L74 38L84 50Z" fill="#e6b988" ${S}/>`,
  jar: `<rect x="22" y="28" width="56" height="62" rx="14" fill="#dff1fb" ${S}/><rect x="28" y="12" width="44" height="18" rx="6" fill="#ee9384" ${S}/><circle cx="40" cy="74" r="9" fill="#e8cf62" ${thin}/><circle cx="60" cy="74" r="9" fill="#b9a3e3" ${thin}/><circle cx="50" cy="57" r="9" fill="#96d8a4" ${thin}/>`,
  jaropen: `<rect x="22" y="28" width="56" height="62" rx="14" fill="#dff1fb" ${S}/><ellipse cx="50" cy="30" rx="26" ry="6" fill="#fff" ${thin}/><circle cx="40" cy="74" r="9" fill="#e8cf62" ${thin}/><circle cx="60" cy="74" r="9" fill="#b9a3e3" ${thin}/>`,
  candy: `<path d="M22 50L6 36V64ZM78 50L94 36V64Z" fill="#f2b36b" ${S}/><circle cx="50" cy="50" r="28" fill="#96d8a4" ${S}/>`,
  musicbox: `<rect x="14" y="34" width="72" height="52" rx="10" fill="#f2b36b" ${S}/><circle cx="50" cy="60" r="17" fill="#6b4a3a"/><circle cx="50" cy="60" r="8" fill="#e8cf62"/><path d="M30 34V16H70V34" fill="none" ${S}/>`,
  note: `<ellipse cx="34" cy="76" rx="16" ry="12" fill="#b9a3e3" ${S}/><path d="M50 74V16Q74 20 78 42" fill="none" ${S}/>`,
  ear: `<path d="M28 50Q24 12 54 12Q84 14 80 46Q78 62 66 70Q60 90 44 88Q32 86 34 70" fill="#f8d3b8" ${S}/>${line('M42 46Q42 28 56 28Q68 30 64 46Q58 50 56 60')}`,
  eye: `<path d="M6 50Q50 4 94 50Q50 96 6 50Z" fill="#fff" ${S}/><circle cx="50" cy="50" r="19" fill="#8fc3ec" ${thin}/><circle cx="50" cy="50" r="9" fill="#3b2a24"/>`,
  face: blob(50, 50, 42, '#fbe08f'),
  talk: `<path d="M10 14H90V70H52L30 92V70H10Z" fill="#fff" ${S}/><circle cx="32" cy="42" r="6" fill="#ee9384"/><circle cx="50" cy="42" r="6" fill="#e8cf62"/><circle cx="68" cy="42" r="6" fill="#8fc3ec"/>`,
  sun: `${Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45} 50 50)" d="M50 4V16" stroke="#e9a63c" stroke-width="8" stroke-linecap="round"/>`).join('')}<circle cx="50" cy="50" r="26" fill="#ffd97a" ${S}/>`,
  zzz: line('M20 60H44L20 86H44M56 22H84L56 54H84', 7),
  hand: `<path d="M38 60V18a8 8 0 0 1 16 0V44Q82 44 82 62Q82 94 56 94Q42 94 34 80L18 62a8 8 0 0 1 12 -10Z" fill="#fff" ${S}/>`,
  spark: `<path d="M50 6L60 40L94 50L60 60L50 94L40 60L6 50L40 40Z" fill="#ffe27a"/>`,
  cloud: `<path d="M22 74a20 20 0 0 1 2 -40a26 26 0 0 1 50 -4a22 22 0 0 1 4 44Z" fill="#b9c6d6" ${S}/>`,
  whitecloud: `<path d="M22 74a20 20 0 0 1 2 -40a26 26 0 0 1 50 -4a22 22 0 0 1 4 44Z" fill="#fff"/>`,
  tv: `<path d="M34 6L50 24L66 6" fill="none" ${S}/><rect x="8" y="22" width="84" height="62" rx="12" fill="#ee9384" ${S}/><rect x="18" y="32" width="52" height="42" rx="8" fill="#dff1fb" ${thin}/><path d="M38 42V64L56 53Z" fill="${INK}"/><circle cx="81" cy="44" r="4" fill="#fff3b8"/><circle cx="81" cy="60" r="4" fill="#fff3b8"/>`,
  bubble: `<defs><radialGradient id="b" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".6" stop-color="#bfe8f5" stop-opacity=".3"/><stop offset="1" stop-color="#b9a3e3" stop-opacity=".55"/></radialGradient></defs><circle cx="50" cy="50" r="46" fill="url(#b)" stroke="#fff" stroke-width="3"/><path d="M24 40Q28 24 42 19" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
  tulip: `<path d="M50 48V96" stroke="#6fae62" stroke-width="6" stroke-linecap="round"/><path d="M50 84Q28 82 26 64Q46 64 50 84Q54 64 74 64Q72 82 50 84Z" fill="#86c46f" ${thin}/><path d="M28 14L40 26L50 8L60 26L72 14Q80 54 50 54Q20 54 28 14Z" fill="#f4a9bd" ${S}/>`,
  heart: heart(50, 58, 2.7),
} as const;
export type IconId = keyof typeof ICONS;
export const iconSvg = (id: IconId): string => wrap(100, 100, ICONS[id]);

/** 大型佈景：[寬, 高, 內容] */
export const SCENERY = {
  house: [180, 190, `<path d="M28 84H152V182H28Z" fill="#fbeacb" ${S}/><path d="M10 92L90 16L170 92Z" fill="#e88f7e" ${S}/><circle cx="90" cy="62" r="12" fill="#dff1fb" ${thin}/><rect x="112" y="104" width="28" height="28" rx="5" fill="#dff1fb" ${thin}/><path d="M50 182V126Q72 104 94 126V182Z" fill="#7a5440"/>`],
  door: [48, 76, `<path d="M4 74V22Q24 2 44 22V74Z" fill="#8fc3ec" ${S}/><circle cx="35" cy="46" r="4" fill="#ffe27a"/>`],
  tree: [180, 230, `<path d="M76 226Q84 160 74 120H106Q98 160 108 226Z" fill="#b98a5e" ${S}/><path d="M90 8Q130 4 138 38Q176 48 164 88Q168 126 126 128Q92 146 60 128Q14 130 18 90Q2 52 42 40Q50 6 90 8Z" fill="#93cf83" ${S}/><path d="M54 62Q62 48 78 50M104 82Q118 78 126 90" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="7" stroke-linecap="round"/>`],
  bush: [150, 90, `<path d="M12 84Q-4 54 28 46Q34 14 66 24Q98 2 114 38Q152 42 138 84Z" fill="#7dbf74" ${S}/><circle cx="50" cy="56" r="5" fill="#f4a9bd"/><circle cx="92" cy="50" r="5" fill="#f4a9bd"/><circle cx="112" cy="68" r="5" fill="#f4a9bd"/>`],
  rainbow: [260, 130, ['#ee9384', '#f2b36b', '#ffe27a', '#96d8a4', '#8fc3ec', '#b9a3e3'].map((c, i) => `<path d="M${10 + i * 11} 130A${120 - i * 11} ${120 - i * 11} 0 0 1 ${250 - i * 11} 130" fill="none" stroke="${c}" stroke-width="11"/>`).join('')],
} as const satisfies Record<string, readonly [number, number, string]>;
export type SceneryId = keyof typeof SCENERY;
export const scenerySvg = (id: SceneryId): string => {
  const [w, h, body] = SCENERY[id];
  return wrap(w, h, body);
};
/** 角色片段（不含外層 svg），給選項圖卡組合用 */
export const critterPart = (s: Species, m: Mood): string => {
  const face = FACE[m] + (hasPupils(m) ? EYES.map((e) => `<circle cx="${e.x}" cy="${e.y + 1}" r="5.5" fill="#3b2a24"/>`).join('') : '');
  const n = countOf(s);
  if (!n) return BODY[s] + face;
  const { w, h, top } = dinoBox(n);
  const k = Math.min(CRITTER_W / w, CRITTER_H / h);
  return `<g transform="translate(${(CRITTER_W - w * k) / 2} ${CRITTER_H - (h - top) * k}) scale(${k})">${BODY[s]}<g transform="translate(12 -5.6) scale(${DINO_FACE.k})">${face}</g></g>`;
};
