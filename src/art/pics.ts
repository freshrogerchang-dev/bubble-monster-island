import { critterPart, ICONS, SPECIES, TOWNSFOLK, wrap } from './svg';
import type { IconId, Mood, Species } from './svg';
import { PROPS } from './props';
import type { PropId } from './props';

const LAYOUT: readonly (readonly (readonly [number, number, number])[])[] = [
  [], [[50, 50, 92]], [[33, 54, 68], [73, 46, 52]], [[28, 58, 58], [73, 60, 52], [52, 22, 38]],
];
const people = new Set<string>([...SPECIES, ...TOWNSFOLK]);

/** 選項圖卡：把一到三個角色或道具拼成一張 100×100 的圖。例：'bobo:happy umbrella' */
export function cardPic(spec: string): string {
  const parts = spec.trim().split(/\s+/);
  const spots = LAYOUT[parts.length] ?? [];
  return wrap(100, 100, parts.map((p, i) => {
    const [name = '', mood = 'calm'] = p.split(':');
    const [x, y, s] = spots[i] ?? [50, 50, 60];
    if (people.has(name)) {
      const k = s / 130;
      return `<g transform="translate(${x - 60 * k} ${y - 65 * k}) scale(${k})">${critterPart(name as Species, mood as Mood)}</g>`;
    }
    const art = (PROPS as Record<string, string>)[name] ?? (ICONS as Record<string, string>)[name];
    if (!art) throw new Error(`圖卡沒有這張圖：${name}`);
    return `<g transform="translate(${x - s / 2} ${y - s / 2}) scale(${s / 100})">${art}</g>`;
  }).join(''));
}
export type PicName = IconId | PropId | Species;
