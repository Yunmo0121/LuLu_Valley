"""Copy the shared maps, sprites and data into the Godot project.

The Tiled maps in maps/, the sprites made by valley/scripts/make_sprites.py and
the JSON data in valley/src/data stay the single source; the Godot project keeps
a copy so it opens on its own. Run again after changing any of them:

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
    ROOT / "valley" / "src" / "assets" / "sprites": ART / "sprites",
    ROOT / "valley" / "src" / "data": ROOT / "godot" / "data",
}
TEXT = ROOT / "valley" / "src" / "i18n" / "text.json"
# Fonts come from the web valley's npm packages, so run `npm install` in valley/ first.
FONTS = ROOT / "valley" / "node_modules" / "@fontsource"
FONT_FILES = [
    FONTS / "pixelify-sans" / "files" / "pixelify-sans-latin-700-normal.woff2",
    FONTS / "zcool-kuaile" / "files" / "zcool-kuaile-chinese-simplified-400-normal.woff2",
]
# Godot's own import files and the editor-only preview images are not needed.
SKIP = shutil.ignore_patterns("*.import", "README.md", "Preview.png", "Original_Concept.png")


def main():
    for src, dst in COPIES.items():
        # Clear stale copies, but keep Godot's .import files so the editor need not reimport.
        if dst.exists():
            for f in dst.rglob("*"):
                if f.is_file() and f.suffix != ".import":
                    f.unlink()
        shutil.copytree(src, dst, ignore=SKIP, dirs_exist_ok=True)
        print(f"{src.relative_to(ROOT)} -> {dst.relative_to(ROOT)}")
    shutil.copy(TEXT, ROOT / "godot" / "data" / "text.json")
    (ART / "fonts").mkdir(exist_ok=True)
    for f in FONT_FILES:
        shutil.copy(f, ART / "fonts" / f.name)
        print(f"{f.relative_to(ROOT)} -> godot/art/fonts")


main()
