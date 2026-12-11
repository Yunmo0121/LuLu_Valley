"""Generate the Spring Valley prototype: heights, the painted ground, the
stream's flow, where feet may go, and where things stand.

World units: x runs east, z runs south (towards the camera), one unit is
16 pixels of ground art. Writes godot/art/hd2d/:
  height.bin     float32 heights, HX x HZ samples, 4 per unit
  top.png        ground art seen from above, 16 px per unit
  water.png      depth, 8 px per unit
  flow_x.png     flow direction across, 8 px per unit
  flow_z.png     flow direction down, 8 px per unit
  blocked.png    white where feet cannot go, 8 px per unit
  slope.png      how steep the ground is, 16 px per unit
Data maps keep their values in the alpha channel.
  layout.json    where everything stands

    python3 -I godot/tools/hd2d/paint_spring.py
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pixelpaint import BAYER, blob, blur, curve, fbm, noise, organic, rgb, smoothstep, stroke  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "art" / "hd2d"
PAL = json.load(open(ROOT / "tools" / "palette.json"))

W, D = 48, 36
RES = 4
HX, HZ = W * RES + 1, D * RES + 1
WATER_Y = -0.3

# ---- the design --------------------------------------------------------------------------------
HOME = (12, 10.5, 8.5, 6.5, 1.0)
GARDEN = (38, 9.5, 6.0, 5.0, 1.5)
STREAM = [(25, 7.4), (24, 10), (26.4, 13), (24.2, 16.2), (25.4, 20), (22.2, 24.5), (19.2, 28.2), (17.2, 32.5), (16.6, 37)]
SPRING = (25.2, 4.6)
PATHS = {
    "main": [(12.2, 12.4), (13.6, 15.6), (14.2, 18.6), (18, 19.6), (22.6, 18.8), (27, 18.8), (30.5, 19.6), (35, 20.6), (41, 21.4), (47.5, 21.6)],
    "garden": [(35, 20.6), (37.6, 18.4), (38, 16.4), (38, 13.2)],
    "picnic": [(30.5, 19.6), (31.2, 21.4)],
}
RAMPS = [  # x0, x1, z_high, z_low, top height: stone steps up a terrace
    (12.6, 14.8, 15.4, 18.4, 1.0),
    (36.9, 39.1, 13.8, 16.6, 1.5),
]
BRIDGE = (24.8, 18.8, 4.6)  # centre x, z and length across the stream
GATE = (46.6, 21.6)


def to_grid(shape, scale):
    zz, xx = np.mgrid[0:shape[0], 0:shape[1]]
    return xx / scale, zz / scale


def island(shape, scale):
    x, z = to_grid(shape, scale)
    nx, nz = (x - W / 2) / (W / 2 - 1.0), (z - D / 2) / (D / 2 - 1.0)
    ring = (np.abs(nx) ** 3.4 + np.abs(nz) ** 3.4) ** (1 / 3.4)
    return ring + (noise(shape, 7 * scale, 3) - 0.5) * 0.08 < 1.0


def heights():
    shape = (HZ, HX)
    x, z = to_grid(shape, RES)
    h = 0.08 + fbm(shape, [7 * RES, 4.3 * RES], 1) * 0.22
    for cx, cz, rx, rz, top in (HOME, GARDEN):
        m = blur(blob(shape, cx * RES, cz * RES, rx * RES, rz * RES, int(top * 10)), 1)
        h = h + smoothstep(0.35, 0.65, m) * top
    back = smoothstep(9.0, 3.0, z) * (2.2 + noise(shape, 5 * RES, 4) * 0.8)
    back += smoothstep(5.0, 1.0, x) * 1.2 + smoothstep(W - 5.0, W - 1.0, x) * 1.0
    h = np.maximum(h, back)
    # the stream cuts a bed below the meadow
    bed = stroke(shape, STREAM, 2.2, 7, RES)
    sink = smoothstep(0.15, 0.6, blur(bed, 1))
    h = h * (1 - sink) - 0.65 * sink
    spring = blob(shape, SPRING[0] * RES, SPRING[1] * RES, 1.3 * RES, 0.9 * RES, 9)
    h -= blur(spring, 1) * 0.25
    for x0, x1, zh, zl, top in RAMPS:
        t = np.clip((z - zh) / (zl - zh), 0, 1)
        inside = (x >= x0) & (x <= x1) & (z >= min(zh, zl) - 0.3) & (z <= max(zh, zl) + 0.3)
        h = np.where(inside, top * (1 - t), h)
    h = np.where(island(shape, RES), h, -4.0)
    return h.astype(np.float32)


def top_art(h):
    s = 16
    shape = (D * s, W * s)
    hh = np.array(Image.fromarray(h).resize((W * s, D * s), Image.BILINEAR))
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]]
    by = BAYER[yy % 4, xx % 4]
    grass = np.array([rgb(c) for c in PAL["grass"]])
    tone = fbm(shape, [83, 47, 23, 13], 11)
    tone = tone * 1.3 - 0.15 + (noise(shape, 5, 13) - 0.5) * 0.14
    tone -= np.clip(hh, 0, 2) * 0.12
    for cx, cz, r in [(31, 25, 5.5), (12, 11, 5)]:
        tone -= np.clip(1 - np.hypot(xx - cx * s, yy - cz * s) / (r * s), 0, 1) * 0.3
    lvl = np.clip(tone * 3.4, 0, 2.999)
    i = np.floor(lvl).astype(int)
    # tones meet along soft wobbly edges, not a checkerboard dither
    i = np.clip(i + (lvl - i > 0.5 + (noise(shape, 3, 17) - 0.5) * 0.3), 0, 3)
    img = grass[i].copy()

    r = np.random.default_rng(5)
    blade, tip = rgb(PAL["blade"]), rgb(PAL["tip"])
    path = np.zeros(shape)
    for name, pts in PATHS.items():
        path = np.maximum(path, stroke(shape, pts, 1.6 if name == "main" else 1.2, len(name), s))
    path = organic(path, 8, 2, 0.4)
    bed = hh < WATER_Y + 0.05
    for _ in range(2200):
        x, y = r.integers(2, shape[1] - 2), r.integers(3, shape[0] - 1)
        if not path[y, x] and not bed[y, x]:
            img[y, x], img[y - 1, x - 1], img[y - 1, x + 1] = blade, blade, blade
            if r.random() < 0.3:
                img[y - 2, x] = tip

    pcol = np.array([rgb(c) for c in PAL["path"]])
    pi = np.clip(np.floor(noise(shape, 7, 51) * 2.4 + (by - 0.5) * 0.7), 0, 2).astype(int)
    img[path] = pcol[pi[path]]
    rim = path & (blur(path.astype(float), 1) < 0.99)
    img[rim] = rgb(PAL["pathEdge"])
    fringe = (blur(path.astype(float), 2) > 0.2) & ~path & (r.random(shape) < 0.06)
    img[fringe] = blade

    # stream bed: sand and pebbles, seen through the water; wet band along the banks
    wet = np.array([rgb(c) for c in PAL["wet"]])
    img[bed] = wet[(by > 0.5)[bed].astype(int)]
    peb = bed & (r.random(shape) < 0.04)
    img[peb] = rgb(PAL["rock"][1])
    band = (hh < 0.05) & ~bed & (hh > -1)
    img[band] = (img[band] * 0.6 + wet[0] * 0.4).astype(np.uint8)

    # wildflowers in drifts
    flowers = [rgb(c) for c in PAL["flowers"]]
    drift = noise(shape, 40, 71)
    for _ in range(260):
        cx, cy = r.integers(8, shape[1] - 8), r.integers(8, shape[0] - 8)
        if drift[cy, cx] < 0.56 or path[cy, cx] or bed[cy, cx]:
            continue
        a, b = r.choice(len(flowers), 2, replace=False)
        for _ in range(r.integers(4, 9)):
            x, y = cx + r.integers(-3, 4), cy + r.integers(-2, 3)
            if path[y, x] or bed[y, x]:
                continue
            img[y, x] = flowers[a if r.random() < 0.7 else b]
            img[y + 1, x] = blade
    # the secret garden's beds
    for bx, bz in [(36, 8), (40, 8), (38, 6)]:
        y0, x0 = int(bz * s), int(bx * s)
        img[y0:y0 + 14, x0:x0 + 26] = rgb("#a97f5e")
        for k in range(26):
            for row in (3, 7, 11):
                if (k + row) % 3 == 0:
                    img[y0 + row, x0 + k] = flowers[(k // 3 + row) % len(flowers)]
                    img[y0 + row + 1, x0 + k] = blade
    return img


def water_maps(h):
    s = 8
    shape = (D * s, W * s)
    hh = np.array(Image.fromarray(h).resize((W * s, D * s), Image.BILINEAR))
    depth = np.clip((WATER_Y - hh) / 0.35, 0, 1)
    depth[hh < -1.5] = 0
    pts = np.array(curve(STREAM, 0.25))
    zz, xx = np.mgrid[0:shape[0], 0:shape[1]]
    px, pz = xx / s, zz / s
    best = np.full(shape, 1e9)
    idx = np.zeros(shape, int)
    for k, (cx, cz) in enumerate(pts):
        d = (px - cx) ** 2 + (pz - cz) ** 2
        closer = d < best
        best[closer], idx[closer] = d[closer], k
    tang = np.gradient(pts, axis=0)
    tang /= np.linalg.norm(tang, axis=1, keepdims=True)
    flow = tang[idx]
    maps = [depth, flow[..., 0] * 0.5 + 0.5, flow[..., 1] * 0.5 + 0.5]
    return [alpha_map(m) for m in maps], depth


def alpha_map(values):
    # shaders read the value from alpha
    img = np.zeros(values.shape + (4,), np.uint8)
    img[..., 0] = 255
    img[..., 3] = (np.clip(values, 0, 1) * 255).astype(np.uint8)
    return Image.fromarray(img, "RGBA")


def slope_map(h):
    """How steep the ground is, 16 px per unit: the terrain draws rock where it is steep."""
    s = 16
    hh = np.array(Image.fromarray(h).resize((W * s, D * s), Image.BILINEAR))
    gz, gx = np.gradient(hh, 1 / s)
    steep = np.hypot(gx, gz)
    steep = blur(steep, 1)
    return alpha_map(np.clip(steep / 3.0, 0, 1))


def blocked_map(h, depth):
    s = 8
    shape = (D * s, W * s)
    hh = np.array(Image.fromarray(h).resize((W * s, D * s), Image.BILINEAR))
    gz, gx = np.gradient(hh, 1 / s)
    steep = np.hypot(gx, gz) > 1.1
    zz, xx = np.mgrid[0:shape[0], 0:shape[1]]
    bx, bz, length = BRIDGE
    bridge = (np.abs(xx / s - bx) < length / 2 + 0.2) & (np.abs(zz / s - bz) < 0.75)
    blocked = (steep | (depth > 0.05) | (hh < -1) | (hh > 2.05)) & ~bridge
    return (blocked * 255).astype(np.uint8)


def layout():
    trees = []
    r = np.random.default_rng(21)
    # a wood closing in along the back and the sides, thinner towards the front
    for _ in range(70):
        x, z = r.uniform(1.5, W - 1.5), r.uniform(1.2, 7.0)
        if abs(x - 25) < 3.2 or (abs(x - GARDEN[0]) < 7 and z > 4):
            continue
        trees.append({"art": str(r.choice(["tree", "tree_round"])), "x": round(x, 2), "z": round(z, 2)})
    for x, z in [(2.6, 14), (3.4, 20), (2.4, 26), (5.5, 30.5), (9, 33), (45.4, 13), (45, 28), (41.5, 32), (35, 33.2), (4.8, 9.5)]:
        trees.append({"art": "tree_round" if len(trees) % 2 else "tree", "x": x, "z": z})
    return {
        "world": [W, D], "water_y": WATER_Y, "res": RES,
        "spawn": [13.4, 13.6],
        "tent": {"x": 11.4, "z": 10.2},
        "blossom": {"x": 31.4, "z": 23.2},
        "bridge": {"x": BRIDGE[0], "z": BRIDGE[1], "length": BRIDGE[2]},
        "ramps": [list(r_) for r_ in RAMPS],
        "spring": list(SPRING),
        "gate": list(GATE),
        "trees": trees,
        "props": [
            {"art": "picnic", "x": 30.4, "z": 25.8, "flat": True},
            {"art": "basket", "x": 31.6, "z": 25.5},
            {"art": "stump", "x": 28.6, "z": 26.4}, {"art": "stump", "x": 33.0, "z": 26.6},
            {"art": "petal_lamp", "x": 16.6, "z": 18.0}, {"art": "petal_lamp", "x": 28.4, "z": 18.2},
            {"art": "petal_lamp", "x": 36.4, "z": 22.2}, {"art": "petal_lamp", "x": 15.6, "z": 14.6},
            {"art": "acorn_mailbox", "x": 15.4, "z": 16.4},
            {"art": "signpost", "x": 34.2, "z": 19.4},
            {"art": "farm_sign", "x": 45.6, "z": 20.2},
            {"art": "flower_arch", "x": 38.0, "z": 13.6},
            {"art": "bench", "x": 39.6, "z": 6.6},
            {"art": "laundry", "x": 7.4, "z": 12.4},
            {"art": "firewood", "x": 15.6, "z": 9.6},
            {"art": "bunting", "x": 11.6, "z": 7.6},
            {"art": "reeds", "x": 23.2, "z": 22.2}, {"art": "reeds", "x": 26.6, "z": 14.2},
            {"art": "reeds", "x": 20.2, "z": 27.0}, {"art": "reeds", "x": 18.4, "z": 31.4},
            {"art": "stone_big", "x": 21.0, "z": 24.6}, {"art": "stones", "x": 27.2, "z": 16.6},
            {"art": "stones", "x": 17.8, "z": 30.0}, {"art": "mushrooms", "x": 8.6, "z": 16.4},
            {"art": "mushrooms", "x": 42.4, "z": 7.6}, {"art": "log", "x": 6.2, "z": 23.0},
        ],
        "hedge": [[33.2 + i * 1.7, 4.8] for i in range(6)] + [[32.6, 6.4 + i * 1.6] for i in range(4)]
                 + [[43.4, 6.4 + i * 1.6] for i in range(4)] + [[33.6, 12.8], [35.2, 13.4], [40.8, 13.4], [42.4, 12.8]],
        "bushes": [[19.5, 15.2], [9.2, 17.2], [6.6, 18.6], [28.4, 29.6], [39.4, 27.0], [44.0, 24.6], [21.0, 13.2], [4.6, 27.4]],
        # the two small dark patches read as bugs from above, so only the bright ones
        "flowers": [[x, z, int(k)] for x, z, k in zip(r.uniform(4, 44, 34), r.uniform(15, 33, 34), r.choice([1, 3, 4, 5, 6, 7, 8, 9], 34))],
        "tufts": [[x, z] for x, z in zip(r.uniform(3, 45, 140), r.uniform(8, 34, 140))],
    }


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    h = heights()
    h.tofile(OUT / "height.bin")
    Image.fromarray(top_art(h)).save(OUT / "top.png")
    (water, fx, fz), depth = water_maps(h)
    water.save(OUT / "water.png")
    fx.save(OUT / "flow_x.png")
    fz.save(OUT / "flow_z.png")
    Image.fromarray(blocked_map(h, depth)).save(OUT / "blocked.png")
    slope_map(h).save(OUT / "slope.png")
    json.dump(layout(), open(OUT / "layout.json", "w"), indent=1)
    print("heights", h.shape, float(h.min()), float(h.max()))


main()
