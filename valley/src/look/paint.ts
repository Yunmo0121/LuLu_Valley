import type { ValleyMap } from '../map/tmx';
import { bayer, hash, valueNoise } from './noise';
import type { Look } from './types';

export type Rgb = [number, number, number];
type Group = 'grass' | 'water' | 'soil' | 'path' | 'hill' | 'slope' | 'cliff' | 'far' | 'edge';

export const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;

const NEIGHBOURS = [
  [-1, 0], [1, 0], [0, -1], [0, 1],
  [-1, -1], [1, -1], [-1, 1], [1, 1],
] as const;

function groupOf(kind: string | undefined): Group {
  if (kind === undefined) return 'edge';
  if (kind.startsWith('water')) return 'water';
  if (kind.startsWith('grass')) return 'grass';
  return kind as Group;
}

// Share of water in the 5x5 tiles around each tile: high in the middle of a
// pond, low near its banks. Blended between tiles it shades deep water smoothly.
function waterDepth(map: ValleyMap, groups: Group[]): number[] {
  return groups.map((_, i) => {
    const x = i % map.width;
    const y = Math.floor(i / map.width);
    let wet = 0;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = Math.min(map.width - 1, Math.max(0, x + dx));
        const ny = Math.min(map.height - 1, Math.max(0, y + dy));
        if (groups[ny * map.width + nx] === 'water') wet++;
      }
    }
    return wet / 25;
  });
}

// For every bank tile (slope or cliff): where its run starts and how tall it is,
// so a bank is shaded as one face rather than tile by tile.
function slopeRuns(map: ValleyMap, groups: Group[]): { top: number; rows: number }[] {
  const runs = groups.map(() => ({ top: 0, rows: 1 }));
  for (let x = 0; x < map.width; x++) {
    let y = 0;
    while (y < map.height) {
      const bank = groups[y * map.width + x];
      if (bank !== 'slope' && bank !== 'cliff') {
        y++;
        continue;
      }
      const top = y;
      while (y < map.height && groups[y * map.width + x] === bank) y++;
      for (let k = top; k < y; k++) runs[k * map.width + x] = { top, rows: y - top };
    }
  }
  return runs;
}

export interface Painting {
  width: number;
  height: number;
  pixels: Uint8ClampedArray<ArrayBuffer>;
}

// Paints the whole ground pixel by pixel from the Tiled data, so shores, paths
// and hill banks blend into each other instead of showing tile seams.
export function paintGround(map: ValleyMap, look: Look): Painting {
  const width = map.width * map.tileWidth;
  const height = map.height * map.tileHeight;
  const pixels = new Uint8ClampedArray(width * height * 4);
  const kinds = map.ground.map((gid) => map.tiles.get(gid)?.kind);
  const groups = kinds.map(groupOf);
  const depth = waterDepth(map, groups);
  const runs = slopeRuns(map, groups);
  const c = {
    grass: look.grass.map(rgb),
    flowers: look.flowers.map(rgb),
    water: look.water.map(rgb),
    sand: look.sand.map(rgb),
    soil: look.soil.map(rgb),
    path: look.path.map(rgb),
    sky: look.sky.map(rgb),
    mountains: look.mountains.map(rgb),
    treeline: look.treeline.map(rgb),
    rock: look.rock.map(rgb),
  };

  // Bilinear blend of "is this tile X" between tile centres. Thresholding it at
  // 0.5 rounds the corners of ponds, streams and paths into smooth curves.
  const blend = (value: (x: number, y: number) => number, tx: number, ty: number) => {
    const x0 = Math.floor(tx - 0.5);
    const y0 = Math.floor(ty - 0.5);
    const sx = tx - 0.5 - x0;
    const sy = ty - 0.5 - y0;
    const v = (x: number, y: number) => value(Math.min(map.width - 1, Math.max(0, x)), Math.min(map.height - 1, Math.max(0, y)));
    const top = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * sx;
    const bottom = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * sx;
    return top + (bottom - top) * sy;
  };
  const field = (want: Group, tx: number, ty: number) => blend((x, y) => (groupAt(x, y) === want ? 1 : 0), tx, ty);
  const deepAt = (tx: number, ty: number) => blend((x, y) => depth[y * map.width + x], tx, ty);

  const groupAt = (x: number, y: number): Group =>
    x < 0 || y < 0 || x >= map.width || y >= map.height ? 'edge' : groups[y * map.width + x];
  const raised = (g: Group) => g === 'hill' || g === 'slope' || g === 'cliff' || g === 'far';

  // Distance (in tiles) from a point inside tile (x, y) to the nearest neighbour of a given group.
  function near(x: number, y: number, fx: number, fy: number, want: (g: Group) => boolean): number {
    let best = Infinity;
    for (const [dx, dy] of NEIGHBOURS) {
      if (!want(groupAt(x + dx, y + dy))) continue;
      const ex = dx < 0 ? fx : dx > 0 ? 1 - fx : 0;
      const ey = dy < 0 ? fy : dy > 0 ? 1 - fy : 0;
      best = Math.min(best, dx && dy ? Math.hypot(ex, ey) : ex + ey);
    }
    return best;
  }

  function grassAt(px: number, py: number, lift: number): Rgb {
    const d = bayer(px, py);
    // Noise in pixel space gives soft, organic patches; in tile space they came out blocky.
    const patches = valueNoise(px / 56, py / 40) * 0.7 + valueNoise(px / 14, py / 10) * 0.3;
    const tone = Math.min(2, Math.max(0, Math.floor(patches * 3 - lift + (d - 0.5) * 0.5)));
    if (hash(px, py) < 0.02) return c.grass[3];
    if (hash(px, py + 1) < 0.02) return c.grass[0];
    return c.grass[tone];
  }

  function far(px: number, py: number): Rgb {
    const d = bayer(px, py);
    const back = 58 - 22 * Math.abs(Math.sin(px / 90 + 0.6)) - 8 * Math.abs(Math.sin(px / 31));
    const front = 46 + 40 * Math.pow(Math.abs(Math.cos(px / 120)), 1.5) - 10 * Math.abs(Math.sin(px / 27));
    const trees = 106 + 4 * Math.sin(px / 6) + 3 * Math.sin(px / 2.3);
    if (py > trees) return c.treeline[py > trees + 8 || hash(px, py) < 0.2 ? 1 : 0];
    if (py > front) return c.mountains[py < front + 2 ? 1 : 2];
    if (py > back) return c.mountains[py < back + 2 ? 0 : 1];
    return c.sky[py / 70 + (d - 0.5) * 0.3 > 0.6 ? 1 : 0];
  }

  function slope(px: number, py: number, x: number, y: number): Rgb {
    const { top, rows } = runs[y * map.width + x];
    const u = (py - top * map.tileHeight) / (rows * map.tileHeight);
    const d = bayer(px, py);
    // A grassy bank: bright lip, then darker towards the foot, with tufts
    // hanging over in soft rows so it reads as a slope rather than a wall.
    const lip = 0.07 + Math.sin(px / 6 + top) * 0.025;
    if (u < lip) return c.grass[0];
    if (u < lip + 0.04) return c.grass[1];
    if (u > 0.94) return c.grass[3];
    const row = (py - top * map.tileHeight + Math.sin(px / 5 + top) * 2.5) % 14;
    if (row < 1.5) return c.grass[u < 0.5 ? 1 : 2];
    if (hash(px, py) < 0.025) return c.flowers[Math.floor(hash(px, py + 1) * c.flowers.length)];
    return c.grass[u + (d - 0.5) * 0.3 < 0.55 ? 2 : 3];
  }

  function cliff(px: number, py: number, x: number, y: number): Rgb {
    const { top, rows } = runs[y * map.width + x];
    const u = (py - top * map.tileHeight) / (rows * map.tileHeight);
    const lip = 0.08 + Math.sin(px / 5 + top) * 0.03;
    if (u < lip) return c.grass[1];
    if (u < lip + 0.03) return c.grass[3];
    // Vertical rock columns, lit on their left edge, like a weathered cliff face.
    const col = px + Math.floor(valueNoise(px / 20, py / 30) * 6);
    const w = 9 + Math.floor(hash(Math.floor(col / 11), top) * 5);
    const k = col % w;
    if (k === 0) return c.rock[3];
    if (k === 1) return c.rock[0];
    if (hash(px >> 1, py >> 2) < 0.06) return c.rock[3];
    return c.rock[u > 0.75 ? 2 : 1];
  }

  function ground(px: number, py: number): Rgb {
    const tx = px / map.tileWidth;
    const ty = py / map.tileHeight;
    const x = Math.floor(tx);
    const y = Math.floor(ty);
    const fx = tx - x;
    const fy = ty - y;
    const i = y * map.width + x;
    const group = groups[i];
    const d = bayer(px, py);
    const h = hash(px, py);

    if (group === 'far') {
      // Let the hills on either side curve down into the gap instead of a hard frame.
      const side = near(x, y, fx, fy, (g) => g === 'hill');
      const shoulder = 1.6 * Math.pow(1 - py / (4 * map.tileHeight), 2) + Math.sin(py / 9) * 0.05;
      if (side < shoulder - 0.06) return grassAt(px, py, 1.3);
      if (side < shoulder) return c.grass[2];
      return far(px, py);
    }
    if (group === 'slope') return slope(px, py, x, y);
    if (group === 'cliff') return cliff(px, py, x, y);
    if (group === 'hill') {
      // Lips where the hill top drops to lower ground at the sides or the bottom of the map.
      const drop = near(x, y, fx, fy, (g) => !raised(g) && g !== 'edge');
      if (drop < 0.05) return c.grass[3];
      if (drop < 0.1) return c.grass[0];
      return grassAt(px, py, 1.8);
    }

    // Soft shadow cast by a bank onto the ground right below it.
    const above = groupAt(x, y - 1);
    const underBank = (above === 'slope' || above === 'cliff') && fy < 0.12 + (d - 0.5) * 0.08;
    const wiggle = (valueNoise(px / 7, py / 7) - 0.5) * 0.12;
    const wf = group === 'soil' ? 0 : field('water', tx, ty) + wiggle;

    if (wf > 0.5) {
      const ripple = (valueNoise(px / 24, py / 16) - 0.5) * 0.8;
      const deep = deepAt(tx, ty) * 2.2 + ripple + (d - 0.5) * 0.15;
      if (wf < 0.56) return c.water[0];
      if (hash(px >> 3, py) < 0.025 && py % 3 === 0) return c.water[0];
      return c.water[underBank ? 3 : deep < 0.75 ? 1 : deep < 1.45 ? 2 : 3];
    }
    if (wf > 0.36 && valueNoise(px / 4, py / 3) > 0.74) return c.rock[valueNoise(px / 4, py / 3 + 0.3) > 0.8 ? 0 : 2];
    if (wf > 0.4) return c.sand[wf > 0.46 ? 1 : 0];
    if (wf > 0.36 && d > 0.5) return c.sand[0];

    if (group === 'soil') {
      // Each row of a farm is its own raised bed with a wooden edge, like the reference picture.
      const side = near(x, y, fx, fy, (g) => g !== 'soil');
      if (fy < 0.07 || fy > 0.93 || side < 0.07) return c.path[2];
      if (fy < 0.12 || fy > 0.88 || side < 0.12) return c.soil[2];
      if (h < 0.05) return c.soil[2];
      return c.soil[fy < 0.4 ? 0 : 1];
    }

    const pf = field('path', tx, ty) + wiggle;
    if (pf > 0.5) {
      if (pf < 0.56 && d > 0.5) return c.path[2];
      if (h < 0.04) return c.path[2];
      return underBank ? c.path[2] : h > 0.97 ? c.path[0] : c.path[1];
    }

    if (underBank) return c.grass[3];
    const cx = Math.floor(px / 5);
    const cy = Math.floor(py / 4);
    const bloom = kinds[i] === 'grass_flower' ? 0.3 : 0.012;
    if (hash(cx, cy + 9999) < bloom && px % 5 < 2 && py % 4 === 1) {
      return c.flowers[Math.floor(hash(cx, cy) * c.flowers.length)];
    }
    return grassAt(px, py, -0.35);
  }

  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const col = ground(px, py);
      const o = (py * width + px) * 4;
      pixels[o] = col[0];
      pixels[o + 1] = col[1];
      pixels[o + 2] = col[2];
      pixels[o + 3] = 255;
    }
  }
  return { width, height, pixels };
}
