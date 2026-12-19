# panels: navy plaque with a wash of the House colour (CSS reads --pc)
js = rep(js, "el.style.background = `linear-gradient(${hexA(pc, 0.92)}, ${hexA(pc, 0.62)}), var(--wood-tex)`;", "el.style.setProperty('--pc', pc); el.style.setProperty('--pl', p.color === 'yellow' ? '#e3a514' : pc); el.style.background = '';")
# the House under the name
js = rep(js, '`<div class="pname">${escapeHtml(p.name)}</div>`', '`<div class="pname">${escapeHtml(p.name)}<span class="phouse">${({red:\'Tyre\',blue:\'Sidon\',green:\'Byblos\',yellow:\'Arwad\',purple:\'Tylos\',black:\'Carthage\'})[p.color]}</span></div>`')
# 3:1 harbour: a big "?" on the blank medallion
A = 'preserveAspectRatio="xMidYMid meet" filter="url(#soft)"/>`);\n      } else {\n        const lbl'
B = 'preserveAspectRatio="xMidYMid meet" filter="url(#soft)"/>`);\n        if (v.port === \'3:1\') PORTS.push(`<text x="${bx}" y="${by + 0.01}" text-anchor="middle" dominant-baseline="central" font-family="-apple-system,Roboto,sans-serif" font-size="0.34" font-weight="800" fill="#13284d">?</text>`);\n      } else {\n        const lbl'
js = rep(js, A, B)
# card rules: the Phoenicia effect lines, plus the classic name (web build only, transition hint)
i0 = js.index('  const DEV_RULES = {'); i1 = js.index('  };\n', i0) + 5
js = js[:i0] + '''  const DEV_RULES = {
    knight: 'Move the Raider and steal a card.',
    year_of_plenty: 'Take any two resources from the bank.',
    road_building: 'Build two roads for free.',
    monopoly: 'Name a resource: everyone gives you all of theirs.',
    victory_point: 'One point. Kept secret until the end.',
  };
  const DEV_WAS = { knight: 'Knight', year_of_plenty: 'Year of Plenty', road_building: 'Road Building', monopoly: 'Monopoly', victory_point: 'Victory Point' };
''' + js[i1:]
js = rep(js, '<div class="dtext">${DEV_RULES[c]}</div>', '<div class="dtext">${DEV_RULES[c]}<span class="dwas">was ${DEV_WAS[c]}</span></div>')
js = rep(js, '<div class="dtext">Buy Development Card</div>', '<div class="dtext">Buy a card</div>')
js = rep(js, 'Dev. Cards remaining: ${state.devDeck.length}', '${state.devDeck.length} left in the deck')
