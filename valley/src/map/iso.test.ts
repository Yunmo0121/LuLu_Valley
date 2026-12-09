import { describe, expect, it } from 'vitest';
import { objectTile, toScreen, toTile } from './iso';

const grid = { width: 30, height: 30, tileWidth: 64, tileHeight: 32 };

describe('iso', () => {
  it('puts tile (0, 0) at the top of the diamond', () => {
    expect(toScreen(grid, { tx: 0, ty: 0 })).toEqual({ x: 960, y: 0 });
    expect(toScreen(grid, { tx: 1, ty: 0 })).toEqual({ x: 992, y: 16 });
    expect(toScreen(grid, { tx: 0, ty: 1 })).toEqual({ x: 928, y: 16 });
  });

  it('converts screen points back to tiles', () => {
    const tile = { tx: 22.5, ty: 12.5 };
    expect(toTile(grid, toScreen(grid, tile))).toEqual(tile);
  });

  it('reads Tiled object positions as tiles', () => {
    expect(objectTile(grid, 704, 384)).toEqual({ tx: 22, ty: 12 });
  });
});
