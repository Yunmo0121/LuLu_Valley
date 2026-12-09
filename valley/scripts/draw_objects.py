"""Draw the valley's map objects as pixel art.

Every object is built from flat shapes plus a few texture passes (shingles,
leaf clusters, planks) and finished with a dark outline, which is what gives
pixel art its crisp, hand-made read at 2x zoom. Output keeps the Tiled
tileset's file names so the map picks the new art up directly.
"""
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


# ---------- buildings ----------

U = np.array([32.0, -16.0])
V = np.array([-32.0, -16.0])
WALL = [hexc(c) for c in ("#fff4dc", "#f7e2bb", "#e6c79c", "#cfa97f")]
TIMBER = [hexc("#b4744a"), hexc("#8e5534")]
STONE = [hexc(c) for c in ("#e4dcd2", "#c5bbb1", "#9f948b")]
GLASS = [hexc("#d7f1ff"), hexc("#9fd6f5"), hexc("#74b6e3")]
FRAME = hexc("#fffaf0")
DOOR = [hexc("#c98652"), hexc("#a5663a"), hexc("#7d4a29")]
ROOFS = {
    "coral": [hexc(c) for c in ("#ffb8a5", "#ff9480", "#ec7468", "#c85857", "#a94650")],
    "blue": [hexc(c) for c in ("#c2e6ff", "#9ccff7", "#76b2ea", "#5590d2", "#4374b3")],
    "peach": [hexc(c) for c in ("#ffd3a0", "#ffb878", "#f39a5c", "#d07a45", "#ae5f37")],
}
FLOWERS = [hexc("#ff8fb8"), hexc("#ff6b6b"), hexc("#ffd84d"), hexc("#ffffff")]
STEM = hexc("#6fbf4f")


def window(t, h, t0, t1, h0, h1, x, y):
    """Window in wall coordinates; returns a colour or None outside it."""
    if not (t0 <= t < t1 and h0 <= h < h1):
        return None
    ft, fh = (t - t0) / (t1 - t0), (h - h0) / (h1 - h0)
    edge_t = min(ft, 1 - ft) * (t1 - t0)
    edge_h = min(fh, 1 - fh) * (h1 - h0)
    if edge_t < 0.035 or edge_h < 0.06 or abs(ft - 0.5) < 0.04 or abs(fh - 0.55) < 0.05:
        return FRAME
    if fh > 0.6 and ft < 0.45 and (x + y) % 5 < 2:
        return GLASS[0]
    return GLASS[1] if fh > 0.3 else GLASS[2]


def house(name, a, b, wall_h, roof_h, roof, door_side="left", windows_l=(), windows_r=(), chimney=True, boxes=True):
    pad = 14
    w = int((a + b) * 32 + pad * 2)
    h = int((a + b) * 16 + wall_h + roof_h + 44)
    art = Art(w, h)
    F = np.array([b * 32 + pad, h - 4.0])
    R, L, B = F + a * U, F + b * V, F + a * U + b * V
    up = np.array([0.0, -wall_h])
    TF, TR, TL, TB = F + up, R + up, L + up, B + up
    ridge = np.array([0.0, -roof_h])
    r0, r1 = (TF + TL) / 2 + ridge, (TR + TB) / 2 + ridge
    pal = ROOFS[roof]

    def walls(lit, windows, door):
        def shade(t, hh, x, y):
            if door and door[0] - 0.03 <= t < door[1] + 0.03 and hh < 0.14:
                return STONE[0] if hh > 0.07 else STONE[1]
            if hh < 0.14:
                row = int(hh * wall_h / 4)
                brick = (int(t * 20 + (row % 2) * 0.5)) % 2
                if h2(int(t * 20 + (row % 2) * 0.5), row, 3) < 0.5 and abs((t * 20 + (row % 2) * 0.5) % 1) < 0.08:
                    return STONE[2]
                return STONE[0 if lit and brick else 1] if (hh * wall_h) % 4 > 0.9 else STONE[2]
            if t < 0.03 or t > 0.97 or abs(hh - 0.96) < 0.04:
                return TIMBER[0 if lit else 1]
            if door and door[0] <= t < door[1] and hh < door[2]:
                ft = (t - door[0]) / (door[1] - door[0])
                if min(ft, 1 - ft) < 0.1 or hh > door[2] - 0.05:
                    return DOOR[2]
                if abs(ft - 0.75) < 0.06 and abs(hh - 0.4) < 0.05:
                    return hexc("#ffd84d")
                return DOOR[0 if int(ft * 4) % 2 == 0 else 1]
            for (t0, t1, h0, h1) in windows:
                c = window(t, hh, t0, t1, h0, h1, x, y)
                if c:
                    return c
                if boxes and t0 - 0.02 <= t < t1 + 0.02 and h0 - 0.1 <= hh < h0:
                    if hh > h0 - 0.05:
                        k = h2(x, y, 9)
                        return FLOWERS[int(k * 4)] if k < 0.55 else STEM
                    return TIMBER[0]
            tone = 0 if lit else 2
            if (x * 3 + y * 7) % 23 == 0:
                tone += 1
            return WALL[tone]
        return shade

    # back roof plane, then walls, then the gable end and the front roof plane on top
    eave = np.array([0.0, 3.0])
    art.quad(TL + eave, TB - TL, r0 - TL, lambda s, t, x, y: pal[2])
    art.quad(F, TR - TF, up, lambda s, t, x, y: walls(False, windows_r, None)(s, t, x, y))
    art.quad(F, TL - TF, up, lambda s, t, x, y: walls(True, windows_l, door_side == "left" and (0.4, 0.62, 0.66))(s, t, x, y))
    gable_w = TL - TF

    def gable(s, t, x, y):
        if t > 1 - abs(s - 0.5) * 2:
            return None
        if abs(s - 0.5) < 0.1 and 0.25 < t < 0.5:
            return GLASS[1] if abs(s - 0.5) < 0.06 and 0.29 < t < 0.46 else FRAME
        return WALL[1] if (x + y) % 11 else WALL[2]

    art.quad(TF, gable_w, r0 - (TF + TL) / 2, gable)
    over = U * 0.12
    side = (TL - TF) * 0.12

    def shingles(s, t, x, y):
        rows = 9
        r = t * rows
        row = int(r)
        seam = (s * a * 6 + (row % 2) * 0.5) % 1
        if r - row < 0.18:
            return pal[3]
        if seam < 0.08:
            return pal[2]
        tone = 1 if (r - row) < 0.55 else 2
        if t > 0.92:
            tone = 0
        if 0.18 <= r - row < 0.28:
            tone = 0
        return pal[tone]

    art.quad(TF - over - side * 0.5 + eave, TR - TF + over * 2, r0 - TF + side * 0.5, shingles)

    if chimney:
        c = r0 + (r1 - r0) * 0.68 + np.array([0, 6.0])
        art.quad(c + np.array([0, 2]), np.array([7.0, -3.5]), np.array([0, -18.0]), lambda s, t, x, y: STONE[1])
        art.quad(c + np.array([0, 2]), np.array([-7.0, -3.5]), np.array([0, -18.0]), lambda s, t, x, y: STONE[0])
        art.poly([c + np.array([0, -16]), c + np.array([7, -19.5]), c + np.array([0, -23]), c + np.array([-7, -19.5])], STONE[2])

    art.outline()
    return art.trim_save(name)


def fence(name, direction):
    """One tile-long segment. Tiled places these a tile apart, so the far post
    of one segment lands on the near post of the next and the fence reads as
    one continuous line."""
    pad = 3
    w, h = 32 + pad * 2, 16 + 30
    art = Art(w, h)
    # fence_u runs along the map's x axis (down-right on screen), fence_v along y (down-left).
    step = V if direction == "u" else U
    start = np.array([w - pad if direction == "u" else pad, h - 2.0])
    end = start + step
    wood = [hexc("#d79a63"), hexc("#b97a46"), hexc("#94592f")]
    for y_off in (9, 17):
        art.quad(start - np.array([0, y_off]), end - start, np.array([0, -3.0]),
                 lambda s, t, x, y: wood[0] if t > 0.5 else wood[1])
    for p in (start, end):
        art.rect(p[0] - 1, p[1] - 23, p[0] + 1, p[1], wood[1])
        art.rect(p[0] - 1, p[1] - 23, p[0] - 1, p[1], wood[0])
        art.rect(p[0] - 1, p[1] - 24, p[0] + 1, p[1] - 24, wood[2])
    art.outline()
    art.img.save(OUT / f"{name}.png")
    return art.img.size


ROCK = [hexc(c) for c in ("#e9e0dc", "#cdbfba", "#a99a98", "#857677", "#6a5d62")]
GRASS_TOP = [hexc(c) for c in ("#d8f59a", "#aee27a", "#86cc66", "#5fae58")]
FALL = [hexc(c) for c in ("#ffffff", "#d9fbff", "#9ff0f2", "#62d4d6")]


def cliff(name, water=False):
    """One tile of cliff: grassy top, rock faces with strata, and grass
    hanging over the lip. The waterfall variant pours down the front face."""
    wall_h = 56
    w, h = 64 + 4, 32 + wall_h + 8
    art = Art(w, h)
    F = np.array([34.0, h - 2.0])
    R, L = F + U, F + V
    up = np.array([0.0, -wall_h])

    def face(lit):
        def shade(s, t, x, y):
            band = int(t * wall_h / 7 + s * 1.5)
            tone = (1 if lit else 2) + (1 if band % 3 == 2 else 0)
            if h2(x // 2, y // 3, 5) < 0.1:
                tone = min(4, tone + 1)
            if lit and h2(x, y // 2, 6) < 0.05:
                tone = 0
            if t > 0.9 - 0.08 * h2(x, 0, 7):
                return GRASS_TOP[3 if lit else 3]
            return ROCK[tone]
        return shade

    art.quad(F, R - F, up, face(False))
    art.quad(F, L - F, up, face(True))
    top = F + up

    def grass(s, t, x, y):
        tone = 1 + (1 if (s + t) > 1.1 else 0)
        if h2(x, y, 8) < 0.08:
            tone = 0
        if h2(x, y, 9) < 0.05:
            tone = 3
        return GRASS_TOP[tone]

    art.quad(top, U, V, grass)
    if water:
        def fall(s, t, x, y):
            if not 0.18 < s < 0.85:
                return None
            streak = (x * 7 + int(y * 0.5)) % 5
            if t < 0.08:
                return FALL[0]
            return FALL[1] if streak == 0 else FALL[2] if streak < 3 else FALL[3]
        art.quad(F, L - F, up, fall)
        for k in range(10):
            fx = F[0] + V[0] * (0.3 + h2(k, 1, 3) * 0.42) + (h2(k, 2, 3) - 0.5) * 6
            fy = F[1] + V[1] * 0.5 + h2(k, 4, 3) * 4
            art.px(fx, fy, FALL[0])
    art.outline()
    art.img.save(OUT / f"{name}.png")
    return art.img.size


def bridge(name):
    w, h = 200, 94
    art = Art(w, h)
    wood = [hexc(c) for c in ("#e7b47a", "#d39a5e", "#b67b45", "#8f5a31")]
    # deck runs along the map's x axis (down-right), three tiles long, one wide
    F = np.array([150.0, h - 12.0])
    along, across = -V * 1.0, U * 0.7
    start = F - along * 3.2
    def deck(s, t, x, y):
        plank = int(s * 22)
        if (s * 22) % 1 < 0.12:
            return wood[3]
        tone = 1 if plank % 2 else 0
        if h2(plank, int(t * 6), 2) < 0.2:
            tone = 2
        return wood[tone]
    art.quad(start, along * 3.2, across, deck)
    art.quad(start, along * 3.2, np.array([0, 4.0]), lambda s, t, x, y: wood[3])
    for side in (0.0, 1.0):
        base = start + across * side
        for k in range(5):
            p = base + along * 3.2 * k / 4
            art.rect(p[0] - 1, p[1] - 16, p[0] + 1, p[1], wood[2])
            art.rect(p[0] - 1, p[1] - 16, p[0] - 1, p[1], wood[1])
        art.quad(base - np.array([0, 15]), along * 3.2, np.array([0, -3.0]),
                 lambda s, t, x, y: wood[0] if t > 0.5 else wood[2])
    art.outline()
    art.img.save(OUT / f"{name}.png")
    return art.img.size


def flowers(name, colors, seed):
    w, h = 26, 20
    art = Art(w, h)
    for k in range(6):
        x = 4 + h2(k, 1, seed) * 18
        y = 6 + h2(k, 2, seed) * 10
        art.px(x, y + 1, STEM)
        art.px(x, y + 2, STEM)
        c = colors[k % len(colors)]
        for ox, oy in ((0, -1), (-1, 0), (1, 0), (0, 1)):
            art.px(x + ox, y + oy - 1, c)
        art.px(x, y - 1, hexc("#ffcf3a"))
    for x in range(3, 24):
        if h2(x, 0, seed) < 0.6:
            art.px(x, h - 3, hexc("#7cc653"))
            art.px(x, h - 4 - int(h2(x, 1, seed) * 2), hexc("#a8e061"))
    art.outline(hexc("#4e7a3a"))
    return art.trim_save(name)


def sync_tiled():
    """Keep the Tiled tileset and map in step with the drawn images: real
    sizes for every image, and a tileset entry for any new one."""
    import re

    tsx_path = OUT.parent / "lulu_objects.tsx"
    tsx = tsx_path.read_text(encoding="utf-8")
    sizes = {p.stem: Image.open(p).size for p in OUT.glob("*.png")}
    ids = {m.group(2): int(m.group(1)) for m in re.finditer(r'<tile id="(\d+)" type="([^"]+)"', tsx)}
    for name in sorted(sizes):
        if name not in ids:
            ids[name] = max(ids.values()) + 1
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
        w, h = by_gid[int(m.group(2))]
        return f'{m.group(1)}gid="{m.group(2)}"{m.group(3)}width="{w}" height="{h}"'

    tmx = re.sub(r'(<object [^>]*?)gid="(\d+)"([^>]*?)width="[\d.]+" height="[\d.]+"', fix, tmx)
    tmx_path.write_text(tmx, encoding="utf-8")


if __name__ == "__main__":
    import sys

    only = set(sys.argv[1:])
    jobs = {
        "house_home": lambda: house("house_home", 3, 2, 52, 50, "coral",
                                    windows_l=((0.1, 0.28, 0.4, 0.8), (0.72, 0.9, 0.4, 0.8)),
                                    windows_r=((0.12, 0.3, 0.38, 0.8), (0.42, 0.6, 0.38, 0.8), (0.72, 0.9, 0.38, 0.8))),
        "house_blue": lambda: house("house_blue", 2, 2, 44, 42, "blue",
                                    windows_l=((0.12, 0.3, 0.4, 0.8),), windows_r=((0.3, 0.7, 0.4, 0.8),)),
        "house_hill": lambda: house("house_hill", 2, 2, 44, 42, "peach",
                                    windows_l=((0.12, 0.3, 0.4, 0.8),), windows_r=((0.3, 0.7, 0.4, 0.8),)),
        "tree_round": lambda: round_tree("tree_round", seed=1),
        "tree_fruit": lambda: round_tree("tree_fruit", seed=2, fruit=(hexc("#ff5a4f"), hexc("#ffd0c4"))),
        "tree_cherry": lambda: round_tree("tree_cherry", CHERRY, seed=6),
        "tree_pine": lambda: pine_tree("tree_pine"),
        "cherry_swing": lambda: cherry_swing("cherry_swing"),
        "bush": lambda: bush("bush"),
        "rock": lambda: rock("rock"),
        "fence_u": lambda: fence("fence_u", "u"),
        "fence_v": lambda: fence("fence_v", "v"),
        "cliff": lambda: cliff("cliff"),
        "waterfall": lambda: cliff("waterfall", water=True),
        "bridge_u": lambda: bridge("bridge_u"),
        "flowers_pink": lambda: flowers("flowers_pink", [hexc("#ff8fb8"), hexc("#ff6b9a")], 31),
        "flowers_white": lambda: flowers("flowers_white", [hexc("#ffffff"), hexc("#fff3a6")], 32),
    }
    for name, job in jobs.items():
        if not only or name in only:
            print(name, job())
    sync_tiled()
