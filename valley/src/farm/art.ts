// The Farm picture and where things sit on it, in its own 1671×941 pixels.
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

type Rect = [number, number, number, number];
type UiName = keyof typeof manifest.ui;
// the buttons are painted into the background; the manifest gives their boxes
const ui = (name: UiName): Rect => {
  const u = manifest.ui[name];
  return [u.x, u.y, u.right - u.x, u.bottom - u.y];
};

export const BUTTONS = {
  seeds: ui('seeds'),
  bag: ui('bag'),
  tasks: ui('tasks'),
  shop: ui('shop'),
  settings: ui('settings'),
  harvest: ui('harvest'),
  till: ui('till'),
  water: ui('water'),
};

// the seed bar's six buttons, found by matching the seed_*.png slices against the picture
export const SEED_SLOTS: Rect[] = [527, 628, 729, 831, 932, 1034].map((x) => [x, 810, 85, 85] as Rect);
export const SEED_ORDER: CropId[] = ['carrot', 'greens', 'strawberry', 'wheat', 'sunflower', 'pumpkin'];
export const PREV: Rect = [440, 815, 70, 75];
export const MORE: Rect = [1130, 815, 44, 75];
export const NEXT: Rect = [1174, 815, 62, 75];

// the two money pills at the top: the painted numbers are only a sample, so they get
// covered and redrawn; the second pill shows the partner's coins instead of gems
export const PILL_COLOR = 0xfde7c6;
export const COIN_NUMBER: Rect = [1210, 29, 100, 42];
export const GEM_NUMBER: Rect = [1414, 29, 72, 42];
export const COIN_ICON: Rect = [1160, 28, 44, 42];
export const GEM_ICON: Rect = [1356, 26, 50, 46];
export const PLUS: Rect = [1490, 22, 50, 56];

// back to the valley, on the stepping stones below the field
export const BACK: Rect = [735, 752, 170, 34];
