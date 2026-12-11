import type { Home } from '../logic/home';
import { FARM_GATE } from './farmGate';
import { GROUND_AREAS, TREE_AREAS } from './ground';
import { forHome } from './home';
import { valleyMap } from './maps';
import { DUCKS_AT, POND_AREAS } from './pond';
import { ENTRANCE_AREAS } from './entrances';
import { RESTAURANT_AREAS } from './restaurant';
import type { ValleyMap } from './tmx';
import { SHOP_AREAS } from './wheatShop';
import { WINDMILL_AREAS } from './windmill';

// The valley as the game walks it: the Tiled map plus the shapes of the painted things.
export function buildValley(home: Home): ValleyMap {
  const map = forHome(valleyMap, home);
  return {
    ...map,
    areas: [
      ...map.areas.map((a) => (a.type === 'ducks' ? { ...a, ...DUCKS_AT } : a)),
      ...FARM_GATE, ...SHOP_AREAS, ...WINDMILL_AREAS, ...TREE_AREAS, ...GROUND_AREAS, ...RESTAURANT_AREAS, ...POND_AREAS, ...ENTRANCE_AREAS,
    ],
  };
}
