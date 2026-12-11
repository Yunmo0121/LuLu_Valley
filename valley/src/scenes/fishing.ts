import Phaser from 'phaser';
import { showToast } from '../hud';
import { cropName, t } from '../i18n/t';
import { bobberSheet } from '../map/maps';
import { FISHING, POND, pickFish, type FishId } from '../map/pond';
import { play } from '../sound';

type State = 'off' | 'wait' | 'bite' | 'reel';
const FRAME = { idle: 0, ripple: 1, bite: 2, splash: 3 };
// from fishing_feedback.json
const IDLE_MS = 450;
const BITE_WINDOW = 1400;

export function loadBobber(scene: Phaser.Scene) {
  if (!scene.textures.exists('pond:bobber')) scene.load.spritesheet('pond:bobber', bobberSheet, { frameWidth: 112, frameHeight: 96 });
}

// Fishing off the dock with the rod that's painted leaning on it: cast, wait, strike
// when the bobber bites, reel in. The line and bobber are drawn here; the painting
// keeps only the rod.
export class Fishing {
  state: State = 'off';
  private line: Phaser.GameObjects.Graphics;
  private bobber: Phaser.GameObjects.Sprite;
  private timers: Phaser.Time.TimerEvent[] = [];
  private bob = 0;

  constructor(
    private scene: Phaser.Scene,
    private caught: (fish: FishId) => void,
    catchAt: () => { x: number; y: number },
  ) {
    this.catchAt = catchAt;
    this.line = scene.add.graphics().setDepth(FISHING.bobber.y + 0.2);
    this.bobber = scene.add
      .sprite(FISHING.bobber.x, FISHING.bobber.y, 'pond:bobber', 0)
      .setScale(POND.scale)
      .setDepth(FISHING.bobber.y + 0.1)
      .setVisible(false);
    scene.events.once('shutdown', () => this.clear());
  }

  private catchAt: () => { x: number; y: number };

  get busy() {
    return this.state !== 'off';
  }

  cast() {
    if (this.busy) return;
    play('tap');
    this.state = 'wait';
    this.show(FRAME.splash);
    this.later(250, () => this.idle());
    this.later(Phaser.Math.Between(2500, 6500), () => this.bite());
  }

  // a tap, E or space while the line is out
  strike() {
    if (this.state === 'bite') return this.land();
    if (this.state === 'wait') {
      play('no');
      showToast(t('fish.tooSoon'));
      this.stop();
    }
  }

  stop() {
    this.clear();
    this.state = 'off';
  }

  private idle() {
    this.bob = 0;
    this.show(FRAME.idle);
    this.timers.push(
      this.scene.time.addEvent({ delay: IDLE_MS, loop: true, callback: () => this.show((this.bob = 1 - this.bob)) }),
    );
  }

  private bite() {
    if (this.state !== 'wait') return;
    this.clear(false);
    this.state = 'bite';
    this.show(FRAME.bite);
    play('pick');
    showToast(t('fish.bite'));
    this.later(BITE_WINDOW, () => {
      if (this.state !== 'bite') return;
      showToast(t('fish.gotAway'));
      this.stop();
    });
  }

  private land() {
    this.clear(false);
    this.state = 'reel';
    this.show(FRAME.splash);
    play('harvest');
    const fish = pickFish(Math.random());
    const to = this.catchAt();
    const jump = this.scene.add
      .image(FISHING.bobber.x, FISHING.bobber.y - 4, `${fish}.png`)
      .setScale(POND.scale * 0.9)
      .setDepth(to.y + 5);
    // an arc from the water to the dock
    const from = { x: jump.x, y: jump.y };
    this.scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 650,
      ease: 'Sine.inOut',
      onUpdate: (tw) => {
        const k = tw.getValue() ?? 0;
        jump.setPosition(from.x + (to.x - from.x) * k, from.y + (to.y - 22 - from.y) * k - Math.sin(k * Math.PI) * 18);
        jump.setFlipX(to.x > from.x).setAngle(Math.sin(k * Math.PI * 3) * 15);
      },
      onComplete: () => {
        this.scene.tweens.add({ targets: jump, alpha: 0, y: jump.y - 6, delay: 500, duration: 300, onComplete: () => jump.destroy() });
        this.caught(fish);
        showToast(t('fish.caught', { fish: cropName(fish) }));
        this.stop();
      },
    });
    this.later(250, () => this.bobber.setVisible(false));
  }

  private show(frame: number) {
    this.bobber.setFrame(frame).setVisible(true);
    const tip = FISHING.rodTip;
    const end = { x: FISHING.bobber.x, y: FISHING.bobber.y - 3 };
    // a little slack in the line
    const mid = { x: (tip.x + end.x) / 2 - 2, y: (tip.y + end.y) / 2 + 4 };
    this.line.clear().lineStyle(0.6, 0xf4efe2, 0.95);
    const curve = new Phaser.Curves.QuadraticBezier(
      new Phaser.Math.Vector2(tip.x, tip.y),
      new Phaser.Math.Vector2(mid.x, mid.y),
      new Phaser.Math.Vector2(end.x, end.y),
    );
    curve.draw(this.line, 16);
  }

  private later(ms: number, fn: () => void) {
    this.timers.push(this.scene.time.delayedCall(ms, fn));
  }

  private clear(all = true) {
    for (const tm of this.timers) tm.remove();
    this.timers = [];
    if (!all) return;
    this.line.clear();
    this.bobber.setVisible(false);
  }
}
