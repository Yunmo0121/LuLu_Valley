import type { Area } from './tmx';

// The green tree and the crabapple (haitang) tree, at their own pixel size and drawn
// at half, which makes them as big as the valley's other trees. x is the trunk, y
// where it meets the ground.
export const TREE_SCALE = 0.5;
export const NEW_TREES = [
  { key: 'tree_haitang.png', x: 464, y: 213 },
  { key: 'tree_green.png', x: 144, y: 339 },
  { key: 'tree_green.png', x: 504, y: 121 },
];

// only the trunk stops feet, like the other trees
export const TREE_AREAS: Area[] = NEW_TREES.map((t, i) => ({
  name: `new tree ${i} footprint`, type: 'block', x: t.x - 7, y: t.y - 8, width: 14, height: 7, props: {},
}));
