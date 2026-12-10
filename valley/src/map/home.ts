import type { Home } from '../logic/home';
import type { ValleyMap } from './tmx';

const fits = (home: Home) => (thing: { props: Record<string, string> }) =>
  !thing.props.home || thing.props.home.split(',').includes(home);

// tent / cottage / house share the same Tiled files, tagged by `home`
export function forHome(map: ValleyMap, home: Home): ValleyMap {
  return {
    ...map,
    decor: map.decor.filter(fits(home)),
    objects: map.objects.filter(fits(home)),
    areas: map.areas.filter(fits(home)),
  };
}
