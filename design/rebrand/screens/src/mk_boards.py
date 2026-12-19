"""Write s5.tpl (ancient 24) and s6.tpl (modern 36), the portrait picking boards."""

ANCIENT = [
    ('The Phoenician cities, two per House (round 1)', [
        ('A1', 'Pearl diver', 'Tylos', ''), ('A2', 'Pearl merchant', 'Tylos', ''),
        ('A3', 'Dye master', 'Tyre', ''), ('A4', 'Sailor', 'Tyre', 'Painted eye on the ship behind'),
        ('A5', 'Glassmaker', 'Sidon', ''), ('A6', 'Harbour master', 'Sidon', ''),
        ('A7', 'Scribe', 'Byblos', ''), ('A8', 'Shipwright', 'Byblos', ''),
        ('A9', 'Captain', 'Arwad', ''), ('A10', 'Navigator', 'Arwad', ''),
        ('A11', 'Queen', 'Carthage', ''), ('A12', 'Trader', 'Carthage', ''),
    ]),
    ('The peoples Phoenicia traded with (round 2)', [
        ('A13', 'Incense trader', 'Saba, Yemen', ''), ('A14', 'Gold trader', 'Kush, Sudan', ''),
        ('A15', 'Healer', 'Egypt', ''), ('A16', 'Astronomer', 'Babylon', 'Cap reads a bit modern'),
        ('A17', 'Potter', 'Cyprus', 'Close to A23'), ('A18', 'Horse trader', 'Aramean Damascus', ''),
        ('A19', 'Tribal elder', 'Libya', ''), ('A20', 'Silver miner', 'Tartessos, Spain', ''),
        ('A21', 'Oasis trader', 'Garamantes, Sahara', ''), ('A22', 'Envoy', 'Assyria', ''),
        ('A23', 'Weaver', 'Sardinia', 'Close to A17'), ('A24', 'Caravan chief', 'Qedar, Arabia', ''),
    ]),
]

MODERN = [
    ('Levant', [
        ('M1', 'Woman, 30s', 'Beirut', ''), ('M2', 'Man, 30s', 'Byblos', ''),
        ('M21', 'Villager, tarbush', 'Mount Lebanon', ''), ('M22', 'Dabke dancer', 'Lebanon', 'Close to M26'),
        ('M27', 'Jeweller', 'Armenian-Lebanese', ''), ('M24', 'Man, tarbush', 'Damascus', ''),
        ('M10', 'Grandfather', 'Aleppo', ''), ('M23', 'Grandmother, tatreez', 'Palestine', ''),
        ('M9', 'Teacher, 50s', 'Amman', ''), ('M28', 'Student', 'Jordan', ''),
    ]),
    ('Gulf and Arabia', [
        ('M13', 'Man, shemagh', 'Riyadh', ''), ('M14', 'Grandfather, bisht', 'Diriyah', ''),
        ('M15', 'Woman, 20s', 'Jeddah', ''), ('M5', 'Woman, 40s', 'the Gulf', 'Close to M30'),
        ('M6', 'Man, 20s', 'the Gulf', ''), ('M16', 'Grandmother, battoulah', 'Emirates', ''),
        ('M20', 'Woman, blazer', 'Kuwait', ''), ('M17', 'Man, kumma', 'Oman', ''),
        ('M18', 'Man, turban', "Sana'a", ''), ('M19', 'Woman, madhalla hat', 'Hadramawt', ''),
    ]),
    ('Iraq and Kurdistan', [
        ('M25', 'Man, yashmagh', 'Iraq', ''), ('M11', 'Oud player, 20s', 'Baghdad', ''),
        ('M26', 'Woman, folk dress', 'Kurdistan', 'Close to M22'),
    ]),
    ('Nile', [
        ('M3', 'Woman, 20s', 'Cairo', ''), ('M4', 'Man, 50s', 'Cairo', ''),
        ('M30', 'Woman, melaya', 'Alexandria', 'Close to M5'), ('M29', 'Farmer', 'Upper Egypt', ''),
        ('M32', 'Man, 20s', 'Nubia', ''), ('M31', 'Woman, toob', 'Sudan', ''),
        ('M8', 'Man, 40s', 'Sudan', ''),
    ]),
    ('Maghreb and Sahara', [
        ('M7', 'Grandmother', 'Morocco', ''), ('M33', 'Grandfather, djellaba', 'Fes', ''),
        ('M34', 'Grandmother, tattoos', 'Amazigh, Atlas', ''), ('M35', 'Woman, karakou', 'Algiers', ''),
        ('M12', 'Man, 20s', 'Tunis', ''), ('M36', 'Man, tagelmust', 'Tuareg', 'Lots of blue near the blue player'),
    ]),
]


def card(code, role, place, note, face):
    n = (f'<span style="font-size: 11.5px; line-height: 1.25; color: #F2B66B; text-align: center; padding: 0 4px">{note}</span>'
         if note else '')
    return (f'<div style="display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 12px 4px 10px; '
            f'border-radius: 16px; background: rgba(8,26,44,.7); border: 1px solid rgba(201,154,62,.25)">'
            f'<img class="face" src="{{{code}}}" alt="{role}, {place}" style="width: {face}px; height: {face}px">'
            f'<b class="num" style="font-size: 13px; color: #E8C56E; margin-top: 3px">{code}</b>'
            f'<span style="font-size: 13px; font-weight: 600; text-align: center">{role}</span>'
            f'<span style="font-size: 12px; color: #9FB2C6; text-align: center">{place}</span>{n}</div>')


def section(title, sub, items, cols, face):
    head = (f'<div style="display: flex; align-items: baseline; gap: 12px"><h2 class="h1" style="font-size: 21px">{title}</h2>'
            f'<span style="font-size: 13.5px; color: #9FB2C6">{sub}</span></div>')
    grid = (f'<div style="display: grid; grid-template-columns: repeat({cols}, minmax(0, 1fr)); gap: 10px">'
            + ''.join(card(*it, face) for it in items) + '</div>')
    return f'<div style="display: flex; flex-direction: column; gap: 12px">{head}{grid}</div>'


def lobby(codes):
    faces = ''.join(
        f'<div style="display: flex; flex-direction: column; align-items: center; gap: 4px; width: 44px">'
        f'<img class="face" src="{{{c}}}" alt="" style="width: 40px; height: 40px">'
        f'<span class="num" style="font-size: 10.5px; color: #9FB2C6">{c}</span></div>' for c in codes)
    return ('<div style="display: flex; flex-direction: column; gap: 12px">'
            '<div style="display: flex; align-items: baseline; gap: 12px"><h2 class="h1" style="font-size: 21px">At lobby size</h2>'
            '<span style="font-size: 13.5px; color: #9FB2C6">40 px, how they look on the seat list</span></div>'
            f'<div style="display: flex; flex-wrap: wrap; gap: 10px 4px">{faces}</div></div>')


def board(w, h, kick, title, intro, sections, cols, face):
    codes = [it[0] for _, items in sections for it in items]
    body = ''.join(section(t, f'{len(items)} portraits', items, cols, face) for t, items in sections)
    return (f'<div class="scr deep" style="width: {w}px; height: {h}px; padding: 34px 40px">'
            f'<div class="kick">{kick}</div>'
            f'<h1 class="cz" style="margin: 8px 0 4px; font-size: 34px; font-weight: 900; color: #F7DC93">{title}</h1>'
            f'<p style="margin: 0 0 24px; font-size: 15px; color: #C9D6E3; max-width: 980px">{intro}</p>'
            f'<div id="content" style="display: flex; flex-direction: column; gap: 28px">{body}{lobby(codes)}</div></div>')


open('s5.tpl', 'w').write(board(
    1240, 1330, 'PHOENICIA · DEFAULT PORTRAITS', 'Pick the portraits: ancient',
    '24 candidates, around 800 BC. Half women, ages 20s to 70s. Orange notes flag the few to look at twice. '
    'The gold ring becomes the player\'s House colour in the game.',
    ANCIENT, 6, 112))
open('s6.tpl', 'w').write(board(
    1240, 2140, 'PHOENICIA · DEFAULT PORTRAITS', 'Pick the portraits: modern',
    '36 candidates from across the Arab world, grouped by region. Half women, ages 20s to 70s, '
    'about half in traditional or folk dress. Orange notes flag the few to look at twice.',
    MODERN, 8, 100))
print('ok')
