// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { movePlots } from '../logic/farm';
import { BRIDGE, GROUND_AREAS } from './ground';
import { toTile } from './grid';
import { valleyMap } from './maps';
import { buildValley } from './valley';
import { blocked, findPath } from './walk';

const map = buildValley('tent');
const at = (x: number, y: number) => toTile(map, { x, y });
const spot = (name: string) => toTile(map, map.areas.find((a) => a.name === name)!);

describe('the second valley', () => {
  it('keeps feet out of the river but lets them over the bridge', () => {
    expect(blocked(map, at(430, 40))).toBe(true);
    expect(blocked(map, at(384, 220))).toBe(true);
    const west = at(BRIDGE.x - 4, 170);
    const east = at(BRIDGE.x + BRIDGE.width + 4, 182);
    expect(blocked(map, west)).toBe(false);
    expect(blocked(map, east)).toBe(false);
    const path = findPath(map, west, east);
    expect(path.length).toBeGreaterThan(0);
    // crossing goes over the deck, not round the river's ends
    const top = Math.min(...path.map((p) => p.ty * map.tileHeight));
    expect(top).toBeGreaterThan(BRIDGE.y + 10);
  });

  it('stays inside the trees', () => {
    expect(blocked(map, at(10, 10))).toBe(true);
    expect(blocked(map, at(760, 500))).toBe(true);
    expect(blocked(map, at(380, 300))).toBe(false);
  });

  it('reaches every door from home, for every home', () => {
    for (const home of ['tent', 'cottage', 'house'] as const) {
      const m = buildValley(home);
      const from = toTile(m, m.areas.find((a) => a.name === 'door_out')!);
      for (const name of ['to_kitchen', 'to_shop', 'to_windmill', 'to_farm', 'to_adventure', 'to_goldmine', 'from_kitchen', 'from_shop', 'from_windmill', 'from_farm', 'from_adventure', 'from_goldmine']) {
        const a = m.areas.find((x) => x.name === name)!;
        const to = toTile(m, { x: a.x + a.width / 2, y: a.y + a.height / 2 });
        expect(findPath(m, from, to).length, `${home} to ${name}`).toBeGreaterThan(0);
      }
    }
  }, 30_000);

  it('can walk to every garden plot', () => {
    for (const f of map.areas.filter((a) => a.type === 'farm')) {
      for (let y = f.y; y < f.y + f.height; y += 16) {
        for (let x = f.x; x < f.x + f.width; x += 16) expect(blocked(map, at(x + 8, y + 8)), `${f.name} ${x},${y}`).toBe(false);
      }
      expect(findPath(map, spot('spawn_li'), at(f.x + 8, f.y + 8)).length).toBeGreaterThan(0);
    }
  });

  it('has its river shapes from the picture', () => {
    expect(GROUND_AREAS.filter((a) => a.type === 'blockShape').length).toBeGreaterThan(50);
    expect(valleyMap.layers.map((l) => l.name)).toEqual(['Ground']);
  });

  it('moves old crops along with their garden, once', () => {
    const plot = { crop: 'li', plantedAt: 1 };
    const old = { home: 'tent' as const, plots: { '10,10': plot, '33,8': plot, '0,0': plot }, bag: { li: {}, ye: {} } };
    const moved = movePlots(old, map.areas, 16);
    expect(moved.plots).toEqual({ '3,19': plot, '36,10': plot });
    expect(movePlots(moved, map.areas, 16).plots).toEqual(moved.plots);
  });
});

describe('the adventure entrances', () => {
  it('have solid walls, an open door, and bring you back below it', () => {
    for (const [door, back] of [['to_adventure', 'from_adventure'], ['to_goldmine', 'from_goldmine']]) {
      const d = map.areas.find((a) => a.name === door)!;
      const b = map.areas.find((a) => a.name === back)!;
      expect(blocked(map, at(d.x + d.width / 2, d.y + d.height / 2))).toBe(false);
      expect(blocked(map, at(d.x + d.width / 2, d.y - 4))).toBe(true);
      expect(blocked(map, at(b.x, b.y))).toBe(false);
      expect(b.y).toBeGreaterThan(d.y + d.height);
    }
  });
});
