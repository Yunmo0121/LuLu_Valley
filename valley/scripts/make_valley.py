"""The valley's ground pictures: paths, fields, the river with its bridge, and the pond.

Everything is drawn at twice the valley's size (the game shows it at half), from the
packs' own pixels: the pond painting, the pond pack's rocks and plants, the bridge cut
out of the river painting, the road pack's dirt and Kristie's tilled soil. The shapes
(where the river runs, where the paths go) are below; change them and run this again.

    python3 valley/scripts/make_valley.py

Writes maps/valley/v2/*.png and maps/valley/v2/layout.json (water and bridge shapes
the game uses for walking).
"""

import json
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
MAPS = ROOT / 'maps'
OUT = MAPS / 'valley' / 'v2'
W, H = 768, 512
S = 2  # picture pixels per valley pixel

# ---- the layout, in valley pixels ----

# the pond painting, drawn at a third of its size like before
POND = {'x': 330, 'y': 332, 'scale': 1 / 3}

# the river: centre line and width, from the north edge down into the pond
RIVER = [
    (432, -8, 20), (436, 30, 22), (428, 70, 26), (414, 110, 32), (398, 140, 38), (390, 160, 40),
    (382, 186, 34), (378, 214, 28), (390, 250, 26), (414, 286, 28), (436, 318, 30), (450, 350, 30), (452, 386, 26),
]

# the bridge, cut from the river painting at 0.12 of its size; x, y is its top left
BRIDGE = {'x': 341, 'y': 128, 'scale': 0.12}
# the outline of the bridge in the painting (lanterns and flowers included)
BRIDGE_CUT = [
    (432, 178), (566, 182), (566, 282), (826, 258), (1004, 326), (1096, 340), (1178, 382), (1184, 530),
    (1062, 604), (1024, 630), (868, 632), (856, 598), (804, 580), (702, 520), (560, 532), (500, 548),
    (360, 540), (356, 436),
]
# the deck people walk on, in the painting
DECK = [(380, 440), (470, 400), (640, 360), (820, 370), (1000, 420), (1170, 470), (1170, 560), (1000, 540), (820, 470), (640, 460), (470, 520), (380, 540)]
# what stands in front of someone on the deck: the near rail, its posts and flowers
FRONT_RAIL = [(400, 360), (480, 360), (600, 400), (760, 380), (900, 440), (980, 470), (990, 600), (870, 610), (760, 560), (600, 520), (480, 560), (400, 540)]

# paths: (width, points). Main ones wider, side ones narrower
PATHS = [
    # home to the bridge
    (15, [(236, 252), (268, 262), (306, 248), (334, 214), (352, 176), (360, 166)]),
    # over the bridge to the shared field and on to the shop
    (15, [(432, 178), (458, 186), (492, 214), (530, 244), (566, 250), (590, 262), (592, 300), (594, 344), (616, 370), (652, 376), (684, 368)]),
    # up past the shared field to the windmill and the farm gate
    (11, [(528, 238), (536, 196), (544, 150), (566, 124), (604, 118), (640, 112), (676, 116), (708, 132), (734, 146)]),
    # home to the restaurant
    (11, [(236, 252), (196, 254), (160, 236), (128, 196), (106, 160), (96, 140)]),
    # down between the two gardens to the quiet lawn in the south west
    (10, [(214, 256), (186, 280), (176, 312), (178, 352), (166, 384), (136, 404), (104, 412)]),
    # off the windmill path to the gold mine
    (9, [(544, 150), (536, 140), (531, 128)]),
    # off the garden path round to the orange balloon's steps
    (9, [(177, 356), (186, 420), (212, 468), (252, 474), (253, 466)]),
    # from the shop corner down to the pond's dock
    (10, [(594, 344), (590, 384), (582, 420)]),
]

# the two gardens next to home and the shared field near the windmill: x, y, columns, rows
FIELDS = {
    'li': (48, 304, 7, 4),
    'ye': (192, 304, 8, 4),
    'both': (560, 144, 8, 5),
}

rng = random.Random(7)


def load(rel):
    return Image.open(MAPS / rel).convert('RGBA')


def shrink(im, k):
    return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.Resampling.BOX)


def smooth(points, step=1.0):
    """Catmull-Rom through the points; each point may carry a width as a third value."""
    pts = [p if len(p) == 3 else (*p, 0) for p in points]
    pts = [pts[0], *pts, pts[-1]]
    out = []
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = (np.array(pts[j], float) for j in (i - 1, i, i + 1, i + 2))
        n = max(2, int(np.linalg.norm(p2[:2] - p1[:2]) / step))
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(np.array(pts[-2], float))
    return out


def stroke(points, width, wobble=0.0, seed=0):
    """A soft-edged band along the points, as a mask at picture size."""
    r = random.Random(seed)
    mask = Image.new('L', (W * S, H * S), 0)
    d = ImageDraw.Draw(mask)
    phase = r.random() * 6
    for i, p in enumerate(smooth(points)):
        w = (p[2] if len(p) > 2 and p[2] else width) * (1 + wobble * math.sin(i / 23 + phase) * 0.5 + wobble * math.sin(i / 7.3 + phase * 2) * 0.25)
        x, y, rad = p[0] * S, p[1] * S, w * S / 2
        d.ellipse((x - rad, y - rad, x + rad, y + rad), fill=255)
    return np.asarray(mask) > 127


def tile(tex, w, h, mirror=True):
    """Cover w x h with the texture, mirrored so the joins match."""
    t = np.asarray(tex)
    if mirror:
        t = np.concatenate([t, t[:, ::-1]], axis=1)
        t = np.concatenate([t, t[::-1]], axis=0)
    reps = (h // t.shape[0] + 1, w // t.shape[1] + 1, 1)
    return np.tile(t, reps)[:h, :w]


def distance(mask, steps):
    """How many pixels in from the edge, up to steps (cheap, square)."""
    d = np.zeros(mask.shape, np.int16)
    cur = mask.copy()
    for i in range(1, steps + 1):
        d[cur] = i
        im = Image.fromarray(cur.astype(np.uint8) * 255).filter(ImageFilter.MinFilter(3))
        cur = np.asarray(im) > 127
    return d


def outside(mask, steps):
    """How many pixels out from the shape, up to steps; 0 inside or far away."""
    d = np.zeros(mask.shape, np.int16)
    cur = mask.copy()
    for i in range(1, steps + 1):
        grown = np.asarray(Image.fromarray(cur.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(3))) > 127
        d[grown & ~cur] = i
        cur = grown
    return d


BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16


def dither(shape):
    h, w = shape
    return np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w]


def paste(canvas, im, x, y, anchor='bottom'):
    """Paste a sprite with its bottom centre (or top left) at valley x, y."""
    if anchor == 'bottom':
        canvas.alpha_composite(im, (round(x * S - im.width / 2), round(y * S - im.height)))
    else:
        canvas.alpha_composite(im, (round(x * S), round(y * S)))


# ---- paths ----


def make_paths():
    dirt_src = load('roads/sprites/dirt_ew.png').crop((24, 70, 152, 104))
    dirt = shrink(dirt_src, 0.5)
    tex = tile(dirt, W * S, H * S)
    mask = np.zeros((H * S, W * S), bool)
    for i, (width, pts) in enumerate(PATHS):
        mask |= stroke(pts, width, wobble=0.18, seed=i)
    # loose ragged edge: thin the outer two pixels with a pattern
    inner = distance(mask, 3)
    keep = mask & ((inner >= 3) | (dither(mask.shape) < inner / 3.2))
    out = np.zeros((H * S, W * S, 4), np.uint8)
    out[keep] = tex[keep]
    # a darker lip where dirt meets grass
    lip = keep & (distance(keep, 2) == 1)
    out[lip, :3] = (out[lip, :3] * 0.86).astype(np.uint8)
    out[keep, 3] = 255
    return Image.fromarray(out), mask


# ---- fields: Kristie's tilled soil, its rows kept, as round-cornered beds ----


def make_fields():
    soil = load('valley/assets/farm_soil.png')
    # plain tilled soil from the middle of Kristie's big tile (no seams), and its rows
    flat = soil.crop((4, 3, 124, 12))
    canvas = Image.new('RGBA', (W * S, H * S))
    for name, (x, y, cols, nrows) in FIELDS.items():
        w, h = cols * 16, nrows * 16
        base = tile(flat, w * S, h * S // 2 + 8, mirror=False)
        base = np.asarray(Image.fromarray(base).resize((w * S, h * S), Image.Resampling.NEAREST)).copy()
        base[..., :3] = (base[..., :3] * 0.78).astype(np.uint8)
        bed = np.zeros_like(base)
        m = Image.new('L', (w * S, h * S), 0)
        ImageDraw.Draw(m).rounded_rectangle((0, 0, w * S - 1, h * S - 1), radius=9, fill=255)
        m = np.asarray(m) > 127
        edge = distance(m, 3)
        m &= (edge >= 3) | (dither(m.shape) < edge / 3.0)
        bed[m] = base[m]
        # one ridge of heaped soil per row of plots, ragged at the edges, a furrow between
        noise = np.random.default_rng(len(name) * 11)
        for r in range(nrows):
            top = r * 16 * S + 7
            bottom = top + 16 * S - 14
            cols_ = np.arange(w * S)
            jt = np.repeat(noise.integers(-1, 2, w * S // 2 + 1), 2)[: w * S]
            jb = np.repeat(noise.integers(-1, 2, w * S // 2 + 1), 2)[: w * S]
            yy = np.arange(h * S)[:, None]
            end = np.minimum(cols_ - 6, w * S - 7 - cols_)
            round_in = np.clip(6 - end, 0, 6)
            rm = (yy >= top + jt + round_in) & (yy <= bottom + jb - round_in) & (end[None, :] >= 0) & m
            lift = np.minimum(255, base[..., :3].astype(int) * 1.28 + 6).astype(np.uint8)
            bed[rm, :3] = lift[rm]
            under = np.roll(rm, 2, axis=0) & ~rm & m
            bed[under, :3] = (bed[under, :3] * 0.8).astype(np.uint8)
        # clods: a few darker and lighter crumbs
        crumbs = (noise.random(m.shape) < 0.05) & m
        dark = crumbs & (noise.random(m.shape) < 0.6)
        bed[dark, :3] = (bed[dark, :3] * 0.78).astype(np.uint8)
        light = crumbs & ~dark
        bed[light, :3] = np.minimum(255, bed[light, :3].astype(int) + 22).astype(np.uint8)
        canvas.alpha_composite(Image.fromarray(bed), (x * S, y * S))
    return canvas


# ---- water: the river, the pond painting where it ends, rocks and plants on the banks ----


def sprite(name, k):
    import glob

    path = glob.glob(str(MAPS / 'pond' / 'sprites' / '*' / f'{name}.png'))[0]
    return shrink(Image.open(path).convert('RGBA'), k)


def make_water():
    pond = load('pond/pond_base.png')
    k = POND['scale'] * S  # pond painting pixels -> picture pixels
    pond_small = shrink(pond, k)
    # the pond's own open water, for the river
    water = shrink(pond.crop((382, 232, 452, 286)), k)
    canvas = Image.new('RGBA', (W * S, H * S))
    river = stroke(RIVER, 0, wobble=0.3, seed=3)
    tex = tile(water, W * S, H * S)
    a = np.zeros((H * S, W * S, 4), np.uint8)
    a[river] = tex[river]
    a[river, 3] = 255
    depth = distance(river, 6)
    # like the pond: a shadowed band along the shore and a pale line right at the edge
    shade = river & (depth >= 2) & (depth <= 5)
    f = np.where(depth[shade] <= 3, 0.8, 0.9)[:, None]
    a[shade, :3] = (a[shade, :3] * f).astype(np.uint8)
    lip = river & (depth == 1)
    a[lip, :3] = np.array([150, 205, 196], np.uint8)
    # the bank: a line of darker grass, broken here and there
    bank = outside(river, 2)
    shore = (bank == 1) | ((bank == 2) & (dither(bank.shape) < 0.5))
    a[shore] = np.array([118, 150, 72, 255], np.uint8)
    canvas = Image.fromarray(a)

    # the pond goes on top; the river's mouth is laid over its north rim
    canvas.alpha_composite(pond_small, (round(POND['x'] * S), round(POND['y'] * S)))
    mouth = river & (np.arange(H * S)[:, None] >= POND['y'] * S) & (np.arange(H * S)[:, None] < (POND['y'] + 54) * S)
    c = np.asarray(canvas).copy()
    c[mouth] = a[mouth]
    canvas = Image.fromarray(c)

    # banks: pond rocks and plants at uneven gaps, none on the bridge's footing
    banks = Image.new('RGBA', (W * S, H * S))
    items = [('rock_small', 0.3), ('rock_moss', 0.26), ('pebbles', 0.22), ('reeds', 0.32), ('cattail_small', 0.3),
             ('daisies_small', 0.3), ('clover', 0.3), ('round_leaves', 0.28), ('rocks_cluster', 0.26)]
    spots = []
    line = smooth(RIVER, 1)
    i = 6
    while i < len(line) - 4:
        p, q = line[i], line[i + 1]
        dx, dy = q[0] - p[0], q[1] - p[1]
        n = math.hypot(dx, dy) or 1
        nx, ny = -dy / n, dx / n
        for side in (-1, 1):
            if rng.random() < 0.62:
                off = p[2] / 2 + rng.uniform(0, 3)
                spots.append((p[0] + nx * off * side, p[1] + ny * off * side + 3))
        i += rng.randint(12, 24)
    bx, by, bs = BRIDGE['x'], BRIDGE['y'], BRIDGE['scale']
    for x, y in sorted(spots, key=lambda s: s[1]):
        if bx - 4 < x < bx + 100 and by + 10 < y < by + 70:
            continue
        if y > POND['y'] + 30 or y < 4:
            continue
        name, kk = items[rng.randrange(len(items))]
        paste(banks, sprite(name, kk * S / 2), x, y)
    # a few lily pads where the river is wide
    for (x, y) in [(424, 92), (395, 234), (440, 322)]:
        paste(banks, sprite(rng.choice(['lily_single', 'lily_pink']), 0.26), x, y)
    # reeds either side of the river's mouth, where it cuts through the pond's bushes
    for x, name in [(441, 'cattail_medium'), (465, 'reeds'), (438, 'reeds'), (466, 'cattail_small')]:
        paste(banks, sprite(name, 0.3), x, POND['y'] + (50 if 'reeds' in name else 46))
    canvas.alpha_composite(banks)
    return canvas, river


# ---- the bridge ----


def make_bridge():
    scene = load('river/sprites/river_bridge_scene.png')
    a = np.asarray(scene).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    cut = Image.new('L', scene.size, 0)
    ImageDraw.Draw(cut).polygon(BRIDGE_CUT, fill=255)
    keep = np.asarray(cut) > 127
    water = (b > r + 25) & (b > g - 20)
    grass = (g > b + 35) & (r - g < 14) & (r > 175)
    # the flowers climbing the rails keep their leaves
    vines = np.zeros_like(keep)
    for x0, y0, x1, y1 in [(490, 350, 615, 535), (765, 445, 885, 575)]:
        vines[y0:y1, x0:x1] = True
    grass &= ~vines
    # the soft glow round the left lantern is painted on the grass; the glass itself stays
    yy, xx = np.mgrid[: a.shape[0], : a.shape[1]]
    glow = (xx < 566) & (yy < 335) & (r > 185) & (b > 115) & (r - g < 45) & (g > b + 20)
    keep &= ~water & ~grass & ~glow
    # tidy: fill pinholes, drop crumbs
    m = Image.fromarray(keep.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
    m = m.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    keep = np.asarray(m) > 127
    out = a.copy().astype(np.uint8)
    out[..., 3] = np.where(keep, 255, 0)
    full = Image.fromarray(out)
    front_m = Image.new('L', scene.size, 0)
    ImageDraw.Draw(front_m).polygon(FRONT_RAIL, fill=255)
    deck_light = (r > 220) & (g > 165) & (b > 110) & (r - b > 60) & (r - b < 130)
    fm = (np.asarray(front_m) > 127) & keep & ~deck_light
    fo = out.copy()
    fo[..., 3] = np.where(fm, 255, 0)
    front = Image.fromarray(fo)
    k = BRIDGE['scale'] * S
    x0, y0, x1, y1 = full.getbbox()
    box = (x0, y0, x1, y1)
    return shrink(full.crop(box), k), shrink(front.crop(box), k), box


def to_world(pt, box):
    k = BRIDGE['scale']
    return (round(BRIDGE['x'] + (pt[0] - box[0]) * k, 1), round(BRIDGE['y'] + (pt[1] - box[1]) * k, 1))


def outline(mask, step=2):
    """Water as rows of rectangles, two valley pixels high."""
    rects = []
    small = mask[:: S * step // 2, :: S // 1][:, ::1]
    hs, ws = mask.shape[0] // S, mask.shape[1] // S
    cells = mask.reshape(hs, S, ws, S).any(axis=(1, 3))
    for y in range(0, hs, step):
        row = cells[y:y + step].any(axis=0)
        x = 0
        while x < ws:
            if row[x]:
                x0 = x
                while x < ws and row[x]:
                    x += 1
                rects.append([x0, y, x - x0, step])
            else:
                x += 1
    return rects


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    paths, path_mask = make_paths()
    paths.save(OUT / 'paths.png')
    make_fields().save(OUT / 'fields.png')
    water, river = make_water()
    water.save(OUT / 'water.png')
    bridge, front, box = make_bridge()
    bridge.save(OUT / 'bridge.png')
    front.save(OUT / 'bridge_front.png')
    bx, by = to_world((box[0], box[1]), box)
    # the river above the pond is water; the pond keeps its own shapes in pond.ts
    above = river.copy()
    above[(POND['y'] + 50) * S:] = False
    deck = Image.new('L', (W * S, H * S), 0)
    ImageDraw.Draw(deck).polygon([(x * S, y * S) for x, y in (to_world(p, box) for p in DECK)], fill=255)
    above &= ~(np.asarray(deck) > 127)
    layout = {
        'bridge': {'x': bx, 'y': by, 'width': bridge.width / S, 'height': bridge.height / S},
        'frontSortY': to_world((0, 560), box)[1],
        'deck': [to_world(p, box) for p in DECK],
        'river': outline(above),
    }
    (OUT / 'layout.json').write_text(json.dumps(layout))
    print('bridge', layout['bridge'], 'river rects', len(layout['river']))


if __name__ == '__main__':
    main()
