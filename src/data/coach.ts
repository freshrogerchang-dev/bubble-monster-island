import { ACTION_WORD, EVENTS } from './events';
import { CHATS, LOOKS, LOUDNESS, STOPS, VOICES } from './games';
import { GUESSES, SAYS, wholeSay } from './plays';
import { PLACES, SCENARIOS } from './town';

/** 家長後台用的說明。孩子不會看到，所以沒有注音和錄音。 */
export interface Topic {
  readonly id: string;
  /** 在哪裡玩 */
  readonly where: string;
  readonly q: string;
  /** 合適的做法 */
  readonly good: readonly string[];
  /** 平常可以跟孩子說的話 */
  readonly tell: string;
  /** 選項編號 → 文字 */
  readonly words: Readonly<Record<string, string>>;
}
const plain = (ok: string): string => ok.replace(/^(對|好棒)！/, '');
const EVENT_Q: Readonly<Record<string, string>> = { cry: '朋友的冰淇淋掉了，他好難過。', sleep: '朋友睡著了。', angry: '朋友的積木倒了，他好生氣。' };

/** 有合適、不合適之分的題目 */
export const TOPICS: readonly Topic[] = [
  ...SCENARIOS.map((s): Topic => ({
    id: s.id, where: PLACES.find((p) => p.id === s.place)?.name ?? '小鎮', q: s.q, good: s.choices.filter((c) => c.ok).map((c) => c.text), tell: plain(s.ok),
    words: Object.fromEntries(s.choices.map((c) => [c.id, c.text])),
  })),
  ...EVENTS.flatMap((e): Topic[] => (e.step.type === 'act' ? [{
    id: e.id, where: '島上', q: EVENT_Q[e.id] ?? e.id, good: e.step.options.filter((o) => o.ok).map((o) => ACTION_WORD[o.id]), tell: '看看他的臉，他覺得怎麼樣？',
    words: Object.fromEntries(e.step.options.map((o) => [o.id, ACTION_WORD[o.id]])),
  }] : [])),
  ...LOOKS.map((g): Topic => ({ id: g.id, where: '他在看什麼', q: `要找到他在看的東西。${g.ok}`, good: ['先看他的眼睛，再順著找過去'], tell: '你看他的眼睛，他在看哪裡？', words: {} })),
  ...STOPS.map((g): Topic => ({ id: g.id, where: '聽到就停', q: g.q, good: ['停的時候不按'], tell: '停。手放好，等一下。', words: {} })),
  ...VOICES.map((g): Topic => ({ id: g.id, where: '小聲大聲', q: g.q, good: [LOUDNESS.find((l) => l.id === g.fit)?.text ?? ''], tell: g.ok, words: Object.fromEntries(LOUDNESS.map((l) => [l.id, l.text])) })),
];
/** 猜測題沒有不恰當，另外列 */
export const GUESS_TOPICS: readonly Topic[] = GUESSES.map((g) => ({ id: g.id, where: '猜猜看', q: g.q, good: [g.choices[0]?.text ?? ''], tell: g.ok, words: Object.fromEntries(g.choices.map((c) => [c.id, c.text])) }));
/** 開口練習沒有對錯，只列次數 */
export const TALKS: readonly { readonly id: string; readonly text: string }[] = [
  ...SAYS.map((s) => ({ id: s.id, text: `換你說：「${wholeSay(s)}」` })),
  ...CHATS.map((c) => ({ id: c.id, text: `聊聊天：${c.q}` })),
];

export interface Lesson { readonly name: string; readonly goal: string; readonly play: string; readonly help: string }
export const LESSONS: readonly Lesson[] = [
  { name: '泡泡水池和島上的事', goal: '注意到周圍的聲音、變化和別人的需要。', play: '戳泡泡得到數字果凍。島上有聲音或動靜時，點那個地方，再把正確數量的果凍拖過去。果凍可以合併，點兩下可以拆開。', help: '先等 5 秒，讓孩子自己發現。沒有發現時，遊戲會慢慢增加提示。' },
  { name: '我要說', goal: '說出自己的心情和需求。', play: '左上角的說話按鈕隨時可以按。先選心情，再選需要什麼。', help: '孩子按了，就真的回應他，例如抱抱、調小聲、停下來。這樣他才知道說了有用。' },
  { name: '小鎮情境題', goal: '遇到生活裡的事，選合適的做法。', play: '點房子按鈕，選一個地方。看完短片，選一個做法，就會看到結果。選到不合適的做法，會看到別人的反應，然後再選一次。', help: '不用說「錯了」。指著對方的臉問：「他覺得怎麼樣？」' },
  { name: '立體公園', goal: '練習加入朋友、被拒絕、輪流。', play: '點亮亮的圈，角色就走過去。遇到朋友時選一個做法。', help: '玩完以後，用玩偶把同一段再演一次。' },
  { name: '猜猜看', goal: '從線索想到接下來會發生的事。', play: '短片停在一半，選一個可能。猜哪一個都會播出結果。', help: '問孩子：「你看到什麼，所以這樣猜？」平常也可以猜，例如「天空變黑了，等一下會怎麼樣？」' },
  { name: '換你說', goal: '生氣、失望的時候，換一種說法。', play: '按順序點兩張圖，拼成一句話，再自己說出來。說完按「我說好了」。遊戲不錄音，玩越多次示範越少。', help: '孩子生氣說了難聽的話時，先說出他的心情：「你好生氣，你還想玩。」再請他說遊戲裡的句子。答案可以還是「不行」。' },
  { name: '他在看什麼', goal: '看別人的眼睛，知道他在注意什麼、需要什麼。', play: '看角色的眼睛，點他在看的東西。點錯時會畫出視線。', help: '平常可以看著一樣東西不說話，請孩子猜你在看什麼。' },
  { name: '聽到就停', goal: '注意到停的訊號，馬上停下來。', play: '可以走時一直按大按鈕。紅燈、音樂停了、朋友說停的時候，不要按。太早按不扣分，只是等久一點。', help: '離開螢幕也能玩：放音樂一起走，音樂停了就不動。停下來時，馬上說：「你停下來了！」' },
  { name: '聊聊天', goal: '一人說一句，也會問別人。', play: '朋友說一句，選一個回答。輪到「你呢？」的時候，請孩子自己說出來。兩個回答都可以。', help: '玩完以後，用一樣的話跟孩子聊一次。你說完就停下來，等他問「你呢？」。' },
  { name: '小聲大聲', goal: '看地方和距離，選合適的音量。', play: '選小小聲、平常的聲音或大大聲，聽聽看，再看別人的反應。', help: '平常用同樣的三個詞提醒：「這裡用小小聲。」' },
];
