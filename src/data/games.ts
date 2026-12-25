import type { Film } from './films';

/**
 * 遊戲屋的四種新玩法。短片的寫法和 films.ts 一樣，結果固定放在 then.next。
 * 他在看什麼：看別人的眼睛，找到他在看的東西，就知道他需要什麼。
 * 聽到就停：可以走的時候一直按；停的訊號出現就不按。太早按不扣分，只是等久一點。
 * 聊聊天：一人說一句。兩個回答都可以；中間練習反問「你呢？」。
 * 小聲大聲：同一句話，選多大的聲音。選了就聽得到，也看得到別人的反應。
 */
export interface Look {
  readonly id: string; readonly q: string; readonly ok: string;
  readonly who: string;
  /** 可以點的東西（短片裡的名字） */
  readonly things: readonly string[];
  /** 先看哪一個，再看哪一個 */
  readonly eyes: readonly [string, string];
  readonly film: Film;
}
export interface StopGame {
  readonly id: string; readonly q: string; readonly ok: string;
  /** 從哪裡走到哪裡 */
  readonly path: readonly [number, number];
  /** 走的時候有音樂 */
  readonly music?: boolean;
  /** then.go、then.stop 是訊號 */
  readonly film: Film;
}
export interface Reply { readonly pic: string; readonly text: string; readonly back: string }
export type Turn =
  | { readonly say: string; readonly replies: readonly [Reply, Reply] }
  | { readonly ask: string; readonly back: string };
export interface Chat {
  readonly id: string; readonly q: string; readonly ok: string;
  readonly friend: string; readonly turns: readonly Turn[];
  readonly film: Film;
}
export type Loudness = 'soft' | 'mid' | 'loud';
export interface VoiceGame {
  readonly id: string; readonly q: string; readonly ok: string;
  readonly line: string; readonly fit: Loudness;
  /** then 的另外兩個是不合適的反應，演完要回到原來的樣子 */
  readonly film: Film;
}

/** 從小到大排好，不打散 */
export const LOUDNESS: readonly { readonly id: Loudness; readonly text: string; readonly pic: string; readonly gain: number; readonly size: number }[] = [
  { id: 'soft', text: '小小聲', pic: 'quiet', gain: 0.4, size: 17 },
  { id: 'mid', text: '平常的聲音', pic: 'talk', gain: 0.9, size: 25 },
  { id: 'loud', text: '大大聲', pic: 'shout', gain: 1.4, size: 36 },
];

const LOOK = '他在看什麼呢？';
export const LOOKS: readonly Look[] = [
  {
    id: 'look.water', q: LOOK, ok: '他一直看著水，因為他口渴了。', who: 'bobo', things: ['bird', 'water', 'flower', 'ball'], eyes: ['bird', 'water'],
    film: {
      set: 'park', cast: 'bobo 180', pics: {},
      open: 'size bobo 1.3; put bird 62 66 62; put water 300 70 62; put flower 60 214 58; put ball 304 220 54',
      then: { next: 'mood bobo tired; emit sweat bobo 3; to water 226 190 600; hold water bobo; sfx pop; mood bobo happy; hop bobo; hearts bobo' },
    },
  },
  {
    id: 'look.bear', q: LOOK, ok: '小熊好高，寶寶拿不到，他需要幫忙。', who: 'baby', things: ['clock', 'bear', 'blocks', 'book'], eyes: ['blocks', 'bear'],
    film: {
      set: 'living', cast: 'baby 170; papa 420', pics: {},
      open: 'size baby 1.2; put clock 60 64 58; put toybear 292 62 64 bear; put blocks 56 222 58; put book 300 224 56',
      then: { next: 'del book; hop baby 2; mood baby sad; walk papa 268 800; look papa bear; hold bear papa; wait 300; to bear 214 196 500; hold bear baby; mood baby happy; mood papa happy; hearts baby' },
    },
  },
  {
    id: 'look.light', q: LOOK, ok: '爸爸在看紅燈。紅燈亮了，要等一下。', who: 'papa', things: ['bird', 'light', 'flower', 'car'], eyes: ['car', 'light'],
    film: {
      set: 'street', cast: 'papa 180', pics: {},
      open: 'size papa 1.3; put bird 56 58 58; put redlight 306 70 84 light; put flower 54 222 56; put car 302 230 76',
      then: { next: 'to car 460 230 900; swap light greenlight; sfx found; mood papa happy; look papa light; hop papa; hearts papa' },
    },
  },
  {
    id: 'look.cookie', q: LOOK, ok: '朋友一直看著餅乾，他也想吃。', who: 'mimi', things: ['juice', 'cookie', 'book', 'toycar'], eyes: ['toycar', 'cookie'],
    film: {
      set: 'friend', cast: 'mimi 180; bobo -60', pics: {},
      open: 'size mimi 1.3; put juice 58 66 56; put cookie 302 66 58; put book 58 224 56; put toycar 304 226 58',
      then: { next: 'del book; walk bobo 66 800; look bobo mimi; to cookie 118 190 600; say bobo 我們一起吃！; hold cookie mimi; sfx pop; mood mimi happy; mood bobo happy; hop mimi; hearts mimi' },
    },
  },
  {
    id: 'look.dino', q: LOOK, ok: '他看著暴龍，有一點害怕。陪陪他就好了。', who: 'kiki', things: ['camera', 'trex', 'fossil', 'toybear'], eyes: ['camera', 'trex'],
    film: {
      set: 'dinohall', cast: 'kiki 180; bobo -60', pics: {},
      open: 'size kiki 1.3; put camera 58 66 56; put trex 298 82 104; put fossil 58 220 70; put toybear 306 226 56',
      then: { next: 'shake trex; mood kiki scared; emit sweat kiki 3; del fossil; walk bobo 78 800; look bobo kiki; say bobo 我陪你。; mood kiki calm; mood bobo happy; look kiki bobo; mood kiki happy; hearts kiki' },
    },
  },
];

export const STOPS: readonly StopGame[] = [
  {
    id: 'stop.light', q: '綠燈可以走，紅燈要停下來。', ok: '看到紅燈就停下來，你做到了！', path: [44, 296],
    film: {
      set: 'street', cast: 'bobo 44', pics: { go: 'greenlight' },
      open: 'put greenlight 180 78 104 light; put cookie 330 206 42; think bobo cookie',
      then: { go: 'swap light greenlight', stop: 'swap light redlight; sfx soft', next: 'hold cookie bobo; hop bobo 2; hearts bobo' },
    },
  },
  {
    id: 'stop.music', q: '有音樂就往前走，音樂停了就不動。', ok: '耳朵聽得好仔細，你做到了！', path: [104, 300], music: true,
    film: {
      set: 'class', cast: 'bobo 104 happy; kiki 40 happy', pics: { go: 'note' },
      open: 'put musicbox 196 82 78 box; shake box; sfx music',
      then: { go: 'swap box musicbox; emit note box 3', stop: 'swap box quiet', next: 'walk kiki 232 700; hop bobo 2; hop kiki 2; emit star box 5; hearts kiki' },
    },
  },
  {
    id: 'stop.friend', q: '我們在玩抓人。朋友說「停」，就要停下來。', ok: '朋友說停，你就停，他好喜歡跟你玩。', path: [44, 236],
    film: {
      set: 'garden', cast: 'bobo 44 happy; ball1 310 happy', pics: { go: 'bobo:happy' },
      open: 'look bobo ball1; look ball1 bobo; hop ball1 2',
      then: { go: 'mood ball1 happy; say ball1 可以走了！', stop: 'mood ball1 tired; &say ball1 停！', next: 'mood ball1 happy; look bobo ball1; hop bobo; hop ball1 2; hearts ball1; hearts bobo' },
    },
  },
];

const TALK = '你說一句，我說一句，這樣就是聊天。';
export const CHATS: readonly Chat[] = [
  {
    id: 'chat.dino', q: '朋友想跟你聊恐龍。', ok: TALK, friend: 'mimi',
    turns: [
      { say: '你喜歡暴龍，還是化石？', replies: [{ pic: 'trex', text: '我喜歡暴龍。', back: '哇，暴龍好大！' }, { pic: 'fossil', text: '我喜歡化石。', back: '哇，化石好酷！' }] },
      { ask: '你呢？', back: '我喜歡大象！' },
      { say: '我們一起去看大象，好嗎？', replies: [{ pic: 'elephant', text: '好啊，一起去！', back: '好棒，走吧！' }, { pic: 'trex clock', text: '等一下，我想先看恐龍。', back: '好，我等你。' }] },
    ],
    film: { set: 'dinohall', cast: 'bobo 108 happy; mimi 216 happy', open: 'put trex 316 146 92; look bobo trex; look mimi trex; hop bobo; look mimi bobo; look bobo mimi', pics: {}, then: { next: 'hop mimi; hop bobo; hearts mimi; hearts bobo' } },
  },
  {
    id: 'chat.number', q: '三號想跟你聊數字。', ok: TALK, friend: 'ball3',
    turns: [
      { say: '你喜歡三，還是五？', replies: [{ pic: 'ball3:happy', text: '我喜歡三號。', back: '哇，跟我一樣！' }, { pic: 'ball5:happy', text: '我喜歡五號。', back: '哇，五好大！' }] },
      { ask: '你呢？', back: '我喜歡三，因為我有三顆球！' },
      { say: '我們一起數數，好嗎？', replies: [{ pic: 'bobo:happy ball3:happy', text: '好啊，一起數！', back: '一，二，三！' }, { pic: 'ear ball3:happy', text: '你數，我聽。', back: '一，二，三！' }] },
    ],
    film: { set: 'garden', cast: 'bobo 84 happy; ball3 220 happy', open: 'look bobo ball3; look ball3 bobo; hop ball3 3', pics: {}, then: { next: 'hop ball3 3; hop bobo 3; emit star ball3 3; hearts ball3' } },
  },
  {
    id: 'chat.day', q: '爸爸想知道你今天做了什麼。', ok: TALK, friend: 'papa',
    turns: [
      { say: '你今天玩了什麼呢？', replies: [{ pic: 'blocks', text: '我今天玩積木。', back: '哇，好好玩！' }, { pic: 'slide', text: '我玩了溜滑梯。', back: '哇，好好玩！' }] },
      { ask: '爸爸呢？', back: '爸爸今天坐公車去上班。' },
      { say: '等一下想做什麼呢？', replies: [{ pic: 'book', text: '我想看書。', back: '好，我們一起看。' }, { pic: 'trex', text: '我想玩恐龍。', back: '好，我陪你玩。' }] },
    ],
    film: { set: 'living', cast: 'bobo 104; papa 252', open: 'walk papa 232; look papa bobo; look bobo papa; mood papa happy', pics: {}, then: { next: 'walk papa 190; mood bobo happy; hearts papa; hearts bobo' } },
  },
];

export const VOICES: readonly VoiceGame[] = [
  {
    id: 'voice.baby', q: '寶寶睡著了，你想跟媽媽說話。', ok: '有人在睡覺，就用小小聲。', line: '媽媽，陪我玩。', fit: 'soft',
    film: {
      set: 'bedroom', cast: 'bobo 70; mama 170; baby 296 sleep', pics: {}, open: 'emit zzz baby 3; look bobo mama; look mama baby',
      then: { next: 'look mama bobo; mood mama happy; walk mama 128; hearts mama; emit zzz baby 2', mid: 'mood baby surprised; look baby bobo; mood baby tired; look mama baby; wait 400; mood baby sleep; mood mama calm', loud: 'sfx startle; mood baby cry; emit drop baby 4; mood mama surprised; look mama baby; walk mama 236; wait 400; mood baby sleep; walk mama 170; mood mama calm' },
    },
  },
  {
    id: 'voice.far', q: '爸爸在好遠的地方，他在找你。', ok: '離得很遠，要大大聲，他才聽得到。', line: '爸爸，我在這裡！', fit: 'loud',
    film: {
      set: 'park', cast: 'bobo 44; papa 322', pics: {}, open: 'size papa 0.62; look papa 380; think papa bobo; look papa 200; look bobo papa',
      then: { next: 'look papa bobo; mood papa happy; hop papa; &size papa 1.05; walk papa 128 1400; mood bobo happy; hearts papa', soft: 'look papa 380; mood papa sad; look papa 300; wait 400; mood papa calm', mid: 'look papa 200; hop papa; look papa 380; mood papa sad; wait 400; mood papa calm' },
    },
  },
  {
    id: 'voice.help', q: '你跌倒了，好痛，大人沒有看到。', ok: '需要幫忙的時候，可以大大聲說。', line: '請幫幫我！', fit: 'loud',
    film: {
      set: 'park', cast: 'bobo 84 pain; mama 306', pics: {}, open: 'tilt bobo 70; shake bobo; emit bang bobo 3; look mama 380',
      then: { next: 'look mama bobo; mood mama surprised; walk mama 170 900; tilt bobo 0; put bandage 100 236 34; sfx pop; mood bobo calm; mood mama happy; hearts mama', soft: 'look mama 380; wait 500; emit drop bobo 2', mid: 'look mama 200; look mama 380; wait 500; emit drop bobo 2' },
    },
  },
  {
    id: 'voice.class', q: '老師在說故事，你想跟旁邊的朋友借書。', ok: '別人在聽故事，就用小小聲。', line: '書可以借我嗎？', fit: 'soft',
    film: {
      set: 'class', cast: 'bobo 62; kiki 142; teacher 300 happy', pics: {}, open: 'put book 262 186 40 story; hold story teacher; put book 180 f 38 mine; look kiki teacher; look bobo mine',
      then: { next: 'look kiki bobo; mood kiki happy; to mine 98 214 500; hold mine bobo; mood bobo happy; hearts kiki; look kiki teacher', mid: 'look kiki bobo; look teacher bobo; mood teacher surprised; wait 400; mood teacher happy; look kiki teacher', loud: 'sfx startle; mood kiki surprised; mood teacher surprised; look teacher bobo; drop story; wait 400; hold story teacher; mood kiki calm; mood teacher happy; look kiki teacher' },
    },
  },
  {
    id: 'voice.near', q: '朋友就坐在你旁邊，你想跟他玩。', ok: '朋友在旁邊，用平常的聲音就好。', line: '一起玩好嗎？', fit: 'mid',
    film: {
      set: 'garden', cast: 'bobo 118; mimi 206', pics: {}, open: 'put ball 60 f 40; look bobo mimi; think bobo ball',
      then: { next: 'look mimi bobo; mood mimi happy; hop mimi; to ball 162 230 600; hop bobo; mood bobo happy; hearts mimi', soft: 'look mimi 380; think mimi flower; wait 200', loud: 'sfx startle; mood mimi surprised; walk mimi 268 300; emit bang mimi 3; mood mimi sad; wait 400; walk mimi 206; mood mimi calm' },
    },
  },
];
