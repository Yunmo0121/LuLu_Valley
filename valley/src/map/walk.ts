import type { Tile } from './grid';
import type { Area, ValleyMap } from './tmx';

// Things you can walk over or that are just scenery on the ground.
const WALK_THROUGH = ['bridge', 'dock', 'picnic', 'lily', 'flowers', 'rug', 'door_mat', 'smoke'];
// These have hand-drawn Logic "block" areas instead, so the doorway in front stays open.
const OWN_FOOTPRINT = ['tent', 'house', 'greenhouse', 'bed', 'stairs'];

const inArea = (map: ValleyMap, a: Area, tx: number, ty: number) => {
  const x = tx * map.tileWidth;
  const y = ty * map.tileHeight;
  return x >= a.x && x < a.x + a.width && y >= a.y && y < a.y + a.height;
};

const solidCache = new WeakMap<ValleyMap, Set<number>>();

// Each standing object blocks the strip of ground under its base, and Logic
// "block" areas mark bigger footprints such as the house. Worked out once per map.
function solids(map: ValleyMap): Set<number> {
  let set = solidCache.get(map);
  if (set) return set;
  set = new Set();
  const mark = (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = Math.floor(y0 / map.tileHeight); y <= Math.floor((y1 - 1) / map.tileHeight); y++) {
      for (let x = Math.floor(x0 / map.tileWidth); x <= Math.floor((x1 - 1) / map.tileWidth); x++) {
        set!.add(y * map.width + x);
      }
    }
  };
  for (const o of map.objects) {
    if ([...WALK_THROUGH, ...OWN_FOOTPRINT].some((n) => o.name.startsWith(n))) continue;
    const half = Math.max(8, o.width * 0.25);
    mark(o.x - half, o.y - 10, o.x + half, o.y);
  }
  for (const a of map.areas) if (a.type === 'block') mark(a.x, a.y, a.x + a.width, a.y + a.height);
  solidCache.set(map, set);
  return set;
}

export function blocked(map: ValleyMap, { tx, ty }: Tile): boolean {
  const x = Math.floor(tx);
  const y = Math.floor(ty);
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return true;
  if (map.areas.some((a) => a.type === 'walkable' && inArea(map, a, tx, ty))) return false;
  if (solids(map).has(y * map.width + x)) return true;
  return map.tiles.get(map.ground[y * map.width + x])?.collides || walls(map)[y * map.width + x];
}

const wallCache = new WeakMap<ValleyMap, boolean[]>();

// Any non-empty cell in a "Collision" tile layer is a wall.
function walls(map: ValleyMap): boolean[] {
  let cells = wallCache.get(map);
  if (!cells) {
    const layers = map.layers.filter((l) => l.name.startsWith('Collision'));
    cells = Array.from({ length: map.width * map.height }, (_, i) => layers.some((l) => l.data[i] > 0));
    wallCache.set(map, cells);
  }
  return cells;
}

// Slide along an edge instead of stopping dead, so walking diagonally into
// the river bank still moves you along it.
export function move(map: ValleyMap, from: Tile, d: Tile): Tile {
  const both = { tx: from.tx + d.tx, ty: from.ty + d.ty };
  if (!blocked(map, both)) return both;
  const xOnly = { tx: from.tx + d.tx, ty: from.ty };
  if (d.tx !== 0 && !blocked(map, xOnly)) return xOnly;
  const yOnly = { tx: from.tx, ty: from.ty + d.ty };
  if (d.ty !== 0 && !blocked(map, yOnly)) return yOnly;
  return from;
}

const STEPS = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [1, 1], [1, -1], [-1, 1], [-1, -1],
] as const;

export function findPath(map: ValleyMap, from: Tile, to: Tile): Tile[] {
  const fx = Math.floor(from.tx);
  const fy = Math.floor(from.ty);
  const gx = Math.floor(to.tx);
  const gy = Math.floor(to.ty);
  const free = (x: number, y: number) => !blocked(map, { tx: x + 0.5, ty: y + 0.5 });
  if (!free(gx, gy)) return [];

  const prev = new Map<number, number>();
  const id = (x: number, y: number) => y * map.width + x;
  const queue = [id(fx, fy)];
  prev.set(queue[0], -1);
  for (let i = 0; i < queue.length; i++) {
    const x = queue[i] % map.width;
    const y = Math.floor(queue[i] / map.width);
    if (x === gx && y === gy) break;
    for (const [dx, dy] of STEPS) {
      const n = id(x + dx, y + dy);
      // No corner cutting: a diagonal needs both side tiles free too.
      if (prev.has(n) || !free(x + dx, y + dy) || !free(x + dx, y) || !free(x, y + dy)) continue;
      prev.set(n, queue[i]);
      queue.push(n);
    }
  }
  if (!prev.has(id(gx, gy))) return [];

  const path: Tile[] = [];
  for (let n = id(gx, gy); n !== id(fx, fy); n = prev.get(n)!) {
    path.unshift({ tx: (n % map.width) + 0.5, ty: Math.floor(n / map.width) + 0.5 });
  }
  if (!path.length) return [to];
  path[path.length - 1] = to;
  return path;
}
