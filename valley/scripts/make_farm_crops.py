"""Cut transparent crop frames out of the Lulu Farm art in maps/farm/.

The farm art has no separate crop sprites: each plot comes as an "original"
patch (plants on soil) and an "empty" patch (bare soil). Where the two differ
and the colour is leaf green, carrot orange or berry red, that's a plant; its
dark outline comes along with it. Wheat, sunflower and pumpkin only appear on
the seed bar, so their icons are cut off the slot background as well.
Writes maps/farm/crops/. Needs numpy, pillow and scipy.

    python3 valley/scripts/make_farm_crops.py
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "maps" / "farm" / "assets"
OUT = ROOT / "maps" / "farm" / "crops"

# which plot of the original picture shows which growth frame
PLANTS = {"sprout": 6, "young": 10, "carrot_young": 5, "carrot": 11, "strawberry": 4, "greens": 8}
# seed bar slots, x ranges inside ui_seedbar.png
SLOTS = {"carrot": (99, 188), "greens": (203, 291), "strawberry": (306, 392),
         "wheat": (404, 493), "sunflower": (505, 594), "pumpkin": (609, 694)}


def keep_big(m, least):
    lab, n = nd.label(m)
    sizes = nd.sum(m, lab, range(1, n + 1))
    return np.isin(lab, [k + 1 for k, s in enumerate(sizes) if s >= least])


def save(a, name):
    im = Image.fromarray(a.astype(np.uint8))
    im.crop(im.getbbox()).save(OUT / f"{name}.png")


def plant(plot):
    o = np.array(Image.open(SRC / f"plot_{plot:02d}_original.png").convert("RGBA")).astype(float)
    e = np.array(Image.open(SRC / f"plot_{plot:02d}_empty.png").convert("RGBA")).astype(float)
    rgb = o[..., :3] / 255
    hi, lo = rgb.max(-1), rgb.min(-1)
    sat = (hi - lo) / np.maximum(hi, 1e-6)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    changed = np.abs(o[..., :3] - e[..., :3]).sum(-1) > 45
    green = (g > r * 0.95) & (g > b * 1.05) & (g > 0.3)
    orange = (r > 0.8) & (sat > 0.55) & (g < 0.75 * r + 0.05) & (g > 0.25)
    red = (r > 0.55) & (g < 0.45 * r) & (sat > 0.5)
    core = keep_big(nd.binary_opening(changed & (green | orange | red)), 25)
    outline = (hi < 0.45) & changed & nd.binary_dilation(core, iterations=2)
    m = nd.binary_fill_holes(nd.binary_closing(core | outline, iterations=2))
    m = keep_big(nd.binary_fill_holes(m & changed | core), 150)
    o[..., 3] = np.where(m, 255, 0)
    return o


def icon(x0, x1):
    bar = np.array(Image.open(SRC / "ui_seedbar.png").convert("RGBA")).astype(float)
    a = bar[25:96, x0 + 8:x1 - 7].copy()
    rgb = a[..., :3] / 255
    hi, lo = rgb.max(-1), rgb.min(-1)
    pale = ((hi - lo) / np.maximum(hi, 1e-6) < 0.42) & (hi > 0.76)
    # only the pale slot background that reaches the edge, not white bits inside the icon
    lab, _ = nd.label(pale)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    inside = ~np.isin(lab, list(edge))
    m = keep_big(nd.binary_opening(inside, iterations=2), 0)
    lab, n = nd.label(m)
    m = lab == 1 + int(np.argmax(nd.sum(m, lab, range(1, n + 1))))
    m = nd.binary_fill_holes(nd.binary_dilation(m, iterations=2) & inside)
    a[..., 3] = np.where(m, 255, 0)
    return a


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, plot in PLANTS.items():
        save(plant(plot), name)
    for name, (x0, x1) in SLOTS.items():
        save(icon(x0, x1), f"icon_{name}")
    print("farm crops written to", OUT)


main()
