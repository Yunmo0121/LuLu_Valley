import { describe, expect, it } from 'vitest';
import { emptyFarm } from './farm';
import { loadFarm, readWallet, saveFarm, saveKey, type Store } from './storage';

function memory(init: Record<string, string> = {}): Store & { data: Record<string, string> } {
  const data = { ...init };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
}

const broken: Store = {
  getItem: () => {
    throw new Error('denied');
  },
  setItem: () => {
    throw new Error('quota');
  },
};

describe('readWallet', () => {
  it('reads the shared mini-game wallet', () => {
    expect(readWallet(memory({ 'luluValley:wallet:李耘噜': '1350' }), '李耘噜')).toBe(1350);
  });

  it('treats missing, junk or unreadable values as zero', () => {
    expect(readWallet(memory(), '叶炜噜')).toBe(0);
    expect(readWallet(memory({ 'luluValley:wallet:叶炜噜': 'abc' }), '叶炜噜')).toBe(0);
    expect(readWallet(broken, '叶炜噜')).toBe(0);
  });
});

describe('farm save', () => {
  it('round-trips through storage', () => {
    const store = memory();
    const state = { ...emptyFarm(), plots: { '22,12': { crop: 'watermelon', plantedAt: 1 } } };
    saveFarm(store, 'k', state);
    expect(loadFarm(store, 'k')).toEqual(state);
  });

  it('starts empty when there is no save, a corrupt save, or no storage', () => {
    expect(loadFarm(memory(), 'k')).toEqual(emptyFarm());
    expect(loadFarm(memory({ k: '{oops' }), 'k')).toEqual(emptyFarm());
    expect(loadFarm(broken, 'k')).toEqual(emptyFarm());
    expect(() => saveFarm(broken, 'k', emptyFarm())).not.toThrow();
  });

  it('keeps sped-up test sessions in a separate save', () => {
    expect(saveKey(1)).toBe('luluValley:save');
    expect(saveKey(60)).not.toBe(saveKey(1));
  });
});
