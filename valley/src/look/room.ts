import type { ValleyMap } from '../map/tmx';
import { bayer, hash, valueNoise } from './noise';

import type { Look } from './types';

type Rgb = [number, number, number];

export interface Painting {
  width: number;
  height: number;
  pixels: Uint8ClampedArray<ArrayBuffer>;
}

const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;

// Paints a room: the back wall seen face-on (beam, plaster, wainscot), plank
// floor, and the thick edges of the side and front walls seen from above.
export function paintRoom(map: ValleyMap, look: Look): Painting {
  const width = map.width * map.tileWidth;
  const height = map.height * map.tileHeight;
  const pixels = new Uint8ClampedArray(width * height * 4);
  const kinds = map.ground.map((gid) => map.tiles.get(gid)?.kind);
  const c = {
    floor: look.room.floor.map(rgb),
    wall: look.room.wall.map(rgb),
    wainscot: look.room.wainscot.map(rgb),
    beam: look.room.beam.map(rgb),
    edge: look.room.edge.map(rgb),
    canvas: look.room.canvas.map(rgb),
    mat: look.room.mat.map(rgb),
  };
  const kindAt = (x: number, y: number) =>
    x < 0 || y < 0 || x >= map.width || y >= map.height ? 'edge' : kinds[y * map.width + x];
  let wallRows = 0;
  const isWall = (k: string | undefined) => k === 'wall' || k === 'canvas';
  while (wallRows < map.height && kinds.some((k, i) => isWall(k) && Math.floor(i / map.width) === wallRows)) wallRows++;
  const wallHeight = wallRows * map.tileHeight;

  function wall(px: number, py: number): Rgb {
    const u = py / wallHeight;
    const d = bayer(px, py);
    if (u < 0.13) return c.beam[py % 6 === 5 || px % 48 === 0 ? 1 : 0];
    if (u < 0.15) return c.beam[1];
    if (u > 0.96) return c.edge[0];
    if (u > 0.74) return c.wainscot[px % 12 === 0 || u < 0.76 ? 1 : 0];
    const tone = valueNoise(px / 30, py / 50) + (d - 0.5) * 0.3 > 0.62 ? 1 : 0;
    return c.wall[u > 0.7 ? 2 : tone];
  }

  // Inside the tent: striped canvas that darkens towards the ridge, over a woven mat.
  function canvas(px: number, py: number): Rgb {
    const u = py / wallHeight;
    const stripe = Math.floor(px / 12) % 2;
    const tone = c.canvas[stripe ? 2 : 0];
    if (u < 0.25 && bayer(px, py) > u * 4) return c.canvas[stripe ? 3 : 1];
    return u > 0.94 ? c.edge[0] : tone;
  }

  function mat(px: number, py: number): Rgb {
    const weave = (Math.floor(px / 4) + Math.floor(py / 4)) % 2;
    return c.mat[(px + py) % 4 === 0 ? 2 : weave];
  }

  function floor(px: number, py: number, x: number, y: number): Rgb {
    const row = Math.floor(py / 8);
    const offset = Math.floor(hash(row, 3) * 48);
    const plank = Math.floor((px + offset) / 48);
    if (py % 8 === 7 || (px + offset) % 48 === 0) return c.floor[3];
    let tone = hash(plank, row) < 0.5 ? 1 : 0;
    if (valueNoise(px / 6, py / 2) > 0.8) tone = 2;
    // A soft shadow along the foot of the back wall and the side walls.
    const nearWall = (isWall(kindAt(x, y - 1)) && py % 32 < 6) || (kindAt(x - 1, y) === 'edge' && px % 32 < 4) || (kindAt(x + 1, y) === 'edge' && px % 32 > 27);
    if (nearWall && bayer(px, py) < 0.75) tone = 2;
    return c.floor[tone];
  }

  const open = (k: string | undefined) => k === 'floor' || k === 'mat';

  function edge(px: number, py: number, x: number, y: number): Rgb {
    const inner =
      (open(kindAt(x + 1, y)) && px % 32 > 28) ||
      (open(kindAt(x - 1, y)) && px % 32 < 3) ||
      (open(kindAt(x, y - 1)) && py % 32 < 3);
    return inner ? c.beam[0] : c.edge[(px + py) % 9 === 0 ? 0 : 1];
  }

  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const x = Math.floor(px / map.tileWidth);
      const y = Math.floor(py / map.tileHeight);
      const kind = kinds[y * map.width + x];
      const col =
        kind === 'wall'
          ? wall(px, py)
          : kind === 'canvas'
            ? canvas(px, py)
            : kind === 'floor'
              ? floor(px, py, x, y)
              : kind === 'mat'
                ? mat(px, py)
                : edge(px, py, x, y);
      const o = (py * width + px) * 4;
      pixels[o] = col[0];
      pixels[o + 1] = col[1];
      pixels[o + 2] = col[2];
      pixels[o + 3] = 255;
    }
  }
  return { width, height, pixels };
}
