import tmx from '../../../maps/lulu_home/lulu_home.tmx?raw';
import groundTsx from '../../../maps/lulu_home/lulu_ground.tsx?raw';
import objectsTsx from '../../../maps/lulu_home/lulu_objects.tsx?raw';
import groundPng from '../../../maps/lulu_home/lulu_ground.png';
import { parseMap } from './tmx';

// Read straight from the Tiled files so edits in Tiled show up without an export step.
export const homeMap = parseMap(tmx, {
  'lulu_ground.tsx': groundTsx,
  'lulu_objects.tsx': objectsTsx,
});

export const groundImage = groundPng;

const files = import.meta.glob<string>('../../../maps/lulu_home/objects/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

// Keyed the way the tileset names them, e.g. "objects/house_home.png".
export const objectImages = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.slice(path.indexOf('objects/')), url]),
);
