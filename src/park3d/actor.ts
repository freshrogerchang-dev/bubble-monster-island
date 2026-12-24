import * as THREE from 'three';
import type { Mood } from '../art/svg';
import { ease } from './clock';
import type { Clock } from './clock';

const INK = new THREE.MeshStandardMaterial({ color: '#33241e', roughness: 0.4 });
const RED = new THREE.MeshStandardMaterial({ color: '#b4553f', roughness: 0.6 });
const TEAR = new THREE.MeshStandardMaterial({ color: '#7cc4ee', roughness: 0.2 });
const WHITE = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
const SHADE = new THREE.MeshBasicMaterial({ color: '#2f4a2a', transparent: true, opacity: 0.2, depthWrite: false });
const paint = (color: string): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  return o;
};
/** 球排成一列往斜後方，手機直拿也放得下 */
const STEP = { x: 0.76, z: -0.4 };

interface Eye { readonly all: THREE.Object3D; readonly moving: readonly THREE.Object3D[]; readonly home: readonly THREE.Vector3[] }
type Mouth = 'smile' | 'grin' | 'frown' | 'oh' | 'flat';
const MOUTH: Record<Mood, Mouth> = {
  calm: 'smile', happy: 'grin', sad: 'frown', cry: 'frown', angry: 'frown', scared: 'oh', surprised: 'oh', tired: 'flat', sleep: 'flat', pain: 'frown',
};

/** 會走、會跳、有表情的角色。臉一直朝向孩子，才看得到表情和數字。 */
export class Actor {
  readonly root = new THREE.Group();
  mood: Mood = 'calm';
  /** 每一顆球（波波只有身體） */
  readonly balls: THREE.Object3D[] = [];
  private readonly base: number[] = [];
  private readonly extra: number[] = [];
  private readonly body = new THREE.Group();
  private readonly mouths = new Map<Mouth, THREE.Object3D>();
  private readonly brows: THREE.Mesh[] = [];
  private readonly tears: THREE.Mesh[] = [];
  private readonly eyes: Eye[] = [];
  private t = Math.random() * 6;
  private jump = 0;
  private trip = 0;

  private constructor(readonly name: string, private readonly clock: Clock, head: THREE.Object3D) {
    this.root.add(this.body);
    this.root.userData['actor'] = this;
    const arc = new THREE.TorusGeometry(0.1, 0.018, 8, 18, Math.PI);
    const add = (kind: Mouth, o: THREE.Object3D): void => { o.visible = false; head.add(o); this.mouths.set(kind, o); };
    const smile = mesh(arc, INK, 0, 0.13, 0.485); smile.rotation.z = Math.PI; smile.scale.y = 0.6; add('smile', smile);
    const frown = mesh(arc, INK, 0, 0.065, 0.492); frown.scale.y = 0.6; add('frown', frown);
    const grin = mesh(new THREE.SphereGeometry(0.115, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), RED, 0, 0.135, 0.475); grin.scale.set(1, 0.78, 0.35); add('grin', grin);
    const oh = mesh(new THREE.SphereGeometry(0.055, 14, 10), RED, 0, 0.095, 0.485); oh.scale.set(1, 1.2, 0.4); add('oh', oh);
    const flat = mesh(new THREE.CapsuleGeometry(0.017, 0.12, 4, 8), INK, 0, 0.09, 0.495); flat.rotation.z = Math.PI / 2; add('flat', flat);
    for (const s of [-1, 1]) {
      const b = mesh(new THREE.CapsuleGeometry(0.02, 0.13, 4, 8), INK, s * 0.17, 0.43, 0.35);
      b.rotation.set(-0.5, 0, Math.PI / 2);
      head.add(b); this.brows.push(b);
      const d = mesh(new THREE.SphereGeometry(0.045, 10, 8), TEAR, s * 0.25, 0.1, 0.44);
      d.scale.y = 1.4; d.visible = false;
      head.add(d); this.tears.push(d);
    }
    this.setMood('calm');
  }

  /** 波波：薄荷綠、兩根觸角 */
  static bobo(clock: Clock): Actor {
    const head = new THREE.Group();
    head.position.y = 0.68;
    const mint = paint('#8fd9c8');
    const trunk = mesh(new THREE.SphereGeometry(0.5, 32, 22), mint); trunk.scale.set(1, 1.18, 0.96);
    const belly = mesh(new THREE.SphereGeometry(0.3, 24, 14), paint('#dcf6ef'), 0, -0.24, 0.24); belly.scale.set(1, 0.8, 0.82);
    head.add(trunk, belly);
    const me = new Actor('bobo', clock, head);
    for (const s of [-1, 1]) {
      const stem = mesh(new THREE.CapsuleGeometry(0.024, 0.24, 4, 8), INK, s * 0.2, 0.68, 0); stem.rotation.z = -s * 0.42;
      head.add(stem, mesh(new THREE.SphereGeometry(0.085, 14, 10), paint('#fff3b8'), s * 0.27, 0.84, 0));
      const eye = new THREE.Group(); eye.position.set(s * 0.165, 0.255, 0.42);
      const w = mesh(new THREE.SphereGeometry(0.13, 18, 14), WHITE); w.scale.z = 0.6;
      const p = mesh(new THREE.SphereGeometry(0.075, 14, 10), INK, 0, 0, 0.058); p.scale.z = 0.45;
      const g = mesh(new THREE.SphereGeometry(0.022, 8, 6), WHITE, 0.018, 0.034, 0.09); g.scale.z = 0.5;
      eye.add(w, p, g); head.add(eye);
      me.eyes.push({ all: eye, moving: [p, g], home: [p.position.clone(), g.position.clone()] });
      const foot = mesh(new THREE.SphereGeometry(0.15, 16, 10), paint('#5fb8a5'), s * 0.19, 0.08, 0.08); foot.scale.set(0.9, 0.55, 1.2);
      me.root.add(foot);
    }
    me.balls.push(head); me.base.push(head.position.y); me.extra.push(0);
    me.body.add(head);
    me.shadow(0, 0);
    return me;
  }

  /** 球球龍：模型來自 tools/blender/balls.py */
  static dino(n: number, model: THREE.Object3D, clock: Clock): Actor {
    const parts = new Map<string, THREE.Object3D>();
    model.traverse((o) => { parts.set(o.name.replace(`ball${n}`, ''), o); });
    const need = (k: string): THREE.Object3D => { const o = parts.get(k); if (!o) throw new Error(`模型 ${n} 少了 ${k}`); return o; };
    const head = need('b1');
    const me = new Actor(`ball${n}`, clock, head);
    need('mouth').visible = false;
    for (const side of ['L', 'R']) {
      const moving = [need(`pupil${side}`), need(`glint${side}`)];
      me.eyes.push({ all: need(`eye${side}`), moving, home: moving.map((o) => o.position.clone()) });
    }
    for (let i = 1; i <= n; i++) {
      const b = need(`b${i}`);
      me.balls.push(b); me.base.push(b.position.y); me.extra.push(0);
    }
    for (const [k, o] of parts) if (/^foot\d-?1$/.test(k)) { me.root.add(o); me.feet.push({ o, i: Number(k[4]) - 1, s: k.endsWith('-1') ? -1 : 1 }); }
    for (const b of me.balls) me.body.add(b);
    me.tail = need('tail');
    me.tailHome = { p: me.tail.position.clone(), q: me.tail.quaternion.clone() };
    for (let i = 0; i < n; i++) me.shadow(0, 0);
    me.face(1);
    return me;
  }
  private readonly feet: { o: THREE.Object3D; i: number; s: number }[] = [];
  private readonly shadows: THREE.Mesh[] = [];
  private tail: THREE.Object3D | null = null;
  private tailHome: { p: THREE.Vector3; q: THREE.Quaternion } | null = null;
  private shadow(x: number, z: number): void {
    const s = mesh(new THREE.CircleGeometry(0.46, 24), SHADE, x, 0.012, z);
    s.rotation.x = -Math.PI / 2;
    this.root.add(s); this.shadows.push(s);
  }

  /** 身體往右（1）或往左（-1）排；數字和臉不會左右相反 */
  face(dir: 1 | -1): this {
    this.balls.forEach((b, i) => { b.position.x = dir * i * STEP.x; b.position.z = i * STEP.z; });
    this.shadows.forEach((s, i) => { s.position.x = dir * i * STEP.x; s.position.z = i * STEP.z; });
    for (const f of this.feet) f.o.position.set(dir * f.i * STEP.x + f.s * 0.17, f.o.position.y, f.i * STEP.z + 0.1);
    if (this.tail && this.tailHome) {
      const { p, q } = this.tailHome;
      this.tail.position.set(p.x * dir, p.y, p.z);
      if (dir === 1) this.tail.quaternion.copy(q); else this.tail.quaternion.set(q.x, -q.y, -q.z, q.w);
    }
    return this;
  }
  /** 身體中央的水平位置，給鏡頭和泡泡用 */
  get x(): number { return this.root.position.x; }
  get z(): number { return this.root.position.z; }
  put(x: number, z: number): this { this.trip++; this.root.position.set(x, 0, z); this.root.rotation.y = 0; this.root.visible = true; this.root.scale.setScalar(1); return this; }
  hide(): this { this.trip++; this.root.visible = false; return this; }

  setMood(m: Mood): this {
    this.mood = m;
    for (const [k, o] of this.mouths) o.visible = k === MOUTH[m];
    const tilt = m === 'angry' ? 0.45 : ['sad', 'cry', 'pain', 'scared'].includes(m) ? -0.42 : 0;
    this.brows.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z = Math.PI / 2 + s * tilt; b.visible = tilt !== 0 || m === 'surprised'; });
    for (const d of this.tears) d.visible = m === 'cry';
    for (const e of this.eyes) e.all.scale.set(1, m === 'tired' ? 0.5 : m === 'sleep' || m === 'pain' ? 0.12 : m === 'scared' || m === 'surprised' ? 1.18 : 1, 1);
    return this;
  }
  /** 眼神看向場地上的一點 */
  look(x: number, z: number): this {
    const a = Math.atan2(z - this.z, x - this.x);
    const dx = Math.cos(a) * 0.045;
    const dy = -Math.sin(a) * 0.03;
    for (const e of this.eyes) e.moving.forEach((o, i) => { const h = e.home[i] as THREE.Vector3; o.position.set(h.x + dx, h.y + dy, h.z); });
    return this;
  }
  hop(times = 1): Promise<void> {
    return this.clock.run(320 * times, (k) => { this.jump = Math.abs(Math.sin(k * times * Math.PI)) * 0.42; });
  }
  /** 第 i 顆球自己跳一下，數數用 */
  pop(i: number): Promise<void> {
    return this.clock.run(420, (k) => { this.extra[i] = Math.sin(k * Math.PI) * 0.45; });
  }
  async walk(x: number, z: number, speed = 3.2): Promise<boolean> {
    const mine = ++this.trip;
    const [x0, z0] = [this.x, this.z];
    const far = Math.hypot(x - x0, z - z0);
    if (far < 0.02) return true;
    const steps = Math.max(1, Math.round(far * 1.3));
    this.look(x, z);
    await this.clock.run((far / speed) * 1000, (k) => {
      if (mine !== this.trip) return;
      const e = far > 1.5 ? k : ease(k);
      this.root.position.set(x0 + (x - x0) * e, 0, z0 + (z - z0) * e);
      this.jump = Math.abs(Math.sin(k * steps * Math.PI)) * 0.16;
      this.root.rotation.y = Math.sin(k * Math.PI) * Math.sign(x - x0) * 0.35;
    });
    return mine === this.trip;
  }
  shake(): Promise<void> {
    return this.clock.run(480, (k) => { this.body.rotation.z = Math.sin(k * Math.PI * 6) * 0.1 * (1 - k); });
  }

  update(ms: number): void {
    this.t += ms / 1000;
    const lively = this.mood === 'happy' ? 2 : 1;
    this.balls.forEach((b, i) => { b.position.y = (this.base[i] ?? 0) + (this.extra[i] ?? 0) + Math.sin(this.t * 3 * lively - i * 0.8) * 0.022 * lively; });
    this.body.position.y = this.jump;
    this.body.position.x = this.mood === 'scared' ? Math.sin(this.t * 38) * 0.02 : 0;
    this.body.scale.y = ['sad', 'cry', 'tired'].includes(this.mood) ? 0.93 : 1;
    this.tears.forEach((d, i) => { d.position.y = 0.16 - ((this.t * 0.6 + i * 0.5) % 1) * 0.36; });
  }
}
