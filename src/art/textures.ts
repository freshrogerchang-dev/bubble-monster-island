import type * as Phaser from 'phaser';
import { bodySvg, countOf, faceSvg, iconSvg, ICONS, jellySvg, MOODS, SCENERY, scenerySvg, SPECIES, TOWNSFOLK, wrap } from './svg';
import type { IconId, SceneryId, Species } from './svg';
import { PROPS } from './props';
import type { PropId } from './props';
import { setSvg } from './places';
import type { SetId } from './places';

export type TextureId = IconId | SceneryId | PropId | `jelly-${number}`;

const monsterUrls = import.meta.glob<string>('../assets/monsters/*.webp', { eager: true, query: '?url', import: 'default' });
export const MONSTERS: ReadonlyMap<string, string> = new Map(
  Object.entries(monsterUrls).map(([p, url]) => [(p.split('/').pop() ?? '').replace('.webp', ''), url]),
);

/** 圖都先畫大一點，縮小顯示才清楚。 */
export const ART_SCALE = 3;

function toImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`圖片載入失敗：${src.slice(0, 60)}`));
    img.src = src;
  });
}

async function addSvg(game: Phaser.Game, key: string, svg: string): Promise<void> {
  if (game.textures.exists(key)) return;
  const img = await toImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.naturalWidth * ART_SCALE);
  canvas.height = Math.round(img.naturalHeight * ART_SCALE);
  canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
  game.textures.addCanvas(key, canvas);
}

export async function buildTextures(game: Phaser.Game): Promise<void> {
  const jobs: Promise<void>[] = [];
  for (const s of SPECIES) jobs.push(addSvg(game, `body-${s}`, bodySvg(s)));
  for (const m of MOODS) jobs.push(addSvg(game, `face-${m}`, faceSvg(m)));
  jobs.push(addSvg(game, 'pupil', '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12"><circle cx="6" cy="6" r="5.5" fill="#3b2a24"/><circle cx="4.5" cy="4" r="1.6" fill="#fff"/></svg>'));
  for (let n = 1; n <= 10; n++) jobs.push(addSvg(game, `jelly-${n}`, jellySvg(n)));
  for (const id of Object.keys(ICONS) as IconId[]) jobs.push(addSvg(game, id, iconSvg(id)));
  for (const id of Object.keys(SCENERY) as SceneryId[]) jobs.push(addSvg(game, id, scenerySvg(id)));
  for (const [name, url] of MONSTERS)
    jobs.push(toImage(url).then((img) => void game.textures.addImage(`monster-${name}`, img)));
  await Promise.all(jobs);
}

/** 小鎮的圖很多，只載入這一題用得到的，孩子才不用等 */
export async function buildFor(game: Phaser.Game, names: Iterable<string>): Promise<void> {
  const jobs: Promise<void>[] = [];
  for (const n of new Set(names)) {
    if ((TOWNSFOLK as readonly string[]).includes(n)) {
      jobs.push(addSvg(game, `body-${n}`, bodySvg(n as Species)));
      if (countOf(n as Species)) jobs.push(addSvg(game, `body-${n}-left`, bodySvg(n as Species, true)));
    }
    else if (n in PROPS) jobs.push(addSvg(game, n, wrap(100, 100, PROPS[n as PropId])));
  }
  await Promise.all(jobs);
}
/** 只留最近兩個場景的背景，省記憶體。上一個還在淡出，所以不能馬上刪 */
const sets: string[] = [];
export async function buildSet(game: Phaser.Game, id: SetId): Promise<string> {
  const key = `set-${id}`;
  await addSvg(game, key, setSvg(id));
  const at = sets.indexOf(key);
  if (at >= 0) sets.splice(at, 1);
  sets.push(key);
  if (sets.length > 2) game.textures.remove(sets.shift() as string);
  return key;
}
