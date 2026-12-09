import Phaser from 'phaser';
import { setupHud } from './hud';
import { speedFrom } from './logic/clock';
import { lookFrom } from './look/pick';
import { ValleyScene } from './scenes/ValleyScene';

const scene = new ValleyScene(speedFrom(location.search), localStorage, lookFrom(location.search));
setupHud((id) => scene.switchTo(id));

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#d4ece8',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  scene,
});
