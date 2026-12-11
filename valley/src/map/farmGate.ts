import type { Area } from './tmx';

// The way into Lulu Farm, by the east side of the shared field. Kept out of the
// Tiled map so the map stays as Kristie drew it.
export const FARM_GATE: Area[] = [
  { name: 'to_farm', type: 'farm_gate', x: 644, y: 112, width: 14, height: 84, props: {} },
  { name: 'from_farm', type: 'spawn', x: 620, y: 206, width: 0, height: 0, props: {} },
];
