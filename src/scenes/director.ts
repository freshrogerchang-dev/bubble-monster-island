import type * as Phaser from 'phaser';
import { Critter } from '../actors/Critter';
import { SPECIES, TOWNSFOLK } from '../art/svg';
import type { Mood, Species } from '../art/svg';
import type { SfxName } from '../audio/audio';
import { animalFilm, animalIn, feelFilm, parseFilm, whoFeels } from '../data/town';
import type { Film } from '../data/films';
import { SETS } from '../art/places';
import type { TextureId } from '../art/textures';
import type { Ui } from '../ui/Ui';
import type { Stage } from './Stage';

type Img = Phaser.GameObjects.Image;
type Thing = Critter | Img;
export const isSpecies = (n: string): n is Species => ([...SPECIES, ...TOWNSFOLK] as string[]).includes(n);
const KIDS: Partial<Record<Species, number>> = { bobo: 0.78, mimi: 0.78, kiki: 0.76, baby: 0.6, anan: 0.84, ball1: 0.52, ball2: 0.52, ball3: 0.52, ball4: 0.52, ball5: 0.52 };
/** 放在角色後面的大東西 */
const BEHIND = new Set(['puddle', 'leaves', 'bed', 'bench', 'chair', 'toilet', 'sink', 'fridge', 'bin', 'slide', 'tv', 'waitsign', 'redlight', 'greenlight', 'bus', 'tulip', 'grill', 'panel', 'ticket', 'sun', 'picturelist', 'bush', 'flag', 'monkey', 'panda', 'elephant', 'hippo', 'trex', 'fossil', 'notouch']);

/** 照著劇本演。關掉舞台後，未完成的指令永遠不會繼續。 */
export class Director {
  readonly cast = new Map<string, Critter>();
  private readonly props = new Map<string, Img>();
  private readonly held = new Map<string, { by: string; dx: number; dy: number }>();
  private readonly floor: number;
  private weather: 'rain' | 'snow' | null = null;
  private drops = 0;
  /** 快轉中：不說話、不出聲、不想事情 */
  quiet = false;

  constructor(private readonly s: Stage, film: Film, private readonly ui: Ui) {
    this.floor = SETS[film.set].floor;
    for (const part of film.cast.split(';')) {
      const [name = '', x = '0', mood = 'calm', side = ''] = part.trim().split(/\s+/);
      this.enter(name, Number(x), mood as Mood, side === 'left');
    }
    // 小朋友站前面，才不會被大人擋住
    for (const [name, c] of this.cast) if (KIDS[name as Species]) s.toFront(c);
    s.onTick((dt) => this.tick(dt));
  }

  private enter(name: string, x: number, mood: Mood, left = false): void {
    if (!isSpecies(name)) throw new Error(`沒有這個角色：${name}`);
    this.cast.set(name, this.s.critter(name, x, mood, KIDS[name] ?? 1.05, this.floor, left));
  }
  private actor(name: string): Critter {
    const c = this.cast.get(name);
    if (!c) throw new Error(`角色不在場：${name}`);
    return c;
  }
  private thing(name: string): Thing {
    const t = this.cast.get(name) ?? this.props.get(name);
    if (!t) throw new Error(`找不到：${name}`);
    return t;
  }
  private headY(t: Thing): number {
    return t instanceof Critter ? t.y - 122 * t.scaleY : t.y - t.displayHeight / 2;
  }

  /** 手上的東西跟著走；下雨下雪 */
  private tick(dt: number): void {
    for (const [id, h] of this.held) {
      const p = this.props.get(id);
      const c = this.cast.get(h.by);
      if (p && c) p.setPosition(c.x + h.dx, c.y + h.dy);
    }
    if (!this.weather) return;
    this.drops += dt;
    if (this.drops < (this.weather === 'rain' ? 32 : 150)) return;
    this.drops = 0;
    const rain = this.weather === 'rain';
    const d = this.s.prop(rain ? 'drop' : 'snow', Math.random() * 380 - 10, -10, rain ? 15 : 13);
    d.setAlpha(0.8);
    void this.s.move(d, { y: 300, x: d.x + (rain ? -14 : (Math.random() - 0.5) * 60) }, rain ? 700 : 2600, 'Linear').then(() => d.destroy());
  }

  async run(src: string): Promise<void> {
    for (const c of parseFilm(src)) {
      const job = this.act(c.verb, c.args);
      if (c.wait) await job;
    }
  }

  /** 選了不合適的做法：旁白說話的時候，靠近看被影響的人 */
  async feel(retry: string): Promise<void> {
    const pet = animalIn(retry, (n) => this.props.has(n));
    if (pet) return this.run(animalFilm(pet));
    const here = [...this.cast].filter(([, c]) => c.x > 24 && c.x < 336);
    if (!here.length) return;
    const moods = Object.fromEntries(here.map(([n, c]) => [n, c.mood]));
    const who = whoFeels(retry, moods);
    await this.run(feelFilm(who, moods[who] ?? 'calm'));
  }

  /** 波波轉頭問孩子。回傳說多久，和收掉對話框的方法 */
  ask(text: string): { readonly ms: number; readonly off: () => void } {
    const ms = Math.max(1200, this.s.audio.speak(text, 'kid'));
    const c = this.cast.get('bobo');
    if (!c || c.x < 0 || c.x > 360) return { ms, off: () => undefined };
    const at = this.s.toCss(c.x, this.headY(c));
    const off = this.ui.bubble(text, at.x, at.y);
    c.hop(1, 10);
    return { ms, off };
  }

  /** 一樣東西在舞台的位置 */
  spot(name: string): { readonly x: number; readonly y: number; readonly size: number } {
    const t = this.thing(name);
    return t instanceof Critter ? { x: t.x, y: t.y - 60 * t.scaleY, size: 90 } : { x: t.x, y: t.y, size: t.displayHeight };
  }
  /** 用選好的音量說話，對話框的字也跟著變大變小 */
  async voice(name: string, text: string, gain: number, size: number): Promise<void> {
    const c = this.actor(name);
    const ms = Math.max(1300, this.s.audio.speak(text, 'kid', gain));
    const at = this.s.toCss(c.x, this.headY(c));
    const off = this.ui.bubble(text, at.x, at.y, size);
    c.hop(2, 5 + size / 2);
    await this.s.wait(ms);
    off();
  }

  private async act(verb: string, a: readonly string[]): Promise<void> {
    const { s } = this;
    const [n = '', p = '', q = '', r = ''] = a;
    switch (verb) {
      case 'wait': return s.wait(Number(n));
      case 'sfx': if (this.quiet) return; s.sfx(n as SfxName); return s.wait(180);
      case 'mood': this.actor(n).setMood(p as Mood); if (['scared', 'cry', 'angry'].includes(p)) this.actor(n).hop(1, 10); return s.wait(260);
      case 'look': {
        const t = this.cast.get(p) ?? this.props.get(p);
        const x = t ? t.x : Number(p);
        this.actor(n).look(x, t ? (t instanceof Critter ? t.y - 65 * t.scaleY : t.y) : this.floor - 60);
        return s.wait(220);
      }
      case 'walk': {
        const c = this.actor(n);
        const x = Number(p);
        const ms = Number(q) || Math.min(1500, 260 + Math.abs(x - c.x) * 7);
        c.walk(x, c.y, ms);
        return s.wait(ms);
      }
      case 'to': {
        const t = this.thing(n);
        this.held.delete(n);
        const ms = Number(r) || 650;
        if (t instanceof Critter && ms > 50) { t.walk(Number(p), Number(q), ms); return s.wait(ms); }
        return s.move(t, { x: Number(p), y: Number(q) }, ms);
      }
      case 'hop': this.actor(n).hop(Number(p) || 1, 24); if (Number(p) > 1 && !this.quiet) s.sfx('pop'); return s.wait(340 * (Number(p) || 1));
      case 'tilt': return s.move(this.thing(n), { angle: Number(p) }, 260);
      case 'size': return s.move(this.actor(n), { scale: Number(p) }, 300);
      case 'shake': {
        const t = this.thing(n);
        const at = t.angle;
        await s.move(t, { angle: { from: at - 7, to: at + 7 }, yoyo: true, repeat: 2 }, 80);
        t.setAngle(at);
        return;
      }
      case 'add': this.enter(n, Number(p), (q || 'calm') as Mood); return;
      case 'merge': { // 兩個角色合體成第三個
        const [x, y] = [this.actor(n), this.actor(p)];
        const mid = (x.x + y.x) / 2;
        x.walk(mid - 14, x.y, 600);
        y.walk(mid + 14, y.y, 600);
        await s.wait(620);
        s.sfx('found');
        await s.move([x, y], { x: mid, scale: 0.2 }, 260, 'Back.easeIn');
        for (const [name, c] of [[n, x], [p, y]] as const) { this.cast.delete(name); c.destroy(); }
        this.enter(q, mid, 'happy');
        const c = this.actor(q);
        const full = c.scaleX;
        c.setScale(0.2);
        return s.move(c, { scale: full }, 380, 'Back.easeOut');
      }
      case 'put': {
        const size = Number(r) || 50;
        const img = s.prop(n as TextureId, Number(p), 0, size);
        img.y = q === 'f' ? this.floor + 4 - img.displayHeight / 2 : Number(q);
        if (BEHIND.has(n)) s.toBack(img);
        this.props.set(a[4] ?? n, img);
        return s.pop(img, 220);
      }
      case 'swap': (this.thing(n) as Img).setTexture(p); return s.wait(150);
      case 'del': {
        const t = this.props.get(n);
        if (!t) throw new Error(`找不到：${n}`);
        this.props.delete(n);
        this.held.delete(n);
        return s.move(t, { scale: 0 }, 200, 'Back.easeIn').then(() => t.destroy());
      }
      case 'hold': {
        const c = this.actor(p);
        const img = this.thing(n) as Img;
        // 大多拿在手邊；口罩、帽子、圍巾、外套直接穿戴
        const key = img.texture.key;
        const k = c.scaleY;
        const wear: Record<string, [number, number]> = { boots: [0, -8], mask: [0, -40], hat: [0, -100], scarf: [0, -34], coat: [0, -26], tshirt: [0, -26], umbrella: [16, -112], backpack: [-34, -44] };
        const [dx, dy] = wear[key] ?? [38, -38];
        this.held.delete(n);
        await s.move(img, { x: c.x + dx * k, y: c.y + dy * k }, 260);
        this.held.set(n, { by: p, dx: dx * k, dy: dy * k });
        return;
      }
      case 'drop': this.held.delete(n); return;
      case 'hearts': { const t = this.thing(n); s.hearts(t.x, this.headY(t) + 10); return s.wait(500); }
      case 'emit': {
        const t = this.thing(p);
        const count = Number(q) || 3;
        for (let i = 0; i < count; i++) {
          const o = s.prop(n as TextureId, t.x, (t.y + this.headY(t)) / 2, 26).setAlpha(0.95);
          const ang = -Math.PI / 2 + (count === 1 ? 0 : (i / (count - 1) - 0.5) * 2.4);
          void s.move(o, { x: t.x + Math.cos(ang) * 58, y: this.headY(t) + 12 + Math.sin(ang) * 26, alpha: 0, angle: (i % 2 ? 1 : -1) * 40 }, 1000 + i * 70, 'Quad.easeOut').then(() => o.destroy());
        }
        return s.wait(620);
      }
      case 'think': {
        if (this.quiet) return;
        const c = this.actor(n);
        await s.think(c.x, this.headY(c), isSpecies(p) ? null : (p as TextureId), isSpecies(p) ? p : null);
        return;
      }
      case 'say': {
        if (this.quiet) return;
        const c = this.actor(n);
        const text = a.slice(1).join(' ');
        const ms = Math.max(1300, s.audio.speak(text, KIDS[n as Species] ? 'kid' : 'grown'));
        const at = s.toCss(c.x, this.headY(c));
        const off = this.ui.bubble(text, at.x, at.y);
        c.hop(2, 8);
        await s.wait(ms);
        off();
        return;
      }
      case 'zoom': { const t = this.thing(n); return s.zoom(t.x, t instanceof Critter ? t.y - 62 * t.scaleY : t.y, Number(p) || 1.5); }
      case 'wide': return s.zoom(180, 150, 1);
      case 'rain': case 'snow': this.weather = verb; if (verb === 'rain') s.sfx('rain'); return s.wait(500);
      case 'quake': if (this.quiet) return; s.sfx('drum'); return s.quake();
      default: throw new Error(`不認得的指令：${verb}`);
    }
  }
}
