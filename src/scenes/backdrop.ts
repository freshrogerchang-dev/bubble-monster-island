import type * as Phaser from 'phaser';
import { STAGE_H, STAGE_W } from './Stage';
import type { Layout } from './layout';

function canvas(scene: Phaser.Scene, key: string, w: number, h: number, paint: (c: CanvasRenderingContext2D) => void): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const el = document.createElement('canvas');
  el.width = Math.ceil(w);
  el.height = Math.ceil(h);
  const c = el.getContext('2d');
  if (c) paint(c);
  scene.textures.addCanvas(key, el);
}

function vertical(c: CanvasRenderingContext2D, y0: number, y1: number, a: string, b: string): CanvasGradient {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}

function hill(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}

export function paintIsland(scene: Phaser.Scene, lay: Layout): void {
  const { w, h, u, horizon, pond, shelf } = lay;
  canvas(scene, 'island-bg', w, h, (c) => {
    c.fillStyle = vertical(c, 0, horizon, '#bfe3f2', '#eaf6ee');
    c.fillRect(0, 0, w, horizon + 2);
    hill(c, w * 0.22, horizon + 30 * u, w * 0.42, 74 * u, '#bfe0b4');
    hill(c, w * 0.8, horizon + 34 * u, w * 0.45, 92 * u, '#b0d8a6');
    c.fillStyle = vertical(c, horizon, h, '#b9dfa4', '#94c98a');
    c.fillRect(0, horizon, w, h - horizon);
    c.fillStyle = 'rgba(255,255,255,.16)';
    for (let i = 0; i < 46; i++) {
      const x = ((i * 0.618) % 1) * w;
      const y = horizon + (((i * 0.377) % 1) * 0.95 + 0.04) * (h - horizon);
      c.fillRect(x, y, 3 * u, 9 * u);
      c.fillRect(x + 5 * u, y + 2 * u, 3 * u, 7 * u);
    }
    hill(c, pond.x, pond.y + 3 * u, pond.w / 2 + 9 * u, pond.h / 2 + 9 * u, '#e9d9ae');
    c.fillStyle = vertical(c, pond.y - pond.h / 2, pond.y + pond.h / 2, '#a4dcec', '#6fbfdb');
    c.beginPath();
    c.ellipse(pond.x, pond.y, pond.w / 2, pond.h / 2, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.55)';
    c.lineWidth = 3 * u;
    c.beginPath();
    c.ellipse(pond.x, pond.y, pond.w / 2 - 12 * u, pond.h / 2 - 9 * u, 0, 0.4, 1.5);
    c.stroke();
    // 果凍的木台
    c.fillStyle = '#d9ab78';
    c.strokeStyle = '#6b4a3a';
    c.lineWidth = 4 * u;
    c.beginPath();
    c.roundRect(shelf.x - shelf.w / 2, shelf.y + shelf.h * 0.4, shelf.w, 18 * u, 9 * u);
    c.fill();
    c.stroke();
  });
}

export function paintStage(scene: Phaser.Scene): void {
  if (scene.textures.exists('stage-bg')) return;
  const k = 3;
  canvas(scene, 'stage-bg', STAGE_W * k, STAGE_H * k, (c) => {
    c.scale(k, k);
    c.fillStyle = vertical(c, 0, 190, '#c5e6f4', '#f3f8e6');
    c.fillRect(0, 0, STAGE_W, 200);
    hill(c, 80, 214, 150, 60, '#c7e4bb');
    hill(c, 300, 216, 140, 70, '#b9dcae');
    c.fillStyle = vertical(c, 190, STAGE_H, '#b4dc9f', '#98cb8c');
    c.fillRect(0, 196, STAGE_W, STAGE_H - 196);
  });
}
