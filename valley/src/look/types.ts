export interface Look {
  grass: string[];
  flowers: string[];
  water: string[];
  sand: string[];
  soil: string[];
  path: string[];
  cliff: string[];
  lake: string;
  shadow: string;
  objects: Grade;
  vignette: number;
}

export interface Grade {
  saturation: number;
  brightness: number;
  warmth: number;
}
