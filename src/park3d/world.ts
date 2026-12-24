import * as THREE from 'three';

export const RADIUS = 7.5;
const mat = (color: string): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
const at = (o: THREE.Object3D, x: number, y: number, z: number): THREE.Object3D => { o.position.set(x, y, z); return o; };

/** 玩具風的公園：草地、圓圓的樹、花、彩色球拱門 */
export function buildPark(scene: THREE.Scene): void {
  scene.background = new THREE.Color('#c4e8f7');
  scene.fog = new THREE.Fog('#c4e8f7', 22, 46);
  scene.add(new THREE.HemisphereLight('#ffffff', '#b9dcae', 2.3));
  const sun = new THREE.DirectionalLight('#fff3d8', 2);
  sun.position.set(-4, 9, 6);
  scene.add(sun);
  const disc = (r: number, c: string, y: number): THREE.Mesh => {
    const d = new THREE.Mesh(new THREE.CircleGeometry(r, 48), mat(c));
    d.rotation.x = -Math.PI / 2; d.position.y = y;
    return d;
  };
  scene.add(disc(60, '#a5d68e', -0.02), disc(RADIUS + 0.9, '#b9e29c', -0.01), disc(2.1, '#f0dfb4', 0.002));

  const trunk = new THREE.CylinderGeometry(0.16, 0.24, 1.5, 10);
  const crown = new THREE.SphereGeometry(1, 20, 14);
  const wood = mat('#b98a5e');
  const greens = ['#7fc56f', '#f4b9cb', '#93d27f'].map(mat);
  for (let i = 0; i < 17; i++) {
    const a = Math.PI * (0.94 + (i / 16) * 1.12);
    const r = 9.6 + (i % 3) * 1.4;
    const k = 1 + (i % 4) * 0.16;
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    const c = at(new THREE.Mesh(crown, greens[i % 3]), x, 1.5 * k + 0.75, z);
    c.scale.setScalar(1.05 * k);
    scene.add(at(new THREE.Mesh(trunk, wood), x, 0.75, z), c);
  }
  for (const [x, z, s] of [[-14, -20, 7], [3, -24, 9], [17, -20, 7]] as const) {
    const hill = at(new THREE.Mesh(crown, mat('#b5dfa4')), x, -s * 0.45, z);
    hill.scale.set(s * 1.5, s, s);
    scene.add(hill);
  }
  const petals = new THREE.SphereGeometry(0.11, 10, 8);
  const tones = ['#ffd95e', '#f58c9e', '#ffffff', '#b99af0'].map(mat);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4;
    const r = 3.4 + ((i * 37) % 47) / 10;
    const f = at(new THREE.Mesh(petals, tones[i % 4]), Math.cos(a) * r, 0.07, Math.sin(a) * r);
    f.scale.y = 0.6;
    scene.add(f);
  }
  const family = ['#2fb5a8', '#4a98ea', '#7cc23c', '#9a70e4', '#f58c35'];
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2, 0.11, 10, 30, Math.PI), wood);
  scene.add(at(arch, 0, 0, -7.4));
  family.forEach((c, i) => {
    const a = Math.PI * (0.86 - i * 0.18);
    scene.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14), mat(c)), Math.cos(a) * 2, Math.sin(a) * 2, -7.35));
  });
}

/** 情境的地點：發亮的圈和跳動的箭頭 */
export class Marker {
  readonly root = new THREE.Group();
  private readonly ring: THREE.Mesh;
  private readonly arrow: THREE.Mesh;
  private t = 0;
  strong = false;
  constructor(scene: THREE.Scene) {
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.82, 36), new THREE.MeshBasicMaterial({ color: '#ffb81f', transparent: true, depthWrite: false }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.03;
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.5, 20), new THREE.MeshStandardMaterial({ color: '#ffc93c', emissive: '#a86a00', emissiveIntensity: 0.35 }));
    this.arrow.rotation.x = Math.PI;
    this.root.add(this.ring, this.arrow);
    scene.add(this.root);
  }
  show(x: number, z: number): void { this.root.position.set(x, 0, z); this.root.visible = true; this.strong = false; }
  hide(): void { this.root.visible = false; }
  update(ms: number): void {
    this.t += ms / 1000;
    const k = Math.sin(this.t * 3);
    this.ring.scale.setScalar((this.strong ? 1.25 : 1) + k * 0.1);
    this.arrow.position.y = 1.5 + k * 0.16;
    this.arrow.scale.setScalar(this.strong ? 1.4 : 1);
  }
}
