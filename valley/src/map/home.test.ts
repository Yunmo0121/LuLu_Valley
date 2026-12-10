import { describe, expect, it } from 'vitest';
import { forHome } from './home';
import type { ValleyMap } from './tmx';

const thing = (name: string, home?: string) => ({
  name,
  gid: 1,
  x: 0,
  y: 0,
  width: 1,
  height: 1,
  type: 'block',
  props: (home ? { home } : {}) as Record<string, string>,
});

const map: ValleyMap = {
  scale: 1,
  pictures: [],
  width: 1,
  height: 1,
  tileWidth: 32,
  tileHeight: 32,
  ground: [0],
  layers: [],
  sheets: [],
  anims: new Map(),
  tiles: new Map(),
  decor: [thing('flowers')],
  objects: [thing('tent', 'tent'), thing('house_small', 'cottage'), thing('house_home', 'house'), thing('tree')],
  areas: [thing('house', 'cottage,house'), thing('door')],
};

const names = (list: { name: string }[]) => list.map((t) => t.name);

describe('forHome', () => {
  it('shows the tent at the start', () => {
    const m = forHome(map, 'tent');
    expect(names(m.objects)).toEqual(['tent', 'tree']);
    expect(names(m.areas)).toEqual(['door']);
  });

  it('keeps things tagged for several homes', () => {
    expect(names(forHome(map, 'cottage').areas)).toEqual(['house', 'door']);
    expect(names(forHome(map, 'house').objects)).toEqual(['house_home', 'tree']);
  });

  it('leaves untagged things alone', () => {
    expect(names(forHome(map, 'house').decor)).toEqual(['flowers']);
  });
});
