import * as Phaser from 'phaser';
import { Critter } from '../actors/Critter';
import { ART_SCALE } from '../art/textures';
import type { TextureId } from '../art/textures';
import type { Mood, Species } from '../art/svg';
import type { IslandAudio, SfxName } from '../audio/audio';
import type { LineId } from '../data/lines';
import type { Layout } from './layout';

export const STAGE_W = 360;
export const STAGE_H = 300;
export const FLOOR = 250;

/**
 * 小動畫的舞台。座標固定 360×300，任何螢幕都一樣。
 * 關閉後，尚未完成的等待永遠不會繼續，所以劇本可以隨時安全中斷。
 */
export class Stage {
  alive = true;
  readonly root: Phaser.GameObjects.Container;
  private readonly cover: Phaser.GameObjects.Graphics;
  private readonly timers = new Set<Phaser.Time.TimerEvent>();
  private readonly frame: { left: number; top: number; k: number };
  private readonly css: number;
  private ticker: ((t: number, dt: number) => void) | null = null;

  constructor(private readonly scene: Phaser.Scene, layout: Layout, readonly audio: IslandAudio, backdrop = 'stage-bg') {
    const { w, h, portrait, u } = layout;
    const room = portrait ? { x: w / 2, y: h * 0.4, w: w * 0.95, h: h * 0.52 } : { x: w * 0.41, y: h * 0.53, w: w * 0.68, h: h * 0.86 };
    const k = Math.min(room.w / STAGE_W, room.h / STAGE_H);
    const left = room.x - (STAGE_W * k) / 2;
    const top = room.y - (STAGE_H * k) / 2;
    this.frame = { left, top, k };
    this.css = window.innerWidth / scene.scale.width;
    this.root = scene.add.container(left, top).setScale(k).setDepth(8000);
    this.root.add(scene.add.image(0, 0, backdrop).setOrigin(0).setDisplaySize(STAGE_W, STAGE_H));

    // 奶油色外框蓋在角色上面，走出舞台的角色就看不到。
    const g = scene.add.graphics().setDepth(8001);
    const sw = STAGE_W * k;
    const sh = STAGE_H * k;
    const r = 26 * u;
    g.fillStyle(0xfdf3dc, 1);
    g.fillRect(0, 0, w, top + 1).fillRect(0, top + sh - 1, w, h - top - sh + 1);
    g.fillRect(0, 0, left + 1, h).fillRect(left + sw - 1, 0, w - left - sw + 1, h);
    g.lineStyle(9 * u, 0xe88f7e, 1).strokeRoundedRect(left, top, sw, sh, r);
    g.lineStyle(3 * u, 0x6b4a3a, 1).strokeRoundedRect(left - 5 * u, top - 5 * u, sw + 10 * u, sh + 10 * u, r + 4 * u);
    this.cover = g;
    const blocker = scene.add.zone(w / 2, h / 2, w, h).setInteractive().setDepth(7999);
    this.root.once(Phaser.GameObjects.Events.DESTROY, () => { g.destroy(); blocker.destroy(); if (this.ticker) scene.events.off(Phaser.Scenes.Events.UPDATE, this.ticker); });
    for (const o of [this.root, g]) { o.setAlpha(0); scene.tweens.add({ targets: o, alpha: 1, duration: 260 }); }
  }

  critter(species: Species, x: number, mood: Mood = 'calm', scale = 0.95, y = FLOOR, left = false): Critter {
    const c = new Critter(this.scene, x, y, species, scale, left);
    this.root.add(c);
    return c.setMood(mood);
  }

  /** 舞台在螢幕上的位置（CSS 像素），給字幕和選項排版用 */
  get rect(): { left: number; top: number; right: number; bottom: number } {
    const { left, top, k } = this.frame;
    const c = this.css;
    return { left: left * c, top: top * c, right: (left + STAGE_W * k) * c, bottom: (top + STAGE_H * k) * c };
  }
  toCss(x: number, y: number): { x: number; y: number } {
    return { x: (this.root.x + x * this.root.scaleX) * this.css, y: (this.root.y + y * this.root.scaleY) * this.css };
  }
  onTick(fn: (dt: number) => void): void {
    this.ticker = (_t, dt) => { if (this.alive) fn(dt * this.scene.time.timeScale); };
    this.scene.events.on(Phaser.Scenes.Events.UPDATE, this.ticker);
  }
  toFront(o: Phaser.GameObjects.GameObject): void { this.root.bringToTop(o); }
  toBack(o: Phaser.GameObjects.Image): void { this.root.moveTo(o, 1); }

  /** 鏡頭靠近某一點；1 倍就是回到全景 */
  zoom(x: number, y: number, z: number): Promise<void> {
    const { left, top, k } = this.frame;
    const fit = (at: number, size: number, from: number): number =>
      Math.min(from, Math.max(from + size * k * (1 - z), from + (size * k) / 2 - at * k * z));
    return this.move(this.root, { scale: k * z, x: fit(x, STAGE_W, left), y: fit(y, STAGE_H, top) }, 420);
  }
  async quake(): Promise<void> {
    const { left } = this.frame;
    await this.move(this.root, { x: { from: left - 5 * this.frame.k, to: left + 5 * this.frame.k }, yoyo: true, repeat: 4 }, 70);
    this.root.x = left;
  }
  /** 想法泡泡 */
  async think(x: number, headY: number, key: TextureId | null, who: Species | null): Promise<void> {
    const bx = Phaser.Math.Clamp(x + 44, 44, STAGE_W - 44);
    const by = Math.max(42, headY - 34);
    const g = this.scene.add.graphics();
    g.fillStyle(0xffffff, 0.96).lineStyle(3, 0x6b4a3a, 1);
    for (const [cx, cy, r] of [[bx, by, 36], [x + 16, headY - 2, 6], [x + 24, headY - 12 > by + 36 ? headY - 12 : by + 40, 8]] as const) g.fillCircle(cx, cy, r).strokeCircle(cx, cy, r);
    this.root.add(g);
    const o = who ? this.critter(who, bx, 'calm', 0.4, by + 26) : this.prop(key ?? 'heart', bx, by, 46);
    this.sfx('soft');
    await this.wait(1250);
    g.destroy();
    o.destroy();
  }

  prop(key: TextureId, x: number, y: number, size: number): Phaser.GameObjects.Image {
    const img = this.scene.add.image(x, y, key);
    img.setScale(size / (img.width / ART_SCALE) / ART_SCALE);
    this.root.add(img);
    return img;
  }

  wait(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const t = this.scene.time.delayedCall(ms, () => { this.timers.delete(t); if (this.alive) resolve(); });
      this.timers.add(t);
    });
  }

  move(targets: object | object[], props: Record<string, unknown>, duration = 600, ease = 'Sine.easeInOut'): Promise<void> {
    return new Promise((resolve) => {
      this.scene.tweens.add({ targets, ...props, duration, ease, onComplete: () => { if (this.alive) resolve(); } });
    });
  }

  async walk(c: Critter, x: number, ms = 1000): Promise<void> {
    c.walk(x, c.y, ms);
    await this.wait(ms);
  }

  async pop(img: Phaser.GameObjects.Image, ms = 320): Promise<void> {
    const s = img.scaleX;
    img.setScale(0);
    await this.move(img, { scale: s }, ms, 'Back.easeOut');
  }

  heart(x: number, y: number): void {
    const h = this.prop('heart', x, y, 34);
    this.scene.tweens.add({ targets: h, y: y - 60, alpha: { from: 1, to: 0 }, duration: 1500, onComplete: () => h.destroy() });
  }

  hearts(x: number, y: number): void {
    this.heart(x - 18, y);
    this.scene.time.delayedCall(250, () => { if (this.alive) this.heart(x + 18, y - 8); });
  }

  /** 換孩子：點主角（或舞台任何地方）動畫才繼續；7 秒沒點也會自己往下走。 */
  yourTurn(target: Phaser.GameObjects.Components.Transform): Promise<void> {
    return new Promise((resolve) => {
      const hand = this.prop('hand', target.x + 26, target.y + 6, 44);
      this.scene.tweens.add({ targets: hand, y: '-=12', scale: '*=0.9', duration: 420, yoyo: true, repeat: -1 });
      const zone = this.scene.add.zone(STAGE_W / 2, STAGE_H / 2, STAGE_W, STAGE_H).setInteractive();
      this.root.add(zone);
      let done = false;
      const go = (): void => {
        if (done || !this.alive) return;
        done = true;
        hand.destroy();
        zone.destroy();
        this.audio.play('found');
        resolve();
      };
      zone.once('pointerdown', go);
      void this.wait(7000).then(go);
    });
  }

  /** 點舞台上的東西。回傳取消的方法 */
  tappable(spots: readonly { readonly x: number; readonly y: number; readonly size: number }[], onTap: (i: number) => void): () => void {
    const zones = spots.map((p, i) => {
      const side = Math.max(p.size, 92);
      const z = this.scene.add.zone(p.x, p.y, side, side).setInteractive();
      this.root.add(z);
      return z.on('pointerdown', () => { if (this.alive) onTap(i); });
    });
    return () => zones.forEach((z) => z.destroy());
  }
  /** 從眼睛到東西的虛線，一點一點出現 */
  async sight(from: { x: number; y: number }, to: { x: number; y: number }): Promise<() => void> {
    const dots: Phaser.GameObjects.Arc[] = [];
    for (let i = 2; i <= 7; i++) {
      const d = this.scene.add.circle(from.x + ((to.x - from.x) * i) / 9, from.y + ((to.y - from.y) * i) / 9, 5, 0xffc93c).setStrokeStyle(2, 0x6b4a3a);
      this.root.add(d);
      dots.push(d);
      await this.wait(90);
    }
    return () => dots.forEach((d) => d.destroy());
  }

  sfx(name: SfxName): void { this.audio.play(name); }
  line(id: LineId): void { this.audio.line(id); }

  close(): void {
    if (!this.alive) return;
    this.alive = false;
    for (const t of this.timers) t.remove(false);
    this.scene.tweens.add({ targets: [this.root, this.cover], alpha: 0, duration: 260, onComplete: () => this.root.destroy() });
  }
}
