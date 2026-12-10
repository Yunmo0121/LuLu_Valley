import { describe, expect, it } from 'vitest';
import { approach, behind, facingFrom, poseFor, type Poses } from './motion';

const li: Poses = { front: 'f', back: 'b', side: 's', sideFaces: 'left', walk: ['w0', 'w1', 'w2', 'w3'], walkFaces: 'right' };
const ye: Poses = { ...li, walk: [] };

describe('facingFrom', () => {
  it('faces where the capybara mostly moves', () => {
    expect(facingFrom(1, 0.2, 'down')).toBe('right');
    expect(facingFrom(-1, 0, 'down')).toBe('left');
    expect(facingFrom(0.3, -1, 'down')).toBe('up');
    expect(facingFrom(0.9, 1, 'left')).toBe('down');
  });

  it('keeps the last facing when standing still', () => {
    expect(facingFrom(0, 0, 'left')).toBe('left');
  });
});

describe('poseFor', () => {
  it('plays the walk cycle sideways and mirrors it for the other side', () => {
    expect(poseFor(li, 'right', true, 0)).toEqual({ key: 'w0', flip: false, lift: 0 });
    expect(poseFor(li, 'left', true, 0.25).key).toBe('w2');
    expect(poseFor(li, 'left', true, 0).flip).toBe(true);
  });

  it('uses the side pose standing still, mirrored when needed', () => {
    expect(poseFor(li, 'left', false, 0)).toMatchObject({ key: 's', flip: false });
    expect(poseFor(li, 'right', false, 0)).toMatchObject({ key: 's', flip: true });
  });

  it('shows the back walking up and the front walking down, with a hop', () => {
    expect(poseFor(li, 'up', true, 0).key).toBe('b');
    expect(poseFor(li, 'down', true, 0).key).toBe('f');
    expect(poseFor(ye, 'right', true, 0.15).lift).toBeGreaterThan(0);
  });
});

describe('approach', () => {
  it('eases towards the target and arrives', () => {
    const half = approach({ x: 0, y: 0 }, { x: 10, y: 0 }, 5, 0.1);
    expect(half.x).toBeCloseTo(5);
    expect(approach(half, { x: 10, y: 0 }, 5, 1)).toEqual({ x: 10, y: 0 });
  });
});

describe('behind', () => {
  const trail = [
    { tx: 0, ty: 0 },
    { tx: 2, ty: 0 },
    { tx: 2, ty: 2 },
  ];

  it('finds the spot a set distance back along the trail', () => {
    expect(behind(trail, 1)).toEqual({ tx: 2, ty: 1 });
    expect(behind(trail, 3)).toEqual({ tx: 1, ty: 0 });
  });

  it('has no spot when the trail is too short', () => {
    expect(behind(trail, 10)).toBeUndefined();
  });
});
