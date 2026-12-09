export interface Look {
  grass: string[];
  flowers: string[];
  water: string[];
  sand: string[];
  soil: string[];
  path: string[];
  rock: string[];
  sky: string[];
  mountains: string[];
  treeline: string[];
  shadow: string;
  objects: Grade;
  vignette: number;
}

export interface Grade {
  saturation: number;
  brightness: number;
  warmth: number;
}
