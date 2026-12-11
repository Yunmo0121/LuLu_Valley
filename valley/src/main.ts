import Phaser from 'phaser';
import './fonts';
import look from './data/look.json';
import { setupHud } from './hud';
import { Grade } from './look/grade';
import { isMuted, startSoundOnFirstInput, toggleMute } from './sound';
import { speedFrom } from './logic/clock';
import { hourFrom } from './logic/daylight';
import { weatherFrom } from './logic/weather';
import { homeFrom } from './logic/home';
import { loadFarm, saveKey } from './logic/storage';
import { HouseScene } from './scenes/HouseScene';
import { TitleScene } from './scenes/TitleScene';
import { ValleyScene } from './scenes/ValleyScene';
import { FarmScene } from './scenes/FarmScene';
import { ShopScene } from './scenes/ShopScene';
import { WindmillScene } from './scenes/WindmillScene';
import { t } from './i18n/t';

const args = [speedFrom(location.search), localStorage, look] as const;
const farmFirst = new URLSearchParams(location.search).has('farm') || location.hash === '#farm';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#d4ece8',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  pipeline: { Grade } as unknown as Phaser.Types.Core.PipelineConfig,
  // ?farm opens straight into Lulu Farm, which is also how phones get there
  scene: farmFirst
    ? [new FarmScene(args[0], args[1]), new TitleScene(), new ValleyScene(...args), new HouseScene(...args), new ShopScene(...args), new WindmillScene(...args)]
    : [new TitleScene(), new ValleyScene(...args), new HouseScene(...args), new FarmScene(args[0], args[1]), new ShopScene(...args), new WindmillScene(...args)],
});

// ?home=cottage|house previews a later home without touching the save
game.registry.set('home', homeFrom(location.search) ?? loadFarm(localStorage, saveKey(args[0])).home);
game.registry.set('hour', hourFrom(location.search));
game.registry.set('weather', weatherFrom(location.search));
setupHud({ pick: (id) => game.events.emit('pick', id), toggleSound: toggleMute, muted: isMuted() });
startSoundOnFirstInput();
// the valley needs a desktop window, the farm doesn't
const narrow = document.getElementById('narrow')!;
const toFarm = document.createElement('a');
toFarm.className = 'toFarm btn';
toFarm.href = '?farm';
toFarm.textContent = t('farm.openFarm');
narrow.appendChild(toFarm);
const turn = document.createElement('div');
turn.id = 'turnHint';
turn.textContent = t('farm.turn');
document.body.appendChild(turn);
const refresh = () => game.events.emit('refresh');
window.addEventListener('focus', refresh);
window.addEventListener('storage', refresh);
// the mini-games say when they've paid into the wallet
window.addEventListener('message', (e) => {
  if (e.data?.type === 'deposit') refresh();
});
