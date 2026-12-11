import type { Area } from './tmx';

// The way into Lulu Farm, by the east side of the shared field. Kept out of the
// Tiled map so the map stays as Kristie drew it.
export const FARM_GATE: Area[] = [
  { name: 'to_farm', type: 'farm_gate', x: 724, y: 118, width: 16, height: 60, props: {} },
  { name: 'from_farm', type: 'spawn', x: 706, y: 146, width: 0, height: 0, props: {} },
];
