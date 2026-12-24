import type * as Phaser from 'phaser';
import type { Critter } from '../actors/Critter';
import type { EventId } from '../data/events';
import { FLOOR } from './Stage';
import type { Stage } from './Stage';

type Img = Phaser.GameObjects.Image;
export interface Cast {
  readonly bobo: Critter;
  /** 要看的那一位 */
  readonly star: Critter;
  readonly others: Critter[];
  readonly props: Img[];
}
export interface Cartoon {
  open(s: Stage, n: number): Cast;
  /** choice：孩子選的做法或需求；重看時不傳，演預設的合適做法 */
  finale(s: Stage, cast: Cast, n: number, choice?: string): Promise<void>;
}

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
const cheer = async (s: Stage, ...all: Critter[]): Promise<void> => {
  s.sfx('yay');
  for (const c of all) c.setMood('happy').lookAhead().hop(3);
  await s.wait(1500);
};
/** n 個東西一個一個送到目標 */
async function feed(s: Stage, key: 'bone' | 'berry' | 'drop', from: number, to: Critter | Img, n: number, y = FLOOR - 60): Promise<void> {
  for (const i of range(n)) {
    const it = s.prop(key, from, FLOOR - 60, 40);
    s.audio.note(i);
    await s.move(it, { x: to.x, y }, 420, 'Quad.easeIn');
    it.destroy();
    if ('setMood' in to) to.hop(1, 12);
  }
}

export const CARTOONS: Readonly<Record<EventId, Cartoon>> = {
  bark: {
    open(s) {
      s.prop('bush', 318, FLOOR - 18, 110);
      const star = s.critter('dog', 262, 'sad');
      const bobo = s.critter('bobo', 86);
      bobo.look(star.x, FLOOR - 60);
      star.look(bobo.x, FLOOR - 60);
      return { bobo, star, others: [], props: [] };
    },
    async finale(s, { bobo, star }, n) {
      bobo.hop();
      await feed(s, 'bone', bobo.x, star, n);
      star.setMood('happy');
      s.sfx('bark');
      await s.wait(500);
      await s.walk(star, 158, 1000);
      s.hearts(122, FLOOR - 110);
      await cheer(s, bobo, star);
    },
  },
  knock: {
    open(s, n) {
      s.prop('house', 62, FLOOR - 78, 140);
      const bobo = s.critter('bobo', 120, 'calm', 0.8);
      const all = range(n).map((i) => s.critter('duck', 205 + i * (130 / n), 'sad', 0.55, FLOOR + (i % 2) * 12));
      for (const d of all) d.look(bobo.x, FLOOR - 50);
      bobo.look(260, FLOOR - 50);
      return { bobo, star: all[0] as Critter, others: all.slice(1), props: [] };
    },
    async finale(s, { bobo, star, others }, n) {
      const all = [star, ...others];
      for (const i of range(n)) {
        const d = all[i] as Critter;
        await feed(s, 'berry', bobo.x, d, 1, FLOOR - 36);
        s.audio.note(i);
        d.setMood('happy');
      }
      s.sfx('quack');
      bobo.setMood('happy');
      // 排隊散步
      all.forEach((d, i) => d.walk(-30 - i * 34, d.y, 3000 + i * 260));
      await s.wait(700);
      bobo.walk(-60, FLOOR, 2600);
      await s.wait(1500);
      s.sfx('quack');
      await s.wait(1300);
    },
  },
  rain: {
    open(s, n) {
      const cloud = s.prop('cloud', 180, 56, 150);
      const bobo = s.critter('bobo', 48, 'surprised', 0.75);
      const all = range(n).map((i) => s.critter('frog', 120 + i * (220 / n), 'sad', 0.6, FLOOR + (i % 2) * 14));
      bobo.look(cloud.x, cloud.y);
      const drops = range(9).map((i) => {
        const d = s.prop('drop', 110 + i * 27, 90, 13);
        void s.move(d, { y: FLOOR, repeat: -1, delay: (i * 173) % 700 }, 850, 'Linear');
        return d;
      });
      return { bobo, star: all[0] as Critter, others: all.slice(1), props: [cloud, ...drops] };
    },
    async finale(s, { bobo, star, others, props }, n) {
      const all = [star, ...others];
      const leaves: Img[] = [];
      for (const i of range(n)) {
        const f = all[i] as Critter;
        const leaf = s.prop('leaf', f.x + 6, f.y - 78, 66);
        leaves.push(leaf);
        s.audio.note(i);
        await s.pop(leaf);
        f.setMood('happy');
      }
      await s.wait(900);
      const [cloud, ...drops] = props;
      for (const d of drops) d.destroy();
      if (cloud) void s.move(cloud, { x: 460 }, 1300);
      const sun = s.prop('sun', 300, 54, 70);
      void s.pop(sun);
      const bow = s.prop('rainbow', 150, 118, 240).setAlpha(0);
      s.root.moveTo(bow, 1);
      await s.move(bow, { alpha: 0.85 }, 1000);
      for (const l of leaves) void s.move(l, { y: '-=160', alpha: 0, angle: 40 }, 900);
      await cheer(s, bobo, ...all);
    },
  },
  flower: {
    open(s) {
      const bobo = s.critter('bobo', 92, 'sad');
      const tulip = s.prop('tulip', 240, FLOOR, 96).setOrigin(0.5, 0.96).setAngle(62).setTint(0xd6c2a4);
      bobo.look(240, FLOOR - 40);
      return { bobo, star: bobo, others: [], props: [tulip] };
    },
    async finale(s, { bobo, props }, n) {
      const tulip = props[0] as Img;
      const base = tulip.scaleX;
      for (const i of range(n)) {
        await feed(s, 'drop', bobo.x + 20, tulip, 1, FLOOR - 20);
        s.audio.note(i);
        void s.move(tulip, { angle: 62 * (1 - (i + 1) / n), scale: base * (1 + (0.55 * (i + 1)) / n) }, 380, 'Back.easeOut');
        await s.wait(260);
      }
      tulip.clearTint();
      s.sfx('yay');
      bobo.setMood('happy').hop(2);
      for (const i of range(n)) {
        const t = s.prop('tulip', 150 + ((i * 67) % 190), FLOOR + 14 + (i % 2) * 16, 42);
        await s.pop(t);
      }
      await s.wait(900);
    },
  },
  ball: {
    open(s) {
      s.prop('tree', 286, FLOOR - 94, 176);
      const ball = s.prop('ball', 262, 84, 44);
      const star = s.critter('mimi', 176, 'sad', 0.85);
      const bobo = s.critter('bobo', 62, 'calm', 0.85);
      star.look(ball.x, ball.y);
      bobo.look(star.x, FLOOR - 60);
      return { bobo, star, others: [], props: [ball] };
    },
    async finale(s, { bobo, star, props }, n) {
      const ball = props[0] as Img;
      // 跟著朋友的眼神看上去
      bobo.look(ball.x, ball.y);
      await s.wait(700);
      const tower = s.prop(`jelly-${n}`, 262, FLOOR + 4, n > 5 ? 58 : 32).setOrigin(0.5, 1);
      s.audio.count(n);
      await s.pop(tower);
      const topY = FLOOR - tower.displayHeight;
      star.walk(150, FLOOR, 500);
      bobo.walk(230, FLOOR, 800);
      await s.wait(800);
      await s.move(bobo, { x: 262, y: topY + 6 }, 600, 'Back.easeOut');
      s.sfx('pop');
      await s.move(ball, { x: 262, y: Math.min(84, topY - 66) }, 260);
      star.setMood('happy').look(ball.x, ball.y);
      await s.move(ball, { x: star.x + 36, y: FLOOR - 30 }, 620, 'Bounce.easeOut');
      s.hearts(star.x, FLOOR - 110);
      await cheer(s, star);
      bobo.setMood('happy');
      await s.wait(500);
    },
  },
  cry: {
    open(s) {
      const star = s.critter('mimi', 232, 'cry', 1.15);
      const splat = s.prop('splat', 304, FLOOR + 4, 56);
      const bobo = s.critter('bobo', 74, 'surprised');
      bobo.look(star.x, FLOOR - 70);
      star.look(splat.x, splat.y);
      return { bobo, star, others: [], props: [splat] };
    },
    async finale(s, { bobo, star, props }, _n, choice = 'tissue') {
      bobo.setMood('calm').look(star.x, FLOOR - 70);
      await s.walk(bobo, 122, 900);
      if (choice === 'tissue') {
        const t = s.prop('tissue', bobo.x, FLOOR - 40, 48);
        await s.move(t, { x: star.x - 38, y: FLOOR - 52 }, 700);
        star.setMood('sad').look(bobo.x, FLOOR - 60);
        await s.wait(700);
        t.destroy();
      } else {
        star.setMood('sad').look(bobo.x, FLOOR - 60);
        await s.wait(1300);
      }
      star.setMood('calm');
      s.line('better');
      await s.wait(1200);
      props[0]?.destroy();
      const ice = s.prop('icecream', 176, FLOOR - 66, 62);
      await s.pop(ice);
      s.hearts(187, FLOOR - 118);
      await cheer(s, bobo, star);
    },
  },
  sleep: {
    open(s) {
      s.prop('tree', 270, FLOOR - 94, 176);
      const star = s.critter('baby', 226, 'sleep', 0.95);
      const z = s.prop('zzz', 278, FLOOR - 118, 38);
      void s.move(z, { y: '-=18', alpha: { from: 1, to: 0.2 }, repeat: -1 }, 1500);
      const bobo = s.critter('bobo', 74);
      bobo.look(star.x, FLOOR - 60);
      return { bobo, star, others: [], props: [z] };
    },
    async finale(s, { bobo, star }) {
      const b = s.prop('blanket', bobo.x + 30, FLOOR - 40, 84);
      s.sfx('soft');
      bobo.walk(136, FLOOR, 1500);
      await s.move(b, { x: star.x, y: FLOOR - 16 }, 1500);
      s.line('dream');
      s.heart(star.x, FLOOR - 110);
      await s.wait(1300);
      // 踮腳尖離開
      bobo.setMood('happy');
      s.sfx('soft');
      await s.walk(bobo, 52, 1800);
      await s.wait(800);
    },
  },
  angry: {
    open(s) {
      const star = s.critter('mimi', 214, 'angry', 1.15);
      const props = [s.prop('blocks', 306, FLOOR - 4, 58).setAngle(74), s.prop('blocks', 136, FLOOR + 12, 40).setAngle(-50)];
      const bobo = s.critter('bobo', 64, 'surprised', 0.9);
      bobo.look(star.x, FLOOR - 70);
      return { bobo, star, others: [], props };
    },
    async finale(s, { bobo, star, props }, _n, choice = 'wait') {
      const calmDown = async (): Promise<void> => {
        for (const mood of ['tired', 'calm'] as const) {
          star.setMood(mood);
          await s.move(star, { scaleY: '*=1.08', yoyo: true }, 650);
        }
      };
      const tidy = async (): Promise<void> => {
        props[1]?.destroy();
        if (props[0]) await s.move(props[0], { angle: 0, x: 296, y: FLOOR - 26, scale: '*=1.4' }, 800, 'Back.easeOut');
      };
      if (choice === 'wait') {
        // 退後一步，安靜陪著，等他自己好一點
        await s.walk(bobo, 40, 700);
        bobo.setMood('calm').look(star.x, FLOOR - 70);
        s.line('space');
        await calmDown();
        await s.wait(300);
        star.look(bobo.x, FLOOR - 60);
        await s.walk(bobo, 116, 800);
        await tidy();
      } else {
        bobo.setMood('calm');
        await s.walk(bobo, 104, 900);
        await tidy();
        star.look(296, FLOOR - 30);
        s.line('better');
        await calmDown();
      }
      s.heart(170, FLOOR - 110);
      await cheer(s, bobo, star);
    },
  },
  jar: {
    open(s) {
      const bobo = s.critter('bobo', 150, 'sad', 1.1);
      const jar = s.prop('jar', 206, FLOOR - 30, 62);
      void s.move(jar, { angle: { from: -7, to: 7 }, yoyo: true, repeat: -1 }, 200);
      bobo.look(jar.x, jar.y);
      const mimi = s.critter('mimi', 430, 'calm');
      return { bobo, star: bobo, others: [mimi], props: [jar] };
    },
    async finale(s, { bobo, others, props }) {
      const mimi = others[0] as Critter;
      const jar = props[0] as Img;
      await s.walk(mimi, 268, 1100);
      mimi.look(jar.x, jar.y);
      s.sfx('effort');
      await s.wait(900);
      s.sfx('lid');
      jar.setTexture('jaropen');
      for (const i of range(5)) {
        const c = s.prop('candy', jar.x, jar.y - 30, 26);
        void s.move(c, { x: 40 + i * 70, y: FLOOR + 18 - (i % 2) * 16, angle: 240 }, 900, 'Bounce.easeOut');
      }
      s.line('thanks');
      s.hearts(206, FLOOR - 120);
      await cheer(s, bobo, mimi);
    },
  },
  loud: {
    open(s) {
      const box = s.prop('musicbox', 296, FLOOR - 26, 78);
      void s.move(box, { scaleX: '*=1.08', scaleY: '*=0.94', yoyo: true, repeat: -1 }, 170);
      const bobo = s.critter('bobo', 122, 'pain', 1.15);
      const mimi = s.critter('mimi', 440, 'calm', 0.85);
      const notes = range(4).map((i) => {
        const n = s.prop('note', 280, FLOOR - 60, 34);
        void s.move(n, { x: 190 - i * 26, y: 70 + i * 26, alpha: { from: 1, to: 0 }, repeat: -1, delay: i * 260 }, 1100, 'Linear');
        return n;
      });
      return { bobo, star: bobo, others: [mimi], props: [box, ...notes] };
    },
    async finale(s, { bobo, others, props }, _n, choice = 'quiet') {
      const mimi = others[0] as Critter;
      const [box, ...notes] = props;
      if (choice === 'help') await s.walk(mimi, 236, 1200);
      else void s.walk(mimi, 236, 1500);
      s.sfx('soft');
      for (const n of notes) n.destroy();
      if (box) void s.move(box, { scale: box.scaleX * 0.8 }, 400);
      bobo.setMood('surprised');
      await s.wait(600);
      bobo.setMood('calm').look(mimi.x, FLOOR - 60);
      s.line('better');
      await s.wait(1200);
      s.hearts(178, FLOOR - 120);
      await cheer(s, bobo, mimi);
    },
  },
};
