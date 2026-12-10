export interface Look {
  shadow: string;
  room: { floor: string[]; wall: string[]; wainscot: string[]; beam: string[]; edge: string[]; };
  indoorVignette: number;
  vignette: number;
}
