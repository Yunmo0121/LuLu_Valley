// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { toTile } from './grid';
import { forHome } from './home';
import { roadPieces, valleyMap } from './maps';
import { POND } from './pond';
import { RIVER } from './river';
import { CELL, layRoads } from './roads';
import { blocked } from './walk';
import { SHOP_PICTURE } from './wheatShop';
import { WINDMILL_PICTURE } from './windmill';

const pieces = layRoads();

describe('the roads', () => {
  it('use only pieces from the pack', () => {
    for (const p of pieces) expect(roadPieces[p.key], p.key).toBeTruthy();
  });

  it('stay off the river, the pond, the shop and the windmill', () => {
    const pond = { x: POND.x, y: POND.y + 20, width: POND.width * POND.scale, height: POND.height * POND.scale - 40 };
    const shop = { ...SHOP_PICTURE, y: SHOP_PICTURE.y, height: SHOP_PICTURE.height - 12 };
    for (const p of pieces) {
      const c = { x: p.x + CELL / 2, y: p.y + CELL / 2 };
      for (const r of [RIVER, pond, shop, WINDMILL_PICTURE]) {
        const inside = c.x > r.x + 4 && c.x < r.x + r.width - 4 && c.y > r.y + 4 && c.y < r.y + r.height - 4;
        expect(inside, `${p.key} at ${p.x},${p.y}`).toBe(false);
      }
    }
  });

  it('can be walked on', () => {
    const map = forHome(valleyMap, 'tent');
    // the middle of every dirt piece; door pieces end under buildings by design
    for (const p of pieces.filter((q) => q.kind !== 'stone')) {
      expect(blocked(map, toTile(map, { x: p.x + CELL / 2, y: p.y + CELL / 2 })), `${p.key} at ${p.x},${p.y}`).toBe(false);
    }
  });
});
