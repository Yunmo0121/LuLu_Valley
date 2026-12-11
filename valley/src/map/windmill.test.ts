// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { toTile } from './grid';
import { forHome } from './home';
import { valleyMap, windmillFloors } from './maps';
import type { Area, ValleyMap } from './tmx';
import { blocked, findPath } from './walk';
import { WINDMILL_AREAS, WINDMILL_REPLACES } from './windmill';

const centre = (a: Area) => ({ x: a.x + a.width / 2, y: a.y + a.height / 2 });
const named = (m: ValleyMap, name: string) => m.areas.find((a) => a.name === name)!;
const inArea = (a: Area, p: { x: number; y: number }) => p.x >= a.x && p.x < a.x + a.width && p.y >= a.y && p.y < a.y + a.height;

describe('the windmill house in the valley', () => {
  const v = forHome(valleyMap, 'tent');
  const r = WINDMILL_REPLACES;
  const map: ValleyMap = {
    ...v,
    objects: v.objects.filter((o) => !(o.name === r.object.name && Math.hypot(o.x - r.object.near.x, o.y - r.object.near.y) < 4)),
    areas: [...v.areas.filter((a) => a.name !== r.area.name), ...WINDMILL_AREAS],
  };
  const door = toTile(map, centre(named(map, 'to_windmill')));
  const out = toTile(map, named(map, 'from_windmill'));

  it('stands where the old windmill was', () => {
    expect(v.objects.some((o) => o.name === 'windmill_0')).toBe(true);
    expect(map.objects.some((o) => o.name === 'windmill_0')).toBe(false);
  });

  it('has solid walls and an open door, reachable from home', () => {
    expect(blocked(map, toTile(map, { x: 595, y: 96 }))).toBe(true);
    expect(blocked(map, toTile(map, { x: 650, y: 96 }))).toBe(true);
    expect(blocked(map, door)).toBe(false);
    expect(blocked(map, out)).toBe(false);
    expect(inArea(named(map, 'to_windmill'), named(map, 'from_windmill'))).toBe(false);
    const home = toTile(map, named(map, 'spawn_li'));
    expect(findPath(map, home, door).length).toBeGreaterThan(0);
  });
});

describe('inside the windmill house', () => {
  for (const [floor, map] of Object.entries(windmillFloors)) {
    const spawns = map.areas.filter((a) => a.type === 'spawn');
    const triggers = map.areas.filter((a) => a.type === 'exit' || a.type === 'stairs');

    it(`${floor}: every arrival is on the floor and outside the doorways`, () => {
      for (const s of spawns) {
        expect(blocked(map, toTile(map, s)), s.name).toBe(false);
        for (const t of triggers) expect(inArea(t, s), `${s.name} in ${t.name}`).toBe(false);
      }
    });

    it(`${floor}: the way out, the stairs and the furniture can all be walked to`, () => {
      const start = toTile(map, spawns[0]);
      for (const t of triggers) expect(findPath(map, start, toTile(map, centre(t))).length, t.name).toBeGreaterThan(0);
      const front = spawns.find((s) => s.name.endsWith('Front'))!;
      expect(findPath(map, start, toTile(map, front)).length).toBeGreaterThan(0);
    });
  }

  it('the stairs lead to each other', () => {
    expect(windmillFloors['1f'].areas.find((a) => a.type === 'stairs')!.props.to).toBe('2f');
    expect(windmillFloors['2f'].areas.find((a) => a.type === 'stairs')!.props.to).toBe('1f');
    expect(windmillFloors['2f'].areas.some((a) => a.type === 'spawn' && a.props.from === '1f')).toBe(true);
    expect(windmillFloors['1f'].areas.some((a) => a.type === 'spawn' && a.props.from === '2f')).toBe(true);
  });
});
