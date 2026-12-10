import { describe, expect, it } from 'vitest';
import { LAKE, paintLake, skyLight } from './lake';
import { lakePalette } from './lakePalette';

describe('paintLake', () => {
  it('fills the whole picture and paints the same picture twice', () => {
    const a = paintLake(lakePalette(18.5), 18.5);
    expect(a.length).toBe(LAKE.width * LAKE.height * 4);
    expect(paintLake(lakePalette(18.5), 18.5)).toEqual(a);
  });

  it('keeps the sun above the horizon by day and swaps to the moon at night', () => {
    const noon = skyLight(13);
    expect(noon.moon).toBe(false);
    expect(noon.y).toBeLessThan(LAKE.horizon);
    expect(skyLight(23).moon).toBe(true);
    expect(skyLight(7).x).toBeLessThan(skyLight(18).x);
  });
});
