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

const args = [speedFrom(location.search), localStorage, look] as const;

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#d4ece8',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  pipeline: { Grade } as unknown as Phaser.Types.Core.PipelineConfig,
  scene: [new TitleScene(), new ValleyScene(...args), new HouseScene(...args)],
});

// ?home=cottage or ?home=house previews a later home without touching the save.
game.registry.set('home', homeFrom(location.search) ?? loadFarm(localStorage, saveKey(args[0])).home);
game.registry.set('hour', hourFrom(location.search));
game.registry.set('weather', weatherFrom(location.search));
setupHud({ pick: (id) => game.events.emit('pick', id), toggleSound: toggleMute, muted: isMuted() });
startSoundOnFirstInput();
const refresh = () => game.events.emit('refresh');
window.addEventListener('focus', refresh);
window.addEventListener('storage', refresh);
