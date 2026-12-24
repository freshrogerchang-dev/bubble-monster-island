import { INK, line, S, thin, wrap } from './svg';
import { PROPS } from './props';
import type { PropId } from './props';

/** 小短片的場景，360×300。角色站在 floor 這條線上。 */
const r = (x: number, y: number, w: number, h: number, c: string, rx = 0, s = ''): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${c}" ${s}/>`;
const el = (x: number, y: number, a: number, b: number, c: string, s = ''): string => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}" ${s}/>`;
const at = (id: PropId, x: number, y: number, size: number): string => `<g transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / 100})">${PROPS[id]}</g>`;
const room = (wall: string, floor: string, extra = '', skirt = '#fff'): string =>
  `${r(0, 0, 360, 210, wall)}${r(0, 206, 360, 94, floor)}${r(0, 200, 360, 8, skirt)}<g opacity=".12">${[230, 256, 284].map((y) => r(0, y, 360, 2, INK)).join('')}</g>${extra}`;
const windowAt = (x: number, y: number, w = 76, h = 66, sky = '#bfe6f7', inner = ''): string =>
  `${r(x, y, w, h, sky, 8, S)}${inner}${line(`M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}`, 3)}`;
const cloud = (x: number, y: number, k = 1): string => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 20a12 12 0 0 1 2 -24a18 18 0 0 1 34 -2a14 14 0 0 1 2 26Z" fill="#fff" opacity=".85"/>`;
const tree = (x: number, y: number, k = 1, c = '#93cf83'): string =>
  `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-7 0L-5 -40H5L7 0Z" fill="#b98a5e" ${thin}/><circle cx="0" cy="-62" r="32" fill="${c}" ${thin}/><path d="M-16 -72Q-10 -84 2 -84" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="5" stroke-linecap="round"/></g>`;
const outdoors = (extra: string, ground = '#a9d795'): string =>
  `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3f5"/><stop offset="1" stop-color="#f4f9ea"/></linearGradient></defs>${r(0, 0, 360, 210, 'url(#sky)')}${cloud(40, 40)}${cloud(250, 28, 1.2)}${el(70, 214, 150, 50, '#c7e4bb')}${el(300, 214, 150, 62, '#b9dcae')}${r(0, 198, 360, 102, ground)}${extra}`;
const shop = (x: number, w: number, top: number, wall: string, roof: string, sign = ''): string =>
  `${r(x, top, w, 206 - top, wall, 4, thin)}${r(x + 10, top + 34, 26, 26, '#dff1fb', 5, thin)}${r(x + w - 36, top + 34, 26, 26, '#dff1fb', 5, thin)}<path d="M${x - 6} ${top + 4}L${x + 8} ${top - 22}H${x + w - 8}L${x + w + 6} ${top + 4}Z" fill="${roof}" ${thin}/>${sign}`;
const shelf = (x: number, y: number, w: number): string =>
  `${r(x, y, w, 7, '#c99762', 3, thin)}${Array.from({ length: Math.floor(w / 22) }, (_, i) => r(x + 5 + i * 22, y - 24 + (i % 3) * 3, 15, 23 - (i % 3) * 3, ['#ee9384', '#8fc3ec', '#ffd97a', '#96d8a4', '#b9a3e3'][i % 5] as string, 4, thin)).join('')}`;
const table = (x: number, y: number, w: number, cloth: string): string =>
  `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${w / 9}" fill="${cloth}" ${thin}/><path d="M${x - 6} ${y + w / 9}H${x + 6}V${y + 48}H${x - 6}Z" fill="#c08a55" ${thin}/>`;
const road = `${r(0, 226, 360, 60, '#8d919e')}${r(0, 222, 360, 6, '#e8e2d2', 0, thin)}${r(0, 284, 360, 16, '#e8e2d2', 0, thin)}`;

export interface PlaceArt { readonly art: string; readonly floor: number }
export const SETS = {
  street: { floor: 222, art: outdoors(`${shop(8, 96, 100, '#fbe3c0', '#ee9384')}${shop(118, 84, 118, '#dcecf6', '#8fc3ec')}${shop(262, 92, 92, '#e9e0f6', '#b9a3e3')}${r(0, 196, 360, 30, '#efe6d3')}${road}${[196, 218, 240, 262].map((x) => r(x, 230, 13, 52, '#fff', 2)).join('')}`) },
  stop: { floor: 250, art: outdoors(`${tree(48, 206, 1)}${tree(330, 204, 0.9, '#a9d98a')}${r(0, 196, 360, 104, '#efe6d3')}${r(0, 268, 360, 32, '#8d919e')}${r(0, 264, 360, 5, '#d8cfba')}${line('M28 250V150', 6)}${r(8, 116, 42, 40, '#ffd166', 8, S)}${at('bus', 29, 136, 30)}`) },
  businside: { floor: 262, art: `${r(0, 0, 360, 300, '#fbe9b8')}${r(0, 226, 360, 74, '#b7bfca')}${[14, 104, 194].map((x) => `${r(x, 48, 76, 74, '#c9e8f6', 10, S)}${el(x + 24, 112, 24, 12, '#b9dcae')}`).join('')}${r(286, 40, 62, 188, '#c9e8f6', 8, S)}${line('M317 40V228', 4)}${line('M0 26H360', 5)}${[60, 150, 240].map((x) => `${line(`M${x} 26V42`, 4)}<circle cx="${x}" cy="50" r="8" fill="none" ${S}/>`).join('')}${r(28, 190, 140, 18, '#8fc3ec', 8, S)}${r(28, 142, 140, 40, '#8fc3ec', 10, S)}${line('M98 142V208', 3)}${r(40, 206, 10, 44, '#7f8896', 2, thin)}${r(146, 206, 10, 44, '#7f8896', 2, thin)}` },
  store: { floor: 252, art: room('#e9f5ef', '#f0dcc0', `${r(0, 0, 360, 24, '#ee9384')}${[0, 48, 96, 144, 192, 240, 288, 336].map((x) => r(x, 0, 24, 24, '#fff')).join('')}${shelf(14, 92, 190)}${shelf(14, 140, 190)}${shelf(14, 188, 190)}${at('counter', 288, 206, 118)}`) },
  clinic: { floor: 252, art: room('#e4f1f7', '#d9e6ea', `${r(24, 40, 54, 54, '#fff', 12, thin)}<path d="M44 50H58V60H68V74H58V84H44V74H34V60H44Z" fill="#7cc0a0"/>${windowAt(258, 38)}${at('clock', 180, 58, 44)}${[110, 160, 210].map((x) => `${r(x, 164, 42, 34, '#9fd0c2', 8, thin)}${r(x, 194, 42, 12, '#7cb8a7', 5, thin)}${r(x + 6, 206, 5, 26, '#7f8896')}${r(x + 31, 206, 5, 26, '#7f8896')}`).join('')}`) },
  elevator: { floor: 256, art: room('#f1ead9', '#cfc6b6', `${r(96, 40, 168, 176, '#b7bfca', 6, S)}${r(106, 52, 74, 164, '#dfe5ec', 2, thin)}${r(180, 52, 74, 164, '#dfe5ec', 2, thin)}${r(156, 14, 48, 20, '#4f5665', 6, thin)}<path d="M174 28L180 18L186 28Z" fill="#ffd95e"/>`) },
  living: { floor: 252, art: room('#fdeccd', '#dfb583', `${windowAt(34, 42)}${r(236, 56, 98, 152, '#c99762', 6, S)}${r(248, 68, 74, 60, '#dbb07c', 5, thin)}${r(248, 138, 74, 60, '#dbb07c', 5, thin)}<circle cx="318" cy="136" r="5" fill="#ffe27a" ${thin}/>${r(140, 60, 52, 42, '#fff', 4, thin)}<path d="M146 96L160 76L170 88L178 80L188 96Z" fill="#96d8a4"/>${el(150, 270, 120, 18, '#f4c9b8')}`) },
  dining: { floor: 256, art: room('#fbe3d2', '#d8ab7c', `${windowAt(30, 40)}${shelf(230, 92, 110)}${at('fridge', 306, 170, 100)}`) },
  bath: { floor: 254, art: `${r(0, 0, 360, 300, '#d8eff3')}<g stroke="#fff" stroke-width="3">${[40, 80, 120, 160, 200].map((y) => `<path d="M0 ${y}H360"/>`).join('')}${[45, 90, 135, 180, 225, 270, 315].map((x) => `<path d="M${x} 0V206"/>`).join('')}</g>${r(0, 206, 360, 94, '#a9d3dc')}${r(0, 202, 360, 7, '#fff')}${r(228, 46, 74, 66, '#eef9fc', 14, S)}${line('M242 84L262 62', 4).replace(INK, '#fff')}` },
  yard: { floor: 254, art: outdoors(`${tree(320, 214, 1.25, '#efb35f')}${shop(18, 130, 88, '#fbeacb', '#e88f7e', r(62, 136, 40, 70, '#a9704a', 5, thin))}${r(66, 206, 34, 94, '#e8dcc0')}`) },
  gate: { floor: 254, art: outdoors(`${shop(18, 130, 88, '#fbeacb', '#e88f7e', r(62, 136, 40, 70, '#a9704a', 5, thin))}${tree(322, 212, 1.1)}${[170, 196, 222, 248, 274].map((x) => `<path d="M${x} 214V176L${x + 9} 166L${x + 18} 176V214Z" fill="#fff" ${thin}/>`).join('')}`) },
  bedroom: { floor: 256, art: room('#cdd3f0', '#c4a98e', `${windowAt(40, 34, 86, 78, '#48538c', `${at('moon', 66, 60, 30)}<circle cx="106" cy="56" r="3" fill="#fff"/><circle cx="96" cy="92" r="2.5" fill="#fff"/>`)}${at('clock', 200, 78, 46)}${el(130, 274, 110, 16, '#b9a3e3')}`) },
  grandma: { floor: 254, art: room('#f8e2d4', '#c99a6d', `${windowAt(26, 44, 70, 62)}${r(134, 40, 44, 54, '#fff', 4, thin)}<circle cx="156" cy="64" r="13" fill="#dcc8ee" ${thin}/>${r(190, 48, 38, 40, '#fff', 4, thin)}<path d="M200 80Q209 56 218 80Z" fill="#ee9384" ${thin}/>${r(262, 62, 74, 146, '#a9704a', 6, S)}<circle cx="274" cy="138" r="5" fill="#ffe27a" ${thin}/>${el(170, 272, 130, 18, '#e9b7a4')}`) },
  friend: { floor: 254, art: room('#dcefd9', '#e3c08f', `${windowAt(34, 42)}${shelf(142, 92, 90)}${r(262, 60, 76, 148, '#8fc3ec', 6, S)}<circle cx="274" cy="138" r="5" fill="#ffe27a" ${thin}/>${el(160, 272, 124, 18, '#f7d9e0')}`) },
  class: { floor: 254, art: room('#fdf0c4', '#d9c39b', `${r(86, 34, 150, 78, '#6fa589', 6, S)}${line('M106 92Q120 56 134 92M112 80H128', 4).replaceAll(INK, '#fff')}<circle cx="170" cy="72" r="16" fill="none" stroke="#ffe27a" stroke-width="4"/><path d="M200 90L214 58L228 90Z" fill="none" stroke="#f7c1ce" stroke-width="4"/>${windowAt(272, 40, 66, 66)}${['#ee9384', '#8fc3ec', '#ffd97a', '#96d8a4'].map((c, i) => `<path d="M${8 + i * 17} 22L${24 + i * 17} 22L${16 + i * 17} 40Z" fill="${c}" ${thin}/>`).join('')}`) },
  park: { floor: 252, art: outdoors(`${tree(28, 212, 1.15)}${tree(338, 206, 1)}${[120, 150, 232, 300].map((x, i) => `<g transform="translate(${x} ${206 + (i % 2) * 6})"><circle r="6" fill="${['#f4a9bd', '#ffd97a'][i % 2]}" ${thin}/><path d="M0 6V16" ${thin}/></g>`).join('')}`) },
  garden: { floor: 252, art: outdoors(`${tree(24, 210, 1.1, '#f4c1d0')}${tree(342, 208, 1.05, '#f4c1d0')}${at('flower', 92, 196, 40)}${at('flower', 268, 192, 46)}<path d="M112 200V96Q180 62 248 96V200" fill="none" stroke="#c99762" stroke-width="9" stroke-linecap="round"/>${[118, 148, 180, 212, 242].map((x, i) => `<circle cx="${x}" cy="${[96, 83, 79, 83, 96][i]}" r="11" fill="${['#2fb5a8', '#4a98ea', '#7cc23c', '#9a70e4', '#f58c35'][i]}" ${thin}/>`).join('')}`, '#b9dfa2') },
  pond: { floor: 240, art: outdoors(`${tree(26, 208, 1.1)}<ellipse cx="262" cy="262" rx="130" ry="42" fill="#e9d9ae"/><ellipse cx="262" cy="262" rx="118" ry="34" fill="#8fd0e6" ${thin}/><path d="M200 252Q216 244 232 252M280 270Q296 262 312 270" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`) },
  restaurant: { floor: 256, art: room('#f7d9c8', '#b98a63', `${[80, 180, 280].map((x) => `${line(`M${x} 0V30`, 4)}<path d="M${x - 24} 50Q${x} 14 ${x + 24} 50Z" fill="#ffd97a" ${thin}/>`).join('')}${windowAt(20, 76, 66, 56)}${table(300, 176, 90, '#fff')}${table(170, 170, 80, '#fff')}`) },
  mall: { floor: 254, art: room('#eaf2fb', '#e6e9f0', `${r(16, 52, 150, 154, '#fff', 6, S)}${r(26, 90, 130, 108, '#fdeccd', 4, thin)}${r(16, 40, 150, 26, '#ee9384', 6, thin)}${at('toybear', 60, 164, 54)}${at('toycar', 116, 172, 50)}${at('counter', 298, 200, 100)}${r(262, 96, 72, 28, '#7cc0a0', 8, thin)}<circle cx="298" cy="105" r="3" fill="#fff"/><path d="M294 111H300V119H304" fill="none" stroke="#fff" stroke-width="4"/>`) },
} as const satisfies Record<string, PlaceArt>;
export type SetId = keyof typeof SETS;
export const setSvg = (id: SetId): string => wrap(360, 300, SETS[id].art);

/** 小鎮地圖上的房子 */
export const buildingSvg = (roof: string, wall: string, sign: PropId | 'none'): string =>
  wrap(120, 110, `<ellipse cx="60" cy="102" rx="54" ry="7" fill="#3f5a3a" opacity=".15"/><path d="M18 48H102V100H18Z" fill="${wall}" ${S}/><path d="M8 52L24 18H96L112 52Z" fill="${roof}" ${S}/><path d="M24 18H96L99 26H21Z" fill="#fff" opacity=".35"/><rect x="28" y="62" width="22" height="20" rx="4" fill="#dff1fb" ${thin}/><path d="M66 100V70Q78 58 90 70V100Z" fill="#a9704a" ${thin}/><circle cx="60" cy="34" r="21" fill="#fffdf6" ${S}/>${sign === 'none' ? '' : at(sign, 60, 34, 28)}`);
