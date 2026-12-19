"""Generate one Phoenicia brand-screen artboard: a .dc.html for the canvas and a local preview.

usage: python3 gen.py <screen.tpl> <Board-Name> <w> <h> "<title>"
The template is the artboard's inner markup; {sea} {icon} ... are replaced by asset urls (blob urls in the
.dc.html, local files in the preview).
"""
import sys

R = '/home/user/catan/design/rebrand/'
ASSETS = {
    'icon': (R + 'icon/icon-512.png', '/_blob/be257965823ffbb994d28099d023a1fd'),
    'wm_abc': (R + 'wordmark/wordmark-gold-abc.png', '/_blob/71fd33e49e395767ed37c087f67e48d2'),
    'wm_short': (R + 'wordmark/wordmark-short-gold.png', '/_blob/588a9d5300576807adca0b6a5ff783ed'),
    'wm': (R + 'wordmark/wordmark-gold.png', '/_blob/e0ecddda7eb79c92bae9bcd67330d643'),
    'sea': (R + 'assets/tiles/sea.webp', '/_blob/632405191c30436a9064ec8459f9dba0'),
    'm1': (R + 'assets-mena/avatars/p1-red.png', '/_blob/c578defc10b557a8c77492b6cdf8a70d'),
    'm2': (R + 'assets-mena/avatars/p2-blue.png', '/_blob/ff3bef01badb7b334c530fed07887ae8'),
    'm3': (R + 'assets-mena/avatars/p3-green.png', '/_blob/396311dbbd045820ab5ce2967de516e5'),
    'm4': (R + 'assets-mena/avatars/p4-yellow.png', '/_blob/8fac70ba235d4593048249f18ff2e317'),
    'c1': (R + 'assets/avatars/p1-red.png', '/_blob/057089b08c25e42d257fe495bf60018b'),
    'c2': (R + 'assets/avatars/p2-blue.png', '/_blob/a2a81ab9caf2bdd7641935eeefbc2e07'),
    'c3': (R + 'assets/avatars/p3-green.png', '/_blob/7d7a3ea237823ffac40d63f83b95dd8b'),
    'c4': (R + 'assets/avatars/p4-yellow.png', '/_blob/a33d1f0385128b0922b5362eacf30dec'),
}

import json, os
if os.path.exists('phx_assets.json'):
    ASSETS.update({k: tuple(v) for k, v in json.load(open('phx_assets.json')).items()})
if os.path.exists('portraits.json'):
    ASSETS.update({k: tuple(v) for k, v in json.load(open('portraits.json')).items()})

CSS = """
body{margin:0;background:#04101C}
.scr{position:relative;overflow:hidden;box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#F4EAD5;background:#071A2C}
.scr *{box-sizing:border-box}
.sea{background:radial-gradient(ellipse 120% 70% at 50% 30%,rgba(18,82,128,.55),rgba(4,16,28,.96) 78%),url({sea}) center/300px #071A2C}
.deep{background:linear-gradient(180deg,#0A2238 0%,#061524 100%)}
.cz{font-family:'Cinzel',Georgia,serif}
.gold{color:#E8C56E}
.muted{color:#9FB2C6}
.card{border-radius:20px;border:1.5px solid rgba(201,154,62,.55);background:linear-gradient(180deg,rgba(17,52,84,.92),rgba(8,26,44,.94));box-shadow:0 12px 28px rgba(0,0,0,.35)}
.card.hot{border-color:#E8C56E;box-shadow:0 0 26px rgba(232,197,110,.22),0 12px 28px rgba(0,0,0,.35)}
.kick{font-family:'Cinzel',Georgia,serif;font-weight:700;font-size:11.5px;letter-spacing:1.6px;color:#C7A35A;display:flex;align-items:center;gap:7px}
.h1{font-family:'Cinzel',Georgia,serif;font-weight:700;font-size:21px;line-height:1.2;color:#F7DC93;margin:0}
.btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:52px;border-radius:14px;border:1px solid #F7E3A6;background:linear-gradient(180deg,#F6DE92 0%,#E1B95E 48%,#B98A35 100%);color:#0B2034;font-family:'Cinzel',Georgia,serif;font-weight:700;font-size:16px;letter-spacing:.6px;box-shadow:0 6px 16px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.6);cursor:pointer}
.btn2{display:flex;align-items:center;justify-content:center;width:100%;height:46px;border-radius:14px;border:1.5px solid rgba(201,154,62,.7);background:rgba(7,26,44,.6);color:#E8C56E;font-family:'Cinzel',Georgia,serif;font-weight:700;font-size:14px;letter-spacing:.5px;cursor:pointer}
.link{background:none;border:none;color:#C7A35A;font-size:14px;text-decoration:underline;text-underline-offset:3px;cursor:pointer;padding:6px}
.face{border-radius:50%;display:block;object-fit:cover;box-shadow:0 0 0 2px #C99A3E,0 4px 10px rgba(0,0,0,.4)}
.dot{width:8px;height:8px;border-radius:50%;background:#56D68F;box-shadow:0 0 8px #56D68F;display:inline-block}
.rec{width:8px;height:8px;border-radius:50%;background:#FF6B5B;box-shadow:0 0 8px #FF6B5B;display:inline-block}
.tabs{position:absolute;left:0;right:0;bottom:0;height:76px;display:flex;padding:8px 10px 18px;background:linear-gradient(180deg,#0B2238,#06131F);border-top:1px solid rgba(201,154,62,.35)}
.tab{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;background:none;border:none;color:#7F93A8;font-size:11px;font-weight:600;cursor:pointer}
.tab.on{color:#E8C56E}
.num{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-variant-numeric:tabular-nums}
"""

FONT = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;900&amp;display=swap">'


def fill(s, local):
    for k, (path, blob) in ASSETS.items():
        s = s.replace('{' + k + '}', ('file://' + path) if local else blob)
    return s


def main():
    tpl, name, w, h, title = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
    body = open(tpl).read()
    dc = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
{FONT}
<style>{fill(CSS, False)}</style>
</helmet>
{fill(body, False)}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
"""
    open(f'project/{name}.dc.html', 'w').write(dc)
    prev = f'<!doctype html><html><head><meta charset="utf-8">{FONT}<style>{fill(CSS, True)}</style></head><body>{fill(body, True)}</body></html>'
    open(f'preview/{name}.html', 'w').write(prev)
    print('wrote', name, len(dc), 'bytes')


main()
