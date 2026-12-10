import { describe, expect, it } from 'vitest';
import look from '../data/look.json';
import type { ValleyMap } from '../map/tmx';
import { paintRoom } from './room';

// 3x4 room: a back wall row, then floor, framed by edges on the sides.
const map: ValleyMap = {
  scale: 1,
  pictures: [],
  width: 3,
  height: 4,
  tileWidth: 32,
  tileHeight: 32,
  ground: [3, 2, 3, 3, 1, 3, 3, 1, 3, 3, 3, 3],
  layers: [],
  sheets: [],
  anims: new Map(),
  tiles: new Map([
    [1, { kind: 'floor', collides: false }],
    [2, { kind: 'wall', collides: true }],
    [3, { kind: 'edge', collides: true }],
  ]),
  decor: [],
  objects: [],
  areas: [],
};

const hex = (p: Uint8ClampedArray, w: number, x: number, y: number) =>
  '#' + [0, 1, 2].map((k) => p[(y * w + x) * 4 + k].toString(16).padStart(2, '0')).join('');

describe('paintRoom', () => {
  const { width, pixels } = paintRoom(map, look);
  const r = look.room;

  it('paints the back wall with a beam on top and plaster below', () => {
    expect(r.beam).toContain(hex(pixels, width, 48, 1));
    expect(r.wall).toContain(hex(pixels, width, 48, 12));
  });

  it('paints the floor with planks', () => {
    expect(r.floor).toContain(hex(pixels, width, 48, 70));
  });

  it('paints the side walls dark', () => {
    expect(r.edge.concat(r.beam)).toContain(hex(pixels, width, 10, 70));
  });
});
