"""Soften third-party pixel art so it sits next to Kristie's valley.

Her art has coloured, light outlines and gentle colours; most free packs use
near-black outlines. This recolours the outline from the colour it surrounds,
then lifts the darks and brightens the whole thing a little.

    python3 -I godot/tools/restyle.py in.png out.png [--strength 1.0]
"""
import sys

import numpy as np
from PIL import Image

BROWN = np.array([90, 58, 30], dtype=float)
LAVENDER = np.array([120, 104, 170], dtype=float)


def restyle(img, strength=1.0):
    a = np.array(img.convert("RGBA"), dtype=float)
    rgb, alpha = a[..., :3], a[..., 3]
    solid = alpha > 200
    lum = rgb @ np.array([0.299, 0.587, 0.114]) / 255

    pad = np.pad(solid, 1)
    near_gap = ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    dark = solid & (lum < 0.28)
    outline = dark & near_gap
    # Two-pixel outlines: a dark pixel touching the outline is outline too, twice over.
    for _ in range(2):
        pad = np.pad(outline, 1)
        touching = pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]
        outline = outline | (dark & touching)

    out = rgb.copy()
    inner = solid & ~outline
    for y, x in zip(*np.nonzero(outline)):
        ys, xs = slice(max(0, y - 2), y + 3), slice(max(0, x - 2), x + 3)
        mask = inner[ys, xs] & (lum[ys, xs] >= 0.28)
        if mask.any():
            base = rgb[ys, xs][mask].mean(axis=0)
            out[y, x] = base * 0.42 + BROWN * 0.32
        else:
            out[y, x] = rgb[y, x] * 0.5 + BROWN * 0.5

    # Darks inside the art lean lavender instead of grey-black, like the valley grade.
    lum2 = out @ np.array([0.299, 0.587, 0.114]) / 255
    dark = (inner & (lum2 < 0.34))[..., None]
    out = np.where(dark, out * 0.8 + LAVENDER * 0.2 * (lum2[..., None] / 0.34 + 0.35), out)

    # Brighter and a touch pastel; saturation stays, the valley is not grey.
    out = out * (1 + 0.08 * strength) + (255 - out) * 0.07 * strength
    a[..., :3] = np.clip(out, 0, 255)
    # Half-transparent pixels are ground shadows and soft edges; pixel art wants none.
    a[..., 3] = np.where(alpha >= 128, 255, 0)
    return Image.fromarray(a.astype(np.uint8), "RGBA")


if __name__ == "__main__":
    strength = float(sys.argv[sys.argv.index("--strength") + 1]) if "--strength" in sys.argv else 1.0
    restyle(Image.open(sys.argv[1]), strength).save(sys.argv[2])
