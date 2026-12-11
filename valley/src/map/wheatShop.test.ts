// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { toTile } from './grid';
import { forHome } from './home';
import { valleyMap, wheatShop } from './maps';
import { blocked, findPath } from './walk';
import { SHOP_AREAS } from './wheatShop';

const centre = (a: { x: number; y: number; width: number; height: number }) => ({ x: a.x + a.width / 2, y: a.y + a.height / 2 });

describe("Xiaomai's shop in the valley", () => {
  const map = { ...forHome(valleyMap, 'tent'), areas: [...forHome(valleyMap, 'tent').areas, ...SHOP_AREAS] };
  const door = toTile(map, centre(SHOP_AREAS.find((a) => a.type === 'shop_door')!));
  const out = toTile(map, SHOP_AREAS.find((a) => a.name === 'from_shop')!);
  const home = toTile(map, map.areas.find((a) => a.name === 'spawn_li')!);

  it('walls are solid but the door is not', () => {
    expect(blocked(map, toTile(map, { x: 640, y: 310 }))).toBe(true);
    expect(blocked(map, toTile(map, { x: 700, y: 310 }))).toBe(true);
    expect(blocked(map, door)).toBe(false);
    expect(blocked(map, out)).toBe(false);
  });

  it('can be walked to from home', () => {
    expect(findPath(map, home, door).length).toBeGreaterThan(0);
    expect(findPath(map, out, door).length).toBeGreaterThan(0);
  });
});

describe("inside Xiaomai's shop", () => {
  const spawn = toTile(wheatShop, wheatShop.areas.find((a) => a.name === 'EntranceSpawn')!);
  const front = toTile(wheatShop, wheatShop.areas.find((a) => a.name === 'CounterFront')!);
  const exit = wheatShop.areas.find((a) => a.type === 'exit')!;

  it('shows the original painting at 4 art pixels a game pixel', () => {
    expect(wheatShop.scale).toBe(4);
    expect(wheatShop.pictures[0].image).toContain('wheat_shop_interior_composite.png');
  });

  it('has floor in front of the counter, not behind it', () => {
    expect(blocked(wheatShop, spawn)).toBe(false);
    expect(blocked(wheatShop, front)).toBe(false);
    expect(blocked(wheatShop, toTile(wheatShop, { x: 97, y: 80 }))).toBe(true);
    expect(findPath(wheatShop, spawn, front).length).toBeGreaterThan(0);
  });

  it('comes in above the exit and can walk out', () => {
    expect(spawn.ty * wheatShop.tileHeight).toBeLessThan(exit.y);
    expect(findPath(wheatShop, spawn, toTile(wheatShop, centre(exit))).length).toBeGreaterThan(0);
  });
});
