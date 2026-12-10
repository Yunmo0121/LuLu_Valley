"""Pick the third-party art we use out of the downloaded packs, restyle it and
file it under godot/assets/. The packs themselves are not kept in the repo;
see godot/assets/CREDITS.md for where to get them.

    python3 -I godot/tools/import_assets.py /path/to/downloads

The folder holds one directory per pack: food16, kenney_tinyfarm, idylwild_foliage.
"""
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
from restyle import restyle

OUT = Path(__file__).resolve().parents[1] / "assets"

FOOD = {
    "fruit": "watermelon_whole watermelon_slice kiwi mango peach pineapple strawberry apple_red apple_green banana "
    "cherries grapes_purple lemon orange pear plum lychee coconut_whole pomegranate persimmon durian fig blueberries",
    "veg": "carrot corn potato tomato eggplant cucumber pumpkin mushroom radish turnip cabbage onion_brown garlic "
    "broccoli taro yam",
    "dish": "burger french_fries hotdog pizza_cheese_slice sandwich dumpling dango mochi rice_ball sushi_roll "
    "soup_miso soup_mushroom pancakes egg_fried steak_grilled sausage taco fish_sticks shrimp_fried "
    "chicken_drumstick_cooked bacon bread_loaf_brown croissant",
    "sweet": "cake_slice_chocolate cake_slice_plain cupcake_vanilla cookie doughnut_pink_sprinkles icecream_vanilla "
    "pie_cherry_slice pie_pumpkin_slice honey_pot popsicle waffle muffin_blueberry gingerbread_man",
}

# Kenney's tiles are numbered row by row, 12 to a row, 16px with 1px between.
KENNEY = {
    "tools": {"watering_can": 84, "bucket": 85, "shovel": 86, "axe": 87, "sickle": 88},
    "farm": {"seed_bag_carrot": 9, "seed_bag_turnip": 21, "seed_bag_corn": 33, "seed_bag_tomato": 45,
             "seed_bag_cabbage": 57, "seed_bag_wheat": 69, "sack": 74, "milk": 123, "egg": 125,
             "hay": 96, "sunflower": 83},
    "animals": {"sheep": 120, "cow": 121, "chicken": 122},
}


def save(img, *path):
    dest = OUT.joinpath(*path)
    dest.parent.mkdir(parents=True, exist_ok=True)
    img.save(dest)


def food(src):
    for kind, names in FOOD.items():
        for name in names.split():
            save(restyle(Image.open(src / "food" / f"{name}.png")), "items", "food", kind, f"{name}.png")


def kenney(src):
    for kind, tiles in KENNEY.items():
        for name, n in tiles.items():
            where = "animals" if kind == "animals" else Path("items") / kind
            save(restyle(Image.open(src / "Tiles" / f"tile_{n:04d}.png")), *Path(where).parts, f"{name}.png")


def idylwild(src):
    sheet = Image.open(src / "foliage_pack.png").convert("RGBA")
    # four 16px frames of flame side by side
    fire = sheet.crop((112, 135, 176, 160))
    frames = Image.new("RGBA", (64, 25))
    frames.paste(fire)
    save(restyle(frames), "nature", "campfire_strip.png")
    # two columns by five rows of 16px flower patches
    n = 0
    for row in range(5):
        for col in range(2):
            x, y = 208 + col * 16, 240 + row * 16
            save(restyle(sheet.crop((x, y, x + 16, y + 16))), "nature", "flowers", f"flowers_{n}.png")
            n += 1


def main():
    src = Path(sys.argv[1])
    food(src / "food16")
    kenney(src / "kenney_tinyfarm")
    idylwild(src / "idylwild_foliage")


main()
