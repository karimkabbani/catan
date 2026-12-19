# Phoenicia HUD, part 2: every remaining piece of ripped HUD art, redrawn in code in the navy and gold style.
# Writes a mirror of prototype/assets/hud/ (same file names and aspect ratios, so the theme can swap the folder):
#   radial/{open,close,roll,build,trade,dev,end}.png, confirm.png, decline.png, crown.png, star.png, cardback.png,
#   dev-back.png and dev-monopoly.png (loaded by path; the card list uses cards/*.webp),
#   build-{road,settlement,city}.png, candidate-{road,settlement,city}.png, trade/{bank,arrow-give,arrow-get}.png,
#   wood.png (the table texture: navy now; the name stays so the CSS variable keeps working).
# usage: python3 mk_hud2.py <assets-phoenicia dir> <out hud dir> [<painted dir>]
# With the painted dir (Drive 02 Projects/catan/rebrand-art/mena/, holding phoenicia_dice.png and
# phoenicia_icons.png from ChatGPT, phoenicia-prompts.md section 5), the glyphs are the painted ones: code keeps
# the navy disc and gold rim and drops each glyph into it. Without it, the code-drawn glyphs are used.
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

PHX, OUT = sys.argv[1], sys.argv[2]
PAINT = sys.argv[3] if len(sys.argv) > 3 else None
os.makedirs(OUT + '/radial', exist_ok=True); os.makedirs(OUT + '/trade', exist_ok=True)
K = 4  # supersampling

GOLD_HI, GOLD_MID, GOLD_LO = (248, 223, 150), (214, 172, 82), (140, 98, 34)
NAVY_HI, NAVY_LO = (38, 78, 140), (9, 24, 52)
IVORY, INK = (246, 237, 214), (10, 22, 46)


def vgrad(w, h, top, bot):
    t = np.linspace(0, 1, h)[:, None, None]
    a = np.array(top, float)[None, None, :] * (1 - t) + np.array(bot, float)[None, None, :] * t
    return Image.fromarray(np.repeat(a, w, 1).astype('uint8'))


def rgrad(w, h, cx, cy, r, inner, outer):
    y, x = np.mgrid[0:h, 0:w]
    t = np.clip(np.hypot(x - cx, y - cy) / r, 0, 1)[..., None]
    a = np.array(inner, float) * (1 - t) + np.array(outer, float) * t
    return Image.fromarray(a.astype('uint8'))


def circle_mask(S, r, cx=None, cy=None):
    cx = S / 2 if cx is None else cx; cy = S / 2 if cy is None else cy
    m = Image.new('L', (S, S), 0); ImageDraw.Draw(m).ellipse((cx - r, cy - r, cx + r, cy + r), fill=255); return m


def shadow(layer, off=(0, 6), blur=10, alpha=0.55):
    a = layer.split()[3].point(lambda v: int(v * alpha))
    sh = Image.new('RGBA', layer.size, (0, 0, 0, 0)); sh.putalpha(a)
    sh = sh.filter(ImageFilter.GaussianBlur(blur))
    out = Image.new('RGBA', layer.size, (0, 0, 0, 0)); out.alpha_composite(sh, off); out.alpha_composite(layer); return out


def outlined(mask, fill_img, edge=(0, 0, 0), width=6):
    """fill_img clipped to mask, with a dark outline of `width` px around it"""
    big = mask.filter(ImageFilter.MaxFilter(width * 2 + 1))
    out = Image.new('RGBA', mask.size, edge + (0,)); out.putalpha(big)
    f = fill_img.convert('RGBA'); f.putalpha(mask); out.alpha_composite(f); return out


def disc(S=200):
    """navy button with a gold rim and a soft gloss, at K x size"""
    s = S * K; c = s / 2
    base = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    rim = vgrad(s, s, GOLD_HI, GOLD_LO).convert('RGBA'); rim.putalpha(circle_mask(s, c * 0.95)); base.alpha_composite(rim)
    edge = Image.new('RGBA', (s, s), (40, 26, 6, 255)); edge.putalpha(circle_mask(s, c * 0.86)); base.alpha_composite(edge)
    inner = rgrad(s, s, c, c * 0.7, c * 0.95, NAVY_HI, NAVY_LO).convert('RGBA'); inner.putalpha(circle_mask(s, c * 0.835)); base.alpha_composite(inner)
    gl = Image.new('L', (s, s), 0); ImageDraw.Draw(gl).ellipse((c * 0.42, c * 0.26, c * 1.58, c * 0.95), fill=46)
    gl = gl.filter(ImageFilter.GaussianBlur(s * 0.03)); gloss = Image.new('RGBA', (s, s), (255, 255, 255, 0)); gloss.putalpha(gl)
    base.alpha_composite(gloss)
    return shadow(base, off=(0, int(s * 0.018)), blur=s * 0.02, alpha=0.6)


def finish(img, S, path):
    img.resize((S, S) if isinstance(S, int) else S, Image.LANCZOS).save(path, optimize=True)


def poly_layer(s, pts, fill, edge=(0, 0, 0), width=None):
    m = Image.new('L', (s, s), 0); ImageDraw.Draw(m).polygon(pts, fill=255)
    return outlined(m, fill if isinstance(fill, Image.Image) else Image.new('RGB', (s, s), fill), edge, width or int(s * 0.016))


def x_mark(s, col_hi, col_lo, edge):
    m = Image.new('L', (s, s), 0); d = ImageDraw.Draw(m); c = s / 2; L = s * 0.2; w = s * 0.085
    for ang in (45, -45):
        a = math.radians(ang); dx, dy = math.cos(a), math.sin(a); nx, ny = -dy, dx
        p = [(c - dx * L + nx * w, c - dy * L + ny * w), (c + dx * L + nx * w, c + dy * L + ny * w),
             (c + dx * L - nx * w, c + dy * L - ny * w), (c - dx * L - nx * w, c - dy * L - ny * w)]
        d.polygon(p, fill=255)
        for e in ((c - dx * L, c - dy * L), (c + dx * L, c + dy * L)): d.ellipse((e[0] - w, e[1] - w, e[0] + w, e[1] + w), fill=255)
    return outlined(m, vgrad(s, s, col_hi, col_lo), edge, int(s * 0.018))


def check_mark(s):
    m = Image.new('L', (s, s), 0); d = ImageDraw.Draw(m); w = int(s * 0.16)
    pts = [(s * 0.29, s * 0.52), (s * 0.44, s * 0.67), (s * 0.72, s * 0.36)]
    d.line(pts, fill=255, width=w, joint='curve')
    for p in (pts[0], pts[2]): d.ellipse((p[0] - w / 2, p[1] - w / 2, p[0] + w / 2, p[1] + w / 2), fill=255)
    return outlined(m, vgrad(s, s, (128, 214, 112), (38, 128, 52)), (8, 46, 14), int(s * 0.018))


def die_img(s, n=5, tilt=-12):
    """an ivory die face, like the in-game dice, at size s (square)"""
    PIPS = {3: [(.27, .27), (.5, .5), (.73, .73)], 5: [(.27, .27), (.73, .27), (.5, .5), (.27, .73), (.73, .73)]}
    im = Image.new('RGBA', (s, s), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, s - 1, s - 1), radius=s * 0.2, fill=GOLD_MID + (255,))
    d.rounded_rectangle((s * 0.045, s * 0.045, s * 0.955, s * 0.93), radius=s * 0.17, fill=IVORY + (255,))
    for x, y in PIPS[n]:
        cx, cy, r = s * (0.06 + x * 0.88), s * (0.06 + y * 0.85), s * 0.075
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(20, 38, 74, 255))
    return im.rotate(tilt, resample=Image.BICUBIC, expand=True)


def arrow_mask(s, x0, y0, x1, y1, shaft, head, headlen):
    """a thick arrow from (x0,y0) to (x1,y1) as a mask"""
    m = Image.new('L', (s, s), 0); d = ImageDraw.Draw(m)
    L = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / L, (y1 - y0) / L; nx, ny = -uy, ux
    bx, by = x1 - ux * headlen, y1 - uy * headlen
    d.polygon([(x0 + nx * shaft, y0 + ny * shaft), (bx + nx * shaft, by + ny * shaft), (bx + nx * head, by + ny * head), (x1, y1),
               (bx - nx * head, by - ny * head), (bx - nx * shaft, by - ny * shaft), (x0 - nx * shaft, y0 - ny * shaft)], fill=255)
    return m


RED = ((236, 98, 80), (164, 36, 26), (60, 8, 4))
GREEN = ((128, 214, 112), (38, 128, 52), (8, 46, 14))


def icon_button(icon, S=200):
    b = disc(S); s = S * K
    b.alpha_composite(shadow(icon, off=(0, int(s * 0.012)), blur=s * 0.012, alpha=0.7)); return b


def card_back_small(w):
    cb = Image.open(f'{PHX}/cards/back.webp').convert('RGBA'); h = int(w * cb.height / cb.width)
    return cb.resize((w, h), Image.LANCZOS)


def ship(w):
    """the gold ship lifted off the app icon"""
    ic = Image.open(os.path.join(os.path.dirname(PHX.rstrip('/')), 'icon/icon-1024.png')).convert('RGB')
    a = np.array(ic).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mask = ((r > b + 25) & (r > 70)) | ((r > 200) & (g > 180)); mask[860:, :] = False
    ys, xs = np.where(mask)
    m = Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.MedianFilter(5))
    sh = ic.convert('RGBA'); sh.putalpha(m); sh = sh.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    return sh.resize((w, int(w * sh.height / sh.width)), Image.LANCZOS)


def place(base, img, cx, cy):
    base.alpha_composite(img, (int(cx - img.width / 2), int(cy - img.height / 2)))


# ---- round buttons ----------------------------------------------------------------------------------------
s = 200 * K
# menu tab: the live app shows a left arrow (pull the menu out); keep that meaning
finish(icon_button(outlined(arrow_mask(s, s * 0.72, s * 0.5, s * 0.25, s * 0.5, s * 0.07, s * 0.19, s * 0.2), Image.new('RGB', (s, s), IVORY), INK, int(s * 0.016))), 128, f'{OUT}/radial/open.png')
finish(icon_button(x_mark(s, *RED)), 200, f'{OUT}/radial/close.png')
finish(icon_button(x_mark(s, *RED)), 200, f'{OUT}/decline.png')
finish(icon_button(check_mark(s)), 200, f'{OUT}/confirm.png')
lay = Image.new('RGBA', (s, s), (0, 0, 0, 0)); place(lay, die_img(int(s * 0.42), 5, -14), s * 0.5, s * 0.5)
finish(icon_button(lay), 200, f'{OUT}/radial/roll.png')
# end turn: pass the dice (a die and an arrow), as in the live app
lay = Image.new('RGBA', (s, s), (0, 0, 0, 0)); place(lay, die_img(int(s * 0.36), 5, -14), s * 0.56, s * 0.44)
lay.alpha_composite(outlined(arrow_mask(s, s * 0.22, s * 0.66, s * 0.62, s * 0.66, s * 0.05, s * 0.12, s * 0.13), vgrad(s, s, *RED[:2]), RED[2], int(s * 0.014)))
finish(icon_button(lay), 200, f'{OUT}/radial/end.png')
# build: a mason's hammer, bronze head on a wooden handle
lay = Image.new('RGBA', (s, s), (0, 0, 0, 0)); hl = Image.new('RGBA', (s, s), (0, 0, 0, 0))
m = Image.new('L', (s, s), 0); ImageDraw.Draw(m).rounded_rectangle((s * 0.465, s * 0.3, s * 0.535, s * 0.8), radius=s * 0.03, fill=255)
hl.alpha_composite(outlined(m, vgrad(s, s, (196, 140, 80), (120, 72, 30)), (40, 20, 6), int(s * 0.012)))
m = Image.new('L', (s, s), 0); ImageDraw.Draw(m).rounded_rectangle((s * 0.3, s * 0.2, s * 0.7, s * 0.36), radius=s * 0.03, fill=255)
hl.alpha_composite(outlined(m, vgrad(s, s, GOLD_HI, (150, 100, 36)), (50, 30, 6), int(s * 0.014)))
lay.alpha_composite(hl.rotate(-38, resample=Image.BICUBIC, center=(s * 0.5, s * 0.5)))
finish(icon_button(lay), 200, f'{OUT}/radial/build.png')
# trade: get (green, down) and give (red, up), as in the live app
lay = Image.new('RGBA', (s, s), (0, 0, 0, 0))
lay.alpha_composite(outlined(arrow_mask(s, s * 0.4, s * 0.25, s * 0.4, s * 0.76, s * 0.055, s * 0.13, s * 0.15), vgrad(s, s, *GREEN[:2]), GREEN[2], int(s * 0.014)))
lay.alpha_composite(outlined(arrow_mask(s, s * 0.6, s * 0.76, s * 0.6, s * 0.25, s * 0.055, s * 0.13, s * 0.15), vgrad(s, s, *RED[:2]), RED[2], int(s * 0.014)))
finish(icon_button(lay), 200, f'{OUT}/radial/trade.png')
# cards: a fan of three Phoenicia card backs
lay = Image.new('RGBA', (s, s), (0, 0, 0, 0)); cb = card_back_small(int(s * 0.27))
for i, ang in enumerate((16, 0, -16)):
    c = cb.rotate(ang, resample=Image.BICUBIC, expand=True); place(lay, shadow(c, (0, 4), 6, 0.5), s * (0.36 + i * 0.14), s * 0.52)
finish(icon_button(lay), 200, f'{OUT}/radial/dev.png')

# ---- crown and star -----------------------------------------------------------------------------------------
W, H = 120 * K, 96 * K
m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
d.polygon([(W * .08, H * .3), (W * .3, H * .55), (W * .5, H * .12), (W * .7, H * .55), (W * .92, H * .3), (W * .84, H * .84), (W * .16, H * .84)], fill=255)
cr = outlined(m, vgrad(W, H, GOLD_HI, GOLD_LO), (60, 36, 6), int(W * 0.018)); d2 = ImageDraw.Draw(cr)
d2.rectangle((W * .17, H * .7, W * .83, H * .76), fill=(120, 80, 22, 255))
for x, y, r, col in [(.08, .27, .07, GOLD_HI), (.5, .1, .08, GOLD_HI), (.92, .27, .07, GOLD_HI), (.5, .62, .06, (200, 40, 30)), (.3, .66, .04, (40, 110, 190)), (.7, .66, .04, (40, 110, 190))]:
    d2.ellipse((W * x - W * r, H * y - W * r, W * x + W * r, H * y + W * r), fill=col + (255,), outline=(60, 36, 6, 255), width=int(W * 0.01))
shadow(cr, (0, 6), 6, 0.45).resize((120, 96), Image.LANCZOS).save(f'{OUT}/crown.png', optimize=True)

S8 = 156 * K; st = Image.new('RGBA', (S8, S8), (0, 0, 0, 0)); d = ImageDraw.Draw(st)
def star(rad_out, rad_in, fill):
    pts = []
    for i in range(16):
        a = -math.pi / 2 + i * math.pi / 8; rr = rad_out if i % 2 == 0 else rad_in
        pts.append((S8 / 2 + rr * math.cos(a), S8 / 2 + rr * math.sin(a)))
    d.polygon(pts, fill=fill)
star(S8 * .48, S8 * .22, (140, 98, 34, 255)); star(S8 * .41, S8 * .18, (246, 210, 110, 255))
d.ellipse((S8 / 2 - S8 * .09,) * 2 + (S8 / 2 + S8 * .09,) * 2, fill=(255, 240, 190, 255))
st.resize((156, 152), Image.LANCZOS).save(f'{OUT}/star.png', optimize=True)

# ---- resource card back: parchment, navy frame, gold star medallion (the development back is the navy ship card)
W, H = 280 * K // 2, 392 * K // 2
par = Image.open(f'{PHX}/ui/parchment.webp').convert('RGB').resize((W, H), Image.LANCZOS)
cbk = Image.new('RGBA', (W, H), (0, 0, 0, 0)); m = Image.new('L', (W, H), 0)
ImageDraw.Draw(m).rounded_rectangle((0, 0, W - 1, H - 1), radius=W * 0.1, fill=255)
fr = vgrad(W, H, (22, 50, 98), (10, 24, 52)).convert('RGBA'); fr.putalpha(m); cbk.alpha_composite(fr)
m2 = Image.new('L', (W, H), 0); ImageDraw.Draw(m2).rounded_rectangle((W * .07, W * .07, W * .93, H - W * .07), radius=W * .06, fill=255)
p2 = par.convert('RGBA'); p2.putalpha(m2); cbk.alpha_composite(p2)
d = ImageDraw.Draw(cbk); d.rounded_rectangle((W * .11, W * .11, W * .89, H - W * .11), radius=W * .045, outline=GOLD_MID + (255,), width=int(W * .012))
sm = Image.open(f'{OUT}/star.png').convert('RGBA').resize((int(W * .5), int(W * .49)), Image.LANCZOS)
md = Image.new('RGBA', (int(W * .62),) * 2, (0, 0, 0, 0)); ImageDraw.Draw(md).ellipse((0, 0, md.width - 1, md.height - 1), fill=(14, 34, 70, 255), outline=GOLD_MID + (255,), width=int(W * .018))
place(cbk, md, W / 2, H / 2); place(cbk, sm, W / 2, H / 2)
cbk.resize((140 * 2, 196 * 2), Image.LANCZOS).save(f'{OUT}/cardback.png', optimize=True)

# ---- development cards: the card list in CATAN_ASSETS points at cards/*.webp; two places load a card by path, so
# those two are copied in as PNG under their old names
Image.open(f'{PHX}/cards/back.webp').convert('RGBA').save(f'{OUT}/dev-back.png', optimize=True)
Image.open(f'{PHX}/cards/monopoly.webp').convert('RGBA').save(f'{OUT}/dev-monopoly.png', optimize=True)

# ---- build menu tiles: navy panel, gold frame, the piece on a patch of sand; pieces in plain sandstone (no House)
def neutral(img):
    """the red piece re-cut in plain sandstone: its shading stretched onto a sand ramp (no House colour)"""
    a = img.split()[3]; g = np.array(img.convert('RGB').convert('L')).astype(float); al = np.array(a) > 128
    lo, hi = np.percentile(g[al], 3), np.percentile(g[al], 97); t = ((g - lo) / max(hi - lo, 1)).clip(0, 1)[..., None]
    dark, light = np.array([104, 76, 44], float), np.array([246, 230, 196], float)
    out = Image.fromarray((dark * (1 - t) + light * t).astype('uint8')).convert('RGBA'); out.putalpha(a); return out
W, H = 345 * K // 2, 228 * K // 2
for name, src, ph in [('road', 'road-red.png', 0.2), ('settlement', 'settlement-red.png', 0.66), ('city', 'city-red.png', 0.76)]:
    t = Image.new('RGBA', (W, H), (0, 0, 0, 0)); m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, W - 1, H - 1), radius=H * .12, fill=255)
    g = vgrad(W, H, GOLD_HI, GOLD_LO).convert('RGBA'); g.putalpha(m); t.alpha_composite(g)
    m2 = Image.new('L', (W, H), 0); ImageDraw.Draw(m2).rounded_rectangle((W * .035, W * .035, W - W * .035, H - W * .035), radius=H * .09, fill=255)
    n2 = rgrad(W, H, W / 2, H * .3, W * .7, NAVY_HI, NAVY_LO).convert('RGBA'); n2.putalpha(m2); t.alpha_composite(n2)
    sand = Image.new('L', (W, H), 0); ImageDraw.Draw(sand).ellipse((W * .2, H * .58, W * .8, H * .86), fill=255)
    sd = vgrad(W, H, (230, 206, 156), (176, 140, 84)).convert('RGBA'); sd.putalpha(sand.filter(ImageFilter.GaussianBlur(W * .01))); t.alpha_composite(sd)
    pc = neutral(Image.open(f'{PHX}/pieces/{src}').convert('RGBA'))
    if name == 'road':
        pc = pc.resize((int(W * .6), int(W * .6 * pc.height / pc.width)), Image.LANCZOS).rotate(14, resample=Image.BICUBIC, expand=True)
        place(t, shadow(pc, (0, 8), 6, .55), W / 2, H * .67)
    else:
        hh = int(H * ph); pc = pc.resize((int(hh * pc.width / pc.height), hh), Image.LANCZOS); place(t, shadow(pc, (0, 6), 6, .5), W / 2, H * .72 - hh / 2 + H * .06)
    t.resize((690, 456), Image.LANCZOS).save(f'{OUT}/build-{name}.png', optimize=True)

# ---- placement candidates: ghosts of our own pieces, treated exactly like the original app's markers (measured:
# pure white, the body at 40% opacity, a thin solid white rim), so the board shows through them
def ghost(img, w, rim, halo=5):
    """Plus a faint navy halo just outside the shape (not under it), because our hex rims are cream and a white
    marker alone vanishes on them; the body stays see-through as in the original."""
    a = img.split()[3].point(lambda v: 255 if v > 100 else 0).filter(ImageFilter.MedianFilter(5))
    h = round(w * img.height / img.width); a = a.resize((w, h), Image.LANCZOS)
    pad = halo * 3; m = Image.new('L', (w + pad * 2, h + pad * 2), 0); m.paste(a, (pad, pad))
    inner = m.filter(ImageFilter.MinFilter(rim * 2 + 1))
    body = ImageChops.lighter(m.point(lambda v: v * 102 // 255), ImageChops.subtract(m, inner))
    out = Image.new('RGBA', m.size, (11, 26, 54, 0))
    ring = ImageChops.subtract(m.filter(ImageFilter.MaxFilter(halo * 2 + 1)).filter(ImageFilter.GaussianBlur(halo * .6)), m)
    out.putalpha(ring.point(lambda v: v * 120 // 255))
    white = Image.new('RGBA', m.size, (255, 255, 255, 0)); white.putalpha(body); out.alpha_composite(white); return out
ghost(Image.open(f'{PHX}/pieces/settlement-red.png').convert('RGBA'), 150, 3).save(f'{OUT}/candidate-settlement.png', optimize=True)
ghost(Image.open(f'{PHX}/pieces/city-red.png').convert('RGBA'), 204, 3).save(f'{OUT}/candidate-city.png', optimize=True)
ghost(Image.open(f'{PHX}/pieces/road-red.png').convert('RGBA'), 336, 3).save(f'{OUT}/candidate-road.png', optimize=True)

# ---- trade: the bank is the harbour's merchant fleet (the gold ship), arrows in the trade colours
shp = ship(440); bank = Image.new('RGBA', (472, 472), (0, 0, 0, 0)); place(bank, shadow(shp, (0, 8), 8, .5), 236, 236); bank.save(f'{OUT}/trade/bank.png', optimize=True)
W, H = 66 * K, 86 * K
for name, (x0, y0, x1, y1), col in [('arrow-give', (W / 2, H * .92, W / 2, H * .08), RED), ('arrow-get', (W / 2, H * .08, W / 2, H * .92), GREEN)]:
    m = Image.new('L', (W, H), 0); am = arrow_mask(max(W, H), x0, y0, x1, y1, W * .17, W * .42, H * .4).crop((0, 0, W, H))
    outlined(am, vgrad(W, H, *col[:2]), col[2], int(W * .05)).resize((66, 86), Image.LANCZOS).save(f'{OUT}/trade/{name}.png', optimize=True)

# ---- table texture (was wood): deep navy with a fine woven grain, seamless (noise filtered in frequency space)
N = 256; rng = np.random.default_rng(7)
def periodic_noise(scale):
    f = np.fft.fft2(rng.standard_normal((N, N))); ky = np.fft.fftfreq(N)[:, None]; kx = np.fft.fftfreq(N)[None, :]
    return np.real(np.fft.ifft2(f * np.exp(-(kx ** 2 + ky ** 2) / (2 * scale ** 2))))
n1 = periodic_noise(0.02); n2 = periodic_noise(0.25)
n1 = (n1 - n1.mean()) / n1.std(); n2 = (n2 - n2.mean()) / n2.std()
y, x = np.mgrid[0:N, 0:N]; weave = 0.5 * np.sin(x * 2 * np.pi / 4) * np.sin(y * 2 * np.pi / 4)
v = n1 * 5 + n2 * 3 + weave * 2
base = np.array([18, 40, 78], float)
tex = (base[None, None, :] + v[..., None] * np.array([0.6, 0.9, 1.3])).clip(0, 255).astype('uint8')
Image.fromarray(tex).save(f'{OUT}/wood.png', optimize=True)


# ---- already drawn elsewhere, copied in under the live file names so the folder is a complete drop-in
for r in ('wood', 'brick', 'sheep', 'wheat', 'ore'):
    im = Image.open(f'{PHX}/ports/{r}.png').convert('RGBA'); im.resize((218, int(218 * im.height / im.width)), Image.LANCZOS).save(f'{OUT}/res-{r}.png', optimize=True)
Image.open(f'{PHX}/ui/badge-road.png').save(f'{OUT}/badge-road.png', optimize=True)
print('copied')


# ---- painted glyphs (ChatGPT sheets on magenta), set into the code-drawn buttons --------------------------------
def key_magenta(path):
    """Magenta background to transparency, with the pink fringe pulled out of the edges (as build_assets.py)."""
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(r, b) - g
    alpha = np.clip((200 - m) / 120, 0, 1)
    spill = np.clip(np.minimum(r, b) - g - 20, 0, None) * (alpha < 1)
    rgb = np.dstack([np.clip(r - spill * 0.8, 0, 255), g, np.clip(b - spill * 0.8, 0, 255)])
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')

def cell(im, cols, rows, i):
    """Tight crop of the art in grid cell i (row-major)."""
    W, H = im.size; x0, y0 = (i % cols) * W // cols, (i // cols) * H // rows
    sub = im.crop((x0, y0, x0 + W // cols, y0 + H // rows)); bb = sub.split()[3].point(lambda v: 255 if v > 40 else 0).getbbox()
    return sub.crop(bb)

def fit_box(g, bw, bh):
    s = min(bw / g.width, bh / g.height); return g.resize((max(1, round(g.width * s)), max(1, round(g.height * s))), Image.LANCZOS)

def pad_to(g, W, H):
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0)); out.alpha_composite(g, ((W - g.width) // 2, (H - g.height) // 2)); return out

def painted_button(glyph, frac, S=200, dy=0.0):
    """The code disc (drawn at K x) with a painted glyph fitted into frac of its diameter, a soft shadow under it."""
    b = disc(S); s = S * K
    g = fit_box(glyph, s * frac, s * frac)
    lay = Image.new('RGBA', (s, s), (0, 0, 0, 0)); place(lay, g, s / 2, s / 2 + dy * s)
    b.alpha_composite(shadow(lay, off=(0, int(s * 0.012)), blur=s * 0.012, alpha=0.6)); return b

if PAINT:
    dice = key_magenta(f'{PAINT}/phoenicia_dice.png')
    for n in range(1, 7):                       # sheet order: 1 2 3 / 4 5 6, dot counts checked by eye 2026-12-19
        d = cell(dice, 3, 2, n - 1); side = max(d.size)
        pad_to(d, side, side).resize((144, 144), Image.LANCZOS).save(f'{OUT}/dice-{n}.png', optimize=True)
    ic = key_magenta(f'{PAINT}/phoenicia_icons.png')
    roll, end, hammer, crown, xx, tick, up, down = (cell(ic, 4, 2, i) for i in range(8))
    finish(painted_button(roll, 0.6), 200, f'{OUT}/radial/roll.png')
    finish(painted_button(end, 0.62), 200, f'{OUT}/radial/end.png')
    finish(painted_button(hammer, 0.6), 200, f'{OUT}/radial/build.png')
    for n in ('radial/close', 'decline'): finish(painted_button(xx, 0.5), 200, f'{OUT}/{n}.png')
    finish(painted_button(tick, 0.52), 200, f'{OUT}/confirm.png')
    # trade: get (green, down) on the left and give (red, up) on the right, as in today's app
    ov = int(down.width * 0.16)                 # tuck the arrows together so each stays big in the round button
    pair = Image.new('RGBA', (down.width + up.width - ov, max(down.height, up.height)), (0, 0, 0, 0))
    pair.alpha_composite(down, (0, (pair.height - down.height) // 2)); pair.alpha_composite(up, (down.width - ov, (pair.height - up.height) // 2))
    finish(painted_button(pair, 0.66), 200, f'{OUT}/radial/trade.png')
    cw = 240; crown.resize((cw, round(cw * crown.height / crown.width)), Image.LANCZOS).save(f'{OUT}/crown.png', optimize=True)
    for name, g in (('arrow-give', up), ('arrow-get', down)): pad_to(fit_box(g, 66 * 2, 86 * 2), 66 * 2, 86 * 2).save(f'{OUT}/trade/{name}.png', optimize=True)
    print('painted glyphs set')
