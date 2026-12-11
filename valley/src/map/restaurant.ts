import type { Area } from './tmx';

// The Lulu restaurant (the tin can), north of the west field between home and the
// stream. The original picture at a tenth, kept at twice that and drawn at half: its
// door comes to just under the couple's height, like the other buildings'. Kristie's
// trees behind it peek over the roof; the one that stood in front of the door makes way.
export const RESTAURANT_PICTURE = {
  key: 'restaurant_valley.png',
  x: 208,
  y: 60,
  scale: 0.5,
  // the front of the walls and the fence
  sortY: 146,
};

const block = (name: string, x: number, y: number, x2: number, y2: number): Area => ({
  name, type: 'block', x, y, width: x2 - x, height: y2 - y, props: {},
});

export const RESTAURANT_AREAS: Area[] = [
  block('restaurant signpost, crate and barrel', 212, 122, 253, 146),
  block('restaurant behind the door', 253, 112, 276, 136),
  block('restaurant chalkboard, wall and fence', 276, 120, 334, 150),
  { name: 'to_kitchen', type: 'kitchen_door', x: 254, y: 136, width: 21, height: 7, props: {} },
  { name: 'from_kitchen', type: 'spawn', x: 264, y: 154, width: 0, height: 0, props: {} },
];

// near enough to the door to show the way in
export const DOOR_PROMPT = { x: 264, y: 154, reach: 30 };

// the tree that stood where the door now opens
export const RESTAURANT_REPLACES = {
  object: { name: 'tree', near: { x: 304.5, y: 192 } },
  area: { name: 'tree footprint', near: { x: 297, y: 182 } },
};
