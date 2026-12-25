import { LINES } from '../data/lines';
import type { LineId } from '../data/lines';
import type { Settings } from '../core/save';
import { clipsFor } from './clips';

/**
 * 聲音：真實錄音（src/assets/sfx/<名稱>.mp3）優先，沒有就用合成音。
 * 所有聲音都有淡入淡出，並經過 compressor，避免突然變大聲。
 */
const sfxUrls = import.meta.glob<string>('../assets/sfx/*.mp3', { eager: true, query: '?url', import: 'default' });
const voiceUrls = import.meta.glob<string>('../assets/voice/*.mp3', { eager: true, query: '?url', import: 'default' });
/** 台灣口音的錄音：用整句文字對照檔案，見 tools/voice.mjs */
const twUrls = import.meta.glob<string>('../assets/voice-tw/*.m4a', { eager: true, query: '?url', import: 'default' });
const byName = (urls: Record<string, string>): Map<string, string> =>
  new Map(Object.entries(urls).map(([p, u]) => [(p.split('/').pop() ?? '').replace(/\.\w+$/, ''), u]));
const TW_FILES = byName(twUrls);
export type Speaker = 'narrator' | 'kid' | 'grown';
const SFX_FILES = byName(sfxUrls);
const VOICE_FILES = byName(voiceUrls);

export type SfxName =
  | 'bark' | 'knock' | 'rain' | 'cry' | 'snore' | 'grumble' | 'effort' | 'music' | 'droop' | 'hmm'
  | 'pop' | 'yay' | 'found' | 'startle' | 'quack' | 'drum' | 'laugh' | 'whoosh' | 'lid' | 'soft';

const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
const DIGITS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

export class IslandAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private readonly buffers = new Map<string, AudioBuffer>();
  private voiceSrc: AudioBufferSourceNode | null = null;
  private voiceTurn = 0;
  private readonly voices = new Map<string, Promise<AudioBuffer | null>>();
  private zhVoice: SpeechSynthesisVoice | null = null;
  private bgmTimer: number | null = null;
  private beat = 0;
  /** 島上越熱鬧，背景音樂的樂器越多（0–4） */
  layers = 0;
  duck = 1;

  constructor(private readonly settings: () => Settings) {
    if ('speechSynthesis' in window) {
      const pick = (): void => {
        const voices = speechSynthesis.getVoices();
        this.zhVoice = voices.find((v) => /^zh[-_]TW/i.test(v.lang)) ?? voices.find((v) => /^zh/i.test(v.lang)) ?? null;
      };
      pick();
      speechSynthesis.addEventListener?.('voiceschanged', pick);
    }
  }

  /** iOS 規定第一次發聲必須在觸控事件裡。 */
  unlock(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(this.ctx.destination);
    this.applyVolume();
    void this.ctx.resume();
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      speechSynthesis.speak(u);
    }
    for (const [name, url] of SFX_FILES)
      void fetch(url)
        .then((r) => r.arrayBuffer())
        .then((b) => this.ctx?.decodeAudioData(b))
        .then((b) => { if (b) this.buffers.set(name, b); })
        .catch(() => undefined);
    this.bgmTimer = window.setInterval(() => this.playBeat(), 420);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.hush(); void this.ctx?.suspend(); } else void this.ctx?.resume();
    });
  }

  applyVolume(): void {
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.settings().volume * 0.9, this.ctx.currentTime, 0.1);
  }

  private tone(freq: number, at: number, dur: number, gain: number, type: OscillatorType = 'sine', to = freq): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + at;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.04, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  private noise(at: number, dur: number, gain: number, freq: number, type: BiquadFilterType = 'lowpass'): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + at;
    const buf = this.ctx.createBuffer(1, Math.ceil(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(0.3, dur / 3));
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
  }

  note(index: number, at = 0): void {
    const f = SCALE[((index % SCALE.length) + SCALE.length) % SCALE.length] as number;
    this.tone(f, at, 0.42, 0.16, 'triangle');
    this.tone(f * 2, at, 0.25, 0.04);
  }

  /** 1..n 一格一個音，越數越高 */
  count(n: number): void {
    for (let i = 0; i < n; i++) this.note(i, i * 0.13);
  }

  play(name: SfxName, pan = 0): void {
    if (!this.ctx || !this.master) return;
    const recorded = this.buffers.get(name);
    if (recorded) {
      const src = this.ctx.createBufferSource();
      src.buffer = recorded;
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-0.8, Math.min(0.8, pan));
      src.connect(p).connect(this.master);
      src.start();
      return;
    }
    const t = this.tone.bind(this);
    switch (name) {
      case 'bark': [0, 0.32].forEach((d) => { t(430, d, 0.16, 0.22, 'sawtooth', 190); this.noise(d, 0.12, 0.2, 1200); }); break;
      case 'knock': [0, 0.22, 0.44].forEach((d) => { t(190, d, 0.12, 0.45, 'sine', 110); this.noise(d, 0.05, 0.3, 900); }); break;
      case 'rain': this.noise(0, 2.6, 0.13, 2600, 'highpass'); [0.2, 0.7, 1.3, 1.9].forEach((d, i) => t(1250 - i * 130, d, 0.12, 0.05)); break;
      case 'cry': [0, 0.42, 0.84].forEach((d) => t(620, d, 0.36, 0.13, 'triangle', 380)); break;
      case 'snore': this.noise(0, 1, 0.16, 320); this.noise(1.2, 0.9, 0.09, 620); break;
      case 'grumble': [0, 0.3].forEach((d) => t(135, d, 0.26, 0.13, 'sawtooth', 88)); break;
      case 'effort': [0, 0.3, 0.6].forEach((d, i) => t(320 + i * 60, d, 0.22, 0.12, 'triangle', 480 + i * 70)); break;
      case 'music': [4, 2, 4, 7, 5, 4, 2, 0].forEach((n, i) => { t((SCALE[n] as number) * 2, i * 0.13, 0.2, 0.12, 'square'); }); break;
      case 'droop': t(520, 0, 0.8, 0.13, 'sine', 230); break;
      case 'hmm': t(280, 0, 0.35, 0.13, 'triangle', 340); t(340, 0.4, 0.4, 0.13, 'triangle', 420); break;
      case 'pop': t(420, 0, 0.1, 0.16, 'sine', 980); break;
      case 'yay': [0, 2, 4, 5].forEach((n, i) => this.note(n, i * 0.1)); break;
      case 'found': this.note(3); this.note(5, 0.12); break;
      case 'startle': t(480, 0, 0.22, 0.12, 'triangle', 900); break;
      case 'quack': [0, 0.24].forEach((d) => t(350, d, 0.17, 0.1, 'sawtooth', 240)); break;
      case 'drum': [0, 0.24, 0.48].forEach((d) => t(150, d, 0.22, 0.34, 'sine', 65)); break;
      case 'laugh': [0, 0.17, 0.34, 0.51].forEach((d) => t(520, d, 0.13, 0.12, 'triangle', 400)); break;
      case 'whoosh': this.noise(0, 0.5, 0.1, 900, 'bandpass'); break;
      case 'lid': t(300, 0, 0.1, 0.25, 'sine', 900); this.note(5, 0.1); break;
      case 'soft': t(330, 0, 0.3, 0.08, 'sine', 300); break;
    }
  }

  private playBeat(): void {
    const s = this.settings();
    if (!s.music || s.calm || document.hidden) return;
    const b = this.beat++;
    const g = this.duck;
    const melody = [0, -1, 2, -1, 3, -1, 2, -1, 4, -1, 3, -1, 2, -1, 1, -1, 0, -1, 2, -1, 4, -1, 5, -1, 4, -1, 2, -1, 1, -1, 0, -1];
    const n = melody[b % melody.length] as number;
    if (n >= 0) this.tone(SCALE[n] as number, 0, 0.7, 0.028 * g, 'triangle');
    if (this.layers >= 1 && b % 8 === 0) this.tone((SCALE[[0, 3, 4, 3][Math.floor(b / 8) % 4] as number] as number) / 2, 0, 1.6, 0.045 * g);
    if (this.layers >= 2 && b % 4 === 2) this.noise(0, 0.05, 0.03 * g, 5000, 'highpass');
    if (this.layers >= 3 && b % 16 === 12) { this.tone(1318.5, 0, 0.4, 0.016 * g); this.tone(1568, 0.14, 0.5, 0.016 * g); }
    if (this.layers >= 4 && b % 8 === 4) this.tone((SCALE[(b / 4) % 5] as number) * 1.5, 0, 0.5, 0.016 * g, 'sine');
  }

  line(id: LineId): void {
    const file = VOICE_FILES.get(id);
    if (file) this.playVoice([file], LINES[id], 'narrator');
    else this.speak(LINES[id]);
  }

  digit(n: number): void {
    this.speak(DIGITS[n] ?? String(n));
  }

  say(text: string): void { this.speak(text); }

  /** 先載好等一下要說的話，說的時候才不會慢半拍 */
  prepare(texts: readonly string[]): void {
    for (const t of texts) {
      for (const c of clipsFor(t)) {
        const url = TW_FILES.get(c.id);
        if (url) void this.voice(url);
      }
    }
  }

  /**
   * 說一句話，回傳大約需要幾毫秒。有台灣口音的錄音就播錄音，沒有才用裝置語音。
   * 新的一句直接取代舊的，孩子永遠不用等。
   */
  speak(text: string, who: Speaker = 'narrator', gain = 1): number {
    if (!text) return 0;
    const clips = clipsFor(text);
    const urls = clips.map((c) => TW_FILES.get(c.id) ?? '');
    const recorded = urls.length > 0 && urls.every(Boolean);
    const s = this.settings();
    if (s.voice && s.volume > 0) {
      if (recorded) this.playVoice(urls, text, who, gain);
      else this.device(text, who, gain);
    }
    return recorded ? clips.reduce((sum, c) => sum + c.ms, 0) + 150 : 350 + [...text].length * 235;
  }

  private voice(url: string): Promise<AudioBuffer | null> {
    let job = this.voices.get(url);
    if (!job) {
      job = fetch(url).then((r) => r.arrayBuffer()).then((b) => this.ctx?.decodeAudioData(b) ?? null).catch(() => null);
      this.voices.set(url, job);
      // 只留最近的，省記憶體
      if (this.voices.size > 24) this.voices.delete(this.voices.keys().next().value as string);
    }
    return job;
  }

  /** 一段接一段播；中途有新的話就停 */
  private playVoice(urls: readonly string[], text: string, who: Speaker, gain = 1): void {
    if (!this.settings().voice) return;
    this.hush();
    const turn = this.voiceTurn;
    void Promise.all(urls.map((u) => this.voice(u))).then((bufs) => {
      if (turn !== this.voiceTurn) return;
      const next = (i: number): void => {
        const buf = bufs[i];
        if (!buf || !this.ctx || !this.master || turn !== this.voiceTurn) return;
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const g = this.ctx.createGain();
        g.gain.value = gain;
        src.connect(g).connect(this.master);
        src.onended = () => next(i + 1);
        src.start();
        this.voiceSrc = src;
      };
      if (!this.ctx || !this.master || bufs.some((b) => !b)) this.device(text, who, gain);
      else next(0);
    });
  }

  private device(text: string, who: Speaker, gain = 1): void {
    if (!('speechSynthesis' in window)) return;
    this.hush();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = this.zhVoice?.lang ?? 'zh-TW';
    if (this.zhVoice) u.voice = this.zhVoice;
    u.rate = 0.88;
    u.pitch = who === 'kid' ? 1.45 : 1.1;
    u.volume = Math.min(1, this.settings().volume * gain);
    speechSynthesis.speak(u);
  }

  hush(): void {
    this.voiceTurn++;
    try { this.voiceSrc?.stop(); } catch { /* 已經播完 */ }
    this.voiceSrc = null;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  destroy(): void {
    if (this.bgmTimer !== null) clearInterval(this.bgmTimer);
    this.hush();
    void this.ctx?.close();
  }
}
