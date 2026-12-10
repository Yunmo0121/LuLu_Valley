import { mix, type LakePalette, type Rgb } from './lakePalette';
import { bayer } from './noise';

export const LAKE = {
  width: 480,
  height: 270,
  horizon: 168,
  dockY: 220,
  dockX: 222,
  lamp: { x: 235, y: 182 },
  // Where the two capybaras sit, bottom-centre.
  seats: [306, 346],
};

// A small seeded generator, so the hills and stars land in the same place every repaint.
function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A gentle ridge line: a few sine waves of growing frequency and shrinking height.
function ridge(x: number, seed: number, octaves = 4): number {
  const r = random(seed);
  let v = 0;
  let amp = 1;
  let freq = 1 / 60;
  let total = 0;
  for (let o = 0; o < octaves; o++) {
    v += amp * (Math.sin(x * freq + r() * 6.28) * 0.6 + Math.sin(x * freq * 2.3 + r() * 6.28) * 0.4);
    total += amp;
    amp *= 0.5;
    freq *= 2.1;
  }
  return v / total;
}

// Where the sun (by day) or the moon (by night) hangs, rising on the left and setting on the right.
export function skyLight(hour: number): { x: number; y: number; moon: boolean } {
  const moon = hour >= 20 || hour < 6;
  const t = moon ? ((hour - 20 + 24) % 24) / 10 : (hour - 6) / 14;
  const x = 40 + t * (LAKE.width - 80);
  // The square root keeps it up longer, so at dusk it sits just above the hills rather than behind them.
  const y = LAKE.horizon - 8 - Math.sqrt(Math.sin(Math.PI * t)) * 120;
  return { x, y, moon };
}

// Paints the still parts of the lakeside: sky, sun or moon, stars, three ranges
// of hills, the treeline, the lake with its reflection, the dock and the reeds.
// Moving things (clouds, glints, fireflies, the capybaras) are added by the scene.
export function paintLake(p: LakePalette, hour: number): Uint8ClampedArray<ArrayBuffer> {
  const { width: W, height: H, horizon: HOR } = LAKE;
  const px: Rgb[] = new Array(W * H);
  const at = (x: number, y: number) => px[y * W + x];
  const set = (x: number, y: number, c: Rgb) => {
    if (x >= 0 && x < W && y >= 0 && y < H) px[y * W + x] = c;
  };

  for (let y = 0; y < HOR; y++) {
    const t = (y / HOR) * (p.sky.length - 1);
    const i = Math.min(Math.floor(t), p.sky.length - 2);
    for (let x = 0; x < W; x++) set(x, y, (t - i) > bayer(x, y) ? p.sky[i + 1] : p.sky[i]);
  }

  const r = random(3);
  const stars = Math.round(150 * p.night);
  for (let k = 0; k < 150; k++) {
    const x = Math.floor(r() * W);
    const y = Math.floor(r() * (HOR - 40));
    const bright = r() < 0.3;
    if (k < stars) set(x, y, mix(at(x, y), bright ? [235, 240, 255] : [150, 165, 220], 0.85));
  }

  const sun = skyLight(hour);
  const radius = sun.moon ? 11 : 20;
  for (let y = Math.floor(sun.y - radius * 3); y < sun.y + radius * 3; y++) {
    for (let x = Math.floor(sun.x - radius * 3); x < sun.x + radius * 3; x++) {
      if (x < 0 || x >= W || y < 0 || y >= HOR) continue;
      const d = Math.hypot(x - sun.x, y - sun.y);
      if (d < radius) set(x, y, p.sun);
      else if (d < radius * 2.6 && 1 - (d - radius) / (radius * 1.6) > bayer(x, y) + 0.35) set(x, y, mix(at(x, y), p.sun, 0.35));
    }
  }

  const range = (base: number, amp: number, seed: number, col: Rgb, snow?: Rgb, pines = false) => {
    const tops: number[] = [];
    for (let x = 0; x < W; x++) {
      const top = Math.round(base + ridge(x, seed) * amp);
      tops.push(top);
      for (let y = Math.max(0, top); y < HOR; y++) set(x, y, col);
      if (snow && top < base - amp * 0.35) {
        for (let y = top; y < top + 3; y++) if (ridge(x * 3, seed + 9, 2) > -0.1) set(x, y, snow);
      }
    }
    if (!pines) return;
    const rr = random(seed);
    for (let x = 0; x < W; x += 3 + Math.floor(rr() * 6)) {
      const h = 6 + Math.floor(rr() * 9);
      for (let dy = 0; dy < h; dy++) {
        const w = Math.floor((dy * 2) / 5);
        for (let dx = -w; dx <= w; dx++) set(x + dx, tops[x] - h + dy, col);
      }
    }
  };
  range(110, 40, 1, p.far, p.snow);
  range(140, 22, 2, p.mid);
  range(156, 10, 3, p.pine, undefined, true);
  range(164, 4, 4, p.near, undefined, true);

  // The lake mirrors what is above the horizon, stretched a little and broken by ripples.
  for (let y = HOR; y < H; y++) {
    const d = y - HOR;
    const shift = Math.round(Math.sin(y * 0.9) * Math.min(3, d * 0.08));
    const from = HOR - 1 - Math.floor(d * 1.1);
    for (let x = 0; x < W; x++) {
      const src = from >= 0 ? at(Math.min(W - 1, Math.max(0, x + shift)), from) : p.sky[0];
      set(x, y, mix(src, p.water, 0.35 + Math.min(0.3, d / 300)));
    }
  }
  const rw = random(7);
  for (let k = 0; k < 120; k++) {
    const y = HOR + 2 + Math.floor(rw() * (H - HOR - 2));
    const x = Math.floor(rw() * W);
    const len = 2 + Math.floor(rw() * 8);
    for (let i = 0; i < len; i++) if (x + i < W) set(x + i, y, mix(at(x + i, y), p.spark, 0.5));
  }

  const { dockX, dockY, lamp } = LAKE;
  for (let x = dockX; x < W; x++) {
    for (let y = dockY; y < dockY + 6; y++) set(x, y, Math.floor(x / 9) % 2 ? p.dock : mix(p.dock, p.dockDark, 0.3));
    set(x, dockY + 6, p.dockDark);
    set(x, dockY + 7, p.dockDark);
  }
  for (let x = dockX + 6; x < W; x += 28) {
    for (let y = dockY + 6; y < H; y++) {
      set(x, y, p.dockDark);
      set(x + 1, y, p.dockDark);
    }
  }
  for (let y = lamp.y + 4; y < dockY; y++) {
    set(lamp.x - 1, y, p.dockDark);
    set(lamp.x, y, p.dockDark);
  }
  for (let y = lamp.y - 3; y < lamp.y + 4; y++) for (let x = lamp.x - 3; x <= lamp.x + 2; x++) set(x, y, p.lamp);

  reeds(p, set, at);

  const out = new Uint8ClampedArray(W * H * 4);
  px.forEach((c, i) => {
    out[i * 4] = c[0];
    out[i * 4 + 1] = c[1];
    out[i * 4 + 2] = c[2];
    out[i * 4 + 3] = 255;
  });
  return out;
}

// A bank of grass in the bottom-left corner: a dark mound with blades leaning a little,
// and a few flowers so it reads as a meadow rather than a shape.
function reeds(p: LakePalette, set: (x: number, y: number, c: Rgb) => void, at: (x: number, y: number) => Rgb) {
  const { height: H } = LAKE;
  const r = random(11);
  const bank = (x: number) => Math.round(18 + ridge(x, 21, 3) * 6 + Math.max(0, 70 - x) * 0.45);
  for (let x = 0; x < 190; x++) {
    const top = H - bank(x) + Math.round(Math.max(0, x - 140) * 0.5);
    for (let y = Math.max(0, top); y < H; y++) set(x, y, p.fg);
    if (r() < 0.55) {
      const tall = 3 + Math.floor(r() * (x < 90 ? 16 : 9));
      const lean = r() < 0.5 ? -1 : 1;
      for (let k = 0; k < tall; k++) set(x + Math.floor((k * lean) / 6), top - k, p.fg);
    }
    if (r() < 0.06) {
      const fy = top - 2 - Math.floor(r() * 4);
      set(x, fy, p.flower);
      set(x + 1, fy, mix(p.flower, at(x + 1, fy) ?? p.fg, 0.3));
    }
  }
}
