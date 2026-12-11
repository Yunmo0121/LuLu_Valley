// Buying seeds, selling produce and task rewards, shared by the farm and Xiaomai's shop.
// Coins go in and out of the valley wallet of whoever is paying.
import { showToast } from '../hud';
import { t } from '../i18n/t';
import { readWallet, writeWallet, type Store } from '../logic/storage';
import type { Player } from '../logic/types';
import { isMuted, play, toggleMute } from '../sound';
import { buySeeds, claim, sell, type CropId, type FarmSave } from './logic';
import { cropLabel, type FarmUi } from './ui';

export interface Trader {
  store: Store;
  farm: () => FarmSave;
  keep: (s: FarmSave) => void;
  payer: () => Player;
  seed: () => CropId;
  pick: (crop: CropId) => void;
  swap: () => void;
  back: () => void;
  changed: () => void;
}

export function tradeUi(d: Trader): FarmUi {
  const wallet = () => readWallet(d.store, d.payer().name);
  const pay = (delta: number) => writeWallet(d.store, d.payer().name, wallet() + delta);
  const done = (s: FarmSave, coins: number) => {
    d.keep(s);
    pay(coins);
    d.changed();
  };
  return {
    farm: d.farm,
    seed: d.seed,
    payer: d.payer,
    wallet,
    muted: isMuted,
    pick: d.pick,
    buy: (crop, n) => {
      const r = buySeeds(d.farm(), crop, n, wallet());
      if (!r) {
        play('no');
        showToast(t('farm.tooPoor', { name: d.payer().name }));
        return false;
      }
      done(r[0], -r[1]);
      play('pick');
      showToast(t('farm.bought', { crop: cropLabel(crop), n }));
      return true;
    },
    sell: (crop, n) => {
      const r = sell(d.farm(), crop, n);
      if (!r) return false;
      done(r[0], r[1]);
      play('harvest');
      showToast(t('farm.sold', { crop: cropLabel(crop), n, coins: r[1], name: d.payer().name }));
      return true;
    },
    claim: (id) => {
      const r = claim(d.farm(), id);
      if (!r) return false;
      done(r[0], r[1]);
      play('harvest');
      showToast(t('farm.reward', { coins: r[1], name: d.payer().name }));
      return true;
    },
    swap: d.swap,
    toggleSound: toggleMute,
    back: d.back,
  };
}
