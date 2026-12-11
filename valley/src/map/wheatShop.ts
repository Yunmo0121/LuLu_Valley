import type { Area } from './tmx';
import { moved, movedAll } from './place';

// Xiaomai's general store in the valley, at the end of the east path. The picture is
// the original exterior at a quarter size: its door then comes up to the couple's
// shoulders, like the other houses. Kept out of the Tiled map so the map stays as
// Kristie drew it.
const SHOP_PICTURE_V1 = {
  key: 'wheat_shop_exterior.png',
  x: 586,
  y: 228,
  width: 578 / 4,
  height: 402 / 4,
  // the front of the walls: in front of it the couple are drawn over the shop
  sortY: 318,
};

const block = (name: string, x: number, y: number, x2: number, y2: number): Area => ({
  name, type: 'block', x, y, width: x2 - x, height: y2 - y, props: {},
});

const SHOP_AREAS_V1: Area[] = [
  block('shop fence', 601, 304, 616, 318),
  block('shop left of the door', 616, 298, 665, 318),
  block('shop behind the door', 665, 298, 681, 308),
  block('shop right of the door', 681, 298, 716, 320),
  { name: 'to_shop', type: 'shop_door', x: 666, y: 308, width: 14, height: 6, props: {} },
  { name: 'from_shop', type: 'spawn', x: 673, y: 327, width: 0, height: 0, props: {} },
];

// where it stands in the second valley
export const SHOP_PICTURE = moved(SHOP_PICTURE_V1, 12, 30);
export const SHOP_AREAS = movedAll(SHOP_AREAS_V1, 12, 30);
