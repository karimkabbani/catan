# Builds phx.html + app-phx.js from the hooked LOCAL copy (index.html, app.js). Mock only, never shipped.
import re
D = '/tmp/claude-0/s/313611140588/scratchpad/ingame/'
js = open(D + 'app.js').read()
html = open(D + 'index.html').read()

def rep(s, a, b, n=1):
    c = s.count(a)
    assert c >= 1, ('missing', a[:80])
    if n == 1: assert c == 1, ('not unique', a[:80], c)
    return s.replace(a, b)

# ---- app-phx.js --------------------------------------------------------------
js = rep(js, "const ROB = { bx: -0.39, by: -0.62, bw: 0.78, bh: 0.78 * 173 / 117, hy: -0.52, hr: 0.31, top: -0.83, bot: 0.53 };",
         "const ROB = { bx: -0.327, by: -0.62, bw: 0.654, bh: 1.153, hy: -0.592, hr: 0.27, top: -0.862, bot: 0.533 };")
# the Raider's photo head: a gold ring instead of the brown one
js = rep(js, '<circle cx="${hx}" cy="${hy}" r="${r + 0.025}" fill="#2a1a0a"/>', '<circle cx="${hx}" cy="${hy}" r="${r + 0.03}" fill="#d8b25a"/>')
js = rep(js, '<circle cx="${hx}" cy="${hy}" r="${r}" fill="none" stroke="#3a1f10" stroke-width="0.03"/>', '<circle cx="${hx}" cy="${hy}" r="${r + 0.045}" fill="none" stroke="#0b1d3a" stroke-width="0.03"/>')
# sea: one continuous (seamless) water texture under the whole grid, with only a faint hex line
js = rep(js, "    if (stat) {\n    // authentic coast", "    if (stat) {\n    P.push('<defs><pattern id=\"seapat\" patternUnits=\"userSpaceOnUse\" width=\"3.2\" height=\"3.2\"><image href=\"phx/sea-seamless.webp\" width=\"3.2\" height=\"3.2\"/></pattern></defs>');\n    // authentic coast")
js = rep(js, '<polygon points="${pts}" fill="#1f6aa8"/>', '<polygon points="${pts}" fill="url(#seapat)" stroke="url(#seapat)" stroke-width="0.04"/>')
js = rep(js, 'P.push(`<image href="assets/tiles/water.png" x="${wh.cx - 1}" y="${wh.cy - 1}" width="2" height="2" preserveAspectRatio="xMidYMid slice" clip-path="url(#wc${i})"/>`);', '')
js = rep(js, 'stroke="#17578f" stroke-width="0.025" opacity="0.5"', 'stroke="#d8f4ff" stroke-width="0.018" opacity="0.13"')
# number tokens, as decided for the board: big white number (Caudex) with a dark outline straight on the land,
# a red disc only behind 6 and 8, no probability dots
old_tok = js[js.index("    // fallback: white outlined number, red disc for 6/8 (no cream chip)"):]
old_tok = old_tok[:old_tok.index("  }\n") + 4]
new_tok = """    const fs = big ? 0.58 : 0.64;
    const disc = big ? `<circle cx="${hx.cx + 0.02}" cy="${hx.cy + 0.04}" r="0.37" fill="#000" opacity=".35"/><circle cx="${hx.cx}" cy="${hx.cy}" r="0.36" fill="url(#phxred)" stroke="#5a0d0a" stroke-width="0.025"/>` : '';
    return `<defs><radialGradient id="phxred" cx=".38" cy=".3" r=".75"><stop offset="0" stop-color="#ff8a74"/><stop offset=".55" stop-color="#c8302a"/><stop offset="1" stop-color="#6a100c"/></radialGradient></defs>${disc}`
      + `<text x="${hx.cx}" y="${(hx.cy + fs * 0.34).toFixed(3)}" text-anchor="middle" font-family="Caudex, Georgia, serif" font-weight="700" font-size="${fs}" fill="#fff" stroke="#1a1208" stroke-width="0.08" stroke-linejoin="round" paint-order="stroke">${t}</text>`;
  }
"""
js = js.replace(old_tok, new_tok)
# House crest on each portrait
js = rep(js, "voiceTag(pid) : ''}</div>${wtb.badge}", "voiceTag(pid) : ''}</div><img class=\"pcrest\" src=\"phx/crests/${({red:'tyre',blue:'sidon',green:'byblos',yellow:'arwad',purple:'tylos',black:'carthage'})[p.color]}.png\" alt=\"\">${wtb.badge}")
# game terms
js = rep(js, "const DEV_TITLE = { knight: 'Knight', year_of_plenty: 'Year of Plenty', road_building: 'Road Building', monopoly: 'Monopoly', victory_point: 'Victory Point' };",
         "const DEV_TITLE = { knight: 'Marine', year_of_plenty: 'Full Harbour', road_building: 'Road Builders', monopoly: 'Tyrian Purple', victory_point: 'Temple of Melqart' };")
js = rep(js, "'Knights played', p.hasLargestArmy", "'Marines (Greatest Fleet)', p.hasLargestArmy")
js = rep(js, "toast('Drag the robber onto a hex')", "toast('Drag the Raider onto a hex')")
js = rep(js, "put the robber here", "sent the Raider here")

# mock state: a mid-game table, Karim's turn after an 8, the Raider sent by Kay onto one of Karim's hexes
hook = r'''window.CATAN = { _phx: (seed, opts) => {
  opts = opts || {};
  const names = ['Karim', 'Kay', 'Ramzi', 'Nasam'], cols = ['red', 'blue', 'green', 'yellow'];
  let s = C.createGame({ id: 'table', players: names.map((nm, i) => ({ color: cols[i], name: nm })), seed, targetPoints: 10 });
  const free = (s, v) => !s.settlements[v] && s.board.vertices[v].neighbors.every((x) => !s.settlements[x]);
  let k = 7;
  while (s.phase === 'setup') {
    const col = s.order[s.setupOrder[s.setupIndex]];
    const vs = s.board.vertices.filter((vt) => free(s, vt.id) && vt.hexes && vt.hexes.length === 3);
    const v = (vs.length ? vs : s.board.vertices.filter((vt) => free(s, vt.id)))[k % (vs.length || 1)].id; k += 11;
    s = C.applyAction(s, { type: 'buildSettlement', vertex: v }, col).state;
    const e = s.board.vertices[v].edges.find((eid) => s.roads[eid] == null);
    s = C.applyAction(s, { type: 'buildRoad', edge: e }, col).state;
  }
  const P = (col) => s.players.find((p) => p.color === col);
  const plan = Object.assign({ red: [3, 1, 2], blue: [2, 1, 1], green: [5, 1, 1], yellow: [2, 1, 1] }, opts.plan || {});   // roads, settlements, cities
  for (let t = 0; t < 4; t++) {
    const col = C.currentColor(s), [nr, ns, nc] = plan[col];
    s.turnPhase = 'main'; s.hasRolledThisTurn = true; s.dice = [3, 3];
    Object.assign(P(col).resources, { wood: 9, brick: 9, sheep: 4, wheat: 8, ore: 8 });
    for (let i = 0; i < nr; i++) { const e = s.board.edges.find((e) => s.roads[e.id] == null && C.applyAction(s, { type: 'buildRoad', edge: e.id }, col).ok); if (e) s = C.applyAction(s, { type: 'buildRoad', edge: e.id }, col).state; }
    for (let i = 0; i < ns; i++) { const v = s.board.vertices.find((v) => C.applyAction(s, { type: 'buildSettlement', vertex: v.id }, col).ok); if (v) s = C.applyAction(s, { type: 'buildSettlement', vertex: v.id }, col).state; }
    for (let i = 0; i < nc; i++) { const v = Object.keys(s.settlements).find((v) => s.settlements[v].owner === col && s.settlements[v].type === 'settlement'); if (v != null) s = C.applyAction(s, { type: 'buildCity', vertex: +v }, col).state; }
    s = C.applyAction(s, { type: 'endTurn' }, col).state;
  }
  while (C.currentColor(s) !== 'red') { s.hasRolledThisTurn = true; s.turnPhase = 'main'; s = C.applyAction(s, { type: 'endTurn' }, C.currentColor(s)).state; }
  const hand = { red: { wood: 2, brick: 1, sheep: 3, wheat: 2, ore: 1 }, blue: { wood: 1, brick: 2, sheep: 0, wheat: 1, ore: 0 }, green: { wood: 3, brick: 1, sheep: 1, wheat: 0, ore: 2 }, yellow: { wood: 0, brick: 0, sheep: 2, wheat: 3, ore: 1 } };
  s.players.forEach((p) => { p.resources = hand[p.color]; });
  if (opts.rich) P('red').resources = { wood: 4, brick: 4, sheep: 3, wheat: 4, ore: 4 };
  P('red').devCards = ['knight']; P('blue').devCards = ['victory_point', 'monopoly']; P('green').devCards = ['road_building']; P('yellow').devCards = [];
  P('blue').playedKnights = 3; P('red').playedKnights = 1; P('green').playedKnights = 1;
  s.players.forEach((p) => { p.hasLargestArmy = p.color === 'blue'; });
  s.largestArmyOwner = 'blue';
  // the Raider: Kay sent it onto a hex where Karim has a city
  const cityV = Object.keys(s.settlements).find((v) => s.settlements[v].owner === 'red' && s.settlements[v].type === 'city');
  const hx = s.board.vertices[cityV != null ? +cityV : 0].hexes.find((h) => s.board.hexes[h].terrain !== 'desert' && h !== s.robberHex);
  s.robberHex = hx; s.robberBy = opts.by || 'blue'; s.robberVictim = 'red';
  s.dice = [5, 3]; s.rolls = (s.rolls || []).concat([6, 9, 8, 5, 8]); s.hasRolledThisTurn = true; s.turnPhase = 'main';
  SETTINGS.seen = (SETTINGS.seen || []).concat(['luck-tour']); online = true;
  gameSeats = s.order.map((c) => ({ color: c, playerId: 'pid-' + c, name: P(c).name }));
  AUTH.me = { id: 'pid-red', name: 'Karim', token: 'x' };
  s.order.forEach((c) => LOBBY.liveIds.add('pid-' + c));
  myColor = 'red'; enterGame(s);
  return 'ok:' + C.currentColor(s) + ':' + s.robberHex + ':' + C.longestRoadLength(s, 'green');
}, '''
js = rep(js, "window.CATAN = { ", hook)
js = rep(js, '<image class="piece${cls}" href="${art}" x="${x - 0.32}" y="${y - 0.42}" width="0.64" height="0.72" preserveAspectRatio="xMidYMid meet"/>', '<ellipse cx="${x}" cy="${y + (b.type === \'city\' ? 0.22 : 0.15)}" rx="${b.type === \'city\' ? 0.4 : 0.27}" ry="${b.type === \'city\' ? 0.13 : 0.1}" fill="${c}" stroke="#0b1a36" stroke-width="0.035"/><image class="piece${cls}" href="${art}" ${b.type === \'city\' ? `x="${x - 0.46}" y="${y - 0.62}" width="0.92" height="0.96"` : `x="${x - 0.3}" y="${y - 0.44}" width="0.6" height="0.66"`} preserveAspectRatio="xMidYMid meet"/>')
exec(open(D + 'extra_patch.py').read())
js = js.replace('assets/hud/', 'phx/hud/')   # the Phoenicia HUD set (same file names)
open(D + 'app-phx.js', 'w').write(js)

# ---- phx.html ----------------------------------------------------------------
html = rep(html, '<script src="app.js"></script>', '<script src="app-phx.js"></script>')
m0 = html.index('      window.CATAN_ASSETS = {'); m1 = html.index('      };\n', m0) + len('      };\n')
manifest = '''      ['red','blue','green','yellow','purple','black'].forEach(function (c) { pieces.settlement[c] = 'phx/pieces/settlement-' + c + '.png'; pieces.city[c] = 'phx/pieces/city-' + c + '.png'; roads[c] = 'phx/pieces/road-' + c + '.png'; });
      var res = { brick:'phx/ports/brick.png', wood:'phx/ports/wood.png', sheep:'phx/ports/sheep.png', wheat:'phx/ports/wheat.png', ore:'phx/ports/ore.png' };
      window.CATAN_ASSETS = {
        tiles:  { wood: 'phx/tiles/forest.webp', brick: 'phx/tiles/hills.webp', sheep: 'phx/tiles/pasture.webp', wheat: 'phx/tiles/fields.webp', ore: 'phx/tiles/mountains.webp', desert: 'phx/tiles/desert.webp' },
        icons:  res,
        ports:  { '3:1': 'phx/ports/any.png', brick: 'phx/ports/brick.png', wood: 'phx/ports/wood.png', sheep: 'phx/ports/sheep.png', wheat: 'phx/ports/wheat.png', ore: 'phx/ports/ore.png', bridge: 'phx/ports/pier.png' },
        pieces: pieces,
        roads: roads,
        avatars: ['phx/hud/av-A18.png', 'phx/hud/av-A5.png', 'phx/hud/av-A8.png', 'phx/hud/av-A9.png', 'phx/hud/av-M5.png', 'phx/hud/av-A23.png'],
        robber: 'phx/robber/robber.png',
        robberBody: 'phx/robber/robber-body.png',
        hud: {
          dice: [1,2,3,4,5,6].reduce(function(o,n){o[n]='phx/hud/dice-'+n+'.png';return o;},{}),
          res:  res,
          build:{ placeRoad:'assets/hud/build-road.png', placeSettlement:'assets/hud/build-settlement.png', placeCity:'assets/hud/build-city.png' },
          dev:  { knight:'phx/cards/knight.webp', road_building:'phx/cards/road-building.webp', year_of_plenty:'phx/cards/year-of-plenty.webp', monopoly:'phx/cards/monopoly.webp', victory_point:'phx/cards/victory-point.webp', back:'phx/cards/back.webp' },
          devFace:{ knight:'phx/cards/knight.webp', road_building:'phx/cards/road-building.webp', year_of_plenty:'phx/cards/year-of-plenty.webp', monopoly:'phx/cards/monopoly.webp', victory_point:'phx/cards/victory-point.webp', buy:'phx/cards/back.webp' },
          devArt:{ knight:'phx/cards/knight.webp', road_building:'phx/cards/road-building.webp', year_of_plenty:'phx/cards/year-of-plenty.webp', monopoly:'phx/cards/monopoly.webp', victory_point:'phx/cards/victory-point.webp', buy:'phx/cards/back.webp' },
          trade:{ bank:'assets/hud/trade/bank.png', give:'assets/hud/trade/arrow-give.png', get:'assets/hud/trade/arrow-get.png' },
          badge:{ road:'phx/ui/badge-road.png', army:'phx/hud/badge-army.png', vp:'phx/hud/badge-vp.png', card:'phx/hud/badge-card.png', res:'phx/hud/badge-res.png' },
        },
      };
'''
html = html[:m0] + manifest + html[m1:]
css = open(D + 'phx.css').read()
html = rep(html, '</head>', '<style id="phx">\n' + css + '\n</style>\n</head>')
html = html.replace('assets/hud/', 'phx/hud/')
# the brown wood washes over the panel texture become navy (same opacity, so panels keep their depth)
def _navy(m):
    a1, a2 = m.group(1), m.group(2)
    return f'linear-gradient(rgba(24,52,99,{a1}),rgba(9,22,46,{a2})), var(--wood-tex)'
html, n = re.subn(r'linear-gradient\(rgba\(\d+,\s*\d+,\s*\d+,\s*([\d.]+)\),\s*rgba\(\d+,\s*\d+,\s*\d+,\s*([\d.]+)\)\),\s*var\(--wood-tex\)', _navy, html)
print('navy washes', n)
open(D + 'phx.html', 'w').write(html)
print('patched')
