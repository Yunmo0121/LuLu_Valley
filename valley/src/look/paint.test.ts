import { describe, expect, it } from 'vitest';
import look from '../data/look.json';
import type { ValleyMap } from '../map/tmx';
import { paintGround } from './paint';

// 3x3 map: a hill row with its bank below, then grass with one water tile.
const map: ValleyMap = {
  width: 3,
  height: 3,
  tileWidth: 32,
  tileHeight: 32,
  ground: [3, 3, 3, 4, 4, 4, 1, 1, 2],
  tiles: new Map([
    [1, { kind: 'grass', collides: false }],
    [2, { kind: 'water', collides: true }],
    [3, { kind: 'hill', collides: true }],
    [4, { kind: 'slope', collides: true }],
  ]),
  decor: [],
  objects: [],
  areas: [],
};

const hex = (p: Uint8ClampedArray, w: number, x: number, y: number) =>
  '#' + [0, 1, 2].map((k) => p[(y * w + x) * 4 + k].toString(16).padStart(2, '0')).join('');

describe('paintGround', () => {
  const { width, height, pixels } = paintGround(map, look);

  it('covers the whole map', () => {
    expect([width, height]).toEqual([96, 96]);
    expect(pixels.every((v, i) => i % 4 !== 3 || v === 255)).toBe(true);
  });

  it('paints water, grass and the bank from the palette', () => {
    expect(look.water).toContain(hex(pixels, width, 80, 80));
    expect(look.grass.concat(look.flowers)).toContain(hex(pixels, width, 16, 84));
    expect(look.grass.concat(look.soil)).toContain(hex(pixels, width, 40, 50));
  });

  it('lights the top lip of the bank', () => {
    expect(hex(pixels, width, 40, 32)).toBe(look.grass[0]);
  });
});
