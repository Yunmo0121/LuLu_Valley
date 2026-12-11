// Lulu Farm: twelve plots you tap rather than walk to. A seed needs water before it
// starts; after that it grows on its own through sprout and young plant to ripe,
// counted from timestamps so it keeps growing while the game is closed.
import data from '../data/farm.json';

export type CropId = keyof typeof data.crops;
export interface CropInfo {
  stepMinutes: number;
  seed: number;
  sell: number;
  yield: number;
}
export const CROPS = data.crops as Record<CropId, CropInfo>;
export const CROP_IDS = Object.keys(CROPS) as CropId[];
export const TASKS = data.tasks;
export const PLOT_COUNT = 12;
const MINUTE = 60_000;

// 0 seed, 1 sprout, 2 young plant, 3 ripe
export type Stage = 0 | 1 | 2 | 3;

export interface PlotState {
  crop: CropId;
  plantedAt: number;
  wateredAt: number | null;
  // still drawn with the plot's original painting while it stays as painted
  original?: Stage;
}

export interface FarmSave {
  v: 1;
  plots: (PlotState | null)[];
  seeds: Partial<Record<CropId, number>>;
  produce: Partial<Record<CropId, number>>;
  stats: Record<string, number>;
  claimed: string[];
}

export const stepMs = (crop: CropId) => CROPS[crop].stepMinutes * MINUTE;

export function stageOf(p: PlotState, now: number): Stage {
  if (p.wateredAt === null) return 0;
  return Math.min(3, Math.max(0, Math.floor((now - p.wateredAt) / stepMs(p.crop)))) as Stage;
}

export function msToRipe(p: PlotState, now: number): number {
  if (p.wateredAt === null) return Infinity;
  return Math.max(0, p.wateredAt + 3 * stepMs(p.crop) - now);
}

export const thirsty = (p: PlotState) => p.wateredAt === null;

// The picture the farm was painted with, so a new farm opens looking exactly like it.
// Each painted plot is set back in time to the stage it shows.
export function freshFarm(now: number): FarmSave {
  const painted: ([CropId, Stage] | null)[] = [
    ['greens', 1], ['carrot', 3], ['strawberry', 1], ['strawberry', 3],
    ['carrot', 2], ['wheat', 1], ['sunflower', 1], ['greens', 3],
    ['greens', 3], ['pumpkin', 1], ['carrot', 3], null,
  ];
  const plots = painted.map((p) => {
    if (!p) return null;
    const [crop, stage] = p;
    const wateredAt = now - (stage + 0.3) * stepMs(crop);
    return { crop, plantedAt: wateredAt, wateredAt, original: stage };
  });
  return { v: 1, plots, seeds: { ...data.starterSeeds }, produce: {}, stats: {}, claimed: [] };
}

export function parseFarm(raw: string | null, now: number): FarmSave {
  if (!raw) return freshFarm(now);
  try {
    const s = JSON.parse(raw) as FarmSave;
    if (s.v !== 1 || !Array.isArray(s.plots)) return freshFarm(now);
    const plots = Array.from({ length: PLOT_COUNT }, (_, i) => s.plots[i] ?? null);
    return { v: 1, plots, seeds: s.seeds ?? {}, produce: s.produce ?? {}, stats: s.stats ?? {}, claimed: s.claimed ?? [] };
  } catch {
    return freshFarm(now);
  }
}

// whether the plot still matches its original painting
export function showsOriginal(p: PlotState | null, now: number): boolean {
  return !!p && p.original !== undefined && stageOf(p, now) === p.original;
}

export type Result =
  | { ok: true; kind: 'planted' | 'watered'; crop: CropId }
  | { ok: true; kind: 'harvested'; crop: CropId; count: number }
  | { ok: true; kind: 'cleared' }
  | { ok: false; why: 'noSeed' | 'occupied' | 'empty' | 'notThirsty' | 'notRipe'; crop?: CropId; msLeft?: number };

const bump = (stats: Record<string, number>, key: string, n = 1) => ({ ...stats, [key]: (stats[key] ?? 0) + n });

function setPlot(s: FarmSave, i: number, p: PlotState | null): FarmSave {
  const plots = s.plots.slice();
  plots[i] = p;
  return { ...s, plots };
}

export function plant(s: FarmSave, i: number, crop: CropId, now: number): [FarmSave, Result] {
  if (s.plots[i]) return [s, { ok: false, why: 'occupied' }];
  if (!s.seeds[crop]) return [s, { ok: false, why: 'noSeed', crop }];
  const next = setPlot(s, i, { crop, plantedAt: now, wateredAt: null });
  return [
    { ...next, seeds: { ...s.seeds, [crop]: s.seeds[crop]! - 1 }, stats: bump(s.stats, 'planted') },
    { ok: true, kind: 'planted', crop },
  ];
}

export function water(s: FarmSave, i: number, now: number): [FarmSave, Result] {
  const p = s.plots[i];
  if (!p) return [s, { ok: false, why: 'empty' }];
  if (!thirsty(p)) return [s, { ok: false, why: 'notThirsty', crop: p.crop }];
  const next = setPlot(s, i, { ...p, wateredAt: now, original: undefined });
  return [{ ...next, stats: bump(s.stats, 'watered') }, { ok: true, kind: 'watered', crop: p.crop }];
}

export function harvest(s: FarmSave, i: number, now: number): [FarmSave, Result] {
  const p = s.plots[i];
  if (!p) return [s, { ok: false, why: 'empty' }];
  if (stageOf(p, now) < 3) return [s, { ok: false, why: 'notRipe', crop: p.crop, msLeft: msToRipe(p, now) }];
  const count = CROPS[p.crop].yield;
  const next = setPlot(s, i, null);
  return [
    {
      ...next,
      produce: { ...s.produce, [p.crop]: (s.produce[p.crop] ?? 0) + count },
      stats: bump(bump(s.stats, `harvested.${p.crop}`, count), 'harvested', count),
    },
    { ok: true, kind: 'harvested', crop: p.crop, count },
  ];
}

// the hoe: dig up whatever is there and start over
export function clear(s: FarmSave, i: number): [FarmSave, Result] {
  if (!s.plots[i]) return [s, { ok: false, why: 'empty' }];
  return [setPlot(s, i, null), { ok: true, kind: 'cleared' }];
}

// a tap without a tool: plant, water or harvest, whichever the plot needs
export function tapPlot(s: FarmSave, i: number, seed: CropId, now: number): [FarmSave, Result] {
  const p = s.plots[i];
  if (!p) return plant(s, i, seed, now);
  if (thirsty(p)) return water(s, i, now);
  return harvest(s, i, now);
}

export function buySeeds(s: FarmSave, crop: CropId, n: number, wallet: number): [FarmSave, number] | null {
  const cost = CROPS[crop].seed * n;
  if (n <= 0 || cost > wallet) return null;
  return [{ ...s, seeds: { ...s.seeds, [crop]: (s.seeds[crop] ?? 0) + n } }, cost];
}

export function sell(s: FarmSave, crop: CropId, n: number): [FarmSave, number] | null {
  const have = s.produce[crop] ?? 0;
  if (n <= 0 || n > have) return null;
  return [{ ...s, produce: { ...s.produce, [crop]: have - n }, stats: bump(s.stats, 'sold', n) }, CROPS[crop].sell * n];
}

export const taskProgress = (s: FarmSave, stat: string) => s.stats[stat] ?? 0;

export function claim(s: FarmSave, id: string): [FarmSave, number] | null {
  const task = TASKS.find((t) => t.id === id);
  if (!task || s.claimed.includes(id) || taskProgress(s, task.stat) < task.goal) return null;
  return [{ ...s, claimed: [...s.claimed, id] }, task.reward];
}

// point-in-polygon, for tapping the slanted plots
export function inside(poly: number[][], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

// fit the fixed picture inside the window, whole, centred
export function contain(w: number, h: number, dw: number, dh: number) {
  const scale = Math.min(w / dw, h / dh);
  return { scale, x: (w - dw * scale) / 2, y: (h - dh * scale) / 2 };
}
