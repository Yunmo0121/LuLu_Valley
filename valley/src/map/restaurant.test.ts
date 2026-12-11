// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { toTile } from './grid';
import type { Area } from './tmx';
import { buildValley } from './valley';
import { blocked, findPath } from './walk';

const map = buildValley('tent');
const named = (n: string) => map.areas.find((a) => a.name === n)!;
const centre = (a: Area) => toTile(map, { x: a.x + a.width / 2, y: a.y + a.height / 2 });

describe('the restaurant', () => {
  it('has solid walls and an open door', () => {
    expect(blocked(map, toTile(map, { x: 62, y: 119 }))).toBe(true);
    expect(blocked(map, toTile(map, { x: 132, y: 119 }))).toBe(true);
    expect(blocked(map, centre(named('to_kitchen')))).toBe(false);
  });

  it('can be walked to from home, and comes back outside the door', () => {
    const home = toTile(map, named('spawn_li'));
    const back = named('from_kitchen');
    const door = named('to_kitchen');
    expect(findPath(map, home, centre(door)).length).toBeGreaterThan(0);
    expect(blocked(map, toTile(map, back))).toBe(false);
    expect(back.y >= door.y + door.height).toBe(true);
    expect(findPath(map, toTile(map, back), centre(door)).length).toBeGreaterThan(0);
  });
});
