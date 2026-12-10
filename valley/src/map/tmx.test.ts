// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { forHome } from './home';
import { valleyMap as map } from './maps';
import { blocked } from './walk';

describe('parseMap on the valley map', () => {
  it('reads the grid and its tile layers', () => {
    expect(map).toMatchObject({ width: 48, height: 32, tileWidth: 16, tileHeight: 16 });
    const names = map.layers.map((l) => l.name);
    expect(names).toEqual(expect.arrayContaining(['Grass', 'Cliffs', 'Paths', 'Water', 'Bridge', 'Farm Soil', 'Collision - Terrain']));
    expect(map.layers.every((l) => l.data.length === 48 * 32)).toBe(true);
    expect(map.sheets.find((s) => s.image === 'grass.png')).toBeDefined();
  });

  it('anchors every drawn object at its bottom centre', () => {
    const cottage = map.objects.find((o) => o.name === 'cottage')!;
    expect(cottage.x).toBe(82 + 92 / 2);
    const tent = map.objects.find((o) => o.name === 'lu_home')!;
    expect(tent.x).toBe(80 + 96 / 2);
  });

  it('reads the windmill and smoke animations', () => {
    const windmill = map.objects.find((o) => o.name.startsWith('windmill'))!;
    expect(map.anims.get(windmill.gid)?.frames).toHaveLength(8);
  });

  it('splits the farms between the two capybaras and a shared one', () => {
    const owners = map.areas.filter((a) => a.type === 'farm').map((a) => a.props.owner);
    expect(owners.sort()).toEqual(['both', 'li', 'ye']);
  });

  it('walls off the collision layer but not the open meadow', () => {
    expect(blocked(map, { tx: 0.5, ty: 0.5 })).toBe(true);
    const spawn = map.areas.find((a) => a.name === 'spawn_li')!;
    expect(blocked(map, { tx: spawn.x / 16, ty: spawn.y / 16 })).toBe(false);
  });

  it('has one door and one way out for each home', () => {
    for (const home of ['tent', 'cottage', 'house'] as const) {
      const m = forHome(map, home);
      expect(m.areas.filter((a) => a.type === 'door')).toHaveLength(1);
      expect(m.areas.filter((a) => a.name === 'door_out')).toHaveLength(1);
    }
  });
});
