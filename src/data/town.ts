import data from './scenarios.json';
import { FILMS } from './films';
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
export function nextAt(list: readonly Scenario[], seen: Readonly<Record<string, number>>, last = ''): Scenario | undefined {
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
/** 短片用到的所有字，拿來找需要載入哪些角色和道具 */
export const namesIn = (f: Film): string[] => [f.cast, f.open, ...Object.values(f.then)].join(' ').split(/[\s;]+/);
/** 角色在短片裡說的話 */
export const spokenIn = (f: Film): string[] =>
  [f.open, ...Object.values(f.then)].flatMap(parseFilm).filter((c) => c.verb === 'say').map((c) => c.args.slice(1).join(' '));
