// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { FARM_GATE } from './farmGate';
import { toTile } from './grid';
import { forHome } from './home';
import { valleyMap } from './maps';
import { POND_AREAS } from './pond';
import { BANKS, DECK, RIVER, RIVER_AREAS } from './river';
import { TREE_AREAS } from './trees';
import { blocked, findPath } from './walk';
import { SHOP_AREAS } from './wheatShop';
import { WINDMILL_AREAS, WINDMILL_REPLACES } from './windmill';

const v = forHome(valleyMap, 'tent');
const kept = v.areas.filter((a) => a.name !== WINDMILL_REPLACES.area.name);
const map = { ...v, areas: [...kept, ...FARM_GATE, ...SHOP_AREAS, ...WINDMILL_AREAS, ...POND_AREAS, ...TREE_AREAS, ...RIVER_AREAS] };
const at = (p: { x: number; y: number }) => toTile(map, p);

describe('the river and its bridge', () => {
  it('keeps feet out of the water', () => {
    expect(blocked(map, at({ x: RIVER.x + 70, y: RIVER.y + 30 }))).toBe(true);
    expect(blocked(map, at({ x: RIVER.x + 150, y: RIVER.y + 85 }))).toBe(true);
  });

  it('lets the couple stand on the bridge and both banks', () => {
    expect(blocked(map, at(BANKS.middle))).toBe(false);
    expect(blocked(map, at(BANKS.west))).toBe(false);
    expect(blocked(map, at(BANKS.east))).toBe(false);
    expect(DECK.length).toBeGreaterThan(4);
  });

  it('crosses by the bridge', () => {
    const start = BANKS.west;
    const path = findPath(map, at(start), at(BANKS.east)).map((p) => ({ x: p.tx * map.tileWidth, y: p.ty * map.tileHeight }));
    expect(path.length).toBeGreaterThan(0);
    // follow the route and see where it is over the middle of the river
    const mid = RIVER.x + 118;
    const line = [start, ...path];
    const seg = line.findIndex((p, k) => k > 0 && line[k - 1].x <= mid && p.x >= mid);
    const [a, b] = [line[seg - 1], line[seg]];
    const y = a.y + ((b.y - a.y) * (mid - a.x)) / (b.x - a.x);
    expect(y).toBeGreaterThan(RIVER.y + 40);
    expect(y).toBeLessThan(RIVER.y + 52);
  });

  it('still lets home reach both banks', () => {
    const home = at(map.areas.find((a) => a.name === 'spawn_li')!);
    expect(findPath(map, home, at(BANKS.west)).length).toBeGreaterThan(0);
    expect(findPath(map, home, at(BANKS.east)).length).toBeGreaterThan(0);
  });
});
