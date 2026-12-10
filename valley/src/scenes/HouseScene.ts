import type { Store } from '../logic/storage';
import { paintRoom } from '../look/room';
import type { Look } from '../look/types';
import { forHome } from '../map/home';
import { rooms, type Floor } from '../map/maps';
import type { Area } from '../map/tmx';
import { addIndoor } from './ambient';
import { addRoomLight } from './light';
import { WalkScene } from './WalkScene';

const NO_SHADOW = ['stairs', 'fireplace', 'bookcase', 'hamper', 'wardrobe', 'bed', 'nightstand', 'plant', 'crate', 'lantern'];

export class HouseScene extends WalkScene {
  private floor: Floor = '1f';
  private from = 'outside';

  constructor(...args: [number, Store, Look]) {
    super('house', ...args);
  }

  init(data: { floor: Floor; from: string }) {
    this.floor = data.floor;
    this.from = data.from;
  }

  create() {
    this.map = forHome(rooms[this.floor], this.home);
    const painted = this.map.ground.length > 0;
    if (painted) this.paint(`room-${this.floor}`, () => paintRoom(this.map, this.look));
    const spawn = this.map.areas.find((a) => a.type === 'spawn' && a.props.from === this.from)!;
    this.startWorld(this.spot(spawn.name), NO_SHADOW);
    addIndoor(this, this.map);
    addRoomLight(this, this.map);

    const cam = this.cameras.main;
    cam.setBackgroundColor(this.map.background ?? '#3a2418');
    // Rooms painted from tiles get a soft vignette; a room drawn as one picture already has its own light.
    if (painted) cam.postFX.addVignette(0.5, 0.5, 0.85, this.look.indoorVignette);
    // Snapping to whole game pixels would shift art that sits on quarter pixels, such as the
    // occluders cut from a room picture, away from the picture underneath.
    cam.setZoom(this.zoom).setRoundPixels(this.map.scale === 1);
    cam.centerOn((this.map.width * this.map.tileWidth) / 2, (this.map.height * this.map.tileHeight) / 2);
  }

  protected onArea(area: Area) {
    if (area.type === 'exit') this.leave('valley', { entry: 'door' });
    if (area.type === 'stairs') this.leave('house', { floor: area.props.to, from: this.floor });
  }
}
