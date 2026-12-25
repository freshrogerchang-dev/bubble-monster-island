import * as Phaser from 'phaser';
import { version } from '../package.json';
import './style.css';
import { buildTextures } from './art/textures';
import { IslandAudio } from './audio/audio';
import { freshSave, loadSave, writeSave } from './core/save';
import { eventById } from './data/events';
import { playById } from './data/plays';
import { scenarioById } from './data/town';
import { IslandScene } from './scenes/IslandScene';
import type { Services } from './scenes/IslandScene';
import type { Park } from './park3d/Park';
import { Ui } from './ui/Ui';
import { keepFresh } from './update';

const params = new URLSearchParams(location.search);
/** ?speed=8 加速、?event=bark 指定第一個事件：檢查用，平常不會出現 */
const speed = Math.min(20, Math.max(1, Number(params.get('speed')) || 1));
const firstEvent = eventById(params.get('event') ?? '')?.id ?? null;
/** ?town=home.bedtime 直接演某一題 */
const firstTown = (scenarioById(params.get('town') ?? '') ?? playById(params.get('town') ?? ''))?.id ?? null;

const save = loadSave();
const audio = new IslandAudio(() => save.settings);
const dpr = (): number => Math.min(2, window.devicePixelRatio || 1);
const host = document.getElementById('game') as HTMLElement;
const uiRoot = document.getElementById('ui') as HTMLElement;
const size = (): [number, number] => [Math.round(window.innerWidth * dpr()), Math.round(window.innerHeight * dpr())];

const scene = new IslandScene();
let talking = false;
let park: Park | null = null;
let freeze = (): void => undefined;
let chosen: string | null = null;
/** 從家長後台直接去玩某一題 */
const go = (id: string): void => { const e = eventById(id)?.id; if (e) scene.begin(e); else void scene.openTown(id); };
const ui: Ui = new Ui(
  uiRoot, speed, (t) => audio.say(t),
  () => {
    if (talking || ui.modal) return;
    talking = true;
    if (park) { // 公園看到面板打開就會自己暫停
      void ui.talk().then(async (said) => {
        talking = false;
        scene.heard(said);
        if (said.need === 'stop') park?.close();
        if (said.need === 'rest') { audio.line('breathe'); await ui.rest(); }
      });
      return;
    }
    scene.scene.pause(); // 孩子說話時，島上的事都等一下
    void ui.talk().then((said) => { talking = false; scene.scene.resume(); scene.respond(said); });
  },
  () => { if (!ui.modal) void scene.openTown(); },
  () => {
    if (ui.modal && !ui.atStart) return;
    const start = ui.atStart;
    freeze(); // 看後台的時候不要自己換新版
    const now = start || (!park && !scene.busyNow);
    ui.parent(save, {
      onChange: () => { showText(); audio.applyVolume(); writeSave(save); },
      onReset: () => { Object.assign(save, freshSave()); writeSave(save); location.reload(); },
      onPlay: now ? (id) => {
        if (start) { chosen = id; document.querySelector<HTMLButtonElement>('.go')?.click(); } else go(id);
      } : null,
    });
  },
);

/** 3D 的程式和模型比較大，第一次進公園才載入。回傳演完幾段。 */
async function openPark(): Promise<number> {
  try {
    const { Park } = await import('./park3d/Park');
    park = new Park(uiRoot, ui, audio, save, speed);
    await park.open();
    return park.done;
  } catch (error) {
    console.error('[park]', error); // 裝置不支援 3D 時回到小鎮
    document.body.classList.remove('park');
    await ui.notice('這台裝置現在打不開 3D。請大人重新整理頁面，或更新瀏覽器再試一次。');
    return 0;
  } finally { park = null; }
}

const showText = (): void => { document.body.classList.toggle('no-text', !save.settings.zhuyin); };
showText();

const [w, h] = size();
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: host,
  backgroundColor: '#bfe3f2',
  scale: { mode: Phaser.Scale.NONE, width: w, height: h, zoom: 1 / dpr() },
  audio: { noAudio: true },
  input: { activePointers: 2 },
  banner: false,
});
game.registry.set('services', { audio, ui, save, speed, park: openPark } satisfies Services);

window.addEventListener('resize', () => {
  const [nw, nh] = size();
  game.scale.setZoom(1 / dpr());
  game.scale.resize(nw, nh);
});

async function boot(): Promise<void> {
  if (!game.isBooted) await new Promise<void>((r) => game.events.once(Phaser.Core.Events.READY, () => r()));
  performance.mark('phaser');
  await buildTextures(game);
  performance.mark('art');
  game.scene.add('island', scene, true);
  document.body.classList.add('ready');
  freeze = keepFresh();
  const way = await ui.start(version);
  freeze();
  audio.unlock();
  audio.play('yay');
  scene.begin(firstEvent);
  if (chosen) go(chosen);
  else if (way === 'park3d') void scene.openTown('park3d');
  else if (firstTown) void scene.openTown(firstTown);
}
boot().catch((error: unknown) => {
  console.error('[boot]', error);
  document.body.classList.add('failed');
});

declare global { interface Window { __island?: () => Record<string, unknown>; __park?: () => Record<string, unknown> | null } }
window.__island = () => scene.inspect();
window.__park = () => park?.inspect() ?? null;
