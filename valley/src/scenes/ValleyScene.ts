import cropData from '../data/crops.json';
import { showToast } from '../hud';
import { cropName, t } from '../i18n/t';
import { gameNow } from '../logic/clock';
import { cropStage } from '../logic/crops';
import { farmsFrom, movePlots, plotAt, plotKey, tapPlot, type TapResult } from '../logic/farm';
import { loadFarm, saveFarm, saveKey } from '../logic/storage';
import type { Crop, FarmState, PlayerId } from '../logic/types';
import { toScreen, type Tile } from '../map/grid';
import { FARM_GATE } from '../map/farmGate';
import { SHOP_PICTURE } from '../map/wheatShop';
import { BRIDGE, GROUND_LAYERS, PAINTED_TREES, TREE_SCALE } from '../map/ground';
import { groundPictures } from '../map/maps';
import { buildValley } from '../map/valley';
import { DOOR_PROMPT, RESTAURANT_PICTURE } from '../map/restaurant';
import { openMiniGame, type MiniGame } from '../kitchen';
import { ENTRANCE_PICTURES, ENTRANCE_PROMPTS } from '../map/entrances';
import { WINDMILL_PICTURE } from '../map/windmill';
import { FISHING, type FishId } from '../map/pond';
import { Fishing, loadBobber } from './fishing';
import { valleyMap } from '../map/maps';
import type { Area } from '../map/tmx';
import type { Store } from '../logic/storage';
import type { Look } from '../look/types';
import { addOutdoor, celebrate } from './ambient';
import { play } from '../sound';
import { addDaylight } from './light';
import { addWeather } from './weather';
import { hourOf } from '../logic/daylight';
import { weatherAt } from '../logic/weather';
import { players, WalkScene } from './WalkScene';

const crops: Record<string, Crop> = cropData;
// no blob shadow under these
const NO_SHADOW = ['lu_home', 'house', 'cottage', 'windmill', 'smoke', 'fence', 'sign'];

export class ValleyScene extends WalkScene {
  private farms = farmsFrom(valleyMap.areas, valleyMap);
  private farm!: FarmState;
  private plots = new Map<string, Phaser.GameObjects.Sprite>();
  private entry = 'start';
  private fishing!: Fishing;
  private fishPrompt!: Phaser.GameObjects.Text;
  private kitchenPrompt!: Phaser.GameObjects.Text;
  private gamePrompts: Phaser.GameObjects.Text[] = [];
  private inKitchen = false;
  private castFrom = { x: 0, y: 0 };

  constructor(...args: [number, Store, Look]) {
    super('valley', ...args);
  }

  init(data: { entry?: string }) {
    this.entry = data.entry ?? 'start';
  }

  preload() {
    super.preload();
    loadBobber(this);
    for (const [key, url] of Object.entries(groundPictures)) if (!this.textures.exists(key)) this.load.image(key, url);
  }

  private now() {
    return gameNow(Date.now(), this.speed);
  }

  create() {
    this.map = buildValley(this.home);
    this.farm = movePlots(loadFarm(this.store, saveKey(this.speed)), this.map.areas, this.map.tileWidth);
    saveFarm(this.store, saveKey(this.speed), this.farm);
    this.plots.clear();
    this.drawTiles();
    this.drawPlots();
    const from = { door: 'door_out', farm: 'from_farm', shop: 'from_shop', windmill: 'from_windmill', kitchen: 'from_kitchen', adventure: 'from_adventure', goldRush: 'from_goldmine' }[this.entry] ?? `spawn_${this.active}`;
    this.startWorld(this.spot(from), NO_SHADOW);
    this.gateSign();
    this.drawShop();
    this.drawGround();
    this.drawPond();
    addOutdoor(this, this.map, this.look);
    const pinned: number | undefined = this.registry.get('hour');
    const hour = () => pinned ?? hourOf(new Date());
    const weather = this.registry.get('weather') ?? weatherAt(new Date(), hour());
    addDaylight(this, this.map, weather, pinned);
    addWeather(this, this.map, weather, hour);

    const cam = this.cameras.main;
    cam.postFX.addVignette(0.5, 0.5, 0.9, this.look.vignette);
    cam.setPostPipeline('Grade');
    cam.setBounds(0, 0, this.map.width * this.map.tileWidth, this.map.height * this.map.tileHeight).setRoundPixels(true);
    cam.setZoom(this.zoom);
    this.follow();
  }

  protected onArea(area: Area) {
    if (area.type === 'farm_gate') this.leave('farm', {});
    if (area.type === 'shop_door') this.leave('shop', {});
    if (area.type === 'kitchen_door') this.toMiniGame('kitchen');
    if (area.type === 'adventure_door') this.toMiniGame('adventure');
    if (area.type === 'goldmine_door') this.toMiniGame('goldRush');
    if (area.type === 'windmill_door') this.leave('windmill', { floor: '1f', from: 'outside' });
    if (area.type === 'door') this.leave('house', { floor: this.home === 'tent' ? 'tent' : '1f', from: 'outside' });
  }

  protected onTap(tile: Tile) {
    if (this.fishing.busy) return this.fishing.strike();
    const at = { x: tile.tx * this.map.tileWidth, y: tile.ty * this.map.tileHeight };
    if (this.pondHit(at, ['pond water', 'fishing spot'])) return this.goFish();
    const x = Math.floor(tile.tx);
    const y = Math.floor(tile.ty);
    const onPlot = plotAt(this.farms, x, y);
    if (!onPlot) return this.goTo(tile);
    if (onPlot.owner !== this.active && onPlot.owner !== 'both') return this.tap(x, y);
    this.goTo({ tx: x + 0.5, ty: y + 0.5 }, () => this.tap(x, y));
  }

  private tap(x: number, y: number) {
    const player = players.find((p) => p.id === this.active)!;
    const { state, result } = tapPlot(this.farm, this.farms, crops, player, x, y, this.now());
    this.farm = state;
    saveFarm(this.store, saveKey(this.speed), state);
    this.say(result, x, y);
    this.refresh();
  }

  private say(r: TapResult, x: number, y: number) {
    if (r.kind === 'none') return;
    if (r.kind === 'notYours') {
      play('no');
      showToast(t('notYours', { owner: nameOf(r.owner) }));
      return;
    }
    const crop = cropName(r.crop);
    const spot = toScreen(this.map, { tx: x + 0.5, ty: y + 0.5 });
    if (r.kind === 'planted') {
      play('plant');
      celebrate(this, spot, t('plantedFloat'), this.zoom);
      showToast(t('planted', { crop }));
    }
    if (r.kind === 'harvested') {
      play('harvest');
      celebrate(this, spot, t('harvestFloat', { crop }), this.zoom);
      showToast(t('harvested', { crop, to: nameOf(r.to), count: r.count }));
    }
    if (r.kind === 'growing') showToast(t('growing', { crop, left: duration(r.msLeft / this.speed) }));
  }

  protected refresh() {
    const now = this.now();
    for (const [key, sprite] of this.plots) {
      const plot = this.farm.plots[key];
      sprite.setVisible(!!plot);
      if (plot) sprite.setTexture(plot.crop, cropStage(crops[plot.crop], plot, now));
    }
    super.refresh();
  }

  // ---- through the restaurant, balloon and mine doors are the mini-games ----

  private toMiniGame(game: MiniGame) {
    if (this.inKitchen) return;
    this.inKitchen = true;
    play('door');
    this.input.enabled = false;
    openMiniGame(game, () => {
      // back out at the same door, with whatever coins the game paid in
      this.inKitchen = false;
      this.input.enabled = true;
      this.scene.restart({ entry: game });
    });
  }

  // ---- paths, fields, the river and its bridge ----

  private drawGround() {
    for (const g of GROUND_LAYERS) this.add.image(0, 0, g.key).setOrigin(0).setScale(0.5).setDepth(g.depth);
    const b = BRIDGE;
    this.add.image(b.x, b.y, b.key).setOrigin(0).setScale(0.5).setDepth(-2.4);
    // the near rail stands in front of anyone on the deck
    this.add.image(b.x, b.y, b.front).setOrigin(0).setScale(0.5).setDepth(b.frontSortY);
  }

  // ---- the pond ----

  private drawPond() {
    this.fishing = new Fishing(this, (fish) => this.keepFish(fish), () => {
      const p = toScreen(this.map, this.leadAt);
      return { x: p.x, y: p.y };
    });
    this.fishPrompt = this.add
      .text(FISHING.stand.x, FISHING.stand.y - 42, t('fish.prompt'), {
        fontFamily: 'ZCOOL KuaiLe', fontSize: '20px', color: '#fff7e6', stroke: '#5a3a1e', strokeThickness: 5,
      })
      .setOrigin(0.5, 1)
      .setScale(0.25)
      .setResolution(4)
      .setDepth(10_000)
      .setVisible(false);
    const key = () => (this.fishing.busy ? this.fishing.strike() : this.onDock() && this.cast());
    this.input.keyboard!.on('keydown-E', key);
    this.input.keyboard!.on('keydown-SPACE', key);
    this.input.keyboard!.on('keydown-ESC', () => this.fishing.busy && this.fishing.stop());
  }

  private pondHit(at: { x: number; y: number }, names: string[]) {
    return this.map.areas.some(
      (a) => names.includes(a.name) && a.points && Phaser.Geom.Polygon.Contains(new Phaser.Geom.Polygon(a.points), at.x, at.y),
    );
  }

  private onDock() {
    const p = toScreen(this.map, this.leadAt);
    return this.pondHit(p, ['fishing spot']);
  }

  private goFish() {
    if (this.onDock()) return this.cast();
    const stand = { tx: FISHING.stand.x / this.map.tileWidth, ty: FISHING.stand.y / this.map.tileHeight };
    this.goTo(stand, () => this.cast());
  }

  private cast() {
    this.face(this.active, 'left');
    this.castFrom = toScreen(this.map, this.leadAt);
    this.fishing.cast();
    showToast(t('fish.cast'));
  }

  private keepFish(fish: FishId) {
    const bag = this.farm.bag[this.active];
    this.farm = { ...this.farm, bag: { ...this.farm.bag, [this.active]: { ...bag, [fish]: (bag[fish] ?? 0) + 1 } } };
    saveFarm(this.store, saveKey(this.speed), this.farm);
    this.refresh();
  }

  update(time: number, delta: number) {
    super.update(time, delta);
    if (!this.fishing) return;
    const dock = this.onDock();
    // walking away puts the rod down
    const p = toScreen(this.map, this.leadAt);
    if (this.fishing.busy && Math.hypot(p.x - this.castFrom.x, p.y - this.castFrom.y) > 2) this.fishing.stop();
    this.fishPrompt.setVisible(dock && !this.fishing.busy);
    const near = Math.hypot(p.x - DOOR_PROMPT.x, p.y - DOOR_PROMPT.y) < DOOR_PROMPT.reach;
    this.kitchenPrompt.setVisible(near && !this.inKitchen);
    ENTRANCE_PROMPTS.forEach((e, i) => this.gamePrompts[i].setVisible(Math.hypot(p.x - e.x, p.y - e.y) < e.reach && !this.inKitchen));
  }

  private drawShop() {
    for (const s of [SHOP_PICTURE, WINDMILL_PICTURE]) {
      this.add.image(s.x, s.y, s.key).setOrigin(0).setDisplaySize(s.width, s.height).setDepth(s.sortY);
    }
    for (const e of ENTRANCE_PICTURES) this.add.image(e.x, e.y, e.key).setOrigin(0).setScale(0.5).setDepth(e.sortY);
    this.gamePrompts = ENTRANCE_PROMPTS.map((e) => this.prompt(e.x, e.y + 6, t(e.text)));
    const r = RESTAURANT_PICTURE;
    this.add.image(r.x, r.y, r.key).setOrigin(0).setScale(r.scale).setDepth(r.sortY);
    this.kitchenPrompt = this.add
      .text(DOOR_PROMPT.x, DOOR_PROMPT.y + 6, t('kitchen.prompt'), {
        fontFamily: 'ZCOOL KuaiLe', fontSize: '20px', color: '#fff7e6', stroke: '#5a3a1e', strokeThickness: 5,
      })
      .setOrigin(0.5, 0)
      .setScale(0.25)
      .setResolution(4)
      .setDepth(10_000)
      .setVisible(false);
    for (const t of PAINTED_TREES) {
      const img = this.add.image(t.x, t.y, t.key).setOrigin(0.5, 1).setScale(TREE_SCALE).setDepth(t.y);
      this.shadow(t.x, t.y - 3, img.displayWidth * 0.55);
    }
  }

  private prompt(x: number, y: number, text: string) {
    return this.add
      .text(x, y, text, { fontFamily: 'ZCOOL KuaiLe', fontSize: '20px', color: '#fff7e6', stroke: '#5a3a1e', strokeThickness: 5 })
      .setOrigin(0.5, 0)
      .setScale(0.25)
      .setResolution(4)
      .setDepth(10_000)
      .setVisible(false);
  }

  private gateSign() {
    const g = FARM_GATE[0];
    const label = this.add
      .text(g.x + g.width / 2 + 18, g.y + 24, `${t('farm.gate')} →`, {
        fontFamily: 'ZCOOL KuaiLe', fontSize: '22px', color: '#fff7e6', stroke: '#5a3a1e', strokeThickness: 5,
      })
      .setOrigin(0.5, 1)
      .setScale(0.5)
      .setResolution(2)
      .setDepth(g.y + 100);
    this.tweens.add({ targets: label, y: label.y - 3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  // bake the tile layers into one texture
  private drawTiles() {
    const key = 'valley-tiles';
    if (!this.textures.exists(key)) {
      const { width, height, tileWidth: tw, tileHeight: th } = this.map;
      const tex = this.textures.createCanvas(key, width * tw, height * th)!;
      for (const layer of this.map.layers) {
        if (!layer.visible) continue;
        layer.data.forEach((gid, i) => {
          const sheet = this.map.sheets.find((s) => gid >= s.firstgid && gid < s.firstgid + s.count);
          if (!sheet) return;
          const n = gid - sheet.firstgid;
          const src = this.textures.get(sheet.image).getSourceImage() as HTMLImageElement;
          const sx = (n % sheet.columns) * sheet.tileWidth;
          const sy = Math.floor(n / sheet.columns) * sheet.tileHeight;
          tex.context.drawImage(src, sx, sy, sheet.tileWidth, sheet.tileHeight, (i % width) * tw, Math.floor(i / width) * th, tw, th);
        });
      }
      tex.refresh();
    }
    this.add.image(0, 0, key).setOrigin(0).setDepth(-3);
  }

  private drawPlots() {
    for (const f of this.farms) {
      for (let y = f.y; y < f.y + f.height; y++) {
        for (let x = f.x; x < f.x + f.width; x++) {
          const p = toScreen(this.map, { tx: x + 0.5, ty: y + 1 });
          const sprite = this.add.sprite(p.x, p.y - 1, players[0].crop, 0).setOrigin(0.5, 1).setScale(0.5).setDepth(p.y - 1);
          this.plots.set(plotKey(x, y), sprite);
        }
      }
    }
  }
}


const nameOf = (id: PlayerId) => players.find((p) => p.id === id)!.name;

function duration(ms: number): string {
  const mins = Math.max(1, Math.ceil(ms / 60_000));
  if (mins < 60) return t('minutes', { m: mins });
  return t('hours', { h: Math.floor(mins / 60), m: mins % 60 });
}
