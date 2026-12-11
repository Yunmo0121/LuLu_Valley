"""Road pieces from maps/roads/sprites/ (176 px each) for the valley.

A road piece covers 2 x 2 valley tiles (32 px). The pack's pieces sit inside a 176 px
canvas with empty margins, so each is cropped to its art and fitted to the cell, which
makes neighbours meet; then it's scaled by area average to 64 px, twice what it's drawn
at, to keep its detail at the valley's zoom. Small things (rocks, tufts, flowers) keep
their size relative to the canvas. Nothing is redrawn or recoloured.
Writes maps/roads/valley/*.png.

    python3 valley/scripts/make_roads.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "maps" / "roads" / "sprites"
OUT = ROOT / "maps" / "roads" / "valley"
SIZE = 64
# stone pieces that are loose stones on grass rather than a path
SMALL = {"stone_pair", "stone_pair_flowers", "stone_single", "stone_triple", "stone_round", "stone_cluster"}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for f in sorted(SRC.glob("*.png")):
        im = Image.open(f).convert("RGBA")
        road = f.stem.split("_")[0] in ("dirt", "stone", "wood") and f.stem not in SMALL
        if road:
            small = im.crop(im.getbbox()).resize((SIZE, SIZE), Image.Resampling.BOX)
        else:
            box = im.getbbox()
            k = SIZE / im.width
            small = im.crop(box).resize((max(1, round((box[2] - box[0]) * k)), max(1, round((box[3] - box[1]) * k))), Image.Resampling.BOX)
        a = small.getchannel("A").point(lambda v: 255 if v > 110 else 0)
        small.putalpha(a)
        small.save(OUT / f.name)
    print("roads written to", OUT)


main()
