import * as Phaser from 'phaser';
import { ART_SCALE } from '../art/textures';
import { countOf, CRITTER_H, CRITTER_W, DINO_FACE, dinoBox, EYES, hasPupils } from '../art/svg';
import type { Mood, Species } from '../art/svg';

const WARM = new Set<Species>(['mimi', 'auntie', 'clerk', 'duck', 'baby']);

/** 角色：腳底是原點。外層負責走動，內層負責呼吸和身體語言。 */
export class Critter extends Phaser.GameObjects.Container {
  mood: Mood = 'calm';
  private readonly inner: Phaser.GameObjects.Container;
  private readonly face: Phaser.GameObjects.Image;
  private readonly body_: Phaser.GameObjects.Image;
  private readonly pupils: Phaser.GameObjects.Image[];
  private idle: Phaser.Tweens.Tween | null = null;
  private gaze = { x: 0, y: 0 };

  constructor(scene: Phaser.Scene, x: number, y: number, readonly species: Species, readonly unit: number, readonly left = false) {
    super(scene, x, y);
    const k = 1 / ART_SCALE;
    const shadow = scene.add.ellipse(0, 0, 78, 14, 0x3f5a3a, 0.18);
    const balls = countOf(species);
    const box = dinoBox(Math.max(1, balls), left);
    this.body_ = scene.add.image(0, 5, `body-${species}${balls && left ? '-left' : ''}`).setOrigin(balls ? box.ox / box.w : 0.5, 1).setScale(k);
    this.face = scene.add.image(0, 5, 'face-calm').setOrigin(0.5, 1).setScale(k);
    this.pupils = EYES.map((e) =>
      scene.add.image(e.x - CRITTER_W / 2, e.y - CRITTER_H + 5, 'pupil').setScale(k * 0.95));
    const head = scene.add.container(0, balls ? DINO_FACE.y : 0, [this.face, ...this.pupils]).setScale(balls ? DINO_FACE.k : 1);
    this.inner = scene.add.container(0, 0, [this.body_, head]);
    this.add([shadow, this.inner]);
    if (balls > 1) this.addAt(scene.add.ellipse(left ? -93 : 93, 0, 78, 14, 0x3f5a3a, 0.18), 0);
    this.setScale(unit);
    scene.add.existing(this);
    this.setMood('calm');
  }

  setMood(mood: Mood): this {
    this.mood = mood;
    this.face.setTexture(`face-${mood}`);
    for (const p of this.pupils) p.setVisible(hasPupils(mood));
    this.idle?.stop();
    this.inner.setScale(1).setPosition(0, 0).setAngle(0);
    // 暖色的角色生氣時變紅；綠色、紫色的染紅會變咖啡色，只靠表情和動作
    this.body_.setTint(mood === 'angry' && WARM.has(this.species) ? 0xffc4b4 : 0xffffff);
    const base = { targets: this.inner, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' };
    const cfg: Phaser.Types.Tweens.TweenBuilderConfig =
      mood === 'scared' ? { ...base, x: { from: -2, to: 2 }, duration: 90 }
      : mood === 'angry' ? { ...base, scaleX: { from: 1, to: 1.07 }, scaleY: { from: 1, to: 0.96 }, duration: 340 }
      : mood === 'sad' || mood === 'cry' ? { ...base, scaleY: { from: 0.94, to: 0.9 }, angle: { from: -3, to: 3 }, duration: 900 }
      : mood === 'happy' ? { ...base, y: { from: 0, to: -6 }, duration: 380 }
      : { ...base, scaleY: { from: 1, to: mood === 'sleep' ? 0.94 : 0.975 }, duration: mood === 'sleep' ? 1500 : 1100 };
    this.idle = this.scene.tweens.add(cfg);
    return this;
  }

  /** 眼神看向世界座標的某一點 */
  look(x: number, y: number): this {
    const a = Math.atan2(y - (this.y - 65 * this.unit), x - this.x);
    return this.setGaze(Math.cos(a) * 5, Math.sin(a) * 5);
  }
  lookAhead(): this {
    return this.setGaze(0, 0);
  }
  private setGaze(x: number, y: number): this {
    this.scene.tweens.add({
      targets: this.gaze, x, y, duration: 180,
      onUpdate: () => this.pupils.forEach((p, i) => {
        const e = EYES[i as 0 | 1];
        p.setPosition(e.x - CRITTER_W / 2 + this.gaze.x, e.y - CRITTER_H + 5 + this.gaze.y);
      }),
    });
    return this;
  }

  hop(times = 1, height = 26): this {
    this.scene.tweens.add({ targets: this, y: this.y - height * this.unit, duration: 170, yoyo: true, repeat: times - 1, ease: 'Quad.easeOut' });
    return this;
  }

  /** 前往某處，邊走邊跳。 */
  walk(x: number, y: number, ms: number): void {
    this.look(x, y - 65 * this.unit);
    this.scene.tweens.add({ targets: this, x, y, duration: ms, ease: 'Sine.easeInOut' });
    this.scene.tweens.add({ targets: this.inner, angle: { from: -6, to: 6 }, duration: 150, yoyo: true, repeat: Math.max(0, Math.round(ms / 300) - 1), onComplete: () => this.inner.setAngle(0) });
  }
}
