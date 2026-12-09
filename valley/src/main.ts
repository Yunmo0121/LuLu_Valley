import Phaser from 'phaser';
import look from './data/look.json';
import { setupHud } from './hud';
import { speedFrom } from './logic/clock';
import { HouseScene } from './scenes/HouseScene';
import { ValleyScene } from './scenes/ValleyScene';

const args = [speedFrom(location.search), localStorage, look] as const;

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#d4ece8',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  scene: [new ValleyScene(...args), new HouseScene(...args)],
});

setupHud((id) => game.events.emit('pick', id));
const refresh = () => game.events.emit('refresh');
window.addEventListener('focus', refresh);
window.addEventListener('storage', refresh);
