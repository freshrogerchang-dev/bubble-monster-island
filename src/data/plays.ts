import type { Film } from './films';
import { CHATS, LOOKS, STOPS, VOICES } from './games';
import type { Chat, Look, StopGame, VoiceGame } from './games';
import type { Place } from './town';

/**
 * 遊戲屋裡的玩法。這裡放前兩種，其他四種在 games.ts。短片的寫法和 films.ts 一樣，結果固定放在 then.next。
 * 猜猜看：短片停在一半，孩子從線索猜接下來的事。猜哪一個都看得到結果，不算錯。
 * 換你說：被拒絕、時間到的時候，孩子拼一句話，再自己說出來。
 *   先接納生氣，再換說法；大人的答案可以還是「不行」。遊戲從來不唸出難聽的話，避免孩子跟著學。
 */
export const GAMES = '遊戲屋';
export const PLAYS: readonly Place[] = [
  { id: 'guess', name: '猜猜看', roof: '#5fa8d8', wall: '#e8f4fb', sign: 'binoculars' },
  { id: 'say', name: '換你說', roof: '#f2a65a', wall: '#fff1dc', sign: 'phone' },
  { id: 'look', name: '他在看什麼', roof: '#96d8a4', wall: '#eaf7e2', sign: 'camera' },
  { id: 'stop', name: '聽到就停', roof: '#e8705f', wall: '#fbe3dc', sign: 'redlight' },
  { id: 'chat', name: '聊聊天', roof: '#b9a3e3', wall: '#f6effb', sign: 'trex' },
  { id: 'voice', name: '小聲大聲', roof: '#ffd166', wall: '#fff3cf', sign: 'lion' },
];

export interface Guess {
  readonly id: string; readonly q: string; readonly ok: string;
  /** 第一個是真的會發生的 */
  readonly choices: readonly { readonly id: string; readonly text: string }[];
  readonly film: Film;
}
export interface Say {
  readonly id: string; readonly q: string; readonly ok: string;
  /** 兩段拼成一句 */
  readonly parts: readonly [string, string];
  readonly film: Film;
}

export const GUESSES: readonly Guess[] = [
  {
    id: 'guess.ball', q: '球滾到馬路上了。', ok: '球滾出去，車子可能會來，要先停下來。',
    choices: [{ id: 'next', text: '有車子開過來' }, { id: 'back', text: '球自己滾回來' }, { id: 'rain', text: '下雪了' }],
    film: {
      set: 'street', cast: 'bobo 150; papa 78',
      open: 'put ball 190 214 32 b; mood bobo happy; to b 262 262 1100; mood bobo surprised; look bobo b; look papa b',
      pics: { next: 'car', back: 'ball bobo:happy', rain: 'snow' },
      then: { next: 'put stop 150 74 50; look papa bobo; put car -60 258 92 c; to c 200 258 900; sfx startle; to c 440 258 1200; del stop; mood papa happy; mood bobo calm; hearts papa' },
    },
  },
  {
    id: 'guess.blocks', q: '積木越疊越高，搖來搖去。', ok: '搖來搖去，就是快要倒了。',
    choices: [{ id: 'next', text: '積木倒下來' }, { id: 'fly', text: '積木飛走了' }, { id: 'sleep', text: '朋友睡著了' }],
    film: {
      set: 'class', cast: 'bobo 80; kiki 268 happy',
      open: 'put blocks 176 f 48 a; hop kiki; put blocks 176 190 48 c; hop kiki; put blocks 176 146 48 d; look bobo d; &shake c; shake d; &shake c; shake d',
      pics: { next: 'blocks bang', fly: 'blocks cloud', sleep: 'kiki:sleep' },
      then: { next: '&tilt c 40; &to c 142 236 420; &tilt d 70; to d 212 238 460; sfx startle; emit bang a 4; mood kiki surprised; mood bobo surprised; wait 500; walk bobo 112; mood kiki calm; say bobo 我們一起疊！; mood kiki happy; mood bobo happy; hearts kiki' },
    },
  },
  {
    id: 'guess.cloud', q: '天空變黑了，好多烏雲。', ok: '看到烏雲，就知道快要下雨了。',
    choices: [{ id: 'next', text: '下雨了' }, { id: 'sun', text: '太陽出來了' }, { id: 'night', text: '要睡覺了' }],
    film: {
      set: 'park', cast: 'bobo 150 happy; papa 268',
      open: 'put sun 180 40 50 s; hop bobo; put cloud -40 52 84 c; put cloud 400 58 76 d; &to c 130 52 1300; to d 226 56 1300; del s; look bobo c; look papa c; mood bobo surprised',
      pics: { next: 'cloud drop', sun: 'sun', night: 'bed zzz' },
      then: { next: 'rain; wait 600; look papa bobo; walk papa 196; put umbrella 172 112 92 u; sfx pop; mood papa happy; mood bobo happy; hop bobo; hearts papa' },
    },
  },
  {
    id: 'guess.juice', q: '果汁放在桌子旁邊，寶寶伸手要拿。', ok: '東西放在桌子旁邊，很容易打翻。',
    choices: [{ id: 'next', text: '果汁打翻了' }, { id: 'dance', text: '寶寶在跳舞' }, { id: 'full', text: '果汁變多了' }],
    film: {
      set: 'dining', cast: 'bobo 60; baby 252; mama 324',
      open: 'put table 160 f 92 t; put juice 196 184 34 j; look bobo j; look baby j; walk baby 232; think baby juice; hop baby',
      pics: { next: 'juice splash', dance: 'baby:happy note', full: 'juice juice juice' },
      then: { next: 'walk baby 222 300; tilt j 80; to j 206 236 320; sfx startle; put splash 200 254 60 w; mood baby cry; mood bobo surprised; look mama baby; put tissue 300 210 32 n; to n 206 246 600; del w; del n; mood baby calm; mood mama happy; hearts mama' },
    },
  },
  {
    id: 'guess.clock', q: '他在玩恐龍。爸爸看了看時鐘，走過來了。', ok: '爸爸看時鐘，就是時間快到了。',
    choices: [{ id: 'next', text: '爸爸說時間到了' }, { id: 'sleep', text: '爸爸睡著了' }, { id: 'eat', text: '恐龍肚子餓了' }],
    film: {
      set: 'living', cast: 'bobo 90 happy; papa 312',
      open: 'put clock 214 46 48 k; put trex 134 f 52 d; hop bobo; shake d; look papa k; think papa clock; look papa bobo; walk papa 236 900',
      pics: { next: 'papa clock', sleep: 'papa:sleep', eat: 'trex cookie' },
      then: { next: 'say papa 時間到了。; look bobo papa; mood bobo sad; put toybox 40 f 60 x; hold d bobo; walk bobo 62; drop d; to d 40 214 400; del d; sfx pop; mood papa happy; mood bobo calm; say papa 謝謝你！; mood bobo happy; hearts papa' },
    },
  },
  {
    id: 'guess.shout', q: '他好生氣，對爸爸大叫。', ok: '生氣的時候，可以說「我好生氣」。',
    choices: [{ id: 'next', text: '爸爸難過了' }, { id: 'happy', text: '爸爸好開心' }, { id: 'swim', text: '爸爸去洗澡' }],
    film: {
      set: 'living', cast: 'bobo 112; papa 244',
      open: 'look bobo papa; look papa bobo; mood bobo angry; sfx grumble; emit bang bobo 4; emit shout bobo 3; hop bobo 2',
      pics: { next: 'papa:sad', happy: 'papa:happy', swim: 'papa soap' },
      then: { next: 'mood papa sad; sfx droop; zoom papa 1.4; emit drop papa 2; wait 500; wide; mood bobo surprised; mood bobo sad; say bobo 我好生氣。; look papa bobo; mood papa calm; walk papa 176; say papa 謝謝你告訴我。; mood papa happy; mood bobo calm; hearts papa' },
    },
  },
  {
    id: 'guess.rice', q: '飯剛煮好，一直在冒煙。', ok: '看到冒煙，就是很燙，要等一下。',
    choices: [{ id: 'next', text: '飯很燙' }, { id: 'ice', text: '飯結冰了' }, { id: 'fly', text: '飯飛走了' }],
    film: {
      set: 'dining', cast: 'bobo 78 happy; papa 292',
      open: 'put table 180 f 92 t; put bowl 180 184 46 b; &put whitecloud 168 146 26 s1; put whitecloud 192 134 30 s2; &shake s1; shake s2; look bobo b; look papa b; hop bobo',
      pics: { next: 'bowl flame', ice: 'bowl snow', fly: 'bowl cloud' },
      then: { next: 'walk bobo 112; look papa bobo; say papa 吹一吹，涼了再吃。; mood bobo surprised; &to s1 120 120 500; to s2 240 110 500; &del s1; del s2; mood bobo calm; sfx whoosh; swap b bowl; hold b bobo; mood bobo happy; mood papa happy; hearts papa' },
    },
  },
  {
    id: 'guess.yawn', q: '奶奶一直打哈欠，眼睛快閉起來了。', ok: '打哈欠，就是累了，想睡覺。',
    choices: [{ id: 'next', text: '奶奶睡著了' }, { id: 'run', text: '奶奶去跑步' }, { id: 'zoo', text: '奶奶變成大象' }],
    film: {
      set: 'grandma', cast: 'bobo 86 happy; grandma 250 tired',
      open: 'put chair 252 f 118 c; hop bobo; look bobo grandma; look grandma bobo; tilt grandma 8; tilt grandma 0; emit zzz grandma 2',
      pics: { next: 'grandma:sleep zzz', run: 'grandma:happy shoes', zoo: 'elephant' },
      then: { next: 'mood grandma sleep; emit zzz grandma 3; sfx snore; mood bobo surprised; mood bobo calm; put blanket 120 210 56 b; walk bobo 176; to b 250 222 500; walk bobo 110; hearts grandma' },
    },
  },
  {
    id: 'guess.knock', q: '咚咚咚！有人在敲門。', ok: '聽到敲門，就是有人來了。先告訴大人。',
    choices: [{ id: 'next', text: '有客人來了' }, { id: 'sleep', text: '門睡著了' }, { id: 'rain', text: '家裡下雨了' }],
    film: {
      set: 'living', cast: 'bobo 74 happy; papa 172',
      open: 'put blocks 34 f 44 k; hop bobo; sfx knock; look bobo 300; mood bobo surprised; look papa 300; sfx knock',
      pics: { next: 'bobo:happy anan:happy', sleep: 'cottage zzz', rain: 'cottage drop' },
      then: { next: 'say bobo 爸爸，有人敲門。; look papa bobo; mood papa happy; walk papa 210; add anan 380 happy; walk anan 296 900; look papa anan; look anan bobo; say anan 你好。; mood bobo happy; hop bobo; hearts anan' },
    },
  },
];

const ANGRY = '他好生氣，可以怎麼說呢？';
const SAD = '他好失望，可以怎麼說呢？';
export const SAYS: readonly Say[] = [
  {
    id: 'say.time_up', q: ANGRY, ok: '好好說，爸爸就聽懂了。', parts: ['我好生氣', '我還想玩'],
    film: {
      set: 'living', cast: 'bobo 96 happy; papa 260',
      open: 'put trex 142 f 52 d; hop bobo; shake d; look papa bobo; say papa 時間到了，要收玩具了。; look bobo papa; mood bobo angry; emit bang bobo 3',
      pics: { a: 'bobo:angry', b: 'bobo:happy trex' },
      then: { next: 'mood papa calm; say papa 我知道，你還想玩。; walk papa 190; hearts papa; mood bobo sad; say papa 今天收起來，明天再玩。; mood bobo calm; put toybox 34 f 60 x; to d 34 214 600; del d; sfx pop; mood papa happy; mood bobo happy' },
    },
  },
  {
    id: 'say.no_tv', q: ANGRY, ok: '不喜歡沒關係，說出來就好了。', parts: ['我不喜歡這樣', '我還想看'],
    film: {
      set: 'living', cast: 'bobo 120; mama 286',
      open: 'put tv 42 f 76 v; look bobo v; mood bobo happy; look mama bobo; say mama 今天不看卡通了。; look bobo mama; mood bobo angry; emit bang bobo 3',
      pics: { a: 'bobo:angry stop', b: 'bobo:happy tv' },
      then: { next: 'mood mama calm; say mama 我聽到了，你不喜歡。; walk mama 200; mood bobo sad; say mama 今天不行，明天可以看。; hearts mama; mood bobo calm; put blocks 158 f 46 k; look bobo k; mood mama happy; mood bobo happy; hop bobo' },
    },
  },
  {
    id: 'say.one_more', q: SAD, ok: '好好問，有時候可以，有時候不行。', parts: ['我還想玩', '再玩一次好嗎？'],
    film: {
      set: 'park', cast: 'bobo 150 happy; papa 276',
      open: 'put slide 70 f 116 s; hop bobo; look papa bobo; say papa 我們要回家了。; look bobo papa; mood bobo sad; think bobo slide',
      pics: { a: 'bobo:happy slide', b: 'bobo talk slide' },
      then: { next: 'mood papa happy; say papa 好，再玩一次就回家。; mood bobo happy; hop bobo; to bobo 52 176 700; to bobo 128 252 700; hop bobo; look bobo papa; walk bobo 220; hearts papa' },
    },
  },
  {
    id: 'say.cookie', q: SAD, ok: '說出來，媽媽就知道你想要什麼。', parts: ['我好想吃', '吃飽再給我好嗎？'],
    film: {
      set: 'dining', cast: 'bobo 84; mama 276',
      open: 'put table 180 f 88 t; put cookie 180 186 36 c; look bobo c; think bobo cookie; look mama bobo; say mama 要吃飯了，先不吃餅乾。; look bobo mama; mood bobo sad',
      pics: { a: 'bobo:happy cookie', b: 'bobo bowl cookie' },
      then: { next: 'mood mama happy; say mama 好，吃飽就給你。; put bowl 156 186 40 b; mood bobo calm; walk bobo 118; hop bobo; swap b plate; to c 128 210 500; hold c bobo; mood bobo happy; hearts mama' },
    },
  },
  {
    id: 'say.wait', q: ANGRY, ok: '不知道要等多久，可以問問看。', parts: ['我不想等', '還要多久？'],
    film: {
      set: 'living', cast: 'bobo 110; papa 270',
      open: 'put phone 236 176 30 p; hold p papa; look papa 340; put trex 78 f 48 d; look bobo papa; think bobo trex; say papa 等一下，爸爸在忙。; mood bobo angry; emit bang bobo 2',
      pics: { a: 'bobo:angry', b: 'bobo talk clock' },
      then: { next: 'look papa bobo; say papa 再五分鐘，就陪你玩。; put clock 190 56 48 k; look bobo k; mood bobo calm; wait 300; shake k; sfx found; del p; walk papa 168; mood papa happy; mood bobo happy; look papa d; look bobo d; shake d; hearts papa' },
    },
  },
  {
    id: 'say.alone', q: ANGRY, ok: '生氣沒關係，休息一下就好多了。', parts: ['我好生氣', '我想休息一下'],
    film: {
      set: 'bedroom', cast: 'bobo 130; papa 262',
      open: 'put blocks 176 f 50 k; hop bobo; tilt k 80; sfx startle; mood bobo angry; emit bang bobo 4; look papa bobo; walk papa 236',
      pics: { a: 'bobo:angry', b: 'bobo:calm bubble' },
      then: { next: 'mood papa calm; say papa 好，我在這裡等你。; walk papa 300; put toybear 92 f 46 b; walk bobo 104; emit bubble bobo 3; wait 500; emit bubble bobo 3; mood bobo calm; look bobo papa; walk papa 200; mood papa happy; mood bobo happy; hearts papa' },
    },
  },
  {
    id: 'say.dino', q: SAD, ok: '約好下一次，心情就好多了。', parts: ['我還想看恐龍', '下次再來好嗎？'],
    film: {
      set: 'dinohall', cast: 'bobo 150 happy; papa 60',
      open: 'put trex 296 146 112 t; look bobo t; hop bobo 2; look papa bobo; say papa 要關門了，我們走吧。; look bobo papa; mood bobo sad',
      pics: { a: 'bobo:happy trex', b: 'bobo talk trex' },
      then: { next: 'mood papa happy; say papa 好，下次再來看恐龍。; mood bobo happy; look bobo t; put hand 182 172 30 h; shake h; shake t; del h; look bobo papa; walk bobo 108; hearts papa' },
    },
  },
  {
    id: 'say.sorry', q: '爸爸難過了，可以怎麼說呢？', ok: '說對不起，再抱一抱，就和好了。', parts: ['對不起', '我剛剛好生氣'],
    film: {
      set: 'living', cast: 'bobo 110; papa 250',
      open: 'look bobo papa; mood bobo angry; emit bang bobo 4; sfx grumble; mood papa sad; look papa 350; sfx droop; emit drop papa 2; mood bobo surprised; mood bobo sad',
      pics: { a: 'bobo:sad hand', b: 'bobo:angry talk' },
      then: { next: 'look papa bobo; mood papa calm; say papa 謝謝你告訴我。; walk papa 172; mood bobo calm; hearts papa; say papa 我還是很愛你。; mood papa happy; mood bobo happy; hearts bobo' },
    },
  },
  {
    id: 'say.clean', q: ANGRY, ok: '說出來，就可以一起想辦法。', parts: ['我不想自己收', '可以一起收嗎？'],
    film: {
      set: 'living', cast: 'bobo 96 happy; papa 280',
      open: 'put trex 40 f 48 d; put toycar 160 f 40 r; put blocks 204 f 44 k; hop bobo; look papa bobo; say papa 玩具好多，要收起來喔。; look bobo papa; mood bobo angry; emit bang bobo 3',
      pics: { a: 'bobo:angry toybox', b: 'bobo:happy papa:happy' },
      then: { next: 'mood papa happy; say papa 好，我們一起收。; put toybox 330 f 62 x; walk papa 244; mood bobo calm; to k 330 214 500; del k; sfx pop; to r 330 214 600; del r; sfx pop; to d 330 214 700; del d; sfx pop; mood bobo happy; hop bobo 2; hearts papa' },
    },
  },
  {
    id: 'say.bath', q: ANGRY, ok: '先說等一下，再做到，媽媽就會相信你。', parts: ['等我一下', '我快玩好了'],
    film: {
      set: 'living', cast: 'bobo 118 happy; mama 286',
      open: 'put blocks 60 f 50 k; hop bobo; look bobo k; look mama bobo; say mama 要去洗澡了。; look bobo mama; mood bobo angry; emit bang bobo 2',
      pics: { a: 'bobo clock', b: 'bobo:happy blocks' },
      then: { next: 'mood mama happy; say mama 好，疊完這個就去。; look bobo k; mood bobo calm; put blocks 60 176 50 j; shake j; sfx found; mood bobo happy; look bobo mama; walk mama 230; put soap 184 176 34 s; walk bobo 176; hearts mama' },
    },
  },
  {
    id: 'say.hands', q: ANGRY, ok: '過馬路要牽手，其他時候可以自己走。', parts: ['我想自己走', '等一下可以嗎？'],
    film: {
      set: 'street', cast: 'bobo 96; papa 186',
      open: 'put redlight 300 80 92 l; look papa bobo; say papa 過馬路要牽手喔。; look bobo papa; mood bobo angry; shake bobo',
      pics: { a: 'bobo:happy steps', b: 'bobo clock talk' },
      then: { next: 'mood papa happy; say papa 過完馬路，你就自己走。; mood bobo calm; walk papa 152; swap l greenlight; sfx found; &walk papa 300 1400; walk bobo 246 1400; mood bobo happy; hop bobo 2; hearts papa' },
    },
  },
];

export type Play = Guess | Say | Look | StopGame | Chat | VoiceGame;
const ALL: Readonly<Record<string, readonly Play[]>> = { guess: GUESSES, say: SAYS, look: LOOKS, stop: STOPS, chat: CHATS, voice: VOICES };
export const playsAt = (place: string): readonly Play[] => ALL[place] ?? [];
export const playById = (id: string): Play | undefined => Object.values(ALL).flat().find((p) => p.id === id);

/** 兩段拼成完整的一句 */
export const wholeSay = (s: Say): string => `${s.parts[0]}，${s.parts[1]}${s.parts[1].endsWith('？') ? '' : '。'}`;
/** 示範越來越少：0 整句先說一次；1 只說前半句；2 不示範，孩子自己說 */
export const modelLevel = (played: number): 0 | 1 | 2 => (played <= 0 ? 0 : played === 1 ? 1 : 2);
