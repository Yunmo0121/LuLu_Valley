import { toTile } from '../map/iso';
import type { ValleyMap } from '../map/tmx';
import { bayer, hash, valueNoise } from './noise';
import type { Look } from './types';

export const CLIFF = 56;

type Rgb = [number, number, number];
type Group = 'grass' | 'water' | 'soil' | 'path' | 'edge';

const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const darker = ([r, g, b]: Rgb, f: number): Rgb => [r * f, g * f, b * f];

const NEIGHBOURS = [
  [-1, 0], [1, 0], [0, -1], [0, 1],
  [-1, -1], [1, -1], [-1, 1], [1, 1],
] as const;

function groupOf(kind: string | undefined): Group {
  if (kind === undefined) return 'edge';
  if (kind.startsWith('water')) return 'water';
  if (kind === 'soil' || kind === 'path') return kind;
  return 'grass';
}

// How far, in tiles, each water tile is from the nearest land.
function waterDepth(map: ValleyMap, groups: Group[]): number[] {
  const depth = groups.map((g) => (g === 'water' ? Infinity : 0));
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < depth.length; i++) {
      if (groups[i] !== 'water') continue;
      const x = i % map.width;
      const y = Math.floor(i / map.width);
      for (const [dx, dy] of NEIGHBOURS) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= map.width || ny >= map.height) continue;
        depth[i] = Math.min(depth[i], depth[ny * map.width + nx] + 1);
      }
    }
  }
  return depth;
}

export interface Painting {
  width: number;
  height: number;
  pixels: Uint8ClampedArray<ArrayBuffer>;
}

// Paints the whole ground layer pixel by pixel from the Tiled data, so shores,
// paths and the island edge blend into each other instead of showing tile seams.
export function paintGround(map: ValleyMap, look: Look): Painting {
  const width = ((map.width + map.height) * map.tileWidth) / 2;
  const groundHeight = ((map.width + map.height) * map.tileHeight) / 2;
  const height = groundHeight + CLIFF;
  const pixels = new Uint8ClampedArray(width * height * 4);
  const kinds = map.ground.map((gid) => map.tiles.get(gid)?.kind);
  const groups = kinds.map(groupOf);
  const depth = waterDepth(map, groups);
  const c = {
    grass: look.grass.map(rgb),
    flowers: look.flowers.map(rgb),
    water: look.water.map(rgb),
    sand: look.sand.map(rgb),
    soil: look.soil.map(rgb),
    path: look.path.map(rgb),
    cliff: look.cliff.map(rgb),
  };

  const groupAt = (x: number, y: number): Group =>
    x < 0 || y < 0 || x >= map.width || y >= map.height ? 'edge' : groups[y * map.width + x];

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

  function ground(px: number, py: number, tx: number, ty: number): Rgb {
    const x = Math.floor(tx);
    const y = Math.floor(ty);
    const fx = tx - x;
    const fy = ty - y;
    const i = y * map.width + x;
    const kind = kinds[i];
    const d = bayer(px, py);
    const h = hash(px, py);

    if (groups[i] === 'water') {
      const shore = near(x, y, fx, fy, (g) => g !== 'water' && g !== 'edge');
      const ripple = (valueNoise(px / 24, py / 12) - 0.5) * 1.2;
      const deep = Math.min(shore, depth[i] - 0.5 + Math.min(fx, fy, 1 - fx, 1 - fy) + ripple) + (d - 0.5) * 0.18;
      if (deep < 0.07) return c.water[0];
      if (hash(px >> 3, py) < 0.025 && py % 3 === 0) return c.water[0];
      return c.water[deep < 0.3 ? 1 : deep < 1.5 ? 2 : 3];
    }

    const wet = near(x, y, fx, fy, (g) => g === 'water');
    if (wet < 0.1) return c.sand[wet < 0.05 ? 1 : 0];
    if (wet < 0.14 && d > 0.5) return c.sand[0];

    if (groups[i] === 'soil') {
      if (near(x, y, fx, fy, (g) => g !== 'soil') < 0.05) return c.soil[2];
      if (h < 0.05) return c.soil[2];
      return c.soil[Math.floor(fy * 6) % 2];
    }

    if (groups[i] === 'path') {
      if (near(x, y, fx, fy, (g) => g === 'grass') < 0.07 && d > 0.5) return c.grass[1];
      if (h < 0.04) return c.path[2];
      return h > 0.97 ? c.path[0] : c.path[1];
    }

    // Noise in screen space gives soft, organic patches; in tile space they came out as diamonds.
    const patches = valueNoise(px / 56, py / 28) * 0.7 + valueNoise(px / 14, py / 8) * 0.3;
    const shade = kind === 'cliff_top' ? 0.6 : 0;
    const tone = Math.min(2, Math.max(0, Math.floor(patches * 3 + shade + (d - 0.5) * 0.5)));
    if (hash(px, py) < 0.02) return c.grass[3];
    if (hash(px, py + 1) < 0.02) return c.grass[0];
    const cx = Math.floor(px / 5);
    const cy = Math.floor(py / 4);
    const bloom = kind === 'grass_flower' ? 0.3 : 0.012;
    if (hash(cx, cy + 9999) < bloom && px % 5 < 2 && py % 4 === 1) {
      return c.flowers[Math.floor(hash(cx, cy) * c.flowers.length)];
    }
    return c.grass[tone];
  }

  function cliff(px: number, below: number): Rgb {
    const lit = px < width / 2;
    let col: Rgb;
    if (below < 3) col = c.cliff[0];
    else if (below > CLIFF - 5) col = c.water[below > CLIFF - 3 ? 1 : 0];
    else if (below < 30) col = c.cliff[(below + (px >> 4)) % 9 === 0 ? 2 : 1];
    else col = c.cliff[hash(px >> 1, below >> 1) < 0.15 ? 4 : 3];
    return lit ? col : darker(col, 0.82);
  }

  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const t = toTile(map, { x: px + 0.5, y: py + 0.5 });
      let col: Rgb | undefined;
      if (t.tx >= 0 && t.ty >= 0 && t.tx < map.width && t.ty < map.height) {
        col = ground(px, py, t.tx, t.ty);
      } else {
        const edge = px < width / 2 ? groundHeight / 2 + px / 2 : groundHeight - (px - width / 2) / 2;
        const below = py - edge;
        if (below >= 0 && below < CLIFF) col = cliff(px, below);
      }
      if (!col) continue;
      const o = (py * width + px) * 4;
      pixels[o] = col[0];
      pixels[o + 1] = col[1];
      pixels[o + 2] = col[2];
      pixels[o + 3] = 255;
    }
  }
  return { width, height, pixels };
}
