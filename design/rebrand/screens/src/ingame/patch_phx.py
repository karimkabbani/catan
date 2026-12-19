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
# sea: the Phoenicia water tile
js = rep(js, 'href="assets/tiles/water.png"', 'href="phx/tiles/sea.webp"')
js = rep(js, '<polygon points="${pts}" fill="#1f6aa8"/>', '<polygon points="${pts}" fill="#18708a"/>')
js = rep(js, 'stroke="#17578f" stroke-width="0.025" opacity="0.5"', 'stroke="#0c4a5e" stroke-width="0.025" opacity="0.45"')
# number tokens: parchment coin, navy number (system font), red for 6 and 8, probability dots
old_tok = js[js.index("    // fallback: white outlined number, red disc for 6/8 (no cream chip)"):]
old_tok = old_tok[:old_tok.index("  }\n") + 4]
new_tok = '''    const ink = big ? '#a3271c' : '#13284d', dots = 6 - Math.abs(7 - t), R = 0.25;
    let pips = ''; for (let i = 0; i < dots; i++) pips += `<circle cx="${(hx.cx + (i - (dots - 1) / 2) * 0.052).toFixed(3)}" cy="${(hx.cy + 0.135).toFixed(3)}" r="0.019" fill="${ink}"/>`;
    return `<circle cx="${hx.cx}" cy="${hx.cy + 0.02}" r="${R}" fill="#0006"/><circle cx="${hx.cx}" cy="${hx.cy}" r="${R}" fill="#f3e7c9" stroke="#b58c3a" stroke-width="0.032"/>`
      + `<text x="${hx.cx}" y="${hx.cy - 0.03}" text-anchor="middle" dominant-baseline="central" font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif" font-size="${big ? 0.27 : 0.24}" font-weight="800" fill="${ink}">${t}</text>${pips}`;
  }
'''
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
  const plan = { red: [3, 1, 1], blue: [2, 1, 0], green: [5, 1, 0], yellow: [2, 0, 1] };   // roads, settlements, cities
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
exec(open(D + 'extra_patch.py').read())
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
open(D + 'phx.html', 'w').write(html)
print('patched')
