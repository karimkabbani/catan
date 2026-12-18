#!/usr/bin/env python3
"""Turn the ChatGPT art sheets into the game-ready rebrand asset set.

Usage:
    python3 design/rebrand/build_assets.py <sources-dir> [<out-dir>]

<sources-dir> holds the originals as saved in Drive (02 Projects/catan/rebrand-art):
    forest.png hills.png pasture.png fields.png mountains.png desert.png sea.png
    pieces.png road.png robber.png ports.png pier.png resources.png devcards.png
    avatars.png textures.png
Sheets with several objects are on a flat magenta (#FF00FF) background. The crop boxes
below are fractions of each sheet and match the current images; a new sheet with a
different layout needs its boxes adjusted (check the printed sizes and the contact sheet).

<out-dir> defaults to design/rebrand/assets next to this script. Needs Pillow and numpy.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else None
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, 'assets')
if not SRC:
    sys.exit(__doc__)

# Player colours, measured against the original pieces (darker and more saturated than v1).
COLOURS = {'red': (158, 22, 16), 'blue': (30, 66, 150), 'green': (24, 96, 34), 'yellow': (196, 152, 6)}
TILES = ['forest', 'hills', 'pasture', 'fields', 'mountains', 'desert']


def src(name):
    return os.path.join(SRC, name + '.png')


def out(rel):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    return p


def key_magenta(path):
    """Magenta background to transparency, with the pink fringe pulled out of the edges."""
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(r, b) - g                      # ~255 on pure magenta, <= 0 on the art
    alpha = np.clip((200 - m) / 120, 0, 1)
    spill = np.clip(np.minimum(r, b) - g - 20, 0, None) * (alpha < 1)
    rgb = np.dstack([np.clip(r - spill * 0.8, 0, 255), g, np.clip(b - spill * 0.8, 0, 255)])
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')


def crop(im, box):
    """Tight crop of the opaque pixels inside a fractional box."""
    W, H = im.size
    x0, y0, x1, y1 = int(box[0] * W), int(box[1] * H), int(box[2] * W), int(box[3] * H)
    sub = np.asarray(im.crop((x0, y0, x1, y1)))[..., 3] > 40
    ys, xs = np.where(sub)
    return im.crop((x0 + xs.min(), y0 + ys.min(), x0 + xs.max() + 1, y0 + ys.max() + 1))


def fit(im, h=None, w=None):
    """Downscale (never up) to a target height or width."""
    s = min((h / im.height) if h else 1, (w / im.width) if w else 1, 1)
    return im if s >= 1 else im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)


def tint_pieces(im, rgb):
    """Recolour the plain light-grey parts (base, roof, door, shutters, flag); stone stays stone."""
    a = np.asarray(im).astype(np.float32)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    L = 0.299 * r + 0.587 * g + 0.114 * b
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    sat = (mx - mn) / (mx + 1e-3)
    m = Image.fromarray(((sat < 0.09) & (L > 95) & (al > 128)).astype(np.uint8) * 255)
    m = m.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
    sel = (np.asarray(m).astype(np.float32) / 255 * (sat < 0.14))[..., None]
    c = np.array(rgb, np.float32)
    shaded = np.clip(c * np.clip(L / 200.0, 0, 1.3)[..., None] ** 1.6 * 0.86, 0, 255)
    res = a[..., :3] * (1 - sel * 0.93) + shaded * sel * 0.93
    return Image.fromarray(np.dstack([res, al]).astype(np.uint8), 'RGBA')


def tint_road(im, rgb):
    """Whole road strip in the player colour, with rounded ends so two roads join cleanly at a corner."""
    a = np.asarray(im).astype(np.float32)
    L = (0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]) / 210.0
    c = np.array(rgb, np.float32)
    res = a[..., :3] * 0.08 + np.clip(c * np.clip(L, 0, 1.3)[..., None] ** 1.5 * 1.02, 0, 255) * 0.92
    h, w = a.shape[:2]
    cap = Image.new('L', (w, h), 0)
    ImageDraw.Draw(cap).rounded_rectangle((0, 0, w - 1, h - 1), radius=h // 2, fill=255)
    al = np.minimum(a[..., 3], np.asarray(cap).astype(np.float32))
    return Image.fromarray(np.dstack([res, al]).astype(np.uint8), 'RGBA')


written = []


def save(im, rel, **kw):
    p = out(rel)
    im.save(p, **kw)
    written.append((rel, im.size))


# 1. Terrain tiles and sea: square, 1024 px, WebP (the game crops tiles to a hex itself).
for t in TILES + ['sea']:
    im = Image.open(src(t)).convert('RGB').resize((1024, 1024), Image.LANCZOS)
    save(im, f'tiles/{t}.webp', quality=90, method=6)

# 2. Settlement and city in four colours, road in four colours (rounded ends).
pieces = key_magenta(src('pieces'))
settle, city = crop(pieces, (0, .3, .45, .8)), crop(pieces, (.47, .1, 1, .8))
road = fit(crop(key_magenta(src('road')), (0, 0, 1, 1)), w=800)
for name, rgb in COLOURS.items():
    save(fit(tint_pieces(settle, rgb), h=256), f'pieces/settlement-{name}.png', optimize=True)
    save(fit(tint_pieces(city, rgb), h=320), f'pieces/city-{name}.png', optimize=True)
    save(tint_road(road, rgb), f'pieces/road-{name}.png', optimize=True)

# 3. Robber: with eyes, and the empty hood that wears the robbing player's face.
rob = key_magenta(src('robber'))
save(fit(crop(rob, (0, 0, .5, 1)), h=400), 'robber/robber.png', optimize=True)
save(fit(crop(rob, (.5, 0, 1, 1)), h=400), 'robber/robber-body.png', optimize=True)

# 4. Port and resource badges (one round medallion per resource; "any" is blank for 3:1), pier.
ports = key_magenta(src('ports'))
for name, box in {'wood': (0, 0, .34, .5), 'brick': (.34, 0, .66, .5), 'sheep': (.66, 0, 1, .5),
                  'wheat': (0, .5, .34, 1), 'ore': (.34, .5, .66, 1), 'any': (.66, .5, 1, 1)}.items():
    save(fit(crop(ports, box), h=256), f'ports/{name}.png', optimize=True)
def darken_wood(im, f=0.56):
    """Darker, warmer planks so the pier reads against the sea (measured: original ~ brightness 63)."""
    a = np.asarray(im).astype(np.float32)
    rgb = a[..., :3] * np.array([f * 1.05, f, f * 0.9], np.float32)
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a[..., 3]]).astype(np.uint8), 'RGBA')


save(darken_wood(fit(crop(key_magenta(src('pier')), (0, 0, 1, 1)), w=600)), 'ports/pier.png', optimize=True)

# 5. Standalone resource objects (kept for cards and trade screens).
res = key_magenta(src('resources'))
for name, box in {'wood': (0, 0, .2, 1), 'brick': (.2, 0, .4, 1), 'sheep': (.4, 0, .6, 1),
                  'wheat': (.6, 0, .75, 1), 'ore': (.79, 0, 1, 1)}.items():
    save(fit(crop(res, box), h=200), f'resources/{name}.png', optimize=True)

# 6. Development cards (5 faces + back) and the four default portraits.
dev = key_magenta(src('devcards'))
for name, box in {'knight': (0, 0, .34, .5), 'road-building': (.34, 0, .66, .5), 'year-of-plenty': (.66, 0, 1, .5),
                  'monopoly': (0, .5, .34, 1), 'victory-point': (.34, .5, .66, 1), 'back': (.66, .5, 1, 1)}.items():
    save(crop(dev, box).convert('RGB'), f'cards/{name}.webp', quality=90, method=6)
av = key_magenta(src('avatars'))
for i, (name, box) in enumerate({'red': (0, 0, .25, 1), 'blue': (.25, 0, .5, 1),
                                 'green': (.5, 0, .75, 1), 'yellow': (.75, 0, 1, 1)}.items(), 1):
    save(fit(crop(av, box), h=256), f'avatars/p{i}-{name}.png', optimize=True)

# 7. UI textures: wood planks and parchment (left and right halves).
tex = Image.open(src('textures')).convert('RGB')
w, h = tex.size
save(tex.crop((0, 0, w // 2 - 6, h)), 'ui/wood.webp', quality=88, method=6)
save(tex.crop((w // 2 + 6, 0, w, h)), 'ui/parchment.webp', quality=88, method=6)

total = 0
for rel, size in written:
    b = os.path.getsize(os.path.join(OUT, rel))
    total += b
    print(f'{rel:32s} {size[0]:>5}x{size[1]:<5} {b / 1024:7.0f} KB')
print(f'{len(written)} files, {total / 1024 / 1024:.1f} MB -> {OUT}')
