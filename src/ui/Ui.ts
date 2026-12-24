import { critterSvg, iconSvg } from '../art/svg';
import type { IconId, Mood } from '../art/svg';
import { averageLevel, startLevel } from '../core/cueLadder';
import type { SaveData } from '../core/save';
import { EVENTS, KINDS } from '../data/events';
import { FEELINGS, NEEDS, sentence } from '../data/lines';
import type { FeelingId, NeedId } from '../data/lines';

export interface Card { readonly id: string; readonly svg: string; readonly label: string }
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

/** 疊在畫布上的 DOM 介面。孩子看到的只有圖；文字只出現在家長區與 aria-label。 */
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
    this.root.append(talk, gear);
  }

  private panel(cls: string): { box: HTMLElement; close: () => void } {
    const box = el('div', `panel ${cls}`);
    this.root.append(box);
    this.modal = true;
    return { box, close: () => { box.remove(); this.modal = this.root.querySelector('.panel') !== null; } };
  }

  start(): Promise<void> {
    return new Promise((resolve) => {
      const { box, close } = this.panel('start');
      box.append(button('go', '開始玩', `<span class="hero">${critterSvg('bobo', 'happy')}</span><span class="play"><svg viewBox="0 0 100 100"><path d="M34 22V78L80 50Z"/></svg></span>`, () => { close(); resolve(); }));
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
        const b = button('card', c.label, c.svg, () => { if (speak) this.say(c.label); pick(c.id); });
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

  clearAll(): void { this.clearCards(); this.hideStrip(); }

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
          g.append(button('card', c.label, c.svg, () => {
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
      for (const c of seen) g.append(button('card', c.label, c.svg, () => done(c.id)));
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
    const played = EVENTS.filter((e) => save.counts[e.id]).length;
    box.innerHTML = `<div class="sheet"><h1>家長區</h1>
      <p>這是練習工具，不是治療，也不做診斷。紀錄只存在這台裝置。</p>
      ${row('音量', `<input type="range" min="0" max="1" step="0.05" data-k="volume" value="${s.volume}">`)}
      ${row('背景音樂', check('music', s.music))}${row('語音旁白', check('voice', s.voice))}
      ${row('低刺激模式（關音樂、泡泡變少）', check('calm', s.calm))}
      ${row('一天幾件事', `<select data-k="eventsPerDay">${[2, 3, 4, 5, 6].map((n) => `<option ${n === s.eventsPerDay ? 'selected' : ''}>${n}</option>`).join('')}</select>`)}
      <h2>練習內容</h2><p>數字越小，代表越不需要提示。0 是自己注意到，4 是需要一起完成。</p>
      <table><tr><th>類型</th><th>玩過</th><th>最近平均</th><th>下次起始</th></tr>${rows}</table>
      <p>看過 ${played}／${EVENTS.length} 個故事。${said ? `孩子說過：${said}。` : '孩子還沒用過「我要說」按鈕。'}</p>
      <h2>怎麼陪玩</h2><ul>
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
      else if (k === 'music' || k === 'voice' || k === 'calm') s[k] = t.checked;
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
