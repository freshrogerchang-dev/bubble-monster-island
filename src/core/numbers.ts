export const MAX_JELLY = 10;

/** 兩個果凍合併；超過 10 就不合併，回傳 null。 */
export function merge(a: number, b: number): number | null {
  const sum = a + b;
  return a >= 1 && b >= 1 && sum <= MAX_JELLY ? sum : null;
}

/** 把果凍拆成兩個，盡量一樣大（5 → 3＋2）。1 不能再拆。 */
export function split(n: number): readonly [number, number] | null {
  if (n < 2) return null;
  const big = Math.ceil(n / 2);
  return [big, n - big];
}

export interface GiveResult {
  readonly accepted: number;
  /** 還需要幾個 */
  readonly remaining: number;
  /** 給太多時彈回來的數量，不算錯 */
  readonly rest: number;
}

export function give(need: number, value: number): GiveResult {
  const accepted = Math.max(0, Math.min(need, value));
  return { accepted, remaining: need - accepted, rest: value - accepted };
}

/** 果凍排成最多 5 個一欄，6 以上看得出是「5 和幾」。 */
export function cells(n: number): ReadonlyArray<{ readonly col: number; readonly row: number }> {
  return Array.from({ length: n }, (_, i) => ({ col: Math.floor(i / 5), row: i % 5 }));
}
