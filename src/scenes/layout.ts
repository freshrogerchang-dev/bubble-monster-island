import type { SpotId } from '../data/events';

export interface Point { readonly x: number; readonly y: number }
export interface Rect extends Point { readonly w: number; readonly h: number }
export interface Layout {
  readonly w: number;
  readonly h: number;
  readonly portrait: boolean;
  /** 1 設計單位 = 幾個畫布像素 */
  readonly u: number;
  readonly horizon: number;
  readonly pond: Rect;
  readonly shelf: Rect;
  readonly tv: Point;
  readonly home: Point;
  readonly spots: Readonly<Record<SpotId, Point>>;
}

const clamp = (n: number, a: number, b: number): number => Math.max(a, Math.min(b, n));

/** 直向與橫向各一套位置；w、h 是畫布像素。 */
export function makeLayout(w: number, h: number): Layout {
  const portrait = h >= w;
  const p = (x: number, y: number): Point => ({ x: x * w, y: y * h });
  if (portrait) {
    const u = clamp(Math.min(w / 390, h / 800), 0.5, 6);
    return {
      w, h, portrait, u, horizon: h * 0.3,
      pond: { x: w * 0.5, y: h * 0.715, w: w * 0.92, h: h * 0.2 },
      shelf: { x: w * 0.5, y: h * 0.915, w: w * 0.94, h: h * 0.14 },
      tv: p(0.88, 0.585), home: p(0.14, 0.59),
      spots: { house: p(0.21, 0.4), tree: p(0.8, 0.42), bush: p(0.2, 0.505), center: p(0.5, 0.52), sky: p(0.5, 0.17), garden: p(0.78, 0.5) },
    };
  }
  const u = clamp(Math.min(w / 844, h / 400), 0.5, 6);
  return {
    w, h, portrait, u, horizon: h * 0.36,
    pond: { x: w * 0.32, y: h * 0.8, w: w * 0.56, h: h * 0.3 },
    shelf: { x: w * 0.81, y: h * 0.85, w: w * 0.35, h: h * 0.26 },
    tv: p(0.94, 0.62), home: p(0.63, 0.68),
    spots: { house: p(0.15, 0.5), tree: p(0.86, 0.52), bush: p(0.33, 0.56), center: p(0.5, 0.6), sky: p(0.5, 0.2), garden: p(0.71, 0.58) },
  };
}
