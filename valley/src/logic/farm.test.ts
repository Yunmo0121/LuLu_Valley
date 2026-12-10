import { describe, expect, it } from 'vitest';
import { HOUR } from './crops';
import { emptyFarm, farmsFrom, plotAt, tapPlot, type Farm } from './farm';
import type { Player } from './types';

const crops = { watermelon: { growHours: 24 }, mango: { growHours: 24, regrowHours: 12 } };
const li: Player = { id: 'li', name: '李耘噜', crop: 'mango', partner: 'ye' };
const ye: Player = { id: 'ye', name: '叶炜噜', crop: 'watermelon', partner: 'li' };
const farms: Farm[] = [
  { owner: 'li', x: 22, y: 12, width: 3, height: 2 },
  { owner: 'ye', x: 22, y: 15, width: 3, height: 2 },
];

describe('farmsFrom', () => {
  it('converts Tiled farm areas to tile rectangles', () => {
    const area = { name: 'farm_li', type: 'farm', x: 704, y: 384, width: 96, height: 64, props: { owner: 'li' } };
    expect(farmsFrom([area], { width: 48, height: 32, tileWidth: 32, tileHeight: 32 })).toEqual([farms[0]]);
  });
});

describe('plotAt', () => {
  it('finds the farm under a tile', () => {
    expect(plotAt(farms, 24, 13)?.owner).toBe('li');
    expect(plotAt(farms, 22, 16)?.owner).toBe('ye');
    expect(plotAt(farms, 25, 12)).toBeUndefined();
    expect(plotAt(farms, 22, 14)).toBeUndefined();
  });
});

describe('tapPlot', () => {
  it('plants the partner\'s favourite on your own empty plot', () => {
    const { state, result } = tapPlot(emptyFarm(), farms, crops, ye, 22, 15, 5);
    expect(result).toEqual({ kind: 'planted', crop: 'watermelon' });
    expect(state.plots['22,15']).toEqual({ crop: 'watermelon', plantedAt: 5 });
  });

  it('only lets players use their own farm', () => {
    const start = emptyFarm();
    const { state, result } = tapPlot(start, farms, crops, ye, 22, 12, 0);
    expect(result).toEqual({ kind: 'notYours', owner: 'li' });
    expect(state).toBe(start);
  });

  it('ignores tiles outside any farm', () => {
    expect(tapPlot(emptyFarm(), farms, crops, li, 0, 0, 0).result).toEqual({ kind: 'none' });
  });

  it('reports time left while growing', () => {
    const planted = tapPlot(emptyFarm(), farms, crops, ye, 22, 15, 0).state;
    const { result } = tapPlot(planted, farms, crops, ye, 22, 15, 20 * HOUR);
    expect(result).toEqual({ kind: 'growing', crop: 'watermelon', msLeft: 4 * HOUR });
  });

  it('sends a ripe watermelon to the partner\'s bag and clears the plot', () => {
    const planted = tapPlot(emptyFarm(), farms, crops, ye, 22, 15, 0).state;
    const { state, result } = tapPlot(planted, farms, crops, ye, 22, 15, 24 * HOUR);
    expect(result).toEqual({ kind: 'harvested', crop: 'watermelon', to: 'li', count: 1 });
    expect(state.plots['22,15']).toBeUndefined();
    expect(state.bag.li).toEqual({ watermelon: 1 });
    expect(state.bag.ye).toEqual({});
  });

  it('keeps a harvested mango on the plot to fruit again', () => {
    const planted = tapPlot(emptyFarm(), farms, crops, li, 23, 12, 0).state;
    const { state } = tapPlot(planted, farms, crops, li, 23, 12, 30 * HOUR);
    expect(state.plots['23,12']).toEqual({ crop: 'mango', plantedAt: 0, regrowFrom: 30 * HOUR });
    expect(state.bag.ye).toEqual({ mango: 1 });
    const again = tapPlot(state, farms, crops, li, 23, 12, 42 * HOUR);
    expect(again.result).toEqual({ kind: 'harvested', crop: 'mango', to: 'ye', count: 2 });
  });
});
