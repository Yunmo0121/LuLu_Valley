import type { Tile } from '../map/grid';

export type Facing = 'up' | 'down' | 'left' | 'right';

export interface Poses {
  front: string;
  back: string;
  side: string;
  // mirrored for the other direction
  sideFaces: 'left' | 'right';
  walk: string[];
  walkFaces: 'left' | 'right';
}

export interface Pose {
  key: string;
  flip: boolean;
  // art px: hop while walking, breathe while standing
  lift: number;
}

export function facingFrom(dx: number, dy: number, last: Facing): Facing {
  if (!dx && !dy) return last;
  if (Math.abs(dx) > Math.abs(dy) * 1.2) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}

export function poseFor(p: Poses, facing: Facing, moving: boolean, seconds: number): Pose {
  const sideways = facing === 'left' || facing === 'right';
  if (sideways && moving && p.walk.length) {
    return { key: p.walk[Math.floor(seconds * 8) % p.walk.length], flip: p.walkFaces !== facing, lift: 0 };
  }
  const key = sideways ? p.side : facing === 'up' ? p.back : p.front;
  const flip = sideways && p.sideFaces !== facing;
  const lift = moving ? Math.round(Math.abs(Math.sin(seconds * 10)) * 2) : Math.sin(seconds * 2.2) > 0.7 ? 1 : 0;
  return { key, flip, lift };
}

// rate is per second
export function approach(v: { x: number; y: number }, target: { x: number; y: number }, rate: number, dt: number) {
  const k = Math.min(1, rate * dt);
  return { x: v.x + (target.x - v.x) * k, y: v.y + (target.y - v.y) * k };
}

// point `gap` tiles back along the trail (newest last)
export function behind(trail: Tile[], gap: number): Tile | undefined {
  let left = gap;
  for (let i = trail.length - 1; i > 0; i--) {
    const a = trail[i];
    const b = trail[i - 1];
    const d = Math.hypot(a.tx - b.tx, a.ty - b.ty);
    if (d >= left) {
      const k = left / d;
      return { tx: a.tx + (b.tx - a.tx) * k, ty: a.ty + (b.ty - a.ty) * k };
    }
    left -= d;
  }
  return undefined;
}
