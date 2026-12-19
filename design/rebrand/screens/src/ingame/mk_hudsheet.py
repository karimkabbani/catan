# Before/after sheet for board 13: each live HUD file next to its Phoenicia replacement.
# usage: python3 mk_hudsheet.py <live hud dir> <phoenicia hud dir> <Cinzel.ttf> <out.jpg>
import sys
from PIL import Image, ImageDraw, ImageFont
LIVE, NEW, CINZEL, OUT = sys.argv[1:5]
ITEMS = [('radial/open.png', 'Open the menu'), ('radial/close.png', 'Close the menu'), ('radial/roll.png', 'Roll'), ('radial/end.png', 'End turn'),
         ('radial/build.png', 'Build'), ('radial/trade.png', 'Trade'), ('radial/dev.png', 'Cards'), ('confirm.png', 'Confirm'),
         ('decline.png', 'Cancel'), ('crown.png', 'Winner crown'), ('star.png', 'Victory confetti'), ('cardback.png', 'Resource card back'),
         ('build-road.png', 'Build menu: road'), ('build-settlement.png', 'Build menu: settlement'), ('build-city.png', 'Build menu: city'), ('trade/bank.png', 'Trade with the bank'),
         ('candidate-road.png', 'Where a road can go'), ('candidate-settlement.png', 'Where a settlement can go'), ('candidate-city.png', 'Where a city can go'), ('trade/arrow-give.png', 'Give / get'),
         ('dice-5.png', 'Dice (all six faces painted)'), ('wood.png', 'Panel texture')]
CW, CH, COLS = 300, 190, 4
rows = (len(ITEMS) + COLS - 1) // COLS
img = Image.new('RGB', (COLS * CW, rows * CH), (14, 33, 62)); d = ImageDraw.Draw(img)
lab = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Medium.otf', 15)
small = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Medium.otf', 12)
for i, (f, name) in enumerate(ITEMS):
    x0, y0 = (i % COLS) * CW, (i // COLS) * CH
    d.rounded_rectangle((x0 + 6, y0 + 6, x0 + CW - 6, y0 + CH - 6), radius=12, fill=(23, 50, 92))
    box = 118 if not f.startswith('candidate') else 118
    for j, src in enumerate((LIVE, NEW)):
        im = Image.open(f'{src}/{f}').convert('RGBA')
        if f == 'trade/arrow-give.png':  # show give and get together
            g2 = Image.open(f'{src}/trade/arrow-get.png').convert('RGBA'); w = Image.new('RGBA', (im.width * 2 + 10, im.height), (0, 0, 0, 0)); w.paste(im, (0, 0)); w.paste(g2, (im.width + 10, 0)); im = w
        if f == 'wood.png': im = im.crop((0, 0, 256, 256))
        if f.startswith('dice-'): im.thumbnail((84, 84), Image.LANCZOS)
        im.thumbnail((box, box - 10), Image.LANCZOS)
        cx = x0 + 78 + j * 144; cy = y0 + 76
        if f.startswith('candidate'):  # on a sand swatch, as they sit on the board
            d.rounded_rectangle((cx - 62, cy - 58, cx + 62, cy + 58), radius=10, fill=(214, 190, 140))
        img.paste(im, (int(cx - im.width / 2), int(cy - im.height / 2)), im)
    d.text((x0 + 150, y0 + 76), '›', font=ImageFont.truetype(CINZEL, 30), fill=(232, 197, 110), anchor='mm')
    d.text((x0 + 78, y0 + 142), 'today', font=small, fill=(150, 170, 196), anchor='mm')
    d.text((x0 + 222, y0 + 142), 'Phoenicia', font=small, fill=(232, 197, 110), anchor='mm')
    d.text((x0 + 150, y0 + 166), name, font=lab, fill=(240, 232, 214), anchor='mm')
img.save(OUT, quality=90)
print(img.size)
