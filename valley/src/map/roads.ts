// Roads from the Valley Roads pack, laid over the valley on a 32 px grid (one piece
// covers 2 x 2 tiles). Dirt for the main ways, stone up to doors, wooden planks by the
// pond. They follow the old paths' routes with a few bends of their own, and stop at the
// painted river and pond, whose own stepping stones carry on.

export const CELL = 32;
export type Kind = 'dirt' | 'stone' | 'wood';
type Cell = [number, number];

const run = (from: Cell, to: Cell): Cell[] => {
  const out: Cell[] = [];
  const [c0, r0] = from;
  const [c1, r1] = to;
  for (let c = Math.min(c0, c1); c <= Math.max(c0, c1); c++) for (let r = Math.min(r0, r1); r <= Math.max(r0, r1); r++) out.push([c, r]);
  return out;
};

const DIRT: Cell[] = [
  // the west loop, from home round past both fields
  ...run([3, 5], [3, 12]),
  ...run([4, 7], [9, 7]),
  ...run([4, 12], [4, 13]),
  ...run([5, 13], [19, 13]),
  // out of the valley to the south
  ...run([11, 14], [11, 15]),
  // east of the river: under the shared field, then up past the Farm gate to the windmill
  ...run([17, 7], [17, 6]),
  ...run([18, 6], [20, 6]),
  ...run([20, 3], [20, 5]),
  // from the shop down past the fence below its door, then over the planks to the south road
  ...run([21, 11], [21, 12]),
  [20, 12],
];
const STONE: Cell[] = [
  // from the restaurant door along the field's east side to the road
  [8, 4],
  [9, 4],
  [9, 5],
  [9, 6],
  [3, 4], // the tent door
  [19, 3], // the windmill door
  [21, 10], // the shop door
];
const WOOD: Cell[] = [[19, 12]]; // planks to the pond's stepping stones

// ways off a cell's edge into things that carry on by themselves
export const OPEN: Record<string, string> = {
  '9,7': 'E', // into the river picture's stepping stones
  '17,7': 'W', // the bridge's far end
  '11,15': 'S', // the valley's south edge
  '3,4': 'N', // tent door
  '8,4': 'N', // restaurant door
  '19,3': 'N', // windmill door
  '21,10': 'N', // shop door
  '19,12': 'W', // the pond's stepping stones
};

// door pieces sit under their door rather than on the grid (x of the piece's left edge)
const NUDGE: Record<string, number> = { '8,4': 248, '9,4': 282, '3,4': 112, '19,3': 602, '21,10': 657 };

export interface RoadPiece {
  key: string;
  x: number;
  y: number;
  kind: Kind;
}

const NAMES: Record<string, string> = {
  EW: 'ew', NS: 'ns', ES: 'corner_es', NE: 'corner_ne', NW: 'corner_nw', SW: 'corner_sw',
  ESW: 't_esw', NES: 't_nes_rotated', NSW: 't_nsw', NEW: 't_new', NESW: 'cross',
  N: 'end_n', E: 'end_e', S: 'end_s', W: 'end_w', '': 'patch',
};

export function layRoads(): RoadPiece[] {
  const kind = new Map<string, Kind>();
  for (const [list, k] of [[DIRT, 'dirt'], [STONE, 'stone'], [WOOD, 'wood']] as const) for (const [c, r] of list) kind.set(`${c},${r}`, k);
  const pieces: RoadPiece[] = [];
  for (const [id, k] of kind) {
    const [c, r] = id.split(',').map(Number);
    const has = (dc: number, dr: number, d: string) => kind.has(`${c + dc},${r + dr}`) || (OPEN[id] ?? '').includes(d);
    const mask = (has(0, -1, 'N') ? 'N' : '') + (has(1, 0, 'E') ? 'E' : '') + (has(0, 1, 'S') ? 'S' : '') + (has(-1, 0, 'W') ? 'W' : '');
    let name = `${k}_${NAMES[mask]}`;
    // the planks come in fewer shapes
    if (k === 'wood') name = mask === 'NS' || mask === 'N' || mask === 'S' ? 'wood_ns' : mask.length > 2 ? 'wood_t' : 'wood_ew';
    // the stone set has no lone patch piece of that name
    if (k === 'stone' && mask === '') name = 'stone_patch';
    pieces.push({ key: `road/${name}.png`, x: NUDGE[id] ?? c * CELL, y: r * CELL, kind: k });
  }
  return pieces;
}

// a few small things by the roads, so the grass isn't bare
export const ROADSIDE: { key: string; x: number; y: number }[] = [
  { key: 'road/grass_tuft_1.png', x: 70, y: 196 },
  { key: 'road/rock_small.png', x: 140, y: 268 },
  { key: 'road/grass_flowers_2.png', x: 296, y: 262 },
  { key: 'road/grass_tuft_3.png', x: 204, y: 440 },
  { key: 'road/rock_flowers.png', x: 312, y: 462 },
  { key: 'road/grass_tuft_2.png', x: 640, y: 168 },
  { key: 'road/rock_single.png', x: 692, y: 400 },
  { key: 'road/grass_flowers.png', x: 560, y: 470 },
];
