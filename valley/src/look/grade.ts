import type { Grade } from './types';

// Brightens the placeholder map objects to match the ground palette, so they can
// later be swapped for hand-drawn art without touching any code.
export function grade(px: Uint8ClampedArray, { saturation, brightness, warmth }: Grade): void {
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    const r = px[i];
    const g = px[i + 1];
    const b = px[i + 2];
    const grey = 0.299 * r + 0.587 * g + 0.114 * b;
    px[i] = (grey + (r - grey) * saturation) * brightness + warmth;
    px[i + 1] = (grey + (g - grey) * saturation) * brightness + warmth / 3;
    px[i + 2] = (grey + (b - grey) * saturation) * brightness - warmth;
  }
}
