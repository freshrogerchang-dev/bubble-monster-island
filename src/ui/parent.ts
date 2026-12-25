import { averageLevel, startLevel } from '../core/cueLadder';
import { byNeed, judge } from '../core/report';
import type { Mark, Status, Verdict } from '../core/report';
import type { SaveData } from '../core/save';
import { GUESS_TOPICS, LESSONS, TALKS, TOPICS } from '../data/coach';
import type { Topic } from '../data/coach';
import { EVENTS, KINDS } from '../data/events';
import { FEELINGS, NEEDS } from '../data/lines';
import { PLAYS, playsAt } from '../data/plays';
import { PLACES, SCENARIOS } from '../data/town';

export interface ParentHooks {
  readonly onChange: () => void;
  readonly onReset: () => void;
  readonly onClose: () => void;
  /** 直接去玩某一題；現在不方便時是 null */
  readonly onPlay: ((id: string) => void) | null;
}

const TABS = [['stuck', '常卡住的題目'], ['record', '練習紀錄'], ['teach', '遊戲教學'], ['settings', '設定']] as const;
const STATUS: Readonly<Record<Status, string>> = { often: '常卡住', help: '常常沒有選', watch: '再觀察', better: '進步中', fine: '沒問題', none: '還沒玩' };
const MARK: Readonly<Record<Mark, readonly [string, string]>> = { ok: ['○', '第一次就合適'], no: ['△', '選過不合適的做法'], help: ['－', '沒有選，遊戲帶著選'] };
const LEVELS = ['自己就注意到', '多給一次線索', '夥伴看過去才注意到', '夥伴指出來才注意到', '需要一起完成'];
const day = (t: number): string => { if (!t) return ''; const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };

function stuckPage(save: SaveData, canPlay: boolean): string {
  const look = (list: readonly Topic[]): (readonly [Topic, Verdict])[] => list.map((t) => [t, judge(save.log[t.id] ?? [])] as const).sort((a, b) => byNeed(a[1], b[1]));
  const card = ([t, v]: readonly [Topic, Verdict]): string => {
    const wrong = v.wrong.map(([id, n]) => `「${t.words[id] ?? id}」${n} 次`).join('、');
    return `<article class="topic ${v.status}" data-id="${t.id}"><header><b>${STATUS[v.status]}</b><span>${t.where}</span><span class="marks" aria-label="最近幾次">${v.marks.map((m) => `<i class="${m}" title="${MARK[m][1]}">${MARK[m][0]}</i>`).join('')}</span><small>${day(v.last)}</small></header>
      <h3>${t.q}</h3><dl>${wrong ? `<dt>他選過</dt><dd>${wrong}</dd>` : ''}<dt>合適的做法</dt><dd>${t.good.join('；')}</dd><dt>平常可以說</dt><dd>${t.tell}</dd></dl>
      ${canPlay ? '<button type="button" class="again">一起玩這一題</button>' : ''}</article>`;
  };
  const all = look(TOPICS);
  const pick = (...s: Status[]): (readonly [Topic, Verdict])[] => all.filter(([, v]) => s.includes(v.status));
  const often = pick('often', 'help'), watch = pick('watch'), better = pick('better');
  const played = all.filter(([, v]) => v.status !== 'none').length;
  const part = (title: string, note: string, list: (readonly [Topic, Verdict])[]): string => (list.length ? `<h2>${title}（${list.length} 題）</h2><p>${note}</p>${list.map(card).join('')}` : '');
  const missed = look(GUESS_TOPICS).filter(([, v]) => v.status === 'often');
  const busy = !canPlay && often.length + watch.length ? '<p class="empty">現在正在演短片或在立體公園。回到島上再打開後台，就可以從這裡直接玩某一題。</p>' : '';
  return `${busy}<p>看每一題最近 5 次的結果。${Object.values(MARK).map(([m, w]) => `<span class="key">${m} ${w}</span>`).join('')}</p>
    ${often.length ? '' : `<p class="empty">${played ? `玩過 ${played} 題，目前沒有常卡住的題目。同一題有兩次以上選到不合適的做法，就會列在這裡。` : '還沒有紀錄。孩子玩過小鎮、遊戲屋或立體公園以後，這裡就會有結果。'}</p>`}
    ${part('常卡住', '最近 5 次裡，有 2 次以上選到不合適的做法，或常常沒有選。建議一次只練一題。', often)}
    ${part('再觀察', '最近一次選到不合適的做法。可能只是想看動畫，再玩一次看看。', watch)}
    ${part('進步中', '以前常卡住，最近兩次都是第一次就合適。', better)}
    ${missed.length ? `<h2>猜猜看：常常猜不到（${missed.length} 段）</h2><p>猜測沒有恰不恰當，只表示還沒注意到線索。</p>${missed.map(card).join('')}` : ''}
    <p>孩子有時會故意選不合適的做法，因為想看反應。請和平常的表現一起看，不要只看這裡的結果。</p>`;
}

function recordPage(save: SaveData): string {
  const rows = KINDS.map((k) => {
    const h = save.noticed[k.id] ?? [];
    const avg = averageLevel(h);
    return `<tr><td>${k.label}</td><td>${h.length} 次</td><td>${avg === null ? '還沒玩' : `${avg.toFixed(1)}（${LEVELS[Math.round(avg)] ?? ''}）`}</td><td>${startLevel(h)}</td></tr>`;
  }).join('');
  const line = (name: string, ids: readonly string[], judged = true): string => {
    const seen = ids.filter((id) => save.town[id]);
    return `<tr><td>${name}</td><td>${seen.length}／${ids.length}</td><td>${!judged ? '沒有對錯' : seen.length ? `${seen.filter((id) => !save.townTries[id]).length}` : '還沒玩'}</td></tr>`;
  };
  const said = Object.entries(save.said).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${[...FEELINGS, ...NEEDS].find((x) => x.id === k)?.word ?? k} ${n} 次`).join('、');
  const talks = TALKS.filter((t) => save.town[t.id]).map((t) => `<li>${t.text} ${save.town[t.id]} 次</li>`).join('');
  return `<h2>自己開口</h2><p>${said ? `用「我要說」說過：${said}。` : '還沒用過「我要說」按鈕。'}</p>${talks ? `<ul>${talks}</ul>` : '<p>還沒玩過「換你說」和「聊聊天」。</p>'}
    <h2>小鎮和遊戲屋</h2><p>「第一次就合適」是每一題最近一次玩的結果。</p>
    <table><tr><th>地方</th><th>玩過</th><th>第一次就合適</th></tr>${PLACES.map((p) => line(p.name, SCENARIOS.filter((x) => x.place === p.id).map((x) => x.id))).join('')}${PLAYS.map((p) => line(p.name, playsAt(p.id).map((x) => x.id), p.id !== 'say' && p.id !== 'chat')).join('')}</table>
    <h2>注意到周圍的事</h2><p>島上的 ${EVENTS.length} 個故事，看過 ${EVENTS.filter((e) => save.counts[e.id]).length} 個。數字越小，代表越不需要提示：0 是自己注意到，4 是一起完成。</p>
    <table><tr><th>類型</th><th>玩過</th><th>最近平均</th><th>下次起始</th></tr>${rows}</table>`;
}

const teachPage = (): string => `<h2>怎麼陪玩</h2><ul>
    <li>一次玩 5 到 10 分鐘就好。孩子想停就停。</li>
    <li>孩子心情好的時候玩。他正在生氣時，先不要拿遊戲來教。</li>
    <li>先等 5 秒，讓孩子自己想，不急著提醒。</li>
    <li>選到不合適的做法時，一起看對方的臉就好，不用說「錯了」。</li>
    <li>遊戲裡練過的，當天在生活裡再用一次。</li></ul>
    <h2>每一種玩法</h2>${LESSONS.map((l) => `<details><summary>${l.name}<small>${l.goal}</small></summary><dl><dt>怎麼玩</dt><dd>${l.play}</dd><dt>怎麼陪</dt><dd>${l.help}</dd></dl></details>`).join('')}`;

function settingsPage(save: SaveData): string {
  const s = save.settings;
  const row = (label: string, input: string): string => `<label><span>${label}</span>${input}</label>`;
  const check = (key: string, on: boolean): string => `<input type="checkbox" data-k="${key}" ${on ? 'checked' : ''}>`;
  return `${row('音量', `<input type="range" min="0" max="1" step="0.05" data-k="volume" value="${s.volume}">`)}
    ${row('背景音樂', check('music', s.music))}${row('語音旁白', check('voice', s.voice))}
    ${row('低刺激模式（關音樂、泡泡變少）', check('calm', s.calm))}
    ${row('顯示國字和注音', check('zhuyin', s.zhuyin))}${row('小鎮不分季節，全部題目都開放', check('allSeasons', s.allSeasons))}
    ${row('一天幾件事', `<select data-k="eventsPerDay">${[2, 3, 4, 5, 6].map((n) => `<option ${n === s.eventsPerDay ? 'selected' : ''}>${n}</option>`).join('')}</select>`)}
    <h2>島上會出現的練習</h2>${KINDS.map((k) => row(k.label, check(`kind:${k.id}`, !s.disabledKinds.includes(k.id)))).join('')}
    <h2>紀錄</h2><p>紀錄只存在這台裝置的瀏覽器，不會上傳。換手機、清除瀏覽器資料，紀錄就會不見。</p>
    <button type="button" class="reset">清除紀錄</button>`;
}

/** 家長後台。回傳要放進面板的內容 */
export function parentView(save: SaveData, hooks: ParentHooks): HTMLElement {
  const box = document.createElement('div');
  box.className = 'sheet';
  const pages: Record<string, () => string> = { stuck: () => stuckPage(save, !!hooks.onPlay), record: () => recordPage(save), teach: teachPage, settings: () => settingsPage(save) };
  box.innerHTML = `<div class="top"><h1>家長後台</h1><button type="button" class="close">回到遊戲</button></div>
    <div class="tabs" role="tablist">${TABS.map(([id, name]) => `<button type="button" role="tab" data-tab="${id}">${name}</button>`).join('')}</div><div class="page" role="tabpanel"></div>
    <p class="note">這是練習工具，不是治療，也不做診斷。</p>`;
  const page = box.querySelector('.page') as HTMLElement;
  const open = (id: string): void => {
    page.innerHTML = pages[id]?.() ?? '';
    box.querySelectorAll<HTMLElement>('[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset['tab'] === id)));
    box.parentElement?.scrollTo(0, 0);
  };
  let armed = false;
  box.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest('button');
    if (!t) return;
    if (t.dataset['tab']) { armed = false; open(t.dataset['tab']); }
    else if (t.classList.contains('close')) hooks.onClose();
    else if (t.classList.contains('again')) { const id = t.closest<HTMLElement>('.topic')?.dataset['id']; hooks.onClose(); if (id) hooks.onPlay?.(id); }
    else if (t.classList.contains('reset')) {
      if (armed) { hooks.onClose(); hooks.onReset(); return; }
      armed = true;
      t.textContent = '再按一次就會清除全部紀錄';
    }
  });
  box.addEventListener('change', (e) => {
    const s = save.settings;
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
    hooks.onChange();
  });
  open('stuck');
  return box;
}
