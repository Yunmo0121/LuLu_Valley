import Phaser from 'phaser';
import { t } from '../i18n/t';
import { hourOf, phaseAt } from '../logic/daylight';
import { LAKE, paintLake, skyLight } from '../look/lake';
import { lakePalette, type LakePalette, type Rgb } from '../look/lakePalette';
import { POSES, sprites } from '../sprites';
import { makeGlow } from './light';

const hex = (c: Rgb) => (c[0] << 16) | (c[1] << 8) | c[2];
const CLOUDS = [
  [28, 40, 120], [34, 90, 60], [58, 260, 150], [64, 300, 80], [90, 20, 90], [46, 380, 70],
];

// The two capybaras sitting on the dock at the lake, the picture the game opens on.
// The colours follow the real time of day; a click or key goes on into the valley.
export class TitleScene extends Phaser.Scene {
  private palette!: LakePalette;
  private painted = -1;
  private clouds: Phaser.GameObjects.Rectangle[] = [];
  private night: Phaser.GameObjects.GameObject[] = [];
  private capys: Phaser.GameObjects.Image[] = [];
  private glitter: Phaser.GameObjects.Rectangle[] = [];
  private lamp?: Phaser.GameObjects.Image;

  constructor() {
    super('title');
  }

  preload() {
    for (const id of ['li', 'ye'] as const) {
      for (const key of [POSES[id].back, POSES[id].side]) if (!this.textures.exists(key)) this.load.image(key, sprites[key]);
    }
  }

  private get hour(): number {
    return this.registry.get('hour') ?? hourOf(new Date());
  }

  create() {
    document.body.classList.add('on-title');
    makeGlow(this);
    this.makeHeart();
    if (!this.textures.exists('lake')) this.textures.createCanvas('lake', LAKE.width, LAKE.height);
    this.add.image(0, 0, 'lake').setOrigin(0);
    this.repaint();

    this.clouds = CLOUDS.map(([y, x, len]) => this.add.rectangle(x, y, len, 1).setOrigin(0));
    this.addGlints();
    this.addNight();
    this.addCapys();
    this.painted = -1;
    this.repaint();

    this.fit();
    this.scale.on('resize', this.fit, this);
    this.time.addEvent({ delay: 30_000, loop: true, callback: () => this.repaint() });
    this.cameras.main.fadeIn(500, 46, 28, 20);

    const start = () => this.start();
    this.input.once('pointerdown', start);
    this.input.keyboard!.once('keydown', start);
    const card = document.getElementById('titleCard')!;
    card.innerHTML = `<h1>${t('title')}</h1><p class="sub">${t('subtitle')}</p><p class="go">${t('start')}</p>`;
    card.onclick = start;
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.fit, this);
      document.body.classList.remove('on-title');
    });
  }

  // Fill the window at a whole-number zoom, cropping the edges rather than blurring pixels.
  private fit() {
    const cam = this.cameras.main;
    const zoom = Math.max(1, Math.ceil(Math.max(this.scale.width / LAKE.width, this.scale.height / LAKE.height)));
    cam.setZoom(zoom).setRoundPixels(true);
    // Crop from the right and from the sky, so the dock, the capybaras and the reeds stay in view.
    const viewW = this.scale.width / zoom;
    const viewH = this.scale.height / zoom;
    cam.centerOn(Math.min(LAKE.width / 2 + 40, LAKE.width - viewW / 2), LAKE.height - viewH / 2);
  }

  private repaint() {
    const minute = Math.floor(this.hour * 60);
    if (minute === this.painted) return;
    this.painted = minute;
    this.palette = lakePalette(this.hour);
    const tex = this.textures.get('lake') as Phaser.Textures.CanvasTexture;
    tex.context.putImageData(new ImageData(paintLake(this.palette, this.hour), LAKE.width, LAKE.height), 0, 0);
    tex.refresh();
    for (const c of this.clouds) c.setFillStyle(hex(this.palette.cloud), 0.9);
    for (const c of this.capys) c.setTint(hex(this.palette.capy));
    for (const n of this.night) (n as Phaser.GameObjects.Image).setVisible(this.palette.night > 0.4);
    // The dock lamp is lit from dusk on.
    this.lamp?.setVisible(this.palette.night > 0.4 || phaseAt(this.hour) === 'dusk');
  }

  update(time: number, delta: number) {
    for (const c of this.clouds) {
      c.x += delta * 0.002;
      if (c.x > LAKE.width) c.x = -c.width;
    }
    // A little up-and-down every second or so, out of step between the two.
    this.capys.forEach((c, i) => (c.y = LAKE.dockY + 3 - (Math.sin(time / 700 + i * 1.7) > 0.6 ? 1 : 0)));
    const sun = skyLight(this.hour);
    for (const g of this.glitter) if (Math.random() < 0.06) g.setPosition(sun.x + Phaser.Math.Between(-10, 10), g.y).setAlpha(Math.random());
  }

  private addGlints() {
    const sun = skyLight(this.hour);
    for (let y = LAKE.horizon + 2; y < LAKE.height; y += 2) {
      this.glitter.push(this.add.rectangle(sun.x, y, Phaser.Math.Between(2, 8), 1, hex(this.palette.sun), 0.7).setOrigin(0));
    }
    for (let i = 0; i < 40; i++) {
      const g = this.add.rectangle(0, 0, Phaser.Math.Between(2, 6), 1, hex(this.palette.spark)).setOrigin(0).setAlpha(0);
      const twinkle = () => {
        g.setPosition(Phaser.Math.Between(0, LAKE.width), Phaser.Math.Between(LAKE.horizon + 3, LAKE.height));
        this.tweens.add({ targets: g, alpha: 0.8, duration: 700, yoyo: true, delay: Phaser.Math.Between(0, 3000), onComplete: twinkle });
      };
      twinkle();
    }
  }

  private addNight() {
    const { lamp } = LAKE;
    const glow = this.add
      .image(lamp.x, lamp.y, 'glow')
      .setDisplaySize(60, 60)
      .setTint(0xffc66b)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.6);
    this.tweens.add({ targets: glow, alpha: 0.45, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.lamp = glow;
    for (let i = 0; i < 14; i++) {
      const f = this.add
        .image(Phaser.Math.Between(10, 200), Phaser.Math.Between(200, 255), 'glow')
        .setDisplaySize(4, 4)
        .setTint(0xe8ff9a)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: f,
        x: f.x + Phaser.Math.Between(-20, 20),
        y: f.y + Phaser.Math.Between(-14, 6),
        alpha: { from: 0.2, to: 1 },
        duration: Phaser.Math.Between(2000, 4000),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.night.push(f);
    }
  }

  // Seen from behind. Now and then one turns to look at the other, and a small heart floats up.
  private addCapys() {
    const ids = ['li', 'ye'] as const;
    this.capys = ids.map((id, i) =>
      this.add.image(LAKE.seats[i], LAKE.dockY + 3, POSES[id].back).setOrigin(0.5, 1).setScale(0.5).setTint(hex(this.palette.capy)),
    );
    this.time.addEvent({
      delay: 5200,
      loop: true,
      callback: () => {
        const i = Phaser.Math.Between(0, 1);
        const id = ids[i];
        const c = this.capys[i];
        // The side art looks left, so the one on the left is mirrored to face the other.
        c.setTexture(POSES[id].side).setFlipX(i === 0);
        this.heart((this.capys[0].x + this.capys[1].x) / 2, LAKE.dockY - 34);
        this.time.delayedCall(1600, () => c.setTexture(POSES[id].back).setFlipX(false));
      },
    });
  }

  private heart(x: number, y: number) {
    const h = this.add.image(x, y, 'heart').setAlpha(0);
    this.tweens.add({ targets: h, y: y - 10, alpha: { from: 1, to: 0 }, duration: 1400, ease: 'Sine.easeOut', onComplete: () => h.destroy() });
  }

  private makeHeart() {
    if (this.textures.exists('heart')) return;
    const g = this.add.graphics().fillStyle(0xff8fa3);
    for (const [x, y, w] of [[1, 0, 2], [4, 0, 2], [0, 1, 7], [0, 2, 7], [1, 3, 5], [2, 4, 3], [3, 5, 1]]) g.fillRect(x, y, w, 1);
    g.generateTexture('heart', 7, 6);
    g.destroy();
  }

  private start() {
    if (this.cameras.main.fadeEffect.isRunning) return;
    this.cameras.main.fadeOut(400, 46, 28, 20);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('valley'));
  }
}
