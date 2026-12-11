import { describe, expect, it } from 'vitest';
import manifest from '../../../maps/farm/farm_manifest.json';
import {
  buySeeds, claim, clear, contain, CROPS, freshFarm, harvest, inside, parseFarm, plant, sell,
  showsOriginal, stageOf, stepMs, tapPlot, water, type FarmSave,
} from './logic';

const T = 1_700_000_000_000;
const empty = (): FarmSave => ({ v: 1, plots: Array(12).fill(null), seeds: { carrot: 2 }, produce: {}, stats: {}, claimed: [] });

describe('lulu farm', () => {
  it('opens a new farm looking like the painting', () => {
    const f = freshFarm(T);
    expect(f.plots).toHaveLength(12);
    expect(f.plots[11]).toBeNull();
    const shown = f.plots.map((p) => (p ? stageOf(p, T) : null));
    expect(shown).toEqual([1, 3, 1, 3, 2, 1, 1, 3, 3, 1, 3, null]);
    expect(f.plots.every((p) => !p || showsOriginal(p, T))).toBe(true);
  });

  it('keeps a real save and never resets it', () => {
    const s = empty();
    expect(parseFarm(JSON.stringify(s), T)).toEqual(s);
    expect(parseFarm(null, T).plots[1]?.crop).toBe('carrot');
    expect(parseFarm('not json', T).v).toBe(1);
  });

  it('plants, waits for water, then grows by real time', () => {
    let [s, r] = plant(empty(), 11, 'carrot', T);
    expect(r).toMatchObject({ ok: true, kind: 'planted' });
    expect(s.seeds.carrot).toBe(1);
    const p = () => s.plots[11]!;
    expect(stageOf(p(), T + 10 * stepMs('carrot'))).toBe(0);
    [s, r] = water(s, 11, T);
    expect(r).toMatchObject({ ok: true, kind: 'watered' });
    expect(stageOf(p(), T + stepMs('carrot'))).toBe(1);
    expect(stageOf(p(), T + 2 * stepMs('carrot'))).toBe(2);
    // closed for a day: still ripe when back
    expect(stageOf(p(), T + 86_400_000)).toBe(3);
  });

  it('only harvests ripe crops, into the bag', () => {
    let [s] = plant(empty(), 0, 'carrot', T);
    [s] = water(s, 0, T);
    expect(harvest(s, 0, T + 1000)[1]).toMatchObject({ ok: false, why: 'notRipe' });
    const [after, r] = harvest(s, 0, T + 3 * stepMs('carrot'));
    expect(r).toMatchObject({ ok: true, count: CROPS.carrot.yield });
    expect(after.plots[0]).toBeNull();
    expect(after.produce.carrot).toBe(CROPS.carrot.yield);
    expect(after.stats['harvested.carrot']).toBe(CROPS.carrot.yield);
  });

  it('needs a seed to plant and an empty plot', () => {
    const s = { ...empty(), seeds: {} };
    expect(plant(s, 0, 'carrot', T)[1]).toMatchObject({ ok: false, why: 'noSeed' });
    const [busy] = plant(empty(), 0, 'carrot', T);
    expect(plant(busy, 0, 'carrot', T)[1]).toMatchObject({ ok: false, why: 'occupied' });
  });

  it('a plain tap does what the plot needs', () => {
    let [s, r] = tapPlot(empty(), 3, 'carrot', T);
    expect(r).toMatchObject({ kind: 'planted' });
    [s, r] = tapPlot(s, 3, 'carrot', T);
    expect(r).toMatchObject({ kind: 'watered' });
    [s, r] = tapPlot(s, 3, 'carrot', T + 3 * stepMs('carrot'));
    expect(r).toMatchObject({ kind: 'harvested' });
  });

  it('the hoe clears a plot', () => {
    const [s] = plant(empty(), 2, 'carrot', T);
    expect(clear(s, 2)[0].plots[2]).toBeNull();
  });

  it('buys seeds within the wallet and sells produce', () => {
    expect(buySeeds(empty(), 'pumpkin', 1, 50)).toBeNull();
    const [s, cost] = buySeeds(empty(), 'carrot', 5, 100)!;
    expect(cost).toBe(CROPS.carrot.seed * 5);
    expect(s.seeds.carrot).toBe(7);
    const full = { ...empty(), produce: { carrot: 4 } };
    expect(sell(full, 'carrot', 5)).toBeNull();
    const [sold, coins] = sell(full, 'carrot', 4)!;
    expect(coins).toBe(CROPS.carrot.sell * 4);
    expect(sold.produce.carrot).toBe(0);
    expect(sold.stats.sold).toBe(4);
  });

  it('pays a task once, when done', () => {
    const s = { ...empty(), stats: { watered: 10 } };
    expect(claim(empty(), 'water')).toBeNull();
    const [done, reward] = claim(s, 'water')!;
    expect(reward).toBeGreaterThan(0);
    expect(claim(done, 'water')).toBeNull();
  });

  it('hits each plot polygon at its centre and nowhere else', () => {
    manifest.plots.forEach((p, i) => {
      const cx = p.polygon.reduce((a, q) => a + q[0], 0) / 4;
      const cy = p.polygon.reduce((a, q) => a + q[1], 0) / 4;
      const hits = manifest.plots.filter((q) => inside(q.polygon, cx, cy)).map((q) => q.id);
      expect(hits, `plot ${i + 1}`).toEqual([p.id]);
    });
    expect(manifest.plots.some((q) => inside(q.polygon, 100, 100))).toBe(false);
  });

  it('fits the picture whole into any window', () => {
    expect(contain(1672, 941, 1672, 941)).toEqual({ scale: 1, x: 0, y: 0 });
    const phone = contain(390, 844, 1672, 941);
    expect(phone.x).toBe(0);
    expect(phone.y).toBeGreaterThan(0);
  });
});
