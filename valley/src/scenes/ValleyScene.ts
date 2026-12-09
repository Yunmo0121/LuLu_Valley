import Phaser from 'phaser';
import cropData from '../data/crops.json';
import playerData from '../data/players.json';
import { drawHud, showToast } from '../hud';
import { cropName, t } from '../i18n/t';
import { cropStage } from '../logic/crops';
import { farmsFrom, plotAt, plotKey, tapPlot, type TapResult } from '../logic/farm';
import { gameNow } from '../logic/clock';
import { loadFarm, readWallet, saveFarm, saveKey, type Store } from '../logic/storage';
import type { Crop, FarmState, Player, PlayerId } from '../logic/types';
import { grade } from '../look/grade';
import { paintGround } from '../look/paint';
import type { Look } from '../look/types';
import { homeMap as map, objectImages } from '../map/home';
import { objectTile, toScreen, toTile, toTileDelta, type Tile } from '../map/iso';
import { findPath, move } from '../map/walk';
import { CROP_FRAME, sprites } from '../sprites';

const crops: Record<string, Crop> = cropData;
const players = playerData as Player[];
const WALK = 110;
// Things that sit flush on the ground or the water and would look odd with a blob under them.
const NO_SHADOW = ['cliff', 'waterfall', 'bridge', 'fence', 'stone_step', 'house'];

export class ValleyScene extends Phaser.Scene {
  private farms = farmsFrom(map.areas, map.tileHeight);
  private farm!: FarmState;
  private active: PlayerId = 'li';
  private pos = {} as Record<PlayerId, Tile>;
  private actors = {} as Record<PlayerId, Phaser.GameObjects.Image>;
  private shadows = {} as Record<PlayerId, Phaser.GameObjects.Ellipse>;
  private plots = new Map<string, Phaser.GameObjects.Sprite>();
  private pads = new Map<string, number>();
  private route: Tile[] = [];
  private tapOnArrive?: { x: number; y: number };
  private keys!: Phaser.Types.Input.Keyboard.CursorKeys;

  constructor(
    private speed: number,
    private store: Store,
    private look: Look,
  ) {
    super('valley');
  }

  private now() {
    return gameNow(Date.now(), this.speed);
  }

  preload() {
    for (const [path, url] of Object.entries(objectImages)) this.load.image(path, url);
    for (const p of players) {
      this.load.image(p.id, sprites[p.id]);
      this.load.spritesheet(p.crop, sprites[p.crop], { frameWidth: CROP_FRAME, frameHeight: CROP_FRAME });
    }
  }

  create() {
    this.farm = loadFarm(this.store, saveKey(this.speed));
    this.drawGround();
    this.drawObjects();
    this.drawPlots();
    this.spawnActors();

    const cam = this.cameras.main;
    cam.setBackgroundColor(this.look.lake);
    cam.postFX.addVignette(0.5, 0.5, 0.9, this.look.vignette);
    const mapW = map.width * map.tileWidth;
    const mapH = ((map.width + map.height) * map.tileHeight) / 2;
    cam.setBounds(-160, -160, mapW + 320, mapH + 320).setRoundPixels(true);
    cam.startFollow(this.actors[this.active], true);
    this.fitZoom();
    this.scale.on('resize', () => this.fitZoom());

    this.keys = this.input.keyboard!.createCursorKeys();
    this.input.keyboard!.on('keydown-ONE', () => this.switchTo('li'));
    this.input.keyboard!.on('keydown-TWO', () => this.switchTo('ye'));
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onTap(toTile(map, { x: p.worldX, y: p.worldY })));

    this.time.addEvent({ delay: 1000, loop: true, callback: () => this.refresh() });
    const refresh = () => this.refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    this.refresh();
  }

  update(_time: number, delta: number) {
    const k = this.keys;
    const dx = Number(k.right.isDown) - Number(k.left.isDown);
    const dy = Number(k.down.isDown) - Number(k.up.isDown);
    if (dx || dy) {
      this.stop();
      const len = Math.hypot(dx, dy);
      this.walk((dx / len) * WALK * (delta / 1000), (dy / len) * WALK * (delta / 1000));
    } else if (this.route.length) {
      this.walkRoute(WALK * (delta / 1000));
    }
  }

  private walk(sx: number, sy: number): boolean {
    const id = this.active;
    const next = move(map, this.pos[id], toTileDelta(map, sx, sy));
    const moved = next !== this.pos[id];
    this.pos[id] = next;
    this.placeActor(id);
    return moved;
  }

  private walkRoute(step: number) {
    const from = toScreen(map, this.pos[this.active]);
    const to = toScreen(map, this.route[0]);
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const s = Math.min(step, dist);
    const moved = dist > 0 && this.walk(((to.x - from.x) / dist) * s, ((to.y - from.y) / dist) * s);
    if (dist <= step) {
      this.route.shift();
      if (!this.route.length && this.tapOnArrive) this.tap(this.tapOnArrive.x, this.tapOnArrive.y);
      if (!this.route.length) this.tapOnArrive = undefined;
    } else if (!moved) {
      this.stop();
    }
  }

  private stop() {
    this.route = [];
    this.tapOnArrive = undefined;
  }

  private onTap(tile: Tile) {
    const x = Math.floor(tile.tx);
    const y = Math.floor(tile.ty);
    const onPlot = plotAt(this.farms, x, y);
    if (onPlot && onPlot.owner !== this.active) {
      this.tap(x, y);
      return;
    }
    this.route = findPath(map, this.pos[this.active], onPlot ? { tx: x + 0.5, ty: y + 0.5 } : tile);
    this.tapOnArrive = onPlot && this.route.length ? { x, y } : undefined;
  }

  private tap(x: number, y: number) {
    const player = players.find((p) => p.id === this.active)!;
    const { state, result } = tapPlot(this.farm, this.farms, crops, player, x, y, this.now());
    this.farm = state;
    saveFarm(this.store, saveKey(this.speed), state);
    this.say(result);
    this.refresh();
  }

  private say(r: TapResult) {
    if (r.kind === 'none') return;
    if (r.kind === 'notYours') {
      showToast(t('notYours', { owner: nameOf(r.owner) }));
      return;
    }
    const crop = cropName(r.crop);
    if (r.kind === 'planted') showToast(t('planted', { crop }));
    if (r.kind === 'harvested') showToast(t('harvested', { crop, to: nameOf(r.to), count: r.count }));
    if (r.kind === 'growing') showToast(t('growing', { crop, left: duration(r.msLeft / this.speed) }));
  }

  // Whole-number zoom only, so pixels stay square; phones get 1x to see more of the valley.
  private fitZoom() {
    this.cameras.main.setZoom(this.scale.width < 700 ? 1 : 2);
  }

  switchTo(id: PlayerId) {
    this.active = id;
    this.stop();
    this.cameras.main.startFollow(this.actors[id], true);
    this.refresh();
  }

  private refresh() {
    const now = this.now();
    for (const [key, sprite] of this.plots) {
      const plot = this.farm.plots[key];
      sprite.setVisible(!!plot);
      if (plot) sprite.setTexture(plot.crop, cropStage(crops[plot.crop], plot, now));
    }
    drawHud({
      players,
      active: this.active,
      wallets: { li: readWallet(this.store, players[0].name), ye: readWallet(this.store, players[1].name) },
      bag: this.farm.bag[this.active],
      speed: this.speed,
    });
  }

  private drawGround() {
    const { width, height, pixels } = paintGround(map, this.look);
    const tex = this.textures.createCanvas('ground', width, height)!;
    tex.context.putImageData(new ImageData(pixels, width, height), 0, 0);
    tex.refresh();
    this.add.image(0, 0, 'ground').setOrigin(0).setDepth(-3);
  }

  // Returns the graded texture and how many transparent rows sit under the art,
  // so shadows land at the object's real base.
  private gradedTexture(key: string): { key: string; pad: number } {
    const graded = `${key}#graded`;
    if (!this.textures.exists(graded)) {
      const src = this.textures.get(key).getSourceImage() as HTMLImageElement;
      const tex = this.textures.createCanvas(graded, src.width, src.height)!;
      tex.context.drawImage(src, 0, 0);
      const data = tex.context.getImageData(0, 0, src.width, src.height);
      grade(data.data, this.look.objects);
      tex.context.putImageData(data, 0, 0);
      tex.refresh();
      this.pads.set(graded, bottomPad(data));
    }
    return { key: graded, pad: this.pads.get(graded)! };
  }

  private shadow(x: number, y: number, width: number): Phaser.GameObjects.Ellipse {
    const w = Math.round(width);
    const h = Math.max(4, Math.round(w * 0.32));
    const color = Phaser.Display.Color.HexStringToColor(this.look.shadow).color;
    return this.add.ellipse(Math.round(x), Math.round(y), w, h, color, 0.22).setDepth(-1.5);
  }

  private drawObjects() {
    // Decor lies flat on the ground, so it always stays under characters.
    for (const [list, flat] of [[map.decor, true], [map.objects, false]] as const) {
      for (const o of list) {
        const p = toScreen(map, objectTile(map, o.x, o.y));
        const { key, pad } = this.gradedTexture(map.tiles.get(o.gid)!.image!);
        const img = this.add.image(p.x, p.y, key).setOrigin(0.5, 1);
        img.setDisplaySize(o.width, o.height).setDepth(flat ? -1 : p.y);
        if (!flat && !NO_SHADOW.some((n) => o.name.startsWith(n))) this.shadow(p.x, p.y - pad - 1, o.width * 0.6);
      }
    }
  }

  private drawPlots() {
    for (const f of this.farms) {
      for (let y = f.y; y < f.y + f.height; y++) {
        for (let x = f.x; x < f.x + f.width; x++) {
          const p = toScreen(map, { tx: x + 0.5, ty: y + 0.5 });
          const sprite = this.add.sprite(p.x, p.y + 8, players[0].crop, 0).setOrigin(0.5, 1).setDepth(p.y);
          this.plots.set(plotKey(x, y), sprite);
        }
      }
    }
  }

  private spawnActors() {
    for (const p of players) {
      const spawn = map.areas.find((a) => a.type === 'spawn' && a.props.player === p.id)!;
      this.pos[p.id] = objectTile(map, spawn.x, spawn.y);
      this.shadows[p.id] = this.shadow(0, 0, 34);
      this.actors[p.id] = this.add.image(0, 0, p.id).setOrigin(0.5, 1);
      this.placeActor(p.id);
    }
  }

  private placeActor(id: PlayerId) {
    const p = toScreen(map, this.pos[id]);
    // +0.5 keeps a character in front of a crop on the tile it stands on.
    this.actors[id].setPosition(p.x, p.y).setDepth(p.y + 0.5);
    this.shadows[id].setPosition(Math.round(p.x), Math.round(p.y - 2));
  }
}

function bottomPad({ data, width, height }: ImageData): number {
  for (let y = height - 1; y >= 0; y--) {
    for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3]) return height - 1 - y;
  }
  return 0;
}

const nameOf = (id: PlayerId) => players.find((p) => p.id === id)!.name;

function duration(ms: number): string {
  const mins = Math.max(1, Math.ceil(ms / 60_000));
  if (mins < 60) return t('minutes', { m: mins });
  return t('hours', { h: Math.floor(mins / 60), m: mins % 60 });
}
