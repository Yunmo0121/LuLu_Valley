import { describe, expect, it } from 'vitest';
import type { ValleyMap } from './tmx';
import { blocked, findPath, move } from './walk';

// 3x3 map: water down the middle column, except a bridge on the top row.
const map: ValleyMap = {
  width: 3,
  height: 3,
  tileWidth: 32,
  tileHeight: 32,
  ground: [1, 2, 1, 1, 2, 1, 1, 2, 1],
  layers: [],
  sheets: [],
  anims: new Map(),
  tiles: new Map([
    [1, { kind: 'grass', collides: false }],
    [2, { kind: 'water', collides: true }],
  ]),
  decor: [],
  objects: [],
  areas: [{ name: 'bridge', type: 'walkable', x: 32, y: 0, width: 32, height: 32, props: {} }],
};

describe('blocked', () => {
  it('blocks water and the map edge', () => {
    expect(blocked(map, { tx: 0.5, ty: 1.5 })).toBe(false);
    expect(blocked(map, { tx: 1.5, ty: 1.5 })).toBe(true);
    expect(blocked(map, { tx: -0.1, ty: 1 })).toBe(true);
    expect(blocked(map, { tx: 1, ty: 3 })).toBe(true);
  });

  it('lets you cross water on a walkable area', () => {
    expect(blocked(map, { tx: 1.5, ty: 0.5 })).toBe(false);
  });
});

describe('blocked by objects', () => {
  const world: ValleyMap = {
    ...map,
    ground: [1, 1, 1, 1, 1, 1, 1, 1, 1],
    objects: [
      { name: 'rock', gid: 3, x: 16, y: 96, width: 30, height: 20, props: {} },
      { name: 'flowers_pink', gid: 4, x: 80, y: 96, width: 20, height: 14, props: {} },
    ],
    areas: [{ name: 'house', type: 'block', x: 64, y: 0, width: 32, height: 64, props: {} }],
  };

  it('blocks the ground under a standing object but not under flowers', () => {
    expect(blocked(world, { tx: 0.5, ty: 2.5 })).toBe(true);
    expect(blocked(world, { tx: 0.5, ty: 1.5 })).toBe(false);
    expect(blocked(world, { tx: 2.5, ty: 2.5 })).toBe(false);
  });

  it('blocks Logic block areas', () => {
    expect(blocked(world, { tx: 2.5, ty: 0.5 })).toBe(true);
    expect(blocked(world, { tx: 2.5, ty: 1.5 })).toBe(true);
  });
});

describe('move', () => {
  it('moves freely on grass', () => {
    expect(move(map, { tx: 0.5, ty: 1.5 }, { tx: 0, ty: 0.5 })).toEqual({ tx: 0.5, ty: 2 });
  });

  it('stops at water', () => {
    const from = { tx: 0.9, ty: 1.5 };
    expect(move(map, from, { tx: 0.2, ty: 0 })).toBe(from);
  });

  it('slides along the bank when walking into it diagonally', () => {
    expect(move(map, { tx: 0.9, ty: 1.5 }, { tx: 0.2, ty: 0.2 })).toEqual({ tx: 0.9, ty: 1.7 });
  });
});

describe('findPath', () => {
  it('walks straight when nothing is in the way', () => {
    expect(findPath(map, { tx: 0.5, ty: 2.5 }, { tx: 0.5, ty: 0.5 })).toEqual([
      { tx: 0.5, ty: 1.5 },
      { tx: 0.5, ty: 0.5 },
    ]);
  });

  it('goes round the water over the bridge', () => {
    const path = findPath(map, { tx: 0.5, ty: 2.5 }, { tx: 2.5, ty: 2.5 });
    expect(path).toContainEqual({ tx: 1.5, ty: 0.5 });
    expect(path.at(-1)).toEqual({ tx: 2.5, ty: 2.5 });
    expect(path.every((t) => !blocked(map, t))).toBe(true);
  });

  it('walks within the current tile', () => {
    expect(findPath(map, { tx: 0.2, ty: 2.2 }, { tx: 0.5, ty: 2.5 })).toEqual([{ tx: 0.5, ty: 2.5 }]);
  });

  it('gives up on water or unreachable goals', () => {
    expect(findPath(map, { tx: 0.5, ty: 2.5 }, { tx: 1.5, ty: 2.5 })).toEqual([]);
  });
});
