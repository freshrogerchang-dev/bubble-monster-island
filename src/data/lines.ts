/** 所有旁白。短、口語、只是輔助。放 src/assets/voice/<id>.mp3 就會改播錄音（例如爸媽的聲音）。 */
export const LINES = {
  listen: '咦？有聲音。', look: '咦？你看。', lookFriend: '看看朋友。',
  together: '我們一起看。', thanks: '謝謝你！', found: '找到了！',
  bark: '小狗肚子餓了。', knock: '小鴨子來了。', rain: '下雨了，青蛙要葉子。',
  flower: '花花口渴了。', ball: '他想要那顆球，好高喔。',
  cry: '冰淇淋掉了，他好難過。', sleep: '他睡著了。', angry: '積木倒了，他好生氣。',
  jar: '打不開！我需要幫忙。', loud: '太大聲了，我不舒服。',
  whatDo: '你可以做什麼？', lookFace: '看看他的臉。',
  startled: '他嚇到了。', sadder: '他更難過了。', angrier: '他不喜歡這樣。',
  tryAgain: '我們換一個方法。', askHow: '要怎麼辦呢？', askWhich: '你覺得要選哪一個呢？',
  askNext: '等一下會怎麼樣呢？', guessed: '你猜對了！', letsSee: '我們來看看！', yourSay: '換你說說看！', saidIt: '我說好了',
  lookEyes: '再看看他的眼睛。', go: '往前走', halt: '停！', stopped: '你停下來了！', early: '等一下，還不能動。',
  howLoud: '要用多大的聲音呢？', tooLoud: '太大聲了，換一個聲音。', tooSoft: '他聽不到，換一個聲音。',
  howFeel: '他覺得怎麼樣？', whatNeed: '他需要什麼？',
  better: '他覺得好多了。', space: '等一下，他就好多了。', dream: '他睡得好舒服。',
  night: '天黑了，大家晚安。', morning: '早安！',
  missionEar: '閉上嘴巴，聽聽看。你聽到什麼聲音？',
  missionEye: '看看旁邊，找一個圓圓的東西。',
  missionFace: '看看旁邊的人。他的臉，是什麼心情？',
  missionSay: '跟旁邊的人說，你想要什麼。',
  breathe: '慢慢吸氣，慢慢吐氣。',
} as const;
export type LineId = keyof typeof LINES;

/** 立體公園的旁白 */
export const PARK = {
  name: '立體公園', go: '點亮亮的圈，我就走過去！', next: '那邊有朋友，去看看！', dance: '大家一起跳舞！', count: '點點看，數一數牠有幾顆球！',
} as const;

export const FEELINGS = [
  { id: 'happy', word: '開心' }, { id: 'sad', word: '難過' }, { id: 'angry', word: '生氣' },
  { id: 'scared', word: '害怕' }, { id: 'tired', word: '累了' }, { id: 'pain', word: '不舒服' },
] as const;
export type FeelingId = (typeof FEELINGS)[number]['id'];

export const NEEDS = [
  { id: 'help', word: '幫忙' }, { id: 'hug', word: '抱抱' }, { id: 'rest', word: '休息' },
  { id: 'quiet', word: '小聲一點' }, { id: 'more', word: '再玩一次' }, { id: 'stop', word: '停下來' },
] as const;
export type NeedId = (typeof NEEDS)[number]['id'];

/** 「我很生氣，我要幫忙。」缺一半也能成句。 */
export function sentence(feeling: FeelingId | null, need: NeedId | null): string {
  const f = FEELINGS.find((x) => x.id === feeling)?.word;
  const n = NEEDS.find((x) => x.id === need)?.word;
  const first = f ? (f === '累了' ? '我累了' : `我很${f}`) : '';
  const second = n ? `我要${n}` : '';
  return [first, second].filter(Boolean).join('，') + (first || second ? '。' : '');
}
