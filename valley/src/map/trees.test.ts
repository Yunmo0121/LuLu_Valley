// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { FARM_GATE } from './farmGate';
import { toTile } from './grid';
import { forHome } from './home';
import { valleyMap } from './maps';
import { FISHING, POND_AREAS } from './pond';
import type { Area } from './tmx';
import { TREE_AREAS } from './trees';
import { blocked, findPath } from './walk';
import { SHOP_AREAS } from './wheatShop';
import { WINDMILL_AREAS, WINDMILL_REPLACES } from './windmill';

const v = forHome(valleyMap, 'tent');
// as the valley scene builds it: the old windmill's footprint makes way for the new house
const kept = v.areas.filter((a) => a.name !== WINDMILL_REPLACES.area.name);
const map = { ...v, areas: [...kept, ...FARM_GATE, ...SHOP_AREAS, ...WINDMILL_AREAS, ...POND_AREAS, ...TREE_AREAS] };
const centre = (a: Area) => toTile(map, { x: a.x + a.width / 2, y: a.y + a.height / 2 });
const named = (n: string) => map.areas.find((a) => a.name === n)!;

describe('the green and haitang trees', () => {
  it('stand on open ground, off the paths', () => {
    for (const t of TREE_AREAS) {
      const others = { ...map, areas: map.areas.filter((a) => a !== t) };
      expect(blocked(others, centre(t)), t.name).toBe(false);
    }
  });

  it('leave every way from home open', () => {
    const home = toTile(map, named('spawn_li'));
    const goals = { shop: centre(named('to_shop')), windmill: centre(named('to_windmill')), farm: centre(named('to_farm')), dock: toTile(map, FISHING.stand) };
    for (const [name, goal] of Object.entries(goals)) {
      expect(findPath(map, home, goal).length, name).toBeGreaterThan(0);
      // and the same without the trees, so a failure points at them
      const bare = { ...map, areas: map.areas.filter((a) => !TREE_AREAS.includes(a)) };
      expect(findPath(bare, home, goal).length, `${name} without trees`).toBeGreaterThan(0);
    }
  });
});
