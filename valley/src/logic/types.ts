export type PlayerId = 'li' | 'ye';

export interface Player {
  id: PlayerId;
  name: string;
  crop: string;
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
  plots: Record<string, Plot>;
  bag: Record<PlayerId, Record<string, number>>;
}
