import { cropStage, readyAt } from './crops';
import type { Crop, FarmState, Player, PlayerId } from './types';
import type { Grid } from '../map/grid';
import type { Area } from '../map/tmx';

export interface Farm {
  owner: PlayerId | 'both';
  x: number;
  y: number;
  width: number;
  height: number;
}

export type TapResult =
  | { kind: 'planted'; crop: string }
  | { kind: 'harvested'; crop: string; to: PlayerId; count: number }
  | { kind: 'growing'; crop: string; msLeft: number }
  | { kind: 'notYours'; owner: PlayerId }
  | { kind: 'none' };

export const emptyFarm = (): FarmState => ({ home: 'tent', plots: {}, bag: { li: {}, ye: {} } });

export const plotKey = (x: number, y: number) => `${x},${y}`;

export function farmsFrom(areas: Area[], g: Grid): Farm[] {
  return areas
    .filter((a) => a.type === 'farm')
    .map((a) => ({
      owner: a.props.owner as PlayerId | 'both',
      x: a.x / g.tileWidth,
      y: a.y / g.tileHeight,
      width: a.width / g.tileWidth,
      height: a.height / g.tileHeight,
    }));
}

export function plotAt(farms: Farm[], x: number, y: number): Farm | undefined {
  return farms.find((f) => x >= f.x && x < f.x + f.width && y >= f.y && y < f.y + f.height);
}

export function tapPlot(
  state: FarmState,
  farms: Farm[],
  crops: Record<string, Crop>,
  player: Player,
  x: number,
  y: number,
  now: number,
): { state: FarmState; result: TapResult } {
  const farm = plotAt(farms, x, y);
  if (!farm) return { state, result: { kind: 'none' } };
  if (farm.owner !== player.id && farm.owner !== 'both') return { state, result: { kind: 'notYours', owner: farm.owner } };

  const key = plotKey(x, y);
  const plot = state.plots[key];
  if (!plot) {
    const plots = { ...state.plots, [key]: { crop: player.crop, plantedAt: now } };
    return { state: { ...state, plots }, result: { kind: 'planted', crop: player.crop } };
  }

  const crop = crops[plot.crop];
  if (cropStage(crop, plot, now) < 3) {
    return { state, result: { kind: 'growing', crop: plot.crop, msLeft: readyAt(crop, plot) - now } };
  }

  const plots = { ...state.plots };
  if (crop.regrowHours) plots[key] = { ...plot, regrowFrom: now };
  else delete plots[key];
  const to = player.partner;
  const count = (state.bag[to][plot.crop] ?? 0) + 1;
  const bag = { ...state.bag, [to]: { ...state.bag[to], [plot.crop]: count } };
  return { state: { ...state, plots, bag }, result: { kind: 'harvested', crop: plot.crop, to, count } };
}

// The second valley moved the gardens. Crops planted before move with their garden,
// once: each garden says where it was (`was`, in tiles) and saves remember they moved.
export function movePlots(state: FarmState, areas: Area[], tile: number): FarmState {
  if (state.layout === 2) return { ...state };
  const plots: FarmState['plots'] = {};
  for (const [key, plot] of Object.entries(state.plots)) {
    const [x, y] = key.split(',').map(Number);
    const farm = areas.find((a) => {
      if (a.type !== 'farm' || !a.props.was) return false;
      const [wx, wy] = a.props.was.split(',').map(Number);
      return x >= wx && x < wx + a.width / tile && y >= wy && y < wy + a.height / tile;
    });
    if (!farm) continue;
    const [wx, wy] = farm.props.was.split(',').map(Number);
    plots[plotKey(x - wx + farm.x / tile, y - wy + farm.y / tile)] = plot;
  }
  return { ...state, plots, layout: 2 };
}
