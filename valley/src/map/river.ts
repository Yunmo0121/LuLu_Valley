import layout from '../../../maps/river/river_layout.json';
import type { Area } from './tmx';

// The river and bridge painting, mirrored so it runs down to the right into the pond,
// laid over the valley's old middle stream and wooden bridge. The stream from the north
// waterfall flows into its top edge; its lower river slips under the pond's north bank.
// The texture is kept at twice the size it's drawn at.
export const RIVER = { key: 'river_valley.png', x: 323, y: 176, width: 213, height: 106.5, scale: 0.5 };

const at = (x: number, y: number) => ({ x: RIVER.x + x, y: RIVER.y + y });

export const RIVER_AREAS: Area[] = [
  // the painting is the ground here, whatever the old stream tiles under it were
  { name: 'river ground', type: 'walkable', ...at(0, 0), width: RIVER.width, height: RIVER.height - 4, props: {} },
  // water (from the painting's own blue), trunks, lantern posts, the fence and the sign
  ...layout.blocks.map(([x, y, w, h], i) => ({ name: `river block ${i}`, type: 'blockShape', ...at(x, y), width: w, height: h, props: {} })),
];

// the near rail, drawn again over anyone on the bridge
export const RIVER_RAILS = layout.rails.map((r) => ({ key: r.key, ...at(r.x, r.y), sortY: RIVER.y + r.sortY }));

export const DECK = layout.deck.map(([x, y]) => at(x, y));
// where to stand on either bank, and the middle of the bridge
export const BANKS = { west: at(70, 72), east: at(168, 60), middle: at(118, 46) };

// the painted waterfall, in valley pixels from the painting's top left, for the shimmer
export const WATERFALL = { sx: 33, sy: 9, sw: 31, sh: 25 };
// open stretches of the river (valley pixels from the top left), nudged downstream
export const RIVER_FLOW = [
  { sx: 62, sy: 24, sw: 40, sh: 22, dx: 0.5, dy: 0.5, delay: 0 },
  { sx: 118, sy: 66, sw: 70, sh: 34, dx: 0.5, dy: 0.5, delay: 650 },
];
