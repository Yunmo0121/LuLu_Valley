import type { Area } from './tmx';

// The windmill house by the shared field, where the old windmill stood. The original
// picture at a quarter size, about the size the old windmill was; its door then sits
// just above the field.
export const WINDMILL_PICTURE = {
  key: 'windmill_exterior.png',
  x: 577,
  y: 22,
  width: 384 / 4,
  height: 363 / 4,
  sortY: 102,
};

const block = (name: string, x: number, y: number, x2: number, y2: number): Area => ({
  name, type: 'block', x, y, width: x2 - x, height: y2 - y, props: {},
});

export const WINDMILL_AREAS: Area[] = [
  block('windmill crate and fence', 582, 90, 613, 102),
  block('windmill behind the door', 613, 84, 624, 96),
  block('windmill wall, barrel and log shed', 623, 86, 670, 103),
  { name: 'to_windmill', type: 'windmill_door', x: 614, y: 96, width: 9, height: 5, props: {} },
  { name: 'from_windmill', type: 'spawn', x: 618, y: 108, width: 0, height: 0, props: {} },
];

// the old windmill and its footprint give way to the new house
export const WINDMILL_REPLACES = { object: { name: 'windmill_0', near: { x: 624, y: 112 } }, area: { name: 'windmill_0 footprint', near: { x: 602, y: 80 } } };
