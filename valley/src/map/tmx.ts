export interface TileInfo {
  kind: string;
  collides: boolean;
  image?: string;
}

export interface MapObject {
  name: string;
  gid: number;
  x: number;
  y: number;
  width: number;
  height: number;
  props: Record<string, string>;
}

export interface Area {
  name: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  props: Record<string, string>;
  // Outline for polygon objects, in map coordinates.
  points?: { x: number; y: number }[];
}

// A painted picture laid over the map, such as a whole room drawn as one image.
export interface Picture {
  name: string;
  image: string;
  x: number;
  y: number;
}

// A tileset cut from one image in a grid, used by painted tile layers.
export interface Sheet {
  firstgid: number;
  count: number;
  columns: number;
  tileWidth: number;
  tileHeight: number;
  image: string;
}

export interface Layer {
  name: string;
  visible: boolean;
  data: number[];
}

export interface Animation {
  frames: number[];
  ms: number;
}

export interface ValleyMap {
  // Art pixels per game pixel: art drawn at 4x detail sets 4 and is shown
  // at full resolution, while positions, walls and the camera use game pixels.
  scale: number;
  pictures: Picture[];
  background?: string;
  width: number;
  height: number;
  tileWidth: number;
  tileHeight: number;
  ground: number[];
  layers: Layer[];
  sheets: Sheet[];
  tiles: Map<number, TileInfo>;
  anims: Map<number, Animation>;
  decor: MapObject[];
  objects: MapObject[];
  areas: Area[];
}

const num = (el: Element, attr: string) => Number(el.getAttribute(attr) ?? 0);

function props(el: Element): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of el.querySelectorAll(':scope > properties > property')) {
    out[p.getAttribute('name')!] = p.getAttribute('value')!;
  }
  return out;
}

// tilesets maps each .tsx path, as the .tmx refers to it, to that file's text.
export function parseMap(tmx: string, tilesets: Record<string, string>): ValleyMap {
  const parser = new DOMParser();
  const doc = parser.parseFromString(tmx, 'application/xml');
  const map = doc.documentElement;
  const tiles = new Map<number, TileInfo>();
  const anims = new Map<number, Animation>();
  const sheets: Sheet[] = [];
  // Tiled anchors tile objects at the bottom left unless the tileset says
  // otherwise; the game always works from the bottom centre.
  const centred = new Set<number>();

  for (const ts of doc.querySelectorAll('map > tileset')) {
    const xml = parser.parseFromString(tilesets[ts.getAttribute('source')!], 'application/xml').documentElement;
    const first = num(ts, 'firstgid');
    const sheet = xml.querySelector(':scope > image');
    if (sheet) {
      sheets.push({
        firstgid: first,
        count: num(xml, 'tilecount'),
        columns: num(xml, 'columns'),
        tileWidth: num(xml, 'tilewidth'),
        tileHeight: num(xml, 'tileheight'),
        image: sheet.getAttribute('source')!,
      });
    }
    const bottomCentre = xml.getAttribute('objectalignment') === 'bottom';
    for (const tile of xml.querySelectorAll('tile')) {
      const gid = first + num(tile, 'id');
      const p = props(tile);
      tiles.set(gid, {
        kind: p.kind ?? tile.getAttribute('type') ?? '',
        collides: p.collides === 'true',
        image: tile.querySelector('image')?.getAttribute('source') ?? undefined,
      });
      if (bottomCentre) centred.add(gid);
      const frames = [...tile.querySelectorAll('animation > frame')];
      if (frames.length) anims.set(gid, { frames: frames.map((f) => first + num(f, 'tileid')), ms: num(frames[0], 'duration') });
    }
  }

  const scale = Number(props(map).artPixelsPerLogicalPixel ?? 1);
  const pictures = [...doc.querySelectorAll('map > imagelayer')].map((l) => ({
    name: l.getAttribute('name') ?? '',
    image: l.querySelector('image')!.getAttribute('source')!,
    x: num(l, 'offsetx') / scale,
    y: num(l, 'offsety') / scale,
  }));

  const layers = [...doc.querySelectorAll('map > layer')].map((l) => ({
    name: l.getAttribute('name') ?? '',
    visible: l.getAttribute('visible') !== '0',
    data: l.querySelector('data')!.textContent!.split(',').map((s) => Number(s.trim())),
  }));

  // Objects with a tile image are things to draw; plain shapes and points are game logic.
  const decor: MapObject[] = [];
  const objects: MapObject[] = [];
  const areas: Area[] = [];
  for (const group of doc.querySelectorAll('map > objectgroup')) {
    for (const o of group.querySelectorAll('object')) {
      const base = {
        name: o.getAttribute('name') ?? '',
        x: num(o, 'x') / scale,
        y: num(o, 'y') / scale,
        width: num(o, 'width') / scale,
        height: num(o, 'height') / scale,
        props: props(o),
      };
      const gid = num(o, 'gid');
      if (!gid) {
        const outline = o.querySelector('polygon')?.getAttribute('points');
        const points = outline?.split(' ').map((pt) => {
          const [px, py] = pt.split(',').map(Number);
          return { x: base.x + px / scale, y: base.y + py / scale };
        });
        areas.push({ ...base, type: o.getAttribute('type') ?? '', ...(points && { points }) });
        continue;
      }
      const thing = { ...base, gid, x: centred.has(gid) ? base.x : base.x + base.width / 2 };
      (group.getAttribute('name') === 'Decor' ? decor : objects).push(thing);
    }
  }

  return {
    scale,
    pictures,
    background: map.getAttribute('backgroundcolor') ?? undefined,
    width: num(map, 'width'),
    height: num(map, 'height'),
    tileWidth: num(map, 'tilewidth') / scale,
    tileHeight: num(map, 'tileheight') / scale,
    ground: layers.find((l) => l.name === 'Ground')?.data ?? [],
    layers,
    sheets,
    tiles,
    anims,
    decor,
    objects,
    areas,
  };
}
