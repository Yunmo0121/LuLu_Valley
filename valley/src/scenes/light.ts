import Phaser from 'phaser';
import { darkness, hourOf, lightAt, mix } from '../logic/daylight';
import type { Weather } from '../logic/weather';
import type { ValleyMap } from '../map/tmx';

// Where light spills out of a home at night, from its bottom-centre anchor, in game pixels.
const WINDOWS: Record<string, { x: number; y: number; size: number }[]> = {
  lu_home: [{ x: 0, y: -14, size: 30 }],
  cottage: [{ x: 0, y: -14, size: 26 }],
  house_home: [{ x: 0, y: -16, size: 30 }],
};

// The 噜家 room picture's lantern, in game pixels.
const LANTERN = { x: 95, y: 20 };

const ABOVE_ALL = 1e6;

// Tints the whole valley by the real time of day. ?hour= in the address pins a time.
// A grey-blue wash on rainy days, on top of the time of day.
const RAIN_LIGHT = 0x9ea8c8;

export function addDaylight(scene: Phaser.Scene, map: ValleyMap, weather: Weather, pinned?: number): void {
  makeGlow(scene);
  const hour = () => pinned ?? hourOf(new Date());
  const shade = scene.add.rectangle(0, 0, 1, 1, 0xffffff).setOrigin(0).setDepth(ABOVE_ALL).setBlendMode(Phaser.BlendModes.MULTIPLY);
  const lamps = homeLamps(scene, map);
  const flies = fireflies(scene, map);
  const tick = () => {
    const view = scene.cameras.main.worldView;
    shade.setPosition(view.x - 2, view.y - 2).setSize(view.width + 4, view.height + 4);
    const h = hour();
    shade.fillColor = weather === 'rain' ? mix(lightAt(h), RAIN_LIGHT, 0.45) : lightAt(h);
    const dark = Math.min(1, darkness(h) + (weather === 'rain' ? 0.3 : 0));
    for (const l of lamps) l.setAlpha(dark * (0.75 + Math.sin(scene.time.now / 400 + l.x) * 0.08));
    for (const f of flies) f.setVisible(dark > 0.5);
  };
  tick();
  scene.events.on('update', tick);
  scene.events.once('shutdown', () => scene.events.off('update', tick));
}

function homeLamps(scene: Phaser.Scene, map: ValleyMap) {
  const lamps: Phaser.GameObjects.Image[] = [];
  for (const o of map.objects) {
    for (const w of WINDOWS[o.name] ?? []) {
      const glow = scene.add
        .image(o.x + w.x, o.y + w.y, 'glow')
        .setDisplaySize(w.size * 2, w.size * 1.4)
        .setTint(0xffc777)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(ABOVE_ALL + 1);
      lamps.push(glow);
    }
  }
  return lamps;
}

// Little lights drifting over the grass after dark.
function fireflies(scene: Phaser.Scene, map: ValleyMap) {
  const w = map.width * map.tileWidth;
  const h = map.height * map.tileHeight;
  const flies: Phaser.GameObjects.Image[] = [];
  for (let i = 0; i < 26; i++) {
    const f = scene.add
      .image(Phaser.Math.Between(40, w - 40), Phaser.Math.Between(40, h - 40), 'glow')
      .setDisplaySize(6, 6)
      .setTint(0xe8ff9a)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(ABOVE_ALL + 1)
      .setVisible(false);
    scene.tweens.add({
      targets: f,
      x: f.x + Phaser.Math.Between(-30, 30),
      y: f.y + Phaser.Math.Between(-20, 20),
      alpha: { from: 0.2, to: 1 },
      duration: Phaser.Math.Between(2200, 4200),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    flies.push(f);
  }
  return flies;
}

// Inside 噜家: the lantern glows and flickers, a warm halo sits behind the room,
// and specks of dust drift through the light.
export function addRoomLight(scene: Phaser.Scene, map: ValleyMap): void {
  if (!map.pictures.length) return;
  makeGlow(scene);
  const w = map.width * map.tileWidth;
  const h = map.height * map.tileHeight;
  scene.add
    .image(w / 2, h / 2 + 6, 'glow')
    .setDisplaySize(w * 2.2, h * 1.9)
    .setTint(0xb86a3c)
    .setAlpha(0.55)
    .setDepth(-10);
  const lamp = scene.add
    .image(LANTERN.x, LANTERN.y, 'glow')
    .setDisplaySize(60, 46)
    .setTint(0xffc46b)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDepth(ABOVE_ALL);
  scene.tweens.add({ targets: lamp, alpha: { from: 0.3, to: 0.45 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  for (let i = 0; i < 14; i++) {
    const mote = scene.add
      .image(0, 0, 'glow')
      .setDisplaySize(2, 2)
      .setTint(0xfff1c9)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(ABOVE_ALL);
    const drift = () => {
      mote.setPosition(Phaser.Math.Between(30, w - 30), Phaser.Math.Between(30, h - 20)).setAlpha(0);
      scene.tweens.add({
        targets: mote,
        y: mote.y - Phaser.Math.Between(10, 24),
        x: mote.x + Phaser.Math.Between(-8, 8),
        alpha: { from: 0, to: 0.8 },
        duration: Phaser.Math.Between(2600, 4800),
        yoyo: true,
        delay: Phaser.Math.Between(0, 3000),
        onComplete: drift,
      });
    };
    drift();
  }
}

export function makeGlow(scene: Phaser.Scene) {
  if (scene.textures.exists('glow')) return;
  const size = 64;
  const tex = scene.textures.createCanvas('glow', size, size)!;
  const g = tex.context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  tex.context.fillStyle = g;
  tex.context.fillRect(0, 0, size, size);
  tex.refresh();
}
