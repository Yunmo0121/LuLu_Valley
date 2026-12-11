"""A copy of the pond painting without its painted line and bobber, so the game's own
cast line and animated bobber don't appear twice. The rod on the dock stays, line to
its reel included. Only those pixels change: the bobber and its ripples are covered
with water from the same painting a little further left, the line with the water or
grass right beside it. Writes maps/pond/pond_base.png.

    python3 valley/scripts/make_pond_base.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "maps" / "pond" / "sprites" / "scenes" / "pond_complete.png"
OUT = ROOT / "maps" / "pond" / "pond_base.png"

# the line drops from the rod tip, then slants to the bobber (the painting's pixels)
LINE = [(466.0, 101.0), (465.0, 140.0), (437.0, 234.0)]
RIPPLES = (390, 220, 478, 278)  # x0, y0, x1, y1 around the bobber


def main():
    a = np.array(Image.open(SRC).convert("RGBA")).astype(int)
    out = a.copy()
    # the bobber and its rings: the best-matching stretch of water nearby
    x0, y0, x1, y1 = RIPPLES
    w, h = x1 - x0, y1 - y0
    best = None
    for dy in range(-30, 64, 2):
        for dx in range(-150, 40, 2):
            if abs(dx) < w and abs(dy) < h:
                continue
            sx, sy = x0 + dx, y0 + dy
            src = a[sy:sy + h, sx:sx + w]
            if src.shape[:2] != (h, w) or (src[..., 3] < 250).any():
                continue
            edge = np.concatenate([np.abs(src[0, :, :3] - a[y0 - 1, x0:x1, :3]), np.abs(src[-1, :, :3] - a[y1, x0:x1, :3]),
                                   np.abs(src[:, 0, :3] - a[y0:y1, x0 - 1, :3]), np.abs(src[:, -1, :3] - a[y0:y1, x1, :3])])
            # plain water only: no lily pads or reflections in the borrowed piece
            score = edge.sum() + src[..., :3].std(axis=(0, 1)).sum() * 200
            if best is None or score < best[0]:
                best = (score, dx, dy)
    _, dx, dy = best
    yy, xx = np.mgrid[y0:y1, x0:x1]
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    oval = ((xx - cx) / (w / 2)) ** 2 + ((yy - cy) / (h / 2)) ** 2 <= 1
    out[y0:y1, x0:x1][oval] = a[y0 + dy:y1 + dy, x0 + dx:x1 + dx][oval]
    # the line: pixels near it that stand out lighter than the colour either side
    for (ax, ay), (bx, by) in zip(LINE, LINE[1:]):
        for y in range(int(ay), int(by) + 1):
            lx = ax + (bx - ax) * (y - ay) / (by - ay)
            for x in range(int(lx) - 4, int(lx) + 5):
                here = a[y, x, :3].sum()
                around = (a[y, x - 5, :3].sum() + a[y, x + 5, :3].sum()) / 2
                if here > around + 6 and not (y0 <= y < y1 and oval[y - y0, min(max(x - x0, 0), w - 1)]):
                    out[y, x] = a[y, x - 5] if a[y, x - 5, :3].sum() < a[y, x + 5, :3].sum() else a[y, x + 5]
    print("water for the bobber taken from", dx, dy)
    Image.fromarray(out.astype(np.uint8), "RGBA").save(OUT)


main()
