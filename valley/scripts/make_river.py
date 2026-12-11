"""The river and bridge painting, ready for the valley.

The valley's pond lies down and to the right of the stream, so the painting is mirrored
left to right: the little waterfall comes in at the top left and the river runs down to
the right, into the pond. Nothing else changes. It is then scaled (area average) to
twice the size it's drawn at in the valley. Writes maps/river/river_valley.png.

    python3 valley/scripts/make_river.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "maps" / "river" / "sprites" / "river_bridge_scene.png"
OUT = ROOT / "maps" / "river" / "river_valley.png"
# drawn at 0.12 of the painting in the valley; kept at twice that for detail
SCALE = 0.24


# the painting's grass is warmer than the valley's: its edges dissolve in an ordered dither
# rather than stopping in a straight line. Not where the stream comes in at the top, and
# along the bottom only on the left, where the pond's bank doesn't cover it.
FADE = 30  # texture pixels
INFLOW = (20, 130)  # x range on the top edge, texture pixels
POND_FROM = 150  # texture x from which the pond's bank hides the bottom edge
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def fade_edges(im):
    import numpy as np

    a = np.array(im)
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    top = np.where((xx >= INFLOW[0]) & (xx < INFLOW[1]), FADE, yy)
    # an uneven edge, so the fade doesn't read as a box either
    wobble = (np.sin(xx / 7.0) + np.sin(yy / 5.0 + 1.3)) * 3
    bottom = np.where(xx < POND_FROM, h - 1 - yy, FADE)
    d = np.minimum.reduce([top, bottom, xx, w - 1 - xx]) + wobble
    threshold = (np.array(BAYER)[yy % 4, xx % 4] + 0.5) / 16 * FADE
    a[..., 3] = np.where(d < threshold, 0, a[..., 3])
    return Image.fromarray(a, "RGBA")


def main():
    im = Image.open(SRC).convert("RGBA").transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    # the painting came with a slightly uneven alpha (about 87%) all over; it's a solid picture
    im.putalpha(255)
    size = (round(im.width * SCALE), round(im.height * SCALE))
    fade_edges(im.resize(size, Image.Resampling.BOX)).save(OUT)
    print("river written", size)


main()


# ---- collision and the rail in front, in valley pixels from the painting's top left ----
import json  # noqa: E402

import numpy as np  # noqa: E402
from scipy import ndimage as nd  # noqa: E402
from PIL import ImageDraw  # noqa: E402

# the bridge deck, between its two rails, and the near rail with its flowers
DECK = [(80, 60), (98, 47), (118, 41), (138, 44), (158, 52), (160, 60), (150, 62), (136, 54), (118, 50), (100, 56), (86, 66)]
NEAR_RAIL = [
    ("rail_left", [(92, 54), (104, 51), (121, 46), (121, 70), (104, 72), (92, 72)], 70),
    ("rail_right", [(121, 46), (132, 44), (147, 41), (154, 46), (154, 60), (132, 62), (121, 70)], 60),
]
# the bridge's sides, outside the deck: the rails and the drop to the water
BRIDGE_SIDES = [
    [(86, 67), (100, 57), (118, 51), (136, 55), (150, 63), (160, 63), (160, 72), (100, 78), (86, 78)],
    [(82, 56), (98, 46), (118, 40), (138, 43), (157, 51), (157, 42), (138, 34), (118, 32), (96, 36), (82, 46)],
]
# trunks, lantern posts, the fence and the sign; and the ground behind the two trees
SOLID = [(165, 0, 213, 40), (120, 0, 158, 26), (145, 38, 153, 46), (74, 58, 81, 64), (0, 48, 38, 58), (20, 78, 28, 84)]


def polygon_mask(size, pts, k):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).polygon([(x * k, y * k) for x, y in pts], fill=255)
    return np.array(m) > 0


def layout():
    im = Image.open(OUT).convert("RGBA")
    a = np.array(im).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    water = (b > r + 35) & (b > 120)
    # lily pads float on the water: fill them in
    water = nd.binary_fill_holes(nd.binary_closing(water, iterations=3))
    wet = water.copy()
    water = nd.binary_dilation(water, iterations=1)
    for side in BRIDGE_SIDES:
        water |= polygon_mask(im.size, side, 2)
    water &= ~polygon_mask(im.size, DECK, 2)
    # 2 valley px cells, merged along each row
    h, w = water.shape[0] // 4 * 4, water.shape[1] // 4 * 4
    cells = water[:h, :w].reshape(h // 4, 4, w // 4, 4).mean((1, 3)) > 0.4
    blocks = []
    for y, row in enumerate(cells):
        x = 0
        while x < row.size:
            if row[x]:
                x0 = x
                while x < row.size and row[x]:
                    x += 1
                blocks.append([x0 * 2, y * 2, (x - x0) * 2, 2])
            else:
                x += 1
    blocks += [[x0, y0, x1 - x0, y1 - y0] for x0, y0, x1, y1 in SOLID]
    rails = []
    for name, pts, sort in NEAR_RAIL:
        inside = polygon_mask(im.size, pts, 2)
        # the rail's darker wood and its flowers, not the pale deck behind it
        light_deck = (r > 220) & (g > 165) & (b > 110) & (r - b > 60) & (r - b < 130)
        keep = inside & ~light_deck & ~(wet & ~polygon_mask(im.size, DECK, 2)) & (a[..., 3] > 0)
        keep = nd.binary_fill_holes(nd.binary_opening(keep)) & inside
        piece = a.copy()
        piece[..., 3] = np.where(keep, a[..., 3], 0)
        ys, xs = np.nonzero(keep)
        x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        Image.fromarray(piece[y0:y1, x0:x1].astype(np.uint8), "RGBA").save(OUT.parent / f"{name}.png")
        rails.append({"key": f"{name}.png", "x": x0 / 2, "y": y0 / 2, "sortY": sort})
    json.dump({"blocks": blocks, "deck": DECK, "rails": rails}, open(OUT.parent / "river_layout.json", "w"), indent=1)
    print(len(blocks), "blocks")


layout()
