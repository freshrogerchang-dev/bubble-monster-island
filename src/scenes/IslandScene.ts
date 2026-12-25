import * as Phaser from 'phaser';
import { Critter } from '../actors/Critter';
import { ART_SCALE, buildFor, buildSet } from '../art/textures';
import { cardPic } from '../art/pics';
import type { IconId, SceneryId } from '../art/svg';
import { iconSvg } from '../art/svg';
import type { IslandAudio, SfxName } from '../audio/audio';
import { CueLadder, startLevel } from '../core/cueLadder';
import type { CueLevel } from '../core/cueLadder';
import { pickEvent } from '../core/eventDeck';
import { give, merge, split } from '../core/numbers';
import { randInt, shuffle } from '../core/random';
import { recordEvent, recordPlay, recordTown, writeSave } from '../core/save';
import type { SaveData } from '../core/save';
import { ACTION_WORD, EVENTS, eventById } from '../data/events';
import type { CountStep, EventId, IslandEvent } from '../data/events';
import { LINES } from '../data/lines';
import { LOUDNESS } from '../data/games';
import type { Chat, Look, Reply, StopGame, VoiceGame } from '../data/games';
import { modelLevel, playById, PLAYS, playsAt, wholeSay } from '../data/plays';
import type { Guess, Play, Say } from '../data/plays';
import { askFor, FEEL_ART, filmOf, namesIn, nextAt, openAt, PLACES, scenarioById, SCENARIOS, seasonOf } from '../data/town';
import type { Scenario } from '../data/town';
import { sentence } from '../data/lines';
import type { FeelingId, NeedId } from '../data/lines';
import { feelingCard, needCard } from '../ui/Ui';
import type { MissionId, Said, Ui } from '../ui/Ui';
import { paintIsland, paintStage } from './backdrop';
import { CARTOONS } from './cartoons';
import type { Cast } from './cartoons';
import { Director } from './director';
import { makeLayout } from './layout';
import type { Layout, Point } from './layout';
import { FLOOR, Stage, STAGE_H, STAGE_W } from './Stage';

export interface Services {
  readonly audio: IslandAudio;
  readonly ui: Ui;
  readonly save: SaveData;
  readonly speed: number;
  /** 打開立體公園，回傳演完幾段 */
  readonly park: () => Promise<number>;
}
interface Jelly { value: number; readonly img: Phaser.GameObjects.Image; home: Point; lastTap: number }
interface Bubble { readonly box: Phaser.GameObjects.Container; readonly value: number; readonly sway: number; readonly top: number; t: number }
interface Counting { need: number; filled: number; readonly slots: Phaser.GameObjects.Image[]; readonly at: Point; readonly done: () => void }
interface Active {
  readonly event: IslandEvent;
  readonly n: number;
  ladder: CueLadder | null;
  readonly target: Point;
  readonly actors: Phaser.GameObjects.GameObject[];
  readonly star: Critter | Phaser.GameObjects.Image;
  readonly helper: Critter;
  zone: Phaser.GameObjects.Zone | null;
}

const MAX_UNITS = 12;
const EVENT_ICON: Readonly<Record<EventId, IconId>> = {
  bark: 'bone', knock: 'berry', rain: 'leaf', flower: 'tulip', ball: 'ball',
  cry: 'icecream', sleep: 'blanket', angry: 'blocks', jar: 'jar', loud: 'musicbox',
};
const MONSTER_OF: Partial<Record<EventId, string>> = { cry: 'happy', sleep: 'calm', angry: 'angry', jar: 'surprised', loud: 'shy' };
const CUE_SFX: Readonly<Record<EventId, SfxName>> = {
  bark: 'bark', knock: 'knock', rain: 'rain', flower: 'droop', ball: 'hmm',
  cry: 'cry', sleep: 'snore', angry: 'grumble', jar: 'effort', loud: 'music',
};
const MISSIONS: readonly MissionId[] = ['missionEar', 'missionFace', 'missionEye', 'missionSay'];

export class IslandScene extends Phaser.Scene {
  private sv!: Services;
  private lay!: Layout;
  private bobo!: Critter;
  private jellies: Jelly[] = [];
  private bubbles: Bubble[] = [];
  private active: Active | null = null;
  private counting: Counting | null = null;
  private stage: Stage | null = null;
  private busy = false;
  private nextIn = 9000;
  private spawnIn = 0;
  private idleMs = 0;
  private doneToday = 0;
  private forced: EventId | null = null;
  private residents: Phaser.GameObjects.GameObject[] = [];
  private started = false;
  private townNow: string | null = null;
  private townLast = '';

  constructor() { super('island'); }

  create(): void {
    this.sv = this.registry.get('services') as Services;
    this.lay = makeLayout(this.scale.width, this.scale.height);
    this.jellies = [];
    this.bubbles = [];
    this.residents = [];
    this.active = null;
    this.counting = null;
    this.stage = null;
    this.busy = false;
    this.spawnIn = 0;
    this.time.timeScale = this.sv.speed;
    this.tweens.timeScale = this.sv.speed;
    this.input.dragDistanceThreshold = 10 * this.lay.u;
    this.sv.ui.clearAll();
    document.body.classList.remove('staged');
    paintIsland(this, this.lay);
    paintStage(this);
    this.buildWorld();
    for (const v of (this.registry.get('jellies') as number[] | undefined) ?? [1]) this.addJelly(v, this.lay.shelf);
    this.bindDrag();
    this.refreshResidents();
    const again = this.registry.get('town') as string | null | undefined;
    this.registry.set('town', null);
    this.townNow = null;
    if (again) void this.openTown(again);

    let timer: number | undefined;
    const onResize = (size: Phaser.Structs.Size): void => {
      clearTimeout(timer);
      if (Math.abs(size.width - this.lay.w) < 2 && Math.abs(size.height - this.lay.h) < 2) return;
      // 旋轉螢幕：留下果凍和進行中的事件，重新排版。
      timer = window.setTimeout(() => {
        this.registry.set('jellies', this.jellies.map((j) => j.value));
        this.registry.set('town', this.townNow);
        if (this.active) { this.forced = this.active.event.id; this.nextIn = 600; }
        this.scene.restart();
      }, 200);
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, onResize);
      this.stage?.close();
      this.sv.ui.clearAll();
    });
  }

  /** 正在演的時候，不能從家長後台開別的題目 */
  get busyNow(): boolean { return this.busy || !!this.stage; }

  /** 開始鍵按下後才開始計時 */
  begin(first: EventId | null = null): void {
    this.started = true;
    if (first) { this.forced = first; this.nextIn = 500; }
  }

  private img(key: IconId | SceneryId | `jelly-${number}` | `monster-${string}`, x: number, y: number, size: number): Phaser.GameObjects.Image {
    const i = this.add.image(x, y, key);
    return i.setScale((size * this.lay.u) / i.width);
  }

  // ───────────── 世界 ─────────────
  private buildWorld(): void {
    const { lay } = this;
    const { u, spots, pond } = lay;
    this.add.image(0, 0, 'island-bg').setOrigin(0).setDisplaySize(lay.w, lay.h);
    for (const [fx, fy, s, ms] of [[0.18, 0.09, 80, 26000], [0.72, 0.13, 60, 34000]] as const) {
      const c = this.img('whitecloud', lay.w * fx, lay.h * fy, s).setAlpha(0.8);
      this.tweens.add({ targets: c, x: '+=' + 60 * u, duration: ms, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    const house = this.img('house', spots.house.x, spots.house.y, 128).setOrigin(0.5, 0.96).setDepth(spots.house.y);
    this.img('tree', spots.tree.x, spots.tree.y, 132).setOrigin(0.5, 0.97).setDepth(spots.tree.y);
    this.tapToy(house, 'knock');
    const tv = this.img('tv', lay.tv.x, lay.tv.y, 66).setDepth(lay.tv.y).setOrigin(0.5, 0.8);
    this.hit(tv, 92).on('pointerdown', () => void this.openTv());
    this.bobo = new Critter(this, lay.home.x, lay.home.y, 'bobo', 0.72 * u).setDepth(lay.home.y);
    this.bobo.setSize(120, 150).setInteractive().on('pointerdown', () => {
      if (this.busy) return;
      this.bobo.setMood('happy').hop(2);
      this.sv.audio.play('pop');
      this.time.delayedCall(1200, () => { if (!this.active) this.bobo.setMood('calm'); });
    });
    const shine = this.add.ellipse(pond.x - pond.w * 0.18, pond.y - pond.h * 0.2, pond.w * 0.24, pond.h * 0.12, 0xffffff, 0.35).setDepth(1);
    this.tweens.add({ targets: shine, alpha: 0.1, scaleX: 1.3, duration: 2400, yoyo: true, repeat: -1 });
  }

  /** 圖很小時，仍給至少 88 px 的觸控範圍 */
  private hit(img: Phaser.GameObjects.Image, cssSize: number): Phaser.GameObjects.Image {
    const side = Math.max(img.width, (cssSize * (this.scale.width / window.innerWidth)) / img.scaleX);
    return img.setInteractive(new Phaser.Geom.Rectangle((img.width - side) / 2, (img.height - side) / 2, side, side), Phaser.Geom.Rectangle.Contains);
  }

  private tapToy(o: Phaser.GameObjects.Image, sfx: SfxName): void {
    const base = o.scaleX;
    o.setInteractive().on('pointerdown', () => {
      if (this.busy || this.active) return;
      this.sv.audio.play(sfx);
      this.tweens.add({ targets: o, scaleX: base * 1.06, scaleY: base * 0.95, duration: 110, yoyo: true, onComplete: () => o.setScale(base) });
    });
  }

  /** 每幫忙一次，島上就永久多一樣東西 */
  private refreshResidents(): void {
    for (const r of this.residents) r.destroy();
    this.residents = [];
    const { counts } = this.sv.save;
    const { lay } = this;
    const { w, h, u, pond, portrait } = lay;
    const at = (px: number, py: number, lx: number, ly: number): Point =>
      portrait ? { x: w * px, y: h * py } : { x: w * lx, y: h * ly };
    const add = <T extends Phaser.GameObjects.Image | Critter>(o: T): T => { this.residents.push(o); return o; };
    if (counts['rain']) add(this.img('rainbow', w * 0.5, lay.horizon + 4 * u, 210).setOrigin(0.5, 1).setAlpha(0.55).setDepth(0));
    if (counts['bark']) {
      const p = at(0.36, 0.6, 0.73, 0.72);
      const dog = add(new Critter(this, p.x, p.y, 'dog', 0.5 * u).setDepth(p.y).setMood('happy'));
      dog.setSize(130, 150).setInteractive().on('pointerdown', () => { if (!this.busy) { dog.hop(2); this.sv.audio.play('bark'); } });
    }
    if (counts['knock'])
      for (const i of [0, 1, 2]) {
        const y = pond.y - pond.h * 0.24 + i * 7 * u;
        const duck = add(new Critter(this, pond.x + (i - 1) * 40 * u + pond.w * 0.2, y, 'duck', 0.3 * u).setDepth(2));
        this.tweens.add({ targets: duck, x: '-=' + pond.w * 0.4, duration: 14000 + i * 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    if (counts['ball']) {
      const p = at(0.68, 0.425, 0.79, 0.56);
      const ball = add(this.img('ball', p.x, p.y, 34).setDepth(p.y));
      ball.setInteractive().on('pointerdown', () => {
        if (this.busy) return;
        this.sv.audio.play('pop');
        this.tweens.add({ targets: ball, y: p.y - 60 * u, angle: '+=180', duration: 300, yoyo: true, ease: 'Quad.easeOut' });
      });
    }
    const places: Partial<Record<EventId, Point>> = {
      cry: at(0.36, 0.345, 0.24, 0.42), sleep: at(0.5, 0.335, 0.41, 0.4), angry: at(0.63, 0.35, 0.58, 0.41),
      jar: at(0.42, 0.42, 0.67, 0.43), loud: at(0.58, 0.425, 0.77, 0.42),
    };
    for (const [id, p] of Object.entries(places)) {
      const name = MONSTER_OF[id as EventId];
      if (!counts[id] || !name) continue;
      const m = add(this.img(`monster-${name}`, p.x, p.y, 54).setOrigin(0.5, 0.9).setDepth(p.y));
      this.tweens.add({ targets: m, y: p.y - 4 * u, duration: 900 + p.x % 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      m.setInteractive().on('pointerdown', () => { if (!this.busy) { this.sv.audio.play('pop'); this.tweens.add({ targets: m, angle: { from: -14, to: 14 }, duration: 120, yoyo: true, repeat: 2, onComplete: () => m.setAngle(0) }); } });
    }
    // 花越來越多：玩過的每一件事都看得到
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const flowers = Math.min(16, Math.floor(total / 2) + (counts['flower'] ? 4 : 0));
    for (let i = 0; i < flowers; i++) {
      const fx = ((i * 0.381 + 0.06) % 0.96) + 0.02;
      const y = lay.horizon + (10 + ((i * 37) % 26)) * u;
      const f = add(this.img('tulip', w * fx, y, 24).setOrigin(0.5, 0.96).setDepth(3));
      this.tweens.add({ targets: f, angle: { from: -5, to: 5 }, duration: 1300 + i * 60, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    this.sv.audio.layers = Math.min(4, Math.floor(Object.keys(counts).filter((k) => counts[k]).length / 2));
  }

  // ───────────── 泡泡與果凍 ─────────────
  private units(): number { return this.jellies.reduce((a, j) => a + j.value, 0); }

  private spawnBubble(): void {
    const { pond, u } = this.lay;
    const value = Math.random() < 0.22 ? 2 : 1;
    // 試幾個位置，挑離其他泡泡最遠的，才不會疊在一起
    const gap = (px: number): number => Math.min(...this.bubbles.map((b) => Math.abs(b.box.x - px)), Infinity);
    const spots = Array.from({ length: 7 }, () => pond.x + (Math.random() - 0.5) * pond.w * 0.78);
    const x = spots.reduce((best, px) => (gap(px) > gap(best) ? px : best));
    const y = pond.y + pond.h * 0.26;
    const box = this.add.container(x, y).setDepth(5000);
    box.add(this.img('bubble', 0, 0, 70 + value * 8));
    box.add(this.img(`jelly-${value}`, 0, 0, value === 1 ? 32 : 26).setAlpha(0.9));
    const side = Math.max(92 * u, 88 * (this.scale.width / window.innerWidth));
    box.setSize(side, side).setInteractive();
    const bubble: Bubble = { box, value, sway: Math.random() * 6, top: pond.y - pond.h * 0.5 - 6 * u, t: 0 };
    box.on('pointerdown', () => this.popBubble(bubble));
    box.setScale(0);
    this.tweens.add({ targets: box, scale: 1, duration: 420, ease: 'Back.easeOut' });
    this.bubbles.push(bubble);
  }

  private popBubble(b: Bubble): void {
    if (this.busy || !this.bubbles.includes(b)) return;
    this.idleMs = 0;
    this.bubbles.splice(this.bubbles.indexOf(b), 1);
    this.sv.audio.play('pop');
    this.sv.audio.note(this.units());
    this.sparkle(b.box.x, b.box.y, 6);
    if (this.units() + b.value <= MAX_UNITS) this.addJelly(b.value, b.box);
    b.box.destroy();
  }

  private sparkle(x: number, y: number, n: number): void {
    const count = this.sv.save.settings.calm ? 2 : n;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const s = this.img('spark', x, y, 18).setDepth(7000);
      this.tweens.add({ targets: s, x: x + Math.cos(a) * 46 * this.lay.u, y: y + Math.sin(a) * 46 * this.lay.u, alpha: 0, angle: 90, duration: 520, ease: 'Quad.easeOut', onComplete: () => s.destroy() });
    }
  }

  private addJelly(value: number, from: Point): Jelly {
    const img = this.add.image(from.x, from.y, `jelly-${value}`).setDepth(6000);
    const jelly: Jelly = { value, img, home: from, lastTap: -9999 };
    img.setData('jelly', jelly);
    // 觸控範圍比圖大，小手比較好抓
    const pad = 30 * ART_SCALE;
    img.setInteractive({ hitArea: new Phaser.Geom.Rectangle(-pad, -pad / 2, img.width + pad * 2, img.height + pad), hitAreaCallback: Phaser.Geom.Rectangle.Contains, draggable: true });
    img.on('pointerup', (p: Phaser.Input.Pointer) => { if (p.getDistance() < 12 * this.lay.u) this.tapJelly(jelly); });
    this.jellies.push(jelly);
    this.arrange();
    return jelly;
  }

  private removeJelly(j: Jelly): void {
    this.jellies = this.jellies.filter((x) => x !== j);
    j.img.destroy();
  }

  private arrange(): void {
    const { shelf, u } = this.lay;
    const widths = this.jellies.map((j) => (j.value > 5 ? 2 : 1));
    const slot = Math.min(58 * u, (shelf.w * 0.94) / Math.max(1, widths.reduce((a, b) => a + b, 0)));
    let x = shelf.x - (slot * widths.reduce((a, b) => a + b, 0)) / 2;
    this.jellies.forEach((j, i) => {
      const cols = widths[i] as number;
      const rows = Math.min(5, j.value);
      const cell = Math.min(slot * 0.86, 40 * u, (shelf.h * 0.92) / rows);
      j.home = { x: x + (slot * cols) / 2, y: shelf.y + shelf.h * 0.44 - (cell * rows) / 2 };
      x += slot * cols;
      const scale = (cell * cols) / j.img.width;
      this.tweens.add({ targets: j.img, x: j.home.x, y: j.home.y, scale, duration: 420, ease: 'Back.easeOut' });
    });
  }

  private tapJelly(j: Jelly): void {
    if (this.busy || !this.jellies.includes(j)) return;
    this.idleMs = 0;
    if (this.counting) { this.giveJelly(j); return; }
    const now = this.time.now;
    const halves = now - j.lastTap < 1500 ? split(j.value) : null;
    if (halves) {
      const from = { x: j.img.x, y: j.img.y };
      this.removeJelly(j);
      this.sparkle(from.x, from.y, 5);
      this.sv.audio.play('lid');
      for (const v of halves) this.addJelly(v, from);
      return;
    }
    j.lastTap = now;
    this.sv.audio.count(j.value);
    this.sv.audio.digit(j.value);
    this.tweens.add({ targets: j.img, y: j.home.y - 22 * this.lay.u, angle: { from: -6, to: 6 }, duration: 150, yoyo: true, repeat: 1, onComplete: () => j.img.setAngle(0).setY(j.home.y) });
  }

  private bindDrag(): void {
    this.input.on('dragstart', (_p: unknown, o: Phaser.GameObjects.Image) => { if (!this.busy) o.setDepth(6500); });
    this.input.on('drag', (_p: unknown, o: Phaser.GameObjects.Image, x: number, y: number) => { if (!this.busy) { this.tweens.killTweensOf(o); o.setPosition(x, y); } });
    this.input.on('dragend', (_p: unknown, o: Phaser.GameObjects.Image) => {
      const j = o.getData('jelly') as Jelly | undefined;
      if (!j || !this.jellies.includes(j)) return;
      this.idleMs = 0;
      o.setDepth(6000);
      const { u } = this.lay;
      const near = (p: Point, r: number): boolean => Math.hypot(p.x - o.x, p.y - o.y) < r * u;
      if (this.counting && near(this.counting.at, 110)) { this.giveJelly(j); return; }
      const other = this.jellies.find((x) => x !== j && near(x.img, 52));
      const sum = other ? merge(j.value, other.value) : null;
      if (other && sum) {
        const from = { x: other.img.x, y: other.img.y };
        this.removeJelly(j);
        this.removeJelly(other);
        const made = this.addJelly(sum, from);
        this.sparkle(from.x, from.y, 8);
        this.sv.audio.count(sum);
        this.sv.audio.digit(sum);
        this.tweens.add({ targets: made.img, angle: { from: -8, to: 8 }, duration: 120, yoyo: true, repeat: 2, onComplete: () => made.img.setAngle(0) });
        return;
      }
      this.arrange();
    });
  }

  private giveJelly(j: Jelly): void {
    const c = this.counting;
    if (!c || c.filled >= c.need) return;
    const { accepted, remaining, rest } = give(c.need - c.filled, j.value);
    const from = { x: j.img.x, y: j.img.y };
    this.removeJelly(j);
    if (rest > 0) this.addJelly(rest, from);
    else this.arrange();
    const start = c.filled;
    c.filled += accepted;
    for (let i = 0; i < accepted; i++) {
      const slot = c.slots[start + i];
      if (!slot) continue;
      const bit = this.img('jelly-1', from.x, from.y, 30).setDepth(6600);
      this.tweens.add({ targets: bit, x: slot.x, y: slot.y, delay: i * 170, duration: 380, ease: 'Quad.easeInOut', onComplete: () => {
        bit.destroy();
        this.sv.audio.note(start + i);
        const s = slot.scaleX;
        slot.setAlpha(1).clearTint();
        this.tweens.add({ targets: slot, scale: s * 1.35, duration: 120, yoyo: true });
      } });
    }
    this.time.delayedCall(accepted * 170 + 450, () => {
      if (this.counting !== c) return;
      this.sv.audio.digit(start + accepted);
      if (remaining === 0) this.time.delayedCall(700, c.done);
    });
  }

  // ───────────── 事件 ─────────────
  override update(_t: number, delta: number): void {
    const dt = Math.min(delta, 100) * this.sv.speed;
    const { ui, save } = this.sv;
    this.moveBubbles(dt);
    if (!this.started || ui.modal || this.busy) return;
    this.spawnIn -= dt;
    const limit = save.settings.calm ? 3 : 5;
    if (this.spawnIn <= 0 && this.bubbles.length < limit) { this.spawnBubble(); this.spawnIn = save.settings.calm ? 1700 : 900; }

    if (this.counting) { this.idleMs += dt; this.helpCounting(); return; }
    if (this.active?.ladder) {
      const a = this.active;
      const signal = a.ladder?.tick(dt);
      if (signal === 'raised' && a.ladder) this.showCue(a, a.ladder.level);
      else if (signal === 'assist') this.notice(a, 4);
      return;
    }
    if (this.active) return;
    this.nextIn -= dt;
    if (this.nextIn > 0) return;
    if (this.doneToday >= save.settings.eventsPerDay && !this.forced) void this.night();
    else this.startEvent();
  }

  private moveBubbles(dt: number): void {
    const { u, w } = this.lay;
    for (const b of [...this.bubbles]) {
      b.t += dt;
      b.box.y -= dt * 0.017 * u;
      b.box.x = Phaser.Math.Clamp(b.box.x + Math.sin(b.t / 900 + b.sway) * 0.25 * u, 44 * u, w - 44 * u);
      if (b.box.y < b.top) {
        this.bubbles.splice(this.bubbles.indexOf(b), 1);
        this.tweens.add({ targets: b.box, alpha: 0, scale: 1.15, duration: 500, onComplete: () => b.box.destroy() });
      }
    }
  }

  private startEvent(): void {
    const { save } = this.sv;
    const event = (this.forced && eventById(this.forced)) || pickEvent({ events: EVENTS, counts: save.counts, recent: save.recent, disabledKinds: save.settings.disabledKinds });
    this.forced = null;
    const n = event.step.type === 'count' ? randInt(event.step.min, event.step.max) : 1;
    const start = startLevel(save.noticed[event.kind] ?? []);
    const a = this.placeActors(event, n);
    a.ladder = new CueLadder(start);
    this.active = a;
    const { u } = this.lay;
    const side = Math.max(130 * u, 96 * (this.scale.width / window.innerWidth));
    a.zone = this.add.zone(a.target.x, a.target.y, event.spot === 'sky' ? side * 1.6 : side, side).setDepth(5200).setInteractive();
    a.zone.once('pointerdown', () => { if (a.ladder) this.notice(a, a.ladder.level); });
    a.actors.push(a.zone);
    for (let l = 0; l <= start; l++) if (l === 0 || l >= 2) this.showCue(a, l as CueLevel);
  }

  /** 事件在島上的樣子（還沒被注意到之前） */
  private placeActors(event: IslandEvent, n: number): Active {
    const { lay } = this;
    const { u } = lay;
    const sp = lay.spots[event.spot];
    const actors: Phaser.GameObjects.GameObject[] = [];
    const keep = <T extends Phaser.GameObjects.GameObject>(o: T): T => { actors.push(o); return o; };
    const critter = (s: ConstructorParameters<typeof Critter>[3], dx: number, dy: number, k: number): Critter =>
      keep(new Critter(this, sp.x + dx * u, sp.y + dy * u, s, k * u).setDepth(sp.y + dy * u + 1));
    const up = (d: number): Point => ({ x: sp.x, y: sp.y - d * u });
    let star: Critter | Phaser.GameObjects.Image;
    let target = up(40);
    let helper = this.bobo;

    switch (event.id) {
      case 'bark': {
        const dog = critter('dog', 4, 0, 0.6).setMood('sad');
        dog.setDepth(sp.y - 2);
        star = keep(this.img('bush', sp.x, sp.y + 6 * u, 104).setOrigin(0.5, 0.94).setDepth(sp.y));
        target = up(30);
        break;
      }
      case 'knock':
        star = keep(this.img('door', sp.x - 10 * u, sp.y + 1 * u, 34).setOrigin(0.5, 1).setDepth(sp.y + 1));
        break;
      case 'rain': {
        const cloud = keep(this.img('cloud', lay.w + 90 * u, sp.y, 130).setDepth(20));
        this.tweens.add({ targets: cloud, x: sp.x, duration: 1800, ease: 'Sine.easeOut' });
        for (let i = 0; i < 7; i++) {
          const d = keep(this.img('drop', sp.x + (i - 3) * 16 * u, sp.y + 34 * u, 12).setDepth(19).setAlpha(0));
          this.tweens.add({ targets: d, y: sp.y + 170 * u, alpha: { from: 0.9, to: 0 }, delay: 1800 + (i * 197) % 800, duration: 900, repeat: -1 });
        }
        star = cloud;
        target = sp;
        break;
      }
      case 'flower':
        star = keep(this.img('tulip', sp.x, sp.y, 62).setOrigin(0.5, 0.96).setDepth(sp.y).setAngle(64).setTint(0xd6c2a4));
        target = { x: sp.x + 18 * u, y: sp.y - 20 * u };
        break;
      case 'ball': {
        const ball = keep(this.img('ball', sp.x - 6 * u, sp.y - 106 * u, 32).setDepth(sp.y + 1));
        const mimi = critter('mimi', -52, 22, 0.62).setMood('sad');
        mimi.look(ball.x, ball.y);
        star = mimi;
        target = { x: sp.x - 40 * u, y: sp.y - 30 * u };
        break;
      }
      case 'cry':
        star = critter('mimi', 0, 0, 0.72).setMood('cry');
        keep(this.img('splat', sp.x + 48 * u, sp.y, 34).setDepth(sp.y));
        break;
      case 'sleep': {
        star = critter('baby', -46, 24, 0.62).setMood('sleep');
        const z = keep(this.img('zzz', sp.x - 14 * u, sp.y - 60 * u, 26).setDepth(sp.y + 30 * u));
        this.tweens.add({ targets: z, y: '-=' + 14 * u, alpha: 0.2, duration: 1500, repeat: -1 });
        target = { x: sp.x - 44 * u, y: sp.y - 14 * u };
        break;
      }
      case 'angry':
        star = critter('mimi', 0, 0, 0.72).setMood('angry');
        keep(this.img('blocks', sp.x + 50 * u, sp.y - 4 * u, 34).setAngle(74).setDepth(sp.y));
        break;
      case 'jar':
      case 'loud': {
        // 這次是夥伴自己遇到困難，換朋友來提示。
        this.bobo.walk(sp.x + (event.id === 'loud' ? 62 * u : 0), sp.y + (event.id === 'loud' ? 24 * u : 0), 700);
        const at = { x: sp.x + (event.id === 'loud' ? 62 * u : 0), y: sp.y - 20 * u };
        this.bobo.setMood(event.id === 'jar' ? 'sad' : 'pain').setDepth(sp.y + 40 * u);
        const prop = keep(this.img(event.id === 'jar' ? 'jar' : 'musicbox', at.x + (event.id === 'jar' ? 42 : -58) * u, at.y + (event.id === 'jar' ? 8 : 6) * u, 40).setDepth(sp.y + 41 * u));
        this.tweens.add({ targets: prop, angle: { from: -6, to: 6 }, duration: 200, yoyo: true, repeat: -1 });
        helper = keep(new Critter(this, lay.portrait ? -50 * u : lay.w + 50 * u, sp.y + 50 * u, 'mimi', 0.62 * u).setDepth(sp.y + 50 * u));
        star = this.bobo;
        target = at;
        break;
      }
    }
    return { event, n, ladder: null, target, actors, star, helper, zone: null };
  }

  private showCue(a: Active, level: CueLevel): void {
    const { audio } = this.sv;
    const { u, w } = this.lay;
    const pan = (a.target.x / w - 0.5) * 1.4;
    audio.duck = 0.35;
    audio.play(CUE_SFX[a.event.id], pan);
    if (a.star instanceof Critter) { if (a.star !== this.bobo) a.star.hop(1, 14); } else {
      const angle = a.star.angle;
      this.tweens.add({ targets: a.star, angle: { from: angle - 4, to: angle + 4 }, duration: 90, yoyo: true, repeat: 4, onComplete: () => a.star.setAngle(angle) });
    }
    if (level >= 1) this.ripple(a.target);
    if (level >= 2) {
      if (a.helper !== this.bobo && level === 2) a.helper.walk(this.lay.portrait ? 60 * u : w - 60 * u, a.helper.y, 700);
      a.helper.setMood('surprised').look(a.target.x, a.target.y);
      this.time.delayedCall(700, () => { if (this.active === a && a.ladder) audio.line(a.event.notice); });
    }
    if (level >= 3) {
      const side = a.target.x > w / 2 ? -1 : 1;
      a.helper.setDepth(a.target.y + 60 * u).walk(a.target.x + side * 82 * u, Math.max(a.target.y + 44 * u, this.lay.horizon + 60 * u), 900);
      const glow = this.add.circle(a.target.x, a.target.y, 62 * u, 0xfff3a8, 0.4).setStrokeStyle(4 * u, 0xffd97a, 0.9).setDepth(5100);
      a.actors.push(glow);
      this.tweens.add({ targets: glow, scale: 1.14, alpha: 0.6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.time.delayedCall(950, () => { if (this.active === a && a.ladder) a.helper.look(a.target.x, a.target.y); });
    }
    if (level >= 4) {
      const hand = this.img('hand', a.target.x + 30 * u, a.target.y + 34 * u, 54).setDepth(5300);
      a.actors.push(hand);
      this.tweens.add({ targets: hand, x: a.target.x + 10 * u, y: a.target.y + 12 * u, duration: 480, yoyo: true, repeat: -1 });
      audio.line('together');
    }
  }

  private ripple(p: Point): void {
    const r = this.add.circle(p.x, p.y, 30 * this.lay.u).setStrokeStyle(4 * this.lay.u, 0xffffff, 0.9).setDepth(5100);
    this.tweens.add({ targets: r, scale: 2.2, alpha: 0, duration: 900, onComplete: () => r.destroy() });
  }

  /** 孩子注意到了 */
  private notice(a: Active, level: CueLevel): void {
    if (this.active !== a || !a.ladder || this.busy) return;
    a.ladder = null;
    a.zone?.destroy();
    this.idleMs = 0;
    const { audio } = this.sv;
    audio.hush();
    audio.play('found');
    this.sparkle(a.target.x, a.target.y, 8);
    this.bobo.look(a.target.x, a.target.y);
    this.time.delayedCall(350, () => { if (this.active === a) audio.line(a.event.line); });
    void this.run(a, level);
  }

  private async run(a: Active, level: CueLevel): Promise<void> {
    const { event, n } = a;
    if (event.step.type === 'count') await this.countStep(a, event.step, n);
    else await this.pause(900);
    if (this.active !== a) return;
    const stage = this.openStage();
    const cast = CARTOONS[event.id].open(stage, n);
    let choice: string | undefined;
    if (event.step.type === 'count') await stage.wait(500);
    if (event.step.type === 'act') choice = await this.actStep(stage, cast, event);
    if (event.step.type === 'say') choice = await this.sayStep(stage, cast, event);
    await CARTOONS[event.id].finale(stage, cast, n, choice);
    this.closeStage();
    this.finish(a, level);
  }

  private pause(ms: number): Promise<void> {
    return new Promise((r) => { this.time.delayedCall(ms, r); });
  }

  /** 數量任務：想法泡泡裡有幾個空位，就送幾個果凍 */
  private countStep(a: Active, step: CountStep, n: number): Promise<void> {
    const { u, w } = this.lay;
    this.reveal(a, n);
    const gap = 40 * u;
    const bw = Math.max(110 * u, gap * n + 34 * u);
    const at = {
      x: Phaser.Math.Clamp(a.target.x, bw / 2 + 8 * u, w - bw / 2 - 8 * u),
      y: Math.max((this.lay.portrait ? 150 : 52) * u, a.target.y - (a.event.spot === 'sky' ? -84 : 74) * u),
    };
    const g = this.add.graphics().setDepth(5400);
    g.fillStyle(0xffffff, 0.96).lineStyle(4 * u, 0x6b4a3a, 1);
    g.fillRoundedRect(at.x - bw / 2, at.y - 30 * u, bw, 60 * u, 28 * u).strokeRoundedRect(at.x - bw / 2, at.y - 30 * u, bw, 60 * u, 28 * u);
    g.fillCircle(at.x, at.y + 40 * u, 7 * u).strokeCircle(at.x, at.y + 40 * u, 7 * u);
    a.actors.push(g);
    const slots = Array.from({ length: n }, (_, i) => {
      const s = this.img(step.item, at.x + (i - (n - 1) / 2) * gap, at.y, 36).setAlpha(0.32).setDepth(5401);
      a.actors.push(s);
      return s;
    });
    return new Promise((resolve) => {
      this.counting = { need: n, filled: 0, slots, at, done: () => { this.counting = null; resolve(); } };
    });
  }

  /** 注意到之後，躲著的角色才走出來 */
  private reveal(a: Active, n: number): void {
    const { u, spots } = this.lay;
    const id = a.event.id;
    if (id === 'bark') {
      const dog = a.actors.find((x): x is Critter => x instanceof Critter);
      dog?.setDepth(spots.bush.y + 20 * u).walk(spots.bush.x + 56 * u, spots.bush.y + 20 * u, 600);
    } else if (id === 'knock' || id === 'rain') {
      const base = id === 'knock' ? { x: spots.house.x - 10 * u, y: spots.house.y } : { x: spots.center.x - 40 * u, y: spots.center.y };
      if (id === 'knock' && a.star instanceof Phaser.GameObjects.Image) this.tweens.add({ targets: a.star, scaleX: 0.12 * a.star.scaleX, duration: 350 });
      for (let i = 0; i < n; i++) {
        const c = new Critter(this, base.x, base.y + 6 * u, id === 'knock' ? 'duck' : 'frog', 0.42 * u).setMood('sad').setDepth(base.y + 30 * u + i);
        a.actors.push(c);
        this.time.delayedCall(i * 240, () => { if (this.active === a) c.walk(base.x + (i * 38 - (id === 'knock' ? 20 : 20)) * u, base.y + 26 * u, 600); });
      }
    }
  }

  /** 數量任務太久沒動：先提示，再由夥伴幫忙戳泡泡、送果凍，直到完成。 */
  private helpCounting(): void {
    const c = this.counting;
    if (!c || c.filled >= c.need || this.idleMs < 9000) return;
    this.idleMs = 3500;
    const mine = this.jellies[0];
    if (mine) {
      if (mine.img.getData('nudged')) { this.giveJelly(mine); return; }
      mine.img.setData('nudged', true);
      this.tweens.add({ targets: mine.img, y: mine.home.y - 24 * this.lay.u, duration: 260, yoyo: true, repeat: 2 });
      return;
    }
    const b = this.bubbles[0];
    if (!b) return;
    this.bobo.hop(1);
    this.popBubble(b);
    this.idleMs = 3500;
  }

  private openStage(backdrop?: string): Stage {
    document.body.classList.add('staged'); // 演動畫時收起小鎮按鈕
    this.busy = true;
    this.sv.audio.duck = 0.5;
    this.stage?.close();
    this.stage = new Stage(this, this.lay, this.sv.audio, backdrop);
    return this.stage;
  }
  private pace(k: number): void {
    this.time.timeScale = this.sv.speed * k;
    this.tweens.timeScale = this.sv.speed * k;
  }
  private closeStage(): void {
    document.body.classList.remove('staged');
    this.pace(1);
    this.sv.ui.clearAll();
    this.stage?.close();
    this.stage = null;
    this.busy = false;
    this.sv.audio.duck = 1;
  }

  /** 看著對方的臉，選要做什麼。不合適時只看到對方的反應，再選一次。 */
  private async actStep(stage: Stage, cast: Cast, event: IslandEvent): Promise<string> {
    if (event.step.type !== 'act') return '';
    const { ui, audio } = this.sv;
    const { star, bobo } = cast;
    let options = shuffle(event.step.options);
    let wrong = 0;
    ui.takePicks();
    await stage.wait(1500);
    audio.line('whatDo');
    for (;;) {
      const good = options.find((o) => o.ok);
      const id = await ui.choose(options.map((o) => ({ id: o.id, svg: iconSvg(o.id), label: ACTION_WORD[o.id] })), good?.id ?? '');
      const picked = options.find((o) => o.id === id);
      if (!stage.alive) return new Promise(() => undefined);
      if (!picked || picked.ok) { recordPlay(this.sv.save, event.id, wrong, ui.takePicks()); return id; }
      wrong++;
      // 演出後果：看見對方的表情和身體變了
      const prop = stage.prop(picked.id, bobo.x + 46, FLOOR - 56, 58);
      stage.sfx(picked.id === 'drum' ? 'drum' : picked.id === 'laugh' ? 'laugh' : picked.id === 'shout' ? 'startle' : 'pop');
      await stage.move(prop, { angle: { from: -12, to: 12 }, yoyo: true, repeat: 2 }, 130);
      star.setMood(picked.reaction ?? 'sad').hop(1, 16);
      stage.sfx(picked.reaction === 'angry' ? 'grumble' : picked.reaction === 'cry' ? 'cry' : 'startle');
      bobo.setMood('surprised').look(star.x, FLOOR - 70);
      if (picked.line) audio.line(picked.line);
      const s = star.scaleX;
      await stage.move(star, { scale: s * 1.28 }, 380, 'Back.easeOut');
      await stage.wait(2000);
      prop.destroy();
      await stage.move(star, { scale: s }, 300);
      star.setMood(event.step.face);
      bobo.setMood('calm').look(star.x, FLOOR - 70);
      audio.line('tryAgain');
      options = options.filter((o) => o !== picked);
    }
  }

  /** 幫夥伴拼一句話：我很［心情］，我要［需求］。心情沒有標準答案。 */
  private async sayStep(stage: Stage, cast: Cast, event: IslandEvent): Promise<string> {
    const step = event.step;
    if (step.type !== 'say') return '';
    const { ui, audio } = this.sv;
    const { bobo } = cast;
    await stage.wait(1700);
    audio.line('howFeel');
    const feeling = (await ui.choose(step.feelings.map(feelingCard), step.feelings[0] ?? '')) as FeelingId;
    bobo.setMood(feeling);
    ui.showStrip(feeling, null);
    audio.say(sentence(feeling, null));
    await stage.wait(1300);
    audio.line('whatNeed');
    let needs = shuffle(step.needs);
    for (;;) {
      const need = (await ui.choose(needs.map(needCard), step.solves[0] ?? '', false)) as NeedId;
      ui.showStrip(feeling, need);
      audio.say(sentence(feeling, need));
      await stage.wait(1900);
      if (step.solves.includes(need)) { ui.hideStrip(); return need; }
      await this.honour(stage, cast, need);
      bobo.setMood(feeling);
      ui.showStrip(feeling, null);
      audio.line('whatNeed');
      needs = needs.filter((x) => x !== need);
    }
  }

  /** 說了就有用：每一種需求都會被回應，只是有些還沒解決問題。 */
  private async honour(stage: Stage, cast: Cast, need: NeedId): Promise<void> {
    const { bobo } = cast;
    if (need === 'hug') {
      const mimi = cast.others[0];
      if (!mimi) return;
      const back = mimi.x;
      await stage.walk(mimi, bobo.x + 62, 900);
      bobo.setMood('happy');
      stage.hearts(bobo.x + 30, FLOOR - 120);
      await stage.wait(1300);
      await stage.walk(mimi, back, 900);
      return;
    }
    const z = stage.prop('zzz', bobo.x + 56, FLOOR - 120, 34);
    bobo.setMood('sleep');
    stage.sfx('soft');
    await stage.wait(1700);
    z.destroy();
  }

  private finish(a: Active, level: CueLevel): void {
    const { save, audio } = this.sv;
    const firstTime = !save.counts[a.event.id];
    recordEvent(save, a.event.id, a.event.kind, level);
    writeSave(save);
    this.clearActive();
    this.refreshResidents();
    audio.play('yay');
    if (firstTime) {
      const last = this.residents.find((r) => r instanceof Critter || r instanceof Phaser.GameObjects.Image);
      if (last) this.sparkle(this.lay.w / 2, this.lay.horizon + 40 * this.lay.u, 12);
    }
    this.doneToday++;
    // 今天的事做完了，下一件事就是天黑
    this.nextIn = this.doneToday >= save.settings.eventsPerDay ? 2600 : 9000 + Math.random() * 5000;
  }

  private clearActive(): void {
    for (const o of this.active?.actors ?? []) { this.tweens.killTweensOf(o); o.destroy(); }
    this.active = null;
    this.counting = null;
    this.sv.audio.duck = 1;
    this.bobo.setMood('calm').lookAhead().setDepth(this.lay.home.y).walk(this.lay.home.x, this.lay.home.y, 900);
  }

  /** 天黑：自然的結束點，加一個離開螢幕的小任務 */
  private async night(): Promise<void> {
    if (this.active || this.busy) return;
    const { ui, audio, save } = this.sv;
    this.busy = true;
    const { w, h, u } = this.lay;
    const dark = this.add.rectangle(w / 2, h / 2, w, h, 0x2b3566, 0).setDepth(7900);
    this.tweens.add({ targets: dark, fillAlpha: 0.72, duration: 1800 });
    this.bobo.setMood('sleep');
    audio.duck = 0.4;
    audio.line('night');
    await this.pause(2600);
    const mission = MISSIONS[(save.day - 1) % MISSIONS.length] as MissionId;
    audio.line(mission);
    const did = await ui.mission(mission, () => audio.line(mission));
    if (did) { audio.play('yay'); this.sparkle(w / 2, h * 0.45, 12); await this.pause(900); }
    save.day++;
    writeSave(save);
    this.doneToday = 0;
    this.nextIn = 9000;
    audio.duck = 1;
    audio.line('morning');
    const sun = this.img('sun', w * 0.5, h * 0.5, 120).setDepth(7950);
    this.tweens.add({ targets: sun, y: 60 * u, alpha: 0, duration: 1600 });
    this.tweens.add({ targets: dark, fillAlpha: 0, duration: 1400, onComplete: () => { dark.destroy(); sun.destroy(); } });
    this.bobo.setMood('happy').hop(2);
    this.busy = false;
  }

  // ───────────── 小鎮 ─────────────
  /** 進小鎮：選地方 → 看短片 → 選做法 → 看結果。一天的事做完就回島上，天自然黑。 */
  async openTown(first?: string): Promise<void> {
    if (this.busy || this.stage || this.sv.ui.modal) return;
    // 島上剛好有事也要一按就打開；那件事等回來再發生
    if (this.active) { this.forced = this.active.event.id; this.clearActive(); }
    const { ui, save, audio } = this.sv;
    this.busy = true;
    audio.play('pop');
    let next: Scenario | Play | undefined = first ? scenarioById(first) ?? playById(first) : undefined;
    let straight = first === 'park3d';
    let inside = false; // 從遊戲屋進去的，玩完回遊戲屋
    const stars = (id: string, list: readonly (Scenario | Play)[]): { id: string; total: number; done: number } => ({ id, total: list.length, done: list.filter((s) => save.town[s.id]).length });
    for (;;) {
      if (!next) {
        const open = (place: string): readonly (Scenario | Play)[] => inside ? playsAt(place) : openAt(place, seasonOf(new Date().getMonth() + 1), save.settings.allSeasons);
        const peek = (name: string): void => audio.say(name);
        const place: string | null = straight ? 'park3d' : inside ? await ui.arcade(PLAYS.map((p) => stars(p.id, playsAt(p.id))), peek) : await ui.town(PLACES.map((p) => stars(p.id, open(p.id))), peek);
        straight = false;
        if (place === 'games') { inside = true; continue; }
        if (!place && inside) { inside = false; continue; }
        if (!place) break;
        if (place === 'park3d') {
          this.scene.pause();
          this.doneToday += await this.sv.park();
          this.scene.resume();
          if (this.doneToday >= save.settings.eventsPerDay) break;
          continue;
        }
        next = nextAt(open(place), save.town, this.townLast);
        if (!next) break;
      }
      ui.takePicks();
      const tries = 'film' in next ? await this.playGame(next) : await this.playScenario(next);
      inside = 'film' in next;
      recordTown(save, next.id, tries, ui.takePicks());
      writeSave(save);
      this.townLast = next.id;
      next = undefined;
      this.doneToday++;
      if (this.doneToday >= save.settings.eventsPerDay) break;
    }
    this.busy = false;
    audio.duck = 1;
    this.nextIn = this.doneToday >= save.settings.eventsPerDay ? 1500 : Math.max(this.nextIn, 7000);
  }

  /** 演一題，回傳換了幾次做法 */
  private async playScenario(sc: Scenario): Promise<number> {
    const { ui, audio } = this.sv;
    const film = filmOf(sc);
    this.townNow = sc.id;
    audio.prepare([sc.q, sc.ok, sc.retry, askFor(sc, 0), ...sc.choices.map((c) => c.text)]);
    const [backdrop] = await Promise.all([buildSet(this.game, film.set), buildFor(this.game, [...namesIn(film), ...FEEL_ART])]);
    const good = sc.choices.find((c) => c.ok) ?? sc.choices[0];
    let left = shuffle(sc.choices);
    let tries = 0;
    const tell = (stage: Stage, text: string): Promise<void> => {
      ui.caption(text, () => audio.speak(text));
      return stage.wait(audio.speak(text));
    };
    for (;;) {
      const stage = this.openStage(backdrop);
      ui.setStage(stage.rect);
      const show = new Director(stage, film, ui);
      await stage.wait(350);
      // 第一次：旁白和開場短片一起進行。換做法時快轉回到選擇的地方，不讓孩子重等一次
      let told: Promise<void>;
      if (tries === 0) {
        told = tell(stage, sc.q);
        await show.run(film.open);
      } else {
        ui.caption(sc.q, () => audio.speak(sc.q));
        show.quiet = true;
        this.pace(6);
        await show.run(film.open);
        this.pace(1);
        audio.line('tryAgain');
        told = stage.wait(1500);
      }
      const picking = ui.quiz(left.map((c) => ({ id: c.id, svg: cardPic(film.pics[c.id] ?? 'talk'), label: c.text })), good?.id ?? '');
      let picked = false;
      let hush = (): void => undefined;
      void told.then(async () => {
        if (picked) return;
        const asked = show.ask(askFor(sc, tries));
        hush = asked.off;
        await stage.wait(asked.ms + 200);
        hush();
        for (const c of left) {
          if (picked) return;
          ui.reading(c.id);
          await stage.wait(audio.speak(c.text) + 250);
        }
        if (!picked) ui.reading(null);
      });
      const id = await picking;
      picked = true;
      hush();
      show.quiet = false;
      if (!stage.alive) return new Promise(() => undefined);
      const choice = left.find((c) => c.id === id);
      audio.play('pop');
      ui.caption(choice?.text ?? '', () => undefined);
      await show.run(film.then[id] ?? '');
      if (choice?.ok) {
        for (const c of show.cast.values()) if (c.mood !== 'sleep') c.setMood('happy');
        audio.play('yay');
        ui.cheer();
        await stage.wait(700);
        await tell(stage, sc.ok);
        await stage.wait(500);
        this.townNow = null;
        this.closeStage();
        this.busy = true; // 還在小鎮裡
        return tries;
      }
      // 不合適：只看大家的表情，不出現「錯」
      tries++;
      await Promise.all([tell(stage, sc.retry), show.feel(sc.retry)]);
      left = left.filter((c) => c.id !== id);
      ui.clearAll();
    }
  }

  /** 開始演一段玩法：布景、角色、字幕 */
  private async setUp(play: Play, texts: readonly string[]): Promise<{ stage: Stage; show: Director; tell: (text: string) => Promise<void> }> {
    const { ui, audio } = this.sv;
    this.townNow = play.id;
    audio.prepare([play.q, play.ok, ...texts]);
    const [backdrop] = await Promise.all([buildSet(this.game, play.film.set), buildFor(this.game, namesIn(play.film))]);
    const stage = this.openStage(backdrop);
    ui.setStage(stage.rect);
    const tell = (text: string): Promise<void> => {
      ui.caption(text, () => audio.speak(text));
      return stage.wait(audio.speak(text));
    };
    await stage.wait(350);
    return { stage, show: new Director(stage, play.film, ui), tell };
  }
  /** 演完結果，回小鎮 */
  private async wrapUp(play: Play, stage: Stage, tell: (text: string) => Promise<void>): Promise<void> {
    this.sv.audio.play('yay');
    this.sv.ui.cheer();
    await stage.wait(700);
    await tell(play.ok);
    await stage.wait(700);
    this.townNow = null;
    this.closeStage();
    this.busy = true; // 還在小鎮裡
  }

  private playGame(p: Play): Promise<number> {
    switch (p.id.split('.')[0]) {
      case 'guess': return this.playGuess(p as Guess);
      case 'look': return this.playLook(p as Look);
      case 'stop': return this.playStop(p as StopGame);
      case 'chat': return this.playChat(p as Chat);
      case 'voice': return this.playVoice(p as VoiceGame);
      default: return this.playSay(p as Say);
    }
  }

  /** 他在看什麼：順著眼睛找東西。點錯或太久沒點，視線會畫出來。回傳點錯幾次 */
  private async playLook(g: Look): Promise<number> {
    const { ui, audio } = this.sv;
    const { stage, show, tell } = await this.setUp(g, [LINES.lookEyes, LINES.found]);
    await show.run(g.film.open);
    let wrong = 0;
    for (const target of g.eyes) {
      await show.run(`look ${g.who} 180; wait 250; look ${g.who} ${target}`);
      const spots = g.things.map((n) => show.spot(n));
      const told = tell(g.q);
      let clear = (): void => undefined;
      let drawn = false;
      const trace = (): void => { // 畫出視線
        if (drawn) return;
        drawn = true;
        void stage.sight(show.spot(g.who), show.spot(target)).then((off) => { if (drawn) clear = off; else off(); });
      };
      await new Promise<void>((resolve) => {
        let over = false;
        const finish = (): void => { if (over) return; over = true; off(); this.registry.remove('taps'); resolve(); };
        const off = stage.tappable(spots, (i) => {
          if (over) return;
          const name = g.things[i] ?? '';
          if (name === target) { finish(); return; }
          wrong++;
          audio.play('soft');
          void show.run(`&shake ${name}; &hop ${g.who}; look ${g.who} ${target}`);
          void tell(LINES.lookEyes);
          trace();
        });
        this.registry.set('taps', g.things.map((n, i) => ({ n, hit: n === target, ...stage.toCss(spots[i]?.x ?? 0, spots[i]?.y ?? 0) })));
        void told.then(() => stage.wait(8000)).then(() => { if (!over) trace(); });
        void stage.wait(26000).then(() => { if (!over) { ui.helped(); finish(); } }); // 一直沒點，就一起看
      });
      drawn = false;
      clear();
      audio.play('found');
      void tell(LINES.found);
      await show.run(`shake ${target}`);
      await stage.wait(500);
    }
    await tell(g.ok);
    await show.run(g.film.then['next'] ?? '');
    await this.wrapUp(g, stage, tell);
    return wrong;
  }

  /** 聽到就停：可以走就按，停了就不按。回傳太早按幾次 */
  private async playStop(g: StopGame): Promise<number> {
    const { ui, audio } = this.sv;
    const { stage, show, tell } = await this.setUp(g, [LINES.go, LINES.halt, LINES.stopped, LINES.early]);
    const told = tell(g.q);
    await show.run(g.film.open);
    await told;
    const bobo = show.cast.get('bobo');
    if (!bobo) throw new Error(g.id);
    const STEPS = 3;
    const ROUNDS = 4;
    const [from, to] = g.path;
    let step = 0;
    let early = 0;
    let going = false;
    let tapped: (() => void) | null = null;
    let calm = 0; // 停的時候，還要等多久
    let grace = false;
    const pad = ui.walker({ id: 'go', svg: cardPic(g.film.pics['go'] ?? 'step'), label: LINES.go }, { id: 'stop', svg: cardPic('stop'), label: LINES.halt }, () => {
      if (going) { tapped?.(); return; }
      if (grace) return; // 剛停的那一下來不及收手，不算
      early++;
      calm = Math.max(calm, 1800);
      bobo.hop(1, 6);
      audio.line('early');
    });
    const beat = async (): Promise<void> => { while (going && stage.alive) { audio.play('music'); await stage.wait(1150); } };
    for (let round = 0; round < ROUNDS; round++) {
      if (round > 0) await show.run(g.film.then['go'] ?? '');
      pad.set(true);
      going = true;
      if (g.music) void beat();
      for (let i = 0; i < STEPS; i++) {
        await new Promise<void>((resolve) => {
          let done = false;
          const next = (): void => { if (done) return; done = true; tapped = null; resolve(); };
          tapped = next;
          void stage.wait(5000).then(() => { if (!done) pad.hint(true); });
          void stage.wait(10000).then(() => { if (!done) { ui.helped(); next(); } });
        });
        pad.hint(false);
        step++;
        audio.note(step);
        bobo.walk(from + ((to - from) * step) / (STEPS * ROUNDS), bobo.y, 420);
        await stage.wait(430);
      }
      if (round === ROUNDS - 1) break;
      going = false;
      grace = true;
      pad.set(false);
      if (round === 0 && g.id !== 'stop.friend') audio.line('halt');
      await show.run(g.film.then['stop'] ?? '');
      await stage.wait(700);
      grace = false;
      calm = 1800 + randInt(0, 2) * 700;
      while (calm > 0) { await stage.wait(100); calm -= 100; }
      audio.play('found');
      if (round === 0) await tell(LINES.stopped);
    }
    going = false;
    ui.clearCards();
    await show.run(g.film.then['next'] ?? '');
    await this.wrapUp(g, stage, tell);
    return early;
  }

  /** 聊聊天：朋友說、孩子選一句回答；中間換孩子反問 */
  private async playChat(c: Chat): Promise<number> {
    const { ui, audio, save } = this.sv;
    const level = modelLevel(save.town[c.id] ?? 0);
    const { stage, show, tell } = await this.setUp(c, [LINES.yourSay, ...c.turns.flatMap((t) => ('ask' in t ? [t.ask, t.back] : [t.say, ...t.replies.map((r) => r.text)]))]);
    const told = tell(c.q);
    await show.run(c.film.open);
    await told;
    for (const t of c.turns) {
      if ('ask' in t) {
        if (level < 2) { // 先示範怎麼問
          const model = show.ask(t.ask);
          await stage.wait(model.ms + 200);
          model.off();
        }
        ui.caption(t.ask, () => audio.speak(t.ask, 'kid'));
        const mine = ui.mySay(LINES.saidIt);
        audio.line('yourSay');
        await mine;
        if (!stage.alive) return new Promise(() => undefined);
        audio.play('found');
        await show.run(`hop bobo; say ${c.friend} ${t.back}; hop ${c.friend}`);
        continue;
      }
      ui.caption(t.say, () => audio.speak(t.say, 'grown'));
      await show.run(`say ${c.friend} ${t.say}`);
      const cards = shuffle(t.replies);
      const picking = ui.quiz(cards.map((r) => ({ id: String(t.replies.indexOf(r)), svg: cardPic(r.pic), label: r.text })), '0');
      let picked = false;
      void (async () => {
        await stage.wait(400);
        for (const r of cards) {
          if (picked) return;
          ui.reading(String(t.replies.indexOf(r)));
          await stage.wait(audio.speak(r.text, 'kid') + 250);
        }
        if (!picked) ui.reading(null);
      })();
      const reply = t.replies[Number(await picking)] as Reply;
      picked = true;
      if (!stage.alive) return new Promise(() => undefined);
      audio.play('pop');
      await show.run(`say bobo ${reply.text}; mood ${c.friend} happy; say ${c.friend} ${reply.back}`);
    }
    await show.run(c.film.then['next'] ?? '');
    await this.wrapUp(c, stage, tell);
    return 0;
  }

  /** 小聲大聲：選多大的聲音，聽聽看，再看別人的反應。回傳換了幾次 */
  private async playVoice(v: VoiceGame): Promise<number> {
    const { ui, audio } = this.sv;
    const { stage, show, tell } = await this.setUp(v, [LINES.howLoud, LINES.tooLoud, LINES.tooSoft, v.line, ...LOUDNESS.map((l) => l.text)]);
    let told = tell(v.q);
    await show.run(v.film.open);
    await told;
    let left = [...LOUDNESS];
    const at = (id: string): number => LOUDNESS.findIndex((l) => l.id === id);
    for (let tries = 0; ; tries++) {
      const picking = ui.quiz(left.map((l) => ({ id: l.id, svg: cardPic(l.pic), label: l.text })), v.fit);
      let picked = false;
      const cards = left;
      told = tell(LINES.howLoud);
      void told.then(async () => {
        for (const l of cards) {
          if (picked) return;
          ui.reading(l.id);
          await stage.wait(audio.speak(l.text) + 200);
        }
        if (!picked) ui.reading(null);
      });
      const id = await picking;
      picked = true;
      if (!stage.alive) return new Promise(() => undefined);
      const how = LOUDNESS[at(id)] ?? LOUDNESS[1];
      if (!how) throw new Error(id);
      audio.play('pop');
      ui.caption(v.line, () => audio.speak(v.line, 'kid', how.gain));
      await show.voice('bobo', v.line, how.gain, how.size);
      if (id === v.fit) {
        await show.run(v.film.then['next'] ?? '');
        await this.wrapUp(v, stage, tell);
        return tries;
      }
      await show.run(v.film.then[id] ?? '');
      await tell(at(id) > at(v.fit) ? LINES.tooLoud : LINES.tooSoft);
      left = left.filter((l) => l.id !== id);
    }
  }

  /** 猜猜看：短片停在一半，猜接下來的事。猜哪一個都播真的結果。回傳 0 猜到、1 沒猜到 */
  private async playGuess(g: Guess): Promise<number> {
    const { ui, audio } = this.sv;
    const { stage, show, tell } = await this.setUp(g, [LINES.askNext, LINES.guessed, LINES.letsSee, ...g.choices.map((c) => c.text)]);
    const told = tell(g.q);
    await show.run(g.film.open);
    await told;
    const cards = shuffle(g.choices);
    const picking = ui.quiz(cards.map((c) => ({ id: c.id, svg: cardPic(g.film.pics[c.id] ?? 'star'), label: c.text })), 'next');
    let picked = false;
    const asked = show.ask(LINES.askNext);
    void (async () => {
      await stage.wait(asked.ms + 200);
      asked.off();
      for (const c of cards) {
        if (picked) return;
        ui.reading(c.id);
        await stage.wait(audio.speak(c.text) + 250);
      }
      if (!picked) ui.reading(null);
    })();
    const id = await picking;
    picked = true;
    asked.off();
    if (!stage.alive) return new Promise(() => undefined);
    audio.play('pop');
    await tell(id === 'next' ? LINES.guessed : LINES.letsSee);
    await show.run(g.film.then['next'] ?? '');
    await this.wrapUp(g, stage, tell);
    return id === 'next' ? 0 : 1;
  }

  /** 換你說：拼一句話 → 聽示範（越玩越少）→ 孩子自己說 → 大人回應 */
  private async playSay(s: Say): Promise<number> {
    const { ui, audio, save } = this.sv;
    const whole = wholeSay(s);
    const level = modelLevel(save.town[s.id] ?? 0);
    const { stage, show, tell } = await this.setUp(s, [LINES.yourSay, whole, ...s.parts]);
    await show.run(s.film.open);
    const told = tell(s.q);
    await ui.build(s.parts.map((text, i) => ({ id: String(i), svg: cardPic(s.film.pics[i ? 'b' : 'a'] ?? 'talk'), label: text })), (text) => { if (level < 2) audio.speak(text, 'kid'); });
    if (!stage.alive) return new Promise(() => undefined);
    void told;
    await stage.wait(level < 2 ? 1300 : 400);
    if (level < 2) {
      const model = show.ask(level === 0 ? whole : s.parts[0]);
      await stage.wait(model.ms + 200);
      model.off();
    }
    ui.caption(whole, () => audio.speak(whole, 'kid'));
    const mine = ui.mySay(LINES.saidIt);
    audio.line('yourSay');
    await mine;
    if (!stage.alive) return new Promise(() => undefined);
    audio.play('found');
    show.cast.get('bobo')?.hop(1, 10);
    await show.run(s.film.then['next'] ?? '');
    await this.wrapUp(s, stage, tell);
    return 0;
  }

  /** 重看：開場 → 換孩子點 → 圓滿的做法 */
  private async replay(sc: Scenario): Promise<void> {
    const { ui, audio } = this.sv;
    const film = filmOf(sc);
    const good = sc.choices.find((c) => c.ok);
    this.busy = true;
    const [backdrop] = await Promise.all([buildSet(this.game, film.set), buildFor(this.game, namesIn(film))]);
    const stage = this.openStage(backdrop);
    ui.setStage(stage.rect);
    const show = new Director(stage, film, ui);
    const say = (t: string): number => { ui.caption(t, () => audio.speak(t)); return audio.speak(t); };
    say(sc.q);
    await show.run(film.open);
    await stage.yourTurn(show.cast.get('bobo') ?? { x: 180, y: 200 } as Critter);
    ui.caption(good?.text ?? '', () => undefined);
    await show.run(film.then[good?.id ?? ''] ?? '');
    ui.cheer();
    await stage.wait(say(sc.ok) + 400);
    this.closeStage();
    this.nextIn = Math.max(this.nextIn, 6000);
  }

  // ───────────── 小電視 ─────────────
  private async openTv(): Promise<void> {
    if (this.busy || this.active || this.sv.ui.modal) return;
    const { ui, save, audio } = this.sv;
    audio.play('pop');
    const seen = EVENTS.filter((e) => save.counts[e.id]);
    const films = SCENARIOS.filter((s) => save.town[s.id]);
    if (!seen.length && !films.length) { this.bobo.look(this.lay.tv.x, this.lay.tv.y).hop(); return; }
    const id = await ui.tv([
      ...seen.map((e) => ({ id: e.id, svg: iconSvg(EVENT_ICON[e.id]), label: e.id, mute: true })),
      ...films.map((s) => ({ id: s.id, svg: cardPic(filmOf(s).pics[s.choices.find((c) => c.ok)?.id ?? ''] ?? 'star'), label: PLACES.find((p) => p.id === s.place)?.name ?? '' })),
    ]);
    const film = id ? scenarioById(id) : undefined;
    if (film && !this.busy) { await this.replay(film); return; }
    const event = id ? eventById(id) : undefined;
    if (!event || this.busy) return;
    const stage = this.openStage();
    const n = event.step.type === 'count' ? event.step.max : 1;
    const cast = CARTOONS[event.id].open(stage, n);
    audio.play(CUE_SFX[event.id]);
    await stage.wait(900);
    if (cast.bobo !== cast.star) cast.bobo.look(cast.star.x, cast.star.y - 50);
    audio.line(event.line);
    await stage.wait(1200);
    // 停下來，換孩子點，動畫才繼續
    await stage.yourTurn((event.id === 'flower' ? cast.props[0] : undefined) ?? cast.star);
    await CARTOONS[event.id].finale(stage, cast, n);
    this.closeStage();
    this.nextIn = Math.max(this.nextIn, 6000);
  }

  // ───────────── 我要說 ─────────────
  /** 孩子說出需求後，遊戲真的照做 */
  /** 記下孩子說的話；「小聲一點」立刻照做 */
  heard(said: Said): void {
    const { audio, save } = this.sv;
    for (const k of [said.feeling, said.need]) if (k) save.said[k] = (save.said[k] ?? 0) + 1;
    if (said.need === 'quiet') { save.settings.volume = Math.max(0.1, save.settings.volume * 0.55); audio.applyVolume(); }
    writeSave(save);
  }
  respond(said: Said): void {
    const { audio } = this.sv;
    const { u } = this.lay;
    this.heard(said);
    if (said.need === 'stop') {
      this.townNow = null;
      this.closeStage();
      if (this.active) this.clearActive();
      this.nextIn = 20000;
      return;
    }
    if (said.need === 'rest') {
      this.scene.pause();
      audio.line('breathe');
      void this.sv.ui.rest().then(() => this.scene.resume());
      return;
    }
    if (this.busy) return;
    if (said.need === 'more' && !this.active) this.nextIn = Math.min(this.nextIn, 1200);
    if (said.need === 'hug' || said.need === 'help' || (said.feeling && !said.need)) {
      this.bobo.setMood('happy').hop(2);
      for (const dx of [-26, 0, 26]) {
        const h = this.img('heart', this.bobo.x + dx * u, this.bobo.y - 90 * u, 30).setDepth(7000);
        this.tweens.add({ targets: h, y: '-=' + 70 * u, alpha: 0, duration: 1700, delay: (dx + 26) * 8, onComplete: () => h.destroy() });
      }
      if (said.need === 'help' && this.active?.ladder) this.notice(this.active, 4);
      this.time.delayedCall(1800, () => { if (!this.active) this.bobo.setMood('calm'); });
    }
  }

  /** 只給自動檢查用的狀態摘要 */
  inspect(): Record<string, unknown> {
    const css = window.innerWidth / this.scale.width;
    const xy = (p: Point): { x: number; y: number } => ({ x: Math.round(p.x * css), y: Math.round(p.y * css) });
    return {
      event: this.active?.event.id ?? null, level: this.active?.ladder?.level ?? null, counting: this.counting ? { need: this.counting.need, filled: this.counting.filled, at: xy(this.counting.at) } : null,
      busy: this.busy, stage: !!this.stage, town: this.townNow, target: this.active ? xy(this.active.target) : null, stageSize: [STAGE_W, STAGE_H],
      bubbles: this.bubbles.map((b) => xy(b.box)), jellies: this.jellies.map((j) => ({ v: j.value, ...xy(j.img) })), tv: xy(this.lay.tv), doneToday: this.doneToday, day: this.sv.save.day, taps: (this.registry.get('taps') as unknown) ?? null,
    };
  }
}
