// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { toTile } from './grid';
import { forHome } from './home';
import { valleyMap } from './maps';
import { RESTAURANT_AREAS, RESTAURANT_REPLACES } from './restaurant';
import type { Area } from './tmx';
import { blocked, findPath } from './walk';

const v = forHome(valleyMap, 'tent');
const r = RESTAURANT_REPLACES;
const near = (o: { x: number; y: number }, p: { x: number; y: number }) => Math.hypot(o.x - p.x, o.y - p.y) < 4;
const map = {
  ...v,
  objects: v.objects.filter((o) => !(o.name === r.object.name && near(o, r.object.near))),
  areas: [...v.areas.filter((a) => !(a.name === r.area.name && near(a, r.area.near))), ...RESTAURANT_AREAS],
};
const named = (n: string) => map.areas.find((a) => a.name === n)!;
const centre = (a: Area) => toTile(map, { x: a.x + a.width / 2, y: a.y + a.height / 2 });

describe('the restaurant', () => {
  it('makes way for one tree only', () => {
    expect(v.objects.length - map.objects.length).toBe(1);
  });

  it('has solid walls and an open door', () => {
    expect(blocked(map, toTile(map, { x: 230, y: 135 }))).toBe(true);
    expect(blocked(map, toTile(map, { x: 300, y: 135 }))).toBe(true);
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
