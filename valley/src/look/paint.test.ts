import { describe, expect, it } from 'vitest';
import look from '../data/look.json';
import type { ValleyMap } from '../map/tmx';
import { CLIFF, paintGround } from './paint';

// 2x2 map: grass everywhere except one water tile at (1, 0).
const map: ValleyMap = {
  width: 2,
  height: 2,
  tileWidth: 64,
  tileHeight: 32,
  ground: [1, 2, 1, 1],
  tiles: new Map([
    [1, { kind: 'grass', collides: false }],
    [2, { kind: 'water', collides: true }],
  ]),
  decor: [],
  objects: [],
  areas: [],
};

const hex = (p: Uint8ClampedArray, w: number, x: number, y: number) =>
  '#' + [0, 1, 2].map((k) => p[(y * w + x) * 4 + k].toString(16).padStart(2, '0')).join('');

describe('paintGround', () => {
  const { width, height, pixels } = paintGround(map, look);

  it('covers the diamond plus the cliff below it', () => {
    expect(width).toBe(128);
    expect(height).toBe(64 + CLIFF);
  });

  it('paints water and grass from the palette', () => {
    // Centre of tile (1, 0) and of tile (0, 1).
    expect(look.water).toContain(hex(pixels, width, 96, 16));
    expect(look.grass.concat(look.flowers)).toContain(hex(pixels, width, 32, 48));
  });

  it('leaves the corners outside the island transparent', () => {
    expect(pixels[3]).toBe(0);
  });

  it('draws the lit left cliff face under the island', () => {
    expect(look.cliff.concat(look.water)).toContain(hex(pixels, width, 60, 62 + 20));
  });
});
