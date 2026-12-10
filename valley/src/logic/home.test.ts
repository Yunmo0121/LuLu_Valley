import { describe, expect, it } from 'vitest';
import { homeFrom } from './home';

describe('homeFrom', () => {
  it('reads a preview home from the address', () => {
    expect(homeFrom('?home=house')).toBe('house');
    expect(homeFrom('?speed=60&home=cottage')).toBe('cottage');
  });

  it('ignores anything else', () => {
    expect(homeFrom('')).toBeUndefined();
    expect(homeFrom('?home=castle')).toBeUndefined();
  });
});
