/** 一題玩一次的紀錄。只存在這台裝置。 */
export interface PlayLog {
  /** 什麼時候；0 是舊版留下來的，不知道時間 */
  readonly t: number;
  /** 選了幾次不合適的做法 */
  readonly w: number;
  /** 選了哪些不合適的做法 */
  readonly p: readonly string[];
  /** 太久沒選，由遊戲帶著選 */
  readonly h: boolean;
}
export interface Pick { readonly id: string; readonly auto: boolean }

export const LOG_LIMIT = 8;
const RECENT = 5;

export type Mark = 'ok' | 'no' | 'help';
/** often 常卡住｜better 進步中｜watch 最近一次不合適，再觀察｜help 常常沒有選｜fine 沒問題｜none 還沒玩 */
export type Status = 'often' | 'better' | 'watch' | 'help' | 'fine' | 'none';
export interface Verdict {
  readonly status: Status;
  /** 最近五次，舊的在前面 */
  readonly marks: readonly Mark[];
  /** 選過的不合適做法，次數多的在前面 */
  readonly wrong: readonly (readonly [string, number])[];
  readonly last: number;
}

export function judge(all: readonly PlayLog[]): Verdict {
  const log = all.slice(-RECENT);
  const marks = log.map((x): Mark => (x.w > 0 ? 'no' : x.h ? 'help' : 'ok'));
  const count = new Map<string, number>();
  for (const x of log) for (const id of x.p) count.set(id, (count.get(id) ?? 0) + 1);
  const bad = marks.filter((m) => m === 'no').length;
  const calm = marks.length >= 2 && marks.slice(-2).every((m) => m === 'ok');
  const status: Status = !marks.length ? 'none'
    : bad >= 2 ? (calm ? 'better' : 'often')
    : marks.at(-1) === 'no' ? 'watch'
    : marks.filter((m) => m === 'help').length >= 2 ? 'help'
    : 'fine';
  return { status, marks, wrong: [...count].sort((a, b) => b[1] - a[1]), last: log.at(-1)?.t ?? 0 };
}

const ORDER: readonly Status[] = ['often', 'help', 'watch', 'better', 'fine', 'none'];
/** 最需要練習的排前面；一樣的話，不合適次數多的先 */
export function byNeed(a: Verdict, b: Verdict): number {
  const no = (v: Verdict): number => v.marks.filter((m) => m === 'no').length;
  return ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || no(b) - no(a) || b.last - a.last;
}
