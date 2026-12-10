import type { Home } from '../logic/home';
import type { ValleyMap } from './tmx';

const fits = (home: Home) => (thing: { props: Record<string, string> }) =>
  !thing.props.home || thing.props.home.split(',').includes(home);

// The tent, the cottage and the two-storey house all live in the same Tiled
// files, each piece tagged with the homes it belongs to; this keeps the ones
// for the home the capybaras have now.
export function forHome(map: ValleyMap, home: Home): ValleyMap {
  return {
    ...map,
    decor: map.decor.filter(fits(home)),
    objects: map.objects.filter(fits(home)),
    areas: map.areas.filter(fits(home)),
  };
}
