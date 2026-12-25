import { HISTORY_LIMIT } from './cueLadder';
import { LOG_LIMIT } from './report';
import type { Pick, PlayLog } from './report';

export const SAVE_KEY = 'bubble-monster-island';
export const SAVE_VERSION = 1;

export interface Settings {
  volume: number;
  music: boolean;
  voice: boolean;
  calm: boolean;
  eventsPerDay: number;
  /** 顯示國字和注音 */
  zhuyin: boolean;
  /** 小鎮不分季節，全部題目都可以玩 */
  allSeasons: boolean;
  disabledKinds: string[];
}

export interface SaveData {
  version: number;
  day: number;
  counts: Record<string, number>;
  recent: string[];
  /** 每種覺察類型：在第幾級提示才注意到 */
  noticed: Record<string, number[]>;
  /** 孩子用「我要說」說過什麼，只留次數 */
  said: Record<string, number>;
  /** 小鎮：每一題看過幾次、最近一次換了幾個方法才選到合適的 */
  town: Record<string, number>;
  townTries: Record<string, number>;
  /** 每一題最近幾次的結果，給家長後台看 */
  log: Record<string, PlayLog[]>;
  settings: Settings;
}

export const defaultSettings = (): Settings => ({
  volume: 0.8, music: true, voice: true, calm: false, eventsPerDay: 4, zhuyin: true, allSeasons: false, disabledKinds: [],
});

export const freshSave = (): SaveData => ({
  version: SAVE_VERSION, day: 1, counts: {}, recent: [], noticed: {}, said: {}, town: {}, townTries: {}, log: {},
  settings: defaultSettings(),
});

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, fallback: number, min: number, max: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
const countMap = (v: unknown): Record<string, number> =>
  isRecord(v)
    ? Object.fromEntries(Object.entries(v).map(([k, n]) => [k, Math.floor(num(n, 0, 0, 1e6))]))
    : {};

/** 每題最近幾次。舊版沒有這份，就用「最近一次換了幾個方法」補一筆 */
function logs(v: unknown, town: Record<string, number>, tries: Record<string, number>): Record<string, PlayLog[]> {
  const out: Record<string, PlayLog[]> = {};
  if (!isRecord(v)) {
    for (const [id, n] of Object.entries(town)) if (n > 0) out[id] = [{ t: 0, w: tries[id] ?? 0, p: [], h: false }];
    return out;
  }
  for (const [id, list] of Object.entries(v)) {
    const good = (Array.isArray(list) ? list : []).filter(isRecord).slice(-LOG_LIMIT)
      .map((x): PlayLog => ({ t: num(x['t'], 0, 0, 1e14), w: Math.floor(num(x['w'], 0, 0, 99)), p: strings(x['p']).slice(0, 9), h: bool(x['h'], false) }));
    if (good.length) out[id] = good;
  }
  return out;
}

/** 存檔壞掉或缺欄位時，救得回來的留下，救不回來的用預設值，絕不讓遊戲打不開。 */
export function parseSave(raw: string | null): SaveData {
  if (!raw) return freshSave();
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return freshSave();
  }
  if (!isRecord(data)) return freshSave();
  const s = isRecord(data['settings']) ? data['settings'] : {};
  const d = defaultSettings();
  const noticed = isRecord(data['noticed'])
    ? Object.fromEntries(
        Object.entries(data['noticed']).map(([k, list]) => [
          k,
          (Array.isArray(list) ? list : [])
            .filter((n): n is number => typeof n === 'number' && n >= 0 && n <= 4)
            .slice(-HISTORY_LIMIT),
        ]),
      )
    : {};
  return {
    version: SAVE_VERSION,
    day: Math.floor(num(data['day'], 1, 1, 1e6)),
    counts: countMap(data['counts']),
    recent: strings(data['recent']).slice(-5),
    noticed,
    said: countMap(data['said']),
    town: countMap(data['town']),
    townTries: countMap(data['townTries']),
    log: logs(data['log'], countMap(data['town']), countMap(data['townTries'])),
    settings: {
      volume: num(s['volume'], d.volume, 0, 1),
      music: bool(s['music'], d.music),
      voice: bool(s['voice'], d.voice),
      calm: bool(s['calm'], d.calm),
      eventsPerDay: Math.round(num(s['eventsPerDay'], d.eventsPerDay, 2, 8)),
      zhuyin: bool(s['zhuyin'], d.zhuyin),
      allSeasons: bool(s['allSeasons'], d.allSeasons),
      disabledKinds: strings(s['disabledKinds']),
    },
  };
}

export function recordEvent(save: SaveData, id: string, kind: string, level: number): void {
  save.counts[id] = (save.counts[id] ?? 0) + 1;
  save.recent = [...save.recent, id].slice(-5);
  save.noticed[kind] = [...(save.noticed[kind] ?? []), level].slice(-HISTORY_LIMIT);
}

/** picks 是依序選過的做法；前 tries 個是不合適的 */
export function recordPlay(save: SaveData, id: string, tries: number, picks: readonly Pick[]): void {
  const one: PlayLog = { t: Date.now(), w: tries, p: picks.filter((p) => p.id).slice(0, tries).map((p) => p.id), h: picks.some((p) => p.auto) };
  save.log[id] = [...(save.log[id] ?? []), one].slice(-LOG_LIMIT);
}
export function recordTown(save: SaveData, id: string, tries: number, picks: readonly Pick[] = []): void {
  recordPlay(save, id, tries, picks);
  save.town[id] = (save.town[id] ?? 0) + 1;
  save.townTries[id] = tries;
}

/** 私密瀏覽等情況 localStorage 可能丟例外；存不了也要能玩。 */
export function loadSave(): SaveData {
  try {
    return parseSave(localStorage.getItem(SAVE_KEY));
  } catch {
    return freshSave();
  }
}

export function writeSave(save: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    /* 存不了就算了 */
  }
}
