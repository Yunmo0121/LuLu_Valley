// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { toTile } from './grid';
import { FISHING, FISH, pickFish, toWorld } from './pond';
import { buildValley } from './valley';
import { blocked, findPath } from './walk';

const map = buildValley('tent');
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

  it('picks fish by their weights', () => {
    expect(pickFish(0)).toBe(FISH[0].id);
    expect(pickFish(0.999)).toBe('fish_koi');
    const counts: Record<string, number> = {};
    for (let i = 0; i < 1000; i++) counts[pickFish(i / 1000)] = (counts[pickFish(i / 1000)] ?? 0) + 1;
    expect(counts.fish_green).toBe(600);
    expect(counts.fish_koi).toBe(100);
  });
});
