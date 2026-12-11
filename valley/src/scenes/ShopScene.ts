import { showToast } from '../hud';
import { t } from '../i18n/t';
import { gameNow } from '../logic/clock';
import type { Store } from '../logic/storage';
import type { Look } from '../look/types';
import type { Tile } from '../map/grid';
import { wheatShop } from '../map/maps';
import type { Area } from '../map/tmx';
import { parseFarm, type CropId, type FarmSave } from '../farm/logic';
import { tradeUi } from '../farm/trade';
import { closePanel, openPanel } from '../farm/ui';
import { play } from '../sound';
import { farmKey } from './FarmScene';
import { players, WalkScene } from './WalkScene';

// Inside Xiaomai's general store: the original painting, Xiaomai and all, with the
// couple walking on the floor in front of her counter.
export class ShopScene extends WalkScene {
  constructor(...args: [number, Store, Look]) {
    super('shop', ...args);
  }

  create() {
    this.map = wheatShop;
    this.startWorld(this.spot('EntranceSpawn'), ['']);
    const cam = this.cameras.main;
    cam.setBackgroundColor(this.map.background ?? '#2e1c14');
    cam.setZoom(this.zoom).setRoundPixels(false);
    cam.centerOn((this.map.width * this.map.tileWidth) / 2, (this.map.height * this.map.tileHeight) / 2);
    this.input.keyboard!.on('keydown-SPACE', () => this.nearCounter() && this.talk());
    this.input.keyboard!.on('keydown-E', () => this.nearCounter() && this.talk());
    this.events.once('shutdown', () => closePanel());
    showToast(t('shop.hint'));
  }

  private counter(): Area {
    return this.map.areas.find((a) => a.type === 'counter')!;
  }

  private nearCounter(): boolean {
    const c = this.counter();
    const { tx, ty } = this.pos[this.active];
    const x = tx * this.map.tileWidth;
    const y = ty * this.map.tileHeight;
    return x > c.x && x < c.x + c.width && y < c.y + c.height + 10;
  }

  protected onTap(tile: Tile) {
    const c = this.counter();
    const x = tile.tx * this.map.tileWidth;
    const y = tile.ty * this.map.tileHeight;
    if (x < c.x || x > c.x + c.width || y < c.y || y > c.y + c.height) return this.goTo(tile);
    // walk up to the counter, then talk
    if (this.nearCounter()) return this.talk();
    this.goTo(this.spot('CounterFront'), () => this.talk());
  }

  protected onArea(area: Area) {
    if (area.type === 'exit') {
      closePanel();
      this.leave('valley', { entry: 'shop' });
    }
  }

  private farm(): FarmSave {
    return parseFarm(this.store.getItem(farmKey(this.speed)), gameNow(Date.now(), this.speed));
  }

  private talk() {
    play('pick');
    const ui = tradeUi({
      store: this.store,
      farm: () => this.farm(),
      keep: (s) => {
        try {
          this.store.setItem(farmKey(this.speed), JSON.stringify(s));
        } catch {
          // nowhere to keep it
        }
      },
      payer: () => players.find((p) => p.id === this.active)!,
      seed: () => 'carrot' as CropId,
      pick: () => closePanel(),
      swap: () => {
        const next = players.find((p) => p.id === this.active)!.partner;
        this.game.events.emit('pick', next);
        showToast(t('farm.payer', { name: players.find((p) => p.id === next)!.name }));
      },
      back: () => closePanel(),
      changed: () => this.refresh(),
    });
    openPanel('xiaomai', ui);
  }
}
