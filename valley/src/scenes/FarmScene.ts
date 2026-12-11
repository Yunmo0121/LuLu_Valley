import Phaser from 'phaser';
import playerData from '../data/players.json';
import { showToast } from '../hud';
import { t } from '../i18n/t';
import { gameNow } from '../logic/clock';
import { readWallet, writeWallet, type Store } from '../logic/storage';
import type { Player, PlayerId } from '../logic/types';
import { play, toggleMute, isMuted } from '../sound';
import {
  BACK, BUTTONS, COIN_ICON, COIN_NUMBER, DESIGN, farmImages, GEM_ICON, GEM_NUMBER, HUD, MORE, NEXT,
  PILL_COLOR, PLOTS, PLUS, PREV, SEED_ORDER, SEED_SLOTS,
} from '../farm/art';
import {
  buySeeds, claim, clear, contain, harvest, inside, msToRipe, parseFarm, sell,
  showsOriginal, stageOf, tapPlot, thirsty, water, type CropId, type FarmSave, type Result,
} from '../farm/logic';
import { openPanel, closePanel, cropLabel, type FarmUi } from '../farm/ui';

const players = playerData as Player[];
type Tool = 'hand' | 'till';
type Rect = [number, number, number, number];

export const farmKey = (speed: number) => (speed === 1 ? 'luluValley:farm' : 'luluValley:farm:speed');

const hit = ([x, y, w, h]: Rect, px: number, py: number) => px >= x && px < x + w && py >= y && py < y + h;

// Lulu Farm: the painted farm, fixed in place and scaled to fit, played by tapping.
export class FarmScene extends Phaser.Scene {
  private farm!: FarmSave;
  private seed: CropId = 'carrot';
  private tool: Tool = 'hand';
  private patches: Phaser.GameObjects.Image[] = [];
  private plants: Phaser.GameObjects.Container[] = [];
  private shown: string[] = [];
  private seedMark!: Phaser.GameObjects.Graphics;
  private seedCounts: Phaser.GameObjects.Text[] = [];
  private tillMark!: Phaser.GameObjects.Graphics;
  private coinText!: Phaser.GameObjects.Text;
  private partnerText!: Phaser.GameObjects.Text;
  private names: Phaser.GameObjects.Text[] = [];
  private leaving = false;

  constructor(
    private speed: number,
    private store: Store,
  ) {
    super('farm');
  }

  private now() {
    return gameNow(Date.now(), this.speed);
  }

  private get active(): PlayerId {
    return this.registry.get('active') ?? 'li';
  }

  private player(id = this.active) {
    return players.find((p) => p.id === id)!;
  }

  preload() {
    for (const [key, url] of Object.entries(farmImages)) {
      if (!this.textures.exists(key)) this.load.image(key, url);
    }
  }

  create() {
    this.leaving = false;
    this.tool = 'hand';
    this.patches = [];
    this.plants = [];
    this.shown = [];
    this.seedCounts = [];
    this.names = [];
    document.body.classList.add('on-farm');
    this.events.once('shutdown', () => {
      document.body.classList.remove('on-farm');
      closePanel();
    });
    // the picture is painted, not pixel art at this size: scale it smoothly
    for (const key of Object.keys(farmImages)) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);

    this.farm = parseFarm(this.store.getItem(farmKey(this.speed)), this.now());
    this.save();

    this.add.image(0, 0, 'farm:farm_base').setOrigin(0);
    PLOTS.forEach((p) => {
      this.patches.push(this.add.image(p.x, p.y, `farm:plot_${String(p.id).padStart(2, '0')}_original`).setOrigin(0));
      this.plants.push(this.add.container(0, 0));
    });
    for (const u of HUD) this.add.image(u.x, u.y, `farm:${u.image.slice(u.image.lastIndexOf('/') + 1, -4)}`).setOrigin(0);
    this.drawOverlays();

    const cam = this.cameras.main;
    cam.setBackgroundColor('#bfe3a0');
    this.fit();
    this.scale.on('resize', this.fit, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.fit, this));
    cam.fadeIn(260, 46, 28, 20);

    this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => this.tap(ptr.worldX, ptr.worldY));
    const refresh = () => this.redraw();
    this.game.events.on('refresh', refresh);
    this.events.once('shutdown', () => this.game.events.off('refresh', refresh));
    this.time.addEvent({ delay: 1000, loop: true, callback: () => this.redraw() });
    this.input.keyboard?.on('keydown-ESC', () => (closePanel() ? undefined : this.back()));
    this.redraw();
  }

  private fit() {
    const { width, height } = this.scale;
    const c = contain(width, height, DESIGN.width, DESIGN.height);
    const cam = this.cameras.main;
    // zoom from the top left corner, and start the picture on a whole screen pixel,
    // or it goes soft at full size
    cam.setOrigin(0, 0).setZoom(c.scale);
    cam.setScroll(-Math.round(c.x) / c.scale, -Math.round(c.y) / c.scale);
  }

  private save() {
    try {
      this.store.setItem(farmKey(this.speed), JSON.stringify(this.farm));
    } catch {
      // no room: the farm still works for this visit
    }
  }

  private wallet(id = this.active) {
    return readWallet(this.store, this.player(id).name);
  }

  private pay(delta: number) {
    writeWallet(this.store, this.player().name, this.wallet() + delta);
    this.game.events.emit('refresh');
  }

  // ---- things drawn over the picture ----

  private drawOverlays() {
    const g = this.add.graphics();
    g.fillStyle(PILL_COLOR, 1);
    for (const [x, y, w, h] of [COIN_NUMBER, GEM_NUMBER]) g.fillRoundedRect(x, y, w, h, 12);
    // the partner's pill gets a coin too, cut from the first pill
    g.fillCircle(GEM_ICON[0] + GEM_ICON[2] / 2, GEM_ICON[1] + GEM_ICON[3] / 2, 27);
    const coin = this.add.image(1121 + GEM_ICON[0] + 6 - COIN_ICON[0], 0, 'farm:ui_currency').setOrigin(0);
    coin.setCrop(COIN_ICON[0] - 1121, COIN_ICON[1], COIN_ICON[2], COIN_ICON[3]);
    const num = (x: number) =>
      this.add.text(x, COIN_NUMBER[1] + 21, '', { fontFamily: 'Pixelify Sans', fontStyle: '700', fontSize: '34px', color: '#4a2e1c' }).setOrigin(0.5);
    this.coinText = num(COIN_NUMBER[0] + COIN_NUMBER[2] / 2);
    this.partnerText = num(GEM_NUMBER[0] + GEM_NUMBER[2] / 2);
    const name = (x: number) =>
      this.add
        .text(x, 90, '', {
          fontFamily: 'ZCOOL KuaiLe', fontSize: '21px', color: '#5a3a1e', backgroundColor: '#fff7e6', padding: { x: 10, y: 2 },
        })
        .setOrigin(0.5, 0);
    this.names = [name(1255), name(1445)];
    // Phaser draws text once: redo it when the web fonts arrive
    Promise.all(['700 34px "Pixelify Sans"', '21px "ZCOOL KuaiLe"'].map((f) => document.fonts.load(f, '噜农场0'))).then(() => {
      if (!this.sys.isActive()) return;
      for (const o of this.children.list) if (o instanceof Phaser.GameObjects.Text) o.updateText();
    });

    this.seedMark = this.add.graphics();
    this.tillMark = this.add.graphics();
    for (const [x, y, w, h] of SEED_SLOTS) {
      this.seedCounts.push(
        this.add
          .text(x + w - 6, y + h - 4, '', { fontFamily: 'Pixelify Sans', fontStyle: '700', fontSize: '24px', color: '#fff7e6', stroke: '#5a3a1e', strokeThickness: 5 })
          .setOrigin(1, 1),
      );
    }

    // back to the valley, on the stone path where the Tiled map puts the link
    const [bx, by, bw, bh] = BACK;
    const back = this.add.graphics();
    back.fillStyle(0x5a3a1e, 0.35).fillRoundedRect(bx + 2, by + 5, bw, bh + 6, 14);
    back.fillStyle(0xd39552, 1).fillRoundedRect(bx, by, bw, bh + 6, 14);
    back.lineStyle(3, 0x5a3a1e, 1).strokeRoundedRect(bx, by, bw, bh + 6, 14);
    this.add
      .text(bx + bw / 2, by + (bh + 6) / 2, t('farm.back'), { fontFamily: 'ZCOOL KuaiLe', fontSize: '24px', color: '#fff7e6', stroke: '#5a3a1e', strokeThickness: 4 })
      .setOrigin(0.5);
  }

  private redraw() {
    if (!this.coinText) return;
    const now = this.now();
    PLOTS.forEach((p, i) => {
      const plot = this.farm.plots[i];
      const original = showsOriginal(plot, now);
      const stage = plot ? stageOf(plot, now) : -1;
      const key = original ? 'original' : plot ? `${plot.crop}:${stage}:${thirsty(plot)}` : 'empty';
      if (this.shown[i] === key) return;
      this.shown[i] = key;
      const id = String(p.id).padStart(2, '0');
      this.patches[i].setTexture(`farm:plot_${id}_${original ? 'original' : 'empty'}`);
      const c = this.plants[i];
      c.removeAll(true);
      if (!plot || original) return;
      this.drawPlant(c, p.polygon, plot.crop, stage as 0 | 1 | 2 | 3, thirsty(plot));
    });
    const other = this.player().partner;
    this.coinText.setText(this.wallet().toLocaleString('en-US'));
    this.partnerText.setText(this.wallet(other).toLocaleString('en-US'));
    this.names[0].setText(this.player().name).setColor('#5a3a1e').setBackgroundColor('#ffd23f');
    this.names[1].setText(this.player(other).name).setColor('#5a3a1e').setBackgroundColor('#fff7e6');

    this.seedMark.clear();
    const at = SEED_ORDER.indexOf(this.seed);
    const [x, y, w, h] = SEED_SLOTS[at];
    this.seedMark.lineStyle(6, 0xffd23f, 1).strokeRoundedRect(x - 3, y - 3, w + 6, h + 6, 12);
    this.seedMark.lineStyle(2, 0x5a3a1e, 1).strokeRoundedRect(x - 7, y - 7, w + 14, h + 14, 14);
    SEED_ORDER.forEach((crop, k) => this.seedCounts[k].setText(this.farm.seeds[crop] ? String(this.farm.seeds[crop]) : ''));

    this.tillMark.clear();
    if (this.tool === 'till') {
      const [tx, ty, tw, th] = BUTTONS.till;
      this.tillMark.lineStyle(6, 0xffd23f, 1).strokeRoundedRect(tx + 10, ty + 4, tw - 16, th - 10, 26);
    }
  }

  // a plant drawn from frames cut out of the original picture
  private drawPlant(c: Phaser.GameObjects.Container, poly: number[][], crop: CropId, stage: 0 | 1 | 2 | 3, dry: boolean) {
    const cx = poly.reduce((a, q) => a + q[0], 0) / 4;
    const base = (poly[2][1] + poly[3][1]) / 2 - 12;
    const top = (poly[0][1] + poly[1][1]) / 2;
    const g = this.add.graphics();
    c.add(g);
    if (stage === 0) {
      // seeds in little mounds, darker once watered
      for (const dx of [-36, 0, 36]) {
        g.fillStyle(dry ? 0x8a5a36 : 0x5e3a22, 1).fillEllipse(cx + dx, base - 14, 30, 13);
        g.fillStyle(0xf3d7a0, 1).fillRect(cx + dx - 3, base - 18, 5, 4);
      }
    } else {
      g.fillStyle(0x5a3a1e, 0.18).fillEllipse(cx, base - 4, 120, 18);
      const frame = this.frameFor(crop, stage);
      if (frame.icon) {
        const n = crop === 'pumpkin' ? 2 : 3;
        for (let k = 0; k < n; k++) {
          const x = cx + (k - (n - 1) / 2) * (crop === 'pumpkin' ? 58 : 44);
          c.add(this.add.image(x, base, frame.key).setOrigin(0.5, 1).setScale(crop === 'pumpkin' ? 0.85 : 0.8));
        }
      } else {
        c.add(this.add.image(cx, base, frame.key).setOrigin(0.5, 1));
      }
    }
    if (dry) {
      // a bubble asking for water
      const bx = cx;
      const by = top - 34;
      const b = this.add.graphics();
      b.fillStyle(0x5a3a1e, 1).fillRoundedRect(bx - 27, by - 25, 54, 48, 14).fillTriangle(bx - 8, by + 20, bx + 8, by + 20, bx, by + 32);
      b.fillStyle(0xfff7e6, 1).fillRoundedRect(bx - 24, by - 22, 48, 42, 12).fillTriangle(bx - 5, by + 18, bx + 5, by + 18, bx, by + 27);
      b.fillStyle(0x58b4e8, 1).fillCircle(bx, by + 4, 9).fillTriangle(bx - 8, by, bx + 8, by, bx, by - 15);
      b.fillStyle(0xd8f1ff, 1).fillCircle(bx - 3, by + 2, 3);
      c.add(b);
      this.tweens.add({ targets: b, y: -5, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
  }

  private frameFor(crop: CropId, stage: 1 | 2 | 3): { key: string; icon?: boolean } {
    if (stage === 1) return { key: 'farm:sprout' };
    if (stage === 2) return { key: crop === 'carrot' ? 'farm:carrot_young' : 'farm:young' };
    if (crop === 'wheat' || crop === 'sunflower' || crop === 'pumpkin') return { key: `farm:icon_${crop}`, icon: true };
    return { key: `farm:${crop}` };
  }

  // ---- taps ----

  private tap(x: number, y: number) {
    if (this.leaving) return;
    if (hit(BACK, x, y)) return this.back();
    for (const [name, r] of Object.entries(BUTTONS)) if (hit(r, x, y)) return this.button(name as keyof typeof BUTTONS);
    const slot = SEED_SLOTS.findIndex((r) => hit(r, x, y));
    if (slot >= 0) return this.pick(SEED_ORDER[slot]);
    if (hit(PREV, x, y)) return this.pick(SEED_ORDER[(SEED_ORDER.indexOf(this.seed) + 5) % 6]);
    if (hit(NEXT, x, y)) return this.pick(SEED_ORDER[(SEED_ORDER.indexOf(this.seed) + 1) % 6]);
    if (hit(MORE, x, y)) return this.panel('seeds');
    if (hit(PLUS, x, y) || hit(GEM_NUMBER, x, y) || hit(GEM_ICON, x, y)) return this.swap();
    const plot = PLOTS.findIndex((p) => inside(p.polygon, x, y));
    if (plot >= 0) this.tapPlot(plot);
  }

  private pick(crop: CropId) {
    play('pick');
    this.seed = crop;
    this.tool = 'hand';
    const n = this.farm.seeds[crop] ?? 0;
    showToast(n ? t('farm.picked', { crop: cropLabel(crop), n }) : t('farm.noSeedBuy', { crop: cropLabel(crop) }));
    this.redraw();
  }

  private swap() {
    play('pick');
    this.registry.set('active', this.player().partner);
    showToast(t('farm.payer', { name: this.player().name }));
    this.redraw();
  }

  private button(name: keyof typeof BUTTONS) {
    if (name === 'harvest') return this.everyPlot(harvest, 'farm.nothingRipe');
    if (name === 'water') return this.everyPlot(water, 'farm.nothingDry');
    if (name === 'till') {
      play('tap');
      this.tool = this.tool === 'till' ? 'hand' : 'till';
      showToast(t(this.tool === 'till' ? 'farm.tillOn' : 'farm.tillOff'));
      return this.redraw();
    }
    this.panel(name);
  }

  // the big buttons work on the whole farm at once
  private everyPlot(act: (s: FarmSave, i: number, now: number) => [FarmSave, Result], none: 'farm.nothingRipe' | 'farm.nothingDry') {
    const now = this.now();
    let done = 0;
    PLOTS.forEach((_, i) => {
      const [next, r] = act(this.farm, i, now);
      if (r.ok) {
        this.farm = next;
        done++;
        this.cheer(i, r);
      }
    });
    if (!done) {
      play('no');
      showToast(t(none));
      return;
    }
    this.save();
    this.redraw();
  }

  private tapPlot(i: number) {
    const now = this.now();
    if (this.tool === 'till') {
      const [next, r] = clear(this.farm, i);
      if (!r.ok) return showToast(t('farm.alreadyEmpty'));
      this.farm = next;
      play('tap');
      showToast(t('farm.cleared'));
      this.tool = 'hand';
      this.shown[i] = '';
      this.save();
      return this.redraw();
    }
    const [next, r] = tapPlot(this.farm, i, this.seed, now);
    if (!r.ok) {
      play('no');
      if (r.why === 'noSeed') {
        showToast(t('farm.noSeedBuy', { crop: cropLabel(r.crop!) }));
        return this.panel('shop');
      }
      if (r.why === 'notRipe') {
        const plot = this.farm.plots[i]!;
        return showToast(t('farm.growing', { crop: cropLabel(plot.crop), left: duration(msToRipe(plot, now) / this.speed) }));
      }
      return;
    }
    this.farm = next;
    this.cheer(i, r);
    this.save();
    this.redraw();
  }

  private cheer(i: number, r: Result) {
    if (!r.ok) return;
    const poly = PLOTS[i].polygon;
    const x = poly.reduce((a, q) => a + q[0], 0) / 4;
    const y = poly[0][1] - 10;
    let msg = '';
    if (r.kind === 'planted') {
      play('plant');
      msg = t('farm.plantedFloat', { crop: cropLabel(r.crop) });
    }
    if (r.kind === 'watered') {
      play('tap');
      msg = t('farm.wateredFloat');
      this.splash(x, poly[2][1] - 30);
    }
    if (r.kind === 'harvested') {
      play('harvest');
      msg = t('farm.harvestFloat', { crop: cropLabel(r.crop), n: r.count });
    }
    const label = this.add
      .text(x, y, msg, { fontFamily: 'ZCOOL KuaiLe', fontSize: '30px', color: '#fff7e6', stroke: '#5a3a1e', strokeThickness: 6 })
      .setOrigin(0.5);
    this.tweens.add({ targets: label, y: y - 50, alpha: 0, duration: 1100, ease: 'Cubic.out', onComplete: () => label.destroy() });
  }

  private splash(x: number, y: number) {
    for (let k = 0; k < 9; k++) {
      const d = this.add.circle(x + (k - 4) * 14, y - 70 - (k % 3) * 12, 5, 0x6cc4f0);
      this.tweens.add({ targets: d, y: y - (k % 2) * 10, alpha: 0.2, duration: 380 + k * 30, ease: 'Quad.in', onComplete: () => d.destroy() });
    }
  }

  // ---- panels ----

  private panel(name: string) {
    play('tap');
    const ui: FarmUi = {
      farm: () => this.farm,
      seed: () => this.seed,
      payer: () => this.player(),
      wallet: () => this.wallet(),
      muted: isMuted,
      pick: (crop) => {
        closePanel();
        this.pick(crop);
      },
      buy: (crop, n) => {
        const done = buySeeds(this.farm, crop, n, this.wallet());
        if (!done) {
          play('no');
          showToast(t('farm.tooPoor', { name: this.player().name }));
          return false;
        }
        this.farm = done[0];
        this.pay(-done[1]);
        play('pick');
        showToast(t('farm.bought', { crop: cropLabel(crop), n }));
        this.afterChange();
        return true;
      },
      sell: (crop, n) => {
        const done = sell(this.farm, crop, n);
        if (!done) return false;
        this.farm = done[0];
        this.pay(done[1]);
        play('harvest');
        showToast(t('farm.sold', { crop: cropLabel(crop), n, coins: done[1], name: this.player().name }));
        this.afterChange();
        return true;
      },
      claim: (id) => {
        const done = claim(this.farm, id);
        if (!done) return false;
        this.farm = done[0];
        this.pay(done[1]);
        play('harvest');
        showToast(t('farm.reward', { coins: done[1], name: this.player().name }));
        this.afterChange();
        return true;
      },
      swap: () => this.swap(),
      toggleSound: () => toggleMute(),
      back: () => this.back(),
    };
    openPanel(name, ui);
  }

  private afterChange() {
    this.save();
    this.redraw();
  }

  private back() {
    if (this.leaving) return;
    this.leaving = true;
    closePanel();
    play('door');
    this.cameras.main.fadeOut(260, 46, 28, 20);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('valley', { entry: 'farm' }));
  }
}

export function duration(ms: number): string {
  const mins = Math.max(1, Math.ceil(ms / 60_000));
  if (mins < 60) return t('minutes', { m: mins });
  return t('hours', { h: Math.floor(mins / 60), m: mins % 60 });
}
