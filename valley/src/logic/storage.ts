import { emptyFarm } from './farm';
import type { FarmState } from './types';

export type Store = Pick<Storage, 'getItem' | 'setItem'>;

// ?speed= sessions get their own save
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
    // private mode / quota full: just don't persist
  }
}

// shared with the mini-games, see docs/MINIGAMES_WALLET.md
export function readWallet(store: Store, name: string): number {
  try {
    return Math.floor(Number(store.getItem(`luluValley:wallet:${name}`))) || 0;
  } catch {
    return 0;
  }
}

export function writeWallet(store: Store, name: string, coins: number): void {
  try {
    store.setItem(`luluValley:wallet:${name}`, String(Math.max(0, Math.floor(coins))));
  } catch {
    // nowhere to keep it
  }
}
