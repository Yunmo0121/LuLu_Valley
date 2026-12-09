import Phaser from 'phaser';
import { bayer } from '../look/noise';
import type { Look } from '../look/types';
import { toScreen } from '../map/grid';
import type { ValleyMap } from '../map/tmx';

// Small moving things that make the valley feel alive. None of it affects
// gameplay, so it lives apart from the scenes' logic.
export function addOutdoor(scene: Phaser.Scene, map: ValleyMap, look: Look): void {
  makeTextures(scene, look);
  sparkles(scene, map);
  petals(scene, map);
  butterflies(scene, map);
  clouds(scene, map);
  windmills(scene, map);
  smoke(scene, map);
  ducks(scene, map);
  foam(scene, map);
}

export function addIndoor(scene: Phaser.Scene, map: ValleyMap): void {
  fire(scene, map);
}

// Offsets from an object's bottom-centre anchor to a spot on its drawing,
// matching the art made by draw_objects.py.
const HUB = { x: -1, y: -104 };
const CHIMNEYS: Record<string, { x: number; y: number }> = {
  house_home: { x: 57, y: -276 },
  house_small: { x: 57, y: -206 },
};
const HEARTH = { y: -16 };

// Per-frame effects must stop with their scene, or a restarted scene would keep
// driving objects that no longer exist.
function onUpdate(scene: Phaser.Scene, fn: (time: number) => void) {
  scene.events.on('update', fn);
  scene.events.once('shutdown', () => scene.events.off('update', fn));
}

const named = (map: ValleyMap, name: string) => map.objects.filter((o) => o.name === name);

function windmills(scene: Phaser.Scene, map: ValleyMap) {
  for (const o of named(map, 'windmill')) {
    const blades = scene.add.image(o.x + HUB.x, o.y + HUB.y, 'objects/windmill_blades.png').setDepth(o.y + 0.1);
    scene.tweens.add({ targets: blades, angle: 360, duration: 9000, repeat: -1 });
  }
}

function smoke(scene: Phaser.Scene, map: ValleyMap) {
  for (const o of map.objects.filter((o) => CHIMNEYS[o.name])) {
    const chimney = CHIMNEYS[o.name];
    scene.add
      .particles(o.x + chimney.x, o.y + chimney.y, 'puff', {
        lifespan: 3200,
        speedX: { min: 2, max: 8 },
        speedY: { min: -14, max: -9 },
        scale: { start: 1, end: 2 },
        alpha: { start: 0.9, end: 0 },
        frequency: 700,
      })
      .setDepth(9997);
  }
}

function ducks(scene: Phaser.Scene, map: ValleyMap) {
  for (const spot of map.areas.filter((a) => a.type === 'ducks')) {
    const family = [
      scene.add.image(0, 0, 'objects/duck.png'),
      scene.add.image(0, 0, 'objects/duckling.png'),
      scene.add.image(0, 0, 'objects/duckling.png'),
    ];
    onUpdate(scene, (time: number) => {
      family.forEach((d, k) => {
        const t = time / 6000 - k * 0.09;
        const x = spot.x + Math.cos(t) * 64;
        const y = spot.y + Math.sin(t) * 22 + Math.sin(time / 300 + k) * 0.6;
        d.setPosition(Math.round(x), Math.round(y)).setDepth(y).setFlipX(Math.sin(t) < 0);
      });
    });
  }
}

function foam(scene: Phaser.Scene, map: ValleyMap) {
  for (const o of named(map, 'waterfall')) {
    scene.add
      .particles(o.x, o.y - 8, 'spark', {
        x: { min: -o.width * 0.4, max: o.width * 0.4 },
        lifespan: 700,
        speedY: { min: -18, max: -6 },
        speedX: { min: -10, max: 10 },
        gravityY: 40,
        alpha: { start: 1, end: 0 },
        frequency: 60,
      })
      .setDepth(o.y + 1);
  }
}

function makeTextures(scene: Phaser.Scene, look: Look) {
  if (scene.textures.exists('spark')) return;
  const g = scene.add.graphics();
  g.fillStyle(0xffffff).fillRect(0, 0, 3, 1).fillRect(1, -1, 1, 3);
  g.generateTexture('spark', 3, 2);
  g.clear().fillStyle(0xffc8dd).fillRect(0, 0, 2, 2).fillStyle(0xf7a1c4).fillRect(1, 1, 1, 1);
  g.generateTexture('petal', 2, 2);
  g.clear().fillStyle(0xffffff).fillRect(1, 0, 3, 5).fillRect(0, 1, 5, 3);
  g.generateTexture('puff', 5, 5);
  for (const [key, wide] of [['fly-open', true], ['fly-shut', false]] as const) {
    g.clear().fillStyle(0x4e342e).fillRect(2, 1, 1, 3);
    g.fillStyle(0xfff3a6);
    if (wide) g.fillRect(0, 0, 2, 2).fillRect(3, 0, 2, 2).fillRect(0, 2, 2, 1).fillRect(3, 2, 2, 1);
    else g.fillRect(1, 0, 1, 3).fillRect(3, 0, 1, 3);
    g.generateTexture(key, 5, 4);
  }
  g.destroy();

  // A dithered blob reads as a soft shadow while staying pixel-crisp.
  const w = 220;
  const h = 110;
  const tex = scene.textures.createCanvas('cloud', w, h)!;
  const shadow = Phaser.Display.Color.HexStringToColor(look.shadow);
  tex.context.fillStyle = `rgb(${shadow.red},${shadow.green},${shadow.blue})`;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (x - w / 2) / (w / 2);
      const dy = (y - h / 2) / (h / 2);
      const lump = Math.sin(x * 0.07) * 0.12 + Math.cos(y * 0.11) * 0.1;
      const r = Math.hypot(dx, dy) + lump;
      if (r < 1 && bayer(x, y) < 1 - r) tex.context.fillRect(x, y, 1, 1);
    }
  }
  tex.refresh();
}

function waterPoints(map: ValleyMap) {
  const pts: { x: number; y: number }[] = [];
  map.ground.forEach((gid, i) => {
    if (map.tiles.get(gid)?.collides) pts.push(toScreen(map, { tx: (i % map.width) + 0.5, ty: Math.floor(i / map.width) + 0.5 }));
  });
  return pts;
}

function sparkles(scene: Phaser.Scene, map: ValleyMap) {
  const water = waterPoints(map);
  for (let i = 0; i < 36; i++) {
    const s = scene.add.image(0, 0, 'spark').setDepth(-2).setAlpha(0);
    const twinkle = () => {
      const p = Phaser.Utils.Array.GetRandom(water);
      s.setPosition(Math.round(p.x + Phaser.Math.Between(-20, 20)), Math.round(p.y + Phaser.Math.Between(-8, 8)));
      scene.tweens.add({ targets: s, alpha: 0.9, duration: 500, yoyo: true, delay: Phaser.Math.Between(0, 4000), onComplete: twinkle });
    };
    twinkle();
  }
}

function petals(scene: Phaser.Scene, map: ValleyMap) {
  for (const o of map.objects) {
    if (o.name !== 'tree_cherry' && o.name !== 'cherry_swing') continue;
    const p = { x: o.x, y: o.y };
    scene.add
      .particles(p.x, p.y - o.height * 0.6, 'petal', {
        x: { min: -o.width * 0.35, max: o.width * 0.35 },
        y: { min: -10, max: 10 },
        lifespan: 5000,
        speedX: { min: -6, max: 14 },
        speedY: { min: 8, max: 16 },
        alpha: { start: 1, end: 0 },
        frequency: 700,
      })
      .setDepth(p.y + 1);
  }
}

function butterflies(scene: Phaser.Scene, map: ValleyMap) {
  for (let i = 0; i < 4; i++) {
    const home = toScreen(map, { tx: Phaser.Math.Between(6, map.width - 6), ty: Phaser.Math.Between(9, map.height - 4) });
    const fly = scene.add.image(home.x, home.y, 'fly-open').setDepth(9999);
    const phase = Math.random() * 10;
    onUpdate(scene, (time: number) => {
      const t = time / 1000 + phase;
      fly.setPosition(Math.round(home.x + Math.sin(t * 0.4) * 60 + Math.sin(t * 1.7) * 8), Math.round(home.y - 30 + Math.cos(t * 0.5) * 30 + Math.sin(t * 3) * 4));
      fly.setTexture(Math.floor(time / 140 + phase) % 2 ? 'fly-open' : 'fly-shut');
    });
  }
}

function clouds(scene: Phaser.Scene, map: ValleyMap) {
  const width = map.width * map.tileWidth;
  const height = map.height * map.tileHeight;
  for (let i = 0; i < 3; i++) {
    const cloud = scene.add.image(0, 0, 'cloud').setAlpha(0.1).setDepth(9998);
    const drift = () => {
      const y = Phaser.Math.Between(0, height);
      cloud.setPosition(-200, y);
      scene.tweens.add({ targets: cloud, x: width + 200, y: y + 120, duration: 90_000, delay: i * 30_000, onComplete: drift });
    };
    drift();
  }
}

function fire(scene: Phaser.Scene, map: ValleyMap) {
  for (const o of named(map, 'fireplace')) {
    const glow = scene.add.ellipse(o.x, o.y + HEARTH.y + 20, 150, 70, 0xffb347, 0.12).setDepth(-0.5);
    scene.tweens.add({ targets: glow, alpha: 0.05, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const flame = scene.add.graphics().setDepth(o.y + 0.1);
    onUpdate(scene, (time: number) => {
      flame.clear();
      for (let k = 0; k < 7; k++) {
        const x = o.x - 12 + k * 4;
        const h = 6 + Math.round(5 * Math.abs(Math.sin(time / 110 + k * 1.7)));
        flame.fillStyle(0xff8a3d).fillRect(x, o.y + HEARTH.y - h, 3, h);
        flame.fillStyle(0xffd84d).fillRect(x + 1, o.y + HEARTH.y - h + 3, 1, h - 3);
      }
    });
  }
}
