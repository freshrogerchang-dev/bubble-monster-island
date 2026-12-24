import * as Phaser from 'phaser';
import { Critter } from '../actors/Critter';
import { ART_SCALE } from '../art/textures';
import type { IconId, Mood, SceneryId, Species } from '../art/svg';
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

  constructor(private readonly scene: Phaser.Scene, layout: Layout, readonly audio: IslandAudio) {
    const { w, h, portrait, u } = layout;
    const room = portrait ? { x: w / 2, y: h * 0.4, w: w * 0.95, h: h * 0.52 } : { x: w * 0.41, y: h * 0.53, w: w * 0.68, h: h * 0.86 };
    const k = Math.min(room.w / STAGE_W, room.h / STAGE_H);
    const left = room.x - (STAGE_W * k) / 2;
    const top = room.y - (STAGE_H * k) / 2;
    this.root = scene.add.container(left, top).setScale(k).setDepth(8000);
    this.root.add(scene.add.image(0, 0, 'stage-bg').setOrigin(0).setDisplaySize(STAGE_W, STAGE_H));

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
    this.root.once(Phaser.GameObjects.Events.DESTROY, () => { g.destroy(); blocker.destroy(); });
    for (const o of [this.root, g]) { o.setAlpha(0); scene.tweens.add({ targets: o, alpha: 1, duration: 260 }); }
  }

  critter(species: Species, x: number, mood: Mood = 'calm', scale = 0.95, y = FLOOR): Critter {
    const c = new Critter(this.scene, x, y, species, scale);
    this.root.add(c);
    return c.setMood(mood);
  }

  prop(key: IconId | SceneryId | `jelly-${number}`, x: number, y: number, size: number): Phaser.GameObjects.Image {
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

  async pop(img: Phaser.GameObjects.Image): Promise<void> {
    const s = img.scaleX;
    img.setScale(0);
    await this.move(img, { scale: s }, 320, 'Back.easeOut');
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

  sfx(name: SfxName): void { this.audio.play(name); }
  line(id: LineId): void { this.audio.line(id); }

  close(): void {
    if (!this.alive) return;
    this.alive = false;
    for (const t of this.timers) t.remove(false);
    this.scene.tweens.add({ targets: [this.root, this.cover], alpha: 0, duration: 260, onComplete: () => this.root.destroy() });
  }
}
