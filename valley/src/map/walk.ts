import type { Tile } from './grid';
import type { Area, ValleyMap } from './tmx';

const WALK_THROUGH = ['bridge', 'dock', 'picnic', 'lily', 'flowers', 'rug', 'door_mat', 'smoke'];
// hand-drawn block areas instead (keeps the doorway open)
const OWN_FOOTPRINT = ['tent', 'house', 'greenhouse', 'bed', 'stairs'];

type Rect = { x: number; y: number; width: number; height: number };

const inside = (r: Rect, x: number, y: number) => x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height;

// even-odd rule
function inPolygon(points: { x: number; y: number }[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i];
    const b = points[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}

const solidCache = new WeakMap<ValleyMap, Rect[]>();

// block areas + a thin strip under each object's base
function solids(map: ValleyMap): Rect[] {
  let rects = solidCache.get(map);
  if (rects) return rects;
  rects = map.areas.filter((a) => a.type === 'block');
  for (const o of map.objects) {
    if ([...WALK_THROUGH, ...OWN_FOOTPRINT].some((n) => o.name.startsWith(n)) || o.props.overlayOnly) continue;
    const half = Math.max(map.tileWidth / 4, o.width * 0.25);
    rects.push({ x: o.x - half, y: o.y - map.tileHeight / 3, width: half * 2, height: map.tileHeight / 3 });
  }
  solidCache.set(map, rects);
  return rects;
}

export function blocked(map: ValleyMap, { tx, ty }: Tile): boolean {
  const x = Math.floor(tx);
  const y = Math.floor(ty);
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return true;
  const px = tx * map.tileWidth;
  const py = ty * map.tileHeight;
  const over = (a: Area) => (a.points ? inPolygon(a.points, px, py) : inside(a, px, py));
  // painted scenery laid over the tiles brings its own shapes: solid ones win over walkable ones
  if (map.areas.some((a) => a.type === 'blockShape' && over(a))) return true;
  if (map.areas.some((a) => a.type === 'walkable' && over(a))) return false;
  // painted rooms use a walkable polygon
  const bounds = map.areas.filter((a) => a.type === 'WalkableBoundary');
  if (bounds.length && !bounds.some((a) => inPolygon(a.points!, px, py))) return true;
  if (solids(map).some((r) => inside(r, px, py))) return true;
  return map.tiles.get(map.ground[y * map.width + x])?.collides || walls(map)[y * map.width + x];
}

const wallCache = new WeakMap<ValleyMap, boolean[]>();

function walls(map: ValleyMap): boolean[] {
  let cells = wallCache.get(map);
  if (!cells) {
    const layers = map.layers.filter((l) => l.name.startsWith('Collision'));
    cells = Array.from({ length: map.width * map.height }, (_, i) => layers.some((l) => l.data[i] > 0));
    wallCache.set(map, cells);
  }
  return cells;
}

// slide along walls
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

// 4px grid so paths fit between furniture
const CELL = 4;

export function findPath(map: ValleyMap, from: Tile, to: Tile): Tile[] {
  const cw = CELL / map.tileWidth;
  const ch = CELL / map.tileHeight;
  const cols = Math.ceil(map.width / cw);
  const rows = Math.ceil(map.height / ch);
  const centre = (c: number, r: number): Tile => ({ tx: (c + 0.5) * cw, ty: (r + 0.5) * ch });
  const free = (c: number, r: number) => c >= 0 && r >= 0 && c < cols && r < rows && !blocked(map, centre(c, r));
  const fc = Math.floor(from.tx / cw);
  const fr = Math.floor(from.ty / ch);
  const gc = Math.floor(to.tx / cw);
  const gr = Math.floor(to.ty / ch);
  if (blocked(map, to)) return [];
  if (fc === gc && fr === gr) return [to];

  const id = (c: number, r: number) => r * cols + c;
  const prev = new Map<number, number>([[id(fc, fr), -1]]);
  const queue = [id(fc, fr)];
  for (let i = 0; i < queue.length && !prev.has(id(gc, gr)); i++) {
    const c = queue[i] % cols;
    const r = Math.floor(queue[i] / cols);
    for (const [dc, dr] of STEPS) {
      const n = id(c + dc, r + dr);
      // no corner cutting
      if (prev.has(n) || !free(c + dc, r + dr) || !free(c + dc, r) || !free(c, r + dr)) continue;
      prev.set(n, queue[i]);
      queue.push(n);
    }
  }
  if (!prev.has(id(gc, gr))) return [];

  const cells: Tile[] = [];
  for (let n = id(gc, gr); n !== id(fc, fr); n = prev.get(n)!) cells.unshift(centre(n % cols, Math.floor(n / cols)));
  cells[cells.length - 1] = to;
  return straighten(map, from, cells);
}

export function clearLine(map: ValleyMap, a: Tile, b: Tile): boolean {
  const steps = Math.ceil(Math.hypot((b.tx - a.tx) * map.tileWidth, (b.ty - a.ty) * map.tileHeight) / 2);
  for (let i = 1; i <= steps; i++) {
    const k = i / steps;
    if (blocked(map, { tx: a.tx + (b.tx - a.tx) * k, ty: a.ty + (b.ty - a.ty) * k })) return false;
  }
  return true;
}

function straighten(map: ValleyMap, from: Tile, cells: Tile[]): Tile[] {
  const path: Tile[] = [];
  let at = from;
  let i = 0;
  while (i < cells.length) {
    let far = i;
    for (let j = cells.length - 1; j > i; j--) {
      if (clearLine(map, at, cells[j])) {
        far = j;
        break;
      }
    }
    path.push(cells[far]);
    at = cells[far];
    i = far + 1;
  }
  return path;
}
