import { describe, expect, it } from 'vitest';
import { grade } from './grade';

describe('grade', () => {
  it('leaves transparent pixels alone', () => {
    const px = new Uint8ClampedArray([10, 20, 30, 0]);
    grade(px, { saturation: 2, brightness: 2, warmth: 10 });
    expect([...px]).toEqual([10, 20, 30, 0]);
  });

  it('pushes colours away from grey and keeps greys grey', () => {
    const px = new Uint8ClampedArray([200, 100, 100, 255, 120, 120, 120, 255]);
    grade(px, { saturation: 1.5, brightness: 1, warmth: 0 });
    expect(px[0]).toBeGreaterThan(200);
    expect(px[1]).toBeLessThan(100);
    expect([...px.slice(4, 7)]).toEqual([120, 120, 120]);
  });
});
