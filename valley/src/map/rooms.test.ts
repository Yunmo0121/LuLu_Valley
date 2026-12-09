// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { rooms, type Floor } from './maps';
import { blocked } from './walk';

const spawnFrom = (floor: Floor, from: string) =>
  rooms[floor].areas.find((a) => a.type === 'spawn' && a.props.from === from);

describe('house rooms', () => {
  it('has a way out to the valley on the ground floor', () => {
    expect(rooms['1f'].areas.some((a) => a.type === 'exit')).toBe(true);
    expect(spawnFrom('1f', 'outside')).toBeDefined();
  });

  it('links the floors both ways by stairs', () => {
    for (const [floor, other] of [['1f', '2f'], ['2f', '1f']] as const) {
      const stairs = rooms[floor].areas.find((a) => a.type === 'stairs')!;
      expect(stairs.props.to).toBe(other);
      expect(spawnFrom(other, floor)).toBeDefined();
    }
  });

  it('puts every arrival spot on open floor, outside any trigger', () => {
    for (const floor of ['1f', '2f'] as const) {
      const map = rooms[floor];
      for (const s of map.areas.filter((a) => a.type === 'spawn')) {
        expect(blocked(map, { tx: s.x / map.tileWidth, ty: s.y / map.tileHeight })).toBe(false);
        const inTrigger = map.areas.some(
          (a) => ['exit', 'stairs'].includes(a.type) && s.x >= a.x && s.x < a.x + a.width && s.y >= a.y && s.y < a.y + a.height,
        );
        expect(inTrigger).toBe(false);
      }
    }
  });
});
