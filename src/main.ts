import * as Phaser from 'phaser';
import './style.css';
import { buildTextures } from './art/textures';
import { IslandAudio } from './audio/audio';
import { freshSave, loadSave, writeSave } from './core/save';
import { eventById } from './data/events';
import { scenarioById } from './data/town';
import { IslandScene } from './scenes/IslandScene';
import type { Services } from './scenes/IslandScene';
import { Ui } from './ui/Ui';

const params = new URLSearchParams(location.search);
/** ?speed=8 加速、?event=bark 指定第一個事件：檢查用，平常不會出現 */
const speed = Math.min(20, Math.max(1, Number(params.get('speed')) || 1));
const firstEvent = eventById(params.get('event') ?? '')?.id ?? null;
/** ?town=home.bedtime 直接演某一題 */
const firstTown = scenarioById(params.get('town') ?? '')?.id ?? null;

const save = loadSave();
const audio = new IslandAudio(() => save.settings);
const dpr = (): number => Math.min(2, window.devicePixelRatio || 1);
const host = document.getElementById('game') as HTMLElement;
const uiRoot = document.getElementById('ui') as HTMLElement;
const size = (): [number, number] => [Math.round(window.innerWidth * dpr()), Math.round(window.innerHeight * dpr())];

const scene = new IslandScene();
let talking = false;
const ui: Ui = new Ui(
  uiRoot, speed, (t) => audio.say(t),
  () => {
    if (talking || ui.modal) return;
    talking = true;
    scene.scene.pause(); // 孩子說話時，島上的事都等一下
    void ui.talk().then((said) => { talking = false; scene.scene.resume(); scene.respond(said); });
  },
  () => { if (!ui.modal) void scene.openTown(); },
  () => {
    if (ui.modal) return;
    ui.parent(save, () => { showText(); audio.applyVolume(); writeSave(save); }, () => { Object.assign(save, freshSave()); writeSave(save); location.reload(); });
  },
);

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
game.registry.set('services', { audio, ui, save, speed } satisfies Services);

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
  await ui.start();
  audio.unlock();
  audio.play('yay');
  scene.begin(firstEvent);
  if (firstTown) void scene.openTown(firstTown);
}
boot().catch((error: unknown) => {
  console.error('[boot]', error);
  document.body.classList.add('failed');
});

declare global { interface Window { __island?: () => Record<string, unknown> } }
window.__island = () => scene.inspect();
