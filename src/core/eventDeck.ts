import type { Rng } from './random';
import { shuffle } from './random';

export interface DeckItem {
  readonly id: string;
  readonly kind: string;
}

export interface PickInput<T extends DeckItem> {
  readonly events: readonly T[];
  /** 每個事件玩過幾次 */
  readonly counts: Readonly<Record<string, number>>;
  /** 最近發生的事件，舊的在前 */
  readonly recent: readonly string[];
  readonly disabledKinds?: readonly string[];
  readonly rng?: Rng;
}

/**
 * 選下一個事件：不和上一個相同、盡量換一種類型、沒玩過的優先。
 * 家長把所有類型都關掉時，視為全部開啟，遊戲才不會空掉。
 */
export function pickEvent<T extends DeckItem>(input: PickInput<T>): T {
  const { events, counts, recent, disabledKinds = [], rng = Math.random } = input;
  if (!events.length) throw new Error('沒有任何事件');
  const enabled = events.filter((e) => !disabledKinds.includes(e.kind));
  let pool = enabled.length ? enabled : [...events];

  const last = recent.at(-1);
  const narrow = (keep: (e: T) => boolean): void => {
    const next = pool.filter(keep);
    if (next.length) pool = next;
  };
  narrow((e) => e.id !== last);
  const lastKind = events.find((e) => e.id === last)?.kind;
  narrow((e) => e.kind !== lastKind);
  const fewest = Math.min(...pool.map((e) => counts[e.id] ?? 0));
  narrow((e) => (counts[e.id] ?? 0) === fewest);

  return shuffle(pool, rng)[0] as T;
}
