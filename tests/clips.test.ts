import { describe, expect, it } from 'vitest';
import { clipsFor } from '../src/audio/clips';
import { FEELINGS, NEEDS, sentence } from '../src/data/lines';

describe('錄音', () => {
  it('「我要說」的每一種組合都用錄音，不用機器人聲', () => {
    for (const f of [null, ...FEELINGS.map((x) => x.id)]) for (const n of [null, ...NEEDS.map((x) => x.id)]) {
      if (!f && !n) continue;
      const text = sentence(f, n);
      expect(clipsFor(text).length, text).toBe(f && n ? 2 : 1);
    }
  });
  it('整句有錄就播整句，沒有錄音就是空的', () => {
    expect(clipsFor('好，沒關係。')).toHaveLength(1);
    expect(clipsFor('這一句沒有錄過，真的。')).toHaveLength(0);
  });
});
