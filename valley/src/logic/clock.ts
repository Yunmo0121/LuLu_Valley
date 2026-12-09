export function speedFrom(search: string): number {
  const n = Number(new URLSearchParams(search).get('speed'));
  return n > 0 ? n : 1;
}

const EPOCH = Date.UTC(2026, 0, 1);

// Scale time from a fixed epoch rather than from page load, so timestamps saved
// in a sped-up session still line up after a reload. A recent epoch keeps the
// scaled numbers far below the float precision limit.
export const gameNow = (realMs: number, speed: number) => EPOCH + (realMs - EPOCH) * speed;
