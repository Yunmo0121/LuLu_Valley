import { describe, expect, it } from 'vitest';
import lake from '../data/lake.json';
import { lakePalette, rgb } from './lakePalette';

describe('lakePalette', () => {
  it('uses the day colours at noon and the night colours at midnight', () => {
    expect(lakePalette(12).sun).toEqual(rgb(lake.day.sun));
    expect(lakePalette(0).sky[0]).toEqual(rgb(lake.night.sky[0]));
    expect(lakePalette(12).night).toBe(0);
    expect(lakePalette(2).night).toBe(1);
  });

  it('is pink at dusk', () => {
    expect(lakePalette(18.5).sky[0]).toEqual(rgb(lake.dusk.sky[0]));
  });

  it('blends on the way into night', () => {
    const p = lakePalette(19.9);
    expect(p.night).toBeGreaterThan(0);
    expect(p.night).toBeLessThan(1);
  });
});
