"""The Lulu restaurant (the tin can) for the valley: cropped to its art and scaled by area
average to a fifth of the original, twice the tenth it's drawn at, so it keeps its
detail at the valley's zoom. Nothing is redrawn or recoloured.
Writes maps/kitchen/restaurant_valley.png.

    python3 valley/scripts/make_restaurant.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "maps" / "kitchen" / "assets" / "Restaurant.png"
OUT = ROOT / "maps" / "kitchen" / "restaurant_valley.png"
SCALE = 0.2


def main():
    im = Image.open(SRC).convert("RGBA")
    box = im.getbbox()
    im = im.crop(box)
    size = (round(im.width * SCALE), round(im.height * SCALE))
    small = im.resize(size, Image.Resampling.BOX)
    # the pack cleared faint halo pixels; keep edges crisp after scaling
    small.putalpha(small.getchannel("A").point(lambda v: 255 if v > 100 else 0))
    small.save(OUT)
    print("restaurant written", size, "cropped from", box)


main()
