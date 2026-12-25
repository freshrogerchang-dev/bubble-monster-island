import { describe, expect, it } from 'vitest';
import { averageLevel, CueLadder, CUE_DWELL_MS, startLevel } from '../src/core/cueLadder';
import { cells, give, merge, split } from '../src/core/numbers';
import { pickEvent } from '../src/core/eventDeck';
import { freshSave, parseSave, recordEvent } from '../src/core/save';
import { EVENTS, KINDS } from '../src/data/events';
import { sentence } from '../src/data/lines';
import { critterSvg, ICONS, iconSvg, jellySvg, MOODS, SCENERY, scenerySvg, SPECIES } from '../src/art/svg';
import type { IconId, SceneryId } from '../src/art/svg';
import { byNeed, judge } from '../src/core/report';
import type { PlayLog } from '../src/core/report';
import { recordTown } from '../src/core/save';
import { GUESS_TOPICS, LESSONS, TALKS, TOPICS } from '../src/data/coach';
import { GUESSES, PLAYS, playsAt, SAYS } from '../src/data/plays';
import { SCENARIOS } from '../src/data/town';

describe('提示階梯', () => {
  it('新類型從第 2 級開始，越會注意提示越少', () => {
    expect(startLevel([])).toBe(2);
    expect(startLevel([2])).toBe(1);
    expect(startLevel([2, 1])).toBe(0);
    expect(startLevel([2, 1, 0, 0])).toBe(0);
  });
  it('需要很多提示時會加回來，但不超過 3', () => {
    expect(startLevel([2, 1, 4])).toBe(1);
    expect(startLevel([4, 4, 4, 4])).toBe(3);
  });
  it('只差一點時維持不變', () => expect(startLevel([2, 1, 2])).toBe(0));
  it('完全不操作也會走到夥伴協助，而且只觸發一次', () => {
    const ladder = new CueLadder(0);
    const signals: string[] = [];
    const total = Object.values(CUE_DWELL_MS).reduce((a, b) => a + b, 0);
    for (let t = 0; t < total * 2; t += 100) {
      const s = ladder.tick(100);
      if (s !== 'none') signals.push(s);
    }
    expect(signals).toEqual(['raised', 'raised', 'raised', 'raised', 'assist']);
  });
  it('平均只看最近幾次', () => {
    expect(averageLevel([])).toBeNull();
    expect(averageLevel([4, 4, 1, 1, 1, 1, 1])).toBe(1);
  });
});

describe('數字果凍', () => {
  it('1–10 的合併與拆開互相對得起來', () => {
    for (let n = 2; n <= 10; n++) {
      const parts = split(n);
      expect(parts).not.toBeNull();
      expect(merge(...(parts as [number, number]))).toBe(n);
    }
    expect(split(1)).toBeNull();
    expect(merge(6, 5)).toBeNull();
  });
  it('給太多會退回，給太少可以繼續給', () => {
    expect(give(3, 5)).toEqual({ accepted: 3, remaining: 0, rest: 2 });
    expect(give(3, 1)).toEqual({ accepted: 1, remaining: 2, rest: 0 });
  });
  it('超過 5 個排成第二欄', () => {
    expect(cells(7).filter((c) => c.col === 0)).toHaveLength(5);
    expect(cells(7).filter((c) => c.col === 1)).toHaveLength(2);
  });
});

describe('事件抽選', () => {
  it('玩很多次都不連續重複，也盡量不連續同一類', () => {
    const save = freshSave();
    let prev = pickEvent({ events: EVENTS, counts: {}, recent: [] });
    for (let i = 0; i < 300; i++) {
      recordEvent(save, prev.id, prev.kind, 2);
      const next = pickEvent({ events: EVENTS, counts: save.counts, recent: save.recent });
      expect(next.id).not.toBe(prev.id);
      expect(next.kind).not.toBe(prev.kind);
      prev = next;
    }
    const counts = EVENTS.map((e) => save.counts[e.id] ?? 0);
    expect(Math.min(...counts)).toBeGreaterThan(10);
  });
  it('家長關掉的類型不出現；全部關掉時仍能玩', () => {
    for (let i = 0; i < 50; i++)
      expect(pickEvent({ events: EVENTS, counts: {}, recent: [], disabledKinds: ['sound'] }).kind).not.toBe('sound');
    expect(pickEvent({ events: EVENTS, counts: {}, recent: [], disabledKinds: KINDS.map((k) => k.id) })).toBeTruthy();
  });
});

describe('存檔', () => {
  it('壞掉的內容不會讓遊戲打不開', () => {
    for (const bad of [null, '', '{', '[]', '"x"', 'null', '{"settings":5,"noticed":[1],"counts":"a"}'])
      expect(parseSave(bad)).toEqual(freshSave());
  });
  it('不合理的數值會被修正，好的資料留下', () => {
    const s = parseSave(JSON.stringify({ day: -3, counts: { bark: 2 }, noticed: { sound: [1, 9, 'x', 3] }, settings: { volume: 9 } }));
    expect(s.day).toBe(1);
    expect(s.counts).toEqual({ bark: 2 });
    expect(s.noticed).toEqual({ sound: [1, 3] });
    expect(s.settings.volume).toBe(1);
  });
  it('存了再讀回來一樣', () => {
    const s = freshSave();
    recordEvent(s, 'bark', 'sound', 1);
    expect(parseSave(JSON.stringify(s))).toEqual(s);
  });
});

describe('事件內容', () => {
  it('五種練習各有兩個以上事件或至少一個，id 不重複', () => {
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
    for (const k of KINDS) expect(EVENTS.some((e) => e.kind === k.id)).toBe(true);
  });
  it('每個情緒事件都有合適和不合適的做法，不合適的都看得到對方反應', () => {
    for (const e of EVENTS) {
      if (e.step.type !== 'act') continue;
      expect(e.step.options.some((o) => o.ok)).toBe(true);
      expect(e.step.options.some((o) => !o.ok)).toBe(true);
      for (const o of e.step.options) if (!o.ok) expect(o.reaction && o.line).toBeTruthy();
    }
  });
  it('表達事件一定有能解決問題的需求', () => {
    for (const e of EVENTS)
      if (e.step.type === 'say') {
        const { needs, solves } = e.step;
        expect(solves.length).toBeGreaterThan(0);
        expect(solves.every((n) => needs.includes(n))).toBe(true);
      }
  });
  it('句子通順', () => {
    expect(sentence('angry', 'help')).toBe('我很生氣，我要幫忙。');
    expect(sentence('tired', null)).toBe('我累了。');
    expect(sentence(null, 'rest')).toBe('我要休息。');
    expect(sentence(null, null)).toBe('');
  });
});

describe('美術', () => {
  it('每張 SVG 都沒有重複屬性，圖片才解得開', () => {
    const all = [
      ...SPECIES.flatMap((s) => MOODS.map((m) => critterSvg(s, m))),
      ...Array.from({ length: 10 }, (_, i) => jellySvg(i + 1)),
      ...(Object.keys(ICONS) as IconId[]).map(iconSvg),
      ...(Object.keys(SCENERY) as SceneryId[]).map(scenerySvg),
    ];
    for (const svg of all)
      for (const tag of svg.match(/<[a-zA-Z][^>]*>/g) ?? []) {
        const names = [...tag.matchAll(/\s([\w:-]+)=/g)].map((m) => m[1]);
        expect(new Set(names).size, tag).toBe(names.length);
      }
  });
});

describe('家長後台', () => {
  const log = (s: string): PlayLog[] => [...s].map((c, i) => ({ t: i + 1, w: c === 'x' ? 1 : 0, p: c === 'x' ? ['grab'] : [], h: c === '-' }));
  it('分得出常卡住、進步中、再觀察和沒有選', () => {
    const s = (x: string): string => judge(log(x)).status;
    expect(s('')).toBe('none');
    expect(s('o')).toBe('fine');
    expect(s('x')).toBe('watch');
    expect(s('xo')).toBe('fine');
    expect(s('xx')).toBe('often');
    expect(s('xoxo')).toBe('often');
    expect(s('xxoo')).toBe('better');
    expect(s('--')).toBe('help');
    expect(s('xxooooo')).toBe('fine'); // 只看最近五次
    expect(judge(log('xox')).wrong).toEqual([['grab', 2]]);
    expect(['o', 'x', 'xxoo', 'xx', 'xxx'].map((x) => judge(log(x))).sort(byNeed).map((v) => v.marks.length)).toEqual([3, 2, 1, 4, 1]);
  });
  it('記下每次選了什麼，最多留八次，讀回來一樣', () => {
    const save = freshSave();
    recordTown(save, 'play.turn', 1, [{ id: 'grab', auto: false }, { id: 'ask', auto: false }]);
    expect(save.log['play.turn']?.[0]).toMatchObject({ w: 1, p: ['grab'], h: false });
    recordTown(save, 'play.turn', 0, [{ id: 'ask', auto: true }]);
    expect(save.log['play.turn']?.[1]).toMatchObject({ w: 0, p: [], h: true });
    for (let i = 0; i < 10; i++) recordTown(save, 'play.turn', 0);
    expect(save.log['play.turn']).toHaveLength(8);
    expect(parseSave(JSON.stringify(save))).toEqual(save);
  });
  it('舊版的存檔補一筆；壞掉的紀錄不會讓遊戲打不開', () => {
    expect(parseSave(JSON.stringify({ town: { a: 3, b: 1 }, townTries: { a: 2 } })).log).toEqual({ a: [{ t: 0, w: 2, p: [], h: false }], b: [{ t: 0, w: 0, p: [], h: false }] });
    expect(parseSave(JSON.stringify({ log: { a: 5, b: [1, null, { w: 'x' }] } })).log).toEqual({ b: [{ t: 0, w: 0, p: [], h: false }] });
  });
  it('每一題都有說明，不漏掉也不重複', () => {
    const ids = [...TOPICS, ...GUESS_TOPICS, ...TALKS].map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of [...SCENARIOS, ...PLAYS.flatMap((p) => playsAt(p.id))]) expect(ids).toContain(s.id);
    expect(GUESS_TOPICS).toHaveLength(GUESSES.length);
    expect(TALKS.length).toBeGreaterThan(SAYS.length);
    for (const e of EVENTS) if (e.step.type === 'act') expect(TOPICS.find((x) => x.id === e.id)?.q).not.toBe(e.id);
    for (const x of TOPICS) { expect(x.good.length, x.id).toBeGreaterThan(0); expect(x.good.every(Boolean) && x.tell && x.q, x.id).toBeTruthy(); }
    for (const p of PLAYS) expect(LESSONS.some((l) => l.name === p.name), p.name).toBe(true);
  });
});
