import { ACTION_WORD } from './events';
import { FEELINGS, LINES, NEEDS, PARK, sentence } from './lines';
import { GUESSES, PLAYS, SAYS, wholeSay } from './plays';
import { filmOf, PLACES, SCENARIOS, spokenIn } from './town';

const DIGITS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

/** 孩子會看到或聽到的每一句話。注音和語音都從這份清單產生。 */
export function childTexts(): string[] {
  const words = [...FEELINGS, ...NEEDS].map((x) => x.word);
  const parts = [...FEELINGS.map((f) => sentence(f.id, null)), ...NEEDS.map((n) => sentence(null, n.id))];
  return [...new Set([
    ...Object.values(LINES), ...Object.values(PARK), ...words, ...parts, ...Object.values(ACTION_WORD), ...DIGITS,
    ...[...PLACES, ...PLAYS].map((p) => p.name),
    ...GUESSES.flatMap((g) => [g.q, ...g.choices.map((c) => c.text), g.ok, ...spokenIn(g.film)]),
    ...SAYS.flatMap((s) => [s.q, ...s.parts, wholeSay(s), s.ok, ...spokenIn(s.film)]),
    ...SCENARIOS.flatMap((s) => [s.q, ...s.choices.map((c) => c.text), s.ok, s.retry, ...spokenIn(filmOf(s))]),
  ])];
}
