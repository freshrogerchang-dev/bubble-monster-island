import data from './scenarios.json';
import { FILMS } from './films';
import { LINES } from './lines';
import type { Film } from './films';
import type { PropId } from '../art/props';

export type Season = 'all' | 'spring' | 'summer' | 'autumn' | 'winter';
export interface Choice { readonly id: string; readonly ok: boolean; readonly text: string }
export interface Scenario {
  readonly id: string; readonly place: string; readonly season: Season;
  readonly q: string; readonly ok: string; readonly retry: string;
  readonly choices: readonly Choice[];
}
export const SCENARIOS = data as readonly Scenario[];

export interface Place { readonly id: string; readonly name: string; readonly roof: string; readonly wall: string; readonly sign: PropId }
export const PLACES: readonly Place[] = [
  { id: 'newyear', name: '過年', roof: '#e4483c', wall: '#fff0d0', sign: 'lantern' },
  { id: 'zoo', name: '動物園', roof: '#6cbf84', wall: '#f7efd2', sign: 'elephant' },
  { id: 'play', name: '一起玩', roof: '#f5b26b', wall: '#fff3d6', sign: 'dino' },
  { id: 'home', name: '家裡', roof: '#ee9384', wall: '#fbeacb', sign: 'bed' },
  { id: 'grandma', name: '奶奶家', roof: '#b9a3e3', wall: '#f6effb', sign: 'mooncake' },
  { id: 'friend', name: '朋友家', roof: '#8fc3ec', wall: '#e6f3e3', sign: 'toybear' },
  { id: 'kindergarten', name: '幼兒園', roof: '#c9d977', wall: '#fdf0c4', sign: 'book' },
  { id: 'park', name: '公園', roof: '#96d8a4', wall: '#eaf7e2', sign: 'slide' },
  { id: 'crossing', name: '過馬路', roof: '#8d919e', wall: '#efe6d3', sign: 'redlight' },
  { id: 'bus', name: '公車', roof: '#ffd166', wall: '#fff3cf', sign: 'bus' },
  { id: 'store', name: '商店', roof: '#f2955b', wall: '#e9f5ef', sign: 'snack' },
  { id: 'restaurant', name: '餐廳', roof: '#e8705f', wall: '#f7d9c8', sign: 'bowl' },
  { id: 'clinic', name: '診所', roof: '#7cc0a0', wall: '#e4f1f7', sign: 'mask' },
];
export const scenarioById = (id: string): Scenario | undefined => SCENARIOS.find((s) => s.id === id);
/** 選項出現時先問孩子。題目已經問過「怎麼做呢？」，或是換做法時，就問要選哪一個 */
export const askFor = (s: Scenario, tries: number): string => (tries > 0 || s.q.endsWith('？') ? LINES.askWhich : LINES.askHow);
export const filmOf = (s: Scenario): Film => {
  const f = FILMS[s.id];
  if (!f) throw new Error(`沒有短片：${s.id}`);
  return f;
};

export const seasonOf = (month: number): Season =>
  month >= 3 && month <= 5 ? 'spring' : month >= 6 && month <= 8 ? 'summer' : month >= 9 && month <= 11 ? 'autumn' : 'winter';

/** 這個地方現在能玩的題目：全年的加上當季的 */
export function openAt(place: string, season: Season, everySeason = false): readonly Scenario[] {
  return SCENARIOS.filter((s) => s.place === place && (everySeason || s.season === 'all' || s.season === season));
}
/** 先玩沒看過的；都看過就挑看最少次的，並避開剛剛那一題 */
export function nextAt<T extends { readonly id: string }>(list: readonly T[], seen: Readonly<Record<string, number>>, last = ''): T | undefined {
  const pool = list.length > 1 ? list.filter((s) => s.id !== last) : list;
  return [...pool].sort((a, b) => (seen[a.id] ?? 0) - (seen[b.id] ?? 0))[0];
}

/** 一段劇本拆成指令 */
export interface Cue { readonly verb: string; readonly args: readonly string[]; readonly wait: boolean }
export function parseFilm(src: string): Cue[] {
  return src.split(';').map((s) => s.trim()).filter(Boolean).map((s) => {
    const wait = !s.startsWith('&');
    const [verb = '', ...args] = (wait ? s : s.slice(1)).split(/\s+/);
    return { verb, args, wait };
  });
}
/** 選了不合適的做法以後，鏡頭要看誰：旁白提到的人，不然就是心情最不好的人 */
const CALLED: readonly (readonly [string, readonly string[]])[] = [
  ['奶奶', ['grandma']], ['爸爸', ['papa']], ['媽媽', ['mama']], ['阿姨', ['auntie']], ['店員', ['clerk']], ['服務生', ['clerk']], ['工作人員', ['clerk']], ['醫生', ['doctor']], ['老師', ['teacher']], ['小安', ['anan']], ['寶寶', ['baby']],
  ['一號', ['ball1']], ['二號', ['ball2']], ['三號', ['ball3']], ['四號', ['ball4']], ['五號', ['ball5']], ['朋友', ['mimi', 'kiki', 'bobo']], ['同學', ['kiki', 'mimi']],
];
const WORST = ['cry', 'pain', 'scared', 'sad', 'angry', 'tired', 'surprised', 'calm', 'happy', 'sleep'];
export function whoFeels(retry: string, moods: Readonly<Record<string, string>>): string {
  const worst = (names: readonly string[]): string | undefined => names.filter((n) => n in moods).sort((a, b) => WORST.indexOf(moods[a] ?? '') - WORST.indexOf(moods[b] ?? ''))[0];
  const said = CALLED.filter(([w]) => retry.includes(w)).sort(([a], [b]) => retry.indexOf(a) - retry.indexOf(b)).map(([, n]) => worst(n.filter((x) => x !== 'bobo'))).find(Boolean);
  if (said) return said;
  const other = worst(Object.keys(moods).filter((n) => n !== 'bobo')) ?? 'bobo';
  // 波波自己受了苦（滑倒、淋濕、肚子痛），就看波波
  const hurt = /濕|冷得|好熱|身體|肚子|滑倒|跌倒|燙到|牙齒/.test(retry) || (['cry', 'pain', 'tired'].includes(moods['bobo'] ?? '') && worst(['bobo', other]) === 'bobo' && moods[other] !== moods['bobo']);
  return hurt && 'bobo' in moods ? 'bobo' : other;
}
/** 結果的特寫：鏡頭靠近，演出他的心情 */
export function feelFilm(who: string, mood: string): string {
  const act: Record<string, string> = {
    cry: `sfx cry; emit drop ${who} 4; shake ${who}`, sad: `sfx droop; emit drop ${who} 2; shake ${who}`, scared: `shake ${who}; emit sweat ${who} 4`,
    angry: `sfx grumble; hop ${who}; emit bang ${who} 3`, pain: `shake ${who}; emit bang ${who} 3`, tired: `sfx droop; emit sweat ${who} 3; shake ${who}`,
  };
  return `zoom ${who} 1.45; ${act[mood] ?? `mood ${who} surprised; hop ${who}; emit sweat ${who} 2`}; wait 500; wide`;
}
/** 旁白說到動物，就看那隻動物（牠是道具，不是角色） */
const ANIMALS: readonly (readonly [string, string])[] = [['猴子', 'monkey'], ['貓熊', 'panda']];
export const animalIn = (retry: string, has: (name: string) => boolean): string | undefined => ANIMALS.find(([w, id]) => retry.startsWith(w) && has(id))?.[1];
export const animalFilm = (id: string): string => `zoom ${id} 1.45; sfx cry; emit drop ${id} 3; shake ${id}; shake ${id}; wait 400; wide`;
/** 特寫會用到、但短片裡不一定有的圖 */
export const FEEL_ART = ['sweat', 'bang'] as const;

/** 短片用到的所有字，拿來找需要載入哪些角色和道具 */
export const namesIn = (f: Film): string[] => [f.cast, f.open, ...Object.values(f.then)].join(' ').split(/[\s;]+/);
/** 角色在短片裡說的話 */
export const spokenIn = (f: Film): string[] =>
  [f.open, ...Object.values(f.then)].flatMap(parseFilm).filter((c) => c.verb === 'say').map((c) => c.args.slice(1).join(' '));
