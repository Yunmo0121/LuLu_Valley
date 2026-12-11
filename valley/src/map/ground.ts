import layout from '../../../maps/valley/v2/layout.json';
import painted from '../../../maps/valley/v2/trees.json';
import type { Area } from './tmx';

// The valley's ground pictures, made by scripts/make_valley.py at twice the valley's
// size: paths, fields, the river running into the pond, and the bridge over it.
export const GROUND_LAYERS = [
  { key: 'v2/paths.png', depth: -2.8 },
  { key: 'v2/fields.png', depth: -2.7 },
  { key: 'v2/water.png', depth: -2.5 },
];

export const BRIDGE = { ...layout.bridge, key: 'v2/bridge.png', front: 'v2/bridge_front.png', frontSortY: layout.frontSortY };

const pts = (list: number[][]) => list.map(([x, y]) => ({ x, y }));

export const GROUND_AREAS: Area[] = [
  // the river is water, two pixels at a time; the deck is cut out of it
  ...layout.river.map(([x, y, width, height], i) => ({ name: `river ${i}`, type: 'blockShape', x, y, width, height, props: {} })),
  { name: 'bridge deck', type: 'walkable', x: 0, y: 0, width: 0, height: 0, props: {}, points: pts(layout.deck) },
];

// the green tree and the crabapple, drawn at half their size; x is the trunk, y the ground
export const TREE_SCALE = 0.5;
export const PAINTED_TREES: { key: string; x: number; y: number }[] = painted;

export const TREE_AREAS: Area[] = PAINTED_TREES.map((t, i) => ({
  name: `painted tree ${i} footprint`, type: 'block', x: t.x - 7, y: t.y - 8, width: 14, height: 7, props: {},
}));
