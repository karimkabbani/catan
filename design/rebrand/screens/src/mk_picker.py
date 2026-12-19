"""Portrait picker mocks: s7 (profile), s8 (picker, ancient by House), s9 (picker, today by region)."""

ST = '<path d="'
CRESTS = {
    # name: (light, dark, text colour, svg inner)
    'Tylos': ('#7D4BB5', '#36195C', '#C9A6F2',
              '<circle cx="12" cy="7.5" r="3"/><path d="M3 12.5h18a9 7.5 0 0 1-18 0z"/><path d="M8 13l1.4 5.8M12 13v7M16 13l-1.4 5.8"/>'),
    'Tyre': ('#B8433A', '#5E1518', '#F08A7E',
             '<path d="M12 21c-4.5-1.5-7-5-7-9a7 7 0 0 1 14 0c0 2.8-2.2 5-5 5a3.5 3.5 0 0 1-3.5-3.5A2.2 2.2 0 0 1 12.7 11"/><path d="M12 21l1.5-3M5.5 9.5L3 8M8 5.2L6.8 2.8M13 4.6l.6-2.6M17.4 7L19.6 5.4"/>'),
    'Sidon': ('#3D6FB8', '#16335F', '#7FA9E8',
              '<path d="M10 3h4M10.5 3v5C7 9.5 5.5 12 5.5 15a6.5 6.5 0 0 0 13 0c0-3-1.5-5.5-5-7V3"/><path d="M7 15.5h10"/>'),
    'Byblos': ('#3E9C5A', '#14492A', '#7CCB8C',
               '<path d="M12 3l-4 5h2.5L6 13h3l-4 5h14l-4-5h3l-4.5-5H16z"/><path d="M12 18v3"/>'),
    'Arwad': ('#C9A23A', '#6E5414', '#E6C65A',
              '<path d="M7 16V5h2v2h2V5h2v2h2V5h2v11"/><path d="M11 16v-4h2v4"/><path d="M3 19c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0 3 1.2 4.5 0"/>'),
    'Carthage': ('#55555F', '#1A1A20', '#B9BCC6',
                 '<path d="M12 21V9.5"/><path d="M12 9.5c-1.5-3-4.5-4-7.5-3M12 9.5c1.5-3 4.5-4 7.5-3M12 9.5c-3-.4-5.6 1-6.6 4.2M12 9.5c3-.4 5.6 1 6.6 4.2M12 9.5V3.5"/>'),
}
ORDER = ['Tylos', 'Tyre', 'Sidon', 'Byblos', 'Arwad', 'Carthage']


def crest(h, size, icon=None):
    a, b, _, inner = CRESTS[h]
    icon = icon or round(size * 0.6)
    return (f'<span style="flex: none; width: {size}px; height: {size}px; border-radius: 50%; '
            f'background: radial-gradient(circle at 35% 30%,{a},{b}); box-shadow: 0 0 0 1.5px #E8C56E,0 3px 6px rgba(0,0,0,.45); '
            f'display: inline-flex; align-items: center; justify-content: center">'
            f'<svg role="img" aria-label="Crest of {h}" width="{icon}" height="{icon}" viewBox="0 0 24 24" fill="none" '
            f'stroke="#F6DE92" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">{inner}</svg></span>')


def ringed(code, size, house, badge):
    a = CRESTS[house][0]
    return (f'<div style="position: relative; width: {size}px; height: {size}px">'
            f'<img src="{{{code}}}" alt="" style="width: {size}px; height: {size}px; border-radius: 50%; object-fit: cover; display: block; '
            f'box-shadow: 0 0 0 4px {a},0 0 0 6px #E8C56E,0 8px 22px rgba(0,0,0,.5)">'
            f'<span style="position: absolute; right: -6px; bottom: -4px">{crest(house, badge)}</span></div>')


BACK = ('<button aria-label="Back" style="width: 40px; height: 40px; border-radius: 12px; border: 1px solid rgba(201,154,62,.45); '
        'background: rgba(5,20,34,.6); color: #E8C56E; display: flex; align-items: center; justify-content: center; cursor: pointer">'
        '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" '
        'stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>')
CAM = ('<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" '
       'stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>')
LBL = 'font-family: \'Cinzel\',Georgia,serif; font-weight: 700; font-size: 13px; letter-spacing: .6px; color: #C7A35A'


# ---------- s7: profile ----------
def profile():
    houses = ''.join(
        f'<button style="display: flex; align-items: center; gap: 8px; padding: 8px 8px; border-radius: 12px; cursor: pointer; '
        f'background: {"rgba(184,67,58,.18)" if h == "Tyre" else "rgba(7,26,44,.55)"}; '
        f'border: {"1.5px solid #E8C56E" if h == "Tyre" else "1px solid rgba(201,154,62,.3)"}; color: #F4EAD5; font-size: 13.5px; font-weight: 600">'
        f'{crest(h, 26)}{h}</button>' for h in ORDER)
    return f'''<div class="scr deep" style="width: 390px; height: 844px">
<div style="display: flex; align-items: center; gap: 12px; padding: 22px 16px 6px">{BACK}<h2 class="h1" style="font-size: 21px">Profile</h2></div>
<div style="display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 18px 16px 0">
{ringed('A18', 112, 'Tyre', 38)}
<b style="font-size: 21px; margin-top: 12px">Karim</b>
<span style="font-size: 13px; color: #F08A7E; font-weight: 600">House Tyre</span>
<span style="font-size: 12.5px; color: #9FB2C6">Portrait: the horse trader of Damascus</span>
</div>
<div style="display: flex; gap: 10px; padding: 16px 16px 0">
<button class="btn" style="flex: 1.3; height: 46px; font-size: 14.5px">Change portrait</button>
<button class="btn2" style="flex: 1; gap: 7px">{CAM}Use my photo</button>
</div>
<div style="padding: 22px 16px 0; display: flex; flex-direction: column; gap: 8px">
<span style="{LBL}">Nickname</span>
<div style="display: flex; gap: 8px"><div style="flex: 1; height: 44px; border-radius: 12px; border: 1px solid rgba(201,154,62,.45); background: rgba(3,14,26,.7); display: flex; align-items: center; padding: 0 14px; font-size: 16px">Karim</div>
<button class="btn2" style="width: 84px; height: 44px">Save</button></div>
</div>
<div style="padding: 20px 16px 0; display: flex; flex-direction: column; gap: 8px">
<span style="{LBL}">Your House</span>
<span style="font-size: 12.5px; color: #9FB2C6; margin-top: -4px">Your colour and crest at the table, when it's free</span>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px">{houses}</div>
</div>
<div style="padding: 22px 16px 0; display: flex; flex-direction: column; gap: 10px">
<button class="btn2">Quick messages</button>
<button class="btn2">Change PIN</button>
<button class="link" style="align-self: center">Switch player</button>
</div>
</div>'''


# ---------- picker ----------
ANCIENT = [
    ('Tylos', 'with Babylon and Arabia', [('A1', 'Pearl diver', 'Tylos'), ('A2', 'Pearl merchant', 'Tylos'),
                                           ('A16', 'Astronomer', 'Babylon'), ('A13', 'Incense trader', 'Saba'),
                                           ('A24', 'Caravan chief', 'Qedar')]),
    ('Tyre', 'with Damascus and Tartessos', [('A3', 'Dye master', 'Tyre'), ('A4', 'Sailor', 'Tyre'),
                                             ('A18', 'Horse trader', 'Damascus'), ('A20', 'Silver miner', 'Tartessos')]),
    ('Sidon', 'with Cyprus', [('A5', 'Glassmaker', 'Sidon'), ('A6', 'Harbour master', 'Sidon'), ('A17', 'Potter', 'Cyprus')]),
    ('Byblos', 'with Egypt and Kush', [('A7', 'Scribe', 'Byblos'), ('A8', 'Shipwright', 'Byblos'),
                                       ('A15', 'Healer', 'Egypt'), ('A14', 'Gold trader', 'Kush')]),
    ('Arwad', 'with Assyria', [('A9', 'Captain', 'Arwad'), ('A10', 'Navigator', 'Arwad'), ('A22', 'Envoy', 'Assyria')]),
    ('Carthage', 'with Libya, the Sahara, Sardinia', [('A11', 'Queen', 'Carthage'), ('A12', 'Trader', 'Carthage'),
                                                      ('A19', 'Elder', 'Libya'), ('A21', 'Oasis trader', 'Garamantes'),
                                                      ('A23', 'Weaver', 'Sardinia')]),
]
TODAY = [
    ('Levant', [('M1', 'Beirut'), ('M2', 'Byblos'), ('M21', 'Mount Lebanon'), ('M22', 'Lebanon'), ('M27', 'Bourj Hammoud'),
                ('M24', 'Damascus'), ('M10', 'Aleppo'), ('M23', 'Palestine'), ('M9', 'Amman'), ('M28', 'Jordan')]),
    ('Gulf and Arabia', [('M13', 'Riyadh'), ('M14', 'Diriyah'), ('M15', 'Jeddah'), ('M5', 'The Gulf'), ('M6', 'The Gulf'),
                         ('M16', 'Emirates'), ('M20', 'Kuwait'), ('M17', 'Muscat'), ('M18', "Sana'a"), ('M19', 'Hadramawt')]),
    ('Iraq and Kurdistan', [('M25', 'Iraq'), ('M11', 'Baghdad'), ('M26', 'Kurdistan')]),
    ('Nile', [('M3', 'Cairo'), ('M4', 'Cairo'), ('M30', 'Alexandria'), ('M29', 'Upper Egypt'), ('M32', 'Aswan'),
              ('M31', 'Khartoum'), ('M8', 'Sudan')]),
    ('Maghreb', [('M7', 'Morocco'), ('M33', 'Fes'), ('M34', 'Atlas'), ('M35', 'Algiers'), ('M12', 'Tunis'), ('M36', 'Sahara')]),
]

CHECK = ('<span style="position: absolute; right: -3px; top: -3px; width: 24px; height: 24px; border-radius: 50%; background: #E8C56E; '
         'box-shadow: 0 0 0 2px #0A2238; display: flex; align-items: center; justify-content: center">'
         '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0B2034" stroke-width="3.2" '
         'stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>')


def cell(code, l1, l2, sel):
    ring = '0 0 0 3px #E8C56E,0 0 18px rgba(232,197,110,.55)' if sel else '0 0 0 1.5px rgba(201,154,62,.75),0 3px 8px rgba(0,0,0,.4)'
    sub = f'<span style="font-size: 11px; color: #9FB2C6; line-height: 1.2">{l2}</span>' if l2 else ''
    return (f'<button style="display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 0; background: none; border: none; '
            f'color: #F4EAD5; cursor: pointer; min-width: 0">'
            f'<span style="position: relative; display: block"><img src="{{{code}}}" alt="{l1}{", " + l2 if l2 else ""}" '
            f'style="width: 70px; height: 70px; border-radius: 50%; object-fit: cover; display: block; box-shadow: {ring}">'
            f'{CHECK if sel else ""}</span>'
            f'<span style="font-size: 12px; font-weight: 600; line-height: 1.2; margin-top: 4px; text-align: center; '
            f'{"color: #F7DC93" if sel else ""}">{l1}</span>{sub}</button>')


def grid(cells):
    return f'<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px 8px">{"".join(cells)}</div>'


def chips(items, on):
    out = []
    for name, icon in items:
        act = name == on
        out.append(f'<span style="flex: none; display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 {12 if not icon else 11}px 0 {5 if icon else 13}px; '
                   f'border-radius: 17px; font-size: 13px; font-weight: 600; '
                   f'background: {"#E8C56E" if act else "rgba(7,26,44,.7)"}; color: {"#0B2034" if act else "#E8DCC0"}; '
                   f'border: 1px solid {"#E8C56E" if act else "rgba(201,154,62,.4)"}">{crest(name, 24) if icon else ""}{name}</span>')
    return ('<div style="display: flex; gap: 8px; overflow: hidden; margin-right: -16px; padding: 2px 0 2px 2px">' + ''.join(out) + '</div>')


def picker(tab, sel_code, sel_title):
    seg = ''.join(
        f'<span style="flex: 1; height: 38px; border-radius: 11px; display: flex; align-items: center; justify-content: center; gap: 6px; '
        f'font-family: \'Cinzel\',Georgia,serif; font-weight: 700; font-size: 14px; '
        f'{"background: linear-gradient(180deg,#F6DE92,#C99A3E); color: #0B2034" if t == tab else "color: #C7A35A"}">'
        f'{t}<span class="num" style="font-size: 12px; font-weight: 600; opacity: .8">{n}</span></span>'
        for t, n in (('Ancient', 24), ('Today', 36)))
    if tab == 'Ancient':
        chiprow = chips([(h, True) for h, _, _ in ANCIENT], None)
        secs = ''.join(
            f'<section style="display: flex; flex-direction: column; gap: 12px">'
            f'<div style="display: flex; align-items: center; gap: 10px">{crest(h, 30)}'
            f'<div style="display: flex; flex-direction: column"><b class="cz" style="font-size: 17px; color: #F7DC93">House {h}</b>'
            f'<span style="font-size: 12px; color: #9FB2C6">{sub}</span></div></div>'
            + grid(cell(c, r, p, c == sel_code) for c, r, p in people) + '</section>'
            for h, sub, people in ANCIENT)
    else:
        chiprow = chips([(r, False) for r, _ in TODAY], None)
        secs = ''.join(
            f'<section style="display: flex; flex-direction: column; gap: 12px">'
            f'<div style="display: flex; align-items: baseline; gap: 8px"><b class="cz" style="font-size: 17px; color: #F7DC93">{r}</b>'
            f'<span class="num" style="font-size: 12px; color: #9FB2C6">{len(people)}</span></div>'
            + grid(cell(c, p, '', c == sel_code) for c, p in people) + '</section>'
            for r, people in TODAY)
    return f'''<div class="scr deep" style="width: 390px; height: {{H}}px">
<div style="display: flex; align-items: center; gap: 12px; padding: 22px 16px 6px">{BACK}<h2 class="h1" style="font-size: 21px">Choose your portrait</h2></div>
<div style="display: flex; align-items: center; gap: 16px; padding: 14px 20px 0">
{ringed(sel_code, 84, 'Tyre', 30)}
<div style="display: flex; flex-direction: column; gap: 2px; min-width: 0">
<b style="font-size: 17px">Karim</b>
<span style="font-size: 13px; color: #F7DC93">{sel_title}</span>
<span style="font-size: 12px; color: #9FB2C6; line-height: 1.35">Any face sits in any House: the ring and crest take your House colour.</span>
</div></div>
<div style="padding: 16px 16px 0"><button class="btn2" style="height: 42px; gap: 8px; font-size: 13.5px">{CAM}Use my photo instead</button></div>
<div style="padding: 16px 16px 0; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; gap: 4px; padding: 4px; border-radius: 14px; background: rgba(3,14,26,.7); border: 1px solid rgba(201,154,62,.35)">{seg}</div>
{chiprow}
</div>
<div id="content" style="padding: 20px 16px 120px; display: flex; flex-direction: column; gap: 26px">{secs}</div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 22px 16px 26px; background: linear-gradient(180deg,rgba(6,21,36,0),#061524 40%)">
<button class="btn">Use this portrait</button></div>
</div>'''


open('s7.tpl', 'w').write(profile())
open('s8.tpl', 'w').write(picker('Ancient', 'A18', 'The horse trader of Damascus'))
open('s9.tpl', 'w').write(picker('Today', 'M21', 'A villager from Mount Lebanon'))
print('ok')
