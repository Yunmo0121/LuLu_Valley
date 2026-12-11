// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { toTile } from './grid';
import { forHome } from './home';
import { valleyMap } from './maps';
import { FISHING, FISH, HIDDEN_OBJECTS, pickFish, POND_AREAS, toWorld } from './pond';
import { blocked, findPath } from './walk';

const valley = forHome(valleyMap, 'tent');
const map = {
  ...valley,
  objects: valley.objects.filter((o) => !HIDDEN_OBJECTS.some((h) => o.name === h.name && Math.hypot(o.x - h.near.x, o.y - h.near.y) < 4)),
  areas: [...valley.areas.filter((a) => !(a.name === 'rock footprint' && a.x === 552)), ...POND_AREAS],
};
const at = (p: { x: number; y: number }) => toTile(map, p);

describe('the pond', () => {
  it('keeps feet out of the water and the trees', () => {
    expect(blocked(map, at(FISHING.bobber))).toBe(true);
    expect(blocked(map, at(toWorld([330, 270])))).toBe(true);
    expect(blocked(map, at(toWorld([150, 100])))).toBe(true);
  });

  it('lets the couple stand on the dock and the stepping stones', () => {
    expect(blocked(map, at(FISHING.stand))).toBe(false);
    expect(blocked(map, at(toWorld([658, 355])))).toBe(false);
  });

  it('reaches the dock from the stepping stones and from home', () => {
    const home = at(map.areas.find((a) => a.name === 'spawn_li')!);
    expect(findPath(map, at(toWorld([658, 355])), at(FISHING.stand)).length).toBeGreaterThan(0);
    expect(findPath(map, home, at(FISHING.stand)).length).toBeGreaterThan(0);
  });

  it('hides only the rock that stood where the dock is', () => {
    expect(valley.objects.filter((o) => o.name === 'rock').length - map.objects.filter((o) => o.name === 'rock').length).toBe(1);
  });

  it('picks fish by their weights', () => {
    expect(pickFish(0)).toBe(FISH[0].id);
    expect(pickFish(0.999)).toBe('fish_koi');
    const counts: Record<string, number> = {};
    for (let i = 0; i < 1000; i++) counts[pickFish(i / 1000)] = (counts[pickFish(i / 1000)] ?? 0) + 1;
    expect(counts.fish_green).toBe(600);
    expect(counts.fish_koi).toBe(100);
  });
});
