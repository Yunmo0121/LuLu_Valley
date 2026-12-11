"""Pixel textures for the 3D parts of the Spring Valley: rock and soil for
slopes and the diorama's cut edge, wood, tent canvas, bark and stone steps.
All tile seamlessly. Writes godot/art/hd2d/tex/.

    python3 -I godot/tools/hd2d/draw_textures.py
"""
import json
import random
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "art" / "hd2d" / "tex"
PAL = json.load(open(ROOT / "tools" / "palette.json"))


def c(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


ROCK = [c(x) for x in PAL["rock"]]
WOOD = [c(x) for x in PAL["wood"]]
GRASS = [c(x) for x in PAL["grass"]]
FOREST = [c(x) for x in PAL["forest"]]


def tile(name, w, h, paint):
    img = Image.new("RGB", (w, h))
    paint(img.load(), w, h, random.Random(name))
    OUT.mkdir(parents=True, exist_ok=True)
    img.save(OUT / f"{name}.png")


def rock(px, w, h, r):
    # stacked stones: rows of rounded blocks, lit on their top left
    for y in range(h):
        for x in range(w):
            px[x, y] = ROCK[2]
    y = 0
    while y < h:
        rh = r.choice([5, 6, 7])
        x = r.randint(-6, 0)
        while x < w:
            bw = r.randint(6, 11)
            for yy in range(y + 1, min(h, y + rh)):
                for xx in range(x + 1, x + bw):
                    t = ROCK[1] if (yy - y) < 2 or (xx - x) < 2 else ROCK[2]
                    px[xx % w, yy] = t
            for xx in range(x, x + bw):
                px[xx % w, min(h - 1, y + rh - 1)] = ROCK[3]
            for yy in range(y, min(h, y + rh)):
                px[(x + bw - 1) % w, yy] = ROCK[3]
            px[(x + 2) % w, min(h - 1, y + 1)] = ROCK[0]
            x += bw
        y += rh
    for _ in range(10):
        px[r.randrange(w), r.randrange(h)] = GRASS[2]


def soil(px, w, h, r):
    # the diorama's cut edge: dark topsoil, warm clay bands, a few pebbles and roots
    bands = [c("#8a5e3c"), c("#a3714a"), c("#b98557"), c("#9b6a42"), c("#c2946a")]
    for y in range(h):
        b = bands[(y // 6 + (1 if y % 6 == 5 and r.random() < 0.5 else 0)) % len(bands)]
        for x in range(w):
            px[x, y] = b
    for _ in range(16):
        x, y = r.randrange(w), r.randrange(h)
        px[x, y] = ROCK[1]
        px[(x + 1) % w, y] = ROCK[2]
    for _ in range(5):
        x, y = r.randrange(w), r.randrange(h)
        for k in range(r.randint(2, 4)):
            px[(x + k) % w, (y + k // 2) % h] = c("#6f4a2e")


def plank(px, w, h, r):
    for y in range(h):
        for x in range(w):
            board = x // 4
            px[x, y] = WOOD[1] if board % 2 else c("#b88050")
            if x % 4 == 0:
                px[x, y] = WOOD[3]
            if x % 4 == 1:
                px[x, y] = WOOD[0]
    for _ in range(4):
        px[r.randrange(w), r.randrange(h)] = WOOD[2]


def canvas(px, w, h, r):
    # cream canvas with soft pink stripes and darker seams, like the 2D tent
    cream, seam, pinkish = c("#f6e6cc"), c("#e2cba8"), c("#f4c9c6")
    for y in range(h):
        for x in range(w):
            col = pinkish if (x // 8) % 2 else cream
            px[x, y] = seam if x % 8 == 0 else col


def trim(px, w, h, r):
    for y in range(h):
        for x in range(w):
            px[x, y] = c("#f7a1b8") if (x + y) % 6 else c("#e07d98")


def bark(px, w, h, r):
    for y in range(h):
        for x in range(w):
            px[x, y] = WOOD[2] if (x + (y // 5)) % 4 else WOOD[3]
            if (x * 7 + y * 3) % 11 == 0:
                px[x, y] = WOOD[1]


def step(px, w, h, r):
    stone = [c("#e4ddd0"), c("#c9c0b2"), c("#a69c8f"), c("#857b70")]
    for y in range(h):
        for x in range(w):
            px[x, y] = stone[0] if y < 2 else (stone[1] if y < h - 3 else stone[2])
            if x in (0, w - 1) or y == h - 1:
                px[x, y] = stone[3]
    for x, y in [(3, 5), (9, 8), (12, 4)]:
        px[x, y] = stone[2]
    for x in (1, 2, 13, 14):
        px[x, h - 2] = GRASS[2]
    px[2, h - 3] = GRASS[1]


def tent_front():
    w, h = 56, 44
    img = Image.new("RGBA", (w, h))
    px = img.load()
    cream, cream_d, pink, pink_d, door, door_d = c("#f6e6cc"), c("#e2cba8"), c("#f7a1b8"), c("#e07d98"), c("#9b5a6a"), c("#6b3f4f")
    for y in range(h):
        half = (y + 1) * (w / 2) / h
        for x in range(w):
            dx = abs(x + 0.5 - w / 2)
            if dx > half:
                continue
            col = cream if (x // 7) % 2 else cream_d
            if half - dx < 2.2:
                col = pink if half - dx > 1 else pink_d
            px[x, y] = col + (255,)
    for y in range(18, h):
        half = (y - 17) * 0.62
        for x in range(w):
            dx = abs(x + 0.5 - w / 2)
            if dx < half:
                px[x, y] = (door if y < h - 4 else door_d) + (255,)
            elif dx < half + 4 and y > 22:
                px[x, y] = (cream if (y + x) % 5 else cream_d) + (255,)
    for side in (-1, 1):
        bx = int(w / 2 + side * 13)
        for dx, dy in [(0, 0), (-1, -1), (1, -1), (-1, 1), (1, 1)]:
            px[bx + dx, 31 + dy] = pink + (255,)
        px[bx, 31] = pink_d + (255,)
    for i, x in enumerate(range(14, 43, 5)):
        for k in range(3):
            for kk in range(-1 + k // 2, 2 - k // 2):
                if 0 <= x + kk < w:
                    px[x + kk, 13 + k] = (pink if i % 2 else c("#fff3df")) + (255,)
    OUT.mkdir(parents=True, exist_ok=True)
    img.save(OUT / "tent_front.png")


tent_front()
for name, w, h, f in [("rock", 32, 32, rock), ("soil", 32, 32, soil), ("plank", 16, 16, plank),
                      ("canvas", 32, 32, canvas), ("trim", 16, 16, trim), ("bark", 16, 16, bark), ("step", 16, 16, step)]:
    tile(name, w, h, f)
print("textures written")
