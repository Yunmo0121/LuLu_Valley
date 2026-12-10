// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { forHome } from './home';
import { rooms, type Floor } from './maps';
import { blocked } from './walk';

const spawnFrom = (floor: Floor, from: string) =>
  rooms[floor].areas.find((a) => a.type === 'spawn' && a.props.from === from);

describe('house rooms', () => {
  it('has a way out to the valley on the ground floor', () => {
    expect(rooms['1f'].areas.some((a) => a.type === 'exit')).toBe(true);
    expect(spawnFrom('1f', 'outside')).toBeDefined();
  });

  it('reads the 噜家 room at 4 art pixels per game pixel', () => {
    const tent = rooms.tent;
    expect(tent.scale).toBe(4);
    expect([tent.width * tent.tileWidth, tent.height * tent.tileHeight]).toEqual([160, 144]);
    expect(tent.pictures.map((p) => p.image)).toEqual(['assets/room_original.png']);
    expect(tent.areas.find((a) => a.type === 'WalkableBoundary')?.points?.[0]).toEqual({ x: 70 / 4, y: 194 / 4 });
    const table = tent.objects.find((o) => o.name === 'table')!;
    expect(table.props.sortY).toBe('367');
    expect([table.x - table.width / 2, table.y]).toEqual([260 / 4, 368 / 4]);
  });

  it('has a way in and out of the tent', () => {
    expect(rooms.tent.areas.some((a) => a.type === 'exit')).toBe(true);
    expect(spawnFrom('tent', 'outside')).toBeDefined();
  });

  it('only has stairs once the house has two storeys', () => {
    const stairs = (home: 'cottage' | 'house') => forHome(rooms['1f'], home).areas.some((a) => a.type === 'stairs');
    expect(stairs('cottage')).toBe(false);
    expect(stairs('house')).toBe(true);
  });

  it('links the floors both ways by stairs', () => {
    for (const [floor, other] of [['1f', '2f'], ['2f', '1f']] as const) {
      const stairs = rooms[floor].areas.find((a) => a.type === 'stairs')!;
      expect(stairs.props.to).toBe(other);
      expect(spawnFrom(other, floor)).toBeDefined();
    }
  });

  it('puts every arrival spot on open floor, outside any trigger', () => {
    for (const floor of ['tent', '1f', '2f'] as const) {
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
