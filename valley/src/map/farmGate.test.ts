// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { FARM_GATE } from './farmGate';
import { toTile } from './grid';
import { forHome } from './home';
import { valleyMap } from './maps';
import { blocked, findPath } from './walk';

describe('the way into Lulu Farm', () => {
  const map = forHome(valleyMap, 'tent');
  const [gate, back] = FARM_GATE;
  const home = toTile(map, map.areas.find((a) => a.name === 'spawn_li')!);
  const out = toTile(map, back);
  const door = toTile(map, { x: gate.x + gate.width / 2, y: gate.y + gate.height / 2 });

  it('comes back on open ground, outside the gate', () => {
    expect(blocked(map, out)).toBe(false);
    const inGate = back.x >= gate.x && back.x < gate.x + gate.width && back.y >= gate.y && back.y < gate.y + gate.height;
    expect(inGate).toBe(false);
  });

  it('can be walked to from home and from where you come back', () => {
    expect(findPath(map, home, door).length).toBeGreaterThan(0);
    expect(findPath(map, out, door).length).toBeGreaterThan(0);
  });
});
