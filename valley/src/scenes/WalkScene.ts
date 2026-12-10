import Phaser from 'phaser';
import playerData from '../data/players.json';
import { drawHud } from '../hud';
import { hourOf } from '../logic/daylight';
import { play } from '../sound';
import { loadFarm, readWallet, saveKey, type Store } from '../logic/storage';
import type { Home } from '../logic/home';
import type { Player, PlayerId } from '../logic/types';
import type { Painting } from '../look/room';
import type { Look } from '../look/types';
import { toScreen, toTile, toTileDelta, type Tile } from '../map/grid';
import { images } from '../map/maps';
import type { Area, ValleyMap } from '../map/tmx';
import { findPath, move } from '../map/walk';
import { approach, behind, facingFrom, poseFor, type Facing } from '../logic/motion';
import { CROP_FRAME, POSES, sprites } from '../sprites';

export const players = playerData as Player[];
// Walking speed in tiles per second, so it feels the same on maps with different tile sizes.
const WALK = 3.4;
const TRIGGERS = ['door', 'exit', 'stairs'];
// Shared across scenes, like the textures they describe.
const pads = new Map<string, number>();

// Everything the outdoor valley and the rooms share: two capybaras who walk by
// keyboard or click, standing objects sorted by depth, and the HUD.
export abstract class WalkScene extends Phaser.Scene {
  protected map!: ValleyMap;
  protected pos = {} as Record<PlayerId, Tile>;
  protected actors = {} as Record<PlayerId, Phaser.GameObjects.Image>;
  private shadows = {} as Record<PlayerId, Phaser.GameObjects.Ellipse>;
  private following = false;
  private velocity = { x: 0, y: 0 };
  private trail: Tile[] = [];
  private facing = {} as Record<PlayerId, Facing>;
  private moving = {} as Record<PlayerId, boolean>;
  private clock = 0;
  private route: Tile[] = [];
  private arrive?: () => void;
  private keys!: Phaser.Types.Input.Keyboard.CursorKeys;
  private leaving = false;
  private actorScale = 1;

  constructor(
    key: string,
    protected speed: number,
    protected store: Store,
    protected look: Look,
  ) {
    super(key);
  }

  protected get active(): PlayerId {
    return this.registry.get('active') ?? 'li';
  }

  protected get home(): Home {
    return this.registry.get('home');
  }

  preload() {
    for (const [path, url] of Object.entries(images)) {
      if (!this.textures.exists(path)) this.load.image(path, url);
    }
    for (const [key, url] of Object.entries(sprites)) {
      if (!this.textures.exists(key) && !players.some((p) => p.crop === key)) this.load.image(key, url);
    }
    for (const p of players) {
      if (!this.textures.exists(p.crop)) {
        this.load.spritesheet(p.crop, sprites[p.crop], { frameWidth: CROP_FRAME, frameHeight: CROP_FRAME });
      }
    }
  }

  // The active capybara stands on `spot`; the other one waits just beside.
  protected startWorld(spot: Tile, noShadow: string[]) {
    this.leaving = false;
    this.following = false;
    this.route = [];
    // Characters are drawn for 32px tiles; maps with smaller tiles show them smaller.
    this.actorScale = this.map.tileWidth / 32;
    if (!this.textures.exists('tap-ring')) {
      const g = this.add.graphics().lineStyle(2, 0xfffaf0, 1).strokeEllipse(13, 7, 22, 10);
      g.generateTexture('tap-ring', 26, 14);
      g.destroy();
    }
    this.drawPictures();
    this.drawObjects(noShadow);
    this.velocity = { x: 0, y: 0 };
    this.clock = 0;
    for (const p of players) {
      const beside = { tx: spot.tx + 0.9, ty: spot.ty + 0.2 };
      this.pos[p.id] = p.id === this.active ? spot : beside;
      this.facing[p.id] = 'down';
      this.moving[p.id] = false;
      this.shadows[p.id] = this.shadow(0, 0, 34 * this.actorScale);
      this.actors[p.id] = this.add.image(0, 0, POSES[p.id].front).setOrigin(0.5, 1).setScale(this.actorScale);
      this.placeActor(p.id);
    }
    this.resetTrail();

    this.keys = this.input.keyboard!.createCursorKeys();
    this.input.keyboard!.on('keydown-ONE', () => this.switchTo('li'));
    this.input.keyboard!.on('keydown-TWO', () => this.switchTo('ye'));
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onTap(toTile(this.map, { x: p.worldX, y: p.worldY })));
    const pick = (id: PlayerId) => this.switchTo(id);
    const refresh = () => this.refresh();
    this.game.events.on('pick', pick);
    this.game.events.on('refresh', refresh);
    this.events.once('shutdown', () => {
      this.game.events.off('pick', pick);
      this.game.events.off('refresh', refresh);
    });
    this.time.addEvent({ delay: 1000, loop: true, callback: refresh });
    this.cameras.main.fadeIn(360, 46, 28, 20);
    this.refresh();
  }

  update(_time: number, delta: number) {
    const dt = delta / 1000;
    this.clock += dt;
    if (!this.leaving) {
      this.steer(dt);
      this.followLeader(dt);
    }
    for (const p of players) this.placeActor(p.id);
  }

  // Keys or the clicked route say where to head; the velocity eases towards that,
  // so the capybara starts and stops softly.
  private steer(dt: number) {
    const k = this.keys;
    const kx = Number(k.right.isDown) - Number(k.left.isDown);
    const ky = Number(k.down.isDown) - Number(k.up.isDown);
    const speed = WALK * this.map.tileWidth;
    let want = { x: 0, y: 0 };
    if (kx || ky) {
      this.stop();
      const len = Math.hypot(kx, ky);
      want = { x: (kx / len) * speed, y: (ky / len) * speed };
    } else if (this.route.length) {
      const from = toScreen(this.map, this.pos[this.active]);
      const to = toScreen(this.map, this.route[0]);
      const dist = Math.hypot(to.x - from.x, to.y - from.y);
      const last = this.route.length === 1;
      // Slow down over the last few pixels so the stop lands on the spot instead of overshooting.
      const pace = last ? Math.min(speed, dist * 8) : speed;
      if (dist < 0.5 || dist < pace * dt) {
        this.walk(to.x - from.x, to.y - from.y);
        this.route.shift();
        if (!this.route.length) {
          this.velocity = { x: 0, y: 0 };
          const arrive = this.arrive;
          this.arrive = undefined;
          arrive?.();
        }
        return;
      }
      want = { x: ((to.x - from.x) / dist) * pace, y: ((to.y - from.y) / dist) * pace };
    }
    this.velocity = approach(this.velocity, want, 14, dt);
    const id = this.active;
    const moving = Math.hypot(this.velocity.x, this.velocity.y) > speed * 0.08;
    if (moving && !this.walk(this.velocity.x * dt, this.velocity.y * dt) && this.route.length) this.stop();
    this.moving[id] = moving;
    this.facing[id] = facingFrom(want.x || (moving ? this.velocity.x : 0), want.y || (moving ? this.velocity.y : 0), this.facing[id]);
  }

  private resetTrail() {
    this.trail = [this.pos[this.active]];
  }

  private partner(): PlayerId {
    return players.find((p) => p.id !== this.active)!.id;
  }

  // The other capybara walks the leader's trail a step behind. It only sets off once
  // the leader is clearly away, so a leader passing close by doesn't drag it around.
  private followLeader(dt: number) {
    const lead = this.pos[this.active];
    const last = this.trail[this.trail.length - 1];
    if (Math.hypot(lead.tx - last.tx, lead.ty - last.ty) > 0.1) this.trail.push(lead);
    if (this.trail.length > 80) this.trail.shift();
    const id = this.partner();
    const at = this.pos[id];
    const apart = Math.hypot(lead.tx - at.tx, lead.ty - at.ty);
    const target = behind(this.trail, 1) ?? lead;
    const dx = target.tx - at.tx;
    const dy = target.ty - at.ty;
    const dist = Math.hypot(dx, dy);
    const moving = dist > 0.15 && apart > (this.moving[id] ? 0.9 : 1.4);
    if (moving) {
      const step = Math.min(dist, WALK * 1.15 * dt);
      this.pos[id] = move(this.map, at, { tx: (dx / dist) * step, ty: (dy / dist) * step });
      this.facing[id] = facingFrom(dx * this.map.tileWidth, dy * this.map.tileHeight, this.facing[id]);
    }
    this.moving[id] = moving;
  }

  protected onTap(tile: Tile) {
    this.goTo(tile);
  }

  protected goTo(tile: Tile, arrive?: () => void) {
    this.route = findPath(this.map, this.pos[this.active], tile);
    this.arrive = this.route.length ? arrive : undefined;
    if (this.route.length) this.mark(tile);
  }

  // A small ring where the player clicked, fading out, so they see the click landed.
  private mark(tile: Tile) {
    const p = toScreen(this.map, tile);
    play('tap');
    const ring = this.add.image(p.x, p.y, 'tap-ring').setDepth(-0.9).setScale(this.actorScale);
    this.tweens.add({ targets: ring, alpha: 0, scale: this.actorScale * 1.4, duration: 450, onComplete: () => ring.destroy() });
  }

  protected onArea(_area: Area) {}

  // Fade out, then hand over to another scene.
  protected leave(key: string, data: object) {
    this.leaving = true;
    play('door');
    this.cameras.main.fadeOut(260, 46, 28, 20);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(key, data));
  }

  protected refresh() {
    const bag = loadFarm(this.store, saveKey(this.speed)).bag[this.active];
    drawHud({
      players,
      active: this.active,
      wallets: { li: readWallet(this.store, players[0].name), ye: readWallet(this.store, players[1].name) },
      bag,
      speed: this.speed,
      hour: this.registry.get('hour') ?? hourOf(new Date()),
    });
  }

  // The camera drifts after the capybara rather than snapping to every step.
  protected follow() {
    this.following = true;
    this.cameras.main.startFollow(this.actors[this.active], true, 0.12, 0.12);
  }

  private switchTo(id: PlayerId) {
    if (id !== this.active) play('pick');
    this.registry.set('active', id);
    this.stop();
    this.velocity = { x: 0, y: 0 };
    this.resetTrail();
    if (this.following) this.follow();
    this.refresh();
  }

  private stop() {
    this.route = [];
    this.arrive = undefined;
  }

  private walk(sx: number, sy: number): boolean {
    const id = this.active;
    const next = move(this.map, this.pos[id], toTileDelta(this.map, sx, sy));
    const moved = next !== this.pos[id];
    this.pos[id] = next;
    if (moved) {
      this.checkAreas();
      this.events.emit('step', toScreen(this.map, next), this.actorScale);
      play(this.scene.key === 'house' ? 'stepWood' : 'step');
    }
    return moved;
  }

  private checkAreas() {
    const { tx, ty } = this.pos[this.active];
    const x = tx * this.map.tileWidth;
    const y = ty * this.map.tileHeight;
    const area = this.map.areas.find(
      (a) => TRIGGERS.includes(a.type) && x >= a.x && x < a.x + a.width && y >= a.y && y < a.y + a.height,
    );
    if (area && !this.leaving) this.onArea(area);
  }

  private placeActor(id: PlayerId) {
    const p = toScreen(this.map, this.pos[id]);
    const pose = poseFor(POSES[id], this.facing[id], this.moving[id], this.clock + (id === 'ye' ? 0.37 : 0));
    // +0.5 keeps a character in front of a crop on the tile it stands on.
    this.actors[id]
      .setTexture(pose.key)
      .setFlipX(pose.flip)
      .setPosition(p.x, p.y - pose.lift * this.actorScale)
      .setDepth(p.y + 0.5);
    this.shadows[id].setPosition(p.x, p.y - 2 * this.actorScale);
  }

  // How many transparent rows sit under an image's art, so shadows land at the object's real base.
  private padOf(key: string): number {
    if (!pads.has(key)) {
      const src = this.textures.get(key).getSourceImage() as HTMLImageElement;
      const canvas = document.createElement('canvas');
      canvas.width = src.width;
      canvas.height = src.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(src, 0, 0);
      pads.set(key, bottomPad(ctx.getImageData(0, 0, src.width, src.height)));
    }
    return pads.get(key)!;
  }

  protected shadow(x: number, y: number, width: number): Phaser.GameObjects.Ellipse {
    const w = Math.round(width);
    const h = Math.max(4, Math.round(w * 0.32));
    const color = Phaser.Display.Color.HexStringToColor(this.look.shadow).color;
    return this.add.ellipse(Math.round(x), Math.round(y), w, h, color, 0.22).setDepth(-1.5);
  }

  private drawObjects(noShadow: string[]) {
    // Decor lies flat on the ground or the wall, so it always stays under characters.
    for (const [list, flat] of [[this.map.decor, true], [this.map.objects, false]] as const) {
      for (const o of list) {
        const key = this.map.tiles.get(o.gid)!.image!;
        const pad = this.padOf(key);
        const img = this.add.image(o.x, o.y, key).setOrigin(0.5, 1);
        // Occluders cut from a room picture sort by the line the artist marked, not their image bottom.
        const sortY = o.props.sortY ? Number(o.props.sortY) / this.map.scale : o.y;
        img.setDisplaySize(o.width, o.height).setDepth(flat ? -1 : sortY);
        const shaded = !flat && !o.props.overlayOnly && !noShadow.some((n) => o.name.startsWith(n));
        if (shaded) this.shadow(o.x, o.y - pad * (o.height / img.height) - 1, o.width * 0.6);
        this.animate(img, o.gid);
      }
    }
  }

  // Image layers are shown at their full art resolution: scaled down into game
  // pixels here, then back up by the camera zoom, so no detail is lost.
  private drawPictures() {
    for (const p of this.map.pictures) {
      const key = p.image.slice(p.image.lastIndexOf('/') + 1);
      this.add.image(p.x, p.y, key).setOrigin(0).setScale(1 / this.map.scale).setDepth(-3);
    }
  }

  // The camera zoom that shows the map's game pixels at a whole-number size on screen.
  protected get zoom(): number {
    return 64 / this.map.tileWidth;
  }

  // Tiled tile animations, such as the windmill sails and chimney smoke.
  private animate(img: Phaser.GameObjects.Image, gid: number) {
    const anim = this.map.anims.get(gid);
    if (!anim) return;
    const keys = anim.frames.map((f) => this.map.tiles.get(f)!.image!);
    let frame = 0;
    this.time.addEvent({ delay: anim.ms, loop: true, callback: () => img.setTexture(keys[(frame = (frame + 1) % keys.length)]) });
  }

  // Painting is slow-ish, so each map is painted once and reused on later visits.
  protected paint(key: string, make: () => Painting) {
    if (!this.textures.exists(key)) {
      const { width, height, pixels } = make();
      const tex = this.textures.createCanvas(key, width, height)!;
      tex.context.putImageData(new ImageData(pixels, width, height), 0, 0);
      tex.refresh();
    }
    this.add.image(0, 0, key).setOrigin(0).setDepth(-3);
  }

  protected spot(name: string): Tile {
    return toTile(this.map, this.map.areas.find((a) => a.name === name)!);
  }
}

function bottomPad({ data, width, height }: ImageData): number {
  for (let y = height - 1; y >= 0; y--) {
    for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3]) return height - 1 - y;
  }
  return 0;
}
