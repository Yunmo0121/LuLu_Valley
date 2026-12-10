export type Phase = 'dawn' | 'day' | 'dusk' | 'night';

// The phases from the design notes: dawn 6-9, day 9-17, dusk 17-20, night 20-6.
export function phaseAt(hour: number): Phase {
  if (hour >= 6 && hour < 9) return 'dawn';
  if (hour >= 9 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

// The colour the whole valley is multiplied by through the day. Light changes
// gradually between these points rather than jumping at a phase boundary.
const KEYS: [number, number][] = [
  [0, 0x6a78b8],
  [5, 0x6a78b8],
  [6.5, 0xe8c4cc],
  [8, 0xfff0e0],
  [9.5, 0xffffff],
  [16, 0xffffff],
  [17.5, 0xffe0d8],
  [19, 0xf0b4c4],
  [20.5, 0x8290c8],
  [24, 0x6a78b8],
];

export function lightAt(hour: number): number {
  const h = ((hour % 24) + 24) % 24;
  const i = KEYS.findIndex(([k]) => k > h);
  const [h0, c0] = KEYS[i - 1];
  const [h1, c1] = KEYS[i];
  return mix(c0, c1, (h - h0) / (h1 - h0));
}

// How dark it is, 0 at noon to 1 at midnight; lamps and fireflies fade in with it.
export function darkness(hour: number): number {
  const c = lightAt(hour);
  const lum = (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255;
  return Math.min(1, Math.max(0, (1 - lum) / 0.3));
}

export function mix(a: number, b: number, t: number): number {
  let out = 0;
  for (const shift of [16, 8, 0]) {
    const x = (a >> shift) & 255;
    const y = (b >> shift) & 255;
    out |= Math.round(x + (y - x) * t) << shift;
  }
  return out;
}

// ?hour=21 shows that time of day, for checking the light without waiting.
export function hourFrom(search: string): number | undefined {
  const raw = new URLSearchParams(search).get('hour');
  const n = raw === null ? NaN : Number(raw);
  return n >= 0 && n < 24 ? n : undefined;
}

export const hourOf = (d: Date) => d.getHours() + d.getMinutes() / 60;
