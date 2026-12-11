"""Cut the green tree and the crabapple (haitang) tree out of maps/trees/trees_original.webp.

The picture is pixel art drawn on an 8 px grid; each tree is cropped on that grid and
shrunk 8 times to its own pixels, colour averaged over the covered part of each cell.
The picture's own transparency says what is tree. Writes maps/trees/*.png.

    python3 valley/scripts/make_trees.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "maps" / "trees" / "trees_original.webp"
GRID = 8
TREES = {"tree_green": (0, 768), "tree_haitang": (768, 1536)}  # left and right half


def main():
    a = np.array(Image.open(SRC).convert("RGBA")).astype(float)
    solid = a[..., 3] > 128
    for name, (x0, x1) in TREES.items():
        ys, xs = np.nonzero(solid[:, x0:x1])
        top, bottom = ys.min() // GRID * GRID, -(-(ys.max() + 1) // GRID) * GRID
        left, right = (xs.min() + x0) // GRID * GRID, -(-(xs.max() + 1 + x0) // GRID) * GRID
        rgb = a[top:bottom, left:right, :3]
        cover = solid[top:bottom, left:right].astype(float)
        h, w = cover.shape[0] // GRID, cover.shape[1] // GRID
        rgb = rgb.reshape(h, GRID, w, GRID, 3)
        cover = cover.reshape(h, GRID, w, GRID)
        weight = cover.sum((1, 3))[..., None]
        out = np.zeros((h, w, 4), np.uint8)
        out[..., :3] = ((rgb * cover[..., None]).sum((1, 3)) / np.maximum(weight, 1)).clip(0, 255)
        out[..., 3] = np.where(cover.mean((1, 3)) > 0.5, 255, 0)
        Image.fromarray(out, "RGBA").save(ROOT / "maps" / "trees" / f"{name}.png")
        print(name, w, "x", h)


main()
