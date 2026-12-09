import type { Crop, Plot } from './types';

export type Stage = 0 | 1 | 2 | 3;

export const HOUR = 3_600_000;

// Growth is derived from timestamps rather than ticked, so a plot is right
// even after the game has been closed for days.
export function readyAt(crop: Crop, plot: Plot): number {
  if (plot.regrowFrom !== undefined) return plot.regrowFrom + crop.regrowHours! * HOUR;
  return plot.plantedAt + crop.growHours * HOUR;
}

export function cropStage(crop: Crop, plot: Plot, now: number): Stage {
  if (now >= readyAt(crop, plot)) return 3;
  if (plot.regrowFrom !== undefined) return 2;
  const step = (crop.growHours * HOUR) / 3;
  return Math.floor((now - plot.plantedAt) / step) as Stage;
}
