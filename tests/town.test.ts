import { describe, expect, it } from 'vitest';
import { cardPic } from '../src/art/pics';
import { FILMS as _F } from '../src/data/films';
import { PLACES as _P } from '../src/data/town';
import { SETS, setSvg } from '../src/art/places';
import type { SetId } from '../src/art/places';
import { PROPS } from '../src/art/props';
import { ICONS, MOODS, SCENERY, SPECIES, TOWNSFOLK } from '../src/art/svg';
import { parseSave, freshSave, recordTown } from '../src/core/save';
import { childTexts } from '../src/data/texts';
import { animalFilm, animalIn, askFor, feelFilm, filmOf, nextAt, openAt, parseFilm, scenarioById, SCENARIOS, seasonOf, whoFeels } from '../src/data/town';
import { GUESSES, modelLevel, playById, playsAt, SAYS, wholeSay } from '../src/data/plays';
import { CHATS, LOOKS, LOUDNESS, STOPS, VOICES } from '../src/data/games';
import { MEETINGS, meetingsFor } from '../src/park3d/shows';
import voice from '../src/data/voice.json';
import zhuyin from '../src/data/zhuyin.json';
import { zy } from '../src/ui/zy';

const people = new Set<string>([...SPECIES, ...TOWNSFOLK]);
const art = new Set<string>([...Object.keys(PROPS), ...Object.keys(ICONS), ...Object.keys(SCENERY)]);
const moods = new Set<string>(MOODS);
const VERBS = new Set('walk to mood look hop tilt shake put del hold drop swap say think emit hearts zoom wide sfx wait rain snow add size quake merge'.split(' '));

/** 不用畫面，照順序走一遍劇本，看有沒有叫到不在場的角色或道具 */
function rehearse(src: string, cast: Set<string>, props: Set<string>): string[] {
  const bad: string[] = [];
  const need = (n: string | undefined, kind: 'actor' | 'thing'): void => {
    if (!n || !(cast.has(n) || (kind === 'thing' && props.has(n)))) bad.push(`「${n}」不在場`);
  };
  const number = (n: string | undefined): void => { if (n === undefined || Number.isNaN(Number(n))) bad.push(`不是數字：${n}`); };
  for (const { verb, args: [a, b, c, d, e] } of parseFilm(src)) {
    if (!VERBS.has(verb)) bad.push(`不認得 ${verb}`);
    if (['walk', 'mood', 'look', 'hop', 'say', 'think', 'size'].includes(verb)) need(a, 'actor');
    if (['to', 'tilt', 'shake', 'hearts', 'hold', 'drop', 'del', 'swap', 'zoom'].includes(verb)) need(a, 'thing');
    if (verb === 'mood' && !moods.has(b ?? '')) bad.push(`沒有表情 ${b}`);
    if (verb === 'look' && !cast.has(b ?? '') && !props.has(b ?? '')) number(b);
    if (['walk', 'tilt', 'size'].includes(verb)) number(b);
    if (verb === 'to') { number(b); number(c); }
    if (verb === 'hold') need(b, 'actor');
    if (verb === 'think' && !people.has(b ?? '') && !art.has(b ?? '')) bad.push(`沒有圖 ${b}`);
    if (verb === 'emit') { if (!art.has(a ?? '')) bad.push(`沒有圖 ${a}`); need(b, 'thing'); }
    if (verb === 'swap' && !art.has(b ?? '')) bad.push(`沒有圖 ${b}`);
    if (verb === 'put') { if (!art.has(a ?? '')) bad.push(`沒有圖 ${a}`); number(b); if (c !== 'f') number(c); number(d); props.add(e ?? a ?? ''); }
    if (verb === 'add') { if (!people.has(a ?? '')) bad.push(`沒有角色 ${a}`); cast.add(a ?? ''); }
    if (verb === 'merge') { need(a, 'actor'); need(b, 'actor'); if (!people.has(c ?? '')) bad.push(`沒有角色 ${c}`); cast.delete(a ?? ''); cast.delete(b ?? ''); cast.add(c ?? ''); }
    if (verb === 'del') props.delete(a ?? '');
  }
  return bad;
}

describe('小鎮情境題', () => {
  it('111 題，每題至少一個合適做法，每個選項都有圖卡和短片', () => {
    expect(SCENARIOS).toHaveLength(111);
    expect(Object.keys(_F).sort()).toEqual(SCENARIOS.map((s) => s.id).sort());
    for (const s of SCENARIOS) {
      const f = filmOf(s);
      const ids = s.choices.map((c) => c.id).sort();
      expect(s.choices, s.id).toHaveLength(3);
      expect(s.choices.filter((c) => c.ok).length, s.id).toBeGreaterThan(0);
      expect(Object.keys(f.pics).sort(), s.id).toEqual(ids);
      expect(Object.keys(f.then).sort(), s.id).toEqual(ids);
      expect(_P.some((p) => p.id === s.place), s.id).toBe(true);
      for (const p of Object.values(f.pics)) expect(cardPic(p)).toContain('<svg');
    }
  });
  it('劇本排演：不會叫到不在場的角色或沒有的道具', () => {
    for (const s of SCENARIOS) {
      const f = filmOf(s);
      expect(SETS[f.set], s.id).toBeTruthy();
      const cast = f.cast.split(';').map((x) => x.trim().split(/\s+/));
      for (const [n, , m] of cast) { expect(people.has(n ?? ''), `${s.id} ${n}`).toBe(true); if (m) expect(moods.has(m)).toBe(true); }
      for (const [k, then] of Object.entries(f.then)) {
        const on = new Set(cast.map((x) => x[0] ?? ''));
        const props = new Set<string>();
        expect([...rehearse(f.open, on, props), ...rehearse(then, on, props)], `${s.id} → ${k}`).toEqual([]);
      }
    }
  });
  it('場景圖沒有重複屬性', () => {
    for (const id of Object.keys(SETS) as SetId[]) for (const t of setSvg(id).match(/<[a-zA-Z][^>]*>/g) ?? []) {
      const names = [...t.matchAll(/\s([\w:-]+)=/g)].map((m) => m[1]);
      expect(new Set(names).size, `${id} ${t.slice(0, 80)}`).toBe(names.length);
    }
  });
  it('只出現全年和當季的題目；家長可以全部打開', () => {
    expect(seasonOf(1)).toBe('winter');
    expect(seasonOf(7)).toBe('summer');
    expect(openAt('park', 'winter').some((s) => s.season === 'summer')).toBe(false);
    expect(openAt('park', 'winter', true)).toHaveLength(12);
    for (const p of _P) for (const q of ['spring', 'summer', 'autumn', 'winter'] as const) expect(openAt(p.id, q).length, p.id).toBeGreaterThan(1);
  });
  it('先玩沒看過的，而且不連續重複', () => {
    const save = freshSave();
    const list = openAt('home', 'winter');
    let last = '';
    for (let i = 0; i < list.length * 2; i++) {
      const s = nextAt(list, save.town, last);
      expect(s?.id).not.toBe(last);
      last = s?.id ?? '';
      recordTown(save, last, 0);
      if (i === list.length - 1) expect(Object.keys(save.town)).toHaveLength(list.length);
    }
    expect(parseSave(JSON.stringify(save))).toEqual(save);
  });
});

describe('注音與語音', () => {
  const table = zhuyin as Record<string, string>;
  it('每一句的每個國字都有合法的注音', () => {
    for (const t of childTexts()) {
      const han = [...t].filter((c) => /\p{Script=Han}/u.test(c));
      const z = (table[t] ?? '').split(' ');
      expect(z.length, t).toBe(han.length);
      for (const x of z) expect(x, t).toMatch(/^[ㄅ-ㄙ]?[ㄧㄨㄩ]?[ㄚ-ㄦ]?[ˊˇˋ˙]?$/);
      expect((zy(t).match(/<b>/g) ?? []).length).toBe(han.length);
      expect((zy(t).match(/<i>/g) ?? []).length).toBe(han.length);
    }
  });
  it('容易讀錯的字', () => {
    const has = (t: string, z: string): void => expect(table[t], t).toContain(z);
    has('他睡著了。', 'ㄓㄠˊ');
    has('我很生氣，請還給我。', 'ㄏㄨㄢˊ');
    has('好棒！睡前刷牙上廁所，早點睡才會長高高。', 'ㄓㄤˇ ㄍㄠ ㄍㄠ');
    has('好棒！垃圾丟進垃圾桶，公園好乾淨。', 'ㄌㄜˋ ㄙㄜˋ');
    has('對！先下後上，大家都方便。', 'ㄉㄚˋ ㄐㄧㄚ');
    has('累了', 'ㄌㄟˋ');
    has('我們一起數數，好嗎？', 'ㄕㄨˇ ㄕㄨˋ');
    has('離得很遠，要大大聲，他才聽得到。', 'ㄊㄧㄥ ㄉㄜ˙ ㄉㄠˋ');
  });
  it('錄音對照表都對得到遊戲裡的句子', () => {
    const all = new Set(childTexts());
    for (const [t, v] of Object.entries(voice as unknown as Record<string, [string, number]>)) {
      expect(all.has(t), t).toBe(true);
      expect(v[1]).toBeGreaterThan(300);
    }
  });
});

describe('立體公園', () => {
  it('第一次演前三段，看過以後換新的三段', () => {
    const ids = (seen: Record<string, number>): string[] => meetingsFor(seen).map((m) => m.id);
    expect(ids({})).toEqual(['play.ask_join', 'play.said_no', 'play.turn']);
    expect(ids({ 'play.ask_join': 1, 'play.said_no': 1, 'play.turn': 1 })).toEqual(['play.alone', 'play.stop', 'play.i_say_no']);
  });
  it('每一段的選項都有演出', () => {
    for (const m of MEETINGS) expect(Object.keys(m.then).sort()).toEqual(scenarioById(m.id)?.choices.map((c) => c.id).sort());
  });
});

describe('選擇和結果', () => {
  it('選項出現時先問孩子；題目已經問過就問要選哪一個', () => {
    const s = (id: string): NonNullable<ReturnType<typeof scenarioById>> => { const x = scenarioById(id); if (!x) throw new Error(id); return x; };
    expect(askFor(s('newyear.lion'), 0)).toBe('要怎麼辦呢？');
    expect(askFor(s('newyear.lion'), 1)).toBe('你覺得要選哪一個呢？');
    expect(askFor(s('crossing.red_light'), 0)).toBe('你覺得要選哪一個呢？');
  });
  it('每個不合適的做法都有短片，最後的特寫看得到被影響的人', () => {
    for (const s of SCENARIOS) {
      const f = filmOf(s);
      for (const c of s.choices.filter((x) => !x.ok)) {
        expect(parseFilm(f.then[c.id] ?? '').length, `${s.id} → ${c.id}`).toBeGreaterThan(4);
        const mood: Record<string, string> = Object.fromEntries(f.cast.split(';').map((x) => { const [n = '', , m = 'calm'] = x.trim().split(/\s+/); return [n, m]; }));
        for (const q of [...parseFilm(f.open), ...parseFilm(f.then[c.id] ?? '')]) { if (q.verb === 'mood') mood[q.args[0] ?? ''] = q.args[1] ?? ''; if (q.verb === 'add') mood[q.args[0] ?? ''] ??= 'calm'; }
        const who = whoFeels(s.retry, mood);
        expect(Object.keys(mood)).toContain(who);
        expect(rehearse(feelFilm(who, mood[who] ?? 'calm'), new Set([who]), new Set()), s.id).toEqual([]);
      }
    }
    expect(animalIn('猴子吃了餅乾，好不舒服。再想一次。', (n) => n === 'monkey')).toBe('monkey');
    expect(animalIn('猴子吃了餅乾，好不舒服。再想一次。', () => false)).toBeUndefined();
    expect(rehearse(animalFilm('panda'), new Set(), new Set(['panda']))).toEqual([]);
    expect(whoFeels('手和衣服都臭臭的，好不舒服。再想一次。', { bobo: 'pain', mama: 'surprised' })).toBe('bobo');
    expect(whoFeels('奶奶有點難過，我們再試一次。', { bobo: 'cry', grandma: 'sad', mama: 'cry' })).toBe('grandma');
    expect(whoFeels('全身濕答答了，再選一次。', { bobo: 'pain', mama: 'surprised' })).toBe('bobo');
  });
});

describe('猜猜看和換你說', () => {
  it('9 段猜猜看、11 句換你說，圖卡和短片都齊全', () => {
    expect(playsAt('guess')).toHaveLength(9);
    expect(playsAt('say')).toHaveLength(11);
    for (const p of [...GUESSES, ...SAYS]) {
      expect(playById(p.id)).toBe(p);
      expect(SETS[p.film.set], p.id).toBeTruthy();
      const cast = new Set(p.film.cast.split(';').map((x) => x.trim().split(/\s+/)[0] ?? ''));
      expect([...cast].every((n) => people.has(n)), p.id).toBe(true);
      expect(rehearse(`${p.film.open}; ${p.film.then['next'] ?? ''}`, cast, new Set()), p.id).toEqual([]);
      for (const pic of Object.values(p.film.pics)) expect(cardPic(pic)).toContain('<svg');
    }
    for (const g of GUESSES) { expect(g.choices[0]?.id).toBe('next'); expect(Object.keys(g.film.pics).sort()).toEqual(g.choices.map((c) => c.id).sort()); }
    for (const s of SAYS) expect(Object.keys(s.film.pics)).toEqual(['a', 'b']);
  });
  it('拼成一句話，示範越來越少', () => {
    expect(SAYS.map(wholeSay)).toContain('我好生氣，我還想玩。');
    expect(SAYS.map(wholeSay)).toContain('我不想等，還要多久？');
    expect([0, 1, 2, 9].map(modelLevel)).toEqual([0, 1, 2, 2]);
  });
  it('從來不出現難聽的話，免得孩子跟著學', () => {
    for (const t of childTexts()) expect(t).not.toMatch(/討厭你|打你|笨蛋|走開啦/);
  });
});

describe('遊戲屋的新玩法', () => {
  const castOf = (f: { cast: string }): Set<string> => new Set(f.cast.split(';').map((x) => x.trim().split(/\s+/)[0] ?? ''));
  it('每一段的劇本都演得出來，編號不重複', () => {
    const all = [...LOOKS, ...STOPS, ...CHATS, ...VOICES];
    expect(all).toHaveLength(16);
    expect(new Set(all.map((g) => g.id)).size).toBe(16);
    for (const g of all) {
      expect(playById(g.id)).toBe(g);
      expect(SETS[g.film.set], g.id).toBeTruthy();
      expect([...castOf(g.film)].every((n) => people.has(n)), g.id).toBe(true);
      for (const [k, then] of Object.entries(g.film.then)) {
        const on = castOf(g.film), props = new Set<string>();
        const before = rehearse(g.film.open, on, props);
        // 走走停停的訊號會先演過，才演結局
        const mid = k === 'next' && 'path' in g ? rehearse(`${g.film.then['stop'] ?? ''}; ${g.film.then['go'] ?? ''}`, on, props) : [];
        expect([...before, ...mid, ...rehearse(then, on, props)], `${g.id} → ${k}`).toEqual([]);
      }
    }
  });
  it('他在看什麼：兩個目標都在場，而且看的人眼睛看得到', () => {
    for (const g of LOOKS) {
      const on = castOf(g.film), props = new Set<string>();
      rehearse(g.film.open, on, props);
      expect(on.has(g.who), g.id).toBe(true);
      expect(g.things.every((n) => props.has(n)), g.id).toBe(true);
      expect(g.eyes.every((n) => g.things.includes(n)) && g.eyes[0] !== g.eyes[1], g.id).toBe(true);
    }
  });
  it('小聲大聲：不合適的音量都有反應', () => {
    for (const v of VOICES) expect(Object.keys(v.film.then).sort(), v.id).toEqual(['next', ...LOUDNESS.map((l) => l.id).filter((i) => i !== v.fit)].sort());
  });
  it('聊聊天：朋友在場，每段都有反問，圖卡都畫得出來', () => {
    for (const c of CHATS) {
      expect(castOf(c.film).has(c.friend)).toBe(true);
      expect(c.turns.some((t) => 'ask' in t)).toBe(true);
      for (const t of c.turns) if ('replies' in t) for (const r of t.replies) expect(cardPic(r.pic)).toContain('<svg');
    }
  });
});
