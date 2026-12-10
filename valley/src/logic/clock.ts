export function speedFrom(search: string): number {
  const n = Number(new URLSearchParams(search).get('speed'));
  return n > 0 ? n : 1;
}

const EPOCH = Date.UTC(2026, 0, 1);

// scale from a fixed epoch, not page load, so sped-up saves survive a reload
export const gameNow = (realMs: number, speed: number) => EPOCH + (realMs - EPOCH) * speed;
