#!/usr/bin/env python3
"""Turn the ChatGPT art sheets into the game-ready rebrand asset set.

Usage:
    python3 design/rebrand/build_assets.py <sources-dir> [<out-dir>] [--theme classic|mena|phoenicia]

<sources-dir> holds the originals as saved in Drive (02 Projects/catan/rebrand-art):
    forest.png hills.png pasture.png fields.png mountains.png desert.png sea.png
    pieces.png road.png robber.png ports.png pier.png resources.png devcards.png
    avatars.png textures.png
Sheets with several objects are on a flat magenta (#FF00FF) background. The crop boxes
below are fractions of each sheet and match the current images; a new sheet with a
different layout needs its boxes adjusted (check the printed sizes and the contact sheet).

<out-dir> defaults to design/rebrand/assets (classic) or design/rebrand/assets-mena next to this script.
--theme mena reads the Middle Eastern pass (rebrand-art/mena/mena_*.png): its sheets have a different
layout (three robbers incl. a fox, 2x2 portraits, cards on a cream background, no standalone resources).
--theme phoenicia is the one set we ship (chosen 2026-12-19): the Middle Eastern pass as its base, with the
Phoenicia sheets (rebrand-art/mena/phoenicia_*.png) on top: pieces, robber, cards, plus the six House crests
and the throne. A name without a phoenicia_ sheet falls back to mena_ (tiles, ports, pier, road, textures,
default portraits). Six player colours: purple (Tylos) and black (Carthage) are tinted in code.
Needs Pillow and numpy.
"""
import os
import sys

import colorsys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
THEMES = ('classic', 'mena', 'phoenicia')
THEME = sys.argv[sys.argv.index('--theme') + 1] if '--theme' in sys.argv else 'classic'
if THEME not in THEMES:
    sys.exit(f'unknown theme {THEME}: use one of {", ".join(THEMES)}')
ARGS = [a for a in ARGS if a not in THEMES]
SRC = ARGS[0] if ARGS else None
OUT = ARGS[1] if len(ARGS) > 1 else os.path.join(HERE, {'classic': 'assets', 'mena': 'assets-mena', 'phoenicia': 'assets-phoenicia'}[THEME])
if not SRC:
    sys.exit(__doc__)
PREFIX = {'classic': '', 'mena': 'mena_', 'phoenicia': 'phoenicia_'}[THEME]
FALLBACK = 'mena_' if THEME == 'phoenicia' else None   # phoenicia: sheets not redrawn come from the mena pass
NO_FALLBACK = {'city'}                                # its city is on the phoenicia pieces sheet, not mena_city

# Where each object sits on its sheet (fractions of the sheet), per theme.
G3x2 = [(0, 0, .34, .5), (.34, 0, .66, .5), (.66, 0, 1, .5), (0, .5, .34, 1), (.34, .5, .66, 1), (.66, .5, 1, 1)]
LAYOUT = {
    'classic': {
        'settlement': (0, .3, .45, .8), 'city': (.47, .1, 1, .8),
        'robber': {'robber': (0, 0, .5, 1), 'robber-body': (.5, 0, 1, 1)},
        'avatars': [(0, 0, .25, 1), (.25, 0, .5, 1), (.5, 0, .75, 1), (.75, 0, 1, 1)],
        'base_scale': None, 'city_paint': [], 'city_plate_w': None, 'city_pole_cut': 0, 'city_flag_scale': 1, 'city_flag_flip': False, 'city_sheet_base_scale': None, 'sea': None, 'wood_quiet': None, 'mountains_grade': None,
    },
    'mena': {
        'settlement': (0, .35, .45, .8), 'city': (.5, .12, 1, .8),
        'robber': {'robber': (0, 0, .34, 1), 'robber-body': (.34, 0, .67, 1), 'robber-fox': (.67, 0, 1, 1)},
        'avatars': [(0, 0, .5, .5), (.5, 0, 1, .5), (0, .5, .5, 1), (.5, .5, 1, 1)],
        # Player colour reads better with a wider base plate and a painted wind-tower top (fractions of the city crop).
        'base_scale': 1.22, 'city_paint': [(.488, .108, 1, .454)],
        # Scale cities by their base plate, not their height, so a tall flag doesn't shrink the building.
        'city_plate_w': 276,
        # A redrawn city on its own sheet: share of the bare flag pole to cut, flag scale, flip the flag to fly left
        # (flying right it covers the number token up-right of the city), and base widening. The domed city is drawn
        # with a short pole, the flag already flying left and a wide plate, so it needs none of them (1.0 redraws the
        # plate at the same width, in the same style as the settlements'). Widened 1.22 it came out smaller than before.
        'city_pole_cut': 0, 'city_flag_scale': 1, 'city_flag_flip': False, 'city_sheet_base_scale': 1.0,
        # Same sea as classic, shifted halfway toward the first turquoise: hue 194, brightness 99.
        'sea': (194, 99),
        # Inlay wood for the HUD at 40% contrast, a little darker, so it doesn't fight the icons.
        'wood_quiet': (0.40, 0.80),
        # The mountains came out pale and beige, close to the desert (brightness 140, contrast 40, vs classic 130/53):
        # 45% toward grey, a touch cooler, contrast x1.3, brightness 128, so ore reads as stone at a glance.
        'mountains_grade': (1.30, 128, 0.45, 6),
    },
}
LAYOUT['phoenicia'] = dict(LAYOUT['mena'], **{
    # Settlement left, city right; the city's pennant already flies left, and both plates are drawn wide.
    'settlement': (0, .25, .42, .8), 'city': (.42, .15, 1, .82),
    # Robber drawn front-on at eye level (like the app's), the second figure headless with the hood down: the
    # thief's photo becomes its head. Both cut with one box so the body keeps the hood's empty space above it.
    'robber': {'robber': (0, 0, .5, 1), 'robber-body': (.5, 0, 1, 1)}, 'robber_align': True,
    'base_scale': None, 'city_paint': [], 'city_sheet_base_scale': None,
    # Crests: Tylos, Tyre, Sidon on top; Byblos, Arwad, Carthage below. The grey field takes the House colour.
    'crests': dict(zip(['tylos', 'tyre', 'sidon', 'byblos', 'arwad', 'carthage'], G3x2)),
})
LAYOUT = LAYOUT[THEME]

# Player colours, measured against the original pieces (darker and more saturated than v1).
COLOURS = {'red': (158, 22, 16), 'blue': (30, 66, 150), 'green': (24, 96, 34), 'yellow': (196, 152, 6)}
if THEME == 'phoenicia':   # seats 5 and 6, as PCOLOR purple #8e4cc9 and black #3a3a40, darkened like the others
    COLOURS.update({'purple': (104, 46, 156), 'black': (64, 64, 72)})
HOUSES = {'tylos': 'purple', 'tyre': 'red', 'sidon': 'blue', 'byblos': 'green', 'arwad': 'yellow', 'carthage': 'black'}
# Crest fields: the player colours, except yellow, darkened to ochre so Arwad's gold tower doesn't melt into it.
CREST_FIELD = dict(COLOURS, yellow=(118, 82, 14))
TILES = ['forest', 'hills', 'pasture', 'fields', 'mountains', 'desert']


def src(name):
    p = os.path.join(SRC, PREFIX + name + '.png')
    if not os.path.exists(p) and FALLBACK and name not in NO_FALLBACK:
        return os.path.join(SRC, FALLBACK + name + '.png')
    return p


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


def key_outside(path):
    """key_magenta, but only for the magenta around the art: purple inside it (a cloth, a cushion) stays solid.
    The background is the low-alpha area connected to the sheet's edge, grown step by step from the border."""
    im = key_magenta(path)
    a = np.asarray(im).astype(np.float32)
    raw = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    m = np.minimum(raw[..., 0], raw[..., 2]) - raw[..., 1]
    bg = a[..., 3] < 128
    H, W, k = *bg.shape, 4                        # flood on a 4x coarser grid (fast), then back to full size
    hc, wc = H // k, W // k
    coarse = bg[:hc * k, :wc * k].reshape(hc, k, wc, k).all(axis=(1, 3))

    def flood(seen, inside, steps=None):
        n = 0
        while steps is None or n < steps:
            g = seen.copy()
            g[1:] |= seen[:-1]
            g[:-1] |= seen[1:]
            g[:, 1:] |= seen[:, :-1]
            g[:, :-1] |= seen[:, 1:]
            g &= inside
            if (g == seen).all():
                break
            seen, n = g, n + 1
        return seen

    seed = np.zeros_like(coarse)
    seed[0], seed[-1], seed[:, 0], seed[:, -1] = coarse[0], coarse[-1], coarse[:, 0], coarse[:, -1]
    out = np.zeros_like(bg)
    out[:hc * k, :wc * k] = np.repeat(np.repeat(flood(seed, coarse), k, 0), k, 1)
    out[0], out[-1], out[:, 0], out[:, -1] = bg[0], bg[-1], bg[:, 0], bg[:, -1]
    seen = flood(out & bg, bg, steps=3 * k)
    edge = np.asarray(Image.fromarray(seen.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(7))) > 0
    keep = edge | (m > 230)                       # keep the key at the art's outline and in pure-magenta holes
    al = np.where(keep, a[..., 3], 255)
    rgb = np.where(keep[..., None], a[..., :3], raw)
    return Image.fromarray(np.dstack([rgb, al]).astype(np.uint8), 'RGBA')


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


def widen_base(im, scale):
    """Swap the plain grey base plate for a wider one in the same tones (before tinting), keeping the building."""
    a = np.asarray(im).astype(np.float32)
    al = a[..., 3]
    H, W = al.shape
    L = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
    sat = (a[..., :3].max(-1) - a[..., :3].min(-1)) / (a[..., :3].max(-1) + 1e-3)
    stone = (sat > 0.14) & (a[..., 0] - a[..., 2] > 25)       # warm sandstone, not grey and not magenta fringe
    stone = np.asarray(Image.fromarray(stone.astype(np.uint8) * 255).filter(ImageFilter.MinFilter(3))
                       .filter(ImageFilter.MaxFilter(3))) > 0   # drop stray warm specks on the plate
    solid = al > 128
    xs = [np.where(solid[y])[0] for y in range(H)]
    hw = np.array([(x.max() - x.min()) / 2 if len(x) else 0 for x in xs])
    cxs = np.array([(x.max() + x.min()) / 2 if len(x) else 0 for x in xs])
    hw[:int(H * 0.62)] = 0                                      # roof eaves can be as wide as the plate
    rx = hw.max()
    wide = np.where(hw > rx - 2)[0]
    cx = float(np.median(cxs[wide]))
    ybot = max(y for y in range(H) if len(xs[y]))
    best = None                                                 # fit the plate's lower ellipse to the silhouette
    for y0 in range(int(wide.min()), int(wide.max()) + 1):
        ys = np.arange(y0, ybot)
        pred = rx * np.sqrt(np.clip(1 - ((ys - y0) / (ybot - y0)) ** 2, 0, 1))
        err = np.mean((pred - hw[ys]) ** 2)
        if best is None or err < best[0]:
            best = (err, y0, ybot - y0)
    _, y0, ry = best
    col = L[:, int(cx)]
    t = next((ybot - y for y in range(ybot, ybot - 60, -1) if col[y] > col[ybot - 3] + 18), 12)
    t = max(t, 12)
    yc = y0 - t if y0 - t > 0 else y0
    yb = np.array([(np.where(solid[:, x] & stone[:, x])[0].max() if (solid[:, x] & stone[:, x]).any() else -1)
                   for x in range(W)])
    # Bridge narrow dips in the wall's bottom edge (the door): find them with a 1-D closing, then fill each one
    # with a straight line between its two sides, so a sloping wall edge stays sloped (a flat fill left a wedge).
    k = 40
    dil = np.array([yb[max(0, x - k):x + k + 1].max() for x in range(W)])
    clo = np.array([dil[max(0, x - k):x + k + 1].min() for x in range(W)])
    ybs = yb.copy()
    dip = (yb >= 0) & (clo > yb + 3)
    x = 0
    while x < W:
        if not dip[x]:
            x += 1
            continue
        x1 = x
        while x1 < W and dip[x1]:
            x1 += 1
        lv = yb[x - 1] if x > 0 and yb[x - 1] >= 0 else None
        rv = yb[x1] if x1 < W and yb[x1] >= 0 else None
        lv, rv = (lv if lv is not None else rv), (rv if rv is not None else lv)
        if lv is not None:
            ybs[x:x1] = np.maximum(yb[x:x1], np.round(np.linspace(lv, rv, x1 - x + 2)[1:-1]).astype(int))
        x = x1
    yy = np.arange(H)[:, None]
    plate = (al > 0) & (yy > ybs[None, :] + 1) & (yy >= yc - ry - 3) & ~stone   # only within the plate's rows
    upper = plate & (yy < ybot - t - 4)
    topL = float(np.median(L[upper])) if upper.any() else 205.0
    lower = plate & (yy > ybot - t + 3)
    sideL = float(np.median(L[lower])) if lower.any() else topL - 30
    Rx, Ry = rx * scale, ry * scale
    padx, pady = int(np.ceil(Rx - rx)) + 2, int(np.ceil(Ry - ry)) + 2
    NW, NH, ncx, SS = W + 2 * padx, H + pady, cx + int(np.ceil(Rx - rx)) + 2, 4
    gy, gx = np.mgrid[0:NH * SS, 0:NW * SS].astype(np.float32) / SS
    u, vt, vb = (gx - ncx) / Rx, (gy - yc) / Ry, (gy - yc - t) / Ry
    top = u ** 2 + vt ** 2 <= 1
    side = ((u ** 2 + vb ** 2 <= 1) | ((np.abs(u) <= 1) & (gy >= yc) & (gy <= yc + t))) & ~top
    lum = np.zeros_like(gx)
    lum[top] = topL + 6 * vt[top] - 4 * u[top]
    lum[top & (np.sqrt(u ** 2 + vt ** 2) > 0.965) & (vt > -0.2)] = topL + 16    # rim highlight
    sv = np.clip((gy - (yc + np.sqrt(np.clip(1 - u ** 2, 0, 1)) * Ry)) / t, 0, 1)
    lum[side] = sideL + 10 - 14 * sv[side] - 10 * np.clip(u[side], 0, 1)
    cover = (top | side).astype(np.float32)
    def down(x):
        return np.asarray(Image.fromarray(x.astype(np.float32)).resize((NW, NH), Image.BOX))
    pa = down(cover * 255)
    pl = np.where(pa > 1, down(lum * cover) * 255 / np.maximum(pa, 1), 0)
    b = a.copy()
    b[..., 3] = np.where(plate, 0, al)
    bm = Image.fromarray(b[..., 3].astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
    b[..., 3] = np.minimum(b[..., 3], np.asarray(bm).astype(np.float32))
    cv = np.zeros((NH, NW, 4), np.float32)
    cv[0:H, padx:padx + W] = b
    ao = np.roll(np.asarray(Image.fromarray(cv[..., 3].astype(np.uint8)).filter(ImageFilter.GaussianBlur(9)))
                 .astype(np.float32) / 255, 5, axis=0)          # contact shadow of the walls on the plate
    noise = np.asarray(Image.fromarray((np.random.default_rng(3).normal(0, 3, (NH, NW)) + 128).clip(0, 255)
                       .astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32) - 128
    pl = np.clip(pl * (1 - 0.38 * ao) + noise, 0, 255)
    ba = cv[..., 3:4] / 255
    rgb = cv[..., :3] * ba + pl[..., None] * (1 - ba)
    return Image.fromarray(np.dstack([rgb, np.maximum(cv[..., 3], pa)]).clip(0, 255).astype(np.uint8), 'RGBA')


def paint_region(im, rgb, box, feather=3):
    """Paint every opaque pixel inside box (fractions of the image) in the player colour, keeping its shading."""
    a = np.asarray(im).astype(np.float32)
    H, W = a.shape[:2]
    m = np.zeros((H, W), np.uint8)
    m[int(box[1] * H):int(box[3] * H), int(box[0] * W):int(box[2] * W)] = 255
    m = np.asarray(Image.fromarray(m).filter(ImageFilter.GaussianBlur(feather))).astype(np.float32) / 255
    L = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
    shaded = np.clip(np.array(rgb, np.float32) * np.clip(L / 205.0, 0, 1.3)[..., None] ** 1.6 * 0.9, 0, 255)
    sel = (m * (a[..., 3] > 0))[..., None] * 0.9
    return Image.fromarray(np.dstack([a[..., :3] * (1 - sel) + shaded * sel, a[..., 3]]).astype(np.uint8), 'RGBA')


def fit_plate(im, plate_w):
    """Scale so the base plate (widest part of the bottom 30%) is plate_w pixels wide."""
    al = np.asarray(im)[..., 3]
    H = al.shape[0]
    w = max(int(np.ptp(np.where(al[y] > 128)[0])) + 1 for y in range(int(H * 0.7), H) if (al[y] > 128).any())
    k = plate_w / w
    return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)


def shorten_pole(im, cut):
    """Take rows out of the middle of the bare flag pole (the longest run of narrow rows in the top half)."""
    if not cut:
        return im
    a = np.asarray(im)
    al = a[..., 3]
    H = al.shape[0]
    w = np.array([np.ptp(np.where(al[y] > 128)[0]) + 1 if (al[y] > 128).any() else 0 for y in range(H // 2)])
    pole = np.median(w[(w > 0) & (w < 0.15 * a.shape[1])])
    narrow = (w > 0) & (w <= pole * 1.15)
    best, run = (0, 0), None
    for y in range(len(w) + 1):
        if y < len(w) and narrow[y]:
            run = y if run is None else run
        elif run is not None:
            best = max(best, (y - run, run), key=lambda r: r[0])
            run = None
    n, y0 = best
    drop = int(n * cut)
    keep_top = (n - drop) // 2
    rows = np.r_[0:y0 + keep_top, y0 + keep_top + drop:H]
    return Image.fromarray(a[rows], 'RGBA')


def move_flag(im, scale=1, flip=False):
    """Scale the flag cloth (what sticks out right of the pole, above the tower) by scale, pinned to the pole,
    and with flip mirror it so it flies left, over the house: the token above a city is up-left or up-right of it,
    and a flag flying right sits right in the up-right token's column; flying left it lands in the gap between."""
    if scale == 1 and not flip:
        return im
    a = np.asarray(im).copy()
    al = a[..., 3]
    H, W = al.shape
    rows = [np.where(al[y] > 128)[0] for y in range(H // 2)]
    w = np.array([np.ptp(r) + 1 if len(r) else 0 for r in rows])
    narrow = (w > 0) & (w < 0.15 * W)
    pole = np.median(w[narrow])
    pole_rows = np.where(narrow & (w <= pole * 1.15))[0]
    left, right = int(np.median([rows[y].min() for y in pole_rows])), int(np.median([rows[y].max() for y in pole_rows]))
    # cloth rows: they start at the pole (not left of it, like the tower) and reach well past its right edge
    cloth = [y for y in range(H // 2) if len(rows[y]) and rows[y].min() >= left - pole and rows[y].max() > right + pole * 0.8]
    y0, y1 = min(cloth), max(cloth) + 1
    x0 = right + 1
    x1 = max(rows[y].max() for y in cloth) + 1
    block = Image.fromarray(a[y0:y1, x0:x1], 'RGBA')
    a[y0:y1, x0:x1] = 0
    block = block.resize((max(1, round(block.width * scale)), max(1, round(block.height * scale))), Image.LANCZOS)
    if flip:
        block = block.transpose(Image.FLIP_LEFT_RIGHT)
        bx = left - block.width
    else:
        bx = x0
    pad = max(0, -bx)
    out = Image.new('RGBA', (W + pad, H), (0, 0, 0, 0))
    out.paste(Image.fromarray(a, 'RGBA'), (pad, 0))
    out.alpha_composite(block, (bx + pad, y0))
    bb = out.getbbox()
    return out.crop((bb[0], 0, bb[2], H))


def mean_hue_lum(im):
    a = np.asarray(im).astype(np.float32)
    m = a.reshape(-1, 3).mean(0) / 255
    return colorsys.rgb_to_hsv(*m)[0] * 360, (0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]).mean()


def shift_sea(im, hue, lum):
    """Rotate the sea's hue to a target mean hue and scale it to a target mean brightness (keeps the waves)."""
    hsv = np.asarray(im.convert('HSV')).astype(np.float32)
    hsv[..., 0] = (hsv[..., 0] + (hue - mean_hue_lum(im)[0]) / 360 * 255) % 255
    out = Image.fromarray(hsv.astype(np.uint8), 'HSV').convert('RGB')
    for _ in range(4):
        out = Image.fromarray((np.asarray(out).astype(np.float32) * lum / mean_hue_lum(out)[1]).clip(0, 255).astype(np.uint8))
    return out


def quiet(im, contrast, dark):
    """Lower a texture's contrast around its mean colour and darken it (busy inlay -> calm HUD background)."""
    a = np.asarray(im).astype(np.float32)
    m = a.reshape(-1, 3).mean(0)
    return Image.fromarray(((m + (a - m) * contrast) * dark).clip(0, 255).astype(np.uint8))


def grade_stone(im, contrast, lum, desat, cool):
    """Pale rock -> readable stone: pull toward grey, cool it slightly, raise contrast, set mean brightness."""
    a = np.asarray(im).astype(np.float32)
    L = lambda x: 0.299 * x[..., 0] + 0.587 * x[..., 1] + 0.114 * x[..., 2]
    m = L(a).mean()
    g = L(a)[..., None]
    a = g + (a - g) * (1 - desat) + np.array([-cool, 0, cool])
    a = m + (a - m) * contrast
    return Image.fromarray((a * lum / L(a).mean()).clip(0, 255).astype(np.uint8))


def save(im, rel, **kw):
    p = out(rel)
    im.save(p, **kw)
    written.append((rel, im.size))


# 1. Terrain tiles and sea: square, 1024 px, WebP (the game crops tiles to a hex itself).
for t in TILES + ['sea']:
    im = Image.open(src(t)).convert('RGB').resize((1024, 1024), Image.LANCZOS)
    if t == 'sea' and LAYOUT['sea']:
        im = shift_sea(im, *LAYOUT['sea'])
    if t == 'mountains' and LAYOUT['mountains_grade']:
        im = grade_stone(im, *LAYOUT['mountains_grade'])
    save(im, f'tiles/{t}.webp', quality=90, method=6)

# 2. Settlement and city in four colours, road in four colours (rounded ends).
pieces = key_magenta(src('pieces'))
settle, city = crop(pieces, LAYOUT['settlement']), crop(pieces, LAYOUT['city'])
city_paint, city_base = LAYOUT['city_paint'], LAYOUT['base_scale']
if os.path.exists(src('city')):           # a redrawn city on its own sheet replaces the one on the pieces sheet
    city = shorten_pole(crop(key_magenta(src('city')), (0, 0, 1, 1)), LAYOUT['city_pole_cut'])
    city, city_paint = move_flag(city, LAYOUT['city_flag_scale'], LAYOUT['city_flag_flip']), []
    city_base = LAYOUT['city_sheet_base_scale']
road = fit(crop(key_magenta(src('road')), (0, 0, 1, 1)), w=800)
if LAYOUT['base_scale']:
    settle = widen_base(settle, LAYOUT['base_scale'])
for name, rgb in COLOURS.items():
    c = city
    for box in city_paint:
        c = paint_region(c, rgb, box)
    if city_base:
        c = widen_base(c, city_base)
    save(fit(tint_pieces(settle, rgb), h=256), f'pieces/settlement-{name}.png', optimize=True)
    c = tint_pieces(c, rgb)
    save(fit_plate(c, LAYOUT['city_plate_w']) if LAYOUT['city_plate_w'] else fit(c, h=320),
         f'pieces/city-{name}.png', optimize=True)
    save(tint_road(road, rgb), f'pieces/road-{name}.png', optimize=True)

# HUD badge for the longest-road count: three light road segments along a hex edge (/-\\), dark outline,
# so it reads on every player colour (the player-coloured road vanished on its own corner panel).
def road_badge(road, rgb=(236, 216, 176), seg=150, out_w=96):
    piece = tint_road(road, rgb)
    rh = max(1, round(1.8 * piece.height * (seg + 2 * 18) / piece.width))   # chunkier than on the board
    piece = piece.resize((seg + 2 * 18, rh), Image.LANCZOS)
    pad = 40
    pts = [(0, 0), (seg * 0.5, -seg * 0.866), (seg * 1.5, -seg * 0.866), (seg * 2, 0)]
    W, H = int(seg * 2 + 2 * pad), int(seg * 0.866 + 2 * pad)
    cv = Image.new('RGBA', (W, H))
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        ang = np.degrees(np.arctan2(y1 - y0, x1 - x0))
        r = piece.rotate(-ang, resample=Image.BICUBIC, expand=True)
        cx, cy = (x0 + x1) / 2 + pad, (y0 + y1) / 2 + pad + seg * 0.866
        cv.alpha_composite(r, (int(cx - r.width / 2), int(cy - r.height / 2)))
    al = cv.split()[3]
    ring = al.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1))
    base = Image.new('RGBA', cv.size, (26, 18, 8, 0))
    base.putalpha(ring)
    base.alpha_composite(cv)
    base = base.crop(base.getbbox())
    return base.resize((out_w, round(base.height * out_w / base.width)), Image.LANCZOS)


save(road_badge(road), 'ui/badge-road.png', optimize=True)

# 3. Robber: with eyes, and the empty hood that wears the robbing player's face.
rob = key_magenta(src('robber'))
if LAYOUT.get('robber_align'):   # one box for both figures, so the headless body lines up with the hooded one
    W, H = rob.size
    boxes = {n: (int(b[0] * W), int(b[1] * H), int(b[2] * W), int(b[3] * H)) for n, b in LAYOUT['robber'].items()}
    ext = []
    for x0, y0, x1, y1 in boxes.values():
        ys, xs = np.where(np.asarray(rob.crop((x0, y0, x1, y1)))[..., 3] > 40)
        ext.append((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    u = [f(e[i] for e in ext) for i, f in enumerate((min, min, max, max))]
    for name, (x0, y0, x1, y1) in boxes.items():
        save(fit(rob.crop((x0 + u[0], y0 + u[1], x0 + u[2], y0 + u[3])), h=400), f'robber/{name}.png', optimize=True)
else:
    for name, box in LAYOUT['robber'].items():
        save(fit(crop(rob, box), h=400), f'robber/{name}.png', optimize=True)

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


pier = fit(crop(key_magenta(src('pier')), (0, 0, 1, 1)), w=600)
pa = np.asarray(pier).astype(np.float32)
pier_lum = (0.299 * pa[..., 0] + 0.587 * pa[..., 1] + 0.114 * pa[..., 2])[pa[..., 3] > 200].mean()
save(darken_wood(pier, min(1.0, 75 / pier_lum)), 'ports/pier.png', optimize=True)   # aim for brightness ~75

# 5. Standalone resource objects (kept for cards and trade screens).
res = key_magenta(src('resources')) if os.path.exists(src('resources')) else None
for name, box in {} if res is None else {'wood': (0, 0, .2, 1), 'brick': (.2, 0, .4, 1), 'sheep': (.4, 0, .6, 1),
                  'wheat': (.6, 0, .75, 1), 'ore': (.79, 0, 1, 1)}.items():
    save(fit(crop(res, box), h=200), f'resources/{name}.png', optimize=True)

# 6. Development cards (5 faces + back) and the four default portraits.
def key_corner(path):
    """Sheets on a plain non-magenta background (e.g. cream): opaque where a pixel differs from the corner colour."""
    im = Image.open(path).convert('RGB')
    a = np.asarray(im).astype(np.float32)
    d = np.abs(a - a[2, 2]).sum(-1)
    return Image.fromarray(np.dstack([a, (d > 45) * 255.0]).astype(np.uint8), 'RGBA')


if THEME == 'phoenicia':   # magenta sheet with a purple cloth on the monopoly card: key the outside only,
    dev = key_outside(src('cards'))    # and keep the rounded corners transparent
    for name, box in zip(['knight', 'road-building', 'year-of-plenty', 'monopoly', 'victory-point', 'back'], G3x2):
        save(crop(dev, box), f'cards/{name}.webp', quality=90, method=6)
else:
    corner = np.asarray(Image.open(src('devcards')).convert('RGB'))[2, 2].astype(int)
    dev = key_magenta(src('devcards')) if corner[1] < 60 and corner[0] > 200 and corner[2] > 200 else key_corner(src('devcards'))
    for name, box in zip(['knight', 'road-building', 'year-of-plenty', 'monopoly', 'victory-point', 'back'], G3x2):
        save(crop(dev, box).convert('RGB'), f'cards/{name}.webp', quality=90, method=6)
av = key_magenta(src('avatars'))
for i, (name, box) in enumerate(zip(['red', 'blue', 'green', 'yellow'], LAYOUT['avatars']), 1):
    save(fit(crop(av, box), h=256), f'avatars/p{i}-{name}.png', optimize=True)

# 6b. Phoenicia: the six House crests (gold emblem, grey field tinted to the House colour; plus the grey master)
#     and the throne for the victory screen.
if 'crests' in LAYOUT and os.path.exists(src('crests')):
    cr = key_magenta(src('crests'))
    for house, box in LAYOUT['crests'].items():
        c = crop(cr, box)
        save(fit(c, h=256), f'crests/{house}-grey.png', optimize=True)
        save(fit(tint_pieces(c, CREST_FIELD[HOUSES[house]]), h=256), f'crests/{house}.png', optimize=True)
if THEME == 'phoenicia' and os.path.exists(src('throne')):
    save(fit(crop(key_outside(src('throne')), (0, 0, 1, 1)), h=512), 'ui/throne.png', optimize=True)

# 7. UI textures: wood planks and parchment (left and right halves).
tex = Image.open(src('textures')).convert('RGB')
w, h = tex.size
wood = tex.crop((0, 0, w // 2 - 6, h))
save(quiet(wood, *LAYOUT['wood_quiet']) if LAYOUT['wood_quiet'] else wood, 'ui/wood.webp', quality=88, method=6)
save(tex.crop((w // 2 + 6, 0, w, h)), 'ui/parchment.webp', quality=88, method=6)

total = 0
for rel, size in written:
    b = os.path.getsize(os.path.join(OUT, rel))
    total += b
    print(f'{rel:32s} {size[0]:>5}x{size[1]:<5} {b / 1024:7.0f} KB')
print(f'{len(written)} files, {total / 1024 / 1024:.1f} MB -> {OUT}')
