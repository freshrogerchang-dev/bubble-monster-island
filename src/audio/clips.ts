import voiceTable from '../data/voice.json';

export interface Clip { readonly text: string; readonly id: string; readonly ms: number }
const TW = voiceTable as unknown as Readonly<Record<string, readonly [string, number]>>;
const one = (text: string): Clip | null => { const v = TW[text]; return v ? { text, id: v[0], ms: v[1] } : null; };

/** 這句話要播哪些錄音。整句有錄就播整句；「我很生氣，我要幫忙。」這種現場組合的句子，就把兩段接起來。沒有錄音回傳空的。 */
export function clipsFor(text: string): readonly Clip[] {
  const whole = one(text);
  if (whole) return [whole];
  const parts = text.replace(/。$/, '').split('，').map((p) => one(`${p}。`));
  return parts.length > 1 && parts.every((p) => p !== null) ? parts : [];
}
