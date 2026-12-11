import type { Home } from './home';

export type PlayerId = 'li' | 'ye';

export interface Player {
  id: PlayerId;
  name: string;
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
  // 2 once the plots moved to the second valley
  layout?: number;
  home: Home;
  plots: Record<string, Plot>;
  bag: Record<PlayerId, Record<string, number>>;
}
