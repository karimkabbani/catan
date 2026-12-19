# Phoenicia HUD bits for the in-game mock: round portraits, ivory dice, badges.
import json, sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
OUT = sys.argv[1]
R = '/home/user/catan/design/rebrand/'
pj = json.load(open(R + 'screens/src/portraits.json'))

def circle(src, out, S=256):
    im = Image.open(src).convert('RGB').resize((S, S), Image.LANCZOS)
    a = np.array(im).astype(int)
    big = 4
    m = Image.new('L', (S * big, S * big), 0)
    ImageDraw.Draw(m).ellipse((S * big * 0.022, S * big * 0.022, S * big * 0.978, S * big * 0.978), fill=255)
    m = m.resize((S, S), Image.LANCZOS)
    im = im.convert('RGBA'); im.putalpha(m); im.save(out)

for k in ['A18', 'A5', 'A8', 'A9', 'M5', 'A23']:
    circle(pj[k][0], f'{OUT}/av-{k}.png')

# dice: ivory face, navy pips, soft shading
PIPS = {1: [(.5, .5)], 2: [(.28, .28), (.72, .72)], 3: [(.27, .27), (.5, .5), (.73, .73)],
        4: [(.28, .28), (.72, .28), (.28, .72), (.72, .72)], 5: [(.27, .27), (.73, .27), (.5, .5), (.27, .73), (.73, .73)],
        6: [(.28, .25), (.72, .25), (.28, .5), (.72, .5), (.28, .75), (.72, .75)]}
S = 4 * 96
for n, pts in PIPS.items():
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((8, 14, S - 8, S - 4), radius=S * 0.2, fill=(60, 40, 10, 150))          # shadow
    d.rounded_rectangle((8, 8, S - 8, S - 10), radius=S * 0.2, fill=(196, 160, 82, 255))         # gold rim
    d.rounded_rectangle((20, 18, S - 20, S - 24), radius=S * 0.16, fill=(246, 236, 212, 255))    # ivory face
    for (x, y) in pts:
        cx, cy, r = 20 + x * (S - 40), 18 + y * (S - 42), S * 0.075
        d.ellipse((cx - r, cy - r + 3, cx + r, cy + r + 3), fill=(255, 255, 255, 200))
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(20, 38, 74, 255))
    im.resize((96, 96), Image.LANCZOS).save(f'{OUT}/dice-{n}.png')

# Greatest Fleet badge: the gold ship lifted off the navy app icon
ic = Image.open(R + 'icon/icon-1024.png').convert('RGB')
a = np.array(ic).astype(int)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
mask = ((r > b + 25) & (r > 70)) | ((r > 200) & (g > 180))   # gold, copper and cream sail; not the blue sea
mask[860:, :] = False                                     # drop the lit wave line
ys, xs = np.where(mask)
m = Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.MedianFilter(5))
ship = ic.convert('RGBA'); ship.putalpha(m)
ship = ship.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
ship.thumbnail((96, 96), Image.LANCZOS); ship.save(f'{OUT}/badge-army.png')

# Points badge: a gold eight-point star (Phoenician star of Astarte)
S = 384; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
import math
def star(rad_out, rad_in, fill, off=0):
    pts = []
    for i in range(16):
        ang = -math.pi / 2 + i * math.pi / 8
        rr = rad_out if i % 2 == 0 else rad_in
        pts.append((S / 2 + rr * math.cos(ang), S / 2 + off + rr * math.sin(ang)))
    d.polygon(pts, fill=fill)
star(176, 80, (90, 60, 10, 160), off=8)
star(176, 80, (150, 106, 30, 255))
star(150, 66, (240, 200, 98, 255))
d.ellipse((S / 2 - 34, S / 2 - 34, S / 2 + 34, S / 2 + 34), fill=(255, 236, 170, 255))
im.resize((64, 64), Image.LANCZOS).save(f'{OUT}/badge-vp.png')

# development-card badge: the Phoenicia card back, small
cb = Image.open(R + 'assets-phoenicia/cards/back.webp').convert('RGBA'); cb.thumbnail((54, 80), Image.LANCZOS); cb.save(f'{OUT}/badge-card.png')

# resource-card badge: a fan of three parchment cards, gold edged
S = 4 * 72; im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
cols = [(61, 140, 70), (196, 104, 56), (226, 180, 60)]
for i, c in enumerate(cols):
    card = Image.new('RGBA', (S // 2, int(S * 0.7)), (0, 0, 0, 0)); cd = ImageDraw.Draw(card)
    cd.rounded_rectangle((0, 0, card.width - 1, card.height - 1), radius=20, fill=(176, 136, 52, 255))
    cd.rounded_rectangle((8, 8, card.width - 9, card.height - 9), radius=14, fill=(244, 232, 204, 255))
    cd.ellipse((card.width * 0.22, card.height * 0.3, card.width * 0.78, card.height * 0.3 + card.width * 0.56), fill=c + (255,))
    card = card.rotate((1 - i) * 18, resample=Image.BICUBIC, expand=True)
    im.alpha_composite(card, (int(S / 2 - card.width / 2 + (i - 1) * S * 0.16), int(S * 0.12)))
im.resize((72, 72), Image.LANCZOS).save(f'{OUT}/badge-res.png')
print('ok')
