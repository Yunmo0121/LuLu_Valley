import type { Tile } from '../map/grid';

export type Facing = 'up' | 'down' | 'left' | 'right';

export interface Poses {
  front: string;
  back: string;
  side: string;
  // Which way the side art looks, so the other way is drawn mirrored.
  sideFaces: 'left' | 'right';
  walk: string[];
  walkFaces: 'left' | 'right';
}

export interface Pose {
  key: string;
  flip: boolean;
  // Lift off the ground in art pixels: a little hop while walking, a slow breath while standing.
  lift: number;
}

// Mostly-sideways movement faces sideways; otherwise up or down. Standing still keeps the last facing.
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

// Ease the velocity towards where the player wants to go, so starting and
// stopping take a moment instead of snapping. `rate` is how quickly, per second.
export function approach(v: { x: number; y: number }, target: { x: number; y: number }, rate: number, dt: number) {
  const k = Math.min(1, rate * dt);
  return { x: v.x + (target.x - v.x) * k, y: v.y + (target.y - v.y) * k };
}

// The spot `gap` tiles back along the leader's trail (newest point last), where a follower should be.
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
