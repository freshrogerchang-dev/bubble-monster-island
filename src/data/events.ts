import type { FeelingId, LineId, NeedId } from './lines';

/** 五種練習。前三種是環境覺察，後兩種是看懂別人與表達自己。 */
export const KINDS = [
  { id: 'sound', label: '聽到聲音，找到來源' },
  { id: 'change', label: '看到周圍的變化' },
  { id: 'others', label: '注意別人在看什麼' },
  { id: 'feeling', label: '看懂別人的情緒，選合適的做法' },
  { id: 'express', label: '表達情緒和需求' },
] as const;
export type KindId = (typeof KINDS)[number]['id'];

export type SpotId = 'house' | 'tree' | 'bush' | 'center' | 'sky' | 'garden';
export type EventId =
  | 'bark' | 'knock' | 'rain' | 'flower' | 'ball'
  | 'cry' | 'sleep' | 'angry' | 'jar' | 'loud';

/** 給數量：3 隻小鴨要 3 顆果子 */
export interface CountStep {
  readonly type: 'count';
  readonly min: number;
  readonly max: number;
  readonly item: 'bone' | 'berry' | 'leaf' | 'drop' | 'step';
}
export type ActionId =
  | 'tissue' | 'sit' | 'laugh' | 'drum' | 'blanket' | 'shout' | 'wait' | 'poke' | 'blocks';
export interface ActOption {
  readonly id: ActionId;
  readonly ok: boolean;
  /** 不合適時，對方的反應（表情）與旁白。讓孩子看到結果，不是聽到「錯」。 */
  readonly reaction?: 'scared' | 'cry' | 'angry';
  readonly line?: LineId;
}
/** 看對方的臉，選要做什麼 */
export interface ActStep {
  readonly type: 'act';
  readonly face: 'cry' | 'sleep' | 'angry';
  readonly options: readonly ActOption[];
}
/** 夥伴遇到困難，孩子幫牠拼出「我很…，我要…」。情緒沒有標準答案。 */
export interface SayStep {
  readonly type: 'say';
  readonly face: 'sad' | 'pain';
  readonly feelings: readonly FeelingId[];
  readonly needs: readonly NeedId[];
  /** 能解決問題的需求；選其他的也會照做，然後再選一次 */
  readonly solves: readonly NeedId[];
}

export interface IslandEvent {
  readonly id: EventId;
  readonly kind: KindId;
  readonly spot: SpotId;
  readonly notice: LineId;
  readonly line: LineId;
  readonly step: CountStep | ActStep | SayStep;
}

export const EVENTS: readonly IslandEvent[] = [
  { id: 'bark', kind: 'sound', spot: 'bush', notice: 'listen', line: 'bark',
    step: { type: 'count', min: 1, max: 3, item: 'bone' } },
  { id: 'knock', kind: 'sound', spot: 'house', notice: 'listen', line: 'knock',
    step: { type: 'count', min: 2, max: 4, item: 'berry' } },
  { id: 'rain', kind: 'change', spot: 'sky', notice: 'look', line: 'rain',
    step: { type: 'count', min: 2, max: 4, item: 'leaf' } },
  { id: 'flower', kind: 'change', spot: 'garden', notice: 'look', line: 'flower',
    step: { type: 'count', min: 2, max: 5, item: 'drop' } },
  { id: 'ball', kind: 'others', spot: 'tree', notice: 'lookFriend', line: 'ball',
    step: { type: 'count', min: 4, max: 6, item: 'step' } },
  { id: 'cry', kind: 'feeling', spot: 'center', notice: 'lookFriend', line: 'cry',
    step: { type: 'act', face: 'cry', options: [
      { id: 'tissue', ok: true },
      { id: 'sit', ok: true },
      { id: 'laugh', ok: false, reaction: 'cry', line: 'sadder' },
    ] } },
  { id: 'sleep', kind: 'feeling', spot: 'tree', notice: 'lookFriend', line: 'sleep',
    step: { type: 'act', face: 'sleep', options: [
      { id: 'blanket', ok: true },
      { id: 'drum', ok: false, reaction: 'scared', line: 'startled' },
      { id: 'shout', ok: false, reaction: 'scared', line: 'startled' },
    ] } },
  { id: 'angry', kind: 'feeling', spot: 'center', notice: 'lookFriend', line: 'angry',
    step: { type: 'act', face: 'angry', options: [
      { id: 'wait', ok: true },
      { id: 'blocks', ok: true },
      { id: 'poke', ok: false, reaction: 'angry', line: 'angrier' },
    ] } },
  { id: 'jar', kind: 'express', spot: 'center', notice: 'look', line: 'jar',
    step: { type: 'say', face: 'sad', feelings: ['sad', 'angry', 'tired'],
      needs: ['help', 'rest', 'hug'], solves: ['help'] } },
  { id: 'loud', kind: 'express', spot: 'house', notice: 'listen', line: 'loud',
    step: { type: 'say', face: 'pain', feelings: ['pain', 'scared', 'angry'],
      needs: ['quiet', 'help', 'hug'], solves: ['quiet', 'help'] } },
];

export const eventById = (id: string): IslandEvent | undefined => EVENTS.find((e) => e.id === id);

export const ACTION_WORD: Readonly<Record<ActionId, string>> = {
  tissue: '給他面紙', sit: '陪他坐', laugh: '笑他', drum: '打鼓', blanket: '蓋被子',
  shout: '大叫', wait: '等一下', poke: '戳他', blocks: '一起收積木',
};
