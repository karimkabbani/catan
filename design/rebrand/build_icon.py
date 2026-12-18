#!/usr/bin/env python3
"""Build the Phoenicia app icon set from one square source image.

usage: python3 build_icon.py <source.png|webp> [out-dir]   (out-dir defaults to ./icon next to this script)

The source is the 1024 px ChatGPT painting (gold ship on navy, full bleed, no rounded corners). Writes:
  icon-1024.png            App Store / Xcode (no transparency, square; Apple rounds the corners)
  icon-play-512.png        Google Play store listing (Play rounds the corners)
  apple-touch-icon.png     180 px, iPhone home screen (web app)
  icon-167.png             iPad Pro home screen (web app)
  icon-192.png, icon-512.png   web manifest, purpose "any"
  icon-maskable-512.png    web manifest, purpose "maskable": the ship fits the central 80% circle
  icon-android-1024.png    Android adaptive icon (one full-bleed layer): the ship fits the 66/108 safe circle
Shrunk versions keep the painting's own sea and sky: the picture is scaled down onto its edge colour with
a soft edge, so no seam shows.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

src = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'icon')
os.makedirs(out, exist_ok=True)

im = Image.open(src).convert('RGB')
assert im.size[0] == im.size[1], 'source must be square'
im = im.resize((1024, 1024), Image.LANCZOS) if im.size[0] != 1024 else im
a = np.asarray(im).astype(int)

# The ship: gold (red well above blue); the sea and sky are blue.
ship = (a[..., 0] > a[..., 2] + 25) & (a[..., 0] > 90)
ys, xs = np.nonzero(ship)
reach = np.percentile(np.hypot(xs - 511.5, ys - 511.5), 99.9)   # ship's farthest point from the centre
edge = np.concatenate([a[:8], a[-8:], a[:, :8].transpose(1, 0, 2), a[:, -8:].transpose(1, 0, 2)]).reshape(-1, 3)
bg = tuple(int(v) for v in edge.mean(0))


def shrink(scale, size=1024):
    """The whole painting scaled by `scale`, centred on its edge colour, edges feathered."""
    n = round(1024 * scale)
    small = im.resize((n, n), Image.LANCZOS)
    mask = Image.new('L', (n, n), 0)
    f = round(n * 0.10)
    mask.paste(255, (f, f, n - f, n - f))
    mask = mask.filter(ImageFilter.GaussianBlur(f / 2.5))
    canvas = Image.new('RGB', (1024, 1024), bg)
    canvas.paste(small, ((1024 - n) // 2, (1024 - n) // 2), mask)
    return canvas.resize((size, size), Image.LANCZOS) if size != 1024 else canvas


def save(img, name, size=None):
    if size:
        img = img.resize((size, size), Image.LANCZOS)
    img.save(os.path.join(out, name), optimize=True)


save(im, 'icon-1024.png')
save(im, 'icon-play-512.png', 512)
save(im, 'apple-touch-icon.png', 180)
save(im, 'icon-167.png', 167)
save(im, 'icon-192.png', 192)
save(im, 'icon-512.png', 512)
# Maskable: safe zone is a circle of radius 40% of the icon. Adaptive Android: radius 33/108.
save(shrink(min(1, 0.40 * 1024 / reach * 0.97)), 'icon-maskable-512.png', 512)
save(shrink(0.3056 * 1024 / reach * 0.97), 'icon-android-1024.png')
print(f'ship reach {reach:.0f} px of 512; background {bg}; wrote {out}')
