import type { Tile } from './iso';
import type { Area, ValleyMap } from './tmx';

// Logic areas are in Tiled's object pixels; one tile is tileHeight on both axes.
function inArea(map: ValleyMap, a: Area, tx: number, ty: number): boolean {
  const x = tx * map.tileHeight;
  const y = ty * map.tileHeight;
  return x >= a.x && x < a.x + a.width && y >= a.y && y < a.y + a.height;
}

export function blocked(map: ValleyMap, { tx, ty }: Tile): boolean {
  const x = Math.floor(tx);
  const y = Math.floor(ty);
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return true;
  if (map.areas.some((a) => a.type === 'walkable' && inArea(map, a, tx, ty))) return false;
  return map.tiles.get(map.ground[y * map.width + x])?.collides ?? false;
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
