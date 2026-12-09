// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import tmx from '../../../maps/lulu_home/lulu_home.tmx?raw';
import groundTsx from '../../../maps/lulu_home/lulu_ground.tsx?raw';
import objectsTsx from '../../../maps/lulu_home/lulu_objects.tsx?raw';
import { parseMap } from './tmx';

const map = parseMap(tmx, { 'lulu_ground.tsx': groundTsx, 'lulu_objects.tsx': objectsTsx });

describe('parseMap on the home map', () => {
  it('reads the grid and ground layer', () => {
    expect(map).toMatchObject({ width: 48, height: 32, tileWidth: 32, tileHeight: 32 });
    expect(map.ground).toHaveLength(48 * 32);
  });

  it('marks water, hills, banks and the far view as blocking', () => {
    const solid = [...map.tiles.values()].filter((t) => t.collides).map((t) => t.kind);
    expect(solid.sort()).toEqual(['cliff', 'far', 'hill', 'slope', 'water']);
  });

  it('resolves object gids to their images', () => {
    const house = map.objects.find((o) => o.name === 'house_home')!;
    expect(map.tiles.get(house.gid)?.image).toBe('objects/house_home.png');
    expect(map.decor.length).toBeGreaterThan(0);
  });

  it('reads farms and spawn points from the Logic layer', () => {
    const farms = map.areas.filter((a) => a.type === 'farm');
    expect(farms.map((f) => f.props.owner).sort()).toEqual(['li', 'ye']);
    const spawns = map.areas.filter((a) => a.type === 'spawn' && a.props.player).map((a) => a.props.player);
    expect(spawns.sort()).toEqual(['li', 'ye']);
    expect(map.areas.some((a) => a.name === 'door_out')).toBe(true);
  });
});
