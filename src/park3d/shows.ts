import type { Mood } from '../art/svg';
import type { SfxName } from '../audio/audio';
import type { Actor } from './actor';

export type Who = 'bobo' | 'ball1' | 'ball2' | 'ball3' | 'ball4' | 'ball5';
export type ToyId = 'ball' | 'car' | 'blocks';
/** 演出用的工具。座標以情境地點為中心：x 往右、z 往孩子這邊。 */
export interface Show {
  put(who: Who, x: number, z: number, face?: 1 | -1, mood?: Mood): Actor;
  walk(who: Who, x: number, z: number, speed?: number): Promise<unknown>;
  look(who: Who, at: Who | ToyId): void;
  mood(who: Who, m: Mood): void;
  hop(who: Who, times?: number): Promise<void>;
  shake(who: Who): Promise<void>;
  say(who: Who, text: string): Promise<void>;
  toy(id: ToyId, x: number, z: number): void;
  /** 玩具移到某處；up 是中途彈多高 */
  move(id: ToyId, x: number, z: number, ms?: number, up?: number): Promise<void>;
  emit(pic: string, who: Who, count?: number): void;
  sfx(name: SfxName): void;
  wait(ms: number): Promise<void>;
}
export interface Meeting {
  /** 小鎮的題目：文字、注音、圖卡都共用 */
  readonly id: string;
  readonly at: readonly [number, number];
  /** 鏡頭要放得下的寬度和中心 */
  readonly wide: number;
  readonly mid: number;
  readonly setup: (s: Show) => void;
  readonly open: (s: Show) => Promise<void>;
  readonly then: Readonly<Record<string, (s: Show) => Promise<void>>>;
}

export const MEETINGS: readonly Meeting[] = [
  {
    id: 'play.ask_join', at: [-0.4, -2.4], wide: 6.4, mid: -0.05,
    setup: (s) => { s.put('bobo', -2.3, 0.7); s.put('ball2', -0.75, 0, -1, 'happy'); s.put('ball3', 0.75, 0, 1, 'happy'); s.toy('ball', 0, 0.55); },
    open: async (s) => { s.look('bobo', 'ball'); for (const [w, x] of [['ball2', 0.3], ['ball3', -0.3], ['ball2', 0]] as const) { void s.hop(w); s.sfx('pop'); await s.move('ball', x, 0.55, 560, 1); } },
    then: {
      ask: async (s) => { await s.say('bobo', '我可以一起玩嗎？'); s.look('ball2', 'bobo'); await s.say('ball2', '好啊，一起玩！'); s.mood('bobo', 'happy'); await s.move('ball', -1.75, 1, 700, 1.2); void s.hop('bobo'); s.sfx('pop'); await s.move('ball', 0.3, 0.6, 700, 1.4); s.emit('heart', 'bobo'); await s.hop('ball3', 2); },
      grab: async (s) => { await s.walk('bobo', -0.4, 0.95, 5); s.sfx('whoosh'); void s.move('ball', -2.7, 1.1, 700); await s.walk('bobo', -2.6, 0.8, 4); s.mood('ball2', 'cry'); s.mood('ball3', 'angry'); s.look('ball3', 'bobo'); s.mood('bobo', 'surprised'); await s.wait(700); },
      shout: async (s) => { s.mood('bobo', 'angry'); s.emit('bang', 'bobo', 5); s.sfx('startle'); await s.hop('bobo', 2); s.mood('ball2', 'scared'); s.mood('ball3', 'surprised'); await s.wait(800); },
    },
  },
  {
    id: 'play.said_no', at: [2, -2.9], wide: 6.9, mid: 0.1,
    setup: (s) => { s.put('bobo', -1.6, 0.6); s.put('ball4', 0.1, 0, 1, 'tired'); s.put('ball1', -0.5, -1.9); },
    open: async (s) => { await s.walk('bobo', -1.15, 0.6); s.look('ball4', 'bobo'); await s.say('ball4', '我現在不想玩。'); s.mood('bobo', 'sad'); await s.wait(300); },
    then: {
      other: async (s) => { await s.say('bobo', '好，沒關係。'); s.mood('ball4', 'calm'); s.mood('bobo', 'calm'); s.look('bobo', 'ball1'); s.mood('ball1', 'happy'); await s.walk('ball1', -2.35, 0.6); s.mood('bobo', 'happy'); s.emit('heart', 'ball1'); await Promise.all([s.hop('bobo', 3), s.hop('ball1', 3)]); },
      alone: async (s) => { await s.say('bobo', '好，沒關係。'); s.mood('ball4', 'calm'); s.toy('blocks', -1.4, 1.25); s.sfx('pop'); await s.walk('bobo', -2.1, 0.8); s.look('bobo', 'blocks'); s.mood('bobo', 'happy'); s.emit('star', 'bobo', 4); await s.hop('bobo', 2); },
      pull: async (s) => { await s.walk('bobo', -0.75, 0.45, 5); await s.shake('ball4'); s.mood('ball4', 'angry'); await s.walk('ball4', 0.6, -0.2); s.look('ball4', 'bobo'); s.mood('bobo', 'surprised'); await s.wait(800); },
    },
  },
  {
    id: 'play.turn', at: [-0.6, -4], wide: 6, mid: -0.1,
    setup: (s) => { s.put('bobo', -2, 0.5); s.put('ball3', 0.3, 0, 1, 'happy'); s.toy('car', -0.3, 0.85); },
    open: async (s) => { s.look('bobo', 'car'); await s.move('car', 1.5, 0.95, 800); void s.hop('ball3'); await s.move('car', -0.3, 0.85, 800); },
    then: {
      ask: async (s) => { await s.walk('bobo', -1.5, 0.5); await s.say('bobo', '你玩完換我，好嗎？'); s.look('ball3', 'bobo'); await s.say('ball3', '好！'); await s.move('car', 1.4, 0.95, 700); await s.move('car', -1, 1.05, 900); s.mood('bobo', 'happy'); s.emit('heart', 'ball3'); await s.hop('bobo', 2); },
      grab: async (s) => { await s.walk('bobo', -0.7, 0.75, 5); s.sfx('whoosh'); void s.move('car', -2.4, 1, 600); await s.walk('bobo', -2.2, 0.6, 4); s.mood('ball3', 'cry'); s.look('ball3', 'bobo'); s.mood('bobo', 'surprised'); await s.wait(800); },
      hurry: async (s) => { s.mood('bobo', 'angry'); s.emit('clock', 'bobo', 4); await s.hop('bobo', 3); s.mood('ball3', 'pain'); await s.shake('ball3'); await s.wait(500); },
    },
  },
];
