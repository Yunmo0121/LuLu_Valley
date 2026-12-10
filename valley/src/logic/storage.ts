import { emptyFarm } from './farm';
import type { FarmState } from './types';

export type Store = Pick<Storage, 'getItem' | 'setItem'>;

// Sped-up test sessions get their own save so they never touch the real farm.
export const saveKey = (speed: number) => (speed === 1 ? 'luluValley:save' : 'luluValley:save:speed');

export function loadFarm(store: Store, key: string): FarmState {
  try {
    const raw = store.getItem(key);
    return raw ? { ...emptyFarm(), ...JSON.parse(raw) } : emptyFarm();
  } catch {
    return emptyFarm();
  }
}

export function saveFarm(store: Store, key: string, state: FarmState): void {
  try {
    store.setItem(key, JSON.stringify(state));
  } catch {
    // Private mode or a full quota: keep playing, the farm just won't persist.
  }
}

// The mini-games write this key too; see docs/MINIGAMES_WALLET.md.
export function readWallet(store: Store, name: string): number {
  try {
    return Math.floor(Number(store.getItem(`luluValley:wallet:${name}`))) || 0;
  } catch {
    return 0;
  }
}
