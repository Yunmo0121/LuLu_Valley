export interface Grid {
  width: number;
  height: number;
  tileWidth: number;
  tileHeight: number;
}

export interface Point {
  x: number;
  y: number;
}

// Tile coordinates are fractional: (2.5, 3.5) is the middle of tile (2, 3).
export interface Tile {
  tx: number;
  ty: number;
}

export function toScreen(g: Grid, { tx, ty }: Tile): Point {
  return { x: tx * g.tileWidth, y: ty * g.tileHeight };
}

export function toTileDelta(g: Grid, dx: number, dy: number): Tile {
  return { tx: dx / g.tileWidth, ty: dy / g.tileHeight };
}

export function toTile(g: Grid, { x, y }: Point): Tile {
  return toTileDelta(g, x, y);
}
