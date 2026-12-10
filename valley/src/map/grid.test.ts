import { describe, expect, it } from 'vitest';
import { toScreen, toTile, toTileDelta } from './grid';

const grid = { width: 48, height: 32, tileWidth: 32, tileHeight: 32 };

describe('grid', () => {
  it('maps tiles to pixels', () => {
    expect(toScreen(grid, { tx: 0, ty: 0 })).toEqual({ x: 0, y: 0 });
    expect(toScreen(grid, { tx: 2.5, ty: 1 })).toEqual({ x: 80, y: 32 });
  });

  it('converts pixels back to tiles', () => {
    const tile = { tx: 22.5, ty: 12.5 };
    expect(toTile(grid, toScreen(grid, tile))).toEqual(tile);
    expect(toTileDelta(grid, 16, -32)).toEqual({ tx: 0.5, ty: -1 });
  });
});
