"""Copy maps, sprites, data and fonts into godot/. The originals stay where they are.

    python3 godot/tools/sync.py
"""
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "godot" / "art"

COPIES = {
    ROOT / "maps" / "valley": ART / "maps" / "valley",
    ROOT / "maps" / "luhome": ART / "maps" / "luhome",
    ROOT / "maps" / "lulu_home": ART / "maps" / "lulu_home",
    ROOT / "maps" / "windmill": ART / "maps" / "windmill",
    ROOT / "maps" / "wheat_shop": ART / "maps" / "wheat_shop",
    ROOT / "valley" / "src" / "assets" / "sprites": ART / "sprites",
    ROOT / "valley" / "src" / "data": ROOT / "godot" / "data",
}
TEXT = ROOT / "valley" / "src" / "i18n" / "text.json"
# fonts come from valley/node_modules, run npm install there first
FONTS = ROOT / "valley" / "node_modules" / "@fontsource"
FONT_FILES = [
    FONTS / "pixelify-sans" / "files" / "pixelify-sans-latin-700-normal.woff2",
    FONTS / "zcool-kuaile" / "files" / "zcool-kuaile-chinese-simplified-400-normal.woff2",
]
# single pictures for the HD-2D meadow trial
MEADOW = [
    ROOT / "maps" / "trees" / "tree_green.png",
    ROOT / "maps" / "trees" / "tree_haitang.png",
    ROOT / "maps" / "windmill" / "sprites" / "windmill_exterior.png",
    ROOT / "maps" / "kitchen" / "restaurant_valley.png",
    ROOT / "maps" / "pond" / "pond_base.png",
    ROOT / "maps" / "pond" / "sprites" / "plants" / "reeds.png",
    ROOT / "maps" / "pond" / "sprites" / "plants" / "daisies_small.png",
    ROOT / "maps" / "pond" / "sprites" / "terrain" / "rock_moss.png",
    ROOT / "maps" / "pond" / "sprites" / "plants" / "clover.png",
    ROOT / "maps" / "roads" / "sprites" / "dirt_ew.png",
    ROOT / "maps" / "entrances" / "orange_adventure_valley.png",
    ROOT / "maps" / "entrances" / "gold_mining_valley.png",
    ROOT / "maps" / "wheat_shop" / "sprites" / "exterior" / "wheat_shop_exterior.png",
    ROOT / "maps" / "pond" / "sprites" / "props" / "dock_lantern.png",
    ROOT / "maps" / "pond" / "sprites" / "props" / "bucket.png",
    ROOT / "maps" / "pond" / "sprites" / "plants" / "cattail_medium.png",
    ROOT / "maps" / "pond" / "sprites" / "plants" / "lily_single.png",
    ROOT / "maps" / "pond" / "sprites" / "plants" / "lily_pink.png",
    ROOT / "maps" / "pond" / "sprites" / "terrain" / "rocks_cluster.png",
    ROOT / "maps" / "pond" / "sprites" / "fish" / "fish_green.png",
    ROOT / "maps" / "pond" / "sprites" / "fish" / "fish_gold.png",
    ROOT / "maps" / "pond" / "sprites" / "fish" / "fish_koi.png",
    ROOT / "maps" / "pond" / "animations" / "fishing_feedback.png",
    ROOT / "maps" / "pond" / "sprites" / "plants" / "yellow_flowers.png",
    ROOT / "maps" / "pond" / "sprites" / "terrain" / "white_flowers.png",
    ROOT / "maps" / "pond" / "sprites" / "terrain" / "pink_flowers.png",
    ROOT / "maps" / "pond" / "sprites" / "terrain" / "rock_small.png",
]
SKIP = shutil.ignore_patterns("*.import", "README.md", "Preview.png", "Original_Concept.png")


def main():
    for src, dst in COPIES.items():
        # keep .import files or the editor reimports everything
        if dst.exists():
            for f in dst.rglob("*"):
                if f.is_file() and f.suffix != ".import":
                    f.unlink()
        shutil.copytree(src, dst, ignore=SKIP, dirs_exist_ok=True)
        print(f"{src.relative_to(ROOT)} -> {dst.relative_to(ROOT)}")
    (ART / "meadow").mkdir(exist_ok=True)
    for f in MEADOW:
        shutil.copy(f, ART / "meadow" / f.name)
    shutil.copy(TEXT, ROOT / "godot" / "data" / "text.json")
    (ART / "fonts").mkdir(exist_ok=True)
    for f in FONT_FILES:
        shutil.copy(f, ART / "fonts" / f.name)
        print(f"{f.relative_to(ROOT)} -> godot/art/fonts")


main()
