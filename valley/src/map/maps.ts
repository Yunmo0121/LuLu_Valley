import home from '../../../maps/lulu_home/lulu_home.tmx?raw';
import floor1 from '../../../maps/lulu_home/house_1f.tmx?raw';
import floor2 from '../../../maps/lulu_home/house_2f.tmx?raw';
import tent from '../../../maps/lulu_home/tent.tmx?raw';
import groundTsx from '../../../maps/lulu_home/lulu_ground.tsx?raw';
import objectsTsx from '../../../maps/lulu_home/lulu_objects.tsx?raw';
import roomTsx from '../../../maps/lulu_home/room.tsx?raw';
import { parseMap } from './tmx';

// Read straight from the Tiled files so edits in Tiled show up without an export step.
const tilesets = {
  'lulu_ground.tsx': groundTsx,
  'lulu_objects.tsx': objectsTsx,
  'room.tsx': roomTsx,
};

export const homeMap = parseMap(home, tilesets);

export const rooms = {
  tent: parseMap(tent, tilesets),
  '1f': parseMap(floor1, tilesets),
  '2f': parseMap(floor2, tilesets),
};

export type Floor = keyof typeof rooms;

const files = import.meta.glob<string>('../../../maps/lulu_home/objects/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

// Keyed the way the tileset names them, e.g. "objects/house_home.png".
export const objectImages = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.slice(path.indexOf('objects/')), url]),
);
