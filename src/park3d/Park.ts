import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { cardPic } from '../art/pics';
import { iconSvg } from '../art/svg';
import type { Mood } from '../art/svg';
import type { IslandAudio, SfxName } from '../audio/audio';
import { shuffle } from '../core/random';
import { recordTown, writeSave } from '../core/save';
import type { SaveData } from '../core/save';
import { PARK } from '../data/lines';
import { askFor, filmOf, scenarioById, whoFeels } from '../data/town';
import type { Ui } from '../ui/Ui';
import { Actor } from './actor';
import { Clock } from './clock';
import { meetingsFor } from './shows';
import type { Meeting, Show, ToyId, Who } from './shows';
import { buildPark, Marker, RADIUS } from './world';

const MODELS = import.meta.glob<string>('../assets/models/*.glb', { eager: true, query: '?url', import: 'default' });
const UP = 0.5;

/** 立體公園：點哪裡走到哪裡，遇到朋友就演一段。演完三段，大家合體、跳舞，之後自由玩。 */
export class Park {
  private readonly clock = new Clock();
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
  private readonly cast = new Map<Who, Actor>();
  private readonly toys = new Map<ToyId, THREE.Object3D>();
  private readonly pics = new Map<string, Promise<THREE.Texture>>();
  private readonly bubbles: { o: THREE.Mesh; t: number; away: number }[] = [];
  private readonly marker: Marker;
  private readonly exit: HTMLButtonElement;
  private readonly off = new AbortController();
  private view = { x: 0, z: 0, wide: 6.4, talk: 0 };
  private now = { x: 0, z: 1, dist: 14, talk: 0 };
  private phase: 'load' | 'roam' | 'meet' | 'dance' | 'free' = 'load';
  private goal: { x: number; z: number } | null = null;
  private idle = 0;
  private last = 0;
  private counting: Who | null = null;
  /** 正在顯示的說話泡泡，每一格跟著角色移動 */
  private readonly talks = new Set<() => void>();
  private current = '';
  /** 演完幾段 */
  done = 0;
  private finish: () => void = () => undefined;

  constructor(private readonly root: HTMLElement, private readonly ui: Ui, private readonly audio: IslandAudio, private readonly save: SaveData, private readonly speed: number) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
    this.renderer.domElement.className = 'park-canvas';
    document.getElementById('game')?.after(this.renderer.domElement);
    buildPark(this.scene);
    this.marker = new Marker(this.scene);
    this.marker.hide();
    this.exit = document.createElement('button');
    this.exit.type = 'button';
    this.exit.className = 'round parkexit';
    this.exit.setAttribute('aria-label', '離開公園');
    this.exit.innerHTML = '<svg viewBox="0 0 100 100"><path d="M28 28L72 72M72 28L28 72"/></svg>';
    this.exit.addEventListener('click', () => this.close());
    this.root.append(this.exit);
    document.body.classList.add('park');
    const { signal } = this.off;
    window.addEventListener('resize', () => this.resize(), { signal });
    this.renderer.domElement.addEventListener('pointerdown', (e) => this.tap(e.clientX, e.clientY), { signal });
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.close(); }, { signal });
    this.resize();
  }

  /** 玩到孩子按離開為止 */
  open(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.finish = resolve;
      this.load().then(() => {
        if (this.off.signal.aborted) return;
        this.last = performance.now();
        this.renderer.setAnimationLoop((t: number) => this.frame(t));
        return this.story();
      }).catch((e: unknown) => { this.finish = () => undefined; this.close(); reject(e instanceof Error ? e : new Error(String(e))); });
    });
  }

  close(): void {
    if (this.off.signal.aborted) return;
    this.off.abort();
    this.renderer.setAnimationLoop(null);
    this.ui.clearAll();
    this.audio.hush();
    this.exit.remove();
    document.body.classList.remove('park');
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      (o.geometry as THREE.BufferGeometry).dispose();
    });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
    this.finish();
  }

  private async load(): Promise<void> {
    const loader = new GLTFLoader();
    const add = (who: Who, a: Actor): void => { this.cast.set(who, a.hide()); this.scene.add(a.root); };
    add('bobo', Actor.bobo(this.clock));
    await Promise.all([1, 2, 3, 4, 5].map(async (n) => {
      const url = MODELS[`../assets/models/ball${n}.glb`];
      if (!url) throw new Error(`沒有模型 ${n}`);
      add(`ball${n}` as Who, Actor.dino(n, (await loader.loadAsync(url)).scene, this.clock));
    }));
    this.makeToys();
    const skin = new THREE.MeshStandardMaterial({ color: '#d9f3ff', transparent: true, opacity: 0.5, roughness: 0.05, depthWrite: false });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.2;
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.24 + (i % 3) * 0.06, 18, 14), skin);
      o.position.set(Math.cos(a) * (2.4 + (i % 4) * 1.2), 1, Math.sin(a) * (2 + (i % 3) * 1.2));
      this.bubbles.push({ o, t: i, away: 0 });
      this.scene.add(o);
    }
  }
  private makeToys(): void {
    const mat = (c: string): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 });
    const part = (g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0): THREE.Mesh => { const m = new THREE.Mesh(g, mat(c)); m.position.set(x, y, z); return m; };
    const ball = new THREE.Group();
    ball.add(part(new THREE.SphereGeometry(0.26, 24, 16), '#fffaf0', 0, 0.26), part(new THREE.TorusGeometry(0.255, 0.035, 8, 28), '#ee7f72', 0, 0.26));
    const car = new THREE.Group();
    car.add(part(new THREE.BoxGeometry(0.72, 0.2, 0.38), '#f2c230', 0, 0.22), part(new THREE.BoxGeometry(0.36, 0.2, 0.32), '#fff6dc', -0.03, 0.41));
    for (const x of [-0.22, 0.22]) for (const z of [-0.19, 0.19]) { const w = part(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16), '#4a4038', x, 0.11, z); w.rotation.x = Math.PI / 2; car.add(w); }
    const blocks = new THREE.Group();
    const cube = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    blocks.add(part(cube, '#e4775f', -0.18, 0.16), part(cube, '#5aa9d6', 0.18, 0.16), part(cube, '#f2c94c', 0, 0.48));
    for (const [id, o] of [['ball', ball], ['car', car], ['blocks', blocks]] as const) { o.visible = false; this.toys.set(id, o); this.scene.add(o); }
  }

  // ───────────── 玩的順序 ─────────────
  private async story(): Promise<void> {
    const { clock, audio } = this;
    this.who('bobo').put(0, 3.2).setMood('happy');
    this.now = { x: 0, z: 1.4, dist: this.distance(6.4), talk: 0 };
    this.aim();
    let first = true;
    for (const m of meetingsFor(this.save.town)) {
      await this.goTo(m, first);
      first = false;
      await this.meet(m);
      this.done++;
    }
    await this.party();
    // 自由玩：到處走、戳泡泡、點球球龍數數
    this.phase = 'free';
    this.goal = null;
    this.exit.classList.add('hint');
    audio.speak(PARK.count);
    const off = this.bubbleOver('bobo', PARK.count, true);
    await clock.wait(4200);
    off();
  }

  /** 地點發亮，等孩子走過去。很久沒動，波波自己帶路。 */
  private async goTo(m: Meeting, first: boolean): Promise<void> {
    const show = this.stageAt(m);
    this.toys.forEach((t) => { t.visible = false; });
    for (const [w, a] of this.cast) if (w !== 'bobo') a.hide();
    const bobo = this.who('bobo');
    const home = { x: bobo.x, z: bobo.z };
    m.setup(show);
    const start = { x: bobo.x, z: bobo.z };
    bobo.put(home.x, home.z).setMood('happy');
    this.goal = start;
    this.marker.show(start.x, start.z);
    this.phase = 'roam';
    this.idle = 0;
    this.view = { x: 0, z: 0, wide: 6.4, talk: 0 };
    this.audio.play('found');
    const text = first ? PARK.go : PARK.next;
    this.audio.speak(text);
    const off = this.bubbleOver('bobo', text, true);
    let led = false;
    for (let t = 0; Math.hypot(bobo.x - start.x, bobo.z - start.z) > 1; t += 100) {
      await this.clock.wait(100);
      this.idle += 100;
      if (t === 3500) off();
      if (this.idle >= 7000) this.marker.strong = true;
      if (this.idle >= 15000 && !led) { led = true; void bobo.walk(start.x, start.z); }
      if (this.idle < 15000) led = false;
    }
    off();
    this.marker.hide();
    this.phase = 'meet';
    this.goal = null;
    await bobo.walk(start.x, start.z);
  }

  private async meet(m: Meeting): Promise<void> {
    const { ui, audio, clock } = this;
    const sc = scenarioById(m.id);
    if (!sc) throw new Error(`沒有題目：${m.id}`);
    const film = filmOf(sc);
    const show = this.stageAt(m);
    this.current = m.id;
    this.view = { x: m.at[0] + m.mid, z: m.at[1], wide: m.wide, talk: 1 };
    this.placeQuiz();
    const tell = (text: string): Promise<void> => { ui.caption(text, () => audio.speak(text)); return clock.wait(audio.speak(text)); };
    audio.prepare([sc.q, sc.ok, sc.retry, askFor(sc, 0), ...sc.choices.map((c) => c.text)]);
    const hint = sc.choices.find((c) => c.ok)?.id ?? '';
    let left = shuffle(sc.choices);
    let told = tell(sc.q);
    let tries = 0;
    ui.takePicks();
    await m.open(show);
    for (;;) {
      const picking = ui.quiz(left.map((c) => ({ id: c.id, svg: cardPic(film.pics[c.id] ?? 'talk'), label: c.text })), hint);
      let picked = false;
      let hush = (): void => undefined;
      void told.then(async () => {
        if (picked) return;
        const ask = askFor(sc, tries);
        hush = this.bubbleOver('bobo', ask);
        await clock.wait(Math.max(1200, audio.speak(ask, 'kid')) + 200);
        hush();
        for (const c of left) {
          if (picked) return;
          ui.reading(c.id);
          await clock.wait(audio.speak(c.text) + 250);
        }
        if (!picked) ui.reading(null);
      });
      const id = await picking;
      picked = true;
      hush();
      if (this.off.signal.aborted) return new Promise(() => undefined);
      const choice = left.find((c) => c.id === id);
      audio.play('pop');
      ui.caption(choice?.text ?? '', () => undefined);
      await m.then[id]?.(show);
      if (choice?.ok) break;
      tries++;
      await Promise.all([tell(sc.retry), this.feel(show, sc.retry)]);
      left = left.filter((c) => c.id !== id);
      ui.clearAll();
      // 大家回到原位再試一次；開場不用重看
      m.setup(show);
      ui.caption(sc.q, () => audio.speak(sc.q));
      audio.line('tryAgain');
      told = clock.wait(1500);
    }
    for (const a of this.cast.values()) if (a.root.visible) a.setMood('happy');
    audio.play('yay');
    ui.cheer();
    await clock.wait(600);
    await tell(sc.ok);
    recordTown(this.save, sc.id, tries, this.ui.takePicks());
    writeSave(this.save);
    this.current = '';
    ui.clearAll();
  }

  /** 選了不合適的做法：旁白說話的時候，鏡頭靠近被影響的人 */
  private async feel(show: Show, retry: string): Promise<void> {
    const wide = this.view;
    const here = [...this.cast].filter(([, a]) => a.root.visible && Math.abs(a.x - wide.x) < wide.wide / 2);
    const moods = Object.fromEntries(here.map(([n, a]) => [n, a.mood]));
    const who = whoFeels(retry, moods) as Who;
    const a = this.cast.get(who);
    if (!a) return;
    this.view = { x: a.x, z: a.z, wide: Math.min(wide.wide, 4.4), talk: 1 };
    await show.wait(500);
    const m = a.mood;
    show.sfx(m === 'cry' ? 'cry' : m === 'angry' ? 'grumble' : 'droop');
    show.emit(m === 'cry' || m === 'sad' ? 'drop' : m === 'angry' || m === 'pain' ? 'bang' : 'sweat', who, 4);
    await show.shake(who);
    await show.wait(900);
    this.view = wide;
    await show.wait(400);
  }

  /** 二號＋三號＝五號，然後一起跳舞 */
  private async party(): Promise<void> {
    const { audio, clock } = this;
    this.phase = 'dance';
    this.toys.forEach((t) => { t.visible = false; });
    for (const a of this.cast.values()) a.hide();
    const s = this.stageAt({ at: [0, 0.4] });
    s.put('bobo', -2.5, 0.6, 1, 'happy');
    const two = s.put('ball2', -0.85, 0, -1, 'happy');
    const three = s.put('ball3', 0.85, 0, 1, 'happy');
    this.view = { x: 0, z: 0.4, wide: 6.6, talk: 0 };
    await clock.wait(700);
    await s.say('ball2', '可以和你合體嗎？');
    await s.say('ball3', '好啊！');
    await Promise.all([two.walk(-0.35, 0.4), three.walk(0.35, 0.4)]);
    audio.play('found');
    await clock.run(650, (k) => { for (const a of [two, three]) { a.root.rotation.y = k * Math.PI * 4; a.root.scale.setScalar(1 - k * 0.9); } });
    two.hide(); three.hide();
    const five = s.put('ball5', -0.9, 0.4, 1, 'happy');
    s.emit('star', 'ball5', 6);
    audio.play('yay');
    await clock.run(500, (k) => five.root.scale.setScalar(0.1 + 0.9 * k + Math.sin(k * Math.PI) * 0.18));
    await s.say('ball5', '我是五號！');
    await this.count('ball5');
    this.view = { x: -0.2, z: -0.2, wide: 7.8, talk: 0 };
    const one = s.put('ball1', -3.4, -1.3, -1, 'happy');
    const four = s.put('ball4', -1.9, -2.3, 1, 'happy');
    audio.speak(PARK.dance);
    const off = this.bubbleOver('bobo', PARK.dance);
    const all = [five, one, four, this.who('bobo')];
    for (let beat = 0; beat < 5; beat++) {
      audio.play(beat % 2 ? 'drum' : 'music');
      if (beat === 2) off();
      s.emit(beat % 2 ? 'heart' : 'note', beat % 2 ? 'ball5' : 'bobo', 4);
      await Promise.all(all.map((a, i) => clock.wait(i * 90).then(() => Promise.all([a.hop(3), clock.run(960, (k) => { a.root.rotation.y = Math.sin(k * Math.PI * 2) * 0.45; })]))));
      await clock.wait(250);
    }
  }

  /** 一顆一顆跳起來，數出這是幾號 */
  private async count(who: Who): Promise<void> {
    if (this.counting) return;
    this.counting = who;
    const a = this.who(who);
    a.setMood('happy');
    for (let i = 0; i < a.balls.length; i++) {
      this.audio.digit(i + 1);
      const off = this.track(['一', '二', '三', '四', '五'][i] ?? '', () => this.ballAt(a, i, 0.75));
      this.audio.play('pop');
      await Promise.all([a.pop(i), this.clock.wait(760)]);
      off();
    }
    this.counting = null;
  }
  private ballAt(a: Actor, i: number, up = 0): { x: number; y: number } {
    const p = (a.balls[i] as THREE.Object3D).getWorldPosition(new THREE.Vector3());
    return this.toScreen(p.x, p.y + up, p.z);
  }

  // ───────────── 演出工具 ─────────────
  private who(w: Who): Actor {
    const a = this.cast.get(w);
    if (!a) throw new Error(`沒有角色：${w}`);
    return a;
  }
  private stageAt(m: Pick<Meeting, 'at'>): Show {
    const [ox, oz] = m.at;
    const spot = (at: Who | ToyId): { x: number; z: number } => { const t = this.toys.get(at as ToyId); return t ? t.position : this.who(at as Who); };
    const toy = (id: ToyId): THREE.Object3D => { const t = this.toys.get(id); if (!t) throw new Error(`沒有玩具：${id}`); return t; };
    return {
      put: (w, x, z, face = 1, mood: Mood = 'calm') => { const a = this.who(w); if (w !== 'bobo') a.face(face); return a.put(ox + x, oz + z).setMood(mood); },
      walk: (w, x, z, speed) => this.who(w).walk(ox + x, oz + z, speed),
      look: (w, at) => { const p = spot(at); this.who(w).look(p.x, p.z); },
      mood: (w, m2) => { this.who(w).setMood(m2); },
      hop: (w, n) => this.who(w).hop(n),
      shake: (w) => this.who(w).shake(),
      say: async (w, text) => {
        const ms = Math.max(1300, this.audio.speak(text, 'kid'));
        const off = this.bubbleOver(w, text);
        void this.who(w).hop(1);
        await this.clock.wait(ms);
        off();
      },
      toy: (id, x, z) => { const t = toy(id); t.position.set(ox + x, 0, oz + z); t.rotation.set(0, 0, 0); t.visible = true; },
      move: (id, x, z, ms = 600, up = 0) => {
        const t = toy(id);
        const [x0, z0] = [t.position.x, t.position.z];
        return this.clock.run(ms, (k) => {
          t.position.set(x0 + (ox + x - x0) * k, Math.sin(k * Math.PI) * up, z0 + (oz + z - z0) * k);
          if (id === 'ball') t.children.forEach((c) => { c.rotation.z = -k * 5; });
        });
      },
      emit: (pic, w, n = 3) => { this.emit(pic, w, n); },
      sfx: (name: SfxName) => this.audio.play(name),
      wait: (ms) => this.clock.wait(ms),
    };
  }
  private picture(name: string): Promise<THREE.Texture> {
    let job = this.pics.get(name);
    if (!job) {
      job = new Promise((resolve, reject) => {
        const img = new Image(128, 128);
        img.onload = () => { const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; resolve(t); };
        img.onerror = () => reject(new Error(`圖片載入失敗：${name}`));
        const svg = name === 'heart' ? iconSvg('heart') : cardPic(name);
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace('width="100" height="100"', 'width="128" height="128"'))}`;
      });
      this.pics.set(name, job);
    }
    return job;
  }
  private emit(pic: string, w: Who, n: number): void {
    const a = this.who(w);
    void this.picture(pic).then((map) => {
      for (let i = 0; i < n; i++) {
        const o = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false }));
        const ang = Math.PI * (n === 1 ? 0.5 : 0.15 + (0.7 * i) / (n - 1));
        this.scene.add(o);
        void this.clock.run(1200 + i * 80, (k) => {
          o.position.set(a.x + Math.cos(ang) * 1.3 * k, 1.1 + Math.sin(ang) * 1.3 * k, a.z + 0.4);
          o.scale.setScalar(0.5); (o.material as THREE.SpriteMaterial).opacity = 1 - k * k;
        }).then(() => { this.scene.remove(o); o.material.dispose(); });
      }
    }).catch((e: unknown) => console.error('[park]', e));
  }
  /** 說話泡泡跟著角色的頭 */
  /** above：放在所有人和發亮的圈上方，才不會蓋住要點的東西 */
  private bubbleOver(w: Who, text: string, above = false): () => void {
    return this.track(text, () => {
      const p = this.toScreen(this.who(w).x, 1.45, this.who(w).z);
      if (above) for (const a of [...this.cast.values()].filter((c) => c.root.visible)) p.y = Math.min(p.y, this.toScreen(a.x, 1.5, a.z).y);
      if (above && this.goal) p.y = Math.min(p.y, this.toScreen(this.goal.x, 1.7, this.goal.z).y);
      return p;
    });
  }
  private track(text: string, at: () => { x: number; y: number }): () => void {
    const p = at();
    const off = this.ui.bubble(text, p.x, p.y);
    const follow = (): void => { const q = at(); off.to(q.x, q.y); };
    this.talks.add(follow);
    return () => { this.talks.delete(follow); off(); };
  }

  // ───────────── 操作 ─────────────
  private tap(px: number, py: number): void {
    if (this.ui.modal || (this.phase !== 'roam' && this.phase !== 'free')) return;
    this.idle = 0;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((px / window.innerWidth) * 2 - 1, 1 - (py / window.innerHeight) * 2), this.camera);
    const popped = this.bubbles.find((b) => !b.away && ray.ray.distanceToPoint(b.o.position) < 0.45);
    if (popped) { this.burst(popped); return; }
    if (this.phase === 'free') {
      for (const [w, a] of this.cast) {
        if (w === 'bobo' || !a.root.visible || !ray.intersectObject(a.root, true).length) continue;
        void this.count(w);
        return;
      }
    }
    const at = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    if (!at) return;
    // 點在朋友附近，就直接走到發亮的圈
    let to = { x: at.x, z: at.z };
    if (this.goal && Math.hypot(at.x - this.goal.x - 1.2, at.z - this.goal.z) < 2.9) to = this.goal;
    const r = Math.hypot(to.x, to.z);
    if (r > RADIUS) to = { x: (to.x / r) * RADIUS, z: (to.z / r) * RADIUS };
    this.audio.play('soft');
    void this.who('bobo').walk(to.x, to.z);
  }
  private burst(b: { o: THREE.Mesh; away: number }): void {
    b.away = 4000; b.o.visible = false;
    this.audio.play('pop');
  }

  // ───────────── 畫面 ─────────────
  private get portrait(): boolean { return window.innerHeight >= window.innerWidth; }
  private placeQuiz(): void {
    const [w, h] = [window.innerWidth, window.innerHeight];
    this.ui.setStage(this.portrait ? { left: 0, top: 0, right: w, bottom: h * UP } : { left: 0, top: 0, right: w * 0.6, bottom: h });
  }
  private resize(): void {
    const [w, h] = [window.innerWidth, window.innerHeight];
    this.renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.placeQuiz();
  }
  /** 鏡頭多遠才放得下這個寬度 */
  private distance(wide: number, talk = 0): number {
    const v = Math.tan((this.camera.fov * Math.PI) / 360);
    const usableW = this.portrait ? 1 : 1 - 0.4 * talk;
    const usableH = this.portrait ? 1 - (1 - UP) * talk : 1;
    return Math.max(wide / (2 * v * this.camera.aspect * usableW), 4.2 / (2 * v * usableH));
  }
  private toScreen(x: number, y: number, z: number): { x: number; y: number } {
    const p = new THREE.Vector3(x, y, z).project(this.camera);
    return { x: ((p.x + 1) / 2) * window.innerWidth, y: ((1 - p.y) / 2) * window.innerHeight };
  }
  private frame(t: number): void {
    const real = Math.min(50, t - this.last);
    this.last = t;
    if (this.ui.modal) return; // 「我要說」和家長區打開時，公園等一下
    const ms = real * this.speed;
    this.clock.tick(ms);
    if (this.off.signal.aborted) return;
    for (const a of this.cast.values()) if (a.root.visible) a.update(ms);
    this.marker.update(ms);
    const bobo = this.who('bobo');
    for (const b of this.bubbles) {
      b.t += ms / 1000;
      if (b.away > 0) { b.away -= ms; b.o.visible = b.away <= 0; if (b.away < 0) b.away = 0; continue; }
      b.o.position.y = 1 + Math.sin(b.t * 1.2) * 0.25;
      b.o.visible = this.phase !== 'meet';
      if (b.o.visible && Math.hypot(b.o.position.x - bobo.x, b.o.position.z - bobo.z) < 0.6) this.burst(b);
    }
    const roam = this.phase === 'roam' || this.phase === 'free';
    // 波波和發亮的圈一定都在畫面裡，孩子才找得到
    const g = this.goal ?? { x: 0, z: -0.4 };
    let to = roam ? { x: (bobo.x + g.x) / 2, z: (bobo.z + g.z) / 2, wide: Math.max(this.goal ? 6.4 : 8, Math.abs(bobo.x - g.x) + 3.4), talk: 0 } : this.view;
    if (this.counting) { // 數球時，每一顆都要看得到
      const a = this.who(this.counting);
      const tail = (a.balls[a.balls.length - 1] as THREE.Object3D).position;
      to = { x: a.x + tail.x / 2, z: a.z, wide: Math.max(5, Math.abs(tail.x) + 2.6), talk: 0 };
    }
    const k = 1 - Math.exp(-ms / 320);
    this.now.x += (to.x - this.now.x) * k;
    this.now.z += (to.z - this.now.z) * k;
    this.now.talk += (to.talk - this.now.talk) * k;
    this.now.dist += (this.distance(to.wide, to.talk) - this.now.dist) * k;
    this.aim();
    for (const follow of this.talks) follow();
    this.renderer.render(this.scene, this.camera);
  }
  private aim(): void {
    const tilt = 0.5;
    this.camera.position.set(this.now.x, 0.7 + Math.sin(tilt) * this.now.dist, this.now.z + Math.cos(tilt) * this.now.dist);
    this.camera.lookAt(this.now.x, 0.7, this.now.z);
    const [w, h] = [window.innerWidth, window.innerHeight];
    this.camera.setViewOffset(w, h, this.portrait ? 0 : w * 0.2 * this.now.talk, this.portrait ? h * 0.22 * this.now.talk : 0, w, h);
    this.camera.updateMatrixWorld();
  }

  /** 只給自動檢查用 */
  inspect(): Record<string, unknown> {
    if (this.phase === 'load') return { phase: 'load', done: 0 };
    const g = this.goal ? this.toScreen(this.goal.x, 0, this.goal.z) : null;
    const five = this.toScreen(this.who('ball5').x, 0.8, this.who('ball5').z);
    const { triangles, calls } = this.renderer.info.render;
    return { phase: this.phase, done: this.done, meet: this.current, goal: g, five, counting: !!this.counting, cast: [...this.cast].filter(([, a]) => a.root.visible).map(([w, a]) => ({ w, balls: (a.balls.length ? a.balls : [a.root]).map((_, i) => (a.balls.length ? this.ballAt(a, i) : this.toScreen(a.x, 0.6, a.z))), size: this.toScreen(a.x + 0.5, 0.6, a.z).x - this.toScreen(a.x, 0.6, a.z).x })), triangles, calls, bobo: { x: this.who('bobo').x, z: this.who('bobo').z } };
  }
}
