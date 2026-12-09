import type { Home } from './home';

export type PlayerId = 'li' | 'ye';

export interface Player {
  id: PlayerId;
  name: string;
  // Each player grows the other's favourite food; the harvest goes to the partner.
  crop: string;
  partner: PlayerId;
}

export interface Crop {
  growHours: number;
  regrowHours?: number;
}

export interface Plot {
  crop: string;
  plantedAt: number;
  regrowFrom?: number;
}

export interface FarmState {
  home: Home;
  plots: Record<string, Plot>;
  bag: Record<PlayerId, Record<string, number>>;
}
