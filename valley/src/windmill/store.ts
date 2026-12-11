// The windmill house: tools on the ground floor workbench, everything else in the
// storage upstairs. Things move between there and the backpack; nothing is made or lost.
//
// Where an item lives when it's in the backpack:
//   seed:<crop>, produce:<crop>  Farm's seeds and harvest (shared by both)
//   anything else                the leading capybara's valley bag (fish, crops, tools, wood)

export const TOOLS = ['watering_can', 'shovel', 'rake', 'pitchfork', 'pickaxe', 'saw'] as const;
export type Tool = (typeof TOOLS)[number];
export const toolItem = (t: Tool) => `tool_${t}`;
export const isTool = (item: string) => item.startsWith('tool_');

export interface WindmillSave {
  v: 1;
  // item → how many are kept here
  kept: Record<string, number>;
}

// the tools hang on the workbench and the log shed outside is full, as painted
export const STARTING_WOOD = 12;
export function freshWindmill(): WindmillSave {
  return { v: 1, kept: { ...Object.fromEntries(TOOLS.map((t) => [toolItem(t), 1])), wood: STARTING_WOOD } };
}

export function parseWindmill(raw: string | null): WindmillSave {
  try {
    const s = raw ? (JSON.parse(raw) as WindmillSave) : null;
    return s?.v === 1 && s.kept ? { v: 1, kept: { ...s.kept } } : freshWindmill();
  } catch {
    return freshWindmill();
  }
}

export const windmillKey = (speed: number) => (speed === 1 ? 'luluValley:windmill' : 'luluValley:windmill:speed');

// n of one item from one pile to the other, or null if there aren't that many
export function move(
  from: Record<string, number>,
  to: Record<string, number>,
  item: string,
  n: number,
): [Record<string, number>, Record<string, number>] | null {
  const have = from[item] ?? 0;
  if (n <= 0 || n > have) return null;
  return [{ ...from, [item]: have - n }, { ...to, [item]: (to[item] ?? 0) + n }];
}

// what each room keeps
export const keptOnFloor = (floor: '1f' | '2f', item: string) => (floor === '1f' ? isTool(item) : !isTool(item));
