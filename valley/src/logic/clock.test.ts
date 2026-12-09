import { describe, expect, it } from 'vitest';
import { gameNow, speedFrom } from './clock';

describe('speedFrom', () => {
  it('reads ?speed=N and falls back to real time', () => {
    expect(speedFrom('?speed=60')).toBe(60);
    expect(speedFrom('')).toBe(1);
    expect(speedFrom('?speed=-3')).toBe(1);
    expect(speedFrom('?speed=fast')).toBe(1);
  });
});

describe('gameNow', () => {
  it('is real time at speed 1', () => {
    expect(gameNow(1_800_000_000_000, 1)).toBe(1_800_000_000_000);
  });

  it('runs N times faster at speed N', () => {
    const a = gameNow(1_800_000_000_000, 60);
    const b = gameNow(1_800_000_001_000, 60);
    expect(b - a).toBe(60_000);
  });
});
