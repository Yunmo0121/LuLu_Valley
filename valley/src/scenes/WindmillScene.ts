import { showToast } from '../hud';
import { t } from '../i18n/t';
import { gameNow } from '../logic/clock';
import { loadFarm, saveFarm, saveKey, type Store } from '../logic/storage';
import type { Look } from '../look/types';
import type { Tile } from '../map/grid';
import { windmillFloors } from '../map/maps';
import type { Area } from '../map/tmx';
import { parseFarm, type FarmSave } from '../farm/logic';
import { closePanel } from '../farm/ui';
import { openStore } from '../windmill/panel';
import { parseWindmill, windmillKey } from '../windmill/store';
import { play } from '../sound';
import { farmKey } from './FarmScene';
import { WalkScene } from './WalkScene';

type Floor = '1f' | '2f';

// Inside the windmill house: the painted tool room downstairs and storage upstairs,
// furniture and all. The stairs in the tool room go up; the stairwell at the foot of
// the storage room comes back down.
export class WindmillScene extends WalkScene {
  private floor: Floor = '1f';
  private from = 'outside';

  constructor(...args: [number, Store, Look]) {
    super('windmill', ...args);
  }

  init(data: { floor?: Floor; from?: string }) {
    this.floor = data.floor ?? '1f';
    this.from = data.from ?? 'outside';
  }

  create() {
    this.map = windmillFloors[this.floor];
    const spawn = this.map.areas.find((a) => a.type === 'spawn' && a.props.from === this.from)!;
    this.startWorld(this.spot(spawn.name), ['']);
    const cam = this.cameras.main;
    cam.setBackgroundColor(this.map.background ?? '#2e1c14');
    cam.setZoom(this.zoom).setRoundPixels(true);
    cam.centerOn((this.map.width * this.map.tileWidth) / 2, (this.map.height * this.map.tileHeight) / 2);
    const use = () => this.near() && this.open();
    this.input.keyboard!.on('keydown-SPACE', use);
    this.input.keyboard!.on('keydown-E', use);
    this.events.once('shutdown', () => closePanel());
    showToast(t(this.floor === '1f' ? 'store.hintBench' : 'store.hintStorage'));
  }

  private place(): Area {
    return this.map.areas.find((a) => a.type === (this.floor === '1f' ? 'workbench' : 'storage'))!;
  }

  private near(): boolean {
    const front = this.spot(this.floor === '1f' ? 'BenchFront' : 'ShelfFront');
    const { tx, ty } = this.pos[this.active];
    return Math.hypot(tx - front.tx, ty - front.ty) < 1.2;
  }

  protected onTap(tile: Tile) {
    const a = this.place();
    const x = tile.tx * this.map.tileWidth;
    const y = tile.ty * this.map.tileHeight;
    if (x < a.x || x > a.x + a.width || y < a.y || y > a.y + a.height) return this.goTo(tile);
    if (this.near()) return this.open();
    this.goTo(this.spot(this.floor === '1f' ? 'BenchFront' : 'ShelfFront'), () => this.open());
  }

  protected onArea(area: Area) {
    closePanel();
    if (area.type === 'exit') this.leave('valley', { entry: 'windmill' });
    if (area.type === 'stairs') this.leave('windmill', { floor: area.props.to, from: this.floor });
  }

  private open() {
    play('pick');
    const now = gameNow(Date.now(), this.speed);
    const valleyKey = saveKey(this.speed);
    const keep = (k: string, v: unknown) => {
      try {
        this.store.setItem(k, JSON.stringify(v));
      } catch {
        // nowhere to keep it
      }
    };
    openStore({
      floor: this.floor,
      bag: () => loadFarm(this.store, valleyKey).bag[this.active],
      farm: () => parseFarm(this.store.getItem(farmKey(this.speed)), now),
      kept: () => parseWindmill(this.store.getItem(windmillKey(this.speed))).kept,
      save: (bag, farm: FarmSave, kept) => {
        const valley = loadFarm(this.store, valleyKey);
        saveFarm(this.store, valleyKey, { ...valley, bag: { ...valley.bag, [this.active]: bag } });
        keep(farmKey(this.speed), farm);
        keep(windmillKey(this.speed), { v: 1, kept });
        this.refresh();
      },
    });
  }
}
