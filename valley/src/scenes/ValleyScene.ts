import cropData from '../data/crops.json';
import { showToast } from '../hud';
import { cropName, t } from '../i18n/t';
import { gameNow } from '../logic/clock';
import { cropStage } from '../logic/crops';
import { farmsFrom, plotAt, plotKey, tapPlot, type TapResult } from '../logic/farm';
import { loadFarm, saveFarm, saveKey } from '../logic/storage';
import type { Crop, FarmState, PlayerId } from '../logic/types';
import { toScreen, type Tile } from '../map/grid';
import { forHome } from '../map/home';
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
// Things that sit flush on the ground or the water and would look odd with a blob under them.
const NO_SHADOW = ['lu_home', 'house', 'cottage', 'windmill', 'smoke', 'fence', 'sign'];

export class ValleyScene extends WalkScene {
  private farms = farmsFrom(valleyMap.areas, valleyMap);
  private farm!: FarmState;
  private plots = new Map<string, Phaser.GameObjects.Sprite>();
  private entry = 'start';

  constructor(...args: [number, Store, Look]) {
    super('valley', ...args);
  }

  init(data: { entry?: string }) {
    this.entry = data.entry ?? 'start';
  }

  private now() {
    return gameNow(Date.now(), this.speed);
  }

  create() {
    this.map = forHome(valleyMap, this.home);
    this.farm = loadFarm(this.store, saveKey(this.speed));
    this.plots.clear();
    this.drawTiles();
    this.drawPlots();
    this.startWorld(this.spot(this.entry === 'door' ? 'door_out' : `spawn_${this.active}`), NO_SHADOW);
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
    if (area.type === 'door') this.leave('house', { floor: this.home === 'tent' ? 'tent' : '1f', from: 'outside' });
  }

  protected onTap(tile: Tile) {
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

  // The Tiled tile layers (grass, banks, paths, water, bridge, soil) are drawn
  // once into a single texture; only the collision layer stays hidden.
  private drawTiles() {
    const key = 'valley-tiles';
    if (!this.textures.exists(key)) {
      const { width, height, tileWidth: tw, tileHeight: th } = this.map;
      const tex = this.textures.createCanvas(key, width * tw, height * th)!;
      for (const layer of this.map.layers) {
        if (!layer.visible || layer.name.startsWith('Collision')) continue;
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
