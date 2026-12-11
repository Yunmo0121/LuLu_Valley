"""Small numpy helpers for painting pixel-art ground: noise, blur, curves, masks."""
import math

import numpy as np
from PIL import Image, ImageDraw

BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], dtype=np.uint8)


def grid(h, w):
    return np.mgrid[0:h, 0:w]


def bayer(h, w):
    yy, xx = grid(h, w)
    return BAYER[yy % 4, xx % 4]


def noise(shape, scale, seed):
    """Smooth value noise in 0..1, one lattice point every `scale` samples."""
    h, w = shape
    r = np.random.default_rng(seed)
    lat = r.random((int(h / scale) + 3, int(w / scale) + 3))
    yy, xx = grid(h, w)
    fy, fx = yy / scale, xx / scale
    iy, ix = fy.astype(int), fx.astype(int)
    ty, tx = fy - iy, fx - ix
    ty, tx = ty * ty * (3 - 2 * ty), tx * tx * (3 - 2 * tx)
    top = lat[iy, ix] * (1 - tx) + lat[iy, ix + 1] * tx
    bot = lat[iy + 1, ix] * (1 - tx) + lat[iy + 1, ix + 1] * tx
    return top * (1 - ty) + bot * ty


def fbm(shape, scales, seed):
    """Several noises at scales that are not multiples of each other, so no grid shows through."""
    total = sum(1 / i for i in range(1, len(scales) + 1))
    return sum(noise(shape, sc, seed + i) / (i + 1) for i, sc in enumerate(scales)) / total


def blur(a, r):
    """Three box blurs, close enough to a gaussian."""
    a = a.astype(float)
    if r < 1:
        return a
    for _ in range(3):
        for axis in (0, 1):
            k = 2 * r + 1
            pad = np.pad(a, [(r, r) if i == axis else (0, 0) for i in range(2)], mode="edge")
            c = np.cumsum(pad, axis=axis)
            c = np.concatenate([np.zeros_like(c.take([0], axis=axis)), c], axis=axis)
            n = c.shape[axis]
            a = (c.take(range(k, n), axis=axis) - c.take(range(0, n - k), axis=axis)) / k
    return a


def curve(points, step=1.0):
    """Catmull-Rom through the points, densely sampled."""
    p = [points[0]] + list(points) + [points[-1]]
    out = []
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = (np.array(v, float) for v in p[i - 1:i + 3])
        n = max(2, int(np.linalg.norm(p2 - p1) / step))
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(np.array(points[-1], float))
    return out


def stroke(shape, points, width, seed, scale=1.0):
    """A ribbon along a curve whose width drifts a little, 0..1. Points are scaled by `scale`."""
    h, w = shape
    img = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(img)
    pts = curve([(x * scale, y * scale) for x, y in points], step=max(1.0, scale / 4))
    phase = np.random.default_rng(seed).random() * 6.28
    for i, (x, y) in enumerate(pts):
        r = width * scale * (1 + 0.2 * math.sin(i * 0.05 / scale * 4 + phase)) / 2
        d.ellipse([x - r, y - r, x + r, y + r], fill=255)
    return np.array(img) / 255.0


def blob(shape, cx, cy, rx, ry, seed, amp=0.2):
    h, w = shape
    yy, xx = grid(h, w)
    ang = np.arctan2((yy - cy) / ry, (xx - cx) / rx)
    knots = 1 + amp * (np.random.default_rng(seed).random(12) - 0.5) * 2
    radius = np.interp(ang, np.linspace(-np.pi, np.pi, 13), np.append(knots, knots[0]))
    return (((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 < radius ** 2).astype(float)


def organic(mask, seed, soften=2, wobble=0.3):
    """Round a mask's corners and roughen its edge."""
    return blur(mask, soften) + (noise(mask.shape, 9, seed) - 0.5) * wobble > 0.5


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
