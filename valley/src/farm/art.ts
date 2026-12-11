// The Lulu Farm picture and where things sit on it, in its own 1672×941 pixels.
import manifest from '../../../maps/farm/farm_manifest.json';
import type { CropId } from './logic';

const urls = import.meta.glob<string>(['../../../maps/farm/assets/*.png', '../../../maps/farm/crops/*.png'], {
  eager: true,
  query: '?url',
  import: 'default',
});

// texture key (file name without .png) → url
export const farmImages: Record<string, string> = Object.fromEntries(
  Object.entries(urls).map(([path, url]) => [`farm:${path.slice(path.lastIndexOf('/') + 1, -4)}`, url]),
);
export const iconUrl = (crop: CropId) => farmImages[`farm:icon_${crop}`];

export const DESIGN = { width: manifest.width, height: manifest.height };
export const PLOTS = manifest.plots;
// drawn over the picture in the same order as the Tiled map
export const HUD = manifest.ui;

type Rect = [number, number, number, number];
const hud = (name: string) => {
  const u = HUD.find((h) => h.name === name)!;
  return [u.x, u.y, u.width, u.height] as Rect;
};

// the HUD's buttons, from the Tiled map's "HUD hit areas"
export const BUTTONS = {
  seeds: hud('seeds'),
  bag: hud('bag'),
  tasks: hud('tasks'),
  shop: hud('shop'),
  settings: hud('settings'),
  harvest: hud('harvest'),
  till: hud('till'),
  water: hud('water'),
};

// the seed bar, split into its buttons by looking at the picture
export const SEED_SLOTS: Rect[] = [
  [528, 808, 89, 83], [632, 808, 88, 83], [735, 808, 86, 83],
  [833, 808, 89, 83], [934, 808, 89, 83], [1038, 808, 85, 83],
];
export const SEED_ORDER: CropId[] = ['carrot', 'greens', 'strawberry', 'wheat', 'sunflower', 'pumpkin'];
export const PREV: Rect = [446, 815, 60, 70];
export const MORE: Rect = [1134, 815, 40, 70];
export const NEXT: Rect = [1174, 815, 60, 70];

// the two money pills at the top: the painted numbers are only a sample, so they get
// covered and redrawn; the second pill shows the partner's coins instead of gems
export const PILL_COLOR = 0xfcedd2;
export const COIN_NUMBER: Rect = [1196, 27, 118, 42];
export const GEM_NUMBER: Rect = [1410, 27, 80, 42];
export const COIN_ICON: Rect = [1146, 22, 42, 46];
export const GEM_ICON: Rect = [1352, 20, 54, 52];
export const PLUS: Rect = [1490, 16, 52, 58];

// Tiled "Scene links": return_to_valley
export const BACK: Rect = [781, 756, 163, 34];
