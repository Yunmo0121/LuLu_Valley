import lake from '../data/lake.json';

export type Rgb = [number, number, number];
type Hex = typeof lake.day;
export type LakePalette = { [K in keyof Hex]: Hex[K] extends string[] ? Rgb[] : Rgb } & { night: number };

type Name = keyof typeof lake;

// Which palette holds at each hour; between two points the colours blend.
const KEYS: [number, Name][] = [
  [0, 'night'],
  [5, 'night'],
  [6.5, 'dawn'],
  [8.5, 'day'],
  [16, 'day'],
  [17.8, 'dusk'],
  [19.3, 'dusk'],
  [20.5, 'night'],
  [24, 'night'],
];

export const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;

export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as Rgb;

export function lakePalette(hour: number): LakePalette {
  const h = ((hour % 24) + 24) % 24;
  const i = KEYS.findIndex(([k]) => k > h);
  const [h0, a] = KEYS[i - 1];
  const [h1, b] = KEYS[i];
  const t = (h - h0) / (h1 - h0);
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(lake.day) as (keyof Hex)[]) {
    const x = lake[a][key];
    const y = lake[b][key];
    out[key] = Array.isArray(x) ? x.map((c, n) => mix(rgb(c), rgb((y as string[])[n]), t)) : mix(rgb(x), rgb(y as string), t);
  }
  // How much of the night palette is in the blend: stars, lamp glow and fireflies follow it.
  out.night = (a === 'night' ? 1 - t : 0) + (b === 'night' ? t : 0);
  return out as LakePalette;
}
