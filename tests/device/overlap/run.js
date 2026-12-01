// node run.js [viewports csv] [scenario filter regex]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = process.env.OUT || path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const SCAN = fs.readFileSync(path.join(__dirname, 'scan.js'), 'utf8');
const VPS = { se: [568, 320], s: [667, 375], m: [844, 390], pm: [932, 430], px: [915, 412], ipad: [1024, 768] };
const vpArg = (process.argv[2] || 's,m,pm').split(',');
const filt = new RegExp(process.argv[3] || '.');

// game builder (runs inside the IIFE through CATAN._ev)
const GAME = (n, opts) => `(() => {
  const names = ${opts.long ? "['Abdulrahman', 'Christophe', 'Mohammad-Ali', 'Nasamelinda', 'Lapenovich', 'Joe-Bassam']" : "['Karim', 'Kay', 'Ramzi', 'Nasam', 'Lapen', 'Joe']"}, cols = ['red', 'blue', 'green', 'yellow', 'purple', 'black'];
  let s = C.createGame({ id: 'table', players: names.slice(0, ${n}).map((nm, i) => ({ color: cols[i], name: nm })), seed: 31337, targetPoints: 10 });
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
  for (let t = 0; t < 12; t++) { const col = C.currentColor(s); const r = C.applyAction(s, { type: 'rollDice' }, col); if (!r.ok || r.state.turnPhase !== 'main') break; s = r.state; const e = C.applyAction(s, { type: 'endTurn' }, col); if (!e.ok) break; s = e.state; }
  // give everyone cards so the hand bar is full
  s.players.forEach((p) => { p.resources = { brick: 2, wood: 3, sheep: 2, wheat: 4, ore: 3 }; p.devCards = [{ type: 'knight', boughtTurn: 0 }, { type: 'monopoly', boughtTurn: 0 }]; });
  SETTINGS.seen = Array.from(new Set((SETTINGS.seen || []).concat(NEWS.map((x) => x.id), ['luck-tour'])));
  online = true; gameSeats = s.order.map((c) => ({ color: c, playerId: 'pid-' + c, name: s.players.find((p) => p.color === c).name }));
  AUTH.me = { id: 'pid-red', name: 'Karim', token: 'x' }; s.order.forEach((c) => LOBBY.liveIds.add('pid-' + c));
  myColor = ${opts.spectator ? 'null' : "'red'"};
  // my turn, rolled, main phase
  s.currentPlayerIndex = s.order.indexOf('red'); s.turnPhase = 'main'; s.hasRolledThisTurn = true; s.dice = [2, 3];
  ${opts.watchers ? `LOBBY.spectators = () => [${opts.spectator ? "{ id: 'pid-red', name: 'Karim', mode: 'spectate', table: 'ABCD' }," : ''}{ id: 'pid-w1', name: 'Lapen', mode: 'spectate', table: 'ABCD' }, { id: 'pid-w2', name: 'Fadi', mode: 'spectate', table: 'ABCD' }].slice(0, ${opts.watchers + (opts.spectator ? 1 : 0)});` : ''}
  enterGame(s); ui.diceRevealing = false; render();
  return 'ok';
})()`;
const VOICE = (n) => `(() => {
  LIVE.cfg = { enabled: true }; window.LivekitClient = window.LivekitClient || { Track: { Source: { Microphone: 'microphone', Camera: 'camera' } } };
  const camTrack = (hue) => ({ attach: (v) => { v.srcObject = window._mkStream(hue); return v; } });
  const mk = (id, name, mic, cam, lvl, hue) => ({ identity: id, name, audioLevel: lvl, getTrackPublication: (src) => (src === 'microphone' ? (mic === null ? null : { isMuted: !mic, track: {} }) : (cam ? { isMuted: false, track: camTrack(hue) } : null)), audioTrackPublications: new Map(), publishData: () => Promise.resolve() });
  const parts = new Map();
  const ids = state.players.map((p) => 'pid-' + p.color).filter((x) => x !== 'pid-red').concat(['pid-w1', 'pid-w2']);
  ids.forEach((id, i) => parts.set(id, mk(id, id.slice(4), true, i % 3 !== 1, i === 0 ? 0.5 : 0, 40 + i * 50)));
  LIVE.room = { localParticipant: mk('pid-red', 'Karim', true, true, 0, 200), remoteParticipants: parts, options: {}, startAudio: () => Promise.resolve(), disconnect: () => { } };
  LIVE.roomName = voiceWanted(); LIVE.mic = true; LIVE.cam = true; document.body.classList.add('vlive'); voiceRefresh(); renderWatchRail && renderWatchRail(); return 'v';
})()`;

// scenarios: [name, setup opts, actions (string evaluated via _ev), extra wait]
const S = [
  ['main4', { n: 4 }, ''],
  ['main4v', { n: 4, voice: 1 }, ''],
  ['main4vw', { n: 4, voice: 1, watchers: 2 }, ''],
  ['main6v', { n: 6, voice: 1 }, ''],
  ['main6vw', { n: 6, voice: 1, watchers: 2 }, ''],
  ['spec4vw', { n: 4, voice: 1, watchers: 2, spectator: 1 }, ''],
  ['radial4v', { n: 4, voice: 1, watchers: 2 }, 'window.CATAN.openRadial()'],
  ['build4v', { n: 4, voice: 1, watchers: 2 }, 'openBuildMenu()'],
  ['trade4v', { n: 4, voice: 1, watchers: 2 }, 'openTrade()'],
  ['dev4v', { n: 4, voice: 1, watchers: 2 }, 'openDev()'],
  ['dice4v', { n: 4, voice: 1, watchers: 2 }, 'openDiceStats()'],
  ['settings4v', { n: 4, voice: 1, watchers: 2 }, 'openSettings()'],
  ['emo4v', { n: 4, voice: 1, watchers: 2 }, "openTray('emo')"],
  ['txt4v', { n: 4, voice: 1, watchers: 2 }, "openTray('txt')"],
  ['hist4v', { n: 4, voice: 1, watchers: 2 }, "logMsg({ color: 'blue', type: 'text', text: 'yalla habibi' }); showMsgHistory('blue')"],
  ['vcard4v', { n: 4, voice: 1, watchers: 2 }, "voiceCard(document.querySelector('.corner.bl .pava'))"],
  ['vask4', { n: 4, watchers: 2 }, 'voiceAsk()'],
  ['robber4v', { n: 4, voice: 1, watchers: 2 }, "state.turnPhase = 'moveRobber'; state.dice = [4, 3]; afterAction(); render()"],
  ['discard4v', { n: 4, voice: 1, watchers: 2 }, "state.turnPhase = 'discard'; state.pendingDiscards = { red: 4, blue: 3 }; state.dice=[3,4]; afterAction(); render()"],
  ['knightq4v', { n: 4, voice: 1, watchers: 2 }, "state.turnPhase = 'roll'; state.hasRolledThisTurn = false; showKnightQuestion()"],
  ['vicintro4v', { n: 4, voice: 1, watchers: 2 }, "state.phase = 'ended'; state.winner = 'blue'; showVictory(false); renderPanels()"],
  ['vicmain4', { n: 4 }, "state.phase = 'ended'; state.winner = 'blue'; showVictory(true); renderPanels()"],
  ['vicmain4v', { n: 4, voice: 1, watchers: 2 }, "state.phase = 'ended'; state.winner = 'blue'; showVictory(true); renderPanels()"],
  ['vicmain6vw', { n: 6, voice: 1, watchers: 2 }, "state.phase = 'ended'; state.winner = 'blue'; showVictory(true); renderPanels()"],
  ['vicspec4vw', { n: 4, voice: 1, watchers: 2, spectator: 1 }, "state.phase = 'ended'; state.winner = 'blue'; showVictory(true); renderPanels()"],
  ['vicdice4v', { n: 4, voice: 1, watchers: 2 }, "state.phase = 'ended'; state.winner = 'blue'; showVictory(true); renderPanels(); openDiceStats('end')"],
  ['countdown4v', { n: 4, voice: 1, watchers: 2 }, 'showCountdown(() => {}, 3)'],
  ['reveal4v', { n: 4, voice: 1, watchers: 2 }, 'showDiceReveal([3, 4])'],
  ['bubble4v', { n: 4, voice: 1, watchers: 2 }, "logMsg({ color: 'blue', type: 'text', text: 'yalla habibi, trade me some wheat please' }); logMsg({ color: 'yellow', type: 'emoji', text: '😂' }); toast('Tap a highlighted spot')"],
  ['main3', { n: 3 }, ''],
  ['main5vw', { n: 5, voice: 1, watchers: 2 }, ''],
  ['long4v', { n: 4, voice: 1, watchers: 2, long: 1 }, ''],
  ['long6v', { n: 6, voice: 1, long: 1 }, ''],
  ['notchL4vw', { n: 4, voice: 1, watchers: 2, notch: 'l' }, ''],
  ['notchR6vw', { n: 6, voice: 1, watchers: 2, notch: 'r' }, ''],
  ['zoom4vw', { n: 4, voice: 1, watchers: 2, zoom: 1 }, ''],
  ['spec6vw', { n: 6, voice: 1, watchers: 2, spectator: 1 }, ''],
  ['specemo4vw', { n: 4, voice: 1, watchers: 2, spectator: 1 }, "openTray('emo')"],
  ['place4v', { n: 4, voice: 1, watchers: 2 }, "window.CATAN.build('placeSettlement')"],
  ['placecf4v', { n: 4, voice: 1, watchers: 2 }, "window.CATAN.build('placeRoad'); const e = Object.keys(state.board.edges || {}).find((k) => C.applyAction(state, { type: 'buildRoad', edge: +k }, 'red').ok) ; ui.confirm = { action: { type: 'buildRoad', edge: +e }, color: 'red' }; render()"],
  ['tradewait4v', { n: 4, voice: 1, watchers: 2 }, "state.pendingTrade = { id: 1, from: 'red', give: { wheat: 1 }, want: { ore: 1 }, acceptedBy: ['blue'], declinedBy: ['green'], counters: { yellow: { give: { wheat: 2 }, want: { ore: 1 } } } }; afterAction(); render()"],
  ['traderesp4v', { n: 4, voice: 1, watchers: 2 }, "state.currentPlayerIndex = state.order.indexOf('blue'); state.pendingTrade = { id: 1, from: 'blue', give: { wheat: 1 }, want: { ore: 1 }, acceptedBy: [], declinedBy: [] }; afterAction(); render()"],
  ['trade6v', { n: 6, voice: 1, watchers: 2 }, 'openTrade()'],
  ['dice6v', { n: 6, voice: 1, watchers: 2 }, 'openDiceStats()'],
  ['vicintro6v', { n: 6, voice: 1, watchers: 2 }, "state.phase = 'ended'; state.winner = 'purple'; showVictory(false); renderPanels()"],
  ['viccup4v', { n: 4, voice: 1, watchers: 2 }, "state.cup = { n: 1, games: 3, hist: [] }; state.phase = 'ended'; state.winner = 'blue'; showVictory(true); renderPanels()"],
  ['viccupfin4v', { n: 4, voice: 1, watchers: 2 }, "state.cup = { n: 3, games: 3, hist: [] }; state.phase = 'ended'; state.winner = 'blue'; showVictory(true); renderPanels()"],
  ['vicboard4v', { n: 4, voice: 1, watchers: 2 }, "state.phase = 'ended'; state.winner = 'blue'; showVictory(true); renderPanels(); const b = [...document.querySelectorAll('#overlay button')].find((x) => /Board/.test(x.textContent)); b && b.click()"],
  ['rematch4v', { n: 4, voice: 1, watchers: 2 }, "state.phase = 'ended'; state.winner = 'blue'; showVictory(true); renderPanels(); const b = [...document.querySelectorAll('#overlay button')].find((x) => /Board/.test(x.textContent)); b && b.click(); try { rmPropose(); } catch (e) { }"],
  ['yop4v', { n: 4, voice: 1, watchers: 2 }, 'openYoP()'],
  ['mono4v', { n: 4, voice: 1, watchers: 2 }, 'openMonopoly()'],
  ['monofly4v', { n: 4, voice: 1, watchers: 2 }, "showMonopolyFly('red', 'wheat', [{ color: 'blue', n: 2 }, { color: 'green', n: 1 }, { color: 'yellow', n: 3 }])"],
  ['poke4v', { n: 4, voice: 1, watchers: 2 }, "showPoke('Kay is waiting for you')"],
  ['emofloat4v', { n: 4, voice: 1, watchers: 2 }, "logMsg({ color: 'blue', type: 'emoji', text: '😂' }); logMsg({ color: 'green', type: 'emoji', text: '🔥' })"],
  ['steal4v', { n: 4, voice: 1, watchers: 2 }, "state.turnPhase = 'steal'; state.stealCandidates = ['blue', 'green']; state.dice=[4,3]; afterAction(); render()"],
  ['luck4v', { n: 4, voice: 1, watchers: 2 }, "openLuck('blue')"],
  ['robbed4v', { n: 4, voice: 1, watchers: 2 }, "openRobberies('blue')"],
];

(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream'] });
  const results = {};
  const jobs = [];
  for (const vk of vpArg) for (const sc of S) if (filt.test(sc[0])) jobs.push([vk, sc]);
  let idx = 0;
  async function worker() {
    while (idx < jobs.length) {
      const [vk, [name, o, act]] = jobs[idx++];
      const [w, h] = VPS[vk];
      const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: false, serviceWorkers: 'block' });
      const p = await ctx.newPage(); await p.route(/supabase\.co|livekit\.cloud|jsdelivr/, (r) => r.abort());
      const errs = []; p.on('pageerror', (e) => errs.push(e.message));
      try {
        await p.goto('http://localhost:8766/_a.html'); await p.waitForTimeout(1200);
        await p.evaluate(() => { window._mkStream = (hue) => { const c = document.createElement('canvas'); c.width = 160; c.height = 120; const g = c.getContext('2d'); g.fillStyle = 'hsl(' + hue + ',60%,45%)'; g.fillRect(0, 0, 160, 120); g.fillStyle = '#f0d0b0'; g.beginPath(); g.ellipse(80, 60, 30, 38, 0, 0, 7); g.fill(); return c.captureStream(2); }; });
        await p.evaluate((src) => CATAN._ev(src), GAME(o.n, o));
        await p.waitForTimeout(2500);
        if (o.voice) { await p.evaluate((src) => CATAN._ev(src), VOICE(o.n)); await p.waitForTimeout(1500); }
        if (o.watchers) await p.evaluate(() => CATAN._ev('renderWatchRail()'));
        if (o.notch) { await p.evaluate((side) => { const d = document.documentElement.style; d.setProperty('--sa-l', side === 'l' ? '59px' : '0px'); d.setProperty('--sa-r', side === 'r' ? '59px' : '0px'); d.setProperty('--sa-b', '21px'); document.body.classList.add('cut-' + side); dispatchEvent(new Event('resize')); }, o.notch); await p.waitForTimeout(600); await p.evaluate(() => CATAN._ev('renderPanels(); renderWatchRail()')); }
        if (o.zoom) { await p.evaluate(() => CATAN._ev('zoomTo(1.8, innerWidth / 2, innerHeight / 2); placeWatchersSoon()')); await p.waitForTimeout(500); }
        await p.evaluate(() => CATAN._ev("hideOverlay(); closeRadial && closeRadial(); coachEnd && coachEnd(false)"));
        await p.waitForTimeout(400);
        if (act) await p.evaluate((src) => CATAN._ev(src), act);
        await p.waitForTimeout(name.startsWith('vicintro') ? 600 : 1400);
        await p.addScriptTag({ content: SCAN });
        const r = await p.evaluate(() => window._scan());
        r.errs = errs;
        results[vk + ':' + name] = r;
        await p.screenshot({ path: path.join(OUT, vk + '_' + name + '.png') });
      } catch (e) { results[vk + ':' + name] = { fail: String(e).slice(0, 300), errs }; }
      await ctx.close();
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  fs.writeFileSync(path.join(OUT, 'results-' + vpArg.join('_') + '.json'), JSON.stringify(results, null, 1));
  await b.close();
  console.log('done', Object.keys(results).length);
})();
