import { describe, expect, it } from 'vitest';
import { weatherAt, weatherFrom } from './weather';

describe('weather', () => {
  it('picks the same weather on every reload', () => {
    const d = new Date(2026, 11, 10);
    expect(weatherAt(d, 10)).toBe(weatherAt(new Date(2026, 11, 10), 10));
  });

  it('rains on some days and not others across a month', () => {
    const days = Array.from({ length: 60 }, (_, i) => weatherAt(new Date(2026, 0, 1 + i), 12));
    const rainy = days.filter((w) => w === 'rain').length;
    expect(rainy).toBeGreaterThan(3);
    expect(rainy).toBeLessThan(20);
  });

  it('only has mist in the morning', () => {
    for (let i = 0; i < 60; i++) expect(weatherAt(new Date(2026, 0, 1 + i), 14)).not.toBe('mist');
    const mornings = Array.from({ length: 60 }, (_, i) => weatherAt(new Date(2026, 0, 1 + i), 7));
    expect(mornings).toContain('mist');
  });

  it('reads ?weather= for previews', () => {
    expect(weatherFrom('?weather=rain')).toBe('rain');
    expect(weatherFrom('?weather=snow')).toBeUndefined();
  });
});
