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
  room: { floor: string[]; wall: string[]; wainscot: string[]; beam: string[]; edge: string[]; canvas: string[]; mat: string[] };
  indoorVignette: number;
  vignette: number;
}

export interface Grade {
  saturation: number;
  brightness: number;
  warmth: number;
}
