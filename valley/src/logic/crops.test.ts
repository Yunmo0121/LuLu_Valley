import { describe, expect, it } from 'vitest';
import { HOUR, cropStage, readyAt } from './crops';

const watermelon = { growHours: 24 };
const mango = { growHours: 24, regrowHours: 12 };

describe('cropStage', () => {
  const plot = { crop: 'watermelon', plantedAt: 0 };

  it('moves through four stages over the grow time', () => {
    expect(cropStage(watermelon, plot, 0)).toBe(0);
    expect(cropStage(watermelon, plot, 8 * HOUR - 1)).toBe(0);
    expect(cropStage(watermelon, plot, 8 * HOUR)).toBe(1);
    expect(cropStage(watermelon, plot, 16 * HOUR)).toBe(2);
    expect(cropStage(watermelon, plot, 24 * HOUR)).toBe(3);
  });

  it('stays ripe however long the game was closed', () => {
    expect(cropStage(watermelon, plot, 30 * 24 * HOUR)).toBe(3);
  });

  it('regrows a harvested mango from the grown stage', () => {
    const regrowing = { crop: 'mango', plantedAt: 0, regrowFrom: 100 * HOUR };
    expect(cropStage(mango, regrowing, 100 * HOUR)).toBe(2);
    expect(cropStage(mango, regrowing, 112 * HOUR - 1)).toBe(2);
    expect(cropStage(mango, regrowing, 112 * HOUR)).toBe(3);
    expect(readyAt(mango, regrowing)).toBe(112 * HOUR);
  });
});
