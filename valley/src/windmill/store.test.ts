import { describe, expect, it } from 'vitest';
import { freshWindmill, keptOnFloor, move, parseWindmill, STARTING_WOOD, TOOLS, toolItem } from './store';

describe('the windmill house', () => {
  it('starts with every tool on the bench and wood in the shed', () => {
    const s = freshWindmill();
    for (const t of TOOLS) expect(s.kept[toolItem(t)]).toBe(1);
    expect(s.kept.wood).toBe(STARTING_WOOD);
  });

  it('keeps a real save and recovers from a broken one', () => {
    const s = { v: 1 as const, kept: { wood: 3 } };
    expect(parseWindmill(JSON.stringify(s))).toEqual(s);
    expect(parseWindmill('nope')).toEqual(freshWindmill());
  });

  it('moves things without making or losing any', () => {
    const [bag, kept] = move({ fish_koi: 2 }, { wood: 1 }, 'fish_koi', 2)!;
    expect(bag.fish_koi).toBe(0);
    expect(kept.fish_koi).toBe(2);
    expect(move({ fish_koi: 1 }, {}, 'fish_koi', 2)).toBeNull();
    expect(move({}, {}, 'wood', 0)).toBeNull();
  });

  it('tools go on the bench downstairs, the rest upstairs', () => {
    expect(keptOnFloor('1f', 'tool_saw')).toBe(true);
    expect(keptOnFloor('2f', 'tool_saw')).toBe(false);
    expect(keptOnFloor('2f', 'seed:carrot')).toBe(true);
    expect(keptOnFloor('2f', 'wood')).toBe(true);
  });
});
