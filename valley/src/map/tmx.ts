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
}

export interface ValleyMap {
  width: number;
  height: number;
  tileWidth: number;
  tileHeight: number;
  ground: number[];
  tiles: Map<number, TileInfo>;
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

function readTileset(xml: Document, firstgid: number, tiles: Map<number, TileInfo>) {
  for (const tile of xml.querySelectorAll('tile')) {
    const p = props(tile);
    tiles.set(firstgid + num(tile, 'id'), {
      kind: p.kind ?? tile.getAttribute('type') ?? '',
      collides: p.collides === 'true',
      image: tile.querySelector('image')?.getAttribute('source') ?? undefined,
    });
  }
}

function readObjects(group: Element | null): MapObject[] {
  if (!group) return [];
  return [...group.querySelectorAll('object')].map((o) => ({
    name: o.getAttribute('name') ?? '',
    gid: num(o, 'gid'),
    x: num(o, 'x'),
    y: num(o, 'y'),
    width: num(o, 'width'),
    height: num(o, 'height'),
    props: props(o),
  }));
}

// tilesets maps each .tsx path, as the .tmx refers to it, to that file's text.
export function parseMap(tmx: string, tilesets: Record<string, string>): ValleyMap {
  const parser = new DOMParser();
  const doc = parser.parseFromString(tmx, 'application/xml');
  const map = doc.documentElement;
  const tiles = new Map<number, TileInfo>();
  for (const ts of doc.querySelectorAll('map > tileset')) {
    const xml = parser.parseFromString(tilesets[ts.getAttribute('source')!], 'application/xml');
    readTileset(xml, num(ts, 'firstgid'), tiles);
  }
  const group = (name: string) => doc.querySelector(`objectgroup[name="${name}"]`);
  const csv = doc.querySelector('layer[name="Ground"] > data')!.textContent!;
  return {
    width: num(map, 'width'),
    height: num(map, 'height'),
    tileWidth: num(map, 'tilewidth'),
    tileHeight: num(map, 'tileheight'),
    ground: csv.split(',').map((s) => Number(s.trim())),
    tiles,
    decor: readObjects(group('Decor')),
    objects: readObjects(group('Objects')),
    areas: [...(group('Logic')?.querySelectorAll('object') ?? [])].map((o) => ({
      name: o.getAttribute('name') ?? '',
      type: o.getAttribute('type') ?? '',
      x: num(o, 'x'),
      y: num(o, 'y'),
      width: num(o, 'width'),
      height: num(o, 'height'),
      props: props(o),
    })),
  };
}
