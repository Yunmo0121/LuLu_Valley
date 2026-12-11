"""The two adventure entrances (orange balloon station, gold mine) sized for the valley.

Cropped to the art and shrunk with BOX to twice the size they're shown at (a tenth of
the painting, like the restaurant); the faint halo below alpha 100 is dropped.

    python3 valley/scripts/make_entrances.py
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SCALE = 0.2

for name in ['orange_adventure', 'gold_mining']:
    im = Image.open(ROOT / 'maps/entrances/assets' / f'{name}.png').convert('RGBA')
    im = im.crop(im.getbbox())
    small = im.resize((round(im.width * SCALE), round(im.height * SCALE)), Image.Resampling.BOX)
    a = small.getchannel('A').point(lambda v: 255 if v >= 100 else 0)
    small.putalpha(a)
    small.save(ROOT / 'maps/entrances' / f'{name}_valley.png')
    print(name, small.size)
