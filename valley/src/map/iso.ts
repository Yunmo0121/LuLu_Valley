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

// Same origin Tiled uses: tile (0, 0)'s top corner sits at x = height * tileWidth / 2.
const originX = (g: Grid) => (g.height * g.tileWidth) / 2;

export function toScreen(g: Grid, { tx, ty }: Tile): Point {
  return { x: ((tx - ty) * g.tileWidth) / 2 + originX(g), y: ((tx + ty) * g.tileHeight) / 2 };
}

export function toTileDelta(g: Grid, dx: number, dy: number): Tile {
  const u = dx / (g.tileWidth / 2);
  const v = dy / (g.tileHeight / 2);
  return { tx: (u + v) / 2, ty: (v - u) / 2 };
}

export function toTile(g: Grid, { x, y }: Point): Tile {
  return toTileDelta(g, x - originX(g), y);
}

// Tiled stores object positions on isometric maps in "pixels" where one tile
// is tileHeight long along both axes.
export function objectTile(g: Grid, x: number, y: number): Tile {
  return { tx: x / g.tileHeight, ty: y / g.tileHeight };
}
