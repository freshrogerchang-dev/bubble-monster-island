import { INK, line, S, thin } from './svg';

/** 小鎮的道具，全部 100×100，原創。第一次進小鎮才載入。 */
const rect = (x: number, y: number, w: number, h: number, r: number, c: string, s = S): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${s}/>`;
const dot = (x: number, y: number, r: number, c: string, s = ''): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${s}/>`;
const path = (d: string, c: string, s = S): string => `<path d="${d}" fill="${c}" ${s}/>`;
const smile = (x: number, y: number, k = 1): string =>
  `${dot(x - 7 * k, y, 2.6 * k, '#3b2a24')}${dot(x + 7 * k, y, 2.6 * k, '#3b2a24')}${line(`M${x - 5 * k} ${y + 6 * k}Q${x} ${y + 11 * k} ${x + 5 * k} ${y + 6 * k}`, 2.4)}`;
const lamp = (on: 'red' | 'green'): string =>
  rect(28, 4, 44, 76, 14, '#5b5f6e') + dot(50, 24, 15, on === 'red' ? '#ff5b4d' : '#7c4a48', thin) + dot(50, 58, 15, on === 'green' ? '#6fe08a' : '#48684f', thin)
  + (on === 'red' ? rect(44, 21, 12, 6, 3, '#fff', '') : line('M44 58L49 63L57 52', 4)) + rect(45, 80, 10, 18, 2, '#8a8f9e', thin);

/** 動物的眼睛：醒著、睡著、害怕或難過 */
const eyes = (x: number, y: number, gap: number, how: 'open' | 'shut' | 'wide' | 'sad', k = 1): string => [-1, 1].map((d) => {
  const cx = x + d * gap;
  if (how === 'shut') return line(`M${cx - 5 * k} ${y}Q${cx} ${y + 5 * k} ${cx + 5 * k} ${y}`, 3);
  if (how === 'wide') return dot(cx, y, 7 * k, '#fff', thin) + dot(cx, y, 3 * k, '#3b2a24');
  return dot(cx, y, 3.6 * k, '#3b2a24') + dot(cx + 1.3 * k, y - 1.3 * k, 1.2 * k, '#fff') + (how === 'sad' ? line(`M${cx - d * 5 * k} ${y - 9 * k}L${cx + d * 5 * k} ${y - 5 * k}`, 2.6) : '');
}).join('');
const monkey = (sad: boolean): string => `${path('M28 78Q50 64 72 78Q80 98 50 98Q20 98 28 78Z', '#b07a4f')}${[17, 83].map((x) => dot(x, 44, 13, '#b07a4f', S) + dot(x, 44, 6.5, '#f3d3b0')).join('')}${dot(50, 44, 33, '#b07a4f', S)}${path('M50 30Q34 16 27 34Q22 50 32 62Q50 80 68 62Q78 50 73 34Q66 16 50 30Z', sad ? '#dfe3a8' : '#f6d9b8', thin)}${eyes(50, 42, 12, sad ? 'sad' : 'open')}${dot(47, 52, 1.6, '#3b2a24')}${dot(53, 52, 1.6, '#3b2a24')}${line(sad ? 'M40 65Q50 57 60 65' : 'M39 58Q50 70 61 58', 3)}${sad ? path('M30 50Q36 59 30 62Q24 59 30 50Z', '#8fcdea', thin) : path('M44 12Q50 2 56 12', 'none', thin)}`;
const panda = (how: 'shut' | 'wide' | 'open'): string => `${path('M22 74Q50 58 78 74Q92 98 50 98Q8 98 22 74Z', '#fff')}${path('M20 76Q30 70 40 78Q42 92 28 94Q14 90 20 76ZM80 76Q70 70 60 78Q58 92 72 94Q86 90 80 76Z', '#55505e', thin)}${dot(23, 20, 12, '#55505e', S)}${dot(77, 20, 12, '#55505e', S)}<ellipse cx="50" cy="42" rx="37" ry="32" fill="#fff" ${S}/>${[-1, 1].map((d) => `<ellipse cx="${50 + d * 16}" cy="42" rx="10" ry="12" transform="rotate(${d * -24} ${50 + d * 16} 42)" fill="#55505e"/>`).join('')}${how === 'shut' ? line('M29 43Q34 48 39 43M61 43Q66 48 71 43', 3).replaceAll(INK, '#fff') : [-1, 1].map((d) => dot(50 + d * 15, 41, how === 'wide' ? 6.5 : 5, '#fff') + dot(50 + d * 15, 41, how === 'wide' ? 2.4 : 3, '#3b2a24')).join('')}<ellipse cx="50" cy="53" rx="5" ry="3.5" fill="#3b2a24"/>${how === 'wide' ? `<ellipse cx="50" cy="64" rx="5" ry="6" fill="#8a4a44" ${thin}/>` : line('M43 60Q50 66 57 60', 3)}`;

export const PROPS = {
  monkey: monkey(false), monkeysad: monkey(true),
  panda: panda('shut'), pandahappy: panda('open'), pandascared: panda('wide'),
  elephant: `${path('M26 58Q24 96 30 96H42V84H58V96H70Q76 96 74 58Z', '#a9b9d2')}${[-1, 1].map((d) => `<ellipse cx="${50 + d * 31}" cy="40" rx="18" ry="24" fill="#a9b9d2" ${S}/><ellipse cx="${50 + d * 32}" cy="41" rx="10" ry="15" fill="#f4c3cf"/>`).join('')}${dot(50, 36, 27, '#b8c7dd', S)}${eyes(50, 32, 12, 'open', 1.1)}${path('M38 54L32 62L42 60ZM62 54L68 62L58 60Z', '#fff', thin)}${line('M50 46V68Q50 82 64 78', 18)}${line('M50 46V68Q50 82 64 78', 12).replaceAll(INK, '#b8c7dd')}${line('M45 56H55M45 64H55', 2)}`,
  hippo: `${path('M22 58Q18 96 26 97H40V90H60V97H74Q82 96 78 58Z', '#b7a3cf')}${dot(28, 14, 7, '#b7a3cf', S)}${dot(72, 14, 7, '#b7a3cf', S)}<ellipse cx="50" cy="32" rx="28" ry="23" fill="#c4b1da" ${S}/><ellipse cx="50" cy="58" rx="40" ry="22" fill="#d3c3e4" ${S}/>${eyes(50, 26, 13, 'open', 1.1)}${dot(36, 49, 3.4, '#6d5688')}${dot(64, 49, 3.4, '#6d5688')}${line('M24 62Q50 78 76 62', 3.5)}${rect(34, 67, 8, 8, 2, '#fff', thin)}${rect(58, 67, 8, 8, 2, '#fff', thin)}`,
  trex: `${path('M60 40Q84 52 97 84Q78 74 70 80L74 97H58L54 86H44L42 97H26L32 76Q24 60 36 44Z', '#7cc08a')}${path('M36 58Q40 78 54 84Q42 86 34 74Q30 64 36 58Z', '#dff0c0', '')}${path('M8 28Q8 6 36 5Q64 4 64 30Q66 46 52 50H28L30 40H12Q8 36 8 28Z', '#7cc08a')}${path('M12 40L30 40L28 50Q18 52 12 40Z', '#ef8f8a', thin)}${path('M13 34L17 41L21 34L25 41L29 34L33 41L37 34Z', '#fff', thin)}${dot(38, 20, 7, '#fff', thin)}${dot(37, 21, 3.4, '#3b2a24')}${dot(14, 18, 1.8, '#3b2a24')}${line('M38 60L28 64M40 66L30 71', 4.5)}${[[56, 12], [66, 26], [72, 44], [84, 58]].map(([x, y]) => path(`M${x} ${y}l9 -7l1 12Z`, '#ffb35c', thin)).join('')}`,
  fossil: `${rect(6, 88, 88, 10, 3, '#a9704a')}${line('M46 88V62M72 88V66', 4)}${[8, 3.6].map((w, i) => { const b = line('M34 34Q52 30 62 44Q76 58 94 60M44 40V62M52 40V66M60 46V66M68 54V68M58 66L52 86M68 66L74 86M40 50L30 54', w); return i ? b.replaceAll(INK, '#f8edd2') : b; }).join('')}${path('M4 24Q6 6 28 6Q46 8 44 28Q42 38 30 38H10Q4 34 4 24Z', '#f8edd2')}${dot(28, 20, 6, '#6b4a3a')}${dot(11, 19, 2.2, '#6b4a3a')}${path('M8 32L11 39L15 32L19 39L23 32L27 39L31 32Z', '#fff', thin)}${path('M12 42H32Q30 50 20 49Q13 48 12 42Z', '#f8edd2', thin)}`,
  notouch: `${line('M50 64V98M34 97H66', 6)}${rect(12, 4, 76, 62, 9, '#fff8e2')}${path('M38 46V28a4 4 0 0 1 8 0V22a4 4 0 0 1 8 0V26a4 4 0 0 1 8 0V44Q62 56 51 56Q42 56 38 46Z', '#ffd9b8', thin)}<circle cx="50" cy="35" r="26" fill="none" stroke="#e4483c" stroke-width="6"/><path d="M32 17L68 53" stroke="#e4483c" stroke-width="6" stroke-linecap="round"/>`,
  binoculars: `${rect(40, 34, 20, 20, 4, '#6b6f7e', thin)}${path('M16 26H38L42 78H8Z', '#5b7fb5')}${path('M62 26H84L92 78H58Z', '#5b7fb5')}${rect(14, 16, 26, 14, 5, '#3f4657', thin)}${rect(60, 16, 26, 14, 5, '#3f4657', thin)}<ellipse cx="25" cy="78" rx="18" ry="9" fill="#bfe8f5" ${S}/><ellipse cx="75" cy="78" rx="18" ry="9" fill="#bfe8f5" ${S}/>`,
  camera: `${path('M34 22H66L72 34H28Z', '#6b6f7e', thin)}${rect(6, 32, 88, 54, 10, '#ee9384')}${dot(50, 60, 21, '#fff', S)}${dot(50, 60, 13, '#6fa8d6', thin)}${dot(45, 55, 4, '#fff')}${rect(72, 40, 14, 8, 3, '#fff3b8', thin)}`,
  photo: `${rect(8, 6, 84, 88, 4, '#fff')}${rect(16, 14, 68, 58, 2, '#bfe3f5', thin)}${path('M20 72Q22 30 50 28Q78 30 80 72Z', '#8edbc4', thin)}${eyes(50, 48, 11, 'wide', 1.2)}${line('M30 84H70', 3)}`,
  minitrain: `${path('M8 70V42Q8 34 18 34H44V14H86Q92 14 92 20V70Z', '#6cbf84')}${rect(52, 22, 32, 22, 4, '#dff1fb', thin)}${rect(16, 14, 12, 22, 3, '#e4483c', thin)}${rect(38, 8, 58, 9, 4, '#ffd166', thin)}${rect(4, 66, 92, 11, 4, '#ffd166', thin)}${dot(12, 50, 6, '#fff3b8', thin)}${[24, 50, 78].map((x) => dot(x, 82, 11, '#5b5f6e', S) + dot(x, 82, 4, '#fff')).join('')}${smile(30, 48, 0.9)}`,
  bird: `${path('M14 46Q18 22 42 24Q56 26 62 40L94 34L78 56Q70 78 44 76Q16 72 14 46Z', '#7fb8ee')}${path('M36 48Q58 34 70 50Q58 68 40 62Z', '#5b95d6', thin)}${path('M15 42L2 48L16 52Z', '#ffb35c', thin)}${dot(28, 40, 4, '#3b2a24')}${dot(29.5, 38.5, 1.3, '#fff')}${line('M40 76V88M52 75V87', 3.5)}`,
  poop: `${path('M50 10Q58 30 74 34Q94 40 84 58Q96 78 70 80Q58 96 44 82Q14 88 18 62Q4 44 28 36Q44 30 50 10Z', '#fbfbf2')}${path('M44 46Q58 38 62 52Q62 66 48 64Q36 58 44 46Z', '#b9c49a', '')}`,
  stink: `${[26, 50, 74].map((x) => [11, 6].map((w, i) => { const l = line(`M${x} 88Q${x - 14} 70 ${x} 52Q${x + 14} 34 ${x} 14`, w); return i ? l.replaceAll(INK, '#b9d36a') : l; }).join('')).join('')}`,
  fence: `${[10, 32, 54, 76].map((x) => path(`M${x} 92V24L${x + 7} 14L${x + 14} 24V92Z`, '#d9a26a')).join('')}${rect(2, 36, 96, 10, 3, '#c08a55', thin)}${rect(2, 66, 96, 10, 3, '#c08a55', thin)}`,
  bus: `${rect(3, 18, 94, 58, 12, '#ffd166')}${rect(3, 52, 94, 12, 0, '#f2955b', thin)}${[10, 31, 52].map((x) => rect(x, 26, 17, 20, 5, '#dff1fb', thin)).join('')}${rect(74, 26, 17, 46, 4, '#dff1fb', thin)}${dot(24, 78, 11, '#5b5f6e', S)}${dot(24, 78, 4, '#fff')}${dot(68, 78, 11, '#5b5f6e', S)}${dot(68, 78, 4, '#fff')}`,
  car: `${path('M8 66Q6 50 24 48L36 30Q40 26 48 26H62Q70 26 75 32L84 48Q95 50 94 66Q94 72 88 72H14Q8 72 8 66Z', '#ee8272')}${path('M34 47L42 34H54V47ZM60 47V34H64Q68 34 71 38L76 47Z', '#dff1fb', thin)}${dot(28, 73, 11, '#5b5f6e', S)}${dot(28, 73, 4, '#fff')}${dot(74, 73, 11, '#5b5f6e', S)}${dot(74, 73, 4, '#fff')}${dot(90, 58, 4, '#fff3b8', thin)}`,
  redlight: lamp('red'), greenlight: lamp('green'),
  phone: `${rect(28, 8, 44, 84, 9, '#5b5f6e')}${rect(34, 17, 32, 60, 3, '#bfe8f5', thin)}${dot(50, 84, 3.5, '#fff')}${smile(50, 42, 1.1)}`,
  panel: `${rect(20, 6, 60, 88, 10, '#d5d9e3')}${[22, 50, 78].map((y, i) => [36, 64].map((x) => dot(x, y, 10, i === 1 && x === 36 ? '#ffe27a' : '#fff', thin)).join('')).join('')}`,
  mask: `${path('M20 36Q50 22 80 36V60Q50 86 20 60Z', '#bfe3f7')}${line('M20 40Q4 42 8 54Q12 60 20 57M80 40Q96 42 92 54Q88 60 80 57', 4)}${line('M34 46H66M34 56H66', 2.5)}`,
  soap: `${rect(28, 40, 44, 52, 10, '#a9e2cf')}${rect(44, 24, 12, 16, 2, '#fff', thin)}${path('M34 14H60Q66 14 66 24H44Q34 24 34 14Z', '#fff', thin)}${path('M50 52Q64 68 50 80Q36 68 50 52Z', '#7cc4ee', thin)}`,
  sink: `${line('M62 34V16Q62 8 52 8Q42 8 42 18', 7)}${path('M10 42H90Q88 74 62 76H38Q12 74 10 42Z', '#fff')}${rect(40, 76, 20, 20, 3, '#dfe6ec', thin)}${path('M42 22Q50 34 42 38Q34 34 42 22Z', '#7cc4ee', thin)}`,
  suds: `${dot(34, 56, 20, '#eaf7fd', thin)}${dot(62, 48, 24, '#fff', thin)}${dot(54, 74, 16, '#eaf7fd', thin)}${dot(56, 40, 5, '#cfeaf8')}${dot(30, 50, 4, '#fff')}`,
  book: `${path('M50 24Q32 12 8 20V80Q32 72 50 84Q68 72 92 80V20Q68 12 50 24Z', '#fff')}${line('M50 24V82', 3)}${dot(28, 44, 9, '#ffd97a', thin)}${path('M62 56L72 36L84 56Z', '#96d8a4', thin)}${line('M18 64H40M62 66H84', 2.5)}`,
  syringe: `<g transform="rotate(-40 50 50)">${rect(28, 38, 44, 24, 5, '#e9f6fd')}${rect(28, 38, 20, 24, 4, '#a5d8f2', thin)}${line('M28 50H8M72 50H88M88 40V60M54 38V48M63 38V48', 4)}</g>`,
  star: path('M50 8L62 36L92 38L69 58L77 88L50 71L23 88L31 58L8 38L38 36Z', '#ffd95e') + smile(50, 50, 1),
  cookie: `${dot(50, 50, 36, '#e3b27a', S)}${[[38, 34], [64, 40], [44, 58], [66, 64], [30, 52], [52, 76]].map(([x, y]) => dot(x as number, y as number, 5, '#7a4d2e')).join('')}`,
  snack: `${path('M20 16L28 22L36 16L44 22L52 16L60 22L68 16L76 22L80 16V84L76 78L68 84L60 78L52 84L44 78L36 84L28 78L20 84Z', '#ee9384')}${dot(50, 50, 17, '#e3b27a', thin)}${dot(45, 45, 3, '#7a4d2e')}${dot(55, 53, 3, '#7a4d2e')}`,
  juice: `${path('M26 30H74L68 92H32Z', '#fff')}${path('M29 46H71L67 90H33Z', '#ffb35c', thin)}${line('M52 46L62 8H74', 5)}`,
  toybox: `${rect(10, 46, 80, 44, 8, '#8fc3ec')}${rect(10, 46, 80, 12, 4, '#6fa8d6', thin)}${path('M50 64L55 74L66 75L58 82L60 92L50 86L40 92L42 82L34 75L45 74Z', '#ffe27a', '')}`,
  toybear: `${dot(30, 26, 11, '#d8a878', S)}${dot(70, 26, 11, '#d8a878', S)}${dot(50, 42, 27, '#d8a878', S)}${path('M26 70Q50 54 74 70Q82 94 50 94Q18 94 26 70Z', '#d8a878')}${dot(50, 50, 9, '#f8e4cd', thin)}${dot(40, 38, 3.5, '#3b2a24')}${dot(60, 38, 3.5, '#3b2a24')}${dot(50, 47, 3.4, '#3b2a24')}`,
  toycar: `${path('M10 64V50Q10 44 18 44L28 28H64L78 44Q92 46 92 58V64Z', '#8fc3ec')}${rect(34, 33, 24, 11, 3, '#fff', thin)}${dot(30, 68, 12, '#5b5f6e', S)}${dot(72, 68, 12, '#5b5f6e', S)}`,
  shoes: `${path('M8 72V44H26Q30 58 46 62Q50 66 48 76H10Z', '#ee9384')}${path('M52 72V44H70Q74 58 90 62Q94 66 92 76H54Z', '#ee9384')}${line('M9 76H48M53 76H92', 5)}${line('M27 52L34 48M71 52L78 48', 3)}`,
  cottage: `${path('M18 46H82V90H18Z', '#fbeacb')}${path('M6 50L50 12L94 50Z', '#ee9384')}${rect(42, 60, 18, 30, 3, '#a9704a', thin)}${rect(24, 56, 13, 13, 2, '#dff1fb', thin)}${rect(65, 56, 13, 13, 2, '#dff1fb', thin)}`,
  firecracker: `${line('M50 4V92', 4)}${[14, 32, 50, 68].map((y) => [-1, 1].map((d) => `<g transform="translate(50 ${y}) rotate(${d * 38})">${rect(-6, 0, 12, 22, 3, '#e4483c', thin)}${rect(-6, 3, 12, 4, 0, '#ffd95e', '')}</g>`).join('')).join('')}${path('M50 82L54 90L62 88L57 95L50 99L43 95L38 88L46 90Z', '#ffe27a', thin)}`,
  lantern: `${line('M50 2V16M50 78V92M42 80V96M58 80V96', 3)}${path('M50 18Q92 20 92 48Q92 76 50 78Q8 76 8 48Q8 20 50 18Z', '#e4483c')}${line('M50 18V78M30 22Q16 48 30 74M70 22Q84 48 70 74', 2.5).replaceAll(INK, '#b8322a')}${rect(34, 12, 32, 9, 3, '#ffd95e', thin)}${rect(34, 75, 32, 9, 3, '#ffd95e', thin)}`,
  lion: `${path('M8 62Q0 34 22 24Q24 6 42 12Q50 2 58 12Q76 6 78 24Q100 34 92 62Q90 90 50 92Q10 90 8 62Z', '#ffc23c')}${path('M20 58Q18 32 50 28Q82 32 80 58Q78 78 50 80Q22 78 20 58Z', '#e4483c', thin)}${[34, 66].map((x) => `${dot(x, 46, 11, '#fff', thin)}${dot(x, 48, 5, '#3b2a24')}${dot(x + 2, 46, 1.8, '#fff')}`).join('')}${line('M22 34Q32 26 44 34M56 34Q68 26 78 34', 5).replaceAll(INK, '#fff')}${dot(50, 57, 6, '#ffd95e', thin)}${path('M36 66Q50 72 64 66Q62 78 50 79Q38 78 36 66Z', '#7a2f28', thin)}${path('M42 74Q50 69 58 74Q56 78 50 78Q44 78 42 74Z', '#f4a9bd', '')}${dot(27, 60, 5, '#f7a58f')}${dot(73, 60, 5, '#f7a58f')}${dot(50, 20, 6, '#7cc4ee', thin)}`,
  candybox: `${path('M8 50H92L84 86Q50 96 16 86Z', '#e4483c')}${[[24, '#8fc3ec'], [42, '#ffd97a'], [60, '#96d8a4'], [77, '#f4a9bd']].map(([x, c]) => `${path(`M${Number(x) - 13} 34L${Number(x) - 6} 40L${Number(x) - 13} 47ZM${Number(x) + 13} 34L${Number(x) + 6} 40L${Number(x) + 13} 47Z`, String(c), thin)}${dot(Number(x), 40, 9, String(c), thin)}`).join('')}${rect(6, 48, 88, 10, 4, '#ffd95e', thin)}${dot(50, 73, 8, '#ffd95e', thin)}`,
  brokenbowl: `${path('M6 58L30 54L36 68L30 86Q10 80 6 58Z', '#fff')}${path('M94 56L66 52L60 66L68 86Q90 80 94 56Z', '#fff')}${path('M42 72L50 60L56 74L48 88Z', '#fff', thin)}${line('M9 66L31 62M91 64L66 60', 3).replaceAll(INK, '#ee9384')}${line('M34 40L30 30M50 40V26M66 40L71 30', 4)}`,
  fish: `${path('M4 62Q50 40 96 62Q90 84 50 86Q10 84 4 62Z', '#fff')}${path('M18 58Q34 36 64 48L82 38Q80 56 84 68L64 62Q36 74 18 58Z', '#f2a25b', thin)}${dot(31, 55, 3, '#3b2a24')}${line('M42 48Q47 56 42 64M53 49Q57 56 53 62', 2.5)}`,
  redenvelope: `${rect(24, 8, 52, 84, 6, '#e4483c')}${path('M24 14Q50 40 76 14', 'none', thin)}${dot(50, 34, 10, '#ffd95e', thin)}${line('M50 56V78M40 62H60M42 72H58', 4).replaceAll(INK, '#ffd95e')}`,
  zongzi: `${path('M50 10Q56 10 60 18L90 74Q92 86 80 86H20Q8 86 10 74L40 18Q44 10 50 10Z', '#7fae5c')}${path('M50 12L34 86M50 12L66 86', 'none', thin)}${line('M20 60H80', 5).replaceAll(INK, '#e8d2a0')}`,
  grill: `${path('M10 42H90Q88 70 50 70Q12 70 10 42Z', '#6b6f7e')}${line('M28 68L18 94M72 68L82 94', 5)}${line('M6 42H94', 5)}${rect(24, 32, 18, 9, 4, '#b9653f', thin)}${rect(52, 32, 22, 9, 4, '#e8b04f', thin)}${path('M28 56Q34 46 40 56Q46 44 52 56Q60 46 66 56Q60 64 46 64Q32 64 28 56Z', '#ff9b4a', '')}`,
  flame: `${path('M50 6Q80 36 78 62Q76 92 50 94Q24 92 22 62Q24 48 34 40Q38 52 44 50Q36 26 50 6Z', '#ff8b3d')}${path('M50 48Q66 62 62 76Q58 88 50 88Q38 86 38 74Q40 62 50 48Z', '#ffe27a', '')}`,
  mooncake: `${dot(50, 50, 36, '#d99a52', S)}${dot(50, 50, 25, '#e7b26d', thin)}${path('M50 32L55 45L68 50L55 55L50 68L45 55L32 50L45 45Z', '#c27f3a', '')}`,
  chicken: `${path('M34 18Q66 4 80 34Q90 62 62 70Q48 74 38 62Q18 40 34 18Z', '#d9914c')}${line('M44 64L24 86', 9)}${dot(20, 84, 7, '#fff', thin)}${dot(28, 92, 7, '#fff', thin)}${path('M44 26Q56 18 66 28', 'none', 'stroke="#fff" stroke-opacity=".6" stroke-width="5" stroke-linecap="round"')}`,
  table: `${rect(4, 34, 92, 16, 7, '#d9a26a')}${rect(14, 50, 10, 44, 3, '#c08a55', thin)}${rect(76, 50, 10, 44, 3, '#c08a55', thin)}`,
  chair: `${rect(20, 6, 14, 86, 5, '#d9a26a')}${rect(20, 50, 62, 14, 6, '#ee9384')}${rect(68, 62, 11, 32, 3, '#c08a55', thin)}`,
  bench: `${rect(4, 26, 92, 13, 6, '#7cc0a0')}${rect(4, 50, 92, 14, 6, '#7cc0a0')}${rect(14, 64, 9, 28, 3, '#6b6f7e', thin)}${rect(77, 64, 9, 28, 3, '#6b6f7e', thin)}`,
  umbrella: `${line('M50 14V80Q50 92 40 92Q32 92 32 84', 5)}${path('M6 52Q8 12 50 10Q92 12 94 52Q82 42 72 52Q60 42 50 52Q40 42 28 52Q18 42 6 52Z', '#ee8272')}${path('M50 10Q34 26 28 52M50 10Q66 26 72 52', 'none', thin)}`,
  boots: `${path('M12 10H40V56Q48 60 50 76H10Z', '#ffd95e')}${path('M54 10H82V56Q92 60 94 76H52Z', '#ffd95e')}${line('M10 80H50M52 80H94M12 22H40M54 22H82', 5)}`,
  puddle: `${path('M6 62Q8 44 34 46Q50 36 66 46Q94 44 94 62Q92 78 50 78Q8 78 6 62Z', '#8fcdea')}${path('M24 58Q34 52 46 56M58 66Q68 62 78 64', 'none', 'stroke="#fff" stroke-width="4" stroke-linecap="round"')}`,
  splash: `${path('M20 90Q10 60 18 40Q28 60 34 74Q36 40 50 14Q62 40 64 74Q72 58 84 42Q90 64 80 90Z', '#a9ddf3')}`,
  broom: `<g transform="rotate(18 50 50)">${rect(45, 2, 9, 56, 4, '#c99762')}${path('M34 56H65L74 94H24Z', '#ecc46a')}${line('M42 66L38 92M50 66V92M58 66L62 92', 2.5)}</g>`,
  leaves: `${[[24, 66, '#f2a65a', -20], [50, 74, '#e4774f', 10], [74, 64, '#ecc04f', 30], [38, 46, '#e4774f', 60], [62, 44, '#f2a65a', -40]].map(([x, y, c, a]) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M-18 0Q0 -16 18 0Q0 16 -18 0ZM-18 0H14" fill="${c}" ${thin}/>`).join('')}`,
  coat: `${path('M34 14Q50 24 66 14L92 30L84 56L74 50V90H26V50L16 56L8 30Z', '#7fa8dc')}${line('M50 22V90', 3)}${dot(56, 44, 3, '#fff3b8', thin)}${dot(56, 60, 3, '#fff3b8', thin)}${path('M32 14Q50 34 68 14Q50 6 32 14Z', '#fff', thin)}`,
  scarf: `${path('M12 30Q50 58 88 30L90 48Q50 74 10 48Z', '#e8705f')}${path('M58 54H80V92H58Z', '#e8705f')}${line('M60 70H78M60 80H78', 3).replaceAll(INK, '#fff3d6')}`,
  tshirt: path('M34 16Q50 30 66 16L92 32L82 52L72 46V88H28V46L18 52L8 32Z', '#fff0a8') + smile(50, 56, 1.1),
  cup: `${path('M22 28H70V70Q68 84 46 84Q24 84 22 70Z', '#8fc3ec')}${line('M70 40Q90 38 86 54Q82 66 70 64', 6)}`,
  plate: `<ellipse cx="50" cy="56" rx="44" ry="24" fill="#fff" ${S}/><ellipse cx="50" cy="54" rx="27" ry="13" fill="#eef4f8" ${thin}/>`,
  dishes: `<ellipse cx="42" cy="72" rx="38" ry="16" fill="#fff" ${S}/><ellipse cx="42" cy="70" rx="22" ry="8" fill="#eef4f8" ${thin}/>${path('M52 24H88V54Q86 66 70 66Q54 66 52 54Z', '#8fc3ec')}`,
  backpack: `${path('M34 22Q34 6 50 6Q66 6 66 22', 'none')}${rect(18, 18, 64, 74, 18, '#8fc3ec')}${rect(28, 54, 44, 28, 8, '#6fa8d6', thin)}${line('M44 62H56', 4)}${smile(50, 34, 1.1)}`,
  bottle: `${rect(38, 6, 24, 16, 5, '#ee9384')}${rect(30, 20, 40, 72, 12, '#bfe8f5')}${path('M32 52H68V82Q66 90 58 90H42Q34 90 32 82Z', '#7cc4ee', thin)}`,
  hanky: `${rect(16, 20, 68, 62, 6, '#f7c1ce')}${path('M16 50H84M50 20V82', 'none', thin)}${dot(33, 35, 5, '#fff')}${dot(67, 66, 5, '#fff')}`,
  notebook: `${rect(20, 10, 62, 80, 6, '#c9d977')}${rect(32, 24, 38, 18, 3, '#fff', thin)}${[22, 38, 54, 70].map((y) => line(`M14 ${y}H26`, 4)).join('')}`,
  toothbrush: `<g transform="rotate(-32 50 50)">${rect(4, 46, 92, 11, 5, '#8fc3ec')}${rect(66, 28, 26, 18, 4, '#fff', thin)}${path('M64 28Q72 14 80 22Q88 12 94 28Z', '#a9e2cf', thin)}</g>`,
  bed: `${rect(4, 24, 12, 68, 5, '#c99762')}${rect(12, 56, 82, 24, 8, '#fff')}${rect(16, 42, 26, 18, 8, '#fff', thin)}${path('M40 52Q70 40 94 54V80H40Z', '#b9a3e3')}${rect(86, 78, 8, 14, 2, '#c99762', thin)}`,
  toilet: `${rect(60, 8, 26, 44, 6, '#fff')}${dot(73, 20, 4, '#8fc3ec', thin)}${path('M12 46H86Q86 70 62 76L66 94H34L38 76Q14 70 12 46Z', '#fff')}${rect(8, 40, 60, 10, 5, '#eef4f8', thin)}`,
  germ: `${Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45} 50 50)" d="M50 20V6" ${S}/>`).join('')}${dot(50, 50, 30, '#b6d85f', S)}${dot(40, 46, 4, '#3b2a24')}${dot(60, 46, 4, '#3b2a24')}${line('M34 38L44 42M66 38L56 42M40 64Q50 54 60 64', 4)}`,
  slide: `${path('M18 92V26M38 92V26M18 42H38M18 58H38M18 74H38', 'none')}${path('M30 20H46Q56 20 60 34Q70 76 96 80V92Q56 92 44 32H30Z', '#ee9384')}${path('M12 22L28 4L44 22Z', '#ffd95e')}`,
  bin: `${rect(20, 30, 60, 62, 8, '#7cc0a0')}${rect(12, 18, 76, 14, 6, '#5fa586')}${line('M38 44V80M50 44V80M62 44V80', 3.5).replaceAll(INK, '#fff')}`,
  wrapper: `${path('M14 46L28 30L44 40L60 26L74 40L88 34L80 56L88 72L66 70L50 82L36 68L16 74L24 60Z', '#f7c1ce')}${line('M40 50L60 58M44 62L58 46', 3)}`,
  butterfly: `${path('M48 50Q20 6 10 34Q8 56 46 54Q14 62 24 82Q40 94 50 58Q60 94 76 82Q86 62 54 54Q92 56 90 34Q80 6 52 50Z', '#b9a3e3')}${dot(26, 34, 6, '#fff3b8')}${dot(74, 34, 6, '#fff3b8')}${line('M50 40V72M49 40L40 24M51 40L60 24', 4)}`,
  hat: `${path('M26 58Q26 18 50 18Q74 18 74 58Z', '#ffe08a')}<ellipse cx="50" cy="62" rx="46" ry="14" fill="#ffe08a" ${S}/>${path('M27 50Q50 60 73 50L74 60Q50 70 26 60Z', '#ee8272', thin)}`,
  sunscreen: `${path('M28 18H72L66 82H34Z', '#ffb35c')}${rect(34, 80, 32, 14, 4, '#fff', thin)}${dot(50, 46, 11, '#fff3b8', thin)}`,
  water: `${path('M22 16H78L70 90H30Z', '#fff')}${path('M25 36H75L69 88H31Z', '#a4dcf3', thin)}${line('M36 48L40 76', 4).replaceAll(INK, '#fff')}`,
  soda: `${rect(28, 12, 44, 78, 9, '#a3563e')}${rect(28, 34, 44, 26, 0, '#fff', thin)}${dot(42, 46, 4, '#a3563e')}${dot(52, 42, 3, '#a3563e')}${dot(60, 50, 4, '#a3563e')}${line('M44 12H58', 6)}`,
  bowl: `${path('M10 46H90Q86 86 50 86Q14 86 10 46Z', '#ee9384')}${path('M18 44Q24 24 38 30Q50 16 62 28Q78 24 82 44Z', '#fff', thin)}`,
  spoon: `<g transform="rotate(35 50 50)"><ellipse cx="50" cy="22" rx="15" ry="18" fill="#e3e8ef" ${S}/>${rect(46, 38, 8, 56, 4, '#e3e8ef')}</g>`,
  waitsign: `${rect(14, 10, 72, 56, 8, '#fff8e2')}${line('M50 66V94M34 94H66', 6)}${path('M38 48V32a4 4 0 0 1 8 0V26a4 4 0 0 1 8 0V30a4 4 0 0 1 8 0V46Q62 58 51 58Q42 58 38 48Z', '#ffd9b8', thin)}`,
  coin: `${dot(36, 58, 26, '#ffd95e', S)}${dot(36, 58, 17, '#ffe99a', thin)}${dot(68, 38, 22, '#ffd95e', S)}${dot(68, 38, 14, '#ffe99a', thin)}`,
  paperbag: `${path('M22 26H78L84 92H16Z', '#e6c493')}${path('M36 30V18Q36 8 50 8Q64 8 64 18V30', 'none')}${smile(50, 58, 1.2)}`,
  desk: `${rect(4, 30, 92, 15, 6, '#ecc46a')}${rect(12, 45, 9, 48, 3, '#c99a43', thin)}${rect(79, 45, 9, 48, 3, '#c99a43', thin)}${rect(32, 45, 36, 13, 3, '#f7dc9b', thin)}`,
  sofa: `${rect(12, 18, 76, 46, 16, '#f2b36b')}${rect(2, 40, 22, 44, 11, '#f2b36b')}${rect(76, 40, 22, 44, 11, '#f2b36b')}${rect(20, 52, 60, 28, 8, '#f8cd97')}`,
  counter: `${rect(4, 34, 92, 60, 6, '#f7dcb4')}${rect(0, 26, 100, 14, 6, '#d9a26a')}${rect(58, 6, 30, 22, 5, '#8fc3ec', thin)}${rect(63, 11, 20, 9, 2, '#dff1fb', '')}`,
  ticket: `${path('M10 28H90V42Q80 50 90 58V72H10V58Q20 50 10 42Z', '#fff')}${line('M42 38L50 34V64M42 64H58', 5)}`,
  clock: `${dot(50, 52, 38, '#fff', S)}${line('M50 28V52L36 62', 6)}${line('M50 16V20M50 84V88M14 52H18M82 52H86', 4)}`,
  moon: path('M60 8Q30 18 30 50Q32 84 66 90Q40 98 20 76Q2 46 22 20Q38 4 60 8Z', '#ffe08a'),
  snow: `${[0, 60, 120].map((a) => `<path transform="rotate(${a} 50 50)" d="M50 10V90M50 26L40 16M50 26L60 16M50 74L40 84M50 74L60 84" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`).join('')}`,
  sweat: path('M50 12Q76 46 74 64A24 24 0 0 1 26 64Q24 46 50 12Z', '#9ad4f2'),
  bandage: `<g transform="rotate(-30 50 50)">${rect(6, 34, 88, 32, 16, '#f6cfa4')}${rect(36, 34, 28, 32, 3, '#fbe6cd', thin)}${dot(45, 45, 2, INK)}${dot(55, 45, 2, INK)}${dot(45, 55, 2, INK)}${dot(55, 55, 2, INK)}</g>`,
  steps: `${[[24, 74], [44, 54], [62, 34], [82, 16]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="6" fill="#d9b98c" ${thin}/>`).join('')}${line('M12 40L24 28M6 56L14 48', 4)}`,
  fridge: `${rect(20, 4, 60, 90, 9, '#dff1fb')}${line('M20 36H80M30 16V28M30 46V64', 4.5)}`,
  pants: `${path('M24 12H76L84 90H58L50 44L42 90H16Z', '#7fa8dc')}${line('M24 22H76', 3)}`,
  picturelist: `${rect(14, 6, 72, 88, 8, '#fff')}${rect(24, 16, 16, 18, 3, '#7cc4ee', thin)}${rect(24, 41, 16, 18, 3, '#f7c1ce', thin)}${rect(24, 66, 16, 18, 3, '#c9d977', thin)}${line('M50 26L56 32L70 18M50 51L56 57L70 43M50 76L56 82L70 68', 5).replaceAll(INK, '#4f9d7c')}`,
  basin: `${path('M8 40H92Q88 82 50 82Q12 82 8 40Z', '#8fc3ec')}<ellipse cx="50" cy="40" rx="42" ry="10" fill="#cfeaf8" ${S}/>`,
  sand: `${path('M6 84Q20 44 50 40Q80 44 94 84Z', '#ecd49a')}${dot(40, 62, 2.5, INK)}${dot(58, 70, 2.5, INK)}${dot(52, 54, 2.5, INK)}`,
  sash: `${rect(16, 8, 68, 84, 5, '#dff1fb')}${line('M50 8V92M16 50H84', 5)}`,
  bang: path('M50 4L60 30L88 16L74 42L98 54L70 60L80 90L54 72L40 96L36 68L6 74L26 52L4 34L34 36Z', '#ffe27a'),
  carrot: `${path('M44 30Q36 6 28 10M50 28Q50 2 56 6M56 30Q66 8 74 14', 'none').replace(INK, '#5f9d57')}${path('M30 32Q50 20 70 32Q68 70 50 94Q32 70 30 32Z', '#f2954a')}${line('M38 46H50M60 56H50M44 68H54', 3)}`,
  flag: `${line('M26 6V94', 7)}${path('M28 10H88L74 30L88 50H28Z', '#ee7f72')}`,
  flower: `${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="50" cy="24" rx="17" ry="20" transform="rotate(${a} 50 50)" fill="#f3a95c" ${thin}/>`).join('')}${dot(50, 50, 20, '#fff6dc', S)}${smile(50, 48)}`,
  dino: `${path('M20 30L16 4L40 20ZM80 30L84 4L60 20Z', '#b45713')}${dot(50, 54, 36, '#f58c35', S)}${dot(38, 46, 8, '#fff', thin)}${dot(62, 46, 8, '#fff', thin)}${dot(39, 47, 4, '#3b2a24')}${dot(61, 47, 4, '#3b2a24')}${line('M40 62Q50 72 60 62', 4)}`,
} as const;
export type PropId = keyof typeof PROPS;
