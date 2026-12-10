"""Repaint the faces of Kristie's cliff tiles as soft grassy banks.

The tiles keep their shapes; only the face pixels change. Each face column is
shaded by how far down the bank it sits: a sunlit lip, a cooler middle and a
shadow where it meets the ground below. Run from valley/: python3 scripts/grass_banks.py
"""
from pathlib import Path

from PIL import Image

PATH = Path(__file__).resolve().parents[2] / "maps/valley/assets/cliffs.png"

# The flat grass on top of the banks, left as it is.
TOP = {(173, 201, 120), (186, 212, 133), (160, 193, 110), (178, 206, 126)}

LIP = [(196, 222, 140), (166, 208, 113)]
FACE = [(147, 199, 106), (134, 190, 100), (121, 180, 94), (110, 170, 89)]
BASE = (93, 150, 80)
BLADE = (101, 160, 84)
TIP = (171, 214, 120)

BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def noise(x, y):
    return ((x * 73856093) ^ (y * 19349663)) % 97


def shade(x, depth, length):
    if depth < len(LIP):
        return LIP[depth]
    if depth == length - 1 and length > 3:
        return BASE
    t = (depth - len(LIP)) / max(1, length - len(LIP) - 1) * (len(FACE) - 1)
    i = min(int(t), len(FACE) - 2)
    # Ordered dithering between neighbouring shades keeps the ramp pixel-crisp.
    return FACE[i + 1] if (t - i) * 16 > BAYER[depth % 4][x % 4] else FACE[i]


def main():
    im = Image.open(PATH).convert("RGBA")
    px = im.load()
    w, h = im.size
    face = lambda x, y: px[x, y][3] and px[x, y][:3] not in TOP
    for x in range(w):
        y = 0
        while y < h:
            if not face(x, y):
                y += 1
                continue
            top = y
            while y < h and face(x, y):
                y += 1
            length = y - top
            for d in range(length):
                px[x, top + d] = (*shade(x, d, length), 255)
            # A few grass blades on taller faces, so the bank doesn't read as a flat band.
            for d in range(len(LIP) + 1, length - 2):
                if noise(x, top + d) < 2:
                    px[x, top + d] = (*BLADE, 255)
                    px[x, top + d - 1] = (*TIP, 255)
    im.save(PATH)


main()
