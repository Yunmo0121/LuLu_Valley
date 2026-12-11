import valley from '../../../maps/valley/valley.tmx?raw';
import floor1 from '../../../maps/lulu_home/house_1f.tmx?raw';
import floor2 from '../../../maps/lulu_home/house_2f.tmx?raw';
import luHome from '../../../maps/luhome/LuHome.tmx?raw';
import wheatShopTmx from '../../../maps/wheat_shop/WheatShop.tmx?raw';
import windmill1F from '../../../maps/windmill/Windmill1F.tmx?raw';
import windmill2F from '../../../maps/windmill/Windmill2F.tmx?raw';
import objectsTsx from '../../../maps/lulu_home/lulu_objects.tsx?raw';
import roomTsx from '../../../maps/lulu_home/room.tsx?raw';
import { parseMap } from './tmx';

const assetTsx = import.meta.glob<string>(['../../../maps/valley/assets/*.tsx', '../../../maps/luhome/assets/*.tsx'], {
  eager: true,
  query: '?raw',
  import: 'default',
});

// read the Tiled files directly, no export step
const tilesets: Record<string, string> = {
  'lulu_objects.tsx': objectsTsx,
  '../lulu_home/lulu_objects.tsx': objectsTsx,
  'room.tsx': roomTsx,
  ...Object.fromEntries(Object.entries(assetTsx).map(([path, text]) => [path.slice(path.indexOf('assets/')), text])),
};

export const valleyMap = parseMap(valley, tilesets);

export const rooms = {
  tent: parseMap(luHome, tilesets),
  '1f': parseMap(floor1, tilesets),
  '2f': parseMap(floor2, tilesets),
};

export type Floor = keyof typeof rooms;

// inside Xiaomai's general store
export const wheatShop = parseMap(wheatShopTmx, tilesets);

// the windmill house: tool room downstairs, storage upstairs
export const windmillFloors = { '1f': parseMap(windmill1F, tilesets), '2f': parseMap(windmill2F, tilesets) };

const url = (files: Record<string, string>, cut: (path: string) => string) =>
  Object.fromEntries(Object.entries(files).map(([path, u]) => [cut(path), u]));

// keyed the way the tilesets name them
export const images = {
  ...url(import.meta.glob<string>('../../../maps/lulu_home/objects/*.png', { eager: true, query: '?url', import: 'default' }), (p) =>
    p.slice(p.indexOf('objects/')),
  ),
  ...url(
    import.meta.glob<string>(
      [
        '../../../maps/valley/assets/*.png',
        '../../../maps/luhome/assets/*.png',
        '../../../maps/wheat_shop/sprites/exterior/wheat_shop_exterior.png',
        '../../../maps/wheat_shop/sprites/interior/wheat_shop_interior_composite.png',
        '../../../maps/pond/pond_base.png',
        '../../../maps/pond/sprites/fish/fish_*.png',
        '../../../maps/windmill/sprites/windmill_exterior.png',
        '../../../maps/windmill/sprites/toolroom_interior.png',
        '../../../maps/windmill/sprites/storage_interior.png',
        '../../../maps/trees/*.png',
        '../../../maps/river/river_valley.png',
        '../../../maps/kitchen/restaurant_valley.png',
        '../../../maps/river/rail_*.png',
      ],
      { eager: true, query: '?url', import: 'default' },
    ),
    (p) => p.slice(p.lastIndexOf('/') + 1),
  ),
};

// the windmill pack's props, kept apart: some share names with the valley's
export const windmillProps = url(
  import.meta.glob<string>('../../../maps/windmill/sprites/*.png', { eager: true, query: '?url', import: 'default' }),
  (p) => `windmill/${p.slice(p.lastIndexOf('/') + 1)}`,
);

// road pieces, scaled for the valley by make_roads.py
export const roadPieces = url(
  import.meta.glob<string>('../../../maps/roads/valley/*.png', { eager: true, query: '?url', import: 'default' }),
  (p) => `road/${p.slice(p.lastIndexOf('/') + 1)}`,
);

// bobber idle, ripple, bite and splash, 112×96 each
export { default as bobberSheet } from '../../../maps/pond/animations/fishing_feedback.png?url';
