"""Writes maps/valley/valley.tmx, the second version of the valley, from valley_v1.tmx.

Kept from v1: the grass tiles, the homes (moved to the middle left), the tilesets.
New: a forest edge instead of the stepped cliffs, an uneven walkable outline, the
gardens next to home, the shared field by the windmill, trees in groves and alone.
The painted trees (green and crabapple) go to maps/valley/v2/trees.json for the game.

    python3 valley/scripts/make_valley_tmx.py
"""

import json
import math
import random
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
V1 = ROOT / 'maps/valley/valley_v1.tmx'
OUT = ROOT / 'maps/valley/valley.tmx'
W, H = 768, 512

# where people can walk: the valley floor inside the trees
FLOOR = [
    (40, 92), (74, 50), (170, 50), (250, 66), (330, 58), (400, 64), (470, 60), (560, 40), (640, 50),
    (716, 72), (744, 130), (730, 200), (746, 262), (742, 330), (752, 398), (722, 432), (640, 444),
    (600, 474), (560, 490), (470, 494), (380, 490), (300, 472), (220, 480), (150, 470), (90, 452),
    (42, 404), (30, 320), (42, 240), (26, 170),
]
HOME_SHIFT = (104, 88)
HOME_NAMES = {'lu_home', 'house_home', 'cottage', 'smoke_0', 'cottage footprint', 'lu_home footprint',
              'house footprint', 'door_home', 'door_out', 'spawn_li', 'spawn_ye'}
# the gardens: name, owner, tile x, y, columns, rows, where the plot was in v1 (for saves)
FIELDS = [
    ('Li garden', 'li', 3, 19, 7, 4, '10,10'),
    ('Ye garden', 'ye', 12, 19, 8, 4, '11,19'),
    ('Shared field', 'both', 35, 9, 8, 5, '32,7'),
]
# keep clear of trees: buildings, river, bridge, pond, gardens, the glasshouse lawn
CLEAR = [
    (36, 30, 170, 150), (176, 90, 350, 270), (590, 16, 700, 122), (590, 250, 748, 380), (326, 326, 590, 486),
    (336, 120, 448, 190), (40, 296, 330, 376), (552, 136, 696, 232), (56, 384, 156, 462), (700, 110, 750, 190),
]
GID = {'tree': 931, 'tree_round': 932, 'pink_tree': 933, 'rock': 934, 'sign': 935, 'fence': 936, 'scarecrow': 989}
SIZE = {'tree': (49, 52), 'tree_round': (58, 61), 'pink_tree': (69, 71), 'rock': (29, 24), 'sign': (27, 23), 'fence': (48, 16), 'scarecrow': (19, 32)}
# hand-placed: alone or in twos and threes inside the valley (x is the trunk, y the ground)
ACCENTS = [
    ('tree_haitang.png', 318, 150), ('tree_green.png', 352, 306), ('tree_round', 500, 312), ('tree', 486, 106),
    ('pink_tree', 150, 176), ('tree_green.png', 700, 452), ('tree_round', 280, 420), ('tree', 304, 432),  ('scarecrow', 702, 214),
]


def river_x(y):
    # rough centre of the river above the bridge, to keep trees off it
    return 432 if y < 40 else 428


def inside(poly, x, y):
    hit = False
    for i in range(len(poly)):
        (ax, ay), (bx, by) = poly[i], poly[i - 1]
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax:
            hit = not hit
    return hit


def edge_gap(x, y):
    # how far a point is from the floor outline
    best = 1e9
    for i in range(len(FLOOR)):
        (ax, ay), (bx, by) = FLOOR[i], FLOOR[i - 1]
        dx, dy = bx - ax, by - ay
        t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
        best = min(best, math.hypot(x - ax - t * dx, y - ay - t * dy))
    return best


def forest(rng):
    trees = []
    for gy in range(14, H + 40, 21):
        for gx in range(-6, W + 12, 24):
            x, y = gx + rng.uniform(-9, 9), gy + rng.uniform(-7, 7)
            if inside(FLOOR, x, y):
                continue
            if any(x0 - 6 < x < x1 + 6 and y0 < y < y1 + 30 for x0, y0, x1, y1 in CLEAR):
                continue
            if y < 60 and abs(x - river_x(y)) < 24:
                continue
            # thinner right at the edge, thick further out
            if rng.random() > min(0.92, 0.35 + edge_gap(x, y) / 40):
                continue
            roll = rng.random()
            kind = 'tree_round' if roll < 0.38 else 'tree' if roll < 0.72 else 'tree_green.png' if roll < 0.9 else 'pink_tree' if roll < 0.96 else 'tree_haitang.png'
            trees.append((kind, round(x), round(y)))
    return trees


def main():
    rng = random.Random(12)
    src = V1.read_text()
    head = src[: src.index('<layer id="1"')]
    head = re.sub(r'nextlayerid="\d+"', 'nextlayerid="12"', head)
    grass = re.search(r'<data encoding="csv">(.*?)</data>', src, re.S).group(1)
    nid = [200]

    def oid():
        nid[0] += 1
        return nid[0]

    homes = []
    for m in re.finditer(r'<object [^>]*?name="([^"]+)"[^>]*?(/>|>.*?</object>)', src, re.S):
        if m.group(1) not in HOME_NAMES:
            continue
        el = m.group(0)
        el = re.sub(r' x="([\d.]+)"', lambda g: f' x="{float(g.group(1)) + HOME_SHIFT[0]:g}"', el, count=1)
        el = re.sub(r' y="([\d.]+)"', lambda g: f' y="{float(g.group(1)) + HOME_SHIFT[1]:g}"', el, count=1)
        homes.append((m.group(1), '    ' + el))

    painted = []
    veg = []
    for kind, x, y in sorted(forest(rng) + ACCENTS, key=lambda t: t[2]):
        if kind.endswith('.png'):
            painted.append({'key': kind, 'x': x, 'y': y})
            continue
        w, h = SIZE[kind]
        veg.append(f'    <object id="{oid()}" name="{kind}" gid="{GID[kind]}" x="{x - w / 2:g}" y="{y}" width="{w}" height="{h}" />')

    def group(gid, name, lines, visible=True):
        body = '\n'.join(lines)
        return f'  <objectgroup id="{gid}" name="{name}"{"" if visible else " visible=\"0\""}>\n{body}\n  </objectgroup>\n'

    floor = ' '.join(f'{x},{y}' for x, y in FLOOR)
    farms = [
        f'    <object id="{oid()}" name="{n}" type="farm" x="{x * 16}" y="{y * 16}" width="{c * 16}" height="{r * 16}">\n'
        f'      <properties>\n        <property name="owner" value="{o}" />\n        <property name="was" value="{was}" />\n      </properties>\n    </object>'
        for n, o, x, y, c, r, was in FIELDS
    ]
    is_area = lambda n: 'footprint' in n or n.startswith(('door', 'spawn'))
    out = head
    out += f'  <layer id="1" name="Ground" width="48" height="32">\n    <data encoding="csv">{grass}</data>\n  </layer>\n'
    out += group(2, 'Buildings', [e for n, e in homes if not is_area(n)])
    out += group(3, 'Vegetation', veg)
    out += group(4, 'Farming', farms, False)
    out += group(5, 'Collision', [e for n, e in homes if 'footprint' in n]
                 + [f'    <object id="{oid()}" name="valley floor" type="WalkableBoundary" x="0" y="0">\n      <polygon points="{floor}" />\n    </object>'], False)
    out += group(6, 'Portals', [e for n, e in homes if n.startswith('door')], False)
    out += group(7, 'SpawnPoints', [e for n, e in homes if n.startswith('spawn')]
                 + [f'    <object id="{oid()}" name="ducks" type="ducks" x="450" y="436">\n      <point />\n    </object>'], False)
    out += group(8, 'Interaction', [f'    <object id="{oid()}" name="glasshouse (reserved)" type="reserved" x="60" y="388" width="92" height="70" />'], False)
    out += '</map>\n'
    out = re.sub(r'nextobjectid="\d+"', f'nextobjectid="{nid[0] + 1}"', out)
    OUT.write_text(out)
    (ROOT / 'maps/valley/v2/trees.json').write_text(json.dumps(painted))
    print(len(veg), 'tile objects,', len(painted), 'painted trees')


if __name__ == '__main__':
    main()
