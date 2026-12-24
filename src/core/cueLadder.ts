/**
 * 提示階梯：孩子沒注意到時，提示一級一級增加；越來越會注意時，起始提示就越來越少。
 * 0 自然線索 1 線索重複 2 夥伴看過去 3 夥伴走過去指、目標發亮 4 夥伴示範
 */
export type CueLevel = 0 | 1 | 2 | 3 | 4;

/** 每一級停留多久（毫秒）才升到下一級。最後一級停留完就由夥伴一起完成。 */
export const CUE_DWELL_MS: Readonly<Record<CueLevel, number>> = {
  0: 6000, 1: 5000, 2: 5000, 3: 6000, 4: 6000,
};

/** 新類型從「夥伴看過去」開始，先讓孩子成功，再慢慢撤掉提示。 */
export const FIRST_START: CueLevel = 2;
const MAX_START = 3;
export const HISTORY_LIMIT = 30;

const clampLevel = (n: number, max: number): CueLevel => Math.max(0, Math.min(max, n)) as CueLevel;

/**
 * 依過去「在第幾級才注意到」算出下一次的起始級數。
 * 沒有用到額外提示 → 少給一級；用到第 3 級以上 → 多給一級；中間 → 不變。
 */
export function startLevel(history: readonly number[]): CueLevel {
  let start: CueLevel = FIRST_START;
  for (const noticedAt of history) {
    if (noticedAt <= start) start = clampLevel(start - 1, MAX_START);
    else if (noticedAt >= 3) start = clampLevel(start + 1, MAX_START);
  }
  return start;
}

export type LadderSignal = 'none' | 'raised' | 'assist';

export class CueLadder {
  level: CueLevel;
  private elapsed = 0;
  private finished = false;

  constructor(start: CueLevel) {
    this.level = start;
  }

  /** 回傳 raised 表示要演出新一級提示；assist 表示夥伴直接帶孩子完成。 */
  tick(deltaMs: number): LadderSignal {
    if (this.finished) return 'none';
    this.elapsed += deltaMs;
    if (this.elapsed < CUE_DWELL_MS[this.level]) return 'none';
    this.elapsed = 0;
    if (this.level === 4) {
      this.finished = true;
      return 'assist';
    }
    this.level = (this.level + 1) as CueLevel;
    return 'raised';
  }
}

export function averageLevel(history: readonly number[], last = 5): number | null {
  const recent = history.slice(-last);
  if (!recent.length) return null;
  return recent.reduce((a, b) => a + b, 0) / recent.length;
}
