import type { SetId } from '../art/places';

/**
 * 小鎮短片的劇本。每句指令用分號隔開，前面加 & 代表不等它做完。
 *   walk 誰 x [毫秒]｜to 誰 x y [毫秒]｜mood 誰 表情｜look 誰 誰或x｜hop 誰 [次]｜tilt 誰 角度｜shake 誰
 *   merge 誰 誰 變成誰（合體）｜put 圖 x y 大小 [名字]（y 寫 f＝放地上）｜del 名字｜hold 名字 誰｜drop 名字｜swap 名字 圖
 *   say 誰 台詞｜think 誰 圖｜emit 圖 誰 [個]｜hearts 誰｜zoom 誰 [倍]｜wide｜sfx 聲音｜wait 毫秒｜rain｜snow
 * 危險的做法不演出「做成功」：大人會先把孩子攔下來。
 */
export interface Film {
  readonly set: SetId;
  /** 名字 x [表情] [left]；left 是球球龍的身體往左排 */
  readonly cast: string;
  readonly open: string;
  /** 選項圖卡：一到三個「角色:表情」或圖示 */
  readonly pics: Readonly<Record<string, string>>;
  /** 每個選項選了以後的短片 */
  readonly then: Readonly<Record<string, string>>;
}

export const FILMS: Readonly<Record<string, Film>> = {
  // ── 一起玩（球球龍）──
  'play.ask_join': {
    set: 'garden', cast: 'bobo 40; ball2 164 happy left; ball3 234 happy',
    open: 'put ball 199 236 30 b; to b 199 150 380; hop ball3; to b 199 236 380; hop ball2; look bobo b; think bobo ball',
    pics: { ask: 'bobo:happy talk', grab: 'hand ball', shout: 'bobo:angry shout' },
    then: {
      ask: 'say bobo 我可以一起玩嗎？; look ball2 bobo; hop ball2; say ball2 好啊，一起玩！; to b 78 236 600; mood bobo happy; hop bobo; to b 199 236 600; hop ball3 2; hearts bobo',
      grab: 'walk bobo 176 400; hold b bobo; walk bobo 44 500; mood ball2 sad; mood ball3 angry; look ball3 bobo; mood bobo surprised; think ball2 ball; mood ball2 cry',
      shout: 'mood bobo angry; emit bang bobo 5; sfx startle; mood ball2 scared; mood ball3 surprised; look ball2 bobo; wait 300; walk ball2 200 400; mood ball2 cry',
    },
  },
  'play.said_no': {
    set: 'garden', cast: 'bobo 50; ball4 178; ball1 332',
    open: 'walk bobo 104; look ball4 bobo; mood ball4 tired; say ball4 我現在不想玩。; mood bobo sad',
    pics: { other: 'bobo:happy ball1:happy', alone: 'bobo:happy blocks', pull: 'hand ball4:sad' },
    then: {
      other: 'say bobo 好，沒關係。; mood ball4 calm; mood bobo calm; look bobo ball1; mood ball1 happy; walk ball1 42 1300; look bobo ball1; mood bobo happy; hop bobo; hop ball1 2; hearts ball1',
      alone: 'say bobo 好，沒關係。; mood ball4 calm; walk bobo 40; put blocks 100 f 54 k; look bobo k; shake k; mood bobo happy; hop bobo 2; emit star k 4',
      pull: 'walk bobo 136 300; shake ball4; walk ball4 200 300; mood ball4 angry; shake ball4; mood bobo surprised; look ball4 bobo; wait 300',
    },
  },
  'play.no_sad': {
    set: 'class', cast: 'bobo 70; teacher 316; ball3 150',
    open: 'look ball3 330; walk ball3 480 1200; look bobo 330; mood bobo sad; think bobo ball3; wait 200',
    pics: { tell: 'bobo:sad talk teacher', hug: 'bobo toybear', throw: 'bobo:angry toycar' },
    then: {
      tell: 'walk bobo 212; look teacher bobo; say bobo 我好難過。; mood teacher happy; walk teacher 285; hearts teacher; mood bobo calm; hop teacher',
      hug: 'put toybear 130 f 54 k; walk bobo 96; hold k bobo; emit bubble bobo 4; wait 400; mood bobo calm; hearts bobo; mood teacher happy',
      throw: 'mood bobo angry; put toycar 110 f 44 k; to k 210 150 350; sfx startle; emit bang k 3; to k 236 240 300; mood teacher surprised; mood bobo cry',
    },
  },
  'play.i_say_no': {
    set: 'garden', cast: 'bobo 110; ball1 320',
    open: 'mood bobo tired; emit sweat bobo 2; put ball 340 f 30 b; hold b ball1; mood ball1 happy; walk ball1 200; say ball1 一起玩球吧！; look bobo ball1',
    pics: { kind: 'bobo:tired talk', push: 'hand ball1:sad', silent: 'bobo:tired steps' },
    then: {
      kind: 'say bobo 我想休息，等一下再玩。; hop ball1; say ball1 好，我等你。; walk ball1 255; mood bobo calm; hearts ball1',
      push: 'walk bobo 150 250; walk ball1 262 250; sfx startle; mood ball1 cry; drop b; to b 330 236 400; mood bobo surprised; tilt ball1 60; emit star ball1 4; tilt ball1 0; look ball1 bobo',
      silent: 'look bobo 0; walk bobo -40; mood ball1 surprised; look ball1 0; wait 400; mood ball1 sad; think ball1 bobo; mood ball1 cry',
    },
  },
  'play.full': {
    set: 'garden', cast: 'bobo 40; ball2 158 happy left; ball3 240 happy',
    open: 'put blocks 199 f 44 k; hop ball2; hop ball3; look bobo k; think bobo blocks',
    pics: { wait: 'bobo clock talk', cheer: 'bobo:happy star', mess: 'bobo:angry blocks' },
    then: {
      wait: 'say bobo 下一次可以換我嗎？; look ball2 bobo; say ball2 好，下一個是你！; wait 400; walk ball2 -60 1100; walk bobo 150; hop ball3; mood bobo happy; hearts ball3',
      cheer: 'mood bobo happy; hop bobo 2; say bobo 加油，加油！; emit star bobo 4; hop ball2 2; hop ball3 2; hearts ball2',
      mess: 'walk bobo 176 400; to k 220 160 250; sfx startle; emit bang k 4; to k 250 240 250; walk bobo 60 400; mood ball2 angry; mood ball3 cry; mood bobo surprised',
    },
  },
  'play.turn': {
    set: 'class', cast: 'bobo 60; ball3 226 happy',
    open: 'put toycar 176 f 44 c; to c 290 240 500; to c 176 240 500; look bobo c; think bobo toycar',
    pics: { ask: 'bobo talk toycar', grab: 'hand toycar', hurry: 'bobo:angry clock' },
    then: {
      ask: 'walk bobo 108; say bobo 你玩完換我，好嗎？; look ball3 bobo; say ball3 好！; to c 290 240 500; to c 156 240 600; mood bobo happy; hop bobo 2; hearts ball3',
      grab: 'walk bobo 140 250; hold c bobo; walk bobo 50 400; mood ball3 cry; look ball3 bobo; mood bobo surprised; think ball3 toycar; emit drop ball3 3',
      hurry: 'mood bobo angry; emit clock bobo 4; hop bobo 2; mood ball3 pain; look ball3 bobo; shake ball3; wait 300',
    },
  },
  'play.idea': {
    set: 'garden', cast: 'bobo 100; ball2 228',
    open: 'look bobo ball2; look ball2 bobo; think bobo blocks; think ball2 ball',
    pics: { both: 'ball blocks', hands: 'hand hand bobo:happy', mine: 'bobo:angry shout' },
    then: {
      both: 'mood bobo happy; put ball 146 236 30 b; to b 190 236 500; hop ball2; to b 146 236 500; hop bobo; del b; put blocks 166 f 54 k; shake k; mood ball2 happy; hearts k',
      hands: 'put hand 144 180 36 h; shake h; put hand 190 180 36 g; shake g; sfx found; mood bobo happy; mood ball2 happy; del h; del g; put ball 166 236 30 b; hop ball2 2; hearts ball2',
      mine: 'mood bobo angry; emit bang bobo 5; sfx startle; mood ball2 sad; look ball2 360; walk ball2 266; mood bobo surprised',
    },
  },
  'play.lose': {
    set: 'garden', cast: 'ball5 120 calm left; bobo 40',
    open: 'put flag 322 f 100 f; look bobo f; look ball5 f; &walk bobo 92 1500; walk ball5 262 1200; sfx found; mood ball5 happy; hop ball5 2; emit star ball5 4; mood bobo sad',
    pics: { congrats: 'bobo:happy talk ball5:happy', breathe: 'bobo:calm bubble', push: 'bobo:angry flag' },
    then: {
      congrats: 'mood bobo calm; say bobo 恭喜你！再比一次！; look ball5 bobo; say ball5 好啊！; mood bobo happy; hop bobo 2; hearts ball5',
      breathe: 'look bobo 0; mood bobo calm; emit bubble bobo 5; wait 500; emit bubble bobo 5; mood bobo happy; look ball5 bobo; hop ball5; hearts bobo',
      push: 'mood bobo angry; walk bobo 296 600; tilt f 80; sfx startle; mood ball5 scared; mood bobo surprised; wait 300',
    },
  },
  'play.stop': {
    set: 'garden', cast: 'bobo 50; ball1 150',
    open: 'mood bobo happy; walk ball1 290 900; walk bobo 210 900; mood ball1 scared; look ball1 bobo; put stop 292 136 48 s; say ball1 停！我不喜歡。',
    pics: { stop: 'stop bobo', more: 'bobo steps ball1:scared', laugh: 'laugh ball1:sad' },
    then: {
      stop: 'mood bobo calm; walk bobo 150; say bobo 你還好嗎？; del s; mood ball1 calm; hop ball1; mood ball1 happy; hearts ball1',
      more: 'walk bobo 250 300; shake ball1; mood ball1 cry; sfx cry; look ball1 bobo; mood bobo surprised; emit drop ball1 3; walk ball1 342 400',
      laugh: 'mood bobo happy; sfx laugh; hop bobo 2; mood ball1 cry; look ball1 360; shake ball1; mood bobo surprised; emit drop ball1 3',
    },
  },
  'play.mean': {
    set: 'class', cast: 'bobo 206; ball4 138 calm left; teacher 318',
    open: 'look ball4 bobo; look teacher 360; say ball4 你跑好慢！; mood bobo sad; shake bobo',
    pics: { say: 'bobo talk', adult: 'bobo teacher:happy', hit: 'hand bang' },
    then: {
      say: 'look bobo ball4; mood bobo calm; say bobo 我不喜歡你這樣說。; mood ball4 surprised; wait 300; mood ball4 sad; say ball4 對不起。; mood bobo calm; hop ball4; hearts ball4',
      adult: 'walk bobo 252 700; look teacher bobo; say bobo 老師，請幫我。; mood teacher happy; hop teacher; look ball4 teacher; mood ball4 surprised; hearts teacher',
      hit: 'walk bobo 180 250; put bang 160 170 50; sfx startle; mood ball4 cry; look teacher bobo; mood teacher surprised; mood bobo surprised; tilt ball4 -40; emit star ball4 4; sfx cry; tilt ball4 0',
    },
  },
  'play.alone': {
    set: 'garden', cast: 'ball1 44 sad left; bobo 140; ball2 214 happy; mimi 330 happy',
    open: '&hop mimi 2; hop ball2 2; look ball1 ball2; look bobo ball1; think bobo ball1',
    pics: { invite: 'bobo:happy talk ball1', sit: 'bobo ball1:happy', point: 'laugh ball1:sad' },
    then: {
      invite: 'walk bobo 106; say bobo 你要一起玩嗎？; mood ball1 happy; hop ball1 2; mood bobo happy; hop ball2; hop mimi; hearts ball1',
      sit: 'walk bobo 98; look bobo ball1; mood bobo calm; wait 500; mood ball1 calm; look ball1 bobo; mood ball1 happy; hearts ball1',
      point: 'mood bobo happy; sfx laugh; hop bobo 2; mood ball1 cry; look ball1 0; shake ball1; mood ball2 surprised; look ball2 bobo; mood bobo surprised',
    },
  },
  'play.merge': {
    set: 'garden', cast: 'bobo 36; ball2 152 happy left; ball3 238',
    open: 'hop ball2 2; look ball2 ball3; think ball2 ball5; look bobo ball2',
    pics: { ask: 'ball2:happy talk ball3', bump: 'ball2 bang', hold: 'ball2 hand ball3:scared' },
    then: {
      ask: 'say ball2 可以和你合體嗎？; look ball3 ball2; mood ball3 happy; say ball3 好啊！; merge ball2 ball3 ball5; emit star ball5 5; say ball5 我是五號！; hop bobo 2; hearts ball5',
      bump: 'walk ball2 200 250; put bang 218 170 50; sfx startle; walk ball3 262 250; mood ball3 cry; mood ball2 surprised; look bobo ball3; tilt ball3 50; emit star ball3 4; tilt ball3 0',
      hold: 'look ball3 360; walk ball2 200 500; mood ball3 scared; shake ball3; walk ball3 262 300; look ball3 ball2; mood ball2 surprised',
    },
  },
  // ── 從 3D 公園搬來的小安 ──
  'park.hello': {
    set: 'park', cast: 'anan 270; bobo 60',
    open: 'put bench 270 f 136 h; to anan 270 236 10; look bobo anan; walk bobo 150 1100; look anan bobo; say anan 你好。',
    pics: { say: 'bobo:happy talk', nod: 'bobo:happy anan:happy', later: 'bobo hand' },
    then: {
      say: 'mood bobo happy; say bobo 你好！; mood anan happy; say anan 你好。我在這裡休息。; hearts anan',
      nod: 'tilt bobo 12; tilt bobo 0; tilt bobo 12; tilt bobo 0; mood bobo happy; mood anan happy; say anan 你好。我在這裡休息。; hearts anan',
      later: 'put hand 186 190 36 k; shake k; mood anan calm; say anan 好，我會在這裡。; del k; walk bobo 60; look anan bobo; mood anan happy',
    },
  },
  'park.resting': {
    set: 'park', cast: 'anan 270 sleep; bobo 60',
    open: 'put bench 270 f 136 h; to anan 270 236 10; emit zzz anan 3; walk bobo 150 1100; look bobo anan; think bobo talk',
    pics: { wait: 'bobo clock anan:sleep', soft: 'quiet talk', shake: 'hand anan:scared' },
    then: {
      wait: 'walk bobo 100; put book 136 210 36 k; hold k bobo; emit zzz anan 2; wait 500; mood anan happy; look anan bobo; say anan 你來了！; mood bobo happy; hearts anan',
      soft: 'emit note bobo 1; say bobo 現在可以說話嗎？; mood anan calm; look anan bobo; say anan 可以，謝謝你問我。; mood anan happy; hearts anan',
      shake: 'walk bobo 222 300; shake anan; sfx startle; mood anan scared; look anan bobo; mood bobo surprised; mood anan sad; emit drop anan 2',
    },
  },
  'store.errand': {
    set: 'store', cast: 'mama 45; bobo 126; clerk 326',
    open: 'mood clerk happy; look bobo mama; say mama 請幫我拿三根紅蘿蔔。; put basin 200 f 60 h; put carrot 186 212 32 a; put carrot 202 206 32 b; put carrot 218 212 32 c; look bobo b',
    pics: { three: 'carrot carrot carrot', candy: 'candy candy', hug_all: 'bobo basin carrot' },
    then: {
      three: 'walk bobo 150; to a 128 134 400; sfx pop; to b 160 128 400; sfx pop; to c 192 134 400; sfx found; mood bobo happy; mood mama happy; hop mama; hearts mama',
      candy: 'look bobo clerk; walk bobo 160; put candy 190 170 36 k; hold k bobo; emit candy bobo 4; walk bobo 112; mood mama surprised; look mama k; mood bobo surprised',
      hug_all: 'walk bobo 165; to h 165 200 300; shake h; to h 200 240 300; emit carrot h 6; sfx startle; mood clerk surprised; mood mama surprised; mood bobo surprised',
    },
  },
  // ── 家裡 ──
  'home.stranger_knock': {
    set: 'living', cast: 'bobo 150; papa 50',
    open: 'sfx knock; mood bobo surprised; look bobo 285; wait 400; sfx knock; think bobo stranger',
    pics: { call_adult: 'bobo papa', open: 'bobo hand', go_out: 'bobo stranger' },
    then: {
      call_adult: 'walk bobo 105; say bobo 爸爸，有人敲門！; mood papa happy; hearts papa; walk papa 215; look bobo papa',
      open: 'walk bobo 205; mood papa scared; walk papa 150 500; put stop 190 70 60; sfx startle; mood bobo surprised; look bobo papa',
      go_out: 'think bobo steps; walk bobo 200; mood papa scared; walk papa 145 500; put stop 190 70 60; sfx startle; mood bobo scared',
    },
  },
  'home.spring_rain': {
    set: 'yard', cast: 'bobo 80; mama 150',
    open: 'rain; mood bobo surprised; look bobo 200; think mama umbrella',
    pics: { umbrella: 'bobo:happy umbrella', run_out: 'bobo:sad sweat', puddle: 'bobo splash' },
    then: {
      umbrella: 'put umbrella 80 120 84 u; hold u bobo; put boots 80 f 40 b; hold b bobo; mood bobo happy; &walk mama 290 1500; walk bobo 230 1500; hop bobo 2',
      run_out: 'walk bobo 240 700; emit sweat bobo 5; mood bobo sad; shake bobo; look mama bobo; mood mama surprised; rain; emit drop bobo 6; emit germ bobo 3; mood bobo pain; shake bobo',
      puddle: 'put puddle 240 f 80; walk bobo 236 700; hop bobo; sfx whoosh; emit sweat bobo 8; mood bobo sad; shake bobo; emit drop bobo 6; emit germ bobo 3; mood bobo pain',
    },
  },
  'home.autumn_leaves': {
    set: 'yard', cast: 'bobo 70; papa 220',
    open: 'put leaves 160 f 60 l1; put leaves 270 f 54 l2; put broom 252 200 74 b; hold b papa; mood papa tired; emit leaf papa 3',
    pics: { help: 'bobo:happy broom', scatter: 'bobo leaves', tv: 'bobo tv' },
    then: {
      help: 'put broom 90 200 62 c; hold c bobo; walk bobo 130; say bobo 我來幫忙！; mood papa happy; shake l1; del l1; shake l2; del l2; hearts papa',
      scatter: 'walk bobo 150; hop bobo; emit leaves bobo 6; sfx whoosh; mood papa sad; look papa bobo; mood bobo surprised; put leaves 90 f 56 m; put leaves 215 f 56 n; mood papa tired; emit sweat papa 3',
      tv: 'think bobo tv; walk bobo -40; mood papa tired; emit sweat papa 3; wait 500; put leaves 110 f 56 m; put leaves 215 f 56 n; shake papa',
    },
  },
  'home.winter_coat': {
    set: 'yard', cast: 'bobo 90; mama 180',
    open: 'snow; think mama snow; look bobo mama',
    pics: { coat: 'bobo:happy coat scarf', tshirt: 'bobo tshirt', no_shoes: 'bobo steps' },
    then: {
      coat: 'put coat 90 214 62 c; hold c bobo; put scarf 90 186 46 s; hold s bobo; mood bobo happy; &walk mama 310; walk bobo 230; hop bobo 2',
      tshirt: 'put tshirt 90 214 56 c; hold c bobo; walk bobo 235; mood bobo scared; shake bobo; emit snow bobo 6; mood mama surprised; look mama bobo; emit germ bobo 3; mood bobo pain; shake bobo',
      no_shoes: 'walk bobo 235; hop bobo 2; mood bobo pain; shake bobo; emit snow bobo 5; mood mama scared; look mama bobo; emit germ bobo 3; shake bobo',
    },
  },
  'home.neighbor_greet': {
    set: 'gate', cast: 'bobo 120; mama 60; auntie 330',
    open: 'walk auntie 250; mood auntie happy; say auntie 早安！; look bobo auntie',
    pics: { reply: 'bobo:happy hand', hide: 'mama bobo:scared', turn_away: 'bobo steps' },
    then: {
      reply: 'mood bobo happy; hop bobo; say bobo 阿姨早安！; hop auntie 2; hearts auntie',
      hide: 'walk bobo 20; mood auntie surprised; look auntie bobo; wait 500; mood auntie sad; think auntie bobo; mood auntie sad',
      turn_away: 'look bobo 0; walk bobo -40; mood auntie surprised; wait 400; mood auntie sad; think auntie bobo',
    },
  },
  'home.bathroom_slippery': {
    set: 'bath', cast: 'bobo 80; papa 280',
    open: 'put puddle 160 f 70; put puddle 220 f 50; emit suds bobo 5; look bobo 200',
    pics: { slow: 'bobo papa', run: 'bobo steps', jump: 'bobo splash' },
    then: {
      slow: 'walk papa 170; mood bobo calm; walk bobo 130 1400; &walk papa 290 1800; walk bobo 240 1800; mood bobo happy; hop papa; hearts bobo',
      run: 'walk bobo 150 350; tilt bobo 50; mood bobo scared; sfx startle; walk papa 210 400; mood papa scared; tilt bobo 0; put bang 176 170 46 x; mood bobo pain; emit star bobo 4; del x',
      jump: 'hop bobo 2; tilt bobo -45; mood bobo scared; sfx startle; walk papa 160 500; mood papa scared; tilt bobo 0; put bang 110 170 46 x; mood bobo pain; emit star bobo 4; del x',
    },
  },
  'home.help_housework': {
    set: 'dining', cast: 'bobo 80; mama 300',
    open: 'put table 170 f 100; put dishes 170 188 46 d; emit cookie bobo 2; mood bobo happy; look mama 170; wait 300; look bobo 170',
    pics: { take_to_sink: 'bobo:happy dishes', leave_and_play: 'bobo toycar', hide_under_table: 'table dishes' },
    then: {
      take_to_sink: 'walk bobo 130; hold d bobo; walk bobo 235 1400; mood mama happy; say bobo 媽媽，給你！; hold d mama; hearts mama',
      leave_and_play: 'put toycar 30 f 40 t; walk bobo 50; hop bobo 2; look mama 170; mood mama tired; emit sweat mama 3; put germ 150 166 26 g; put germ 192 162 26 h; shake g; shake h',
      hide_under_table: 'walk bobo 130; to d 170 238 600; mood mama surprised; look mama 170; mood bobo surprised; look bobo mama',
    },
  },
  'home.pack_backpack': {
    set: 'living', cast: 'bobo 90; mama 290',
    open: 'put backpack 180 f 70 b; put picturelist 180 110 60 p; look bobo 180; think mama notebook',
    pics: { follow_picture_list: 'picturelist backpack', pack_only_toys: 'toybear toycar backpack', do_it_tomorrow: 'bobo:sleep backpack' },
    then: {
      follow_picture_list: 'put bottle 110 160 40 x; to x 180 210; del x; sfx pop; put hanky 110 160 40 y; to y 180 210; del y; sfx pop; put notebook 110 160 40 z; to z 180 210; del z; sfx found; mood bobo happy; hop bobo 2; mood mama happy; hearts mama',
      pack_only_toys: 'put toybear 120 160 44 x; to x 180 206; del x; put toycar 120 160 44 y; to y 180 206; del y; shake b; think mama bottle; mood mama surprised; mood bobo surprised',
      do_it_tomorrow: 'walk bobo 30; mood bobo sleep; emit zzz bobo 3; look mama b; mood mama tired; wait 400; think mama clock; think mama backpack; mood mama surprised',
    },
  },
  'home.bedtime': {
    set: 'bedroom', cast: 'bobo 135; mama 52',
    open: 'put bed 270 f 130 b; mood bobo tired; emit zzz bobo 2; look mama bobo',
    pics: { brush_sleep: 'bobo:happy toothbrush bed', more_tv: 'bobo:tired tv', snack_bed: 'cookie bed' },
    then: {
      brush_sleep: 'put toothbrush 120 200 44 t; hold t bobo; emit suds bobo 6; wait 400; del t; mood bobo happy; walk bobo 262; hop bobo; mood bobo sleep; emit zzz bobo 3; hearts mama; mood mama happy',
      more_tv: 'put tv 180 f 64 v; walk bobo 130; shake v; mood bobo tired; tilt bobo 14; emit zzz bobo 2; mood mama surprised; put moon 60 60 40 m; think mama clock; mood bobo sleep; mood bobo tired; shake bobo',
      snack_bed: 'walk bobo 250; emit cookie bobo 5; put germ 290 160 44 g; shake g; mood bobo pain; mood mama surprised',
    },
  },
  // ── 過馬路 ──
  'crossing.red_light': {
    set: 'street', cast: 'bobo 190; mama 140',
    open: 'put redlight 292 170 74 l; &put car -60 258 92 c; to c 420 258 1700; sfx whoosh; look bobo l',
    pics: { wait: 'mama bobo redlight', run: 'bobo steps', play: 'bobo ball' },
    then: {
      wait: 'mood mama happy; look bobo mama; walk bobo 180 300; to c -60 258 10; to c 420 258 1600; swap l greenlight; sfx found; &to mama 190 296 1600; to bobo 255 296 1600; hearts bobo',
      run: 'to bobo 205 222 200; mood mama scared; put stop 200 100 64; to mama 176 224 250; sfx startle; mood bobo scared; to c -60 258 10; to c 420 258 1300; shake bobo',
      play: 'put ball 215 210 32 k; to k 235 258 500; mood mama scared; put stop 200 100 64; to c -60 258 10; to c 420 258 1200; sfx startle; mood bobo scared',
    },
  },
  'crossing.green_turning_car': {
    set: 'street', cast: 'bobo 190; mama 140',
    open: 'put greenlight 292 170 74 l; put car -60 258 92 c; to c 100 258 900; sfx whoosh; shake c; mood bobo surprised; look bobo c',
    pics: { wait_adult: 'mama bobo car', run: 'bobo steps greenlight', alone: 'bobo steps' },
    then: {
      wait_adult: 'look bobo mama; mood mama happy; to c 430 258 1700; look bobo 0; wait 400; &to mama 190 296 1600; to bobo 255 296 1600; mood bobo happy; hearts mama',
      run: 'to bobo 205 222 200; put stop 200 100 64; mood mama scared; to mama 176 224 250; sfx startle; mood bobo scared; to c 430 258 900; shake bobo',
      alone: 'walk bobo 225; put stop 200 100 64; mood mama scared; to mama 190 224 350; sfx startle; mood bobo surprised; to c 430 258 1100',
    },
  },
  'crossing.hold_hands': {
    set: 'street', cast: 'bobo 200; mama 130',
    open: 'put greenlight 292 170 74 l; put hand 168 176 34 h; look mama bobo; look bobo mama',
    pics: { hold: 'mama:happy bobo:happy', run_ahead: 'bobo steps', phone: 'bobo phone' },
    then: {
      hold: 'del h; walk bobo 180; mood mama happy; hearts mama; &to mama 190 296 1900; to bobo 252 296 1900; mood bobo happy',
      run_ahead: 'walk bobo 262 500; mood mama scared; put stop 210 90 60; walk mama 215 400; sfx startle; mood bobo surprised; look bobo mama',
      phone: 'put phone 224 182 38 p; hold p bobo; walk bobo 235 1200; put bang 250 120 50; sfx startle; mood mama scared; walk mama 190 400; mood bobo surprised',
    },
  },
  // ── 公車 ──
  'bus.exit_first': {
    set: 'stop', cast: 'bobo 112; mama 48',
    open: 'put bus 480 170 230 b; to b 240 170 1500; sfx whoosh; add auntie 280 calm; add kiki 310 calm; walk auntie 230 500; look bobo auntie',
    pics: { wait_exit: 'mama bobo clock', push_in: 'bobo bang auntie:angry', door: 'bobo stop' },
    then: {
      wait_exit: 'mood mama happy; walk auntie 380 1300; walk kiki 400 900; &walk mama 170; walk bobo 250; mood bobo happy; hop bobo; hearts bobo',
      push_in: 'walk bobo 195 350; put bang 215 160 56; sfx startle; mood auntie scared; shake auntie; mood kiki surprised; mood bobo surprised; put bang 262 160 46 x; tilt auntie 24; tilt auntie 0; mood auntie pain',
      door: 'walk bobo 170; mood auntie surprised; walk auntie 215 300; shake auntie; mood kiki tired; emit sweat auntie 3; mood mama surprised',
    },
  },
  'bus.give_seat': {
    set: 'businside', cast: 'bobo 70; mimi 125; grandma 400',
    open: 'to bobo 66 214 10; to mimi 138 214 10; walk grandma 250; shake grandma; mood grandma tired; look bobo grandma',
    pics: { offer: 'bobo:happy grandma bench', sleep: 'bobo:sleep zzz', bag: 'backpack bench' },
    then: {
      offer: 'to bobo 190 262 600; say bobo 奶奶請坐！; mood grandma happy; to grandma 62 222 1200; hearts grandma; hop bobo',
      sleep: 'mood bobo sleep; emit zzz bobo 3; look mimi bobo; mood grandma tired; shake grandma; emit sweat grandma 3; tilt grandma 12; tilt grandma -10; tilt grandma 0; mood grandma pain',
      bag: 'put backpack 180 196 48 k; mood grandma sad; look grandma k; shake grandma; mood mimi surprised; tilt grandma 12; tilt grandma -10; tilt grandma 0; emit sweat grandma 3; mood grandma tired',
    },
  },
  // ── 商店 ──
  'store.pay': {
    set: 'store', cast: 'bobo 80; clerk 316; mimi 215',
    open: 'mood clerk happy; put snack 60 150 40 s; to s 100 190; hold s bobo; mood bobo happy',
    pics: { queue_pay: 'mimi bobo clerk', take: 'snack backpack', eat: 'bobo:happy snack' },
    then: {
      queue_pay: 'walk bobo 150; wait 400; to mimi 400 262 1200; walk bobo 235; put coin 256 176 36 c; to c 296 180; sfx found; say clerk 謝謝！; hearts clerk; mood bobo happy',
      take: 'put backpack 80 226 44 b; hold b bobo; del s; walk bobo 40; mood clerk surprised; put stop 180 90 56; look clerk bobo; mood bobo surprised',
      eat: 'hop bobo; emit cookie bobo 5; mood clerk surprised; mood mimi surprised; look mimi bobo; wait 400; mood clerk sad; put stop 200 90 56; look clerk bobo',
    },
  },
  'store.bag_question': {
    set: 'store', cast: 'bobo 200; mama 130; clerk 316',
    open: 'put paperbag 266 168 50 b; mood clerk happy; say clerk 需要袋子嗎？; look bobo clerk',
    pics: { no_thanks: 'bobo:happy hand', ignore: 'bobo steps', shout: 'bobo:angry shout' },
    then: {
      no_thanks: 'mood bobo happy; say bobo 不用，謝謝！; hop clerk; del b; hearts clerk; mood mama happy',
      ignore: 'look bobo 0; walk bobo 60; mood clerk surprised; wait 400; mood clerk sad; look mama bobo',
      shout: 'mood bobo angry; sfx startle; emit bang bobo 4; shake clerk; mood clerk scared; mood mama surprised; emit sweat clerk 3; mood clerk sad',
    },
  },
  'store.change_thanks': {
    set: 'store', cast: 'bobo 205; clerk 316',
    open: 'mood clerk happy; put coin 290 170 38 c; to c 240 190; put snack 290 160 36 s; to s 226 200; look bobo clerk',
    pics: { thanks: 'bobo:happy heart', grab_go: 'bobo steps snack', drop: 'coin steps' },
    then: {
      thanks: 'hold s bobo; del c; mood bobo happy; say bobo 謝謝！; hop clerk; hearts clerk',
      grab_go: 'hold s bobo; del c; walk bobo 30 700; mood clerk surprised; wait 400; mood clerk sad; think clerk bobo',
      drop: 'to c 190 244 400; sfx pop; shake c; mood clerk surprised; look clerk c; wait 300; mood clerk sad; to c 60 246 700; walk clerk 280 500; emit sweat clerk 2',
    },
  },
  // ── 幼兒園 ──
  'kindergarten.wash_before_meal': {
    set: 'class', cast: 'bobo 90; teacher 300',
    open: 'put desk 190 f 90; put bowl 190 186 44 w; put germ 60 206 26 g1; put germ 122 200 24 g2; shake g1; shake g2; mood bobo surprised',
    pics: { wash: 'sink soap', eat: 'bobo bowl germ', wipe: 'tshirt germ' },
    then: {
      wash: 'put sink 40 f 70; walk bobo 84; emit suds bobo 8; sfx pop; del g1; del g2; mood bobo happy; hop bobo; walk bobo 130; emit bowl bobo 1; hearts teacher; mood teacher happy',
      eat: 'walk bobo 140; to g1 130 190 400; to g2 145 180 400; hop bobo; mood bobo pain; shake bobo; mood teacher surprised',
      wipe: 'shake bobo; to g1 80 226 300; to g2 102 226 300; shake g1; mood teacher surprised; mood bobo surprised; look bobo g1',
    },
  },
  'kindergarten.toilet': {
    set: 'bath', cast: 'bobo 150; teacher 40',
    open: 'put toilet 230 f 80 t; put sink 312 f 70 s; look bobo 230; wait 300; look bobo 312',
    pics: { flush_wash: 'toilet soap', leave: 'bobo steps', play_water: 'sink splash' },
    then: {
      flush_wash: 'shake t; sfx whoosh; emit drop t 3; walk bobo 280; emit suds bobo 7; mood bobo happy; hop bobo; mood teacher happy; hearts bobo',
      leave: 'walk bobo 90; put germ 110 180 26 g; hold g bobo; mood teacher surprised; look teacher t; shake g; mood bobo surprised; put germ 60 150 26 a; put germ 150 150 26 b; shake a; shake b',
      play_water: 'walk bobo 275; emit sweat s 10; sfx whoosh; put puddle 260 f 70; mood teacher surprised; mood bobo surprised; walk bobo 250 400; tilt bobo 40; sfx startle; mood bobo pain; emit star bobo 4; tilt bobo 0',
    },
  },
  'kindergarten.friend_crying': {
    set: 'class', cast: 'bobo 80; mimi 290 cry; kiki 160',
    open: 'sfx cry; look bobo mimi; look kiki mimi; zoom mimi 1.5; wait 900; wide',
    pics: { comfort: 'bobo mimi:sad heart', laugh: 'laugh', ignore: 'bobo steps' },
    then: {
      comfort: 'walk bobo 225; say bobo 你還好嗎？; put tissue 256 190 40 t; mood mimi sad; wait 500; mood mimi happy; hearts mimi',
      laugh: 'mood bobo happy; sfx laugh; emit laugh bobo 2; mood mimi cry; sfx cry; zoom mimi 1.5; wait 800; wide; mood bobo surprised',
      ignore: 'look bobo 0; walk bobo 20; sfx cry; zoom mimi 1.5; wait 900; wide',
    },
  },
  'kindergarten.winter_cough': {
    set: 'class', cast: 'bobo 120; mimi 230',
    open: 'mood bobo pain; shake bobo; put germ 150 180 22 g; shake g; look mimi bobo',
    pics: { mask: 'bobo mask', cough_at: 'bobo:pain germ mimi:scared', hand: 'hand germ toybear' },
    then: {
      mask: 'put mask 120 216 46 m; hold m bobo; del g; mood bobo calm; shake bobo; mood mimi happy; hop mimi; hearts mimi',
      cough_at: 'shake bobo; emit germ bobo 6; to g 226 190 400; mood mimi scared; shake mimi; mood bobo surprised',
      hand: 'shake bobo; put toybear 180 f 50 y; to g 180 216 500; walk mimi 212; to g 214 190 400; mood mimi pain; mood bobo surprised',
    },
  },
  'kindergarten.need_toilet': {
    set: 'class', cast: 'bobo 120; teacher 300',
    open: 'put blocks 70 f 50; mood bobo pain; shake bobo; think bobo toilet; look teacher bobo',
    pics: { go_now: 'bobo teacher toilet', hold: 'bobo:pain blocks', hide: 'bobo:sad desk' },
    then: {
      go_now: 'walk bobo 235; say bobo 老師，我想上廁所！; mood teacher happy; walk bobo 400 700; wait 500; walk bobo 235 700; mood bobo happy; hearts teacher',
      hold: 'look bobo 70; shake bobo; shake bobo; mood bobo sad; emit sweat bobo 4; walk teacher 190; put pants 150 200 40; mood teacher calm; look teacher bobo',
      hide: 'put desk 60 f 90; walk bobo 50; mood bobo sad; shake bobo; walk teacher 150; look teacher bobo; put pants 110 190 40',
    },
  },
  'kindergarten.earthquake': {
    set: 'class', cast: 'bobo 110; teacher 300; mimi 60',
    open: 'put desk 200 f 120 d; quake; mood bobo scared; mood mimi scared; mood teacher surprised; quake',
    pics: { duck_cover: 'desk bobo', run_out: 'bobo steps', stand_cry: 'sash bobo:scared' },
    then: {
      duck_cover: 'size bobo 0.55; &walk mimi 170 500; walk bobo 205 500; size mimi 0.5; quake; wait 300; mood bobo calm; mood mimi calm; mood teacher happy; hearts bobo',
      run_out: 'walk bobo 170 300; quake; put blocks 200 60 34 k; to k 190 236 400; sfx startle; mood bobo scared; walk teacher 230 400; mood teacher scared',
      stand_cry: 'walk bobo 280; quake; emit bang bobo 3; mood bobo cry; mood teacher scared; look teacher bobo; walk teacher 235 400',
    },
  },
  // ── 公園 ──
  'park.slide_queue': {
    set: 'park', cast: 'bobo 50; mimi 170; kiki 120',
    open: 'put slide 270 f 130 s; look mimi s; look kiki s; look bobo s; think bobo slide',
    pics: { queue: 'mimi kiki bobo:happy', cut: 'bobo bang mimi:angry', push: 'bobo hand mimi:scared' },
    then: {
      queue: 'walk bobo 75; to mimi 240 150 700; to mimi 335 252 500; &walk mimi 40 1500; walk kiki 170; walk bobo 125; to kiki 240 150 600; to kiki 330 252 500; &walk kiki 100 1500; walk bobo 190; to bobo 240 150 600; mood bobo happy; to bobo 300 252 500; hop bobo 2; hearts bobo',
      cut: 'to bobo 205 254 600; mood mimi angry; mood kiki sad; sfx grumble; shake mimi; look bobo mimi; mood bobo surprised; mood kiki cry; think mimi slide',
      push: 'walk bobo 85; shake kiki; tilt kiki 40; mood kiki cry; sfx cry; mood mimi surprised; mood bobo surprised; tilt kiki 0',
    },
  },
  'park.bump_sorry': {
    set: 'park', cast: 'bobo 80; mimi 210',
    open: 'walk bobo 172 400; put bang 192 170 50 x; sfx startle; tilt mimi 60; mood mimi cry; del x; mood bobo surprised; walk bobo 140 300',
    pics: { sorry: 'bobo:sad hand mimi:sad', ignore: 'bobo steps', laugh: 'laugh' },
    then: {
      sorry: 'walk bobo 160; mood bobo sad; say bobo 對不起！; tilt mimi 0; mood mimi calm; put bandage 210 240 30; wait 300; mood mimi happy; mood bobo happy; hearts mimi',
      ignore: 'look bobo 0; walk bobo 30; sfx cry; zoom mimi 1.4; wait 900; wide',
      laugh: 'mood bobo happy; sfx laugh; emit laugh bobo 2; sfx cry; mood mimi cry; zoom mimi 1.4; wait 800; wide',
    },
  },
  'park.litter': {
    set: 'park', cast: 'bobo 110',
    open: 'put bin 290 f 76 b; put wrapper 140 200 36 w; hold w bobo; look bobo w',
    pics: { bin: 'wrapper bin', ground: 'wrapper steps', bush: 'wrapper leaf' },
    then: {
      bin: 'walk bobo 230; drop w; to w 290 160 400; to w 290 190 250; del w; sfx found; hop bobo 2; mood bobo happy; emit tulip b 3',
      ground: 'drop w; to w 150 244 400; sfx pop; emit wrapper bobo 4; mood bobo surprised; look bobo w; wait 500; put wrapper 60 f 34 x; put wrapper 210 f 34 y; put wrapper 250 f 30 z; put germ 200 180 26 g; shake g; mood bobo sad',
      bush: 'put bush 60 f 90 h; walk bobo 90; drop w; to w 60 226 400; shake h; emit wrapper h 3; mood bobo surprised; put wrapper 130 f 34 x; put wrapper 200 f 34 y; put germ 160 180 26 g; shake g; mood bobo sad',
    },
  },
  'park.spring_flowers': {
    set: 'park', cast: 'bobo 80; mimi 320',
    open: 'put tulip 170 f 60 a; put tulip 210 f 66 b; put tulip 250 f 58 c; mood bobo happy; look bobo a',
    pics: { look: 'eye tulip', pick: 'hand tulip', stomp: 'steps tulip' },
    then: {
      look: 'walk bobo 130; look bobo a; emit heart bobo 4; shake a; shake b; walk mimi 290; mood mimi happy; hop mimi; hearts bobo',
      pick: 'walk bobo 140; hold a bobo; sfx droop; tilt a 90; mood mimi sad; look mimi a; mood bobo surprised; to a 110 238 400; swap a leaf; mood mimi cry',
      stomp: 'walk bobo 210; tilt a 80; tilt b 80; tilt c 80; sfx droop; mood mimi cry; mood bobo surprised',
    },
  },
  'park.spring_bugs': {
    set: 'park', cast: 'bobo 120',
    open: 'put butterfly 380 90 46 f; to f 250 130 900; to f 190 170 700; look bobo f; mood bobo surprised',
    pics: { watch: 'eye butterfly', grab: 'hand butterfly', chase: 'bobo steps butterfly' },
    then: {
      watch: 'mood bobo calm; look bobo f; to f 120 130 900; mood bobo happy; hearts bobo; to f 200 90 700',
      grab: 'put hand 150 180 40 h; to h 186 172 300; sfx startle; to f 400 40 600; del h; mood bobo sad; look bobo 360; think bobo butterfly',
      chase: 'to f 300 100 500; walk bobo 260 600; to f 400 40 500; sfx whoosh; mood bobo sad; emit sweat bobo 3',
    },
  },
  'park.summer_sun': {
    set: 'park', cast: 'bobo 120; mama 50',
    open: 'put sun 290 70 80 s; shake s; emit sweat bobo 2; look bobo s',
    pics: { hat: 'bobo:happy hat sunscreen', nothing: 'bobo sun', coat: 'coat sun' },
    then: {
      hat: 'put hat 120 160 62 h; hold h bobo; put sunscreen 90 190 36 c; shake c; del c; mood bobo happy; walk bobo 240; hop bobo 2; hearts mama; mood mama happy',
      nothing: 'walk bobo 240; emit sweat bobo 7; mood bobo tired; tilt bobo 12; mood mama surprised; look mama bobo; shake s; tilt bobo 30; emit star bobo 4; mood bobo pain; tilt bobo 0',
      coat: 'put coat 120 212 60 c; hold c bobo; walk bobo 230; emit sweat bobo 9; mood bobo tired; tilt bobo 14; mood mama surprised; shake s; tilt bobo 30; emit star bobo 4; mood bobo pain; tilt bobo 0',
    },
  },
  'park.summer_water': {
    set: 'park', cast: 'bobo 150; mimi 260',
    open: 'hop bobo 3; hop mimi 2; emit sweat bobo 6; mood bobo tired; think bobo water',
    pics: { water: 'bobo:happy water', soda: 'soda', keep: 'bobo:tired steps' },
    then: {
      water: 'put bench 80 f 80; walk bobo 90; put water 122 196 38 w; hold w bobo; emit drop bobo 3; mood bobo happy; walk mimi 170; hop mimi; hearts bobo',
      soda: 'put soda 184 196 40 a; hold a bobo; emit soda bobo 3; mood bobo pain; shake bobo; mood mimi surprised; look mimi bobo; emit bubble bobo 5; emit bang bobo 3; tilt bobo 18; mood bobo tired; tilt bobo 0',
      keep: 'walk bobo 300 500; walk bobo 60 500; emit sweat bobo 8; mood bobo tired; tilt bobo 16; mood mimi surprised; look mimi bobo',
    },
  },
  'park.summer_pond': {
    set: 'pond', cast: 'bobo 110; papa 40',
    open: 'emit sweat bobo 2; look bobo 270; think bobo splash; shake bobo',
    pics: { ask_adult: 'papa bobo:happy', jump: 'bobo splash', lean: 'bobo hand puddle' },
    then: {
      ask_adult: 'look bobo papa; say bobo 爸爸，可以玩水嗎？; mood papa happy; hop papa; &walk papa 130; walk bobo 180; emit drop bobo 6; mood bobo happy; hearts papa',
      jump: 'walk bobo 150 400; mood papa scared; put stop 180 90 64; walk papa 115 350; sfx startle; mood bobo surprised; look bobo papa',
      lean: 'walk bobo 155; tilt bobo 24; mood papa scared; put stop 180 90 64; walk papa 120 350; sfx startle; tilt bobo 0; mood bobo surprised',
    },
  },
  'park.angry': {
    set: 'park', cast: 'bobo 120; kiki 230',
    open: 'put ball 150 210 34 b; walk kiki 178 400; hold b kiki; walk kiki 260 400; mood kiki happy; mood bobo angry; sfx grumble',
    pics: { breathe_talk: 'bobo:calm talk', push: 'bobo:angry hand', throw: 'bobo:angry shout bang' },
    then: {
      breathe_talk: 'mood bobo calm; emit bubble bobo 5; wait 600; say bobo 我很生氣，請還給我。; mood kiki sad; walk kiki 190; hold b bobo; mood bobo happy; mood kiki happy; hearts bobo',
      push: 'walk bobo 220 350; put bang 238 160 50; tilt kiki 50; mood kiki cry; sfx cry; mood bobo surprised; tilt kiki 0; emit star kiki 4; emit drop kiki 2',
      throw: 'emit bang bobo 5; sfx startle; shake bobo; mood kiki scared; shake kiki; walk kiki 330',
    },
  },
  // ── 朋友家 ──
  'friend.excuse_me': {
    set: 'friend', cast: 'bobo 330; auntie 200; mimi 110',
    open: 'mood auntie happy; walk bobo 280; look bobo auntie; hop mimi; mood mimi happy; put hand 236 176 32 h',
    pics: { excuse_me: 'bobo:happy shoes', run_in: 'bobo steps', open_fridge: 'bobo fridge' },
    then: {
      excuse_me: 'del h; mood bobo happy; say bobo 阿姨好，打擾了！; put shoes 316 f 34; hop auntie; hearts auntie; walk bobo 160; hop mimi 2',
      run_in: 'del h; walk bobo 50 600; emit steps bobo 5; mood auntie surprised; mood mimi surprised; look auntie bobo; put steps 210 250 26 a; put steps 160 254 26 b; put steps 110 250 26 c; look auntie a; mood auntie sad',
      open_fridge: 'del h; put fridge 44 f 110 f; walk bobo 90 600; shake f; mood auntie surprised; look auntie bobo; mood mimi surprised',
    },
  },
  'friend.snack_thanks': {
    set: 'friend', cast: 'bobo 70; mimi 130; auntie 330',
    open: 'put table 210 f 100; put cookie 226 180 38 c; hold c auntie; walk auntie 285; drop c; to c 195 190; put juice 226 188 38 j; mood auntie happy; look bobo c',
    pics: { thanks: 'bobo:happy cookie heart', grab_all: 'cookie juice bobo', yuck: 'bobo:angry cookie' },
    then: {
      thanks: 'say bobo 謝謝阿姨！; mood bobo happy; mood mimi happy; hop auntie; emit cookie bobo 3; hearts auntie',
      grab_all: 'walk bobo 165 400; hold c bobo; hold j bobo; walk bobo 40; mood mimi sad; mood auntie surprised; look mimi bobo; think mimi cookie; mood mimi cry',
      yuck: 'mood bobo angry; shake bobo; sfx grumble; mood auntie sad; look auntie c; mood mimi surprised; think auntie cookie; emit drop auntie 2',
    },
  },
  'friend.tidy_toys': {
    set: 'friend', cast: 'bobo 80; mimi 270',
    open: 'put toybox 180 f 70 k; put toycar 40 f 36 a; put toybear 130 f 38 b; put blocks 320 f 38 c; mood mimi tired; look mimi c',
    pics: { tidy_together: 'bobo mimi toybox', leave_mess: 'bobo tv', take_home: 'toybear backpack' },
    then: {
      tidy_together: '&to a 180 214; to c 180 214; del a; del c; sfx pop; to b 180 210; del b; sfx found; shake k; mood bobo happy; mood mimi happy; hop mimi 2; hop bobo 2; hearts mimi',
      leave_mess: 'put tv 24 180 50; walk bobo 60; look bobo 0; mood mimi sad; look mimi c; emit sweat mimi 3; walk mimi 160 500; tilt mimi 40; sfx startle; emit star mimi 4; mood mimi cry; tilt mimi 0',
      take_home: 'walk bobo 110; put backpack 82 226 44 p; hold p bobo; to b 84 210; del b; mood mimi sad; look mimi bobo; mood bobo surprised',
    },
  },
  'friend.goodbye': {
    set: 'friend', cast: 'bobo 230; mimi 110; auntie 50',
    open: 'mood mimi happy; mood auntie happy; hop mimi; look bobo mimi; think bobo house',
    pics: { see_you: 'bobo:happy hand', just_leave: 'bobo steps', wont_go: 'bobo:cry stop' },
    then: {
      see_you: 'mood bobo happy; say bobo 謝謝阿姨，掰掰！; hop auntie; hop mimi 2; hearts mimi; walk bobo 300',
      just_leave: 'walk bobo 400 900; mood mimi sad; mood auntie surprised; wait 500; think mimi bobo; mood mimi cry',
      wont_go: 'tilt bobo 80; mood bobo cry; sfx cry; mood mimi surprised; mood auntie surprised; wait 500; tilt bobo 0',
    },
  },
  // ── 奶奶家 ──
  'grandma.greet': {
    set: 'grandma', cast: 'bobo 330; grandma 120',
    open: 'walk bobo 280; mood grandma happy; hop grandma; look grandma bobo; look bobo grandma',
    pics: { greet_shoes: 'bobo:happy shoes', run_in: 'bobo steps', silent: 'bobo tv' },
    then: {
      greet_shoes: 'mood bobo happy; say bobo 奶奶好！; put shoes 316 f 34; walk bobo 190; hearts grandma; hop grandma 2',
      run_in: 'walk bobo 40 700; emit steps bobo 5; mood grandma surprised; look grandma bobo; put steps 250 252 26 a; put steps 190 256 26 b; put steps 90 252 26 c; look grandma a; mood grandma sad',
      silent: 'put tv 40 180 56; walk bobo 70 900; look bobo 40; mood grandma sad; look grandma bobo; wait 400',
    },
  },
  'grandma.candy_thanks': {
    set: 'grandma', cast: 'bobo 110; grandma 240',
    open: 'mood grandma happy; put candy 212 190 36 c; to c 176 196; look bobo c; mood bobo surprised',
    pics: { thanks: 'bobo:happy candy heart', grab: 'hand candy', more: 'candy candy bobo' },
    then: {
      thanks: 'hold c bobo; mood bobo happy; say bobo 謝謝奶奶！; hop grandma 2; hearts grandma',
      grab: 'walk bobo 145 200; hold c bobo; sfx whoosh; walk bobo 60 400; mood grandma surprised; shake grandma; mood grandma sad; think grandma candy',
      more: 'hop bobo 3; emit candy bobo 4; sfx grumble; mood grandma sad; look grandma bobo; wait 400; think grandma bobo; emit drop grandma 2',
    },
  },
  'grandma.summer_zongzi': {
    set: 'grandma', cast: 'bobo 100; grandma 260',
    open: 'mood grandma happy; put zongzi 232 190 48 z; to z 180 196; emit sweat grandma 2; look bobo z',
    pics: { thanks: 'bobo:happy zongzi heart', yuck: 'bobo:angry zongzi', throw: 'zongzi bin' },
    then: {
      thanks: 'hold z bobo; mood bobo happy; say bobo 謝謝奶奶，辛苦了！; hearts grandma; hop grandma 2; emit zongzi bobo 1',
      yuck: 'mood bobo angry; shake bobo; mood grandma sad; look grandma z; sfx droop; wait 400; think grandma zongzi; emit sweat grandma 3',
      throw: 'put bin 40 f 60 b; to z 40 170 500; to z 40 220 200; del z; mood grandma cry; sfx droop; mood bobo surprised; look bobo grandma',
    },
  },
  'grandma.autumn_bbq': {
    set: 'yard', cast: 'bobo 120; papa 310',
    open: 'put grill 225 f 90 g; put flame 225 186 34 f; shake f; emit flame g 2; look bobo g; mood papa happy',
    pics: { wait: 'bobo:happy papa clock', touch: 'hand grill', run: 'bobo steps grill' },
    then: {
      wait: 'walk bobo 70; look bobo papa; wait 500; put chicken 226 180 40 c; to c 110 196 900; hold c bobo; mood bobo happy; hop papa; hearts bobo',
      touch: 'walk bobo 155; put stop 180 90 64; mood papa scared; sfx startle; shake f; walk bobo 90 300; mood bobo scared',
      run: 'walk bobo 170 300; put stop 180 90 64; mood papa scared; sfx startle; shake f; walk bobo 80 400; mood bobo scared',
    },
  },
  'grandma.autumn_mooncake': {
    set: 'grandma', cast: 'bobo 90; grandma 200; mama 300',
    open: 'mood grandma happy; put mooncake 176 190 44 c; to c 134 196; look bobo c',
    pics: { share: 'mooncake grandma bobo:happy', all_mine: 'bobo mooncake mooncake', hide: 'mooncake backpack' },
    then: {
      share: 'say bobo 謝謝！大家一起吃。; put mooncake 134 196 30 d; to d 176 196; put mooncake 134 196 30 e; to e 274 196; mood bobo happy; mood mama happy; hop grandma; hop mama; hearts grandma',
      all_mine: 'hold c bobo; emit mooncake bobo 4; mood mama sad; mood grandma surprised; look mama bobo; look grandma bobo; mood bobo surprised; think mama mooncake; think grandma mooncake; mood grandma sad',
      hide: 'put backpack 60 226 46 p; to c 60 220; del c; mood grandma surprised; mood mama sad; look bobo grandma; mood bobo surprised; think mama mooncake; think grandma mooncake; mood grandma sad',
    },
  },
  'grandma.winter_red_envelope': {
    set: 'grandma', cast: 'bobo 110; grandma 240',
    open: 'mood grandma happy; put redenvelope 212 186 44 r; to r 170 194; look bobo r; emit spark bobo 3',
    pics: { thanks: 'bobo:happy redenvelope heart', open: 'redenvelope coin', ask_more: 'redenvelope redenvelope bobo' },
    then: {
      thanks: 'hold r bobo; mood bobo happy; say bobo 謝謝奶奶，新年快樂！; hop grandma 2; hearts grandma; emit star bobo 4',
      open: 'emit coin bobo 6; sfx found; mood grandma surprised; look grandma r; wait 300; mood grandma sad; to r 170 240 300; emit coin r 5; think grandma bobo',
      ask_more: 'hop bobo 3; emit redenvelope bobo 3; mood grandma surprised; wait 300; mood grandma sad; think grandma bobo; emit drop grandma 2',
    },
  },
  'grandma.winter_reunion_dinner': {
    set: 'grandma', cast: 'bobo 60; papa 310; grandma 250',
    open: 'put table 160 f 130 t; put bowl 130 180 38 b; put chicken 170 176 42 c; put bowl 206 180 36 d; mood grandma happy; look bobo c',
    pics: { wait_elders: 'grandma:happy bobo clock', grab_first: 'hand chicken', stand: 'bobo chair' },
    then: {
      wait_elders: 'look bobo grandma; wait 500; to c 226 184 500; mood grandma happy; hop grandma; mood bobo happy; emit bowl bobo 2; hop papa; hearts grandma',
      grab_first: 'walk bobo 85 200; hold c bobo; sfx whoosh; mood grandma surprised; mood papa surprised; look papa bobo; mood bobo surprised; shake t; to b 110 244 300; to d 214 244 300; sfx startle; emit bang t 4; mood grandma sad',
      stand: 'put chair 64 f 60; to bobo 64 218 300; shake bobo; tilt bobo 18; mood grandma scared; mood papa scared; sfx startle; tilt bobo 0; to c 170 244 300; emit bang c 4; mood papa surprised',
    },
  },
  // ── 餐廳 ──
  'restaurant.wait_seat': {
    set: 'restaurant', cast: 'bobo 60; mama 110; clerk 310',
    open: 'put waitsign 170 f 84 s; look bobo s; mood clerk happy; think bobo bowl',
    pics: { wait_host: 'waitsign mama bobo', run_in: 'bobo steps', play_door: 'bobo ball' },
    then: {
      wait_host: 'wait 500; walk clerk 220; say clerk 請跟我來！; mood bobo happy; walk clerk 312; &walk mama 232; walk bobo 155; hearts clerk',
      run_in: 'walk bobo 270 700; mood clerk surprised; shake s; mood mama surprised; look clerk bobo; mood bobo surprised',
      play_door: 'walk bobo 150 300; walk bobo 30 300; walk bobo 150 300; shake s; tilt s 30; sfx startle; mood mama surprised; mood clerk surprised',
    },
  },
  'restaurant.sit_properly': {
    set: 'restaurant', cast: 'bobo 80; mama 290; clerk 400',
    open: 'put chair 70 f 70 h; put table 180 f 120 t; walk clerk 330; put bowl 300 170 40 b; to b 160 182 600; walk clerk 420; look bobo b',
    pics: { sit_nicely: 'bobo:happy chair bowl', under_table: 'table bobo', stand_chair: 'chair bobo:scared' },
    then: {
      sit_nicely: 'to bobo 86 236 400; mood bobo happy; emit bowl bobo 2; mood mama happy; hearts mama',
      under_table: 'size bobo 0.5; walk bobo 175 500; shake t; mood mama surprised; look mama bobo; to b 160 240 300; sfx startle; emit bang t 4; to b 160 246 250; mood bobo pain',
      stand_chair: 'to bobo 72 212 300; shake bobo; tilt bobo 22; mood bobo scared; mood mama scared; walk mama 240 300; sfx startle; tilt bobo 0',
    },
  },
  'restaurant.quiet_voice': {
    set: 'restaurant', cast: 'bobo 70; mama 230; auntie 330',
    open: 'put table 150 f 110; put bowl 150 182 38 b; mood bobo happy; think bobo star; look bobo mama',
    pics: { soft_voice: 'quiet bobo:happy', shout: 'shout', bang_bowl: 'spoon bowl bang' },
    then: {
      soft_voice: 'look bobo mama; emit note bobo 2; sfx soft; mood mama happy; hop mama; mood auntie happy; hearts mama',
      shout: 'emit bang bobo 6; sfx startle; mood auntie scared; shake auntie; mood mama surprised; look auntie bobo; mood bobo surprised; put bang 330 90 46 x; mood auntie pain; emit sweat auntie 3',
      bang_bowl: 'put spoon 118 176 38 s; shake s; sfx drum; shake b; emit bang b 5; mood auntie pain; shake auntie; mood mama surprised',
    },
  },
  'restaurant.wait_parents': {
    set: 'restaurant', cast: 'bobo 60; mama 230; papa 310',
    open: 'put table 150 f 110; put plate 120 184 36 a; put bowl 180 180 36 b; emit bowl mama 1; look bobo a; mood bobo happy',
    pics: { wait_family: 'bobo:happy chair clock', leave_alone: 'bobo steps', run_around: 'bobo steps bang' },
    then: {
      wait_family: 'put book 90 196 40 k; hold k bobo; look bobo k; emit bowl mama 2; wait 500; mood mama happy; mood papa happy; hop papa; hearts bobo',
      leave_alone: 'walk bobo -40 800; mood mama scared; mood papa scared; look mama 0; sfx startle; wait 500',
      run_around: 'add clerk -30 calm; walk bobo 30 300; walk clerk 60 500; put bang 50 150 54; sfx startle; mood clerk scared; mood bobo scared; mood mama surprised',
    },
  },
  'restaurant.lost': {
    set: 'mall', cast: 'bobo 120; mama 200; clerk 300',
    open: 'look bobo 60; mood bobo happy; emit star bobo 2; walk mama 420 900; look bobo 200; mood bobo surprised; wait 300; mood bobo scared; think bobo mama',
    pics: { ask_staff: 'bobo clerk', go_with_stranger: 'bobo stranger', run_cry: 'bobo:cry steps' },
    then: {
      ask_staff: 'look bobo clerk; say bobo 請幫我找媽媽！; mood clerk happy; walk clerk 260; think clerk mama; walk mama 48 900; mood mama happy; mood bobo happy; hearts mama',
      go_with_stranger: 'add stranger -40 calm; walk stranger 50; look bobo stranger; put stop 180 90 64; sfx startle; mood clerk scared; walk clerk 190 500; mood bobo scared',
      run_cry: 'mood bobo cry; sfx cry; walk bobo 30 500; walk bobo 200 600; walk bobo 60 500; think bobo mama; mood clerk surprised; look clerk bobo',
    },
  },
  // ── 說出需要：太吵、計畫改變、不想被碰 ──
  'store.too_loud': {
    set: 'mall', cast: 'bobo 150; mama 92; clerk 316 happy; mimi 246 happy',
    open: 'emit note clerk 4; hop mimi 2; emit shout clerk 3; look bobo clerk; mood bobo pain; shake bobo',
    pics: { say: 'bobo:sad talk mama', leave: 'bobo mama steps', run: 'bobo:scared steps' },
    then: {
      say: 'look bobo mama; say bobo 太吵了，我不舒服。; look mama bobo; mood mama happy; say mama 謝謝你告訴我。; &walk mama 34 900; walk bobo 88 900; wait 300; mood bobo calm; hearts mama',
      leave: 'walk bobo 124 300; look mama bobo; mood mama happy; hearts mama; &walk mama -50 1500; walk bobo -10 1500; wait 300',
      run: 'mood bobo scared; walk bobo 214 350; put stop 200 90 60; mood mama scared; sfx startle; walk mama 170 400; look bobo mama; mood bobo surprised',
    },
  },
  'home.plan_change': {
    set: 'living', cast: 'bobo 130; mama 290',
    open: 'mood bobo happy; think bobo slide; hop bobo; put umbrella 226 f 58 u; sfx rain; think mama umbrella; look bobo mama; mood bobo sad; think bobo sweat',
    pics: { sad: 'bobo:sad talk mama', other: 'bobo:happy blocks', throw: 'bobo:angry toycar' },
    then: {
      sad: 'del u; say bobo 我好失望。; look mama bobo; mood mama calm; walk mama 190 900; hearts mama; say mama 我陪你。; mood bobo calm',
      other: 'del u; think bobo blocks; mood bobo calm; put blocks 78 f 56 k; look bobo k; walk mama 200 900; mood mama happy; mood bobo happy; hop bobo 2; emit star k 4',
      throw: 'mood bobo angry; put toycar 160 f 44 k; to k 230 150 320; sfx startle; emit bang k 3; to k 250 240 280; mood mama surprised; look mama bobo; mood bobo surprised',
    },
  },
  'friend.no_hug': {
    set: 'friend', cast: 'bobo 112; mama 42; auntie 304 happy',
    open: 'walk auntie 206 1100; look auntie bobo; think auntie heart; mood bobo scared; shake bobo',
    pics: { say: 'bobo talk stop', wave: 'bobo:happy hand', push: 'bobo:angry bang' },
    then: {
      say: 'say bobo 我不想抱抱。; mood auntie surprised; wait 300; walk auntie 236 600; mood auntie happy; say auntie 好，沒關係。; mood bobo calm; hop bobo; hearts auntie',
      wave: 'mood bobo calm; put hand 148 170 34 h; shake h; say bobo 你好！; del h; walk auntie 236 600; hop auntie; mood auntie happy; mood bobo happy; hearts auntie',
      push: 'mood bobo angry; walk bobo 160 250; emit bang auntie 4; sfx startle; walk auntie 262 300; mood auntie surprised; mood mama surprised; look mama bobo; walk bobo 100 400; mood bobo surprised',
    },
  },
  // ── 聽到、看到、想到別人（第四批）──
  'crossing.car_sound': {
    set: 'street', cast: 'bobo 120; mama 60',
    open: 'walk bobo 190 700; put car -60 258 92 c; sfx startle; to c 40 258 700; shake c; mood bobo surprised; look bobo c',
    pics: { stop: 'bobo stop car', hand: 'mama:happy bobo:happy', run: 'bobo steps car' },
    then: {
      stop: 'walk bobo 176 300; walk mama 116; look bobo c; mood mama happy; to c 430 258 1700; sfx whoosh; mood bobo calm; hearts mama',
      hand: 'walk mama 120 500; walk bobo 176 300; look mama bobo; mood mama happy; hearts mama; to c 430 258 1700; mood bobo happy',
      run: 'walk bobo 262 500; put stop 200 90 60; mood mama scared; sfx startle; walk mama 205 400; look bobo mama; mood bobo surprised; to c 430 258 1300',
    },
  },
  'crossing.ball_road': {
    set: 'street', cast: 'bobo 170; mama 100',
    open: 'put ball 205 214 32 b; mood bobo happy; to b 262 268 900; mood bobo surprised; look bobo b; put car -60 258 92 c; to c 60 258 700',
    pics: { tell: 'bobo talk ball', wait: 'mama bobo stop', chase: 'bobo steps ball' },
    then: {
      tell: 'walk bobo 160 300; say bobo 球跑走了，請幫我。; look mama bobo; mood mama happy; to c 430 258 1400; wait 200; to mama 236 262 900; hold b mama; to mama 100 222 1100; hold b bobo; mood bobo happy; hearts mama',
      wait: 'walk bobo 156; look bobo mama; mood mama happy; hearts mama; to c 430 258 1500; mood bobo calm',
      chase: 'to bobo 205 222 200; put stop 205 100 64; mood mama scared; to mama 172 224 250; sfx startle; mood bobo scared; to c 430 258 900; shake bobo',
    },
  },
  'kindergarten.name_called': {
    set: 'class', cast: 'bobo 90 happy; teacher 290',
    open: 'put blocks 138 f 50 k; hop bobo; look bobo k; look teacher bobo; emit shout teacher 3; hop teacher',
    pics: { look: 'bobo teacher:happy', answer: 'bobo:happy hand talk', ignore: 'bobo blocks' },
    then: {
      look: 'look bobo teacher; mood bobo surprised; mood teacher happy; hearts teacher; walk teacher 230; mood bobo happy',
      answer: 'look bobo teacher; say bobo 我在這裡！; mood teacher happy; hop teacher; hearts teacher; mood bobo happy',
      ignore: 'look bobo k; shake k; emit shout teacher 3; mood teacher surprised; walk teacher 210; mood teacher sad; look teacher bobo; mood bobo surprised',
    },
  },
  'kindergarten.time_up': {
    set: 'class', cast: 'bobo 100 happy; teacher 310',
    open: 'put toybox 226 f 64 x; put toycar 150 f 44 c; to c 180 240 400; to c 150 240 400; put clock 250 120 40 k; look teacher bobo; look bobo k; mood bobo sad',
    pics: { tidy: 'bobo:happy toybox', ask: 'bobo talk clock', hide: 'toycar backpack' },
    then: {
      tidy: 'walk bobo 136; to c 226 214 600; del c; sfx pop; shake x; mood teacher happy; mood bobo happy; hearts teacher',
      ask: 'look bobo teacher; say bobo 可以再玩一下嗎？; mood teacher happy; say teacher 好，再玩一分鐘。; mood bobo happy; to c 180 240 400; to c 150 240 400; hearts teacher',
      hide: 'hold c bobo; walk bobo 34 600; look bobo 0; mood teacher surprised; look teacher bobo; walk teacher 290 300; mood teacher sad; mood bobo surprised',
    },
  },
  'kindergarten.broke_it': {
    set: 'class', cast: 'bobo 70; kiki 220 happy; teacher 322',
    open: 'put blocks 164 f 50 k; hop kiki; walk bobo 124; tilt k 80; sfx startle; mood kiki cry; mood bobo surprised',
    pics: { sorry: 'bobo:sad blocks talk', tell: 'bobo teacher:happy', deny: 'bobo:angry stop' },
    then: {
      sorry: 'say bobo 對不起，我幫你。; mood kiki sad; tilt k 0; sfx pop; hop bobo; mood kiki happy; mood bobo happy; hearts kiki',
      tell: 'look bobo teacher; say bobo 老師，請幫我。; mood teacher happy; walk teacher 290; tilt k 0; sfx pop; mood kiki happy; mood bobo happy; hearts teacher',
      deny: 'look bobo 0; shake bobo; mood kiki angry; look kiki bobo; shake kiki; mood kiki cry; mood bobo surprised',
    },
  },
  'home.baby_sleep': {
    set: 'living', cast: 'baby 226 sleep; bobo 80',
    open: 'emit zzz baby 3; sfx snore; put drum 136 f 48 d; look bobo d; think bobo drum',
    pics: { quiet: 'bobo:happy book', wait: 'bobo clock drum', now: 'drum bang' },
    then: {
      quiet: 'del d; put book 140 f 44 k; look bobo k; mood bobo happy; emit zzz baby 3; hearts baby',
      wait: 'walk bobo 70; look bobo baby; put clock 180 110 40 c; wait 500; del c; mood baby happy; hop baby; sfx drum; shake d; hop bobo 2; hearts baby',
      now: 'walk bobo 106; sfx drum; shake d; emit bang d 4; mood baby cry; sfx cry; shake baby; mood bobo surprised',
    },
  },
  'home.mom_phone': {
    set: 'living', cast: 'bobo 100; mama 240',
    open: 'put phone 280 170 36 p; hold p mama; look mama 340; hop mama; look bobo mama; think bobo ball',
    pics: { wait: 'bobo clock mama', tap: 'hand mama', shout: 'bobo:angry shout' },
    then: {
      wait: 'walk bobo 86; put clock 160 110 40 c; wait 600; del c; del p; look mama bobo; mood mama happy; say mama 謝謝你等我。; hearts mama; mood bobo happy',
      tap: 'walk bobo 176; put hand 204 196 32 h; shake h; del h; look mama bobo; mood mama happy; wait 400; del p; hearts mama; mood bobo happy',
      shout: 'emit shout bobo 4; sfx startle; hop bobo 2; mood mama surprised; shake mama; look mama bobo; mood mama tired; mood bobo surprised',
    },
  },
  'home.thunder': {
    set: 'living', cast: 'bobo 140; mama 290',
    open: 'sfx rain; put bang 74 80 54 g; sfx drum; del g; mood bobo scared; shake bobo',
    pics: { say: 'bobo:scared talk mama', bear: 'bobo toybear', outside: 'bobo steps' },
    then: {
      say: 'look bobo mama; say bobo 我好害怕。; walk mama 206; say mama 我陪你。; hearts mama; mood bobo calm',
      bear: 'put toybear 100 f 46 k; hold k bobo; emit bubble bobo 4; mood bobo calm; walk mama 216; hearts mama',
      outside: 'walk bobo 216 500; put stop 180 90 56; mood mama scared; sfx startle; shake mama; mood bobo surprised; look bobo mama',
    },
  },
  'bus.hold_on': {
    set: 'businside', cast: 'bobo 200; mama 276',
    open: 'look bobo mama; sfx whoosh; tilt bobo 10; tilt bobo -8; tilt bobo 0; mood bobo surprised',
    pics: { hold: 'hand bobo', sit: 'bobo:happy bench', run: 'bobo steps bang' },
    then: {
      hold: 'walk bobo 226; put hand 244 176 30 h; mood mama happy; tilt bobo 5; tilt bobo 0; mood bobo happy; hearts mama',
      sit: 'to bobo 138 214 800; mood bobo happy; hop bobo; look mama bobo; mood mama happy; hearts bobo',
      run: 'mood bobo happy; walk bobo 90 400; walk bobo 210 400; tilt bobo 30; mood mama scared; walk mama 256 300; tilt bobo 0; sfx startle; mood bobo scared',
    },
  },
  'store.want_toy': {
    set: 'store', cast: 'bobo 116; mama 46; clerk 316 happy',
    open: 'put toybear 176 190 50 b; look bobo b; mood bobo happy; think bobo toybear; look mama bobo; shake mama; mood bobo sad',
    pics: { say: 'bobo:sad talk mama', bye: 'hand toybear', hide: 'toybear backpack' },
    then: {
      say: 'look bobo mama; say bobo 我好想要。; mood mama happy; walk mama 62; hearts mama; mood bobo calm',
      bye: 'look bobo b; put hand 146 180 30 h; shake h; say bobo 小熊再見！; del h; hop clerk; mood mama happy; hearts mama; mood bobo calm',
      hide: 'put backpack 86 226 44 p; hold p bobo; to b 88 210; del b; mood clerk surprised; look clerk bobo; put stop 200 90 56; mood mama surprised; mood bobo surprised',
    },
  },
  'friend.last_cookie': {
    set: 'friend', cast: 'bobo 90; mimi 270',
    open: 'put table 180 f 84 t; put cookie 180 186 40 c; look bobo c; look mimi c; think bobo cookie; think mimi cookie',
    pics: { half: 'bobo:happy cookie mimi:happy', ask: 'bobo talk cookie', eat: 'bobo cookie cookie' },
    then: {
      half: 'say bobo 一人一半！; del c; put cookie 160 186 28 a; put cookie 200 186 28 b; sfx pop; hold a bobo; hold b mimi; mood mimi happy; mood bobo happy; hearts mimi',
      ask: 'look bobo mimi; say bobo 你想吃嗎？; mood mimi happy; say mimi 我們一起吃！; hop mimi; hop bobo; mood bobo happy; hearts bobo',
      eat: 'walk bobo 116 200; hold c bobo; emit cookie bobo 4; del c; mood mimi surprised; mood mimi cry; look mimi bobo; mood bobo surprised',
    },
  },
  'grandma.tired': {
    set: 'grandma', cast: 'bobo 90; grandma 250 tired',
    open: 'emit zzz grandma 2; look bobo grandma; zoom grandma 1.5; wait 800; wide',
    pics: { ask: 'bobo talk grandma:tired', blanket: 'bobo:happy blanket', pull: 'hand grandma:pain' },
    then: {
      ask: 'walk bobo 160; say bobo 奶奶，你累了嗎？; say grandma 謝謝你，我休息一下。; mood grandma happy; hearts grandma; mood bobo calm',
      blanket: 'walk bobo 170; put blanket 250 222 60 k; mood grandma sleep; emit zzz grandma 3; mood bobo happy; hearts grandma',
      pull: 'walk bobo 186 400; put hand 214 190 32 h; shake grandma; shake grandma; mood grandma pain; emit sweat grandma 3; mood bobo surprised',
    },
  },
  // ── 診所 ──
  'clinic.elevator': {
    set: 'elevator', cast: 'bobo 120; mama 60',
    open: 'put panel 300 150 54 p; sfx found; shake p; look bobo p',
    pics: { hold_hand: 'mama:happy bobo:happy', press_all: 'panel hand', jump: 'bobo steps bang' },
    then: {
      hold_hand: 'walk bobo 102; look bobo mama; hearts mama; &walk mama 160; walk bobo 210; look mama p; sfx found; mood bobo happy; hop bobo',
      press_all: 'walk bobo 262; emit star p 6; sfx music; shake p; mood mama surprised; look mama p; emit clock p 2; mood bobo surprised',
      jump: 'walk bobo 180; hop bobo 3; quake; mood bobo scared; mood mama scared; walk mama 130 300; sfx startle',
    },
  },
  'clinic.mask': {
    set: 'clinic', cast: 'bobo 80; mama 40; kiki 230 pain; mimi 290 pain',
    open: 'shake kiki; emit germ kiki 3; shake mimi; emit germ mimi 2; look bobo kiki; mood bobo surprised',
    pics: { wear_mask: 'bobo mask soap', touch_all: 'hand germ toybear', no_mask: 'bobo:angry mask' },
    then: {
      wear_mask: 'put mask 80 218 46 m; hold m bobo; put soap 120 190 40 s; emit suds bobo 6; del s; mood bobo calm; mood mama happy; hop mama; hearts bobo',
      touch_all: 'put toybear 170 f 48 t; walk bobo 135; put germ 160 200 24 g; hold g bobo; shake g; mood bobo pain; mood mama surprised',
      no_mask: 'put mask 110 190 44 m; mood bobo angry; to m 150 244 300; emit germ kiki 5; mood bobo pain; mood mama surprised; emit germ mimi 4; mood bobo pain; shake bobo; emit germ bobo 4',
    },
  },
  'clinic.wait_turn': {
    set: 'clinic', cast: 'bobo 70; mama 30; kiki 180; mimi 230',
    open: 'put ticket 180 120 64 t; to kiki 180 232 10; to mimi 230 232 10; look bobo t; think bobo clock',
    pics: { wait_quiet: 'bobo:happy book', cut_line: 'bobo steps doctor', whine: 'bobo:angry shout' },
    then: {
      wait_quiet: 'to bobo 131 232 500; put book 131 206 40 k; hold k bobo; wait 600; shake t; sfx found; mood mama happy; mood bobo happy; hearts bobo',
      cut_line: 'walk bobo 320 700; mood kiki surprised; mood mimi angry; sfx grumble; mood mama surprised; look mama bobo; mood bobo surprised',
      whine: 'mood bobo angry; emit bang bobo 5; sfx startle; mood kiki pain; mood mimi pain; shake mimi; mood mama surprised',
    },
  },
  'clinic.brave_shot': {
    set: 'clinic', cast: 'bobo 110; mama 50; doctor 280',
    open: 'mood doctor happy; put syringe 205 232 44 s; walk doctor 268; mood bobo scared; shake bobo; look bobo s',
    pics: { brave: 'bobo:calm syringe', run_away: 'bobo:scared steps', kick: 'bobo:angry bang' },
    then: {
      brave: 'walk mama 44; mood bobo calm; emit bubble bobo 5; wait 500; to s 150 200 500; mood bobo surprised; wait 200; del s; put bandage 124 210 28 b; hold b bobo; mood bobo happy; hop bobo; mood doctor happy; hearts bobo',
      run_away: 'walk bobo -40 700; mood doctor surprised; mood mama surprised; look mama 0; wait 400; think mama bobo; mood mama scared; walk mama 20 500',
      kick: 'shake bobo; emit bang bobo 4; to s 280 120 300; sfx startle; mood doctor scared; mood mama surprised; mood bobo surprised; to s 200 230 300; emit bang s 3; mood bobo pain',
    },
  },
  'clinic.thanks': {
    set: 'clinic', cast: 'bobo 130; mama 60; doctor 250',
    open: 'mood doctor happy; say doctor 你好棒！; look bobo doctor',
    pics: { thank_doctor: 'bobo:happy hand doctor', grab_candy: 'hand candy star', walk_off: 'bobo steps' },
    then: {
      thank_doctor: 'mood bobo happy; say bobo 謝謝醫生，再見！; hop doctor 2; hearts doctor; mood mama happy',
      grab_candy: 'walk bobo 190 300; emit candy bobo 4; hop bobo 2; mood doctor surprised; mood mama surprised; look mama bobo; think doctor bobo; mood doctor sad',
      walk_off: 'look bobo 0; walk bobo -40 900; mood doctor surprised; wait 300; mood doctor sad; think doctor bobo',
    },
  },
  // ── 過年 ──
  'newyear.firecracker': {
    set: 'yard', cast: 'bobo 130; mama 60',
    open: 'put firecracker 290 150 90 k; sfx drum; emit bang k 5; shake k; look bobo k; mood bobo scared; shake bobo',
    pics: { ears: 'bobo:scared ear hand', inside: 'bobo talk cottage', run: 'bobo steps firecracker' },
    then: {
      ears: 'put hand 100 180 28 a; put hand 160 180 28 b; hold a bobo; hold b bobo; walk bobo 108; look mama bobo; mood mama happy; emit bang k 3; mood bobo calm; hearts mama',
      inside: 'look bobo mama; say bobo 太大聲了，我想進去。; look mama bobo; mood mama happy; &walk mama -50 1500; walk bobo -10 1500; hearts mama; wait 300',
      run: 'walk bobo 200 350; put stop 236 90 60; mood mama scared; sfx startle; walk mama 160 300; mood bobo surprised; emit bang k 4; look bobo mama',
    },
  },
  'newyear.lion': {
    set: 'street', cast: 'bobo 120; mama 56',
    open: 'put lion 400 170 110 k; sfx drum; to k 290 160 900; to k 280 176 200; sfx drum; to k 270 156 200; mood bobo scared; look bobo k',
    pics: { far: 'bobo:happy eye lion', say: 'bobo:scared talk mama', pull: 'hand lion' },
    then: {
      far: 'walk bobo 84 700; look bobo k; to k 290 176 250; to k 280 156 250; sfx drum; mood bobo calm; to k 290 172 250; mood bobo happy; hop bobo; hearts mama',
      say: 'look bobo mama; say bobo 我有點怕。; look mama bobo; mood mama happy; say mama 我陪你。; walk bobo 92; to k 300 160 300; mood bobo calm; hearts mama',
      pull: 'walk bobo 214 350; put hand 236 176 34 h; shake k; tilt k 28; to k 290 200 300; emit bang k 4; sfx startle; mood mama surprised; mood bobo surprised; look bobo mama',
    },
  },
  'newyear.guests': {
    set: 'newyear', cast: 'bobo 80; mama 150; auntie 232 happy; papa 316 happy',
    open: 'emit talk auntie 3; emit laugh papa 3; sfx laugh; emit talk auntie 2; look bobo auntie; mood bobo tired; shake bobo',
    pics: { room: 'bobo:tired talk bed', quiet: 'bobo:happy book', scream: 'bobo:angry shout' },
    then: {
      room: 'look bobo mama; say bobo 我想去房間休息。; look mama bobo; mood mama happy; say mama 好，我陪你去。; &walk mama -40 1500; walk bobo -50 1300; hearts mama; wait 200',
      quiet: 'walk bobo 42; put book 80 f 44 k; look bobo k; mood bobo calm; emit star bobo 3; mood bobo happy; look mama bobo; mood mama happy; hearts mama',
      scream: 'mood bobo angry; emit bang bobo 5; sfx startle; mood auntie surprised; mood papa surprised; mood mama surprised; look auntie bobo; look mama bobo; wait 300; emit sweat auntie 3; think mama talk',
    },
  },
  'newyear.greet': {
    set: 'newyear', cast: 'bobo 110; auntie 300 happy',
    open: 'put tv 40 f 66 v; look bobo v; walk auntie 220 900; look auntie bobo; hop auntie; say auntie 新年快樂！; look bobo auntie',
    pics: { say: 'bobo:happy talk lantern', wave: 'bobo:happy hand', tv: 'bobo tv' },
    then: {
      say: 'mood bobo happy; hop bobo; say bobo 新年快樂！; hop auntie 2; hearts auntie; emit star bobo 3',
      wave: 'mood bobo happy; put hand 150 170 34 h; shake h; hop auntie; put hand 184 160 34 g; shake g; hearts auntie',
      tv: 'look bobo v; emit note v 3; wait 400; mood auntie surprised; think auntie bobo; mood auntie sad; wait 300; emit drop auntie 2',
    },
  },
  'newyear.pinch': {
    set: 'newyear', cast: 'bobo 112; mama 42; auntie 304 happy',
    open: 'walk auntie 214 1000; look auntie bobo; hearts auntie; put hand 168 160 32 h; to h 156 168 300; mood bobo scared; shake bobo',
    pics: { say: 'bobo talk stop', back: 'bobo steps', hit: 'bobo:angry bang' },
    then: {
      say: 'say bobo 請不要捏我的臉。; del h; mood auntie surprised; wait 200; walk auntie 240 600; mood auntie happy; say auntie 好，沒關係。; mood bobo calm; hearts auntie',
      back: 'walk bobo 82; shake bobo; del h; mood auntie surprised; wait 200; walk auntie 244 600; mood auntie happy; hop auntie; look mama bobo; mood mama happy; mood bobo calm; hearts mama',
      hit: 'mood bobo angry; walk bobo 136 200; emit bang h 4; sfx startle; to h 250 200 200; mood auntie pain; mood mama surprised; look mama bobo; mood bobo surprised; emit drop auntie 2; think auntie heart',
    },
  },
  'newyear.candy': {
    set: 'newyear', cast: 'bobo 84; grandma 280 happy',
    open: 'put table 180 f 120 t; put candybox 180 178 62 k; look bobo k; think bobo candy; hop bobo',
    pics: { ask: 'bobo talk candy', one: 'bobo:happy candy', grab: 'hand candybox' },
    then: {
      ask: 'look bobo grandma; say bobo 我可以吃一個嗎？; look grandma bobo; hop grandma; say grandma 可以啊！; put candy 180 160 26 c; to c 112 190 500; hold c bobo; mood bobo happy; hearts grandma',
      one: 'walk bobo 110; put candy 180 160 26 c; to c 136 190 400; hold c bobo; walk bobo 80; mood bobo happy; hop bobo; look grandma bobo; hop grandma; emit candy grandma 2; hearts grandma',
      grab: 'walk bobo 116 250; emit candy bobo 6; sfx whoosh; del k; walk bobo 40 400; mood grandma surprised; look grandma bobo; mood grandma sad; mood bobo surprised; put candy 40 246 24 m; put candy 74 248 24 n; put candy 106 246 24 o; think grandma candy',
    },
  },
  'newyear.broken_bowl': {
    set: 'dining', cast: 'bobo 120; mama 290',
    open: 'put bowl 168 150 40 k; to k 180 236 350; del k; put brokenbowl 180 f 56 b; emit bang b 4; sfx startle; mood bobo surprised; look bobo b',
    pics: { stop: 'bobo stop talk', sorry: 'bobo:sad talk brokenbowl', pick: 'hand brokenbowl' },
    then: {
      stop: 'look bobo mama; say bobo 媽媽，請幫我！; look mama bobo; walk mama 246; put broom 214 220 60 g; shake g; del b; del g; mood mama happy; mood bobo calm; hearts mama',
      sorry: 'mood bobo sad; look bobo mama; say bobo 對不起，碗破了。; walk mama 246; mood mama happy; say mama 沒關係，我來收。; put broom 214 220 60 g; shake g; del b; mood bobo calm; hearts mama',
      pick: 'walk bobo 134 300; put stop 180 110 60; mood mama scared; sfx startle; walk mama 236 300; mood bobo scared; walk bobo 90 400; look bobo mama',
    },
  },
  'newyear.traffic': {
    set: 'businside', cast: 'bobo 80; mama 220',
    open: 'to bobo 80 214 50; put car 52 104 38 a; put car 142 104 38 b; put car 232 104 38 c; think bobo cottage; wait 300; mood bobo tired; emit zzz bobo 2',
    pics: { count: 'bobo:happy eye car', say: 'bobo:tired talk mama', jump: 'bobo bang' },
    then: {
      count: 'look bobo a; mood bobo happy; shake a; sfx pop; shake b; sfx pop; shake c; sfx pop; say bobo 一、二、三，三台車！; look mama bobo; mood mama happy; hop bobo; hearts mama',
      say: 'look bobo mama; say bobo 我好無聊。; look mama bobo; mood mama happy; say mama 我們來唱歌！; emit note mama 4; mood bobo happy; emit note bobo 4; hop bobo; hearts mama',
      jump: 'hop bobo 3; tilt bobo 25; mood mama scared; walk mama 150 300; sfx startle; tilt bobo 0; mood bobo scared; look bobo mama',
    },
  },
  'newyear.sleep_over': {
    set: 'bedroom', cast: 'bobo 236 tired; mama 60',
    open: 'put bed 250 f 140 b; think bobo bed; look bobo 0; wait 300; look bobo 360; mood bobo sad',
    pics: { bear: 'bobo:sleep toybear', say: 'bobo:sad talk mama', jump: 'bobo:happy bed bang' },
    then: {
      bear: 'put toybear 200 190 44 k; hold k bobo; mood bobo calm; emit bubble bobo 3; mood bobo sleep; emit zzz bobo 3; look mama bobo; mood mama happy; hearts mama',
      say: 'look bobo mama; say bobo 我睡不著。; walk mama 160; mood mama happy; say mama 我陪你。; hearts mama; mood bobo calm; wait 200; mood bobo sleep; emit zzz bobo 3',
      jump: 'mood bobo happy; hop bobo 4; emit bang b 4; sfx startle; mood mama tired; emit sweat mama 3; look mama bobo; mood bobo surprised; add grandma 130 tired; emit sweat grandma 2; shake grandma',
    },
  },
  'newyear.itchy': {
    set: 'newyear', cast: 'bobo 130; mama 40 happy',
    open: 'put tshirt 96 196 46 k; to k 130 212 500; hold k bobo; hop mama; shake bobo; mood bobo pain; emit bang bobo 3',
    pics: { say: 'bobo:pain talk tshirt', change: 'tshirt coat', throw: 'bobo:angry tshirt' },
    then: {
      say: 'look bobo mama; say bobo 衣服刺刺的，不舒服。; look mama bobo; mood mama surprised; del k; say mama 謝謝你告訴我。; mood mama happy; mood bobo calm; hearts mama',
      change: 'look bobo mama; say bobo 可以換一件嗎？; look mama bobo; say mama 好，我們換一件。; del k; put coat 96 196 50 c; to c 130 212 400; hold c bobo; mood bobo happy; hop bobo; hearts mama',
      throw: 'mood bobo angry; to k 220 150 250; to k 226 244 250; sfx startle; mood mama surprised; look mama k; think mama eye; mood mama sad; mood bobo surprised',
    },
  },
  'newyear.go_home': {
    set: 'grandma', cast: 'bobo 80; mama 160 happy; grandma 280 happy',
    open: 'look mama grandma; emit talk mama 2; emit talk grandma 2; emit talk mama 2; mood bobo tired; think bobo cottage',
    pics: { say: 'bobo talk cottage', ask: 'bobo talk clock', pull: 'hand mama:pain' },
    then: {
      say: 'walk bobo 100; say bobo 我想回家了。; look mama bobo; mood mama happy; say mama 好，再等五分鐘。; mood bobo calm; hearts mama',
      ask: 'walk bobo 100; say bobo 還要多久？; look mama bobo; put clock 130 90 54 c; say mama 好，再等五分鐘。; look bobo c; mood bobo happy; hop bobo; hearts mama',
      pull: 'walk bobo 116 250; put hand 138 200 32 h; shake mama; shake mama; mood mama pain; sfx startle; mood grandma surprised; look mama bobo; mood bobo sad',
    },
  },
  'newyear.new_food': {
    set: 'grandma', cast: 'bobo 70; grandma 280 happy',
    open: 'put table 176 f 140 t; put fish 210 178 48 k; look grandma bobo; to k 136 178 700; hearts grandma; look bobo k; mood bobo scared; shake bobo',
    pics: { say: 'bobo talk fish', try: 'bobo:happy spoon fish', throw: 'bobo:angry fish' },
    then: {
      say: 'look bobo grandma; say bobo 謝謝奶奶，我不敢吃。; look grandma bobo; mood grandma calm; to k 220 178 600; say grandma 謝謝你告訴我。; mood grandma happy; mood bobo calm; hearts grandma',
      try: 'walk bobo 88; look bobo k; emit whitecloud k 3; wait 200; put spoon 112 178 34 s; hold s bobo; mood bobo surprised; wait 300; mood bobo happy; hop bobo; look grandma bobo; hop grandma 2; hearts grandma',
      throw: 'mood bobo angry; to k 140 130 250; to k 150 262 300; sfx startle; emit bang k 3; mood grandma surprised; look grandma k; mood grandma cry; mood bobo surprised',
    },
  },
  // ── 動物園（有恐龍館）──
  'zoo.feed': {
    set: 'zoo', cast: 'bobo 118; mama 44 happy',
    open: 'put monkey 262 148 86 monkey; put cookie 150 180 32 c; hold c bobo; look bobo monkey; shake monkey; look mama monkey',
    pics: { away: 'cookie backpack', self: 'bobo:happy cookie', throw: 'hand cookie monkey' },
    then: {
      away: 'put backpack 76 f 44 g; to c 78 226 500; del c; shake g; look bobo monkey; mood bobo happy; put hand 156 176 32 h; shake h; shake monkey; hearts mama',
      self: 'walk bobo 84; look bobo mama; mood bobo happy; emit star bobo 2; del c; hop bobo 2; hearts mama',
      throw: 'drop c; to c 226 90 300; to c 262 166 250; del c; sfx pop; wait 350; swap monkey monkeysad; sfx grumble; shake monkey; mood bobo surprised; look mama monkey; mood mama surprised',
    },
  },
  'zoo.glass': {
    set: 'zoohouse', cast: 'bobo 96; mimi 38',
    open: 'put panda 246 150 98 panda; put zzz 298 96 32 z; sfx snore; shake z; look mimi panda; look bobo panda',
    pics: { knock: 'hand bang', soft: 'quiet panda', later: 'clock panda' },
    then: {
      knock: 'walk bobo 164 450; put hand 200 168 36 h; sfx knock; shake h; emit bang panda 4; del z; swap panda pandascared; sfx startle; shake panda; mood mimi surprised; mood bobo surprised',
      soft: 'put quiet 132 128 30 q; look bobo mimi; say bobo 牠睡得好香。; del q; mood bobo happy; mood mimi happy; look mimi panda; shake z; hearts mimi',
      later: 'look bobo mimi; say bobo 我們等一下再來。; put clock 150 70 46 k; tilt k 180; tilt k 360; del k; del z; swap panda pandahappy; sfx found; shake panda; mood bobo happy; hop mimi; hearts bobo',
    },
  },
  'zoo.cant_see': {
    set: 'zoo', cast: 'bobo 118; papa 44; auntie 222',
    open: 'put elephant 262 140 104 elephant; look auntie elephant; look bobo elephant; hop bobo; hop bobo; mood bobo sad; think bobo eye',
    pics: { ask: 'bobo:happy talk', push: 'hand auntie:sad', papa: 'papa:happy bobo:happy' },
    then: {
      ask: 'look bobo auntie; say bobo 請借我看一下。; look auntie bobo; mood auntie happy; say auntie 好啊，你來前面。; walk auntie 322 600; walk bobo 190 600; look bobo elephant; mood bobo happy; shake elephant; hop bobo; hearts bobo',
      push: 'mood bobo angry; walk bobo 176 300; put hand 196 196 32 h; shake auntie; tilt auntie 18; sfx startle; walk auntie 270 300; tilt auntie 0; mood auntie angry; look auntie bobo; mood papa surprised; mood bobo surprised',
      papa: 'look bobo papa; say bobo 爸爸，請你抱我起來看。; mood papa happy; walk papa 92 400; to bobo 112 168 500; look bobo elephant; mood bobo happy; shake elephant; hearts bobo',
    },
  },
  'zoo.fence': {
    set: 'zoo', cast: 'bobo 118; papa 44',
    open: 'put elephant 280 152 56 elephant; look bobo elephant; hop bobo; think bobo elephant',
    pics: { scope: 'binoculars elephant', stay: 'bobo:happy fence', climb: 'fence bang' },
    then: {
      scope: 'put binoculars 66 176 38 v; to v 148 196 500; hold v bobo; look bobo elephant; zoom elephant 1.9; shake elephant; wait 500; wide; mood bobo happy; hop bobo; hearts papa',
      stay: 'walk bobo 190; look bobo elephant; mood bobo happy; put hand 226 180 32 h; shake h; to elephant 262 148 700; shake elephant; hop bobo; hearts bobo',
      climb: 'walk bobo 214 400; to bobo 214 212 350; mood papa scared; shake bobo; sfx startle; walk papa 176 350; to bobo 126 254 450; look papa bobo; emit sweat papa 3; mood bobo surprised; mood papa scared',
    },
  },
  'zoo.train': {
    set: 'zoo', cast: 'mama 38; mimi 104 happy; bobo 158 happy',
    open: 'sfx found; put minitrain 420 f 104 t; to t 330 210 800; sfx found; look bobo t; mood bobo surprised; look mama t',
    pics: { run: 'bobo minitrain bang', stop: 'stop bobo', tell: 'bobo:happy talk mimi' },
    then: {
      run: 'walk bobo 236 350; mood mama scared; walk mama 176 350; look mama bobo; walk bobo 130 400; sfx startle; shake t; mood mimi scared; mood bobo surprised; emit sweat mama 3',
      stop: 'put stop 158 128 34 s; wait 350; del s; walk mimi 80 300; walk bobo 118 300; to t 210 226 700; to t -80 230 1300; mood bobo happy; look bobo 20; hop mimi; hearts bobo',
      tell: 'look bobo mimi; say bobo 小火車來了，停一下！; look mimi bobo; walk mimi 80 300; walk bobo 118 300; mood mimi happy; to t 210 226 700; to t -80 230 1300; mood bobo happy; hop mimi 2; hearts mimi',
    },
  },
  'zoo.tired': {
    set: 'zoo', cast: 'mama 130; bobo 50',
    open: '&walk mama 250 1500; walk bobo 140 1500; mood bobo tired; sfx droop; emit sweat bobo 3; shake bobo',
    pics: { say: 'bobo:tired talk rest', lie: 'bobo:cry', sit: 'bench water' },
    then: {
      say: 'say bobo 我累了，想休息。; look mama bobo; mood mama happy; walk mama 214 400; say mama 好，我們坐一下。; put bench 118 f 136 b; walk bobo 118 300; mood bobo calm; hop bobo; hearts mama',
      lie: 'tilt bobo 78; mood bobo cry; sfx cry; look mama bobo; mood mama surprised; walk mama 214 500; emit sweat mama 3; mood mama sad',
      sit: 'put bench 96 f 136 b; walk bobo 96 500; put water 160 190 36 w; hold w bobo; wait 400; mood bobo happy; look mama bobo; mood mama happy; hop bobo 2; hearts bobo',
    },
  },
  'zoo.dino_dark': {
    set: 'dinohall', cast: 'papa 40; bobo 106',
    open: 'put trex 268 142 124 trex; sfx grumble; shake trex; look bobo trex; mood bobo scared; sfx drum; shake trex',
    pics: { hand: 'papa:happy bobo:calm', out: 'bobo:scared talk sun', run: 'bobo:scared bang' },
    then: {
      hand: 'look bobo papa; say bobo 爸爸，請你牽我的手。; look papa bobo; mood papa happy; say papa 我陪你。; &walk papa 90 900; walk bobo 150 900; look bobo trex; shake trex; mood bobo calm; wait 300; mood bobo happy; hearts papa',
      out: 'look bobo papa; say bobo 我想先出去。; look papa bobo; mood papa happy; say papa 好，我們去外面。; &walk papa 24 700; walk bobo 70 700; mood bobo calm; hop bobo; hearts papa',
      run: 'walk bobo 320 450; walk bobo 400 200; sfx grumble; look papa 330; mood papa scared; walk papa 160 500; look papa 40; look papa 330; emit sweat papa 3; mood papa sad',
    },
  },
  'zoo.fossil': {
    set: 'dinohall', cast: 'bobo 60; clerk 318 happy',
    open: 'put fossil 196 158 130 fossil; put notouch 116 f 50 n; look clerk bobo; look bobo fossil; mood bobo surprised; hop bobo',
    pics: { touch: 'hand fossil bang', look: 'eye fossil', ask: 'bobo:happy talk fossil' },
    then: {
      touch: 'walk bobo 128 400; put hand 154 176 36 h; shake h; shake fossil; put bone 206 176 36 b; to b 190 240 300; tilt fossil 8; sfx startle; look clerk b; mood clerk surprised; walk clerk 268 400; mood bobo surprised; mood clerk sad',
      look: 'put eye 92 128 32 e; look bobo 240; look bobo 150; look bobo fossil; del e; mood bobo happy; emit star bobo 3; mood clerk happy; hop clerk; hearts clerk',
      ask: 'look bobo clerk; say bobo 這是什麼恐龍？; walk clerk 288 300; say clerk 這是暴龍，牠的牙齒好大！; look bobo fossil; mood bobo happy; hop bobo 2; hearts clerk',
    },
  },
  'zoo.dino_talk': {
    set: 'dinohall', cast: 'bobo 118 happy; mimi 208',
    open: 'put trex 312 146 92 trex; look mimi bobo; look bobo mimi; say bobo 暴龍好大，牠還會大叫！; mood mimi tired; shake mimi; emit zzz mimi 2',
    pics: { ask: 'bobo:happy talk mimi:happy', more: 'bobo:happy shout mimi:tired', stop: 'ear mimi:happy' },
    then: {
      ask: 'mood bobo calm; say bobo 你想聊什麼？; mood mimi happy; hop mimi; say mimi 我想說大象！; think bobo elephant; mood bobo happy; hop bobo; hearts mimi',
      more: 'emit note bobo 3; say bobo 恐龍！恐龍！恐龍！; emit bang bobo 4; look mimi 340; mood mimi tired; sfx droop; walk mimi 296 900; mood mimi sad; mood bobo surprised; look bobo mimi',
      stop: 'mood bobo calm; put ear 118 128 32 e; look bobo mimi; say mimi 我喜歡大象。; del e; mood mimi happy; think bobo elephant; mood bobo happy; hop mimi; hearts mimi',
    },
  },
  'zoo.bird': {
    set: 'zoo', cast: 'bobo 150 happy; mama 62 happy',
    open: 'put hat 150 150 50 a; hold a bobo; put bird 330 44 44 d; to d 156 44 800; put poop 154 70 22 p; sfx pop; to p 152 166 300; mood bobo surprised; to d -40 24 700; look mama bobo',
    pics: { tell: 'bobo talk mama:happy', tissue: 'hat tissue', wipe: 'hand poop' },
    then: {
      tell: 'look bobo mama; say bobo 媽媽，幫我擦。; walk mama 96 400; put tissue 118 180 34 t; to t 150 168 300; shake t; del p; del t; mood mama happy; mood bobo happy; hop bobo 2; hearts mama',
      tissue: 'drop a; &to p 212 200 500; to a 212 212 500; put tissue 244 190 34 t; to t 214 204 300; shake t; del p; del t; emit star a 3; hold a bobo; mood bobo happy; hop bobo; hearts bobo',
      wipe: 'put hand 190 190 34 h; to h 156 168 300; del p; to h 152 226 400; put poop 150 226 24 q; emit stink bobo 4; sfx droop; look mama bobo; mood mama surprised; mood bobo pain',
    },
  },
  'zoo.smell': {
    set: 'zoo', cast: 'mama 40; bobo 106; auntie 206 happy',
    open: 'put hippo 292 148 96 hippo; look auntie hippo; look bobo hippo; emit stink hippo 5; sfx droop; mood bobo surprised; shake bobo',
    pics: { yell: 'bobo:angry shout auntie:sad', say: 'bobo talk mama:happy', nose: 'hand stink' },
    then: {
      yell: 'look bobo auntie; mood bobo angry; say bobo 好臭！好臭！; look auntie bobo; mood auntie surprised; mood mama surprised; think auntie stink; mood auntie sad; emit drop auntie 2; mood bobo surprised',
      say: 'look bobo mama; walk bobo 88; say bobo 我想走開一點。; look mama bobo; mood mama happy; say mama 謝謝你告訴我。; &walk mama 20 600; walk bobo 66 600; mood bobo happy; hearts mama',
      nose: 'put hand 146 206 32 h; to h 112 210 300; mood bobo calm; look bobo hippo; shake hippo; mood bobo happy; look auntie hippo; hop bobo; hearts bobo',
    },
  },
  'zoo.photo': {
    set: 'zoo', cast: 'bobo 32; kiki 128 happy; auntie 292 happy',
    open: 'put camera 252 184 38 c; look auntie kiki; look kiki auntie; hop kiki; look bobo 340',
    pics: { wait: 'bobo clock', run: 'bobo camera bang', around: 'bobo steps' },
    then: {
      wait: 'put clock 38 122 36 k; wait 400; sfx pop; emit spark c 3; hop kiki; del k; mood auntie happy; walk kiki 90 300; to bobo 196 254 900; mood bobo happy; look auntie bobo; hearts auntie',
      run: 'walk bobo 200 450; sfx pop; emit spark c 3; put photo 176 104 84 x; wait 500; look auntie bobo; mood auntie sad; mood kiki sad; mood bobo surprised',
      around: 'to bobo 60 222 300; to bobo 200 222 900; sfx pop; emit spark c 3; to bobo 200 254 300; mood bobo happy; hop kiki; look auntie bobo; hearts auntie',
    },
  },
  // ── 0.9.0 ──
  'home.dinner_call': {
    set: 'dining', cast: 'bobo 78 happy; mama 292',
    open: 'put table 196 f 86 t; put bowl 196 186 44 w; put book 116 190 40 b; hold b bobo; look bobo b; look mama bobo; say mama 吃飯了！; emit shout mama 2',
    pics: { answer: 'bobo:happy talk', wait: 'bobo book clock', ignore: 'bobo book' },
    then: {
      answer: 'look bobo mama; say bobo 好，我來了。; mood mama happy; to b 40 236 500; walk bobo 128; mood bobo happy; hearts mama',
      wait: 'look bobo mama; say bobo 我看完這一頁就來。; mood mama happy; look bobo b; wait 500; to b 40 236 500; walk bobo 128; mood bobo happy; hearts mama',
      ignore: 'look bobo b; emit shout mama 3; mood mama surprised; walk mama 262; think mama ear; mood mama sad; look mama bobo; mood bobo surprised',
    },
  },
  'kindergarten.raise_hand': {
    set: 'class', cast: 'bobo 70; mimi 146; teacher 292 happy',
    open: 'put book 252 184 40 b; hold b teacher; look bobo teacher; look mimi teacher; emit note teacher 2; think bobo trex; hop bobo',
    pics: { hand: 'bobo:happy hand', over: 'bobo shout', run: 'bobo teacher:surprised' },
    then: {
      hand: 'put hand 104 142 40 h; shake h; look teacher bobo; mood teacher happy; say teacher 好，換你說。; del h; mood bobo happy; emit note bobo 3; look mimi bobo; mood mimi happy; hearts teacher',
      over: 'emit shout bobo 4; hop bobo 2; mood mimi surprised; look mimi bobo; mood mimi sad; mood teacher surprised; look teacher bobo; mood teacher sad; mood bobo surprised',
      run: 'walk bobo 226 700; mood teacher surprised; look teacher bobo; look mimi bobo; mood mimi sad; mood teacher sad; mood bobo surprised',
    },
  },
  'friend.broken_car': {
    set: 'friend', cast: 'bobo 78; mimi 262',
    open: 'put toycar 212 f 46 c; hop mimi; tilt c 160; sfx startle; mood mimi surprised; mood mimi sad; look mimi c; look bobo mimi',
    pics: { ask: 'bobo talk mimi:sad', share: 'toycar mimi:happy', laugh: 'laugh' },
    then: {
      ask: 'walk bobo 158; look bobo mimi; say bobo 你還好嗎？; look mimi bobo; say mimi 我的小車壞了。; hearts bobo; mood mimi calm; mood bobo happy; mood mimi happy',
      share: 'put toycar 40 f 44 n; hold n bobo; walk bobo 158; to n 214 236 500; look mimi n; mood mimi happy; hop mimi; hearts mimi; mood bobo happy',
      laugh: 'sfx laugh; mood bobo happy; hop bobo 2; look mimi bobo; mood mimi cry; emit drop mimi 3; walk mimi 306; mood bobo surprised',
    },
  },
  'park.dog': {
    set: 'park', cast: 'bobo 50 happy; dog 220; auntie 316',
    open: 'size dog 0.72; hop dog; look bobo dog; think bobo dog; look auntie dog',
    pics: { ask: 'bobo:happy talk dog', touch: 'hand dog', look: 'bobo:happy eye dog' },
    then: {
      ask: 'walk bobo 116; look bobo auntie; say bobo 我可以摸小狗嗎？; look auntie bobo; mood auntie happy; say auntie 可以喔，要輕輕摸。; walk bobo 160; put hand 194 196 30 h; shake h; mood dog happy; del h; mood bobo happy; hearts dog',
      touch: 'walk bobo 160 400; look dog bobo; mood dog scared; shake dog; sfx bark; walk dog 244 300; mood auntie surprised; look auntie bobo; mood bobo surprised; mood dog scared',
      look: 'walk bobo 96; look bobo dog; look dog bobo; mood dog happy; hop dog 2; mood auntie happy; hop bobo; mood bobo happy; hearts dog',
    },
  },
};
