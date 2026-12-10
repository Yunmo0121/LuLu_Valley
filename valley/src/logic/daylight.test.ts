import { describe, expect, it } from 'vitest';
import { darkness, hourFrom, lightAt, phaseAt } from './daylight';

describe('daylight', () => {
  it('names the phases from the design notes', () => {
    expect(phaseAt(6)).toBe('dawn');
    expect(phaseAt(12)).toBe('day');
    expect(phaseAt(17)).toBe('dusk');
    expect(phaseAt(20)).toBe('night');
    expect(phaseAt(3)).toBe('night');
  });

  it('is plain white light at midday and blue at midnight', () => {
    expect(lightAt(12)).toBe(0xffffff);
    expect(lightAt(0)).toBe(0x6a78b8);
    expect(lightAt(24)).toBe(lightAt(0));
  });

  it('changes gradually between key hours', () => {
    const a = lightAt(18);
    expect(a).not.toBe(lightAt(17.5));
    expect(a).not.toBe(lightAt(19));
  });

  it('is dark at night and light by day', () => {
    expect(darkness(12)).toBe(0);
    expect(darkness(23)).toBeGreaterThan(0.9);
    expect(darkness(18)).toBeLessThan(darkness(20));
  });

  it('reads ?hour= for previews', () => {
    expect(hourFrom('?hour=21')).toBe(21);
    expect(hourFrom('?hour=30')).toBeUndefined();
    expect(hourFrom('')).toBeUndefined();
  });
});
