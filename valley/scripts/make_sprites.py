"""Turn the hi-res concept art in assets/ into small game sprites.

The originals are painted pixel art upscaled ~10-20x with soft edges, so a
box filter followed by a hard alpha threshold keeps the shapes readable at
game size without blurring the outline.
"""
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "valley" / "src" / "assets" / "sprites"

CHAR_HEIGHT = 72
CROP_SIZE = 32
CROP_WIDTH = 28


def shrink(img: Image.Image, scale: float) -> Image.Image:
    w, h = max(1, round(img.width * scale)), max(1, round(img.height * scale))
    small = np.array(img.resize((w, h), Image.BOX))
    small[..., 3] = np.where(small[..., 3] >= 128, 255, 0)
    return Image.fromarray(small)


def trim(img: Image.Image) -> Image.Image:
    return img.crop(img.getbbox())


def character(src: str, name: str) -> None:
    img = trim(Image.open(ROOT / src).convert("RGBA"))
    shrink(img, CHAR_HEIGHT / img.height).save(OUT / f"{name}.png")


def column_runs(alpha: np.ndarray) -> list[tuple[int, int]]:
    cols = (alpha > 0).any(axis=0)
    runs, start = [], None
    for x, on in enumerate(cols):
        if on and start is None:
            start = x
        if not on and start is not None:
            runs.append((start, x))
            start = None
    if start is not None:
        runs.append((start, len(cols)))
    return runs


def clear_card(a: np.ndarray) -> np.ndarray:
    # Some crop sheets sit on cream cards with a brown border. Cut the border
    # off, then flood the cream from the edges so the plant keeps its own
    # light pixels (flowers, highlights).
    h, w = a.shape[:2]
    inset = round(w * 0.05)
    a = a[inset : h - inset, inset : w - inset].copy()
    h, w = a.shape[:2]
    light = (a[..., :3].min(axis=2) > 215) & (a[..., 3] > 0)
    seen = np.zeros((h, w), bool)
    queue = deque((y, x) for y in range(h) for x in (0, w - 1)) + deque((y, x) for x in range(w) for y in (0, h - 1))
    while queue:
        y, x = queue.popleft()
        if seen[y, x] or not light[y, x]:
            continue
        seen[y, x] = True
        a[y, x, 3] = 0
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not seen[ny, nx]:
                queue.append((ny, nx))
    return a


def crop(src: str, name: str) -> None:
    sheet = np.array(Image.open(ROOT / src).convert("RGBA"))
    runs = [r for r in column_runs(sheet[..., 3] > 40) if r[1] - r[0] > sheet.shape[1] * 0.1]
    assert len(runs) == 4, (src, runs)
    frames = []
    for x0, x1 in runs:
        part = sheet[:, x0:x1]
        rows = np.where((part[..., 3] > 40).any(axis=1))[0]
        part = part[rows[0] : rows[-1] + 1]
        if (part[..., :3].min(axis=2) > 215).mean() > 0.3:
            part = clear_card(part)
        part[..., 3] = np.where(part[..., 3] > 40, part[..., 3], 0)
        frames.append(trim(Image.fromarray(part)))
    scale = CROP_WIDTH / max(f.width for f in frames)
    strip = Image.new("RGBA", (CROP_SIZE * 4, CROP_SIZE))
    for i, f in enumerate(frames):
        s = shrink(f, scale)
        strip.alpha_composite(s, (i * CROP_SIZE + (CROP_SIZE - s.width) // 2, CROP_SIZE - s.height))
    strip.save(OUT / f"{name}.png")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    character("assets/characters/li_front.png", "li")
    character("assets/characters/ye_front.png", "ye")
    crop("assets/crops/watermelon.png", "watermelon")
    crop("assets/crops/mango.png", "mango")
