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
    shutil.copy(TEXT, ROOT / "godot" / "data" / "text.json")
    (ART / "fonts").mkdir(exist_ok=True)
    for f in FONT_FILES:
        shutil.copy(f, ART / "fonts" / f.name)
        print(f"{f.relative_to(ROOT)} -> godot/art/fonts")


main()
