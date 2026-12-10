import Phaser from 'phaser';
import type { Weather } from '../logic/weather';
import { bayer } from '../look/noise';
import type { ValleyMap } from '../map/tmx';
import { setRain } from '../sound';

const DEPTH = 1e6 - 1;

export function addWeather(scene: Phaser.Scene, map: ValleyMap, weather: Weather, hour: () => number): void {
  setRain(weather === 'rain');
  scene.events.once('shutdown', () => setRain(false));
  if (weather === 'rain') rain(scene, map);
  if (weather === 'mist') mist(scene, map, hour);
}

function rain(scene: Phaser.Scene, map: ValleyMap) {
  const s = map.tileWidth / 32;
  if (!scene.textures.exists('drop')) {
    const g = scene.add.graphics().fillStyle(0xeef3ff).fillRect(0, 0, 1, 6);
    g.generateTexture('drop', 1, 6);
    g.clear().lineStyle(1, 0xdfe8ff, 1).strokeEllipse(4, 2, 7, 3);
    g.generateTexture('ripple', 8, 4);
    g.destroy();
  }
  const view = () => scene.cameras.main.worldView;
  // Drops start anywhere along a line above the visible view; the line follows the camera.
  const line = new Phaser.Geom.Rectangle(0, 0, 1, 1);
  const drops = scene.add
    .particles(0, 0, 'drop', {
      emitZone: { type: 'random', source: line, quantity: 0 },
      speedY: { min: 150, max: 190 },
      speedX: -30,
      lifespan: 900,
      frequency: 10,
      quantity: 3,
      alpha: { start: 0.85, end: 0.4 },
      scaleX: s,
      scaleY: s * 1.5,
    })
    .setDepth(DEPTH);
  // Splashes land where the player can see them.
  scene.time.addEvent({
    delay: 70,
    loop: true,
    callback: () => {
      const v = view();
      const r = scene.add.image(v.x + Math.random() * v.width, v.y + Math.random() * v.height, 'ripple').setScale(s).setAlpha(0.6).setDepth(-1);
      scene.tweens.add({ targets: r, scale: s * 1.8, alpha: 0, duration: 500, onComplete: () => r.destroy() });
    },
  });
  const follow = () => {
    const v = view();
    drops.setPosition(v.x + 20, v.y - 30);
    line.width = v.width;
  };
  follow();
  scene.events.on('update', follow);
  scene.events.once('shutdown', () => scene.events.off('update', follow));
}

// Banks of white fog drifting across the valley, thinning as the morning goes on.
function mist(scene: Phaser.Scene, map: ValleyMap, hour: () => number) {
  if (!scene.textures.exists('fog')) {
    const w = 160;
    const h = 60;
    const tex = scene.textures.createCanvas('fog', w, h)!;
    tex.context.fillStyle = '#ffffff';
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const r = Math.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2));
        if (r < 1 && bayer(x, y) < (1 - r) * 1.4) tex.context.fillRect(x, y, 1, 1);
      }
    }
    tex.refresh();
  }
  const W = map.width * map.tileWidth;
  const H = map.height * map.tileHeight;
  const banks: Phaser.GameObjects.Image[] = [];
  for (let i = 0; i < 14; i++) {
    const b = scene.add.image(Math.random() * W, Math.random() * H, 'fog').setDepth(DEPTH).setScale(map.tileWidth / 16);
    banks.push(b);
  }
  const drift = (_t: number, delta: number) => {
    // Thick at dawn, gone by half past nine.
    const thick = Math.max(0, Math.min(1, (9.5 - hour()) / 2.5));
    for (const b of banks) {
      b.x += delta * 0.004;
      if (b.x > W + 80) b.x = -80;
      b.setAlpha(0.35 * thick);
    }
  };
  scene.events.on('update', drift);
  scene.events.once('shutdown', () => scene.events.off('update', drift));
}
