"""Draw the valley's map objects as pixel art.

Every object is built from flat shapes plus a few texture passes (shingles,
leaf clusters, planks) and finished with a dark outline, which is what gives
pixel art its crisp, hand-made read at 2x zoom. Output keeps the Tiled
tileset's file names so the map picks the new art up directly.
"""
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "maps" / "lulu_home" / "objects"

OUTLINE = (78, 52, 46)


def hexc(h):
    return tuple(int(h[i : i + 2], 16) for i in (1, 3, 5))


def h2(x, y, s=0):
    n = (int(x) * 374761393 + int(y) * 668265263 + int(s) * 2654435761) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFFFFFF) / 4294967296


BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16


class Art:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.img)

    def poly(self, pts, color):
        self.d.polygon([tuple(map(round, p)) for p in pts], fill=color + (255,))

    def px(self, x, y, color):
        x, y = round(x), round(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            self.img.putpixel((x, y), color + (255,))

    def rect(self, x0, y0, x1, y1, color):
        self.d.rectangle([round(x0), round(y0), round(x1), round(y1)], fill=color + (255,))

    def quad(self, p0, e1, e2, shade):
        """Fill the parallelogram p0 + s*e1 + t*e2 (s, t in 0..1), colouring each
        pixel by shade(s, t, x, y). Lets walls and roofs carry texture that
        follows their own slope instead of the screen grid."""
        p0, e1, e2 = map(np.array, (p0, e1, e2))
        corners = [p0, p0 + e1, p0 + e2, p0 + e1 + e2]
        xs = [c[0] for c in corners]
        ys = [c[1] for c in corners]
        inv = np.linalg.inv(np.array([e1, e2]).T)
        for y in range(int(min(ys)) - 1, int(max(ys)) + 2):
            for x in range(int(min(xs)) - 1, int(max(xs)) + 2):
                s, t = inv @ (np.array([x + 0.5, y + 0.5]) - p0)
                if 0 <= s < 1 and 0 <= t < 1:
                    c = shade(s, t, x, y)
                    if c is not None:
                        self.px(x, y, c)

    def outline(self, color=OUTLINE):
        a = np.array(self.img)
        solid = a[..., 3] > 0
        edge = np.zeros_like(solid)
        edge[1:, :] |= solid[:-1, :]
        edge[:-1, :] |= solid[1:, :]
        edge[:, 1:] |= solid[:, :-1]
        edge[:, :-1] |= solid[:, 1:]
        edge &= ~solid
        a[edge] = color + (255,)
        self.img = Image.fromarray(a)
        self.d = ImageDraw.Draw(self.img)

    def trim_save(self, name):
        box = self.img.getbbox()
        img = self.img.crop((box[0], box[1], box[2], self.h))
        img.save(OUT / f"{name}.png")
        return img.size


# ---------- foliage ----------

LEAF = [hexc(c) for c in ("#d6f58a", "#a8e061", "#7cc653", "#57a64a", "#3d8344")]
CHERRY = [hexc(c) for c in ("#fff0f5", "#ffc8dd", "#f7a1c4", "#e07fa8", "#bf5f8b")]
PINE = [hexc(c) for c in ("#b3e67a", "#7fc85c", "#55a650", "#3b8447", "#2b6640")]
BARK = [hexc(c) for c in ("#c48b58", "#9a6840", "#74492d")]


def canopy(art, blobs, pal, seed, fruit=None, rim_bias=0.0):
    """Blobs are (cx, cy, r), back to front. Each is shaded as its own ball lit
    from the top left, and blobs drawn later get a dark rim where they overlap
    earlier ones, so the crown reads as many leaf clusters."""
    owner = np.full((art.h, art.w), -1)
    for i, (cx, cy, r) in enumerate(blobs):
        for y in range(int(cy - r) - 1, int(cy + r) + 2):
            for x in range(int(cx - r) - 1, int(cx + r) + 2):
                dx, dy = x + 0.5 - cx, y + 0.5 - cy
                wobble = 2.4 * (h2(x // 3, y // 3, seed + i) - 0.5)
                if dx * dx + dy * dy <= (r + wobble) ** 2 and 0 <= x < art.w and 0 <= y < art.h:
                    owner[y, x] = i
    ys, xs = np.nonzero(owner >= 0)
    gx, gy = xs.mean(), ys.mean()
    gr = max(xs.max() - xs.min(), ys.max() - ys.min()) / 2
    for y in range(art.h):
        for x in range(art.w):
            i = owner[y, x]
            if i < 0:
                continue
            cx, cy, r = blobs[i]
            dx, dy = (x + 0.5 - cx) / r, (y + 0.5 - cy) / r
            ox, oy = (x - gx) / gr, (y - gy) / gr
            local = -0.55 * dx - 0.75 * dy
            whole = -0.7 * ox - 0.9 * oy
            light = 0.35 * local + 0.85 * whole + 0.2 + (BAYER[y % 4, x % 4] - 0.5) * 0.35
            tone = 0 if light > 0.75 else 1 if light > 0.25 else 2 if light > -0.3 else 3
            rim = any(
                0 <= y + oy < art.h and 0 <= x + ox < art.w and 0 <= owner[y + oy, x + ox] < i
                for ox, oy in ((0, 1), (1, 0), (1, 1))
            )
            if rim and light < 0.35 + rim_bias:
                tone = min(4, tone + 1)
            elif h2(x // 2, y, seed) < 0.05:
                tone = max(0, tone - 1)
            elif h2(x // 2, y, seed + 1) < 0.05:
                tone = min(4, tone + 1)
            art.px(x, y, pal[tone])
    if fruit:
        for k in range(len(blobs) * 2):
            cx, cy, r = blobs[int(h2(k, 1, seed) * len(blobs))]
            fx = cx + (h2(k, 2, seed) - 0.5) * r * 1.3
            fy = cy + (h2(k, 3, seed) - 0.2) * r
            if owner[int(fy) % art.h, int(fx) % art.w] >= 0:
                art.rect(fx, fy, fx + 1, fy + 1, fruit[0])
                art.px(fx, fy, fruit[1])


def trunk(art, x, top, bottom, width):
    for y in range(int(top), int(bottom) + 1):
        spread = width + (2 if y > bottom - 3 else 0) + (2 if y == bottom else 0)
        for i in range(-spread // 2, spread - spread // 2):
            tone = 0 if i < -width // 4 else 2 if i >= width // 4 else 1
            if h2(x + i, y, 7) < 0.12:
                tone = min(2, tone + 1)
            art.px(x + i, y, BARK[tone])


def round_tree(name, pal=LEAF, seed=1, fruit=None, size=1.0):
    w, h = int(76 * size) + 8, int(104 * size) + 8
    art = Art(w, h)
    cx = w / 2
    base = h - 3
    trunk(art, cx, base - 40 * size, base, max(5, int(8 * size)))
    top = base - 34 * size
    s = size
    blobs = [
        (cx - 16 * s, top - 16 * s, 15 * s), (cx + 16 * s, top - 16 * s, 15 * s),
        (cx, top - 36 * s, 17 * s), (cx - 20 * s, top - 34 * s, 12 * s), (cx + 20 * s, top - 34 * s, 12 * s),
        (cx - 10 * s, top - 50 * s, 13 * s), (cx + 11 * s, top - 49 * s, 12 * s),
        (cx - 24 * s, top - 6 * s, 11 * s), (cx + 24 * s, top - 6 * s, 11 * s),
        (cx - 8 * s, top - 2 * s, 14 * s), (cx + 9 * s, top - 4 * s, 13 * s),
        (cx, top - 22 * s, 13 * s),
    ]
    canopy(art, blobs, pal, seed, fruit)
    art.outline()
    return art.trim_save(name)


def pine_tree(name, seed=3):
    w, h = 64, 120
    art = Art(w, h)
    cx, base = w / 2, h - 3
    trunk(art, cx, base - 18, base, 6)
    tiers = [(base - 14, 26), (base - 34, 22), (base - 52, 18), (base - 68, 13), (base - 82, 8)]
    for bottom, half in tiers:
        height = half * 1.35 + 8
        for y in range(int(bottom - height), int(bottom) + 1):
            f = (y - (bottom - height)) / height
            span = half * f
            teeth = 2 if (y - int(bottom)) % 3 == 0 and f > 0.85 else 0
            for x in range(int(cx - span) - teeth, int(cx + span) + 1 + teeth):
                rel = (x + 0.5 - cx) / max(1, span)
                light = -0.8 * rel + 0.6 * (1 - f) + (BAYER[y % 4, x % 4] - 0.5) * 0.5
                tone = 0 if light > 0.9 else 1 if light > 0.25 else 2 if light > -0.35 else 3
                if f > 0.94 and rel > -0.2 and x % 2 == 0:
                    tone = 4
                if h2(x, y, seed) < 0.05:
                    tone = max(0, tone - 1)
                art.px(x, y, PINE[tone])
    art.outline()
    return art.trim_save(name)


def cherry_swing(name):
    w, h = 112, 132
    art = Art(w, h)
    cx, base = 48, h - 3
    trunk(art, cx, base - 44, base, 9)
    for y in range(base - 52, base - 40):
        art.px(cx + 6 + (base - 40 - y) // 2, y, BARK[1])
        art.px(cx + 7 + (base - 40 - y) // 2, y, BARK[2])
    top = base - 38
    blobs = [
        (cx - 18, top - 14, 16), (cx + 18, top - 14, 16), (cx + 34, top - 20, 12),
        (cx, top - 36, 18), (cx - 22, top - 34, 13), (cx + 24, top - 36, 14),
        (cx - 10, top - 52, 14), (cx + 12, top - 52, 13),
        (cx - 26, top - 4, 11), (cx + 28, top - 6, 11), (cx - 6, top - 4, 14), (cx + 12, top - 8, 13),
    ]
    canopy(art, blobs, CHERRY, 5)
    sx0, sx1, rope_top, seat = cx + 26, cx + 42, top + 2, base - 14
    for y in range(rope_top, seat):
        art.px(sx0, y, hexc("#e8d2a6"))
        art.px(sx1, y, hexc("#e8d2a6"))
    art.rect(sx0 - 2, seat, sx1 + 2, seat + 2, BARK[0])
    art.rect(sx0 - 2, seat + 2, sx1 + 2, seat + 2, BARK[2])
    art.outline()
    return art.trim_save(name)


def bush(name, flowers=True, seed=11):
    w, h = 56, 44
    art = Art(w, h)
    b = h - 4
    blobs = [(16, b - 12, 11), (40, b - 12, 11), (28, b - 20, 13), (18, b - 6, 9), (38, b - 6, 9), (28, b - 7, 11)]
    canopy(art, blobs, LEAF, seed)
    if flowers:
        cols = [hexc("#ffffff"), hexc("#ff9cc2"), hexc("#ffd84d")]
        for k in range(9):
            x = 10 + h2(k, 1, seed) * 36
            y = b - 26 + h2(k, 2, seed) * 20
            if art.img.getpixel((int(x), int(y)))[3]:
                c = cols[k % 3]
                for ox, oy in ((0, -1), (-1, 0), (1, 0), (0, 1)):
                    art.px(x + ox, y + oy, c)
                art.px(x, y, hexc("#ffcf3a") if c != cols[2] else hexc("#ff8a3d"))
    art.outline()
    return art.trim_save(name)


def rock(name, seed=21):
    w, h = 44, 34
    art = Art(w, h)
    stone = [hexc(c) for c in ("#f1ece6", "#d3cbc4", "#aea49c", "#857a74", "#6a605c")]
    blobs = [(14, 22, 10), (27, 20, 12), (20, 15, 9), (33, 25, 7)]
    canopy(art, blobs, stone, seed)
    moss = [hexc("#b6e46a"), hexc("#86c955")]
    for x in range(8, 36):
        for y in range(4, 16):
            if art.img.getpixel((x, y))[3] and art.img.getpixel((x, y - 2))[3] == 0 and h2(x, y, seed) < 0.6:
                art.px(x, y, moss[0])
                art.px(x, y + 1, moss[1])
    art.outline()
    return art.trim_save(name)


def flowers(name, colors, seed):
    """A clump of daisies over a few leaves, big enough to read at a glance."""
    w, h = 34, 22
    art = Art(w, h)
    leaf = [hexc("#9bdb5a"), hexc("#6fbf4f"), hexc("#4a9a45")]
    for k in range(14):
        cx, cy = 4 + h2(k, 1, seed) * 26, 12 + h2(k, 2, seed) * 7
        for dx in range(-2, 3):
            for dy in range(-1, 2):
                if abs(dx) + abs(dy) < 3:
                    art.px(cx + dx, cy + dy, leaf[1 if dy < 1 else 2] if dx > -2 else leaf[0])
    petals = [(-1, -1), (0, -2), (1, -1), (2, 0), (1, 1), (0, 2), (-1, 1), (-2, 0), (-1, 0), (1, 0), (0, -1), (0, 1)]
    for k in range(6):
        cx = 5 + h2(k, 3, seed) * 24
        cy = 4 + h2(k, 4, seed) * 9
        c = colors[k % len(colors)]
        for dx, dy in petals:
            art.px(cx + dx, cy + dy, c)
        art.px(cx, cy, hexc("#ffcf3a"))
    art.outline(hexc("#4e7a3a"))
    return art.trim_save(name)

# ---------- buildings and props (front-facing, light from the top left) ----------

WALL = [hexc(c) for c in ("#fff6e2", "#f7e4c0", "#e6c99e", "#cfab82")]
TIMBER = [hexc("#c08255"), hexc("#94603a")]
STONE = [hexc(c) for c in ("#ece5dc", "#cfc5ba", "#a99d92")]
GLASS = [hexc("#e2f6ff"), hexc("#a9ddf7"), hexc("#7cbde6")]
FRAME = hexc("#fffaf0")
WOOD = [hexc(c) for c in ("#e3ac72", "#c98d55", "#a56c3c", "#7f4f2b")]
ROOF = [hexc(c) for c in ("#ffb3a1", "#f78c79", "#e06c62", "#bd5153", "#9c4148")]
FLOWERS = [hexc("#ff8fb8"), hexc("#ff6b6b"), hexc("#ffd84d"), hexc("#ffffff")]
STEM = hexc("#6fbf4f")
VINE = [hexc("#9bdb5a"), hexc("#6fbf4f"), hexc("#4a9a45")]


def window(art, x0, y0, x1, y1, box=True):
    art.rect(x0, y0, x1, y1, FRAME)
    for gx0, gx1 in ((x0 + 2, (x0 + x1) // 2 - 1), ((x0 + x1) // 2 + 1, x1 - 2)):
        for gy0, gy1 in ((y0 + 2, (y0 + y1) // 2 - 1), ((y0 + y1) // 2 + 1, y1 - 2)):
            art.rect(gx0, gy0, gx1, gy1, GLASS[1])
            art.rect(gx0, gy1 - 1, gx1, gy1, GLASS[2])
            art.px(gx0 + 1, gy0 + 1, GLASS[0])
            art.px(gx0 + 2, gy0 + 1, GLASS[0])
    if box:
        art.rect(x0 - 2, y1 + 1, x1 + 2, y1 + 5, WOOD[2])
        art.rect(x0 - 2, y1 + 1, x1 + 2, y1 + 1, WOOD[1])
        for x in range(x0 - 1, x1 + 2):
            k = h2(x, y1, 3)
            art.px(x, y1, STEM if k < 0.4 else FLOWERS[int(k * 7) % 4])
            if k > 0.6:
                art.px(x, y1 - 1, FLOWERS[int(k * 11) % 4])


def shingles(art, x0, y0, x1, y1, slant, pal=ROOF):
    """Roof face as a trapezoid narrowing by `slant` px per side towards the top,
    filled with staggered rounded shingles."""
    for y in range(y0, y1 + 1):
        f = (y1 - y) / max(1, y1 - y0)
        lx, rx = x0 + slant * f, x1 - slant * f
        row = (y - y0) // 6
        for x in range(int(lx), int(rx) + 1):
            col = (x + (row % 2) * 4) % 8
            inrow = (y - y0) % 6
            tone = 1 if inrow < 3 else 2
            if inrow == 5 or col == 0:
                tone = 3
            if inrow == 0 and col not in (0, 7):
                tone = 0
            if x < lx + 2 or x > rx - 2:
                tone = 3
            art.px(x, y, pal[tone])


def cottage(name):
    """Two storeys: front door and two windows downstairs, three windows and a
    little flower balcony upstairs, under a shingled roof."""
    w, h = 240, 280
    art = Art(w, h)
    L, R, base = 28, 212, 260
    mid, top = 186, 112

    def wall(y0, y1, shade_from):
        art.rect(L, y0, R, y1, WALL[0])
        for y in range(y0, y1 + 1):
            for x in range(L, R + 1):
                if h2(x, y, 1) < 0.05:
                    art.px(x, y, WALL[1])
                if x > shade_from and (x - shade_from) / (R - shade_from) > 0.5 + h2(x, y, 2) * 0.45:
                    art.px(x, y, WALL[1])
        art.rect(L, y0, L + 4, y1, TIMBER[0])
        art.rect(R - 4, y0, R, y1, TIMBER[1])

    wall(top, mid, 160)
    wall(mid, base, 160)
    art.rect(L, top, R, top + 4, TIMBER[0])
    art.rect(L - 3, mid - 3, R + 3, mid + 2, TIMBER[0])
    art.rect(L - 3, mid + 2, R + 3, mid + 3, TIMBER[1])
    for x in range(L + 4, R - 4, 26):
        art.rect(x, top + 5, x + 1, mid - 4, TIMBER[0])
    art.rect(L, top + 5, R, top + 7, WALL[2])
    # stone foundation
    art.rect(L - 5, base - 2, R + 5, base + 11, STONE[1])
    for y in range(base - 2, base + 12):
        for x in range(L - 5, R + 6):
            if (y - base + 2) % 6 == 0 or (x + ((y - base + 2) // 6) * 7) % 14 == 0:
                art.px(x, y, STONE[2])
            elif h2(x, y, 4) < 0.2:
                art.px(x, y, STONE[0])
    # front door
    dx0, dx1, dtop = 105, 135, 212
    cx, r = (dx0 + dx1) / 2, (dx1 - dx0) / 2
    for y in range(dtop, base):
        for x in range(dx0, dx1 + 1):
            if y < dtop + r and (x - cx) ** 2 + (y - dtop - r) ** 2 > (r + 0.5) ** 2:
                continue
            edge = x in (dx0, dx1) or (y < dtop + r and (x - cx) ** 2 + (y - dtop - r) ** 2 > (r - 2) ** 2)
            art.px(x, y, WOOD[3] if edge else WOOD[1] if (x - dx0) % 7 else WOOD[2])
    art.rect(dx1 - 7, 236, dx1 - 6, 238, hexc("#ffd84d"))
    art.rect(dx0 - 6, base, dx1 + 6, base + 7, STONE[0])
    art.rect(dx0 - 6, base + 6, dx1 + 6, base + 7, STONE[2])
    window(art, 46, 206, 82, 236)
    window(art, 158, 206, 194, 236)
    # upstairs windows and a small balcony
    window(art, 48, 132, 76, 160)
    window(art, 164, 132, 192, 160)
    window(art, 106, 128, 134, 160, box=False)
    art.rect(98, 162, 142, 165, WOOD[1])
    for x in range(100, 142, 5):
        art.rect(x, 166, x + 1, 176, WOOD[2])
    art.rect(98, 176, 142, 178, WOOD[1])
    for x in range(99, 142):
        k = h2(x, 3, 12)
        if k < 0.6:
            art.px(x, 161, FLOWERS[int(k * 9) % 4] if k < 0.3 else VINE[0])
    # roof and chimney
    shingles(art, 10, 40, 230, 114, 36)
    art.rect(10, 113, 230, 116, ROOF[4])
    art.rect(166, 10, 190, 56, hexc("#c97a5a"))
    for y in range(10, 57):
        for x in range(166, 191):
            if (y - 10) % 6 == 0 or (x + ((y - 10) // 6) * 5) % 10 == 0:
                art.px(x, y, hexc("#a45c45"))
    art.rect(163, 5, 193, 11, STONE[1])
    art.rect(163, 5, 193, 6, STONE[0])
    # climbing vine on the left wall
    for k in range(6):
        x, y = L + 4 + k * 3, base
        while y > mid - 20 + h2(k, 0, 5) * 40:
            art.px(x, y, VINE[int(h2(x, y, 6) * 3)])
            if h2(x, y, 7) < 0.3:
                art.px(x + 1, y, VINE[0])
                art.px(x - 1, y - 1, FLOWERS[0] if h2(x, y, 8) < 0.3 else VINE[1])
            x += int((h2(x, y, 9) - 0.5) * 3)
            y -= 1
    art.outline()
    for x in range(L - 8, R + 9):
        if dx0 - 10 <= x <= dx1 + 10:
            continue
        k = h2(x, 160, 10)
        art.px(x, base + 13, VINE[1])
        art.px(x, base + 14, VINE[2])
        if k < 0.75:
            art.px(x, base + 12, VINE[0] if k < 0.4 else FLOWERS[int(k * 13) % 4])
        if k < 0.3:
            art.px(x, base + 11, FLOWERS[int(k * 17) % 4])
    return art.trim_save(name)


def cottage_small(name):
    """The first house: one storey, a front door, two windows and a dormer."""
    w, h = 240, 214
    art = Art(w, h)
    L, R, top, base = 28, 212, 122, 194
    art.rect(L, top, R, base, WALL[0])
    for y in range(top, base + 1):
        for x in range(L, R + 1):
            if h2(x, y, 1) < 0.05:
                art.px(x, y, WALL[1])
            if x > 160 and (x - 160) / (R - 160) > 0.5 + h2(x, y, 2) * 0.45:
                art.px(x, y, WALL[1])
    art.rect(L, top, R, top + 4, TIMBER[0])
    art.rect(L, top, L + 4, base, TIMBER[0])
    art.rect(R - 4, top, R, base, TIMBER[1])
    art.rect(L, top + 5, R, top + 8, WALL[2])
    # stone foundation
    art.rect(L - 5, base - 2, R + 5, base + 11, STONE[1])
    for y in range(base - 2, base + 12):
        for x in range(L - 5, R + 6):
            if (y - base + 2) % 6 == 0 or (x + ((y - base + 2) // 6) * 7) % 14 == 0:
                art.px(x, y, STONE[2])
            elif h2(x, y, 4) < 0.2:
                art.px(x, y, STONE[0])
    # arched door and step
    dx0, dx1, dtop = 105, 135, 144
    cx, r = (dx0 + dx1) / 2, (dx1 - dx0) / 2
    for y in range(dtop, base):
        for x in range(dx0, dx1 + 1):
            if y < dtop + r and (x - cx) ** 2 + (y - dtop - r) ** 2 > (r + 0.5) ** 2:
                continue
            edge = x in (dx0, dx1) or (y < dtop + r and (x - cx) ** 2 + (y - dtop - r) ** 2 > (r - 2) ** 2)
            art.px(x, y, WOOD[3] if edge else WOOD[1] if (x - dx0) % 7 else WOOD[2])
    art.rect(dx1 - 7, 170, dx1 - 6, 172, hexc("#ffd84d"))
    art.rect(dx0 - 6, base, dx1 + 6, base + 7, STONE[0])
    art.rect(dx0 - 6, base + 6, dx1 + 6, base + 7, STONE[2])
    window(art, 46, 140, 82, 170)
    window(art, 158, 140, 194, 170)
    # roof with a dormer and chimney
    shingles(art, 10, 44, 230, 124, 34)
    art.rect(10, 123, 230, 126, ROOF[4])
    art.rect(68, 70, 104, 106, WALL[0])
    art.rect(68, 70, 71, 106, TIMBER[0])
    art.rect(101, 70, 104, 106, TIMBER[1])
    window(art, 75, 78, 97, 100, box=False)
    for y in range(54, 72):
        half = (y - 54) * 1.3
        for x in range(int(86 - half), int(86 + half) + 1):
            art.px(x, y, ROOF[1] if x < 86 else ROOF[2])
            if y == 71 or abs(abs(x - 86) - half) < 1:
                art.px(x, y, ROOF[3])
    art.rect(166, 14, 190, 60, hexc("#c97a5a"))
    for y in range(14, 61):
        for x in range(166, 191):
            if (y - 14) % 6 == 0 or (x + ((y - 14) // 6) * 5) % 10 == 0:
                art.px(x, y, hexc("#a45c45"))
    art.rect(163, 9, 193, 15, STONE[1])
    art.rect(163, 9, 193, 10, STONE[0])
    # climbing vine on the left wall
    for k in range(6):
        x, y = L + 4 + k * 3, base
        while y > top + 4 + h2(k, 0, 5) * 26:
            art.px(x, y, VINE[int(h2(x, y, 6) * 3)])
            if h2(x, y, 7) < 0.3:
                art.px(x + 1, y, VINE[0])
                art.px(x - 1, y - 1, FLOWERS[0] if h2(x, y, 8) < 0.3 else VINE[1])
            x += int((h2(x, y, 9) - 0.5) * 3)
            y -= 1
    art.outline()
    # flower beds along the front, drawn after the outline so they read as separate plants
    for x in range(L - 8, R + 9):
        if dx0 - 10 <= x <= dx1 + 10:
            continue
        k = h2(x, 160, 10)
        art.px(x, base + 13, VINE[1])
        art.px(x, base + 14, VINE[2])
        if k < 0.75:
            art.px(x, base + 12, VINE[0] if k < 0.4 else FLOWERS[int(k * 13) % 4])
        if k < 0.3:
            art.px(x, base + 11, FLOWERS[int(k * 17) % 4])
    return art.trim_save(name)


def tent(name):
    """The very first home: a striped canvas tent with the flap tied open."""
    w, h = 112, 92
    art = Art(w, h)
    canvas = [hexc("#fff4e0"), hexc("#f3dfc0"), hexc("#ffc2d4"), hexc("#f59ab6")]
    apex, base, half = (56, 14), 84, 50
    for y in range(apex[1], base + 1):
        f = (y - apex[1]) / (base - apex[1])
        span = half * f
        for x in range(int(56 - span), int(56 + span) + 1):
            rel = (x - 56) / max(1, span)
            stripe = int((rel + 1) * 4) % 2
            c = canvas[2 if stripe else 0] if rel < 0.35 else canvas[3 if stripe else 1]
            art.px(x, y, c)
    # open flap: a dark doorway with the canvas tied back on both sides
    for y in range(46, base + 1):
        f = (y - 46) / (base - 46)
        span = 4 + f * 15
        for x in range(int(56 - span), int(56 + span) + 1):
            art.px(x, y, hexc("#6b4a3a") if y > 52 else hexc("#8a6248"))
    for side in (-1, 1):
        for y in range(48, base + 1):
            f = (y - 48) / (base - 48)
            x = 56 + side * (5 + f * 16)
            art.rect(min(x, x + side * 3), y, max(x, x + side * 3), y, canvas[1])
        art.rect(56 + side * 12 - 1, 64, 56 + side * 12 + 1, 66, WOOD[2])
    # ridge pole, flag and guy ropes
    art.rect(55, 2, 56, 16, WOOD[3])
    for y in range(2, 9):
        art.rect(57, y, 57 + (9 - y) * 2, y, hexc("#ffad5c") if y < 6 else hexc("#ff8fb8"))
    for side in (-1, 1):
        for k in range(26):
            art.px(56 + side * (12 + k * 1.6), 22 + k * 2.4, WOOD[2])
        art.rect(56 + side * 54 - 1, 82, 56 + side * 54 + 1, 86, WOOD[3])
    art.rect(6, base, w - 7, base + 2, hexc("#c9a477"))
    art.outline()
    return art.trim_save(name)


def windmill(name):
    w, h = 96, 150
    art = Art(w, h)
    for y in range(52, 146):
        f = (y - 52) / 94
        lx, rx = 33 - f * 11, 63 + f * 11
        for x in range(int(lx), int(rx) + 1):
            rel = (x - lx) / (rx - lx)
            tone = 0 if rel < 0.35 else 1 if rel < 0.75 else 2
            if h2(x, y, 3) < 0.06:
                tone = min(3, tone + 1)
            art.px(x, y, WALL[tone])
    art.rect(20, 140, 76, 147, STONE[1])
    art.rect(20, 140, 76, 141, STONE[0])
    for y in range(122, 141):
        for x in range(41, 56):
            if y < 128 and (x - 48) ** 2 + (y - 128) ** 2 > 7.5 ** 2:
                continue
            art.px(x, y, WOOD[1] if (x - 41) % 5 else WOOD[2])
    window(art, 42, 86, 54, 98, box=False)
    for y in range(26, 56):
        f = (y - 26) / 30
        half = 6 + f * 22
        for x in range(int(48 - half), int(48 + half) + 1):
            rel = (x - 48 + half) / (2 * half)
            row = (y - 26) // 5
            tone = 1 if rel < 0.4 else 2 if rel < 0.8 else 3
            if (y - 26) % 5 == 4:
                tone = 3
            art.px(x, y, [hexc("#b9b1ba"), hexc("#a097a4"), hexc("#857b8b"), hexc("#6a6172")][tone])
    art.rect(45, 44, 51, 50, WOOD[3])
    art.outline()
    art.trim_save(name)

    # Blades are a separate image so the scene can spin them around the hub.
    b = Art(104, 104)
    c = 52
    for arm in range(4):
        sail = Art(104, 104)
        sail.rect(c - 1, c - 50, c + 1, c, WOOD[2])
        for y in range(c - 48, c - 10):
            for x in range(c + 2, c + 15):
                lattice = (y - (c - 48)) % 6 == 0 or x in (c + 2, c + 14) or x == c + 8
                sail.px(x, y, WOOD[1] if lattice else hexc("#fff1d6") if (x + y) % 7 else hexc("#f1dcb6"))
        rotated = sail.img.rotate(-90 * arm, resample=Image.NEAREST, center=(c, c))
        b.img.alpha_composite(rotated)
    b.d = ImageDraw.Draw(b.img)
    b.rect(c - 4, c - 4, c + 4, c + 4, WOOD[3])
    b.rect(c - 2, c - 2, c + 2, c + 2, hexc("#ffd84d"))
    b.outline()
    b.img.save(OUT / "windmill_blades.png")


def scarecrow(name):
    w, h = 46, 66
    art = Art(w, h)
    art.rect(22, 22, 24, 64, WOOD[2])
    art.rect(6, 31, 40, 33, WOOD[2])
    shirt = [hexc("#ffb0c8"), hexc("#f58fae"), hexc("#d86f92")]
    art.rect(15, 29, 31, 47, shirt[0])
    art.rect(26, 29, 31, 47, shirt[1])
    art.rect(8, 29, 38, 35, shirt[0])
    art.rect(8, 34, 38, 35, shirt[2])
    for y in range(36, 47, 3):
        art.rect(17, y, 29, y, shirt[2])
    straw = [hexc("#fff1a0"), hexc("#f2cf5b")]
    for x in (5, 6, 39, 40):
        for y in range(30, 37):
            art.px(x, y, straw[(x + y) % 2])
    for x in range(16, 31):
        art.px(x, 48, straw[x % 2])
        art.px(x, 49, straw[(x + 1) % 2])
    for y in range(13, 28):
        for x in range(16, 31):
            if (x - 23) ** 2 + (y - 20) ** 2 <= 7.5 ** 2:
                art.px(x, y, hexc("#f1d6a6") if x < 26 else hexc("#ddbd8a"))
    art.rect(20, 19, 20, 20, OUTLINE)
    art.rect(26, 19, 26, 20, OUTLINE)
    for x in range(20, 27):
        art.px(x, 24 if x in (20, 26) else 25, OUTLINE)
    art.rect(10, 12, 36, 14, straw[1])
    art.rect(15, 4, 31, 12, straw[0])
    art.rect(15, 10, 31, 11, hexc("#ff6b6b"))
    art.outline()
    return art.trim_save(name)


def greenhouse(name):
    w, h = 108, 100
    art = Art(w, h)
    x0, x1, base, eave, apex = 10, 98, 96, 46, 12
    for y in range(apex, base + 1):
        for x in range(x0, x1 + 1):
            if y < eave and abs(x - 54) > (y - apex) * (44 / (eave - apex)):
                continue
            frame = (x - x0) % 15 == 0 or x in (x0, x1) or y in (eave, base, 72) or (y < eave and abs(abs(x - 54) - (y - apex) * (44 / (eave - apex))) < 1.2)
            if frame:
                art.px(x, y, hexc("#f4f8f6") if x < 60 else hexc("#cdd9d6"))
                continue
            glint = (x - y) % 23 < 3 and y < 70
            art.px(x, y, GLASS[0] if glint else hexc("#c9eef0") if y < 72 else hexc("#b2e3e2"))
    for x in range(x0 + 3, x1 - 2):
        if 46 <= x <= 62:
            continue
        k = h2(x, 1, 21)
        top = 80 - int(k * 10)
        for y in range(top, 92):
            art.px(x, y, VINE[int(h2(x, y, 22) * 3)] if y < 88 else hexc("#d68b5e"))
        if k < 0.2:
            art.px(x, top, FLOWERS[int(k * 20) % 4])
    art.rect(47, 62, 61, 96, hexc("#f4f8f6"))
    art.rect(49, 64, 59, 95, hexc("#bfe9ea"))
    art.outline()
    return art.trim_save(name)


def lamp(name):
    art = Art(22, 72)
    post = [hexc("#5d5a6e"), hexc("#3f3c50")]
    art.rect(10, 20, 12, 66, post[0])
    art.rect(12, 20, 12, 66, post[1])
    art.rect(7, 64, 15, 69, post[1])
    art.rect(5, 6, 17, 20, post[1])
    art.rect(7, 8, 15, 18, hexc("#ffe9a8"))
    art.rect(8, 9, 10, 12, hexc("#fffbe8"))
    for y in range(1, 7):
        art.rect(11 - y, y, 11 + y, y, post[0])
    art.outline()
    return art.trim_save(name)


def signpost(name):
    art = Art(44, 56)
    art.rect(19, 8, 22, 54, WOOD[2])
    art.rect(19, 8, 19, 54, WOOD[1])
    for y0, left in ((10, False), (24, True)):
        for y in range(y0, y0 + 9):
            mid = y0 + 4
            tip = 4 - abs(y - mid)
            xs = range(4 - tip, 34) if left else range(8, 38 + tip)
            for x in xs:
                art.px(x, y, WOOD[0] if y < mid else WOOD[1])
        art.rect(10, y0 + 4, 30, y0 + 4, WOOD[2])
    art.outline()
    return art.trim_save(name)


def picnic(name):
    art = Art(76, 40)
    pink, white, shade = hexc("#ffb8cf"), hexc("#fff6f8"), hexc("#f293b3")
    for y in range(4, 36):
        skew = (36 - y) * 0.25
        for x in range(int(4 + skew), int(68 + skew)):
            check = ((x - int(skew)) // 6 + (y // 6)) % 2
            c = pink if check else white
            if ((x - int(skew)) // 6) % 2 and (y // 6) % 2:
                c = shade
            art.px(x, y, c)
    art.outline(hexc("#d77a9a"))
    art.trim_save(name)
    b = Art(26, 22)
    for y in range(8, 21):
        for x in range(2, 24):
            b.px(x, y, WOOD[1] if (x + y) % 3 else WOOD[2])
    b.rect(2, 8, 23, 10, WOOD[0])
    b.rect(4, 6, 21, 8, hexc("#ff6b6b"))
    b.rect(6, 6, 8, 8, white)
    b.rect(12, 6, 14, 8, white)
    for x in range(6, 20):
        b.px(x, 6 - int(4 * (1 - ((x - 13) / 7) ** 2)), WOOD[2])
    b.outline()
    b.trim_save("basket")


def dock(name):
    art = Art(76, 46)
    for y in range(6, 28):
        for x in range(4, 72):
            plank = (x - 4) // 7
            c = WOOD[0] if plank % 2 else WOOD[1]
            if (x - 4) % 7 == 0:
                c = WOOD[2]
            if h2(plank, y // 4, 3) < 0.1:
                c = WOOD[2]
            art.px(x, y, c)
    art.rect(4, 28, 71, 31, WOOD[3])
    for x in (8, 38, 66):
        art.rect(x - 2, 30, x + 2, 44, WOOD[3])
        art.rect(x - 2, 30, x - 1, 44, WOOD[2])
    art.outline()
    return art.trim_save(name)


def bridge_arch(name):
    w, h = 120, 60
    art = Art(w, h)
    top = lambda x: 30 - 14 * math.sin(math.pi * x / (w - 1))
    for x in range(w):
        t = top(x)
        for y in range(int(t), int(t) + 9):
            art.px(x, y, WOOD[1] if x % 7 else WOOD[2])
        for y in range(int(t) + 9, int(t) + 13):
            art.px(x, y, WOOD[3])
        art.px(x, int(t) - 12, WOOD[0])
        art.px(x, int(t) - 11, WOOD[2])
    for x in range(4, w - 3, 14):
        t = top(x)
        art.rect(x - 1, t - 12, x + 1, t, WOOD[2])
        art.rect(x - 1, t - 12, x - 1, t, WOOD[0])
    art.outline()
    return art.trim_save(name)


def waterfall(name):
    w, h = 104, 92
    art = Art(w, h)
    fall = [hexc("#ffffff"), hexc("#dcfaff"), hexc("#a3efe2"), hexc("#62d4d6"), hexc("#3aafc4")]
    for y in range(0, 74):
        for x in range(18, 86):
            streak = (x * 5 + (x // 3)) % 7
            tone = 1 if streak == 0 else 2 if streak < 3 else 3
            if x < 22 or x > 82:
                tone = 4
            if y < 4:
                tone = 2
            art.px(x, y, fall[tone])
    for k in range(40):
        cx = 14 + h2(k, 1, 5) * 76
        cy = 72 + h2(k, 2, 5) * 12
        r = 3 + h2(k, 3, 5) * 5
        for y in range(int(cy - r), int(cy + r) + 1):
            for x in range(int(cx - r), int(cx + r) + 1):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                    art.px(x, y, fall[0] if y < cy else fall[1])
    art.outline(hexc("#3aafc4"))
    return art.trim_save(name)


def lily(name):
    art = Art(18, 12)
    for y in range(2, 11):
        for x in range(1, 17):
            if ((x - 8.5) / 8) ** 2 + ((y - 6) / 4.5) ** 2 <= 1 and not (x > 8 and abs(y - 6) < 1 and x < 15):
                art.px(x, y, hexc("#86cc66") if y < 6 else hexc("#5fae58"))
    art.rect(5, 3, 6, 4, hexc("#ffb3cf"))
    art.px(5, 3, hexc("#ffffff"))
    art.outline(hexc("#3d8344"))
    return art.trim_save(name)


def ducks():
    for name, body, w, h in (("duck", (hexc("#ffffff"), hexc("#dfe6ee")), 18, 14), ("duckling", (hexc("#fff08a"), hexc("#f2cf5b")), 12, 10)):
        art = Art(w, h)
        s = w / 18
        for y in range(h):
            for x in range(w):
                if ((x - 8 * s) / (7 * s)) ** 2 + ((y - 9 * s) / (4 * s)) ** 2 <= 1:
                    art.px(x, y, body[0] if y < 9 * s else body[1])
                if (x - 13 * s) ** 2 + (y - 4.5 * s) ** 2 <= (3.2 * s) ** 2:
                    art.px(x, y, body[0])
        art.px(14 * s, 4 * s, OUTLINE)
        art.rect(16 * s, 4.5 * s, 17.5 * s, 5.5 * s, hexc("#ff9a3d"))
        art.outline()
        art.img.crop(art.img.getbbox()).save(OUT / f"{name}.png")


def fence(name, direction):
    """One tile-long segment; Tiled places them a tile apart, so the far post
    of one segment lands on the near post of the next."""
    if direction == "h":
        art = Art(38, 28)
        for y in (9, 16):
            art.rect(3, y, 34, y + 2, WOOD[0])
            art.rect(3, y + 2, 34, y + 2, WOOD[2])
        for x in (3, 34):
            art.rect(x - 1, 4, x + 1, 26, WOOD[1])
            art.rect(x - 1, 4, x - 1, 26, WOOD[0])
    else:
        art = Art(10, 60)
        for x in (3, 6):
            art.rect(x, 10, x, 52, WOOD[0] if x == 3 else WOOD[2])
        for y in (6, 38):
            art.rect(3, y, 6, y + 20, WOOD[1])
            art.rect(3, y, 3, y + 20, WOOD[0])
    art.outline()
    art.img.save(OUT / f"{name}.png")
    return art.img.size


def mailbox(name):
    art = Art(22, 40)
    art.rect(10, 16, 12, 38, WOOD[2])
    art.rect(3, 4, 19, 16, hexc("#ff9cc2"))
    art.rect(3, 4, 19, 6, hexc("#ffc4da"))
    art.rect(14, 14, 19, 16, hexc("#e0729c"))
    art.rect(8, 8, 14, 12, hexc("#ffffff"))
    art.rect(19, 2, 20, 9, hexc("#ff6b6b"))
    art.outline()
    return art.trim_save(name)


# ---------- furniture (indoors, against a back wall seen from the front) ----------

CURTAIN = [hexc("#fffaf2"), hexc("#f2e4d6"), hexc("#f6a06a")]
PINK = [hexc("#ffc2d4"), hexc("#f59ab6"), hexc("#d97598"), hexc("#b85b7d")]
ORANGE = [hexc("#ffd29a"), hexc("#ffad5c"), hexc("#ee8a3a")]


def window_curtain(name):
    art = Art(84, 66)
    art.rect(14, 8, 70, 58, WOOD[2])
    art.rect(17, 11, 67, 55, hexc("#bfe8ff"))
    for y in range(34, 56):
        for x in range(17, 68):
            art.px(x, y, hexc("#9fdc7a") if y > 40 + 3 * math.sin(x / 7) else hexc("#7cc06a"))
    art.rect(17, 11, 67, 14, hexc("#e8f6ff"))
    art.rect(41, 11, 43, 55, WOOD[2])
    art.rect(17, 32, 67, 33, WOOD[2])
    art.rect(8, 4, 76, 6, WOOD[3])
    for side in (0, 1):
        for y in range(7, 62):
            width = 12 - (6 if 38 < y < 44 else 0) + (3 if y > 50 else 0)
            for i in range(width):
                x = 6 + i if side == 0 else 78 - i
                c = CURTAIN[0] if (x // 2) % 2 else CURTAIN[1]
                if y % 8 == 0 and i % 3 == 1:
                    c = CURTAIN[2]
                art.px(x, y, c)
        art.rect(6 if side == 0 else 72, 40, 12 if side == 0 else 78, 42, CURTAIN[2])
    art.rect(10, 58, 74, 61, WOOD[1])
    art.outline()
    return art.trim_save(name)


def window_round(name):
    art = Art(40, 40)
    for y in range(40):
        for x in range(40):
            d = math.hypot(x - 19.5, y - 19.5)
            if d < 18:
                art.px(x, y, WOOD[1] if d > 14 else hexc("#bfe8ff") if y < 20 else hexc("#9fdc7a"))
    art.rect(19, 5, 20, 34, WOOD[2])
    art.rect(5, 19, 34, 20, WOOD[2])
    art.outline()
    return art.trim_save(name)


def shelf_coats(name):
    art = Art(76, 70)
    art.rect(4, 14, 72, 18, WOOD[1])
    art.rect(4, 18, 72, 19, WOOD[3])
    for x0, x1 in ((6, 10), (66, 70)):
        art.rect(x0, 19, x1, 28, WOOD[2])
    books = [hexc("#5aa9e6"), hexc("#ff6b6b"), hexc("#6fbf4f"), hexc("#ffd84d"), hexc("#b47ad6")]
    x = 14
    for k in range(9):
        bw = 3 + int(h2(k, 1, 40) * 3)
        bh = 8 + int(h2(k, 2, 40) * 5)
        art.rect(x, 14 - bh, x + bw - 1, 13, books[k % 5])
        art.rect(x, 14 - bh, x, 13, hexc("#ffffff") if k % 2 else books[(k + 1) % 5])
        x += bw + 1
    art.rect(8, 30, 68, 32, WOOD[1])
    coats = [PINK, [hexc("#b6e46a"), hexc("#86c955"), hexc("#5fae58")], [hexc("#fff08a"), hexc("#f2cf5b"), hexc("#d9a93b")]]
    for k, pal in enumerate(coats):
        cx = 18 + k * 20
        art.rect(cx - 1, 32, cx, 35, WOOD[3])
        for y in range(35, 66):
            half = 4 + (y - 35) * 0.18
            for x in range(int(cx - half), int(cx + half) + 1):
                art.px(x, y, pal[0] if x < cx - 1 else pal[1] if x < cx + 3 else pal[2])
    art.outline()
    return art.trim_save(name)


def picture(name, flower=True):
    art = Art(30, 34)
    art.rect(2, 2, 27, 31, WOOD[2])
    art.rect(5, 5, 24, 28, hexc("#fff6e2"))
    if flower:
        art.rect(14, 16, 15, 26, hexc("#6fbf4f"))
        for dx, dy in ((0, -3), (-3, 0), (3, 0), (0, 3), (-2, -2), (2, -2), (-2, 2), (2, 2)):
            art.rect(14 + dx, 12 + dy, 15 + dx, 13 + dy, PINK[1])
        art.rect(14, 12, 15, 13, hexc("#ffd84d"))
    else:
        art.rect(6, 6, 23, 27, hexc("#bfe8ff"))
        art.rect(9, 14, 14, 27, hexc("#ffd84d"))
        art.rect(16, 15, 21, 27, hexc("#ffad5c"))
        art.rect(13, 9, 17, 12, hexc("#ff8fb8"))
    art.outline()
    return art.trim_save(name)


def fireplace(name):
    art = Art(92, 104)
    for y in range(10, 100):
        for x in range(8, 84):
            row = (y - 10) // 7
            seam = (y - 10) % 7 == 0 or (x + row * 9) % 18 == 0
            art.px(x, y, STONE[2] if seam else STONE[0] if h2(x // 3, y // 3, 7) < 0.4 else STONE[1])
    art.rect(2, 40, 90, 47, WOOD[1])
    art.rect(2, 46, 90, 47, WOOD[3])
    brick = [hexc("#e0805a"), hexc("#c9643f"), hexc("#a24c31")]
    for y in range(54, 100):
        for x in range(22, 70):
            d = math.hypot(x - 46, max(0, 72 - y))
            if d < 24:
                inner = d < 18
                if inner:
                    glow = 1 - (100 - y) / 46
                    art.px(x, y, hexc("#3a2418") if y < 80 else hexc("#ffb347") if glow > 0.7 and abs(x - 46) < 12 else hexc("#5a3422"))
                else:
                    art.px(x, y, brick[0] if ((x // 4) + (y // 3)) % 2 else brick[1])
    for k in range(3):
        art.rect(32 + k * 9, 92, 40 + k * 9, 96, WOOD[2])
        art.rect(32 + k * 9, 92, 40 + k * 9, 92, WOOD[1])
    # mantel decorations
    art.rect(14, 30, 22, 39, hexc("#6fbf4f"))
    art.rect(16, 26, 20, 30, hexc("#86cc66"))
    art.rect(36, 28, 50, 39, WOOD[2])
    art.rect(38, 30, 48, 37, hexc("#ffc2d4"))
    art.rect(62, 32, 74, 39, hexc("#d68b5e"))
    art.rect(63, 25, 73, 32, hexc("#86cc66"))
    art.outline()
    return art.trim_save(name)


def stairs(name, up=True):
    w, h = 74, 150 if up else 74
    art = Art(w, h)
    if up:
        steps = 9
        for k in range(steps):
            y1 = h - 4 - k * 15
            x0 = 6 + k * 1
            art.rect(x0, y1 - 14, w - 10, y1, WOOD[1])
            art.rect(x0, y1 - 14, w - 10, y1 - 12, WOOD[0])
            art.rect(x0, y1 - 1, w - 10, y1, WOOD[3])
        art.rect(w - 10, 4, w - 4, h - 4, WOOD[2])
        for k in range(steps):
            x = 4 + k
            y = h - 30 - k * 15
            art.rect(x, y, x + 2, y + 24, WOOD[2])
        for y in range(6, h - 28):
            art.rect(3 + (h - 28 - y) // 15, y, 5 + (h - 28 - y) // 15, y, WOOD[0])
    else:
        art.rect(4, 4, w - 4, h - 4, hexc("#5a3422"))
        for k in range(5):
            y = 10 + k * 12
            art.rect(10, y, w - 10, y + 7, WOOD[1 + (k % 2)])
            art.rect(10, y, w - 10, y + 1, WOOD[0])
        for x in (4, w - 6):
            art.rect(x, 0, x + 2, h - 4, WOOD[2])
        art.rect(4, 0, w - 4, 2, WOOD[1])
    art.outline()
    art.img.save(OUT / f"{name}.png")
    return art.img.size


def rug(name, round_=False):
    w, h = (96, 52) if not round_ else (88, 48)
    art = Art(w, h)
    for y in range(h):
        for x in range(w):
            if round_:
                inside = ((x - w / 2 + 0.5) / (w / 2 - 2)) ** 2 + ((y - h / 2 + 0.5) / (h / 2 - 2)) ** 2 <= 1
                ring = ((x - w / 2 + 0.5) / (w / 2 - 8)) ** 2 + ((y - h / 2 + 0.5) / (h / 2 - 6)) ** 2 > 1
            else:
                inside = 3 <= x < w - 3 and 2 <= y < h - 2
                ring = x < 9 or x >= w - 9 or y < 7 or y >= h - 7
            if not inside:
                continue
            diamond = (abs(x - w / 2) / 2 + abs(y - h / 2)) % 10 < 2
            art.px(x, y, PINK[2] if ring and (x + y) % 4 < 2 else PINK[1] if ring else PINK[3] if diamond else PINK[0])
    if not round_:
        for x in range(4, w - 4, 3):
            art.px(x, 0, PINK[0])
            art.px(x, h - 1, PINK[0])
    art.trim_save(name)


def table_round(name):
    art = Art(86, 58)
    for y in range(36, 56):
        for x in (20, 21, 22, 23, 62, 63, 64, 65):
            art.px(x, y, WOOD[2] if x % 4 else WOOD[3])
    for y in range(8, 40):
        for x in range(4, 82):
            top = ((x - 43) / 38) ** 2 + ((y - 22) / 13) ** 2 <= 1
            edge = ((x - 43) / 38) ** 2 + ((y - 26) / 13) ** 2 <= 1
            if top:
                art.px(x, y, WOOD[0] if y < 18 else WOOD[1])
            elif edge:
                art.px(x, y, WOOD[2])
    for cx, food in ((24, hexc("#ffad5c")), (46, hexc("#ff6b6b"))):
        for y in range(14, 24):
            for x in range(cx - 9, cx + 10):
                if ((x - cx) / 9) ** 2 + ((y - 19) / 4.5) ** 2 <= 1:
                    art.px(x, y, hexc("#ffffff"))
                if ((x - cx) / 6) ** 2 + ((y - 17) / 3.5) ** 2 <= 1:
                    art.px(x, y, food if (x + y) % 3 else hexc("#ffd84d"))
    art.rect(60, 10, 68, 20, hexc("#ffffff"))
    art.rect(68, 13, 70, 16, hexc("#ffffff"))
    art.rect(61, 11, 67, 12, hexc("#c98d55"))
    art.rect(58, 6, 64, 10, hexc("#f2f6ff"))
    art.outline()
    return art.trim_save(name)


def bookcase(name):
    art = Art(62, 60)
    art.rect(4, 14, 58, 58, WOOD[1])
    art.rect(8, 18, 54, 34, WOOD[3])
    art.rect(8, 38, 54, 54, WOOD[3])
    books = [hexc("#5aa9e6"), hexc("#ff6b6b"), hexc("#6fbf4f"), hexc("#ffd84d"), hexc("#b47ad6"), hexc("#ff9cc2")]
    for row, y1 in ((0, 34), (1, 54)):
        x = 9
        k = 0
        while x < 52:
            bw = 3 + int(h2(k, row, 41) * 3)
            bh = 10 + int(h2(k, row + 5, 41) * 6)
            art.rect(x, y1 - bh, min(53, x + bw - 1), y1, books[(k + row) % 6])
            x += bw + 1
            k += 1
    art.rect(4, 12, 58, 14, WOOD[0])
    art.rect(12, 2, 20, 11, hexc("#e8e2da"))
    art.rect(13, -2, 19, 3, hexc("#86cc66"))
    art.rect(28, 5, 36, 11, hexc("#ffad5c"))
    art.rect(42, 6, 54, 11, hexc("#ff8fb8"))
    art.outline()
    return art.trim_save(name)


def hamper(name):
    art = Art(32, 40)
    for y in range(6, 38):
        for x in range(4, 28):
            art.px(x, y, WOOD[0] if (x + y // 2) % 4 < 2 else WOOD[1])
    art.rect(3, 5, 28, 8, WOOD[2])
    art.outline()
    return art.trim_save(name)


def pouf(name):
    art = Art(38, 32)
    for y in range(4, 30):
        for x in range(3, 35):
            art.px(x, y, PINK[0] if y < 12 else PINK[1] if x < 28 else PINK[2])
    art.rect(3, 11, 34, 12, PINK[2])
    for x in range(6, 34, 7):
        art.rect(x, 14, x, 28, PINK[2])
    art.outline()
    return art.trim_save(name)


def plant_pot(name):
    art = Art(30, 44)
    art.rect(8, 28, 22, 42, hexc("#d68b5e"))
    art.rect(7, 27, 23, 30, hexc("#e8a072"))
    canopy(art, [(10, 18, 7), (20, 17, 7), (15, 11, 8), (15, 22, 6)], LEAF, 30)
    art.outline()
    return art.trim_save(name)


def door_mat(name):
    art = Art(56, 20)
    for y in range(2, 18):
        for x in range(2, 54):
            art.px(x, y, hexc("#e9b97a") if (x + y) % 6 < 3 else hexc("#d9a35f"))
    art.outline(hexc("#a56c3c"))
    art.trim_save(name)


def bed_double(name):
    w, h = 128, 116
    art = Art(w, h)
    art.rect(8, 4, w - 9, 44, WOOD[1])
    art.rect(8, 4, w - 9, 8, WOOD[0])
    for x in (8, w - 15):
        art.rect(x, 0, x + 6, h - 4, WOOD[2])
        art.rect(x, 0, x + 6, 3, WOOD[0])
    for y in range(40, h - 14):
        for x in range(14, w - 15):
            fold = y < 58
            c = hexc("#fff6ee") if fold else PINK[0] if (x // 6 + y // 6) % 2 else PINK[1]
            if y > h - 26:
                c = PINK[2]
            art.px(x, y, c)
    for cx, pal in ((40, PINK), (88, ORANGE)):
        for y in range(28, 46):
            for x in range(cx - 20, cx + 21):
                if ((x - cx) / 20) ** 2 + ((y - 37) / 9) ** 2 <= 1:
                    art.px(x, y, pal[0] if y < 37 else pal[1])
    art.rect(8, h - 14, w - 9, h - 4, WOOD[1])
    art.rect(8, h - 14, w - 9, h - 12, WOOD[0])
    art.outline()
    return art.trim_save(name)


def nightstand(name):
    art = Art(34, 58)
    art.rect(4, 24, 30, 56, WOOD[1])
    art.rect(4, 24, 30, 26, WOOD[0])
    art.rect(7, 31, 27, 40, WOOD[2])
    art.rect(7, 44, 27, 53, WOOD[2])
    art.rect(16, 35, 18, 36, hexc("#ffd84d"))
    art.rect(16, 48, 18, 49, hexc("#ffd84d"))
    art.rect(15, 14, 19, 24, WOOD[3])
    for y in range(2, 15):
        half = 3 + (y - 2) * 0.6
        art.rect(17 - half, y, 17 + half, y, hexc("#fff1c4") if y < 10 else hexc("#ffe08a"))
    art.outline()
    return art.trim_save(name)


def wardrobe(name):
    art = Art(64, 108)
    art.rect(4, 6, 60, 104, WOOD[1])
    art.rect(2, 2, 62, 8, WOOD[2])
    art.rect(8, 12, 30, 96, WOOD[0])
    art.rect(34, 12, 56, 96, WOOD[0])
    for x0 in (8, 34):
        art.rect(x0 + 3, 16, x0 + 19, 50, WOOD[1])
        art.rect(x0 + 3, 56, x0 + 19, 92, WOOD[1])
    art.rect(28, 52, 29, 58, hexc("#ffd84d"))
    art.rect(35, 52, 36, 58, hexc("#ffd84d"))
    art.rect(6, 98, 10, 106, WOOD[3])
    art.rect(54, 98, 58, 106, WOOD[3])
    art.outline()
    return art.trim_save(name)


def sleeping_bag(name, pal):
    art = Art(40, 74)
    for y in range(4, 72):
        for x in range(4, 36):
            if y < 12 and ((x - 20) / 16) ** 2 + ((y - 12) / 8) ** 2 > 1:
                continue
            quilt = (y - 4) % 10 == 0
            art.px(x, y, pal[2] if quilt else pal[0] if x < 24 else pal[1])
    for y in range(8, 22):
        for x in range(9, 31):
            if ((x - 20) / 11) ** 2 + ((y - 15) / 6.5) ** 2 <= 1:
                art.px(x, y, hexc("#fffaf2") if y < 16 else hexc("#efe6da"))
    art.rect(4, 26, 35, 29, pal[2])
    art.outline()
    art.img.crop(art.img.getbbox()).save(OUT / f"{name}.png")


def lantern(name):
    art = Art(18, 26)
    art.rect(5, 6, 12, 22, hexc("#4e4a5c"))
    art.rect(6, 8, 11, 20, hexc("#ffe08a"))
    art.rect(7, 9, 8, 13, hexc("#fffbe8"))
    art.rect(4, 22, 13, 24, hexc("#3f3c50"))
    art.rect(6, 3, 11, 6, hexc("#3f3c50"))
    art.rect(8, 0, 9, 3, hexc("#3f3c50"))
    art.outline()
    return art.trim_save(name)


def crate(name):
    art = Art(40, 40)
    art.rect(4, 14, 36, 38, WOOD[1])
    for y in (14, 22, 30):
        art.rect(4, y, 36, y + 1, WOOD[3])
    art.rect(4, 14, 7, 38, WOOD[2])
    art.rect(33, 14, 36, 38, WOOD[2])
    art.rect(8, 6, 20, 14, hexc("#5aa9e6"))
    art.rect(8, 6, 20, 7, hexc("#ffffff"))
    for y in range(5, 14):
        for x in range(23, 33):
            if (x - 28) ** 2 + (y - 9.5) ** 2 <= 16:
                art.px(x, y, hexc("#ff6b6b") if x < 29 else hexc("#e04f4f"))
    art.rect(28, 3, 28, 5, WOOD[3])
    art.outline()
    return art.trim_save(name)


def sync_tiled():
    """Keep the Tiled tileset and map in step with the drawn images: real
    sizes for every image, and a tileset entry for any new one."""
    import re

    tsx_path = OUT.parent / "lulu_objects.tsx"
    tsx = tsx_path.read_text(encoding="utf-8")
    sizes = {p.stem: Image.open(p).size for p in OUT.glob("*.png")}
    for m in list(re.finditer(r' <tile id="\d+" type="([^"]+)">.*?</tile>\n', tsx)):
        if m.group(1) not in sizes:
            tsx = tsx.replace(m.group(0), "")
    ids = {m.group(2): int(m.group(1)) for m in re.finditer(r'<tile id="(\d+)" type="([^"]+)"', tsx)}
    for name in sorted(sizes):
        if name not in ids:
            ids[name] = max(ids.values(), default=-1) + 1
            tsx = tsx.replace("</tileset>", f' <tile id="{ids[name]}" type="{name}"><image source="objects/{name}.png" width="0" height="0"/></tile>\n</tileset>')
    for name, (w, h) in sizes.items():
        tsx = re.sub(rf'(source="objects/{name}\.png") width="\d+" height="\d+"', rf'\1 width="{w}" height="{h}"', tsx)
    tsx = re.sub(r'tilecount="\d+"', f'tilecount="{len(ids)}"', tsx)
    tsx = re.sub(r'tilewidth="\d+" tileheight="\d+"', f'tilewidth="{max(w for w, _ in sizes.values())}" tileheight="{max(h for _, h in sizes.values())}"', tsx, count=1)
    tsx_path.write_text(tsx, encoding="utf-8")

    tmx_path = OUT.parent / "lulu_home.tmx"
    tmx = tmx_path.read_text(encoding="utf-8")
    first = int(re.search(r'<tileset firstgid="(\d+)" source="lulu_objects.tsx"', tmx).group(1))
    by_gid = {first + i: sizes[n] for n, i in ids.items()}

    def fix(m):
        if int(m.group(2)) not in by_gid:
            return m.group(0)
        w, h = by_gid[int(m.group(2))]
        return f'{m.group(1)}gid="{m.group(2)}"{m.group(3)}width="{w}" height="{h}"'

    tmx = re.sub(r'(<object [^>]*?)gid="(\d+)"([^>]*?)width="[\d.]+" height="[\d.]+"', fix, tmx)
    tmx_path.write_text(tmx, encoding="utf-8")


if __name__ == "__main__":
    import sys

    only = set(sys.argv[1:])
    jobs = {
        "house_home": lambda: cottage("house_home"),
        "house_small": lambda: cottage_small("house_small"),
        "tent": lambda: tent("tent"),
        "windmill": lambda: windmill("windmill"),
        "scarecrow": lambda: scarecrow("scarecrow"),
        "greenhouse": lambda: greenhouse("greenhouse"),
        "lamp": lambda: lamp("lamp"),
        "signpost": lambda: signpost("signpost"),
        "picnic": lambda: picnic("picnic"),
        "dock": lambda: dock("dock"),
        "bridge": lambda: bridge_arch("bridge"),
        "waterfall": lambda: waterfall("waterfall"),
        "lily": lambda: lily("lily"),
        "ducks": ducks,
        "fence_h": lambda: fence("fence_h", "h"),
        "fence_v": lambda: fence("fence_v", "v"),
        "mailbox": lambda: mailbox("mailbox"),
        "tree_round": lambda: round_tree("tree_round", seed=1),
        "tree_fruit": lambda: round_tree("tree_fruit", seed=2, fruit=(hexc("#ff5a4f"), hexc("#ffd0c4"))),
        "tree_cherry": lambda: round_tree("tree_cherry", CHERRY, seed=6, size=1.3),
        "tree_pine": lambda: pine_tree("tree_pine"),
        "cherry_swing": lambda: cherry_swing("cherry_swing"),
        "bush": lambda: bush("bush"),
        "rock": lambda: rock("rock"),
        "window_curtain": lambda: window_curtain("window_curtain"),
        "window_round": lambda: window_round("window_round"),
        "shelf_coats": lambda: shelf_coats("shelf_coats"),
        "picture_flower": lambda: picture("picture_flower"),
        "picture_us": lambda: picture("picture_us", flower=False),
        "fireplace": lambda: fireplace("fireplace"),
        "stairs_up": lambda: stairs("stairs_up"),
        "stairs_down": lambda: stairs("stairs_down", up=False),
        "rug": lambda: rug("rug"),
        "rug_round": lambda: rug("rug_round", round_=True),
        "table_round": lambda: table_round("table_round"),
        "bookcase": lambda: bookcase("bookcase"),
        "hamper": lambda: hamper("hamper"),
        "pouf": lambda: pouf("pouf"),
        "plant_pot": lambda: plant_pot("plant_pot"),
        "door_mat": lambda: door_mat("door_mat"),
        "bed_double": lambda: bed_double("bed_double"),
        "nightstand": lambda: nightstand("nightstand"),
        "wardrobe": lambda: wardrobe("wardrobe"),
        "sleeping_bag_pink": lambda: sleeping_bag("sleeping_bag_pink", PINK),
        "sleeping_bag_orange": lambda: sleeping_bag("sleeping_bag_orange", ORANGE),
        "lantern": lambda: lantern("lantern"),
        "crate": lambda: crate("crate"),
        "flowers_pink": lambda: flowers("flowers_pink", [hexc("#ff8fb8"), hexc("#ff6b9a")], 31),
        "flowers_white": lambda: flowers("flowers_white", [hexc("#ffffff"), hexc("#fff3a6")], 32),
    }
    for name, job in jobs.items():
        if not only or name in only:
            print(name, job())
    sync_tiled()
