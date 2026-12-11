"""Draw the small things that make the valley feel lived in.

Same rules as Kristie's art: no black outlines, light from the top left, a
darker shade of the same colour on the lower right. Colours come from
tools/palette.json so they match the ground. Writes godot/assets/props/.

    python3 -I godot/tools/draw_props.py
"""
import json
import random
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "props"
PAL = json.load(open(ROOT / "tools" / "palette.json"))


def c(h, a=255):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (a,)


def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(4))


GRASS = [c(x) for x in PAL["grass"]]
FOREST = [c(x) for x in PAL["forest"]]
ROCK = [c(x) for x in PAL["rock"]]
WOOD = [c(x) for x in PAL["wood"]]
WATER = [c(x) for x in PAL["water"]]
CLOTH = [c(x) for x in PAL["cloth"]]
FLOWERS = [c(x) for x in PAL["flowers"]]
BLADE, TIP = c(PAL["blade"]), c(PAL["tip"])
SOIL = [c("#c7a07a"), c("#a97f5e")]


class Canvas:
    def __init__(self, w, h):
        self.img = Image.new("RGBA", (w, h))
        self.d = ImageDraw.Draw(self.img)

    def px(self, x, y, col):
        if 0 <= x < self.img.width and 0 <= y < self.img.height:
            self.img.putpixel((x, y), col)

    def rect(self, x0, y0, x1, y1, col):
        self.d.rectangle([x0, y0, x1, y1], fill=col)

    def oval(self, x0, y0, x1, y1, col):
        self.d.ellipse([x0, y0, x1, y1], fill=col)

    def line(self, pts, col):
        self.d.line(pts, fill=col)

    def save(self, name):
        OUT.mkdir(parents=True, exist_ok=True)
        self.img.save(OUT / f"{name}.png")


def lit_blob(cv, cx, cy, rx, ry, dark, mid, light):
    """A lump lit from the top left: dark base, mid body, light cap."""
    cv.oval(cx - rx, cy - ry, cx + rx, cy + ry, dark)
    cv.oval(cx - rx, cy - ry, cx + rx - 2, cy + ry - 2, mid)
    cv.oval(cx - rx + 2, cy - ry + 1, cx + rx // 2, cy, light)


def tuft(name, blades, seed):
    r = random.Random(seed)
    cv = Canvas(11, 9)
    for i in range(blades):
        x = 5 + r.randint(-3, 3)
        h = r.randint(4, 8)
        lean = r.choice([-1, 0, 1])
        for k in range(h):
            col = TIP if k == h - 1 else (BLADE if k < h // 2 else GRASS[1])
            cv.px(x + lean * k // 3, 8 - k, col)
    cv.save(name)


def bush(name, flowers=None, seed=1):
    r = random.Random(seed)
    cv = Canvas(30, 22)
    for cx, cy, rx, ry in [(9, 13, 8, 7), (20, 13, 9, 7), (15, 9, 9, 8), (15, 15, 12, 6)]:
        lit_blob(cv, cx, cy, rx, ry, FOREST[1], GRASS[3], GRASS[1])
    for _ in range(26):
        x, y = r.randint(5, 24), r.randint(4, 16)
        cv.px(x, y, GRASS[0])
    cv.rect(5, 19, 24, 20, FOREST[2])
    if flowers:
        for _ in range(11):
            x, y = r.randint(6, 23), r.randint(4, 15)
            cv.px(x, y, r.choice(flowers))
            cv.px(x + 1, y, cv.img.getpixel((x, y)))
    cv.save(name)


def reeds():
    cv = Canvas(14, 26)
    for x, h, lean in [(4, 20, -1), (7, 24, 0), (10, 18, 1), (6, 14, -1)]:
        for k in range(h):
            cv.px(x + lean * k // 6, 25 - k, BLADE if k < h - 4 else GRASS[1])
    for x, y in [(7, 6), (10, 9)]:
        cv.rect(x - 1, y, x, y + 4, c("#a8754a"))
        cv.px(x - 1, y, c("#d19a68"))
    cv.save("reeds")


def lily(name, flower):
    cv = Canvas(16, 8)
    cv.oval(1, 1, 14, 6, GRASS[2])
    cv.oval(1, 1, 12, 4, GRASS[1])
    cv.px(14, 3, (0, 0, 0, 0))
    cv.px(13, 4, (0, 0, 0, 0))
    if flower:
        for dx, dy in [(0, 0), (1, 0), (-1, 0), (0, -1)]:
            cv.px(8 + dx, 3 + dy, FLOWERS[1])
        cv.px(8, 3, FLOWERS[3])
    cv.save(name)


def stones(name, sizes, seed):
    r = random.Random(seed)
    cv = Canvas(sum(s * 2 + 3 for s in sizes), max(sizes) * 2 + 3)
    x = 1
    for s in sizes:
        cx, cy = x + s, cv.img.height - s - 2
        lit_blob(cv, cx, cy, s, int(s * 0.75), ROCK[2], ROCK[1], ROCK[0])
        cv.rect(cx - s + 1, cy + int(s * 0.7), cx + s - 1, cy + int(s * 0.75), ROCK[3])
        if r.random() < 0.5:
            cv.px(cx + 1, cy - int(s * 0.5), GRASS[1])
            cv.px(cx + 2, cy - int(s * 0.5), GRASS[0])
        x += s * 2 + 3
    cv.save(name)


def step_stone():
    cv = Canvas(14, 8)
    lit_blob(cv, 7, 4, 6, 3, ROCK[2], ROCK[1], ROCK[0])
    cv.save("step_stone")


def log():
    cv = Canvas(34, 14)
    cv.rect(4, 3, 33, 11, WOOD[2])
    cv.rect(4, 3, 33, 6, WOOD[1])
    cv.rect(4, 3, 33, 3, WOOD[0])
    for x in range(8, 32, 6):
        cv.px(x, 8, WOOD[3])
        cv.px(x + 1, 9, WOOD[3])
    cv.oval(0, 1, 8, 12, WOOD[2])
    cv.oval(1, 2, 7, 10, WOOD[0])
    cv.oval(3, 4, 5, 7, WOOD[1])
    cv.rect(18, 2, 26, 3, GRASS[2])
    cv.px(20, 1, GRASS[0])
    cv.save("log")


def stump():
    cv = Canvas(16, 14)
    cv.rect(2, 5, 13, 12, WOOD[2])
    cv.rect(2, 5, 6, 12, WOOD[1])
    cv.oval(1, 1, 14, 8, WOOD[2])
    cv.oval(2, 2, 13, 7, WOOD[0])
    cv.oval(5, 3, 10, 6, WOOD[1])
    cv.save("stump")


def bench():
    cv = Canvas(34, 22)
    for x in (3, 28):
        cv.rect(x, 12, x + 2, 20, WOOD[3])
    cv.rect(2, 4, 31, 6, WOOD[1])
    cv.rect(2, 4, 31, 4, WOOD[0])
    cv.rect(1, 9, 32, 12, WOOD[1])
    cv.rect(1, 9, 32, 9, WOOD[0])
    cv.rect(1, 12, 32, 13, WOOD[2])
    for x in (4, 27):
        cv.rect(x, 6, x + 1, 9, WOOD[2])
    cv.save("bench")


def lantern_post():
    cv = Canvas(14, 34)
    cv.rect(5, 10, 7, 32, WOOD[2])
    cv.rect(5, 10, 5, 32, WOOD[1])
    cv.rect(5, 6, 11, 7, WOOD[2])
    cv.px(11, 8, WOOD[2])
    cv.rect(9, 9, 12, 15, WOOD[3])
    cv.rect(10, 10, 11, 14, c("#ffe9a6"))
    cv.px(10, 10, c("#fffbe6"))
    cv.rect(9, 8, 12, 8, WOOD[3])
    cv.rect(3, 31, 9, 33, WOOD[3])
    cv.save("lantern_post")


def mailbox():
    cv = Canvas(14, 26)
    cv.rect(6, 12, 8, 24, WOOD[2])
    cv.rect(6, 12, 6, 24, WOOD[1])
    cv.rect(2, 4, 11, 11, c("#f5826f"))
    cv.rect(2, 4, 11, 5, c("#ff9d8b"))
    cv.rect(2, 10, 11, 11, c("#d9604f"))
    cv.oval(2, 2, 11, 7, c("#f5826f"))
    cv.rect(12, 3, 13, 8, c("#ffe27c"))
    cv.rect(5, 23, 9, 25, WOOD[3])
    cv.save("mailbox")


def firewood():
    cv = Canvas(26, 17)
    for row, n in enumerate([5, 4, 3]):
        y = 12 - row * 4
        for i in range(n):
            x = 3 + i * 4 + row * 2
            cv.oval(x, y, x + 5, y + 5, WOOD[2])
            cv.oval(x + 1, y + 1, x + 4, y + 4, WOOD[0])
            cv.px(x + 2, y + 2, WOOD[1])
    cv.rect(2, 16, 24, 16, WOOD[3])
    cv.save("firewood")


def laundry():
    cv = Canvas(52, 36)
    for x in (3, 47):
        cv.rect(x, 6, x + 2, 34, WOOD[2])
        cv.rect(x, 6, x, 34, WOOD[1])
    pts = [(4, 8), (14, 11), (26, 12), (38, 11), (48, 8)]
    cv.line(pts, c("#e8d8b8"))
    for x, y, h, col in [(11, 11, 12, CLOTH[0]), (22, 12, 15, CLOTH[2]), (33, 12, 11, CLOTH[1]), (42, 10, 9, CLOTH[3])]:
        cv.rect(x, y, x + 6, y + h, col)
        cv.rect(x, y, x, y + h, mix(col, (255, 255, 255, 255), 0.35))
        cv.rect(x + 6, y, x + 6, y + h, mix(col, (80, 60, 100, 255), 0.18))
        cv.rect(x + 1, y + h, x + 5, y + h, mix(col, (80, 60, 100, 255), 0.25))
    cv.save("laundry")


def picnic():
    cv = Canvas(36, 22)
    for y in range(3, 20):
        for x in range(2, 34):
            skew = (y - 3) // 4
            on = ((x - 2) // 4 + (y - 3) // 4) % 2 == 0
            cv.px(x + (0 if y < 12 else 0), y, CLOTH[0] if on else CLOTH[2])
    cv.rect(2, 19, 33, 20, mix(CLOTH[0], (80, 40, 70, 255), 0.3))
    cv.rect(20, 4, 28, 10, WOOD[1])
    cv.rect(20, 4, 28, 5, WOOD[0])
    cv.rect(21, 1, 27, 3, WOOD[2])
    cv.px(8, 8, c("#ff8f7c"))
    cv.px(9, 8, c("#ff8f7c"))
    cv.px(10, 9, c("#92d06c"))
    cv.save("picnic")


def mushrooms():
    cv = Canvas(14, 11)
    for cx, cy, r in [(4, 6, 3), (10, 7, 2)]:
        cv.rect(cx - 1, cy, cx, cy + 3, c("#f3e6d2"))
        cv.oval(cx - r, cy - r + 1, cx + r, cy + 1, c("#f5826f"))
        cv.px(cx - 1, cy - 1, c("#fff3df"))
        cv.px(cx + 1, cy, c("#fff3df"))
    cv.save("mushrooms")


def bridge():
    cv = Canvas(60, 30)
    cv.rect(2, 9, 57, 21, WOOD[1])
    for x in range(4, 57, 5):
        cv.rect(x, 9, x, 21, WOOD[3])
        cv.rect(x + 1, 9, x + 1, 9, WOOD[0])
    cv.rect(2, 9, 57, 9, WOOD[0])
    cv.rect(2, 21, 57, 22, WOOD[3])
    for y, h in ((5, 3), (22, 3)):
        cv.rect(2, y, 57, y + 1, WOOD[1])
        cv.rect(2, y, 57, y, WOOD[0])
        for x in (3, 20, 38, 55):
            cv.rect(x, y - 3, x + 1, y + h + 2, WOOD[2])
            cv.rect(x, y - 3, x, y + h + 2, WOOD[1])
    cv.save("bridge")


def hay():
    cv = Canvas(24, 18)
    cv.oval(1, 3, 22, 16, c("#e0b45c"))
    cv.oval(1, 3, 20, 12, c("#f0cf7e"))
    cv.oval(8, 5, 18, 11, c("#f8e29c"))
    for x in range(4, 20, 3):
        cv.px(x, 14, c("#c0903e"))
    cv.save("hay")


def well():
    cv = Canvas(30, 36)
    cv.oval(3, 16, 26, 31, ROCK[2])
    cv.rect(3, 22, 26, 28, ROCK[1])
    cv.oval(3, 16, 26, 26, ROCK[0])
    cv.oval(7, 18, 22, 25, WATER[3])
    cv.rect(4, 8, 5, 26, WOOD[2])
    cv.rect(24, 8, 25, 26, WOOD[2])
    cv.rect(1, 6, 28, 8, WOOD[3])
    cv.rect(3, 3, 26, 6, c("#e0705f"))
    cv.rect(3, 3, 26, 3, c("#f59a88"))
    cv.rect(2, 7, 27, 7, c("#a8483f"))
    cv.save("well")


PINK = [c("#ffd1de"), c("#ffa9c6"), c("#f27ea4"), c("#c95e86")]
GLOW = [c("#fffbe6"), c("#ffe9a6"), c("#ffd06b")]


def petal_lamp():
    cv = Canvas(18, 42)
    for y in range(14, 40):
        x = 8 + (1 if y < 20 else 0)
        cv.rect(x, y, x + 1, y, WOOD[2])
        cv.px(x, y, WOOD[1])
    for x, y in [(6, 28), (5, 27), (11, 23), (12, 22)]:
        cv.px(x, y, GRASS[1])
        cv.px(x + 1, y + 1, GRASS[2])
    cv.rect(6, 39, 12, 41, WOOD[3])
    for dx, dy in [(-4, 0), (4, 0), (0, -4), (-3, -3), (3, -3), (-3, 3), (3, 3)]:
        cv.oval(8 + dx - 2, 9 + dy - 2, 8 + dx + 2, 9 + dy + 2, PINK[1])
        cv.px(8 + dx - 1, 9 + dy - 1, PINK[0])
    cv.oval(5, 6, 12, 13, GLOW[2])
    cv.oval(6, 7, 11, 12, GLOW[1])
    cv.rect(7, 8, 9, 9, GLOW[0])
    cv.save("petal_lamp")


def acorn_mailbox():
    cv = Canvas(16, 28)
    cv.rect(7, 15, 8, 26, WOOD[2])
    cv.px(7, 16, WOOD[1])
    cv.rect(4, 25, 11, 27, WOOD[3])
    cv.oval(2, 6, 13, 17, c("#d99a5e"))
    cv.oval(2, 6, 11, 14, c("#eab37a"))
    cv.px(5, 9, c("#f6d2a4"))
    cv.rect(4, 12, 11, 12, c("#a8693f"))
    cv.oval(1, 3, 14, 9, c("#8a5a36"))
    for x in range(2, 14, 2):
        cv.px(x, 6, c("#6f4628"))
        cv.px(x + 1, 5, c("#a6744a"))
    cv.rect(7, 0, 8, 3, c("#6f4628"))
    cv.rect(13, 9, 15, 11, PINK[2])
    cv.rect(13, 9, 13, 14, WOOD[3])
    cv.save("acorn_mailbox")


def icon(cv, kind, x, y):
    if kind == "house":
        cv.rect(x, y + 2, x + 4, y + 4, c("#fff3df"))
        for k in range(3):
            cv.rect(x + k, y + 2 - k, x + 4 - k, y + 2 - k, PINK[2])
    elif kind == "wheat":
        cv.rect(x + 2, y, x + 2, y + 4, c("#c9a24a"))
        for k in range(3):
            cv.px(x + 1, y + k, c("#f0cf7e"))
            cv.px(x + 3, y + k, c("#f0cf7e"))
    elif kind == "heart":
        cv.rect(x, y, x + 1, y + 1, PINK[2])
        cv.rect(x + 3, y, x + 4, y + 1, PINK[2])
        cv.rect(x, y + 1, x + 4, y + 2, PINK[2])
        cv.rect(x + 1, y + 3, x + 3, y + 3, PINK[2])
        cv.px(x + 2, y + 4, PINK[2])
    elif kind == "carrot":
        cv.rect(x + 1, y + 1, x + 3, y + 2, c("#ff9d4a"))
        cv.px(x + 2, y + 3, c("#ff9d4a"))
        cv.px(x + 2, y + 4, c("#e57a2c"))
        cv.px(x + 1, y, GRASS[1])
        cv.px(x + 3, y, GRASS[1])


def board(cv, x0, y, x1, point_right, kind):
    cv.rect(x0, y, x1, y + 6, WOOD[1])
    cv.rect(x0, y, x1, y, WOOD[0])
    cv.rect(x0, y + 6, x1, y + 6, WOOD[3])
    tip = x1 + 1 if point_right else x0 - 1
    for k in range(1, 6):
        cv.px(tip + (k % 2 if point_right else -(k % 2)), y + k, WOOD[1])
    icon(cv, kind, x0 + 3 if point_right else x1 - 7, y + 1)


def signpost():
    cv = Canvas(30, 38)
    cv.rect(14, 4, 16, 36, WOOD[2])
    cv.rect(14, 4, 14, 36, WOOD[1])
    board(cv, 4, 6, 24, False, "house")
    board(cv, 6, 15, 26, True, "wheat")
    board(cv, 5, 24, 23, True, "heart")
    cv.rect(12, 35, 18, 37, WOOD[3])
    cv.save("signpost")


def farm_sign():
    cv = Canvas(34, 34)
    for x in (4, 28):
        cv.rect(x, 10, x + 2, 33, WOOD[2])
        cv.rect(x, 10, x, 33, WOOD[1])
    cv.rect(2, 4, 31, 15, WOOD[1])
    cv.rect(2, 4, 31, 4, WOOD[0])
    cv.rect(2, 15, 31, 16, WOOD[3])
    icon(cv, "wheat", 6, 7)
    icon(cv, "carrot", 14, 7)
    icon(cv, "wheat", 22, 7)
    cv.save("farm_sign")


def flower_arch():
    r = random.Random(9)
    cv = Canvas(44, 46)
    for x in (4, 37):
        cv.rect(x, 12, x + 2, 45, WOOD[2])
        cv.rect(x, 12, x, 45, WOOD[1])
    for i in range(36):
        t = i / 35
        x = 5 + t * 33
        y = 13 - int(10 * (1 - (2 * t - 1) ** 2))
        cv.rect(int(x), y, int(x) + 1, y + 2, WOOD[1])
    for _ in range(120):
        t = r.random()
        if r.random() < 0.6:
            x = 5 + t * 33
            y = 13 - int(10 * (1 - (2 * t - 1) ** 2)) + r.randint(-2, 3)
        else:
            x = r.choice([5, 38]) + r.randint(-2, 2)
            y = r.randint(14, 42)
        col = r.choice([GRASS[1], GRASS[2], GRASS[0], PINK[1], FLOWERS[0], FLOWERS[2], PINK[0]])
        cv.px(int(x), y, col)
        cv.px(int(x) + 1, y, col)
    cv.save("flower_arch")


def bunting():
    cv = Canvas(60, 16)
    pts = [(1, 2 + int(5 * (1 - ((x - 30) / 29) ** 2))) for x in range(1, 60)]
    for x in range(1, 59):
        y = 2 + int(5 * (1 - ((x - 30) / 29) ** 2))
        cv.px(x, y, c("#e8d8b8"))
        if x % 7 == 3:
            col = [PINK[1], CLOTH[2], CLOTH[1], CLOTH[3]][(x // 7) % 4]
            for k in range(6):
                cv.rect(x - 2 + k // 2, y + 1 + k, x + 2 - k // 2, y + 1 + k, col)
    cv.save("bunting")


def basket():
    cv = Canvas(16, 14)
    cv.rect(2, 6, 13, 12, WOOD[1])
    for x in range(2, 14, 2):
        cv.rect(x, 7, x, 12, WOOD[2])
    cv.rect(2, 6, 13, 6, WOOD[0])
    cv.rect(1, 4, 14, 5, PINK[1])
    cv.rect(1, 4, 14, 4, PINK[0])
    for x in range(1, 15, 3):
        cv.px(x, 5, CLOTH[2])
    cv.line([(4, 4), (5, 1), (10, 1), (11, 4)], WOOD[3])
    cv.save("basket")


def blossom(name, seed):
    r = random.Random(seed)
    cv = Canvas(24, 18)
    for cx, cy, rx, ry in [(8, 10, 7, 6), (16, 10, 7, 6), (12, 7, 8, 6)]:
        lit_blob(cv, cx, cy, rx, ry, PINK[2], PINK[1], PINK[0])
    for _ in range(18):
        x, y = r.randint(3, 20), r.randint(2, 14)
        if cv.img.getpixel((x, y))[3]:
            cv.px(x, y, r.choice([FLOWERS[0], PINK[0], PINK[3]]))
    cv.save(name)


def petal():
    cv = Canvas(3, 2)
    cv.rect(0, 0, 2, 1, PINK[1])
    cv.px(0, 0, PINK[0])
    cv.save("petal")


def home_sign():
    # Kristie's sign by the tent, with the writing changed to "Home"
    img = Image.open(ROOT / "art" / "maps" / "valley" / "assets" / "lu_home.png").convert("RGBA").crop((70, 38, 94, 64))
    board = img.getpixel((4, 4))
    ink = img.getpixel((2, 11))
    for y in range(10, 20):
        for x in range(2, 22):
            if img.getpixel((x, y)) == ink:
                img.putpixel((x, y), board)
    glyphs = {
        "H": ["#.#", "#.#", "#.#", "###", "#.#", "#.#", "#.#"],
        "o": ["...", "...", "###", "#.#", "#.#", "#.#", "###"],
        "m": [".....", ".....", "####.", "#.#.#", "#.#.#", "#.#.#", "#.#.#"],
        "e": ["...", "...", "###", "#.#", "###", "#..", "###"],
    }
    x0 = 4
    for ch in "Home":
        g = glyphs[ch]
        for y, row in enumerate(g):
            for x, c in enumerate(row):
                if c == "#":
                    img.putpixel((x0 + x, 11 + y), ink)
        x0 += len(g[0]) + 1
    img.save(OUT / "home_sign.png")


def main():
    home_sign()
    for i, (b, sd) in enumerate([(5, 1), (7, 2), (4, 3)]):
        tuft(f"tuft_{'abc'[i]}", b, sd)
    bush("bush")
    bush("bush_flower", [FLOWERS[1], FLOWERS[0], FLOWERS[2]], 4)
    reeds()
    stones("stones", [3, 2, 4], 5)
    stones("stone_big", [8], 6)
    for f in (log, stump, bench, firewood, laundry, picnic, mushrooms, petal_lamp, acorn_mailbox, signpost,
              farm_sign, flower_arch, bunting, basket, petal):
        f()
    for i in range(3):
        blossom(f"blossom_{i}", 30 + i)


main()
