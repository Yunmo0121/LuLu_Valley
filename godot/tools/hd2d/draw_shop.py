"""Pixel art for Xiaomai's general store (小麦杂货铺) in the Spring Valley:
painted walls and the dormer front, roof tiles, plaster, brick and the awning.
Colours follow the store's reference sheet: cream walls, rose roof, warm wood,
wheat gold, olive green and lavender. Writes godot/art/hd2d/shop/.

Walls are painted at 16 px a unit, the same as the ground.

    python3 -I godot/tools/hd2d/draw_shop.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "art" / "hd2d" / "shop"


def c(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)


CREAM = [c("#fbf1dc"), c("#f4e4c6"), c("#e6d0aa"), c("#cfb68c")]
ROSE = [c("#eeaa9c"), c("#d98a80"), c("#bb6c63"), c("#94504b")]
WOOD = [c("#e2ad73"), c("#c98d55"), c("#a8703f"), c("#7d5132")]
STONE = [c("#eee6d8"), c("#d6cbb8"), c("#b8ac98"), c("#968a78")]
GOLD = [c("#f8dc8a"), c("#f0c25e"), c("#d49d3c")]
OLIVE = [c("#a9bd6c"), c("#8fa35a"), c("#6f8443"), c("#556a33")]
GLASS = [c("#e4f5fa"), c("#bfe3f0"), c("#8cc4dc"), c("#6aa6c4")]
LAV = [c("#d3c0ec"), c("#b9a0d8"), c("#9479bf")]
LEAF = [c("#b7dc84"), c("#8fc466"), c("#64a24c")]
WHITE = c("#fffaf0")


class Pic:
    def __init__(self, w, h, fill=(0, 0, 0, 0)):
        self.img = Image.new("RGBA", (w, h), fill)
        self.d = ImageDraw.Draw(self.img)
        self.w, self.h = w, h

    def px(self, x, y, col):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.img.putpixel((x, y), col)

    def rect(self, x0, y0, x1, y1, col):
        self.d.rectangle([x0, y0, x1, y1], fill=col)

    def oval(self, x0, y0, x1, y1, col):
        self.d.ellipse([x0, y0, x1, y1], fill=col)

    def save(self, name):
        OUT.mkdir(parents=True, exist_ok=True)
        self.img.save(OUT / f"{name}.png")


def plaster(p, x0, y0, x1, y1, seed=0):
    # cream plaster with a few stones showing through
    p.rect(x0, y0, x1, y1, CREAM[1])
    for i, (bx, by) in enumerate([(5, 6), (21, 15), (11, 25), (27, 31), (3, 39), (17, 46), (29, 8), (9, 52)]):
        bx = x0 + (bx + seed * 13) % max(1, x1 - x0 - 6)
        by = y0 + (by + seed * 7) % max(1, y1 - y0 - 3)
        if by + 2 > y1:
            continue
        p.rect(bx, by, bx + 5, by + 2, CREAM[0])
        p.rect(bx, by + 2, bx + 5, by + 2, CREAM[2])
        p.px(bx + 5, by + 1, CREAM[2])


def stones(p, x0, y0, x1, y1):
    # the stone course along the bottom of a wall
    p.rect(x0, y0, x1, y1, STONE[3])
    row = 0
    y = y0
    while y < y1:
        x = x0 - (3 if row % 2 else 0)
        while x <= x1:
            w = 6 + (x * 7 + row * 3) % 3
            a, b = max(x0, x + 1), min(x1, x + w - 2)
            if a <= b:
                p.rect(a, y + 1, b + 1 if b < x1 else b, min(y1, y + 3), STONE[1])
                p.rect(a, y + 1, b, y + 1, STONE[0])
            x += w
        y += 4
        row += 1


def post(p, x0, y0, x1, y1):
    p.rect(x0, y0, x1, y1, WOOD[2])
    p.rect(x0, y0, x0, y1, WOOD[1])
    p.rect(x1, y0, x1, y1, WOOD[3])


def flower_box(p, x0, x1, y):
    p.rect(x0, y, x1, y + 3, WOOD[2])
    p.rect(x0, y, x1, y, WOOD[1])
    p.rect(x0, y + 3, x1, y + 3, WOOD[3])
    for i, x in enumerate(range(x0 + 1, x1, 3)):
        p.px(x, y - 1, LEAF[1])
        p.px(x + 1, y - 1, LEAF[2])
        p.px(x, y - 2, WHITE if i % 2 else LAV[1])
        p.px(x + 1, y - 2, GOLD[1] if i % 2 else LAV[0])


def arch_window(p, x0, y0, w, h, box=True):
    # arched window: stone frame, cross bars, a light glint
    cx = x0 + w // 2
    p.oval(x0 - 1, y0 - 1, x0 + w, y0 + w, STONE[1])
    p.rect(x0 - 1, y0 + w // 2, x0 + w, y0 + h, STONE[1])
    p.oval(x0 + 1, y0 + 1, x0 + w - 2, y0 + w - 2, GLASS[2])
    p.rect(x0 + 1, y0 + w // 2, x0 + w - 2, y0 + h - 2, GLASS[2])
    p.rect(x0 + 2, y0 + w // 2, x0 + w // 2 - 2, y0 + h - 3, GLASS[1])
    p.rect(cx - 1, y0 + 1, cx - 1, y0 + h - 2, WOOD[2])
    p.rect(x0 + 1, y0 + w // 2 + 1, x0 + w - 2, y0 + w // 2 + 1, WOOD[2])
    p.px(x0 + 3, y0 + 3, GLASS[0])
    p.px(x0 + 3, y0 + 4, GLASS[0])
    if box:
        flower_box(p, x0 - 2, x0 + w + 1, y0 + h - 1)


def front():
    # the long south wall: shop window on the left, the green door on the right
    W, H = 96, 56
    p = Pic(W, H)
    plaster(p, 0, 0, W - 1, H - 1)
    p.rect(0, 0, W - 1, 2, WOOD[2])
    p.rect(0, 0, W - 1, 0, WOOD[1])
    stones(p, 0, 48, W - 1, H - 1)
    post(p, 0, 0, 3, 47)
    post(p, W - 4, 0, W - 1, 47)
    # shop window with shelves of jars and loaves
    x0, y0, x1, y1 = 9, 21, 45, 44
    p.rect(x0, y0, x1, y1, WOOD[3])
    p.rect(x0 + 1, y0 + 1, x1 - 1, y1 - 1, WOOD[1])
    p.rect(x0 + 3, y0 + 3, x1 - 3, y1 - 5, GLASS[2])
    for k, sy in enumerate((y0 + 9, y0 + 16)):
        p.rect(x0 + 3, sy, x1 - 3, sy, WOOD[2])
        for i, jx in enumerate(range(x0 + 5, x1 - 4, 5)):
            col = [GOLD[1], LAV[1], c("#f0a8a0"), GOLD[0], OLIVE[0]][(i + k * 2) % 5]
            p.rect(jx, sy - 4, jx + 2, sy - 1, col)
            p.rect(jx, sy - 5, jx + 2, sy - 5, WOOD[1])
            p.px(jx, sy - 3, WHITE)
    p.rect(x0 + 3, y0 + 3, x0 + 5, y0 + 6, GLASS[0])
    p.rect((x0 + x1) // 2, y0 + 3, (x0 + x1) // 2, y1 - 5, WOOD[2])
    p.rect(x0 - 1, y1 - 3, x1 + 1, y1, WOOD[2])
    p.rect(x0 - 1, y1 - 3, x1 + 1, y1 - 3, WOOD[0])
    # the door: green planks under a stone arch, glass at the top
    dx, dy, dw = 58, 16, 20
    p.oval(dx - 3, dy - 3, dx + dw + 2, dy + dw + 2, STONE[1])
    p.rect(dx - 3, dy + dw // 2, dx + dw + 2, 47, STONE[1])
    for i in range(0, dw + 6, 4):
        p.px(dx - 3 + i, dy + 2 if i in (0, dw + 4) else dy - 3, STONE[2])
    p.oval(dx, dy, dx + dw - 1, dy + dw - 1, OLIVE[2])
    p.rect(dx, dy + dw // 2, dx + dw - 1, 47, OLIVE[2])
    for x in range(dx + 1, dx + dw - 1):
        col = OLIVE[1] if (x - dx) % 5 else OLIVE[3]
        for y in range(dy + 9, 47):
            if p.img.getpixel((x, y)) == OLIVE[2]:
                p.px(x, y, col)
    p.oval(dx + 3, dy + 3, dx + dw - 4, dy + dw - 4, GLASS[2])
    p.rect(dx + 3, dy + 6, dx + dw - 4, dy + 9, GLASS[2])
    p.rect(dx + dw // 2 - 1, dy + 2, dx + dw // 2, 47, OLIVE[3])
    p.rect(dx + 3, dy + 8, dx + dw - 4, dy + 8, OLIVE[3])
    p.px(dx + 5, dy + 5, GLASS[0])
    for kx in (dx + dw // 2 - 3, dx + dw // 2 + 2):
        p.rect(kx, 32, kx + 1, 33, GOLD[1])
    # a small arched window right of the door
    arch_window(p, 84, 22, 8, 14)
    return p


def side():
    # the gable ends: wall below, the triangle of the gable above (bbox 58 x 88)
    W, H, wall = 58, 88, 56
    p = Pic(W, H)
    top = H - wall
    for y in range(top):
        half = (y + 1) / top * W / 2
        for x in range(W):
            if abs(x + 0.5 - W / 2) <= half:
                p.px(x, y, CREAM[1])
    plaster(p, 0, top, W - 1, H - 1, 1)
    # half-timbering in the gable
    p.rect(0, top - 1, W - 1, top + 1, WOOD[2])
    p.rect(0, top - 1, W - 1, top - 1, WOOD[1])
    for y in range(4, top):
        half = (y + 1) / top * W / 2
        for x in (int(W / 2 - half * 0.5), int(W / 2 + half * 0.5)):
            if y > top * 0.35:
                p.px(x, y, WOOD[2])
    p.oval(W // 2 - 5, top - 17, W // 2 + 4, top - 8, STONE[1])
    p.oval(W // 2 - 3, top - 15, W // 2 + 2, top - 10, GLASS[2])
    p.rect(W // 2 - 1, top - 15, W // 2 - 1, top - 10, WOOD[2])
    p.rect(W // 2 - 3, top - 13, W // 2 + 2, top - 13, WOOD[2])
    stones(p, 0, H - 8, W - 1, H - 1)
    post(p, 0, top, 3, H - 9)
    post(p, W - 4, top, W - 1, H - 9)
    arch_window(p, W // 2 - 5, top + 18, 10, 16)
    return p


def back():
    p = Pic(96, 56)
    plaster(p, 0, 0, 95, 55, 2)
    p.rect(0, 0, 95, 2, WOOD[2])
    stones(p, 0, 48, 95, 55)
    post(p, 0, 0, 3, 47)
    post(p, 92, 0, 95, 47)
    for x in (24, 62):
        arch_window(p, x, 18, 10, 16, False)
    return p


def dormer():
    # the little gable on the roof: a round window in a rose-edged gable (bbox 26 x 30)
    W, H, wall = 26, 30, 16
    p = Pic(W, H)
    top = H - wall
    for y in range(top):
        half = (y + 1) / top * W / 2
        for x in range(W):
            d = half - abs(x + 0.5 - W / 2)
            if d >= 0:
                p.px(x, y, ROSE[2] if d < 2 else CREAM[1])
    p.rect(0, top, W - 1, H - 1, CREAM[1])
    post(p, 0, top, 2, H - 1)
    post(p, W - 3, top, W - 1, H - 1)
    cx, cy = W // 2, top + 4
    p.oval(cx - 8, cy - 8, cx + 7, cy + 7, STONE[1])
    p.oval(cx - 6, cy - 6, cx + 5, cy + 5, GLASS[2])
    p.oval(cx - 5, cy - 5, cx, cy, GLASS[1])
    p.rect(cx - 1, cy - 6, cx - 1, cy + 5, WOOD[2])
    p.rect(cx - 6, cy - 1, cx + 5, cy - 1, WOOD[2])
    p.px(cx - 4, cy - 4, GLASS[0])
    flower_box(p, 3, W - 4, H - 4)
    return p


def tile_roof():
    # rows of rounded rose tiles, the lower edge of each row in shadow
    p = Pic(16, 16)
    for y in range(16):
        row, yy = divmod(y, 4)
        for x in range(16):
            xx = (x + (2 if row % 2 else 0)) % 4
            col = ROSE[1]
            if yy == 0:
                col = ROSE[0] if xx in (1, 2) else ROSE[1]
            if yy == 3:
                col = ROSE[2] if xx in (1, 2) else ROSE[3]
            if xx == 0 and yy > 0:
                col = ROSE[2]
            p.px(x, y, col)
    return p


def tile_plaster():
    p = Pic(32, 32)
    plaster(p, 0, 0, 31, 31, 3)
    return p


def tile_brick():
    p = Pic(16, 16)
    stones(p, 0, 0, 15, 15)
    return p


def tile_ridge():
    p = Pic(16, 16)
    for y in range(16):
        for x in range(16):
            p.px(x, y, ROSE[2] if (x // 4) % 2 else ROSE[1])
            if y < 2:
                p.px(x, y, ROSE[0])
    return p


def awning():
    # rose and cream stripes with a scalloped hem (40 x 14)
    W, H = 40, 14
    p = Pic(W, H)
    for x in range(W):
        stripe = (x // 5) % 2
        hem = H - 1 - (1 if x % 5 in (0, 4) else 0) - (1 if x % 5 == 2 else 0) * 0
        for y in range(hem + 1):
            col = ROSE[1] if stripe else CREAM[0]
            if y < 2:
                col = ROSE[2] if stripe else CREAM[2]
            if y >= hem - 1:
                col = ROSE[2] if stripe else CREAM[2]
            p.px(x, y, col)
        if x % 5 in (0, 4):
            p.px(x, H - 1, (0, 0, 0, 0))
            p.px(x, H - 2, (0, 0, 0, 0))
    return p


def main():
    for name, f in [("front", front), ("side", side), ("back", back), ("dormer", dormer), ("roof", tile_roof),
                    ("plaster", tile_plaster), ("brick", tile_brick), ("ridge", tile_ridge), ("awning", awning)]:
        f().save(name)
    print("shop art written")


main()
