#!/usr/bin/env python3
"""Build the Phoenicia wordmark as outlined SVGs (no font needed to display them).

usage: pip install fonttools uharfbuzz; python3 build_wordmark.py   (writes next to this script)

Lettering: PHOENICIA in Cinzel Black, فينيقيا in Amiri Bold, the subtitle in Cinzel Bold, and the Phoenician
alphabet (aleph to taw, right to left, as the Phoenicians wrote it) in Noto Sans Phoenician. All four are
SIL Open Font License fonts (fonts/*-OFL.txt), which allows outlining them in a logo. The text is shaped
with HarfBuzz, so the Arabic letters join correctly.

Writes:
  wordmark-gold.svg       stacked (Arabic / PHOENICIA / Houses of the Sea), gold, for dark backgrounds
  wordmark-gold-abc.svg   the same with the Phoenician alphabet engraved underneath
  wordmark-navy.svg       stacked, navy and dark gold, for light backgrounds
  wordmark-white.svg      stacked, one colour, for photos and video
  wordmark-short-gold.svg / -navy.svg   PHOENICIA alone, for tight spaces
  lockup-gold.svg         the app icon beside the wordmark, for dark backgrounds (embeds icon/icon-512.png)
"""
import base64
import io
import os

import uharfbuzz as hb
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, 'fonts')
ICON = os.path.join(HERE, '..', 'icon', 'icon-512.png')

EN, AR, SUB = 'PHOENICIA', 'فينيقيا', 'HOUSES OF THE SEA'
ABC = ''.join(chr(c) for c in range(0x10900, 0x10916))   # the 22 Phoenician letters

GOLD = [('0', '#FDF0C4'), ('.42', '#E8C56E'), ('.58', '#C99A3E'), ('1', '#8C6524')]
GOLD_EDGE, GOLD_LIGHT, NAVY, DARK_GOLD = '#3B270B', '#FFF5D6', '#13294B', '#8A6422'


def load(name, wght=None):
    tt = TTFont(os.path.join(FONTS, name))
    if wght:
        tt = instantiateVariableFont(tt, {'wght': wght})
    b = io.BytesIO()
    tt.save(b)
    data = b.getvalue()
    return TTFont(io.BytesIO(data)), hb.Font(hb.Face(data))


F_EN, F_SUB = load('Cinzel-wght.ttf', 900), load('Cinzel-wght.ttf', 700)
F_AR, F_ABC = load('Amiri-Bold.ttf'), load('NotoSansPhoenician-Regular.ttf')


class Text:
    """A shaped line of text as an SVG path, origin at the left end of the baseline (y grows down)."""

    def __init__(self, font, text, size, track=0.0):
        tt, hbf = font
        s = size / tt['head'].unitsPerEm
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(hbf, buf, {'kern': True, 'liga': True})
        gs, order = tt.getGlyphSet(), tt.getGlyphOrder()
        pen, bp, x = SVGPathPen(gs), BoundsPen(gs), 0.0
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
            t = (s, 0, 0, -s, x + pos.x_offset * s, -pos.y_offset * s)
            gs[order[info.codepoint]].draw(TransformPen(pen, t))
            gs[order[info.codepoint]].draw(TransformPen(bp, t))
            x += pos.x_advance * s + track * size
        self.d = pen.getCommands()
        self.x0, self.y0, self.x1, self.y1 = bp.bounds
        self.w, self.h = self.x1 - self.x0, self.y1 - self.y0
        self.tx = self.ty = 0.0

    def place(self, left, top):
        self.tx, self.ty = left - self.x0, top - self.y0
        return self

    @property
    def left(self): return self.tx + self.x0

    @property
    def right(self): return self.tx + self.x1

    @property
    def top(self): return self.ty + self.y0

    @property
    def bottom(self): return self.ty + self.y1


def defs():
    stops = ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in GOLD)
    return (f'<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">{stops}</linearGradient>'
            f'<linearGradient id="r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C99A3E" stop-opacity="0"/>'
            f'<stop offset=".5" stop-color="#E8C56E"/><stop offset="1" stop-color="#C99A3E" stop-opacity="0"/></linearGradient>'
            f'<filter id="s" x="-10%" y="-10%" width="120%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="3" '
            f'flood-color="#000" flood-opacity=".55"/></filter></defs>')


def draw(t, style, edge=1.0):
    """One text path in a style: 'gold' (gradient, dark edge, light rim, shadow) or a flat colour."""
    tr = f'transform="translate({t.tx:.2f} {t.ty:.2f})"'
    if style == 'gold':
        e = 3.2 * edge
        return (f'<g filter="url(#s)"><path d="{t.d}" fill="{GOLD_LIGHT}" opacity=".7" '
                f'transform="translate({t.tx:.2f} {t.ty - 1.6 * edge:.2f})"/>'
                f'<path {tr} d="{t.d}" fill="url(#g)" stroke="{GOLD_EDGE}" stroke-width="{e:.1f}" '
                f'stroke-linejoin="round" paint-order="stroke"/></g>')
    return f'<path {tr} d="{t.d}" fill="{style}"/>'


def rules(sub, span_l, span_r, style, gap=26):
    """Thin rules either side of the subtitle, ending in a small diamond at the outer end."""
    y, out = (sub.top + sub.bottom) / 2, []
    col = 'url(#r)' if style == 'gold' else style
    dia = '#E8C56E' if style == 'gold' else style
    for a, b in ((span_l, sub.left - gap), (sub.right + gap, span_r)):
        if b - a < 20:
            continue
        out.append(f'<rect x="{a:.1f}" y="{y - 1.4:.1f}" width="{b - a:.1f}" height="2.8" fill="{col}"/>')
    for x in (span_l, span_r):
        out.append(f'<path d="M{x:.1f} {y - 7:.1f}l7 7-7 7-7-7z" fill="{dia}"/>')
    return ''.join(out)


def svg(w, h, body, gold):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
            f'viewBox="0 0 {w:.0f} {h:.0f}" width="{w:.0f}" height="{h:.0f}">'
            f'{defs() if gold else ""}{body}</svg>')


def stacked(style, ar_style, sub_style, abc=False, pad=40):
    en = Text(F_EN, EN, 200, track=0.06)
    ar = Text(F_AR, AR, 118)
    sub = Text(F_SUB, SUB, 46, track=0.30)
    W = en.w + 2 * pad
    ar.place((W - ar.w) / 2, pad)
    en.place((W - en.w) / 2, ar.bottom + 26)
    sub.place((W - sub.w) / 2, en.bottom + 40)
    parts = [draw(ar, ar_style, 0.7), draw(en, style), draw(sub, sub_style, 0.45),
             rules(sub, en.left + 8, en.right - 8, sub_style)]
    bottom = sub.bottom
    if abc:
        a = Text(F_ABC, ABC, 44, track=0.22)
        a.place((W - a.w) / 2, sub.bottom + 34)
        parts.append(draw(a, '#B8914A' if style == 'gold' else ar_style))
        bottom = a.bottom
    return svg(W, bottom + pad + 8, ''.join(parts), 'gold' in (style, ar_style, sub_style))


def short(style, pad=30):
    en = Text(F_EN, EN, 200, track=0.06)
    en.place(pad, pad)
    return svg(en.w + 2 * pad, en.h + 2 * pad + 8, draw(en, style), style == 'gold')


def lockup(pad=40):
    en = Text(F_EN, EN, 170, track=0.06)
    ar = Text(F_AR, AR, 92)
    sub = Text(F_SUB, SUB, 40, track=0.30)
    block_h = ar.h + 18 + en.h + 34 + sub.h
    icon = block_h * 1.0
    x = pad + icon + 56
    ar.place(x + en.w - ar.w, pad)
    en.place(x, ar.bottom + 18)
    sub.place(x + (en.w - sub.w) / 2, en.bottom + 34)
    b64 = base64.b64encode(open(ICON, 'rb').read()).decode()
    r = icon * 0.2237
    img = (f'<clipPath id="c"><rect x="{pad}" y="{pad}" width="{icon:.1f}" height="{icon:.1f}" rx="{r:.1f}"/></clipPath>'
           f'<image clip-path="url(#c)" x="{pad}" y="{pad}" width="{icon:.1f}" height="{icon:.1f}" '
           f'href="data:image/png;base64,{b64}"/>')
    body = img + draw(ar, 'gold', 0.6) + draw(en, 'gold') + draw(sub, 'gold', 0.4) + rules(sub, en.left + 8, en.right - 8, 'gold')
    return svg(x + en.w + pad, pad + block_h + pad + 8, body, True)


OUT = {
    'wordmark-gold.svg': stacked('gold', 'gold', 'gold'),
    'wordmark-gold-abc.svg': stacked('gold', 'gold', 'gold', abc=True),
    'wordmark-navy.svg': stacked(NAVY, DARK_GOLD, DARK_GOLD),
    'wordmark-white.svg': stacked('#FFFFFF', '#FFFFFF', '#FFFFFF'),
    'wordmark-short-gold.svg': short('gold'),
    'wordmark-short-navy.svg': short(NAVY),
    'lockup-gold.svg': lockup(),
}
for name, data in OUT.items():
    with open(os.path.join(HERE, name), 'w') as f:
        f.write(data)
    print(f'{name}: {len(data) // 1024} KB')
