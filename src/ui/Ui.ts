import { critterSvg, iconSvg } from '../art/svg';
import type { IconId, Mood } from '../art/svg';
import { cardPic } from '../art/pics';
import { averageLevel, startLevel } from '../core/cueLadder';
import type { SaveData } from '../core/save';
import { EVENTS, KINDS } from '../data/events';
import { FEELINGS, NEEDS, PARK, sentence } from '../data/lines';
import type { FeelingId, NeedId } from '../data/lines';
import { buildingSvg } from '../art/places';
import { GUESSES, PLAYS, SAYS } from '../data/plays';
import { PLACES, SCENARIOS } from '../data/town';
import { zy } from './zy';

export interface Card { readonly id: string; readonly svg: string; readonly label: string; /** 不顯示文字 */ readonly mute?: boolean }
export interface PlaceProgress { readonly id: string; readonly done: number; readonly total: number }
const face = (c: Card): string => c.svg + (c.mute ? '' : zy(c.label));
export interface Said { readonly feeling: FeelingId | null; readonly need: NeedId | null }
export type MissionId = 'missionEar' | 'missionEye' | 'missionFace' | 'missionSay';

export const feelingCard = (id: FeelingId): Card => ({
  id, svg: critterSvg('bobo', id as Mood), label: FEELINGS.find((f) => f.id === id)?.word ?? id,
});
export const needCard = (id: NeedId): Card => ({
  id, svg: iconSvg(id as IconId), label: NEEDS.find((n) => n.id === id)?.word ?? id,
});

function el(tag: string, cls: string, html = ''): HTMLElement {
  const e = document.createElement(tag);
  e.className = cls;
  e.innerHTML = html;
  return e;
}
function button(cls: string, label: string, html: string, onTap: () => void): HTMLButtonElement {
  const b = el('button', cls, html) as HTMLButtonElement;
  b.type = 'button';
  b.setAttribute('aria-label', label);
  b.addEventListener('click', (e) => { e.stopPropagation(); onTap(); });
  return b;
}

/** 疊在畫布上的 DOM 介面。孩子看到的字都有注音；不看字、只看圖也能玩。 */
export class Ui {
  /** 有全螢幕面板時，遊戲的提示計時要暫停 */
  modal = false;
  private cards: HTMLElement | null = null;
  private stopCards: (() => void) | null = null;
  private strip: HTMLElement | null = null;

  constructor(
    private readonly root: HTMLElement,
    private readonly speed: number,
    private readonly say: (text: string) => void,
    onTalk: () => void,
    onTown: () => void,
    onParent: () => void,
  ) {
    const talk = button('talk', '我要說', iconSvg('talk'), onTalk);
    const gear = button('gear', '家長設定，長按兩秒', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" class="ring"/><circle cx="7" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="17" cy="12" r="1.7"/></svg>', () => undefined);
    let timer: number | undefined;
    const cancel = (): void => { clearTimeout(timer); gear.classList.remove('holding'); };
    const hold = (): void => {
      cancel();
      gear.classList.add('holding');
      timer = window.setTimeout(() => { cancel(); onParent(); }, 2000);
    };
    gear.addEventListener('pointerdown', hold);
    for (const e of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) gear.addEventListener(e, cancel);
    gear.addEventListener('keydown', (e) => { if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) hold(); });
    gear.addEventListener('keyup', cancel);
    const town = button('townbtn', '去小鎮', buildingSvg('#ee9384', '#fbeacb', 'star'), onTown);
    this.root.append(talk, town, gear);
  }

  private panel(cls: string): { box: HTMLElement; close: () => void } {
    const box = el('div', `panel ${cls}`);
    this.root.append(box);
    this.modal = true;
    return { box, close: () => { box.remove(); this.modal = this.root.querySelector('.panel') !== null; } };
  }

  /** 開始畫面：大圓是島，下面直接進立體公園。角落的版本號給大人看是不是新版。 */
  start(version: string): Promise<'island' | 'park3d'> {
    return new Promise((resolve) => {
      const { box, close } = this.panel('start');
      box.append(button('go', '開始玩', `<span class="hero">${critterSvg('bobo', 'happy')}</span><span class="play"><svg viewBox="0 0 100 100"><path d="M34 22V78L80 50Z"/></svg></span>`, () => { close(); resolve('island'); }));
      const park = button('go3d', PARK.name, `<span class="pic">${critterSvg('ball3', 'happy')}</span>${zy(PARK.name)}<span class="cube">3D</span>`, () => { close(); resolve('park3d'); });
      box.append(park, el('div', 'version', version));
    });
  }

  /** 給大人看的說明，按叉叉關掉 */
  notice(text: string): Promise<void> {
    return new Promise((resolve) => {
      const { box, close } = this.panel('notice');
      box.append(el('p', '', text), button('round back', '關掉', '<svg viewBox="0 0 100 100"><path d="M28 28L72 72M72 28L28 72"/></svg>', () => { close(); resolve(); }));
    });
  }

  /** 圖卡選擇。久沒選先輕輕提示，再久就由夥伴帶著選，不會卡住。 */
  choose(cards: readonly Card[], hint: string, speak = true): Promise<string> {
    this.clearCards();
    return new Promise((resolve) => {
      const row = el('div', 'cards');
      this.cards = row;
      const pick = (id: string): void => { this.clearCards(); resolve(id); };
      for (const c of cards) {
        const b = button('card', c.label, face(c), () => { if (speak) this.say(c.label); pick(c.id); });
        b.dataset['id'] = c.id;
        row.append(b);
      }
      this.root.append(row);
      let waited = 0;
      const timer = window.setInterval(() => {
        if (this.modal || document.hidden) return;
        waited += 250 * this.speed;
        if (waited >= 9000) row.querySelector(`[data-id="${hint}"]`)?.classList.add('hint');
        if (waited >= 22000) pick(hint);
      }, 250);
      this.stopCards = () => clearInterval(timer);
    });
  }

  // ───────────── 小鎮 ─────────────
  /** 告訴版面舞台在哪裡，字幕和選項才不會蓋到動畫 */
  setStage(r: { left: number; top: number; right: number; bottom: number }): void {
    const st = this.root.style;
    st.setProperty('--stage-bottom', `${r.bottom}px`);
    st.setProperty('--stage-right', `${r.right}px`);
  }

  /** 字幕。點喇叭可以再聽一次。 */
  caption(text: string, onAgain: () => void): void {
    this.quizBox().querySelector('.caption')?.remove();
    this.quizBox().prepend(button('caption', text, `<span class="horn">${iconSvg('shout')}</span>${zy(text)}`, onAgain));
    this.fit();
  }
  /** 字太多時把字幕和選項一起縮小，直到放得下 */
  private fit(): void {
    const q = this.quizBox();
    const pad = getComputedStyle(q);
    const room = q.clientHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom);
    for (let k = 1; k >= 0.6; k -= 0.05) {
      q.style.setProperty('--fit', k.toFixed(2));
      const used = [...q.children].reduce((sum, x) => sum + (x as HTMLElement).offsetHeight + 9, 0);
      if (used <= room) return;
    }
  }
  private quizBox(): HTMLElement {
    let q = this.root.querySelector<HTMLElement>('.quiz');
    if (!q) { q = el('div', 'quiz'); this.root.append(q); }
    return q;
  }

  /** 情境題：圖＋注音。不用等唸完就能選；很久沒選才輕輕提示，最後由夥伴帶著選。 */
  quiz(cards: readonly Card[], hint: string): Promise<string> {
    this.clearCards();
    return new Promise((resolve) => {
      const row = el('div', 'options');
      this.cards = row;
      const pick = (id: string): void => { this.clearCards(); resolve(id); };
      for (const c of cards) {
        const b = button('option', c.label, `<span class="pic">${c.svg}</span>${zy(c.label)}`, () => pick(c.id));
        b.dataset['id'] = c.id;
        row.append(b);
      }
      this.quizBox().append(row);
      this.fit();
      let waited = 0;
      const timer = window.setInterval(() => {
        if (this.modal || document.hidden) return;
        waited += 250 * Math.min(this.speed, 4); // 檢查用的快轉太快時，會搶在按下去之前自動選
        if (waited >= 20000) row.querySelector(`[data-id="${hint}"]`)?.classList.add('hint');
        if (waited >= 40000) pick(hint);
      }, 250);
      this.stopCards = () => clearInterval(timer);
    });
  }
  /** 拼句子：點圖卡，卡片依序跳進句子裡。太久沒點先亮起來，再久就自己跳進去。 */
  build(parts: readonly Card[], onPick: (text: string) => void): Promise<void> {
    this.clearCards();
    return new Promise((resolve) => {
      const row = el('div', 'options sentence');
      this.cards = row;
      let waited = 0;
      const all = parts.map((c, i) => {
        const b = button('option', c.label, `<span class="pic">${c.svg}</span>${zy(c.label)}<span class="nth">${i + 1}</span>`, () => pick(b));
        b.dataset['id'] = c.id;
        return b;
      });
      const pick = (b: HTMLElement): void => {
        // 句子有順序：點到後面那張時，亮起要先點的那張
        const turn = all.find((x) => !x.classList.contains('said'));
        if (!turn) return;
        if (b !== turn && !b.classList.contains('said')) { turn.classList.add('hint'); return; }
        if (b !== turn) return;
        waited = 0;
        b.classList.remove('hint');
        b.classList.add('said');
        onPick(b.getAttribute('aria-label') ?? '');
        if (all.every((x) => x.classList.contains('said'))) { this.stopCards?.(); this.stopCards = null; resolve(); }
      };
      row.append(...all);
      this.quizBox().append(row);
      this.fit();
      const timer = window.setInterval(() => {
        if (this.modal || document.hidden) return;
        waited += 250 * Math.min(this.speed, 4);
        const turn = all.find((x) => !x.classList.contains('said'));
        if (waited >= 9000) turn?.classList.add('hint');
        if (waited >= 22000 && turn) pick(turn);
      }, 250);
      this.stopCards = () => clearInterval(timer);
    });
  }
  /** 換孩子開口。不錄音、不打分數；說完按一下。一直沒按也會往下演。 */
  mySay(label: string): Promise<void> {
    this.clearCards();
    return new Promise((resolve) => {
      const row = el('div', 'options');
      this.cards = row;
      const done = (): void => { this.clearCards(); resolve(); };
      row.append(button('option mysay', label, `<span class="pic">${critterSvg('bobo', 'happy')}</span>${zy(label)}`, done));
      this.quizBox().append(row);
      this.fit();
      let waited = 0;
      const timer = window.setInterval(() => {
        if (this.modal || document.hidden) return;
        waited += 250 * Math.min(this.speed, 4);
        if (waited >= 45000) done();
      }, 250);
      this.stopCards = () => clearInterval(timer);
    });
  }
  /** 唸到哪一個，哪一個就亮起來 */
  reading(id: string | null): void {
    this.root.querySelectorAll<HTMLElement>('.option').forEach((o) => o.classList.toggle('reading', o.dataset['id'] === id));
  }

  /** 角色說話的泡泡，x、y 是頭頂的螢幕位置 */
  bubble(text: string, x: number, y: number): (() => void) & { to: (x: number, y: number) => void } {
    const b = el('div', 'speech', zy(text));
    this.root.append(b);
    const [w, h] = [b.offsetWidth, b.offsetHeight];
    const to = (px: number, py: number): void => {
      const left = Math.max(8, Math.min(window.innerWidth - w - 8, px - w / 2));
      b.style.left = `${left}px`;
      b.style.top = `${Math.max(6, py - h - 12)}px`;
      b.style.setProperty('--tail', `${Math.max(18, Math.min(w - 18, px - left))}px`);
    };
    to(x, y);
    return Object.assign(() => b.remove(), { to });
  }

  /** 小鎮地圖：選一個地方。看過幾題，屋頂下就亮幾顆星。 */
  town(progress: readonly PlaceProgress[], onPeek: (name: string) => void): Promise<string | null> {
    return new Promise((resolve) => {
      const { box, close } = this.panel('town');
      const done = (id: string | null): void => { close(); resolve(id); };
      const g = el('div', 'streets');
      for (const p of [...PLACES, ...PLAYS]) {
        const at = progress.find((x) => x.id === p.id);
        const stars = Array.from({ length: at?.total ?? 0 }, (_, i) => `<i class="${i < (at?.done ?? 0) ? 'on' : ''}"></i>`).join('');
        const b = button('place', p.name, `${buildingSvg(p.roof, p.wall, p.sign)}${zy(p.name)}<span class="stars">${stars}</span>`, () => { onPeek(p.name); done(p.id); });
        b.dataset['id'] = p.id;
        g.append(b);
      }
      const park = button('place', PARK.name, `${buildingSvg('#8fc3ec', '#d7efc9', 'dino')}${zy(PARK.name)}<span class="cube">3D</span>`, () => { onPeek(PARK.name); done('park3d'); });
      park.dataset['id'] = 'park3d';
      g.prepend(park);
      box.append(g, button('round back', '回到島上', '<svg viewBox="0 0 100 100"><path d="M28 28L72 72M72 28L28 72"/></svg>', () => done(null)));
    });
  }

  /** 圓滿結束：一顆星星飛出來 */
  cheer(): void {
    const c = el('div', 'cheer', cardPic('star'));
    this.root.append(c);
    window.setTimeout(() => c.remove(), 1600);
  }

  clearCards(): void {
    this.stopCards?.();
    this.stopCards = null;
    this.cards?.remove();
    this.cards = null;
  }

  /** 句子條：[心情][需求] */
  showStrip(feeling: FeelingId | null, need: NeedId | null): void {
    this.hideStrip();
    this.strip = this.makeStrip({ feeling, need });
    this.strip.classList.add('floating');
    this.root.append(this.strip);
  }
  hideStrip(): void { this.strip?.remove(); this.strip = null; }

  private makeStrip(said: Said): HTMLElement {
    const slot = (html: string): string => `<span class="slot ${html ? 'full' : ''}">${html}</span>`;
    return el('div', 'strip', slot(said.feeling ? feelingCard(said.feeling).svg : '') + slot(said.need ? needCard(said.need).svg : ''));
  }

  clearAll(): void {
    this.clearCards();
    this.hideStrip();
    this.root.querySelectorAll('.quiz, .speech, .cheer').forEach((x) => x.remove());
  }

  /** 「我要說」：孩子自己的心情和需求。選了需求就立刻說出來並照做。 */
  talk(): Promise<Said> {
    return new Promise((resolve) => {
      const { box, close } = this.panel('board');
      let said: Said = { feeling: null, need: null };
      const top = el('div', 'top');
      const done = (): void => { close(); resolve(said); };
      const render = (): void => {
        top.replaceChildren(
          this.makeStrip(said),
          button('round say', '說出來', iconSvg('shout'), () => { this.say(sentence(said.feeling, said.need)); if (said.feeling) window.setTimeout(done, 1200 / this.speed); }),
          button('round back', '回到島上', '<svg viewBox="0 0 100 100"><path d="M28 28L72 72M72 28L28 72"/></svg>', done),
        );
      };
      const grid = (cards: Card[], cls: string, onPick: (id: string) => void): HTMLElement => {
        const g = el('div', `grid ${cls}`);
        for (const c of cards)
          g.append(button('card', c.label, face(c), () => {
            g.querySelectorAll('.picked').forEach((x) => x.classList.remove('picked'));
            g.querySelector(`[aria-label="${c.label}"]`)?.classList.add('picked');
            onPick(c.id);
          }));
        return g;
      };
      const feelings = grid(FEELINGS.map((f) => feelingCard(f.id)), 'feelings', (id) => {
        said = { ...said, feeling: id as FeelingId };
        this.say(sentence(said.feeling, null));
        render();
      });
      const needs = grid(NEEDS.map((n) => needCard(n.id)), 'needs', (id) => {
        said = { ...said, need: id as NeedId };
        this.say(sentence(said.feeling, said.need));
        render();
        box.classList.add('locked');
        window.setTimeout(done, 1100 / this.speed);
      });
      render();
      box.append(top, feelings, needs);
    });
  }

  tv(seen: readonly Card[]): Promise<string | null> {
    return new Promise((resolve) => {
      const { box, close } = this.panel('tvpick');
      const done = (id: string | null): void => { close(); resolve(id); };
      const g = el('div', 'grid');
      for (const c of seen) g.append(button('card', c.label, face(c), () => done(c.id)));
      const back = button('round back', '回到島上', '<svg viewBox="0 0 100 100"><path d="M28 28L72 72M72 28L28 72"/></svg>', () => done(null));
      box.append(g, back);
    });
  }

  /** 離開螢幕的小任務。大人陪著做，完成再按圖示；也可以直接按太陽。 */
  mission(id: MissionId, onListen: () => void): Promise<boolean> {
    const icon: Record<MissionId, IconId> = { missionEar: 'ear', missionEye: 'eye', missionFace: 'face', missionSay: 'talk' };
    return new Promise((resolve) => {
      const { box, close } = this.panel('night');
      box.append(
        el('div', 'sleeper', critterSvg('bobo', 'calm')),
        button('mission', '做到了', iconSvg(icon[id]), () => { close(); resolve(true); }),
        button('round again', '再聽一次', iconSvg('shout'), onListen),
        button('round sunny', '早安，新的一天', iconSvg('sun'), () => { close(); resolve(false); }),
      );
    });
  }

  /** 休息畫面：跟著泡泡慢慢呼吸，點一下就回去。 */
  rest(): Promise<void> {
    return new Promise((resolve) => {
      const { box, close } = this.panel('rest');
      box.append(button('breathe', '休息好了', critterSvg('bobo', 'calm'), () => { close(); resolve(); }));
    });
  }

  parent(save: SaveData, onChange: () => void, onReset: () => void): void {
    const { box, close } = this.panel('parent');
    const s = save.settings;
    const row = (label: string, input: string): string => `<label><span>${label}</span>${input}</label>`;
    const check = (key: string, on: boolean): string => `<input type="checkbox" data-k="${key}" ${on ? 'checked' : ''}>`;
    const levelText = ['自己就注意到', '多給一次線索', '夥伴看過去才注意到', '夥伴指出來才注意到', '需要一起完成'];
    const rows = KINDS.map((k) => {
      const h = save.noticed[k.id] ?? [];
      const avg = averageLevel(h);
      return `<tr><td>${check(`kind:${k.id}`, !s.disabledKinds.includes(k.id))} ${k.label}</td><td>${h.length} 次</td><td>${avg === null ? '還沒玩' : `${avg.toFixed(1)}（${levelText[Math.round(avg)] ?? ''}）`}</td><td>${startLevel(h)}</td></tr>`;
    }).join('');
    const said = Object.entries(save.said).sort((a, b) => b[1] - a[1])
      .map(([k, n]) => `${[...FEELINGS, ...NEEDS].find((x) => x.id === k)?.word ?? k} ${n} 次`).join('、');
    const townRows = PLACES.map((p) => {
      const list = SCENARIOS.filter((x) => x.place === p.id);
      const seen = list.filter((x) => save.town[x.id]);
      const first = seen.filter((x) => (save.townTries[x.id] ?? 0) === 0).length;
      return `<tr><td>${p.name}</td><td>${seen.length}／${list.length} 題</td><td>${seen.length ? `${first} 題` : '還沒玩'}</td></tr>`;
    }).join('');
    const guessed = GUESSES.filter((g) => save.town[g.id]);
    const spoke = SAYS.filter((s) => save.town[s.id]);
    const played = EVENTS.filter((e) => save.counts[e.id]).length;
    box.innerHTML = `<div class="sheet"><h1>家長區</h1>
      <p>這是練習工具，不是治療，也不做診斷。紀錄只存在這台裝置。</p>
      ${row('音量', `<input type="range" min="0" max="1" step="0.05" data-k="volume" value="${s.volume}">`)}
      ${row('背景音樂', check('music', s.music))}${row('語音旁白', check('voice', s.voice))}
      ${row('低刺激模式（關音樂、泡泡變少）', check('calm', s.calm))}
      ${row('顯示國字和注音', check('zhuyin', s.zhuyin))}${row('小鎮不分季節，全部題目都開放', check('allSeasons', s.allSeasons))}
      ${row('一天幾件事', `<select data-k="eventsPerDay">${[2, 3, 4, 5, 6].map((n) => `<option ${n === s.eventsPerDay ? 'selected' : ''}>${n}</option>`).join('')}</select>`)}
      <h2>練習內容</h2><p>數字越小，代表越不需要提示。0 是自己注意到，4 是需要一起完成。</p>
      <table><tr><th>類型</th><th>玩過</th><th>最近平均</th><th>下次起始</th></tr>${rows}</table>
      <p>看過 ${played}／${EVENTS.length} 個故事。${said ? `孩子說過：${said}。` : '孩子還沒用過「我要說」按鈕。'}</p>
      <h2>小鎮情境題</h2><p>「一次就選到」是最近一次玩的結果。</p>
      <table><tr><th>地方</th><th>看過</th><th>一次就選到</th></tr>${townRows}</table>
      <p>猜猜看：看過 ${guessed.length}／${GUESSES.length} 段，最近一次猜到 ${guessed.filter((g) => !save.townTries[g.id]).length} 段。換你說：練過 ${spoke.length}／${SAYS.length} 句。同一句玩越多次，示範越少。</p>
      <h2>怎麼陪玩</h2><ul>
      <li>「換你說」不會錄音。孩子說完再按「我說好了」；說一半、說得不清楚都可以。</li>
      <li>孩子生氣說了難聽的話，先說出他的心情：「你好生氣，你還想玩。」再請他說一次遊戲裡的句子。答案可以還是「不行」。</li>
      <li>先等 5 秒，讓孩子自己注意到，不急著提醒。</li>
      <li>孩子按左上角「我要說」時，請真的回應，例如給抱抱或調小聲。</li>
      <li>選到不合適的做法時，一起看對方的臉就好，不用說「錯了」。</li>
      <li>生活中遇到一樣的事，再說一次：「你聽，有聲音。」</li></ul>
      <div class="actions"><button type="button" class="reset">清除紀錄</button><button type="button" class="close">回到遊戲</button></div></div>`;
    box.addEventListener('change', (e) => {
      const t = e.target as HTMLInputElement;
      const k = t.dataset['k'] ?? '';
      if (k === 'volume') s.volume = Number(t.value);
      else if (k === 'eventsPerDay') s.eventsPerDay = Number(t.value);
      else if (k === 'music' || k === 'voice' || k === 'calm' || k === 'zhuyin' || k === 'allSeasons') s[k] = t.checked;
      else if (k.startsWith('kind:')) {
        const id = k.slice(5);
        s.disabledKinds = s.disabledKinds.filter((x) => x !== id);
        if (!t.checked) s.disabledKinds.push(id);
      }
      onChange();
    });
    box.querySelector('.close')?.addEventListener('click', close);
    const reset = box.querySelector<HTMLButtonElement>('.reset');
    let armed = false;
    reset?.addEventListener('click', () => {
      if (armed) { close(); onReset(); return; }
      armed = true;
      reset.textContent = '再按一次就會清除全部紀錄';
    });
  }
}
