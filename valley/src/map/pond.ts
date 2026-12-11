import type { Area } from './tmx';

// The pond from the Lulu Valley pond pack, laid over the valley's own pond. The painting
// is drawn at a third of its size, which covers the tiled pond and leaves the dock wide
// enough for a capybara. Shapes are in the painting's pixels, from pond_original.tmj
// where it has them.
export const POND = { key: 'pond_base.png', x: 350, y: 271, scale: 1 / 3, width: 758, height: 447 };

type Pt = [number, number];
export const toWorld = ([ax, ay]: Pt) => ({ x: POND.x + ax * POND.scale, y: POND.y + ay * POND.scale });
const shape = (name: string, type: string, pts: Pt[]): Area => ({
  name, type, x: 0, y: 0, width: 0, height: 0, props: {}, points: pts.map(toWorld),
});
const box = (name: string, x0: number, y0: number, x1: number, y1: number) =>
  shape(name, 'blockShape', [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);

export const POND_AREAS: Area[] = [
  // the painted island is ground, whatever the tiles under it are
  shape('pond island', 'walkable', [
    [8, 178], [60, 112], [200, 58], [400, 38], [600, 40], [700, 105], [752, 195], [752, 335],
    [705, 405], [600, 440], [300, 447], [100, 420], [8, 335],
  ]),
  shape('pond water', 'blockShape', [
    [205, 173], [265, 148], [349, 147], [411, 158], [469, 183], [479, 249], [530, 297], [548, 316],
    [489, 351], [398, 381], [298, 358], [239, 311], [192, 256],
  ]),
  shape('pond trees and rocks', 'blockShape', [
    [48, 122], [90, 69], [211, 23], [313, 50], [411, 28], [538, 36], [565, 110], [457, 143], [318, 136], [211, 156], [110, 151],
  ]),
  shape('pond west rocks', 'blockShape', [[82, 267], [137, 233], [196, 251], [215, 306], [173, 343], [102, 318]]),
  shape('pond cattails and fence', 'blockShape', [
    [10, 240], [60, 170], [150, 150], [205, 175], [192, 256], [137, 233], [82, 267], [60, 370], [10, 340],
  ]),
  shape('pond south shore', 'blockShape', [
    [150, 330], [173, 343], [239, 311], [298, 358], [398, 381], [489, 351], [548, 316], [575, 330],
    [590, 370], [560, 420], [420, 440], [250, 440], [140, 400],
  ]),
  // behind the dock: the lantern post, the bucket and the grass up to the trees
  shape('pond lantern corner', 'blockShape', [
    [538, 36], [700, 60], [752, 190], [740, 214], [668, 214], [615, 202], [555, 202], [565, 110],
  ]),
  box('pond stool', 590, 205, 665, 250),
  box('pond crate', 668, 214, 738, 295),
  box('pond dock post left', 478, 190, 508, 270),
  box('pond dock post front', 548, 262, 576, 315),
  box('pond dock post right', 660, 175, 690, 215),
  box('pond sign', 705, 365, 740, 390),
  shape('fishing spot', 'fishing', [[518, 215], [615, 221], [651, 260], [584, 297], [530, 275]]),
];

export const FISHING = {
  stand: toWorld([581, 258]),
  bobber: toWorld([434, 247]),
  rodTip: toWorld([466, 103]),
};

// tiles and objects of the old pond the painting now stands on
export const HIDDEN_OBJECTS = [{ name: 'rock', near: { x: 560.5, y: 320 } }];
export const HIDDEN_AREAS = [{ name: 'rock footprint', near: { x: 552, y: 311 } }];
// the ducks keep to open water, clear of the bobber
export const DUCKS_AT = { x: 470, y: 375 };

// three of the pack's six fish for now, the commonest first
export const FISH = [
  { id: 'fish_green', weight: 6 },
  { id: 'fish_gold', weight: 3 },
  { id: 'fish_koi', weight: 1 },
] as const;
export type FishId = (typeof FISH)[number]['id'];

export function pickFish(roll: number): FishId {
  const total = FISH.reduce((a, f) => a + f.weight, 0);
  let at = roll * total;
  for (const f of FISH) {
    if ((at -= f.weight) < 0) return f.id;
  }
  return FISH[0].id;
}
