import type { Area } from './tmx';

// The two adventure entrances, from maps/entrances/ (make_entrances.py): drawn at a
// tenth of the painting, like the restaurant. Shapes are measured on the picture from
// its top left, in valley pixels.
const block = (name: string, x: number, y: number, x2: number, y2: number): Area => ({
  name, type: 'block', x, y, width: x2 - x, height: y2 - y, props: {},
});
const at = (areas: Area[], dx: number, dy: number) => areas.map((a) => ({ ...a, x: a.x + dx, y: a.y + dy }));

const BALLOON = { x: 194, y: 370 };
const MINE = { x: 460, y: 42 };

export const ENTRANCE_PICTURES = [
  { key: 'orange_adventure_valley.png', ...BALLOON, sortY: BALLOON.y + 90 },
  { key: 'gold_mining_valley.png', ...MINE, sortY: MINE.y + 86 },
];

export const ENTRANCE_AREAS: Area[] = [
  ...at([
    block('balloon map board and crates', 10, 70, 50, 90),
    block('balloon basket behind the steps', 50, 70, 68, 79),
    block('balloon crates, barrel and sign', 68, 70, 115, 88),
    { name: 'to_adventure', type: 'adventure_door', x: 52, y: 80, width: 14, height: 5, props: {} },
    { name: 'from_adventure', type: 'spawn', x: 59, y: 97, width: 0, height: 0, props: {} },
  ], BALLOON.x, BALLOON.y),
  ...at([
    block('mine rocks, board and pickaxe', 5, 58, 60, 86),
    block('mine tunnel', 60, 48, 83, 68),
    block('mine cart, post and flag', 83, 58, 132, 82),
    { name: 'to_goldmine', type: 'goldmine_door', x: 62, y: 68, width: 20, height: 5, props: {} },
    { name: 'from_goldmine', type: 'spawn', x: 71, y: 90, width: 0, height: 0, props: {} },
  ], MINE.x, MINE.y),
];

// where the "come in" line shows
export const ENTRANCE_PROMPTS = [
  { game: 'adventure', text: 'adventure.prompt', x: BALLOON.x + 59, y: BALLOON.y + 97, reach: 28 },
  { game: 'goldRush', text: 'goldRush.prompt', x: MINE.x + 71, y: MINE.y + 90, reach: 28 },
] as const;
