import type { Area } from './tmx';
import { moved, movedAll } from './place';

// The windmill house by the shared field, where the old windmill stood. The original
// picture at a quarter size, about the size the old windmill was; its door then sits
// just above the field.
const WINDMILL_PICTURE_V1 = {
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

const WINDMILL_AREAS_V1: Area[] = [
  block('windmill crate and fence', 582, 90, 613, 102),
  block('windmill behind the door', 613, 84, 624, 96),
  block('windmill wall, barrel and log shed', 623, 86, 670, 103),
  { name: 'to_windmill', type: 'windmill_door', x: 614, y: 96, width: 9, height: 5, props: {} },
  { name: 'from_windmill', type: 'spawn', x: 618, y: 108, width: 0, height: 0, props: {} },
];


// where it stands in the second valley
export const WINDMILL_PICTURE = moved(WINDMILL_PICTURE_V1, 23, 2);
export const WINDMILL_AREAS = movedAll(WINDMILL_AREAS_V1, 23, 2);
