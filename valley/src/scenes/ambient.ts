import Phaser from 'phaser';
import { bayer } from '../look/noise';
import type { Look } from '../look/types';
import { objectTile, toScreen } from '../map/iso';
import type { ValleyMap } from '../map/tmx';

// Small moving things that make the valley feel alive. None of it affects
// gameplay, so it lives apart from the scene's logic.
export function addAmbient(scene: Phaser.Scene, map: ValleyMap, look: Look): void {
  makeTextures(scene, look);
  sparkles(scene, map);
  petals(scene, map);
  butterflies(scene, map);
  clouds(scene, map);
}

function makeTextures(scene: Phaser.Scene, look: Look) {
  const g = scene.add.graphics();
  g.fillStyle(0xffffff).fillRect(0, 0, 3, 1).fillRect(1, -1, 1, 3);
  g.generateTexture('spark', 3, 2);
  g.clear().fillStyle(0xffc8dd).fillRect(0, 0, 2, 2).fillStyle(0xf7a1c4).fillRect(1, 1, 1, 1);
  g.generateTexture('petal', 2, 2);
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
    const p = toScreen(map, objectTile(map, o.x, o.y));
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
    const home = toScreen(map, { tx: Phaser.Math.Between(4, 26), ty: Phaser.Math.Between(4, 26) });
    const fly = scene.add.image(home.x, home.y, 'fly-open').setDepth(9999);
    const phase = Math.random() * 10;
    scene.events.on('update', (time: number) => {
      const t = time / 1000 + phase;
      fly.setPosition(Math.round(home.x + Math.sin(t * 0.4) * 60 + Math.sin(t * 1.7) * 8), Math.round(home.y - 30 + Math.cos(t * 0.5) * 30 + Math.sin(t * 3) * 4));
      fly.setTexture(Math.floor(time / 140 + phase) % 2 ? 'fly-open' : 'fly-shut');
    });
  }
}

function clouds(scene: Phaser.Scene, map: ValleyMap) {
  const width = ((map.width + map.height) * map.tileWidth) / 2;
  const height = ((map.width + map.height) * map.tileHeight) / 2;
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
