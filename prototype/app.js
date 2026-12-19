/* Catan prototype — landscape "classic look" skin.
   Rules come entirely from the tested engine (window.Catan). This file is
   rendering + input only. The tile/token/port art below is original SVG drawn
   to evoke the classic board; exact ripped assets swap in during final polish. */
(function () {
  'use strict';
  const C = window.Catan;
  // Phoenicia look (test switch, index.html sets window.CATAN_PHX from this phone's setting): the rebrand's art, sounds
  // and words in place of the classic ones. Off for everyone but the test logins who turn it on in their Profile.
  const PHX = !!window.CATAN_PHX;
  const HUDP = PHX ? 'phx/hud/' : 'assets/hud/', AUDP = PHX ? 'phx/audio/' : 'assets/audio/';
  // Phoenicia words: the classic game's own terms are swapped on screen, in text only (never attributes, ids or friends'
  // chat). The game state and its shared log keep the classic words, so a classic phone at the same table sees no change.
  const PHX_WORDS = [
    [/\bLargest Army\b/gi, 'Greatest Fleet'], [/\bYear of Plenty\b/g, 'Full Harbour'], [/\bRoad Building\b/g, 'Road Builders'],
    [/\bMonopoly\b/g, 'Tyrian Purple'], [/\bmonopolised\b/g, 'played Tyrian Purple:'], [/\bVictory Point card/g, 'Temple of Melqart card'],
    [/\b[Kk]nights\b/g, 'Marines'], [/\b[Kk]night\b/g, 'Marine'], [/\b[Rr]obbers\b/g, 'Raiders'], [/\b[Rr]obber\b/g, 'Raider'],
    [/\bCATAN\b/g, 'PHOENICIA'], [/\bCatan\b/g, 'Phoenicia'],
  ];
  const PHX_HIT = /robber|knight|army|plenty|road building|monopol|victory point|catan/i;
  // .dwas: the "was Knight" hint keeps the old name; the rest are friends' own words (chat bubbles, message history, the
  // lobby chat and its preview) and player names
  const PHX_SKIP = '.dwas, .bcbubble, #bctoast, #msghist, .lvpeek, .lvmsgs, .lvchat, .lvmsg, .pname, .bcname, .anm, textarea, input, script, style';
  function phxWords(t) { for (const [re, to] of PHX_WORDS) t = t.replace(re, to); return t; }
  function phxNode(n) {
    if (n.nodeType === 3) {
      const d = n.data; if (!PHX_HIT.test(d)) return;
      const pe = n.parentElement; if (pe && pe.closest(PHX_SKIP)) return;
      const t = phxWords(d); if (t !== d) n.data = t;
    } else if (n.nodeType === 1 && PHX_HIT.test(n.textContent || '')) {
      const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let x;
      while ((x = w.nextNode())) phxNode(x);
    }
  }
  if (PHX) {
    document.title = 'Phoenicia';
    phxNode(document.body);
    new MutationObserver((recs) => { for (const r of recs) { if (r.type === 'characterData') phxNode(r.target); else r.addedNodes.forEach(phxNode); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  const APP_VERSION = 'v277';   // shown in the corner so you can confirm the live build (bump with the SW version)
  let ARCHIVE = null;   // { at } while a past game (Stats → Recent games) is on screen: read-only, nothing is written
  const RES = ['brick', 'wood', 'sheep', 'wheat', 'ore'];
  const ICON = { brick: '🧱', wood: '🪵', sheep: '🐑', wheat: '🌾', ore: '🪨' };
  const PCOLOR = { red: '#cf3b34', blue: '#2f6bd6', green: '#3da34d', yellow: '#e8c41f', purple: '#8e4cc9', black: '#3a3a40' };   // purple + black: seats 5 and 6
  // Document-canvas backgrounds per screen. iOS standalone paints the safe-area strip
  // (below the home indicator) with the <body> bg, which no fixed element can cover —
  // so we switch body bg to match: dark wood on menus, deep sea in-game.
  const MENU_BG = '', GAME_BG = PHX ? '#0b1a36' : '#0c3d68';   // '' = revert to the CSS wood-texture page canvas
  // per-device preferences (each player's own phone) — persisted in localStorage. The
  // effects of these are wired up per-setting; here we just store + expose them.
  const SETTINGS = (() => {
    const def = { music: true, sfx: true, walkie: true, anim: 'medium', autozoom: true, seen: [] };   // seen: one-time "what's new" cards already shown
    try { return Object.assign(def, JSON.parse(localStorage.getItem('catan-settings') || '{}')); } catch (_) { return def; }
  })();
  let settingsPush = null;
  function saveSettings() {
    try { localStorage.setItem('catan-settings', JSON.stringify(SETTINGS)); } catch (_) {}   // instant local cache
    // settings follow the LOGIN (like quick messages) — push to the profile, debounced
    if (AUTH && AUTH.me) {
      clearTimeout(settingsPush);
      settingsPush = setTimeout(() => {
        const out = { music: SETTINGS.music, sfx: SETTINGS.sfx, walkie: SETTINGS.walkie, voice: SETTINGS.voice || null, anim: SETTINGS.anim, autozoom: SETTINGS.autozoom, seen: SETTINGS.seen || [] };
        // your own chat emojis ride along only if you changed them, and only while the whole thing fits the
        // server's 500-character limit (otherwise they stay on this device rather than break the sync)
        if (SETTINGS.emojis && JSON.stringify(Object.assign({ emojis: SETTINGS.emojis }, out)).length <= 490) out.emojis = SETTINGS.emojis;
        else if (!SETTINGS.emojis) out.emojis = null;
        AUTH.setSettings(out);
      }, 600);
    }
  }
  // profile settings arriving at login/resume override the device cache
  function applyProfileSettings(s) {
    if (!s || typeof s !== 'object') return;
    ['music', 'sfx', 'walkie', 'anim', 'autozoom'].forEach((k) => { if (s[k] !== undefined) SETTINGS[k] = s[k]; });
    if (s.voice === null || ['audio', 'video', 'listen'].indexOf(s.voice) >= 0) SETTINGS.voice = s.voice || undefined;   // your remembered call choice
    if (s.emojis === null || typeof s.emojis === 'string') SETTINGS.emojis = s.emojis;   // your chat tray's emojis (null = the group's set)
    if (Array.isArray(s.seen)) SETTINGS.seen = Array.from(new Set((SETTINGS.seen || []).concat(s.seen)));   // seen on any device counts
    try { localStorage.setItem('catan-settings', JSON.stringify(SETTINGS)); } catch (_) {}
  }
  // Animation speed setting -> a time multiplier applied to JS-timed animations.
  function aScale() { return SETTINGS.anim === 'slow' ? 1.5 : (SETTINGS.anim === 'fast' ? 0.6 : 1); }
  function aDur(ms) { return Math.round(ms * aScale()); }
  const PSTROKE = { red: '#7d1f1b', blue: '#17376f', green: '#1f6b2c', yellow: '#9a7d0c', purple: '#4a1f75', black: '#0d0d10' };
  const PINK = { red: '#fff', blue: '#fff', green: '#fff', yellow: '#23303c', purple: '#fff', black: '#fff' };
  const HOUSE = { red: 'Tyre', blue: 'Sidon', green: 'Byblos', yellow: 'Arwad', purple: 'Tylos', black: 'Carthage' };   // Phoenicia: a House per colour
  const crestSrc = (c) => 'phx/crests/' + String(HOUSE[c] || '').toLowerCase() + '.png';
  // Phoenicia portraits: 60 faces (design/rebrand/portraits), chosen in Profile. Ancient grouped by House with the peoples
  // it traded with (any face sits in any House: only the ring and crest follow your House), Today grouped by region.
  const PORTRAITS_ANCIENT = [
    ['Tylos', 'with Babylon and Arabia', [['A1', 'Pearl diver', 'Tylos'], ['A2', 'Pearl merchant', 'Tylos'], ['A16', 'Astronomer', 'Babylon'], ['A13', 'Incense trader', 'Saba'], ['A24', 'Caravan chief', 'Qedar']]],
    ['Tyre', 'with Damascus and Tartessos', [['A3', 'Dye master', 'Tyre'], ['A4', 'Sailor', 'Tyre'], ['A18', 'Horse trader', 'Damascus'], ['A20', 'Silver miner', 'Tartessos']]],
    ['Sidon', 'with Cyprus', [['A5', 'Glassmaker', 'Sidon'], ['A6', 'Harbour master', 'Sidon'], ['A17', 'Potter', 'Cyprus']]],
    ['Byblos', 'with Egypt and Kush', [['A7', 'Scribe', 'Byblos'], ['A8', 'Shipwright', 'Byblos'], ['A15', 'Healer', 'Egypt'], ['A14', 'Gold trader', 'Kush']]],
    ['Arwad', 'with Assyria', [['A9', 'Captain', 'Arwad'], ['A10', 'Navigator', 'Arwad'], ['A22', 'Envoy', 'Assyria']]],
    ['Carthage', 'with Libya, the Sahara and Sardinia', [['A11', 'Queen', 'Carthage'], ['A12', 'Trader', 'Carthage'], ['A19', 'Elder', 'Libya'], ['A21', 'Oasis trader', 'the Garamantes'], ['A23', 'Weaver', 'Sardinia']]],
  ];
  const PORTRAITS_TODAY = [
    ['Levant', [['M1', 'Beirut'], ['M2', 'Byblos'], ['M21', 'Mount Lebanon'], ['M22', 'Lebanon'], ['M27', 'Bourj Hammoud'], ['M24', 'Damascus'], ['M10', 'Aleppo'], ['M23', 'Palestine'], ['M9', 'Amman'], ['M28', 'Jordan']]],
    ['Gulf and Arabia', [['M13', 'Riyadh'], ['M14', 'Diriyah'], ['M15', 'Jeddah'], ['M5', 'Manama'], ['M6', 'The Gulf'], ['M16', 'Emirates'], ['M20', 'Kuwait'], ['M17', 'Muscat'], ['M18', "Sana'a"], ['M19', 'Hadramawt']]],
    ['Iraq and Kurdistan', [['M25', 'Iraq'], ['M11', 'Baghdad'], ['M26', 'Kurdistan']]],
    ['Nile', [['M3', 'Cairo'], ['M4', 'Cairo'], ['M30', 'Alexandria'], ['M29', 'Upper Egypt'], ['M32', 'Aswan'], ['M31', 'Khartoum'], ['M8', 'Sudan']]],
    ['Maghreb', [['M7', 'Morocco'], ['M33', 'Fes'], ['M34', 'Atlas'], ['M35', 'Algiers'], ['M12', 'Tunis'], ['M36', 'Sahara']]],
  ];
  const PORTRAIT_INFO = {};   // code -> how the Profile describes it
  PORTRAITS_ANCIENT.forEach(([, , ppl]) => ppl.forEach(([c, role, place]) => { PORTRAIT_INFO[c] = `The ${role.toLowerCase()} of ${place}`; }));
  PORTRAITS_TODAY.forEach(([, ppl]) => ppl.forEach(([c, place]) => { PORTRAIT_INFO[c] = `From ${place}`; }));
  const PORTRAIT_CODES = Object.keys(PORTRAIT_INFO);
  const portraitSrc = (c) => 'phx/portraits/' + c + '.webp';
  const portraitCode = (a) => { const m = /^phx\/portraits\/([AM]\d{1,2})\.webp$/.exec(a || ''); return m && PORTRAIT_INFO[m[1]] ? m[1] : null; };
  // the computer players' faces (Phoenicia): drawn from the 60, never two alike at a table, never yours, never a default face
  const PHX_BOT_POOL = PORTRAIT_CODES.slice();   // shuffled once per launch
  for (let i = PHX_BOT_POOL.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [PHX_BOT_POOL[i], PHX_BOT_POOL[j]] = [PHX_BOT_POOL[j], PHX_BOT_POOL[i]]; }
  function botFace(i) {
    if (!PHX) return (ASSETS.avatars && ASSETS.avatars[i + 1]) || null;
    const skip = new Set((ASSETS.avatars || []).map(portraitCode)); skip.add(portraitCode(AUTH && AUTH.me && AUTH.me.avatar));
    return portraitSrc(PHX_BOT_POOL.filter((c) => !skip.has(c))[i]);
  }
  function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }

  // ---- sound (Web Audio: overlapping SFX + iOS unlock-on-first-tap) ----------
  const SFX = {
    roll: AUDP + 'dice_finished.mp3', road: AUDP + 'road.mp3',
    settlement: AUDP + 'village.mp3', city: AUDP + 'city.mp3',
    robber: AUDP + 'robber.mp3', trade: AUDP + 'trade.mp3',
    buy: AUDP + 'button_down.mp3', click: AUDP + 'button_up.mp3',
    win: AUDP + 'fanfare.mp3', knight: AUDP + 'knight.mp3', whoosh: AUDP + 'whoosh.mp3',
    res_brick: AUDP + 'res_brick.mp3', res_wood: AUDP + 'res_lumber.mp3',
    res_sheep: AUDP + 'res_wool.mp3', res_wheat: AUDP + 'res_grain.mp3',
    res_ore: AUDP + 'res_ore.mp3',
    ...(PHX ? { first: AUDP + 'first.mp3' } : {}),   // Phoenicia: its own short fanfare for who goes first
  };
  const FIRST_SND = PHX ? 'first' : 'win';
  // iOS can leave the one AudioContext dead until the app is relaunched: 'interrupted' after a call,
  // Siri, another app's audio or a lock (never 'suspended', so a plain resume check misses it), or
  // 'running' but silent after a mic recording / headphone switch. So: resume anything not running,
  // and REBUILD the context (inside a tap) when it won't run, after waking, and after a voice note.
  // Decoded buffers aren't tied to a context, so a rebuild is cheap.
  let actx = null, audioStale = false, audioRebuiltAt = 0, audioRebuilds = 0; const sndBuf = {}, sndLoading = {};
  function loadSfx() {   // (re)tries any sound that hasn't loaded — a flaky first fetch no longer mutes it for good
    for (const name in SFX) {
      if (sndBuf[name] || sndLoading[name]) continue;
      sndLoading[name] = true;
      fetch(SFX[name]).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then((b) => actx.decodeAudioData(b)).then((buf) => { sndBuf[name] = buf; })
        .catch(() => {}).finally(() => { delete sndLoading[name]; });
    }
  }
  function initAudio() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (actx) { try { actx.close(); } catch (_) { } audioRebuilds++; }
    actx = new AC(); audioStale = false; audioRebuiltAt = Date.now();
    if (actx.state !== 'running') actx.resume().catch(() => { });
    loadSfx();
    voiceOnCtx();   // live voices ride this context too
  }
  function audioHealthy() { return actx && !audioStale && actx.state === 'running'; }
  // iOS 17+: once a page opens the mic, the iPhone plays its sound through the quiet earpiece (and often
  // suspends Web Audio) until told otherwise. So: switch the audio session to record just before the mic
  // opens, and back to plain playback (loudspeaker) when it closes. Tested on an iPhone (iOS 26) on
  // walkie-test.html: without this, sound after the mic was faint from the earpiece; with it, loud. The mic
  // is refused while the session is 'playback', so every getUserMedia must call micSessionOn first.
  const HAS_AUDIO_SESSION = !!(navigator.audioSession && 'type' in navigator.audioSession);
  function micSessionOn() { if (HAS_AUDIO_SESSION) { try { navigator.audioSession.type = 'play-and-record'; } catch (_) { } } }
  function micSessionOff() {
    if (HAS_AUDIO_SESSION) { try { navigator.audioSession.type = 'playback'; } catch (_) { } }
    else audioStale = true;   // older iOS: rebuild the SFX context on the next tap
  }
  // iOS quirk: the RINGER/SILENT switch mutes Web Audio (our sound effects) but NOT <audio>
  // elements (our music). Holding the session open with a silent looping <audio> promotes the
  // page to "playback" audio, so SFX play through the mute switch — same as the music does.
  let sessionEl = null;
  function silentWavURI() {
    const rate = 8000, n = rate / 2;   // 0.5s of silence
    const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true);
    v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    w(36, 'data'); v.setUint32(40, n * 2, true);
    let b = ''; const u8 = new Uint8Array(buf); for (let i = 0; i < u8.length; i++) b += String.fromCharCode(u8[i]);
    return 'data:audio/wav;base64,' + btoa(b);
  }
  function keepAudioSession() {
    if (!SETTINGS.sfx && !SETTINGS.walkie) { if (sessionEl && !sessionEl.paused) { try { sessionEl.pause(); } catch (_) { } } return; }
    if (!sessionEl) { sessionEl = new Audio(silentWavURI()); sessionEl.loop = true; sessionEl.volume = 0.01; }
    if (sessionEl.paused) sessionEl.play().catch(() => { });   // lands inside the tap gesture; retried on the next tap
  }
  function unlockAudio() {   // runs on every tap: the only moment iOS lets us start/rebuild audio
    const micOnActx = typeof WT !== 'undefined' && WT.live && !WT.ownCtx;   // the walkie is recording through actx: don't rebuild it mid-talk
    if (!audioHealthy() && !micOnActx && Date.now() - audioRebuiltAt > 1000) initAudio();   // throttled: one tap fires 3 events
    else if (actx) loadSfx();
    keepAudioSession(); startMusic();
    if (typeof wtFlushPending === 'function' && Object.keys(WT.rx).length) setTimeout(wtFlushPending, 60);
  }
  // back from the background: try a gesture-free resume now (covers an ended interruption) and
  // rebuild on the next tap in case the context came back silently broken
  function onAudioWake() { if (document.hidden || !actx) return; audioStale = true; actx.resume().catch(() => { }); }
  document.addEventListener('visibilitychange', onAudioWake);
  window.addEventListener('pageshow', onAudioWake);
  function playSound(name, vol) {
    if (!SETTINGS.sfx) return;            // Sound effects setting (music is separate)
    if (!actx || !sndBuf[name]) return;
    try {
      const s = actx.createBufferSource(); s.buffer = sndBuf[name];
      const g = actx.createGain(); g.gain.value = vol == null ? 0.6 : vol;
      s.connect(g); g.connect(actx.destination); s.start(0);
    } catch (e) { /* ignore */ }
  }
  function soundForAction(action) {
    switch (action.type) {
      case 'buildRoad': playSound('road'); break;
      case 'buildSettlement': playSound('settlement'); break;
      case 'buildCity': playSound('city'); break;
      case 'moveRobber': playSound('robber'); break;
      case 'bankTrade': case 'bankExchange': playSound('trade'); break;
      case 'buyDevCard': playSound('buy'); break;
    }
  }
  // create + unlock the audio on the first user interaction (required by iOS)
  ['pointerdown', 'touchstart', 'click'].forEach((ev) =>
    window.addEventListener(ev, unlockAudio, { once: false, passive: true }));
  // small UI click on any button/menu control (matches the original sfx_button_up).
  // pointerdown only, so one tap = one click; board hit-targets aren't buttons, so
  // placements keep their own build sounds without an extra click.
  document.addEventListener('pointerdown', (e) => {
    const t = e.target;
    if (t && t.closest && t.closest('button, .dcard, .radbtn, .seg, [onclick]')) { unlockAudio(); playSound('click', 0.5); }
  }, { passive: true });

  // ---- background music: the three in-game tracks looped as a playlist (iOS + Android) ----
  // mp3 (not the source .ogg) so it plays on iOS too. Browsers won't autoplay audio, so the
  // first play() must land inside a user gesture — unlockAudio (any tap) drives that.
  const MUSIC = PHX ? ['ingame_01', 'ingame_02', 'ingame_03', 'ingame_04', 'ingame_05', 'ingame_06'] : ['ingame_01', 'ingame_02', 'ingame_03'];   // Phoenicia: the six generated candidates, until Karim picks
  let musicEl = null, musicIdx = 0;
  function inGame() { const t = $('title'); return !!t && t.classList.contains('hidden'); }
  function ensureMusicEl() {
    if (musicEl) return musicEl;
    musicEl = new Audio();
    musicEl.id = 'bgmusic'; musicEl.volume = 0.2;
    musicEl.addEventListener('ended', () => {                 // next track, looping 01->02->03->01
      musicIdx = (musicIdx + 1) % MUSIC.length;
      musicEl.src = `${AUDP}${MUSIC[musicIdx]}.mp3`;
      musicEl.play().catch(() => {});
    });
    document.body.appendChild(musicEl);                       // (no `controls` -> renders nothing)
    return musicEl;
  }
  function startMusic() {
    if (!SETTINGS.music || !inGame()) return;
    const el = ensureMusicEl();
    if (!el.getAttribute('src')) el.src = `${AUDP}${MUSIC[musicIdx]}.mp3`;
    if (el.paused) el.play().catch(() => {});                 // succeeds within a gesture; retried on the next tap otherwise
  }
  function stopMusic() { if (musicEl) { try { musicEl.pause(); } catch (_) {} } }
  function musicSkip(dir) {                                   // ‹ › track navigation in the settings menu
    const el = ensureMusicEl();
    musicIdx = (musicIdx + dir + MUSIC.length) % MUSIC.length;
    el.src = `${AUDP}${MUSIC[musicIdx]}.mp3`;
    if (SETTINGS.music) el.play().catch(() => {});
    if (!$('overlay').classList.contains('hidden')) openSettings();   // refresh the track number
  }

  // Translucent placement-ghost markers (match the original game's look).
  const GHOST = { settlement: HUDP + 'candidate-settlement.png', city: HUDP + 'candidate-city.png', road: HUDP + 'candidate-road.png' };

  // The sea is the real water-hex tile replicated across the whole background:
  // every hex from just outside the island (cube distance 3) out to WATER_MAXR.
  // Same geometry as the engine (cx=1.5q, cy=√3·(r+q/2), flat-top corners at 60°·i)
  // so the grid tiles seamlessly against the land hexes.
  const HEX_PTS = [];
  for (let i = 0; i < 6; i++) { const a = (Math.PI / 180) * (60 * i); HEX_PTS.push([Math.cos(a), Math.sin(a)]); }
  // Fill a RECTANGLE of water hexes (not a hexagon) so the whole viewport — including
  // its corners and anywhere you can pan to — is real ocean hexes, never a blue gap.
  // X is the wide axis (landscape); bounds cover the 1x view plus the pan overscroll.
  // The #board layers are 2x the viewport, so the viewBox is 2x too (VB_HALF below);
  // the water rect must reach the viewBox corners (±VB_HALF) plus the wide letterbox,
  // or a drag would expose the deep-ocean backdrop instead of hexes.
  // v-NEXT: the 5-6 player island is bigger (30 hexes), so its viewBox is wider (tiles ~17% smaller on screen) and
  // the sea reaches further. Both follow the board in play (boardSVG sets VB_HALF; waterHexes() per board size).
  const VB_SMALL = 12.4, VB_BIG = 15.0;
  let VB_HALF = VB_SMALL;         // viewBox half-size (keep in sync with boardSVG + #board CSS 2x)
  let boardCx = 0, boardCy = 0;   // island/viewBox centre, set in boardSVG, used by zClamp
  let boardHalfW = 4, boardHalfH = 4;   // island half-extent (board units, from vertices) — pan clamp
  const waterMemo = {};
  function waterHexes(board) {
    const big = !!(board && board.hexes.length > 19), k = big ? 'big' : 'small';
    if (waterMemo[k]) return waterMemo[k];
    const WATER_X = big ? 32 : 26, WATER_Y = big ? 17 : 13;   // the big island sits half a hex high: 17 keeps the sea past the top edge
    const island = new Set(board ? board.hexes.map((h) => h.q + ',' + h.r) : []);
    const out = [];
    for (let q = -21; q <= 21; q++) for (let r = -21; r <= 21; r++) {
      const s = -q - r;
      if (board ? island.has(q + ',' + r) : Math.max(Math.abs(q), Math.abs(r), Math.abs(s)) < 3) continue;   // skip the island region
      const cx = 1.5 * q, cy = Math.sqrt(3) * (r + q / 2);
      if (Math.abs(cx) > WATER_X || Math.abs(cy) > WATER_Y) continue;        // rectangular sea
      out.push({ cx, cy, pts: HEX_PTS.map(([dx, dy]) => [cx + dx, cy + dy]) });
    }
    return (waterMemo[k] = out);
  }

  let state = null;
  let ui = { mode: 'idle', pending: null };
  // seat metadata for the current online game ([{color,name,avatar,...}]); null offline.
  // Lets the board/corners use each player's uploaded photo, falling back to the seat asset.
  let gameSeats = null;
  const seatAvOk = new Set();   // avatars already checked by safeImg (a photo is ~90 KB: check each one once)
  function seatAvatarSrc(player, i) {
    const s = gameSeats && player && gameSeats.find((g) => g.color === player.color), a = s && s.avatar;
    const ok = !!a && (seatAvOk.has(a) || (!!safeImg(a) && !!seatAvOk.add(a)));
    return (ok && a) || (ASSETS.avatars && ASSETS.avatars[i]) || '';
  }
  let animateDice = false;   // set true on a roll, consumed by dice()
  let justPlaced = null;     // {kind:'v'|'e', id} of the most recent placement, for pop-in
  const $ = (id) => document.getElementById(id);
  const vX = (id) => state.board.vertices[id].x;
  const vY = (id) => state.board.vertices[id].y;

  function activeColor() {
    if (!state) return null;
    if (state.phase === 'setup') return state.order[state.setupOrder[state.setupIndex]];
    return C.currentColor(state);
  }
  function activePlayer() { return state.players.find((p) => p.color === activeColor()); }

  // ---- legality mirrors (for highlighting only) ----------------------------
  function vertexFree(v) {
    if (state.settlements[v]) return false;
    return state.board.vertices[v].neighbors.every((n) => !state.settlements[n]);
  }
  function touchesOwnRoad(v, color) { return state.board.vertices[v].edges.some((e) => state.roads[e] === color); }
  function legalSettlementVertices(color) {
    if (state.phase === 'setup') return state.board.vertices.filter((vt) => vertexFree(vt.id)).map((vt) => vt.id);
    return state.board.vertices.filter((vt) => vertexFree(vt.id) && touchesOwnRoad(vt.id, color)).map((vt) => vt.id);
  }
  function legalCityVertices(color) {
    return Object.entries(state.settlements).filter(([, b]) => b.owner === color && b.type === 'settlement').map(([id]) => Number(id));
  }
  function roadConnects(edge, color) {
    const [a, b] = state.board.edges[edge].v;
    for (const v of [a, b]) {
      const bld = state.settlements[v];
      if (bld && bld.owner === color) return true;
      if (!(bld && bld.owner !== color) && touchesOwnRoad(v, color)) return true;
    }
    return false;
  }
  function legalRoadEdges(color) {
    if (state.phase === 'setup') {
      return state.board.edges.filter((e) => state.roads[e.id] == null && state.setupLastVertex != null && e.v.includes(state.setupLastVertex)).map((e) => e.id);
    }
    return state.board.edges.filter((e) => state.roads[e.id] == null && roadConnects(e.id, color)).map((e) => e.id);
  }
  function ownsPort(color, port) {
    return Object.entries(state.settlements).some(([id, b]) => b.owner === color && state.board.vertices[Number(id)].port === port);
  }
  function bankRatio(color, give) { if (ownsPort(color, give)) return 2; if (ownsPort(color, '3:1')) return 3; return 4; }

  // ---- dispatch ------------------------------------------------------------
  // auto: the app made this move for the player, not their own choice ('roll' | 'steal' | 'decline'), for the move log
  function dispatch(action, byColor, auto, guard) {
    if (APPGATE.outdated && online && !PRACTICE.on && !ARCHIVE) { APPGATE.show(); toast('Update the app to keep playing'); return false; }
    const actor = byColor || activeColor();   // capture NOW — actions like endTurn change who's active
    const r = C.applyAction(state, action, actor);
    if (!r.ok) { toast(r.error); return false; }
    soundForAction(action);
    if (action.type === 'buildSettlement' || action.type === 'buildCity') {
      justPlaced = { kind: 'v', id: action.vertex };
      // the 2nd setup settlement grants one card per adjacent producing terrain — fly them in while zoomed
      let grant = null;
      if (state.phase === 'setup') {
        const b = state.players.find((p) => p.color === actor).resources, af = r.state.players.find((p) => p.color === actor).resources;
        if (RES.some((x) => (af[x] || 0) > (b[x] || 0))) {
          const items = (state.board.vertices[action.vertex].hexes || []).map((hid) => state.board.hexes[hid]).filter((hx) => hx && RES.includes(hx.terrain)).map((hx) => ({ hx, resource: hx.terrain }));
          grant = { color: actor, items };
          items.forEach((it) => lagIn(actor, it.resource, 1));   // hold each resource; the grant cards tick them up as they land
        }
      }
      cinematicPlace('v', action.vertex, true, grant);
    }
    else if (action.type === 'buildRoad') { justPlaced = { kind: 'e', id: action.edge }; cinematicPlace('e', action.edge, true); }
    // detect what was stolen (which of the victim's resources dropped) for the fly
    let steal = null;
    if (action.type === 'steal') {
      const before = state.players.find((p) => p.color === action.victim).resources;
      const after = r.state.players.find((p) => p.color === action.victim).resources;
      const res = RES.find((x) => after[x] < before[x]);
      if (res) steal = { res, victim: action.victim, thief: actor };
    }
    let trade = null;
    if (action.type === 'confirmTrade' && state.pendingTrade) {
      const pt = state.pendingTrade, terms = (pt.counters && pt.counters[action.with]) || pt;   // a counter trades on its own terms
      trade = { a: pt.from, b: action.with, give: terms.give, want: terms.want };
    }
    let mono = null;
    if (action.type === 'playMonopoly') {   // capture who's losing how many BEFORE the swap
      const from = state.players.filter((p) => p.color !== actor)
        .map((p) => ({ color: p.color, n: p.resources[action.resource] || 0 }));
      mono = { res: action.resource, to: actor, from };
    }
    const yop = action.type === 'playYearOfPlenty' ? { to: actor, resources: (action.resources || []) } : null;
    const fromRobber = state.robberHex;
    const preState = state;
    state = r.state;
    tcStamp(state);   // the shared turn clock moves with the move
    announceFromLog(preState.log, state.log);   // dev-card buys/plays -> top announcement (also runs for observers below)
    announceMilestones(preState, state);        // longest road / largest army changing hands
    noteMoments(preState, state);               // reactable moments + suggested reaction chip
    narrate(preState, state);                   // occasional commentary line in the banner feed
    // a bought dev card: the buyer is told WHAT they drew; everyone else just sees it fly in face-down
    const bought = action.type === 'buyDevCard'
      ? { buyer: actor, card: (state.players.find((p) => p.color === actor).newDevCards.slice(-1)[0]) } : null;
    // fly the thief across — unless I dragged it there myself (the drag was the motion)
    const robberMoved = state.robberHex !== fromRobber && !skipRobberFly;
    if (robberMoved) ui.robberFlying = true;
    // queue the server sync BEFORE afterAction — afterAction can chain a follow-up action
    // (e.g. the auto-steal after the robber moves), and the syncs must persist in that order.
    if (online && !PRACTICE.on) NET.syncAction(action, actor, auto, guard);
    // hold card counts behind the transfer flies so the numbers tick with the animation, not before it
    if (steal) { lagOut(steal.victim, steal.res, 1); lagIn(steal.thief, steal.res, 1); }
    if (trade) lagTrade(trade.a, trade.b, trade.give, trade.want);
    if (mono) monoCamHome();
    if (mono) { const tot = mono.from.reduce((a, f) => a + f.n, 0); mono.from.forEach((f) => lagOut(f.color, mono.res, f.n)); lagIn(mono.to, mono.res, tot); }
    if (yop) yop.resources.forEach((r) => lagIn(yop.to, r, 1));
    afterAction(); render();
    if (robberMoved) showRobberFly(fromRobber, state.robberHex);
    if (steal) showStealFly(steal.victim, steal.thief, steal.res, true);   // I'm the thief -> see the card face-up
    if (trade) showTradeFly(trade.a, trade.b, trade.give, trade.want);   // bank fly fires once from tradeBank()
    if (mono) showMonopolyFly(mono.to, mono.res, mono.from);   // monopolised cards fly in, face-up
    if (yop) showYoPFly(yop.to, yop.resources);                // year-of-plenty cards fly in, face-down
    if (bought && state.phase !== 'ended') { if (!online || actor === myColor) showDevBought(bought.card); else showDevBuyFly(bought.buyer); }   // a winning VP card: the results screen shows instead
    return true;
  }
  // is it this device's turn to act? (always true in pass-and-play)
  function isMyTurn() { return !online || (myColor && activeColor() === myColor); }
  function afterAction() {
    if (ui.spinning && !isFreshStart(state)) ui.spinning = false;   // setup is under way: any intro this phone missed is over
    ui.mode = 'idle';
    // my lobby status follows the game: on the results screen I'm "just finished", not "playing"
    if (online && NET.started && myColor) {
      const want = state.phase === 'ended' ? 'results' : 'playing';
      if ((LOBBY.mode === 'playing' || LOBBY.mode === 'results') && LOBBY.mode !== want) { LOBBY.mode = want; LOBBY.track(); }
    }
    if (state.phase === 'ended') { recordResult(); render(); if (victoryShownFor !== gameKey()) { if (!endView) showVictory(); } else refreshRematch(); return; }
    if (ui.spinning) return;   // who-goes-first spinner playing — don't render over it / prompt yet
    // Hold off on prompts while an animation plays: the dice reveal, or one player's
    // discard fly. Each animation's end re-runs afterAction to advance the sequence —
    // so the 7 reveal finishes before discards, and discards happen one at a time.
    if (ui.diceRevealing || ui.discardAnimating || ui.robberFlying) { render(); return; }
    // discards are over -> drop the "X is discarding" status on every screen (roller + watchers),
    // otherwise it covers the board and nobody can move the robber.
    // only auto-close the "X is discarding…" status itself (#dwait) — a compose box that was
    // left open through the discards must not be swept away with it
    if (ui.discardWait && state.turnPhase !== 'discard') { ui.discardWait = false; if ($('dwait')) hideOverlay(); }
    // discards happen sequentially in turn order; promptDiscards picks who's up
    if (state.turnPhase === 'discard') { promptDiscards(); return; }
    if (!isMyTurn()) { render(); maybeNews(); return; }   // online: spectating another player's turn
    // start of turn: if you hold a playable Knight you may play it BEFORE rolling, so ask;
    // otherwise the dice roll automatically (no manual roll).
    if (state.phase === 'play' && state.turnPhase === 'roll') {
      const me = activePlayer();
      if (!state.hasPlayedDevCardThisTurn && me.devCards.includes('knight')) {
        if (ui.knightDismissed) showRollPrompt();
        else if (!$('overlay').classList.contains('qmode')) showKnightQuestion();
        return;
      }
      doAutoRoll();
      return;
    }
    if (state.turnPhase === 'moveRobber') { ui.mode = 'moveRobber'; toast('Drag the robber onto a hex'); return; }
    if (state.turnPhase === 'steal') { promptSteal(); return; }
    if (state.turnPhase === 'placeRoad' && state.phase === 'play') { ui.mode = 'placeRoad'; return; }
    if (state.phase === 'setup') ui.mode = state.turnPhase === 'placeRoad' ? 'placeRoad' : 'placeSettlement';
    maybeNews();
  }
  // one-time "what's new" cards: each shows once per player (remembered on the login, so not again on another
  // phone), at a calm moment of a game that has the feature: in play, nothing else open, no animation running
  const NEWS = [{ id: 'luck-tour', ok: () => !!state.luckLog && !!document.querySelector('.pluck'), run: () => coachStart(luckTour(), () => newsSeen('luck-tour')) }];
  function maybeNews() {
    if (coach || !state || state.phase !== 'play' || state.turnPhase === 'discard' || ui.spinning || ui.diceRevealing || ui.mode !== 'idle') return;
    if (!$('overlay').classList.contains('hidden')) return;
    const n = NEWS.find((x) => !(SETTINGS.seen || []).includes(x.id) && x.ok());
    if (n) setTimeout(() => { if (!coach && $('overlay').classList.contains('hidden') && !ui.diceRevealing) n.run(); }, 600);   // let the corners settle first
  }
  function newsSeen(id) { SETTINGS.seen = Array.from(new Set((SETTINGS.seen || []).concat(id))); saveSettings(); }

  // auto-roll the dice (the default start-of-turn action) with the big reveal animation
  function doAutoRoll() {
    ui.knightDismissed = false; hideRollPrompt();
    setTimeout(() => {
      if (state.turnPhase === 'roll' && isMyTurn()) {
        ui.diceRevealing = true;          // suppress the corner dice during the reveal
        dispatch({ type: 'rollDice' }, undefined, 'roll');
        showDiceReveal(state.dice);
      }
    }, 350);
  }
  // the "play the knight first, or roll?" question (matches the original)
  function showKnightQuestion() {
    hideRollPrompt();
    const o = $('overlay'); o.onclick = null;
    o.innerHTML = `<div class="qdlg">
      <div class="qbanner">Question</div>
      <div class="qbody">
        <p class="qtext">You have a Knight Card. Do you want to play it or roll the dice?</p>
        <button class="qbtn" onclick="CATAN.qKnight()">Play Knight Card</button>
        <button class="qbtn" onclick="CATAN.qRoll()">Throw the dice</button>
        <button class="qbtn" onclick="CATAN.qMap()">Show game map</button>
      </div></div>`;
    o.classList.remove('hidden', 'menu', 'devmode', 'trademode');
    o.classList.add('qmode');
    document.body.classList.remove('trading');
    $('radialtab').classList.add('hidden');   // no left-arrow tab behind the question
    endHide();
  }
  // during "Show game map" the right-edge radial tab becomes an X that returns to the question
  function showRollPrompt() { const e = $('radialtab'); if (e) { e.classList.remove('hidden'); e.classList.add('xback'); } }
  function hideRollPrompt() { const e = $('radialtab'); if (e) e.classList.remove('xback'); }

  // ---- tile art ------------------------------------------------------------
  // Optional exact-art swap: place your own cropped tile images in assets/tiles/
  // and list them in window.CATAN_ASSETS (see assets/README.md). When absent,
  // the game draws its own original terrain art below.
  const ASSETS = (window.CATAN_ASSETS) || {};
  // Resource icon: your image if supplied, else the emoji. Falls back if missing.
  function iconHTML(r) {
    return (ASSETS.icons && ASSETS.icons[r])
      ? `<img class="ic-img" src="${ASSETS.icons[r]}" alt="${r}" onerror="this.replaceWith(document.createTextNode('${ICON[r]}'))">`
      : `<span class="ic">${ICON[r]}</span>`;
  }

  const TILE = {
    wood:  { a: '#3f9a4a', b: '#1d5a26' }, brick: { a: '#c4703e', b: '#82401f' },
    sheep: { a: '#aade63', b: '#6aa83a' }, wheat: { a: '#edcf66', b: '#c89a2a' },
    ore:   { a: '#9aa6b2', b: '#5f6b76' }, desert:{ a: '#e6d29a', b: '#c2a468' },
  };
  function defs(hexes) {
    let g = '';
    for (const k in TILE) g += `<radialGradient id="t_${k}" cx="42%" cy="34%" r="74%"><stop offset="0%" stop-color="${TILE[k].a}"/><stop offset="100%" stop-color="${TILE[k].b}"/></radialGradient>`;
    // coastline glow: faint shallow-water ring that fades into the open sea
    g += `<radialGradient id="coast" cx="50%" cy="48%" r="58%"><stop offset="62%" stop-color="#bfe3f2" stop-opacity="0.34"/><stop offset="84%" stop-color="#7fc0e0" stop-opacity="0.16"/><stop offset="100%" stop-color="#7fc0e0" stop-opacity="0"/></radialGradient>`;
    g += `<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="0.05" stdDeviation="0.05" flood-opacity="0.45"/></filter>`;
    g += `<filter id="islandShadow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="0.32"/></filter>`;
    for (const hx of hexes) {
      const pts = hx.vertices.map((id) => `${vX(id).toFixed(3)},${vY(id).toFixed(3)}`).join(' ');
      g += `<clipPath id="hc${hx.id}"><polygon points="${pts}"/></clipPath>`;
    }
    waterHexes(state.board).forEach((wh, i) => {
      const pts = wh.pts.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`).join(' ');
      g += `<clipPath id="wc${i}"><polygon points="${pts}"/></clipPath>`;
    });
    return `<defs>${g}</defs>`;
  }
  function tree(x, y, sc) {
    sc = sc || 1; const w = 0.15 * sc, h = 0.4 * sc;
    return `<g><rect x="${x - 0.02}" y="${y + h * 0.28}" width="0.045" height="${h * 0.28}" fill="#5a3a1a"/>` +
      `<polygon points="${x},${y - h * 0.55} ${x - w},${y + h * 0.12} ${x + w},${y + h * 0.12}" fill="#246a2b"/>` +
      `<polygon points="${x},${y - h * 0.2} ${x - w * 1.15},${y + h * 0.4} ${x + w * 1.15},${y + h * 0.4}" fill="#16481d"/></g>`;
  }
  function richMotif(t, cx, cy) {
    if (t === 'wood') {
      const pos = [[-0.5, -0.28], [-0.16, -0.5], [0.2, -0.32], [0.5, -0.46], [-0.36, 0.12], [0.04, 0.04], [0.42, 0.14], [-0.14, 0.44], [0.28, 0.46]];
      return pos.map(([dx, dy]) => tree(cx + dx, cy + dy, 0.92)).join('');
    }
    if (t === 'sheep') {
      let s = `<g stroke="#4e7d2c" stroke-width="0.04">` +
        `<path d="M ${cx - 0.6} ${cy + 0.18} q 0.6 -0.12 1.2 0" fill="none"/>` +
        `<path d="M ${cx - 0.55} ${cy + 0.46} q 0.55 -0.12 1.1 0" fill="none"/></g>`;
      const sheep = (x, y) => `<g><ellipse cx="${x}" cy="${y}" rx="0.16" ry="0.11" fill="#f4f3ee"/><circle cx="${x - 0.15}" cy="${y - 0.02}" r="0.06" fill="#3a3a3a"/></g>`;
      return s + sheep(cx - 0.28, cy - 0.32) + sheep(cx + 0.3, cy - 0.06) + sheep(cx + 0.02, cy + 0.34);
    }
    if (t === 'wheat') {
      let s = '<g fill="none" stroke-linecap="round">';
      for (let i = 0; i < 7; i++) { const x = cx - 0.66 + i * 0.22; s += `<path d="M ${x} ${cy + 0.7} q 0.12 -0.7 0 -1.4" stroke="${i % 2 ? '#eccd5e' : '#b8901f'}" stroke-width="0.055"/>`; }
      return s + '</g>';
    }
    if (t === 'ore') {
      const peak = (x, base, ht, w) => `<polygon points="${x - w},${cy + base} ${x},${cy + base - ht} ${x + w},${cy + base}" fill="#6f7a86" stroke="#4a535c" stroke-width="0.02"/>` +
        `<polygon points="${x - w * 0.34},${cy + base - ht * 0.62} ${x},${cy + base - ht} ${x + w * 0.34},${cy + base - ht * 0.62}" fill="#eef3f7"/>`;
      return peak(cx - 0.42, 0.52, 0.8, 0.42) + peak(cx + 0.44, 0.52, 0.66, 0.4) + peak(cx + 0.02, 0.58, 1.04, 0.5);
    }
    if (t === 'brick') {
      let s = '';
      const bands = ['#a85730', '#bb6638', '#974c29'];
      for (let i = 0; i < 3; i++) s += `<path d="M ${cx - 0.72} ${cy - 0.34 + i * 0.34} q 0.72 -0.16 1.44 0" stroke="${bands[i]}" stroke-width="0.14" fill="none" opacity="0.75"/>`;
      return s + `<ellipse cx="${cx - 0.05}" cy="${cy + 0.42}" rx="0.34" ry="0.15" fill="#7d3a1e" opacity="0.7"/>`;
    }
    if (t === 'desert') {
      let s = '<g fill="none" stroke="#c2a468" stroke-width="0.05" opacity="0.85">' +
        `<path d="M ${cx - 0.66} ${cy - 0.05} q 0.33 -0.18 0.66 0 t 0.66 0"/><path d="M ${cx - 0.5} ${cy + 0.32} q 0.33 -0.18 0.66 0 t 0.66 0"/></g>`;
      s += `<g fill="#5b8a40"><rect x="${cx + 0.26}" y="${cy - 0.4}" width="0.09" height="0.46" rx="0.045"/><rect x="${cx + 0.17}" y="${cy - 0.22}" width="0.08" height="0.18" rx="0.04"/><rect x="${cx + 0.35}" y="${cy - 0.18}" width="0.08" height="0.14" rx="0.04"/></g>`;
      return s + `<ellipse cx="${cx - 0.36}" cy="${cy + 0.42}" rx="0.13" ry="0.075" fill="#b08a52"/>`;
    }
    return '';
  }

  function token(hx) {
    const t = hx.token;
    const big = (t === 6 || t === 8);   // 6 & 8 are red discs (and larger)
    if (ASSETS.tokens && ASSETS.tokens[t]) {
      // size by height so the numbers read consistently; box width is generous so
      // two-digit numbers fit, preserveAspectRatio centers each glyph.
      const h = big ? 0.62 : 0.5;
      return `<image href="${ASSETS.tokens[t]}" x="${hx.cx - 0.5}" y="${hx.cy - h / 2}" width="1" height="${h}" preserveAspectRatio="xMidYMid meet"/>`;
    }
    if (PHX) {
      const fs = big ? 0.58 : 0.64;
      const disc = big ? `<circle cx="${hx.cx + 0.02}" cy="${hx.cy + 0.04}" r="0.37" fill="#000" opacity=".35"/><circle cx="${hx.cx}" cy="${hx.cy}" r="0.36" fill="url(#phxred)" stroke="#5a0d0a" stroke-width="0.025"/>` : '';
      return `${disc}<text x="${hx.cx}" y="${(hx.cy + fs * 0.34).toFixed(3)}" text-anchor="middle" font-family="Caudex, Georgia, serif" font-weight="700" font-size="${fs}" fill="#fff" stroke="#1a1208" stroke-width="0.08" stroke-linejoin="round" paint-order="stroke">${t}</text>`;
    }
    // fallback: white outlined number, red disc for 6/8 (no cream chip)
    const disc = big ? `<circle cx="${hx.cx}" cy="${hx.cy}" r="0.3" fill="#c0392b" stroke="#fff" stroke-width="0.03"/>` : '';
    return `${disc}<text x="${hx.cx}" y="${hx.cy}" text-anchor="middle" dominant-baseline="central" font-size="0.5" font-weight="800" fill="#fff" stroke="#222" stroke-width="0.035" paint-order="stroke">${t}</text>`;
  }

  // ---- board ---------------------------------------------------------------
  // layer: 'static' (terrain/water/ports/tokens — built once per game), 'dynamic'
  // (robber/roads/buildings/placement spots — rebuilt each action), or 'all'.
  function boardSVG(layer) {
    layer = layer || 'all';
    const stat = layer !== 'dynamic', dyn = layer !== 'static';
    // viewBox centered on the island so it stays prominent; the water-hex grid
    // extends beyond it and (with meet on a full-screen SVG) fills the screen.
    const xs = state.board.vertices.map((v) => v.x), ys = state.board.vertices.map((v) => v.y);
    const cx0 = (Math.min(...xs) + Math.max(...xs)) / 2, cy0 = (Math.min(...ys) + Math.max(...ys)) / 2;
    boardCx = cx0; boardCy = cy0;
    boardHalfW = (Math.max(...xs) - Math.min(...xs)) / 2; boardHalfH = (Math.max(...ys) - Math.min(...ys)) / 2;
    VB_HALF = state.board.hexes.length > 19 ? VB_BIG : VB_SMALL;   // the 5-6 player island: zoomed out to fit
    const half = VB_HALF;
    const minx = cx0 - half, miny = cy0 - half, w = half * 2, h = half * 2;
    const P = [defs(state.board.hexes)];

    if (stat) {
    if (PHX) P.push('<defs><pattern id="seapat" patternUnits="userSpaceOnUse" width="3.2" height="3.2"><image href="phx/tiles/sea-seamless.webp" width="3.2" height="3.2"/></pattern>'
      + '<radialGradient id="phxred" cx=".38" cy=".3" r=".75"><stop offset="0" stop-color="#ff8a74"/><stop offset=".55" stop-color="#c8302a"/><stop offset="1" stop-color="#6a100c"/></radialGradient></defs>');
    // authentic coast: a ring of water hexes (real ripped water tile) around the
    // island; the animated sea texture shows beyond it.
    waterHexes(state.board).forEach((wh, i) => {
      const pts = wh.pts.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`).join(' ');
      if (PHX) {
        P.push(`<polygon points="${pts}" fill="url(#seapat)" stroke="url(#seapat)" stroke-width="0.04"/>`);
        P.push(`<polygon points="${pts}" fill="none" stroke="#d8f4ff" stroke-width="0.018" opacity="0.13"/>`);
        return;
      }
      P.push(`<polygon points="${pts}" fill="#1f6aa8"/>`);
      P.push(`<image href="assets/tiles/water.png" x="${wh.cx - 1}" y="${wh.cy - 1}" width="2" height="2" preserveAspectRatio="xMidYMid slice" clip-path="url(#wc${i})"/>`);
      P.push(`<polygon points="${pts}" fill="none" stroke="#17578f" stroke-width="0.025" opacity="0.5"/>`);
    });

    // ports: one resource badge out in the water, with two wooden bridges
    // reaching the two coastal settlement spots (matches the original). Collected
    // into PORTS and flushed AFTER the terrain tiles below, so the plank bridges
    // sit on top of the coastline instead of being painted over by the land hexes.
    const portSeen = new Set();
    const PORTS = [];
    for (const v of state.board.vertices) {
      if (!v.port || portSeen.has(v.id)) continue;
      const pid = v.neighbors.find((nid) => state.board.vertices[nid].port === v.port && !portSeen.has(nid));
      const b = pid != null ? state.board.vertices[pid] : null;
      portSeen.add(v.id); if (b) portSeen.add(b.id);
      const ends = b ? [v, b] : [v];
      // badge sits just off the coast at the MIDPOINT between the two coastal points,
      // pushed straight out along the port edge's perpendicular bisector so the two
      // bridges are exactly equal length. PORT_OUT controls how far off the coast it
      // sits (smaller = closer to the island).
      const PORT_OUT = 0.5;
      const mx0 = b ? (v.x + b.x) / 2 : v.x, my0 = b ? (v.y + b.y) / 2 : v.y;
      let nx, ny;
      if (b) {                                  // perpendicular to the edge (v -> b)
        nx = -(b.y - v.y); ny = (b.x - v.x);
        const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
        if (nx * (mx0 - cx0) + ny * (my0 - cy0) < 0) { nx = -nx; ny = -ny; }  // point seaward
      } else {                                  // lone-vertex port: push radially outward
        const dl = Math.hypot(mx0 - cx0, my0 - cy0) || 1; nx = (mx0 - cx0) / dl; ny = (my0 - cy0) / dl;
      }
      const bx = mx0 + nx * PORT_OUT, by = my0 + ny * PORT_OUT;
      // a real plank bridge from each coastal corner to the badge: the plank
      // sprite is TILED along the span at its natural proportions (no stretching),
      // rotated to the bridge's actual angle.
      const PH = 0.18, PNAT = PH * (46 / 27);   // plank natural length at this thickness
      for (const e of ends) {
        const blen = Math.hypot(bx - e.x, by - e.y);
        const ang = Math.atan2(by - e.y, bx - e.x) * 180 / Math.PI;
        const mbx = (e.x + bx) / 2, mby = (e.y + by) / 2;
        if (ASSETS.ports && ASSETS.ports.bridge) {
          const total = blen + 0.08;
          const n = Math.max(1, Math.round(total / PNAT));
          const pw = total / n;
          let planks = '';
          for (let i = 0; i < n; i++) { const px = -total / 2 + i * pw; planks += `<image href="${ASSETS.ports.bridge}" x="${px.toFixed(3)}" y="${(-PH / 2).toFixed(3)}" width="${pw.toFixed(3)}" height="${PH}" preserveAspectRatio="xMidYMid slice"/>`; }
          // NB: no filter on this <g>. iOS/WebKit silently drops a filtered group
          // that also has a transform — which is exactly why the planks vanished on
          // iPhone while roads (filter on the <image>, not the <g>) render fine.
          PORTS.push(`<g transform="translate(${mbx.toFixed(3)} ${mby.toFixed(3)}) rotate(${ang.toFixed(2)})">${planks}</g>`);
        } else {
          PORTS.push(`<line x1="${e.x}" y1="${e.y}" x2="${bx}" y2="${by}" stroke="#8a5a2c" stroke-width="0.1" stroke-linecap="round"/>`);
        }
      }
      // the resource / ratio badge in the water
      if (ASSETS.ports && ASSETS.ports[v.port]) {
        PORTS.push(`<image href="${ASSETS.ports[v.port]}" x="${bx - 0.32}" y="${by - 0.32}" width="0.64" height="0.64" preserveAspectRatio="xMidYMid meet" filter="url(#soft)"/>`);
        if (PHX && v.port === '3:1') PORTS.push(`<text x="${bx}" y="${by + 0.01}" text-anchor="middle" dominant-baseline="central" font-family="-apple-system,Roboto,sans-serif" font-size="0.34" font-weight="800" fill="#13284d">?</text>`);
      } else {
        const lbl = v.port === '3:1' ? '3:1' : '2:1';
        PORTS.push(`<circle cx="${bx}" cy="${by}" r="0.3" fill="#6b4423" stroke="#3f2410" stroke-width="0.03"/>`);
        PORTS.push(`<text x="${bx}" y="${by}" text-anchor="middle" dominant-baseline="central" font-size="0.2" font-weight="800" fill="#f3e6cf">${lbl}</text>`);
      }
    }

    // hex tiles
    for (const hx of state.board.hexes) {
      const pts = hx.vertices.map((id) => `${vX(id).toFixed(3)},${vY(id).toFixed(3)}`).join(' ');
      // sandy hex border (matches the original board's tan spacing between hexes,
      // and the tan rim already baked into the tile art)
      P.push(`<polygon points="${pts}" fill="url(#t_${hx.terrain})" stroke="#f1e0b6" stroke-width="0.12" filter="url(#soft)"/>`);
      // Always draw the built-in art first; if you've supplied a tile image it
      // is layered on top. A missing/not-yet-added image just shows the art.
      P.push(`<g clip-path="url(#hc${hx.id})">${richMotif(hx.terrain, hx.cx, hx.cy)}</g>`);
      if (ASSETS.tiles && ASSETS.tiles[hx.terrain]) {
        P.push(`<image href="${ASSETS.tiles[hx.terrain]}" x="${hx.cx - 1}" y="${hx.cy - 1}" width="2" height="2" preserveAspectRatio="xMidYMid slice" clip-path="url(#hc${hx.id})"/>`);
      }
      P.push(`<polygon points="${pts}" fill="none" stroke="#f1e0b6" stroke-width="0.1" opacity="0.9"/>`);
      if (hx.token != null) P.push(token(hx));
    }

    // flush the ports on top of the terrain: plank bridges reach from each coast
    // corner out to the badge in the water, never hidden behind the land tiles.
    for (const s of PORTS) P.push(s);
    }  // ----- end static layer -----

    if (dyn) {
    // robber — drawn figure + your robber sprite on top (dynamic: it moves on a 7).
    // Hidden while it's mid-flight to a new hex (showRobberFly animates the piece across).
    // hide the resting robber while a dragged move awaits the ✓/✗ (the tentative one shows instead)
    if (!ui.robberFlying && !ui.robberDragging && !(ui.confirm && ui.confirm.dragged)) {
    const rb = state.board.hexes[state.robberHex];
    // just the transparent sprite (matches the flying robber); the drawn silhouette is
    // only a fallback when no art is supplied.
    const rbBy = state.robberBy && state.players.find((p) => p.color === state.robberBy);
    P.push('<g class="restrob">');   // v237: hidden by a class while dragged (no redraw under the finger)
    if (rbBy) P.push(robberTokenSVG(rb, rbBy, ui.mode === 'idle'));   // it wears the face of whoever last moved it
    else if (ASSETS.robber) P.push(`<image href="${ASSETS.robber}" x="${rb.cx - 0.42}" y="${rb.cy - 0.55}" width="0.84" height="0.95" preserveAspectRatio="xMidYMid meet"/>`);
    else P.push(`<g filter="url(#soft)"><ellipse cx="${rb.cx}" cy="${rb.cy + 0.34}" rx="0.18" ry="0.05" fill="#000" opacity="0.3"/><path d="M ${rb.cx} ${rb.cy - 0.34} q 0.2 0 0.2 0.28 l 0.05 0.34 q 0 0.08 -0.1 0.08 l -0.3 0 q -0.1 0 -0.1 -0.08 l 0.05 -0.34 q 0 -0.28 0.2 -0.28 z" fill="#33312f" stroke="#111" stroke-width="0.02"/><circle cx="${rb.cx}" cy="${rb.cy - 0.28}" r="0.11" fill="#33312f" stroke="#111" stroke-width="0.02"/></g>`);
    P.push('</g>');
    }

    // roads — authentic wooden road sprite rotated to each edge angle (falls
    // back to drawn colour bars if the sprite is missing)
    for (const [eid, owner] of Object.entries(state.roads)) {
      const [a, b] = state.board.edges[eid].v;
      const ax = vX(a), ay = vY(a), bx = vX(b), by = vY(b);
      const mx = (ax + bx) / 2, my = (ay + by) / 2;
      const len = Math.hypot(bx - ax, by - ay);
      const ang = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
      const rpop = (justPlaced && justPlaced.kind === 'e' && justPlaced.id === Number(eid)) ? ' popin' : '';
      if (ASSETS.roads && ASSETS.roads[owner]) {
        const rw = len * 1.06, rh = len * 0.42;
        // Rotation lives on the <g>; the pop-in (a CSS transform) goes on the inner
        // <image>. Keeping them on separate elements stops the CSS animation from
        // clobbering the SVG rotate attribute (which left roads "floating").
        P.push(`<g transform="rotate(${ang} ${mx} ${my})"><image class="road${rpop}" href="${ASSETS.roads[owner]}" x="${mx - rw / 2}" y="${my - rh / 2}" width="${rw}" height="${rh}" preserveAspectRatio="xMidYMid meet" filter="url(#soft)"/></g>`);
      } else {
        P.push(`<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="${PSTROKE[owner]}" stroke-width="0.26" stroke-linecap="round"/>`);
        P.push(`<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="${PCOLOR[owner]}" stroke-width="0.17" stroke-linecap="round"/>`);
      }
    }

    // interactive targets — translucent ghost markers (like the original game),
    // each paired with an invisible hit target so transparent pixels still click.
    const color = activeColor();
    if (ui.mode === 'placeRoad') {
      for (const eid of legalRoadEdges(color)) {
        const [a, b] = state.board.edges[eid].v;
        const ax = vX(a), ay = vY(a), bx = vX(b), by = vY(b);
        const mx = (ax + bx) / 2, my = (ay + by) / 2;
        const len = Math.hypot(bx - ax, by - ay), ang = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
        const rw = len * 1.0, rh = len * 0.4;
        P.push(`<g transform="rotate(${ang} ${mx} ${my})"><image class="ghost" href="${GHOST.road}" x="${mx - rw / 2}" y="${my - rh / 2}" width="${rw}" height="${rh}" preserveAspectRatio="xMidYMid meet"/></g>`);
        P.push(`<line class="hit" data-kind="edge" data-id="${eid}" x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="#fff" stroke-opacity="0" stroke-width="0.34" stroke-linecap="round"/>`);
      }
    }
    if (ui.mode === 'moveRobber') {
      // a gentle gold "pick me up" pulse on the robber instead of the old dark targets over every hex
      const rb = state.board.hexes[state.robberHex];
      P.push(`<circle cx="${rb.cx}" cy="${rb.cy - 0.08}" r="0.46" fill="none" stroke="#f5d57a" stroke-width="0.06" opacity="0.8"><animate attributeName="r" values="0.42;0.6;0.42" dur="1.5s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.3;0.9;0.3" dur="1.5s" repeatCount="indefinite"/></circle>`);
      for (const hx of state.board.hexes) {
        if (hx.id === state.robberHex) continue;
        P.push(`<circle class="hit" data-kind="hex" data-id="${hx.id}" cx="${hx.cx}" cy="${hx.cy}" r="0.5" fill="#fff" fill-opacity="0"/>`);   // invisible tap target — no dark overlay
      }
    }

    // tentative ROAD preview renders UNDER the buildings — a road never covers a settlement, even
    // mid-placement. (The tentative settlement/city + robber stay on top, in the confirm block below.)
    if (ui.confirm && ui.confirm.action.type === 'buildRoad') {
      const col = ui.confirm.color, [a, b] = state.board.edges[ui.confirm.action.edge].v;
      const ax = vX(a), ay = vY(a), bx = vX(b), by = vY(b);
      const mx = (ax + bx) / 2, my = (ay + by) / 2;
      const len = Math.hypot(bx - ax, by - ay), ang = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
      P.push(`<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="${PCOLOR[col]}" stroke-width="0.34" stroke-linecap="round"><animate attributeName="opacity" values="0.35;0.85;0.35" dur="1s" repeatCount="indefinite"/></line>`);
      if (ASSETS.roads && ASSETS.roads[col]) { const rw = len * 1.06, rh = len * 0.42; P.push(`<g transform="rotate(${ang} ${mx} ${my})"><image href="${ASSETS.roads[col]}" x="${mx - rw / 2}" y="${my - rh / 2}" width="${rw}" height="${rh}" preserveAspectRatio="xMidYMid meet" filter="url(#soft)"/></g>`); }
    }

    // buildings — drawn LAST (on top of the placement ghosts) so a settlement is never hidden by
    // the road ghosts, which in setup fan out from the settlement you just placed. Uses the ripped
    // art; the SVG shapes are a fallback when no piece asset exists.
    // when stealing from a hex with several opponents, the victims' buildings blink and
    // you pick by tapping one (the map stays visible instead of a covering prompt)
    const stealMode = state.turnPhase === 'steal' && (state.stealCandidates || []).length > 1;
    const robberVerts = stealMode ? new Set(state.board.hexes[state.robberHex].vertices) : null;
    for (const [id, b] of Object.entries(state.settlements)) {
      const x = vX(Number(id)), y = vY(Number(id)), c = PCOLOR[b.owner], s = PSTROKE[b.owner];
      const art = ASSETS.pieces && ASSETS.pieces[b.type] && ASSETS.pieces[b.type][b.owner];
      const bpop = (justPlaced && justPlaced.kind === 'v' && justPlaced.id === Number(id)) ? ' popin' : '';
      const target = stealMode && robberVerts.has(Number(id)) && state.stealCandidates.includes(b.owner);
      const cls = bpop + (target ? ' blink' : '');
      if (art) {
        if (PHX) {
          const city = b.type === 'city';
          P.push(`<ellipse cx="${x}" cy="${y + (city ? 0.22 : 0.15)}" rx="${city ? 0.4 : 0.27}" ry="${city ? 0.13 : 0.1}" fill="${c}" stroke="#0b1a36" stroke-width="0.035"/>`
            + `<image class="piece${cls}" href="${art}" ${city ? `x="${x - 0.46}" y="${y - 0.62}" width="0.92" height="0.96"` : `x="${x - 0.3}" y="${y - 0.44}" width="0.6" height="0.66"`} preserveAspectRatio="xMidYMid meet"/>`);
        } else P.push(`<image class="piece${cls}" href="${art}" x="${x - 0.32}" y="${y - 0.42}" width="0.64" height="0.72" preserveAspectRatio="xMidYMid meet"/>`);
      } else if (b.type === 'city') {
        P.push(`<g class="${target ? 'blink' : ''}" filter="url(#soft)"><rect x="${x - 0.28}" y="${y - 0.16}" width="0.56" height="0.4" rx="0.05" fill="${c}" stroke="${s}" stroke-width="0.05"/><polygon points="${x - 0.28},${y - 0.16} ${x},${y - 0.34} ${x + 0.06},${y - 0.34} ${x + 0.06},${y - 0.05} ${x + 0.28},${y - 0.05} ${x + 0.28},${y - 0.16}" fill="${c}" stroke="${s}" stroke-width="0.04"/><rect x="${x - 0.18}" y="${y + 0.02}" width="0.12" height="0.14" fill="${s}"/></g>`);
      } else {
        P.push(`<g class="${target ? 'blink' : ''}" filter="url(#soft)"><polygon points="${x},${y - 0.3} ${x + 0.22},${y - 0.08} ${x + 0.22},${y + 0.22} ${x - 0.22},${y + 0.22} ${x - 0.22},${y - 0.08}" fill="${c}" stroke="${s}" stroke-width="0.05"/></g>`);
      }
      if (target) P.push(`<circle class="hit" data-kind="steal" data-id="${b.owner}" cx="${x}" cy="${y}" r="0.4" fill="#fff" fill-opacity="0"/>`);
    }

    // settlement/city placement ghosts on TOP of the buildings, so a city-upgrade marker over an
    // existing settlement is visible + tappable; the city highlight pulses to draw the eye.
    if (ui.mode === 'placeSettlement' || ui.mode === 'placeCity') {
      const isCity = ui.mode === 'placeCity';
      const src = isCity ? GHOST.city : GHOST.settlement;
      const list = isCity ? legalCityVertices(color) : legalSettlementVertices(color);
      for (const id of list) {
        const x = vX(id), y = vY(id);
        P.push(`<image class="ghost${isCity ? ' blink' : ''}" href="${src}" x="${x - 0.27}" y="${y - 0.4}" width="0.54" height="0.58" preserveAspectRatio="xMidYMid meet"/>`);
        P.push(`<circle class="hit" data-kind="vertex" data-id="${id}" cx="${x}" cy="${y}" r="0.36" fill="#fff" fill-opacity="0"/>`);
      }
    }

    // tentative settlement/city/robber awaiting confirmation — on top (the road preview is above, under the buildings)
    if (ui.confirm && ui.confirm.action.type !== 'buildRoad') {
      const act = ui.confirm.action, col = ui.confirm.color;
      if (act.type === 'moveRobber') {
        const hx = state.board.hexes[act.hex];
        P.push(`<circle cx="${hx.cx}" cy="${hx.cy}" r="0.5" fill="none" stroke="#fff" stroke-width="0.07"><animate attributeName="r" values="0.44;0.56;0.44" dur="1s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.5;1;0.5" dur="1s" repeatCount="indefinite"/></circle>`);
        if (ASSETS.robber) P.push(`<image href="${ASSETS.robber}" x="${hx.cx - 0.42}" y="${hx.cy - 0.55}" width="0.84" height="0.95" preserveAspectRatio="xMidYMid meet" filter="url(#soft)"/>`);
      } else {
        const id = act.vertex, x = vX(id), y = vY(id);
        const type = act.type === 'buildCity' ? 'city' : 'settlement';
        P.push(`<circle cx="${x}" cy="${y}" r="0.4" fill="none" stroke="${PCOLOR[col]}" stroke-width="0.07"><animate attributeName="r" values="0.34;0.46;0.34" dur="1s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.5;1;0.5" dur="1s" repeatCount="indefinite"/></circle>`);
        if (ASSETS.pieces && ASSETS.pieces[type] && ASSETS.pieces[type][col]) P.push(`<image href="${ASSETS.pieces[type][col]}" x="${x - 0.32}" y="${y - 0.42}" width="0.64" height="0.72" preserveAspectRatio="xMidYMid meet" filter="url(#soft)"/>`);
      }
    }

    }  // ----- end dynamic layer -----
    const id = layer === 'dynamic' ? 'board-dyn' : 'board';
    // Scope this to the board SVG: an SVG <style> applies to the WHOLE document, and a bare
    // `.ghost` rule was silently killing every `.btn.ghost` (Switch player, Change PIN, Back
    // to players, …) the moment a board existed in the DOM.
    return `<svg id="${id}" viewBox="${minx} ${miny} ${w} ${h}" preserveAspectRatio="xMidYMid meet"><style>#${id} .ghost{pointer-events:none}</style>${P.join('')}</svg>`;
  }

  function onBoardClick(e) {
    if (zoom.swallowClick) { zoom.swallowClick = false; return; }  // a pan/pinch/double-tap, not a tap-to-place
    if (online && !isMyTurn()) return;                            // only the active player touches the board online
    if (ui.mode === 'placeSettlement' || ui.mode === 'placeCity' || ui.mode === 'placeRoad') { snapPlace(e); return; }
    const t = e.target.closest('.hit'); if (!t) return;
    const kind = t.getAttribute('data-kind');
    // steal: tapping a blinking victim building steals from that player immediately
    if (kind === 'steal') { ui.mode = 'idle'; dispatch({ type: 'steal', victim: t.getAttribute('data-id') }, activeColor()); return; }
    const id = Number(t.getAttribute('data-id')), color = activeColor();
    // placements are tentative — tap a spot, then confirm with the check
    if (kind === 'vertex') { ui.confirm = { action: ui.mode === 'placeCity' ? { type: 'buildCity', vertex: id } : { type: 'buildSettlement', vertex: id }, color }; render(); }
    else if (kind === 'edge') { ui.confirm = { action: { type: 'buildRoad', edge: id }, color }; render(); }
    else if (kind === 'hex') { ui.confirm = { action: { type: 'moveRobber', hex: id }, color }; render(); }
  }

  // ---- "tap near it" (HANDOVER §8, vNEXT): a tap while placing a settlement, city or road picks the NEAREST legal
  // spot within SNAP_PX screen pixels (so it feels the same at any zoom), instead of needing to land on the tiny
  // invisible .hit target. Distances are measured in screen px through the board's CTM, which already carries the
  // pan/zoom transform; inside rotate.html's frame the click and the CTM are both in the frame's own (upright)
  // coordinates, so the sideways board needs nothing extra. Roads measure to the edge's segment, not its midpoint.
  // Near-ties (within SNAP_TIE_PX): the closest wins, but tapping again when the ghost already sits on it moves it
  // to the next one, so a crowded corner never feels stuck. An exact .hit still always counts, however zoomed.
  const SNAP_PX = 30, SNAP_TIE_PX = 6;
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }
  function snapCandidates(clientX, clientY, exact) {
    const svg = $('board-dyn'), m = svg && svg.getScreenCTM ? svg.getScreenCTM() : null; if (!m) return [];
    const scr = (x, y) => ({ x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f });
    const color = activeColor(), out = [];
    if (ui.mode === 'placeRoad') {
      for (const eid of legalRoadEdges(color)) {
        const [a, b] = state.board.edges[eid].v, A = scr(vX(a), vY(a)), B = scr(vX(b), vY(b));
        out.push({ kind: 'edge', id: eid, d: segDist(clientX, clientY, A.x, A.y, B.x, B.y) });
      }
    } else {
      const list = ui.mode === 'placeCity' ? legalCityVertices(color) : legalSettlementVertices(color);
      for (const id of list) { const P = scr(vX(id), vY(id)); out.push({ kind: 'vertex', id, d: Math.hypot(clientX - P.x, clientY - P.y) }); }
    }
    return out.filter((c) => c.d <= SNAP_PX || (exact && exact.kind === c.kind && exact.id === c.id)).sort((p, q) => p.d - q.d);
  }
  function snapPick(clientX, clientY, exact) {
    const cands = snapCandidates(clientX, clientY, exact); if (!cands.length) return null;
    const ties = cands.filter((c) => c.d - cands[0].d <= SNAP_TIE_PX);
    const act = ui.confirm && ui.confirm.action;
    const curId = act ? (act.type === 'buildRoad' ? act.edge : act.vertex) : null;
    const curKind = act ? (act.type === 'buildRoad' ? 'edge' : 'vertex') : null;
    const at = ties.findIndex((c) => c.kind === curKind && c.id === curId);
    return at >= 0 ? ties[(at + 1) % ties.length] : ties[0];   // already on one of the tied spots -> move to the next
  }
  function snapPlace(e) {
    const t = e.target && e.target.closest ? e.target.closest('.hit') : null;
    const exact = t ? { kind: t.getAttribute('data-kind'), id: Number(t.getAttribute('data-id')) } : null;
    const pick = snapPick(e.clientX, e.clientY, exact); if (!pick) return;   // too far from every legal spot: nothing, as before
    const color = activeColor();
    if (pick.kind === 'edge') ui.confirm = { action: { type: 'buildRoad', edge: pick.id }, color };
    else ui.confirm = { action: ui.mode === 'placeCity' ? { type: 'buildCity', vertex: pick.id } : { type: 'buildSettlement', vertex: pick.id }, color };
    render();
  }

  // ---- drag the robber onto a hex (on a 7 / knight) ------------------------
  let robberDrag = null, skipRobberFly = false;
  function hexAtPoint(x, y) {
    const el = document.elementFromPoint(x, y);
    const hit = el && el.closest ? el.closest('.hit[data-kind="hex"]') : null;
    return hit ? Number(hit.getAttribute('data-id')) : null;
  }
  function highlightDropHex(id) {
    document.querySelectorAll('.hit[data-kind="hex"]').forEach((c) =>
      c.classList.toggle('droptarget', Number(c.getAttribute('data-id')) === id));
  }
  function startRobberDrag(e) {
    if (robberDrag) return;   // a second finger never starts a second (orphaned) drag
    if (ui.mode !== 'moveRobber' || (online && !isMyTurn()) || !ASSETS.robber) return;
    e.preventDefault(); e.stopPropagation();
    const svg = $('board'), m = svg && svg.getScreenCTM ? svg.getScreenCTM() : null;
    const img = document.createElement('img');
    img.src = ASSETS.robber; img.className = 'robberdrag';
    img.style.width = (m ? 0.84 * m.a : 60) + 'px'; img.style.height = (m ? 0.95 * m.a : 68) + 'px';
    img.style.left = e.clientX + 'px'; img.style.top = e.clientY + 'px';
    document.body.appendChild(img);
    robberDrag = { img, over: undefined };
    // v237: never redraw the board here: that removed the robber under the finger, and inside a frame (the sideways
    // board) Chrome then delivered no more moves or the lift, stranding the copy in the sea. Hide it by class instead,
    // and capture the finger on <body>, which no redraw removes.
    ui.robberDragging = true; const bd = $('board'); if (bd) bd.classList.add('rdragging');
    try { document.body.setPointerCapture(e.pointerId); } catch (_) { }
    document.addEventListener('pointermove', moveRobberDrag);
    document.addEventListener('pointerup', dropRobberDrag);
    document.addEventListener('pointercancel', cancelRobberDrag);   // an iOS gesture took over: put it back
  }
  function cancelRobberDrag() {
    document.removeEventListener('pointermove', moveRobberDrag);
    document.removeEventListener('pointerup', dropRobberDrag);
    document.removeEventListener('pointercancel', cancelRobberDrag);
    if (robberDrag && robberDrag.img) robberDrag.img.remove();
    robberDrag = null; ui.robberDragging = false; const bd = $('board'); if (bd) bd.classList.remove('rdragging'); render();
  }
  function moveRobberDrag(e) {
    if (!robberDrag) return;
    robberDrag.img.style.left = e.clientX + 'px'; robberDrag.img.style.top = e.clientY + 'px';
    const hex = hexAtPoint(e.clientX, e.clientY);
    if (hex !== robberDrag.over) { robberDrag.over = hex; highlightDropHex(hex); }
  }
  function dropRobberDrag(e) {
    document.removeEventListener('pointermove', moveRobberDrag);
    document.removeEventListener('pointerup', dropRobberDrag);
    document.removeEventListener('pointercancel', cancelRobberDrag);
    const hex = hexAtPoint(e.clientX, e.clientY);
    if (robberDrag && robberDrag.img) robberDrag.img.remove();
    robberDrag = null; ui.robberDragging = false; zoom.swallowClick = true; const bd = $('board'); if (bd) bd.classList.remove('rdragging');
    if (hex != null && hex !== state.robberHex) {
      // the drop is tentative — confirm with the ✓ / ✗ (no fly on ✓; you dragged it there)
      ui.confirm = { action: { type: 'moveRobber', hex }, color: activeColor(), dragged: true };
      render();
    } else {
      render();   // dropped off-board or on the same hex -> cancel, robber stays put
    }
  }

  // ---- panels --------------------------------------------------------------
  // seats in clockwise screen order so turns visibly progress clockwise
  const SEATS = ['tl', 'tr', 'br', 'bl'];
  // Egocentric seating (like physical Catan): each device sees ITS OWN player bottom-left, and the
  // rest in turn order around the table. Relative position (0 = me) -> corner, per player count.
  // v-NEXT 5-6 players (HANDOVER §8, layout D): the extra seats sit in the TOP ROW on shorter plaques, two per top
  // corner, so the side edges stay clear (the camera cutout is mid-height on one of them) and the top-centre bar keeps
  // its feed and pills. 'sa' outer / 'sb' inner on the left, 'sc' inner / 'sd' outer on the right. Clockwise from me.
  const ROT_ORDER = { 2: ['bl', 'tr'], 3: ['bl', 'tl', 'tr'], 4: ['bl', 'tl', 'tr', 'br'], 5: ['bl', 'sa', 'sb', 'sd', 'br'], 6: ['bl', 'sa', 'sb', 'sc', 'sd', 'br'] };
  const TOP_ROW = { sa: 'tl', sb: 'tl', sc: 'tr', sd: 'tr' };
  const ALL_SEATS = ['tl', 'tr', 'br', 'bl', 'sa', 'sb', 'sc', 'sd'];
  function seatSide(key) { return TOP_ROW[key] || key; }   // which corner a seat belongs to: 'tl' | 'tr' | 'bl' | 'br'
  function seatKey(i) {
    const n = (state && state.players) ? state.players.length : 0;
    const myIdx = (online && myColor && state && state.players) ? state.players.findIndex((p) => p.color === myColor) : -1;
    if (myIdx >= 0 && ROT_ORDER[n]) return ROT_ORDER[n][(i - myIdx + n) % n];
    if (n >= 5) return ROT_ORDER[n][i];   // 5-6 players offline / watching: the same table, seat 0 bottom-left
    return SEATS[i];   // offline pass-and-play / spectator: original fixed layout
  }
  // is a seated player currently connected? Only a fresh heartbeat counts (liveIds: one in the last 18s,
  // which rides out a brief phone sleep); an 'away' roster entry is NOT online. No id (hotseat) -> present.
  // watchers (spectators) chat and show on the left-edge rail. Their messages go out with colour null + their player
  // id (the messages table's sender); on each phone they're keyed 'w:<player id>', which cornerOf / logMsg / the bubbles
  // take like a seat colour.
  function meKey() { return myColor || (online && AUTH.me ? 'w:' + AUTH.me.id : null); }
  function isWKey(k) { return typeof k === 'string' && k.slice(0, 2) === 'w:'; }
  function wName(k) { const id = String(k).slice(2), w = LOBBY.spectators().find((x) => x.id === id); return (w && w.name) || (MSGLOG[k] && MSGLOG[k].length && MSGLOG[k][MSGLOG[k].length - 1].name) || ''; }
  function seatPlayerId(color) { const s = (gameSeats || []).find((x) => x && x.color === color); return s ? s.playerId : null; }
  function isPlayerOnline(color) { const id = seatPlayerId(color); if (!id || /^bot-/.test(id)) return true; return LOBBY.liveIds.has(id); }
  // a seated player offline this long mid-game -> the others get an "End the game" bar
  const ABSENT_MS = 3 * 60 * 1000;
  const offSince = {};   // color -> when this phone first saw them offline (reset when they're back)
  function absentColors() {
    if (!online || !myColor || !state || (state.phase !== 'play' && state.phase !== 'setup')) return [];
    const gone = state.left || [], now = Date.now();
    return state.players.map((p) => p.color).filter((c) => {
      if (c === myColor || gone.includes(c)) return false;
      if (isPlayerOnline(c)) { delete offSince[c]; return false; }
      if (!offSince[c]) offSince[c] = now;
      return now - offSince[c] >= ABSENT_MS;
    });
  }
  function renderPanels() {
    const cupPts = state.cup ? Object.fromEntries(cupTable(state).map((r) => [r.p.color, r.pts])) : null;   // cup points so far, on every corner
    state.players.forEach((p, i) => {
      const el = $('p-' + seatKey(i)); el.style.display = 'flex';
      // during the who-goes-first spinner, no corner shows .active (it would pre-reveal the result)
      el.className = 'corner ' + seatKey(i) + (!ui.spinning && p.color === activeColor() ? ' active' : '') + rpsCornerClass(p.color) + (wtTalking(p.color) ? ' wtalk' : '') + (state.phase === 'ended' && p.color === state.winner ? ' vwinner' : '');
      // tint the panel with the player's colour
      const pc = PCOLOR[p.color];
      if (PHX) { el.style.setProperty('--pc', pc); el.style.setProperty('--pl', p.color === 'yellow' ? '#e3a514' : pc); el.style.background = ''; }   // the House fade lives in the Phoenicia stylesheet
      else el.style.background = `linear-gradient(${hexA(pc, 0.92)}, ${hexA(pc, 0.62)}), var(--wood-tex)`;
      el.style.backgroundSize = 'cover';
      // you see your OWN victory-point cards in your star total; opponents stay public (VP cards are secret).
      // online -> your seat; offline pass-and-play -> whoever's turn it is sees their own.
      const vp = C.victoryPoints(state, p.color, state.phase === 'ended' || (online ? p.color === myColor : p.color === activeColor()));
      const cards = RES.reduce((n, r) => n + p.resources[r], 0) - lagTot(p.color) + outTot(p.color);   // total walks with the card animation
      const dev = p.devCards.length + p.newDevCards.length;
      const road = C.longestRoadLength(state, p.color);
      const bdg = (HUD.badge) || {};
      // one stacked stat = real icon + count (emoji fallback); highlight when this
      // player holds Longest Road / Largest Army.
      const stat = (src, val, emoji, title, hot, red) =>
        `<div class="pstat${hot ? ' hot' : ''}${red ? ' over' : ''}" title="${title}">${src ? `<img src="${src}" alt="">` : emoji}<b>${val}</b></div>`;
      const avSrc = seatAvatarSrc(p, i);
      const av = avSrc ? `<img src="${avSrc}" alt="" onerror="this.outerHTML='${escapeHtml(p.name[0] || '?')}'">` : escapeHtml(p.name[0] || '?');
      const flagged = !!(state.sv && state.sv.flags && state.sv.flags.indexOf(p.color) >= 0);   // raised the white flag
      // dice appear at the active player's corner once they've rolled this turn
      const di = (!ui.diceRevealing && p.color === activeColor() && state.dice && state.phase === 'play')
        ? `<div class="pdice">${diceFaces(state.dice)}</div>` : '';
      // offerer's view: each responder's trade answer rides on their portrait (✓ / ✗ / ? counter / …).
      // Tap an accepted or countered one to review terms + confirm; a declined one isn't tappable.
      let tbadge = '';
      const ptr = state.pendingTrade;
      if (online && myColor && ptr && ptr.from === myColor && p.color !== myColor) {
        const acc = ptr.acceptedBy.includes(p.color), dec = ptr.declinedBy.includes(p.color), ctr = ptr.counters && ptr.counters[p.color];
        const cls = ctr ? 'counter' : (acc ? 'acc' : (dec ? 'dec' : 'wait'));
        const ico = ctr ? '?' : (acc ? '✓' : (dec ? '✗' : '…'));
        const tap = (acc || ctr) ? ` onclick="CATAN.tradeViewResponse('${p.color}')"` : '';
        tbadge = `<div class="tbadge ${cls}"${tap}>${ico}</div>`;
      }
      // your OWN corner gets a 💬 bubble to open quick chat (online seated players only)
      // your own corner (always bottom-left): 😀 emojis and 💬 texts, beside the walkie-talkie's 🎤 (v213)
      const trayOn = (m) => ($('emotray') && trayMode === m ? ' on' : '');
      if (online && myColor && p.color === myColor) el.classList.add('haschat');   // v237: was .corner.bl:has(.pemo)
      const chatBtn = (online && myColor && p.color === myColor) ? `<button class="pemo${trayOn('emo')}" onclick="event.stopPropagation();CATAN.openTray('emo')" aria-label="Emojis">${EMO_ICON}</button><button class="pchat${trayOn('txt')}" onclick="event.stopPropagation();CATAN.openTray('txt')" aria-label="Texts">${CHAT_ICON}</button>` : '';
      // unread dot: a new message from another player, not yet reviewed (tap their portrait to see it)
      const dot = (online && p.color !== myColor && UNREAD[p.color]) ? `<span class="pmsgdot"></span>` : '';
      // tap any online player's portrait to review their recent messages
      const pid = online ? seatPlayerId(p.color) : null;
      const watching = online && !myColor && state.phase !== 'ended';   // a watcher: tap a player = look at their cards
      const tap = watching ? ` onclick="CATAN.specView('${p.color}')"` : online ? (p.color === myColor && voiceOn() && !LIVE.room ? ` onclick="CATAN.voiceCard(this)"` : ` onclick="CATAN.showMsgs('${p.color}')"`) : '';
      const viewing = watching && p.color === ((specView && state.players.some((x) => x.color === specView)) ? specView : activeColor()) ? '<span class="pviewing">👁 viewing</span>' : '';
      // online/offline status dot on the portrait (online games only) — greys out if they left the app
      const off = online && !isPlayerOnline(p.color);
      // v225: with voice, the mic/camera badges sit in the plaque's name row (off the picture, and out of the
      // phone's camera cutout, which in landscape is always mid-height on a side edge)
      // top-row seats (5-6 players) keep the badges on the picture: their plaques are too narrow for a badge row, and
      // up there they are far from the camera cutout (which is why v225 moved them off the picture)
      const vbs = pid ? voiceBadges(pid) : '', vrow = !!(vbs && document.body.classList.contains('vlive')) && !TOP_ROW[seatKey(i)];
      const statusDot = online ? `<span class="pstatus ${off ? 'off' : 'on'}" title="${off ? 'Offline' : 'Online'}"></span>` : '';
      const wtb = wtCornerBits(p.color);
      el.innerHTML = `${di}${tbadge}${chatBtn}${dot}${viewing}${wtb.mic}
        <div class="pcol">${stat(bdg.res, cards, '🃏', 'Resource cards', false, cards > 7)}${stat(bdg.card, dev, '🎴', 'Development cards')}${stat(bdg.vp, vp, '⭐', 'Victory points')}${stat(bdg.army, p.playedKnights, '⚔️', PHX ? 'Marines played' : 'Knights played', p.hasLargestArmy)}${stat(bdg.road, road, '🛣️', 'Longest road', p.hasLongestRoad)}</div>
        <div class="pport"${tap}><div class="pava${flagged ? ' flagged' : ''}${off ? ' offline' : ''}"${pid ? ` data-vid="${pid}"` : ''} style="border-color:${PCOLOR[p.color]}">${av}${statusDot}${pid ? (vrow ? '' : vbs) + voiceTag(pid) : ''}</div>${PHX ? `<img class="pcrest" src="${crestSrc(p.color)}" alt="">` : ''}${wtb.badge}${vrow ? `<div class="pname prow"><span class="nm">${escapeHtml(p.name)}</span><span class="vrow">${vbs}</span></div>` : `<div class="pname">${escapeHtml(p.name)}${PHX ? `<span class="phouse">${HOUSE[p.color]}</span>` : ''}</div>`}</div>${flagged ? (p.color === myColor && online ? '<span class="pflag mine" title="Lower your white flag" onclick="event.stopPropagation();CATAN.flagTap()">🏳️</span>' : '<span class="pflag">🏳️</span>') : ''}${luckStrip(p)}${robbedPill(p.color)}${cupPts ? `<span class="pcup" title="Cup points">🏆<b>${cupPts[p.color]}</b></span>` : ''}`;
    });
    renderWatchRail();
    voiceMountVideos();   // live camera pictures survive the corner re-render
    // which game of the cup this is, under the banner
    let pill = $('cuppill');
    if ((state.cup || state.friendly) && state.phase !== 'ended') {
      if (!pill) { pill = document.createElement('div'); pill.id = 'cuppill'; document.body.appendChild(pill); }
      pill.innerHTML = state.cup ? `🏆 ${escapeHtml(cupTitle(state.cup))} · game <span class="rpsn">${state.cup.n}</span> of <span class="rpsn">${state.cup.games}</span>${state.friendly ? ' · 🤝 friendly' : ''}`
        : PRACTICE.on ? '🧪 Practice game · only you see this' : '🤝 Friendly game · not in stats';
      if (state.tc) pill.innerHTML += ` · ⏳ <span class="rpsn">${state.tc.s}</span> s turns`;
    } else if (pill) pill.remove();
    document.body.classList.toggle('hascuppill', !!$('cuppill'));
    const usedSeats = {}; state.players.forEach((_, i) => { usedSeats[seatKey(i)] = 1; });
    ALL_SEATS.forEach((k) => { if (!usedSeats[k]) { const el = $('p-' + k); if (el) el.style.display = 'none'; } });
    document.body.classList.toggle('np5', state.players.length === 5); document.body.classList.toggle('np6', state.players.length === 6);   // layout D sizing (index.html)
    fitDockSoon();
    if (state.players.length >= 5) setTimeout(fitDockSoon, 400);   // vNEXT: again once the player-up plaque has grown (.35 s), so the far-right top seat's dice clear the menu at once
  }
  // v221: with the bigger voice corners, keep the bottom bar (your resources, or the watcher's strip) between the
  // two bottom corners and their luck gauges, so nothing from a corner sits on it. Squeezes the gaps first.
  let fitDockQ = 0;   // v237: many redraws in one frame share one fit
  function fitDockSoon() { if (fitDockQ) return; fitDockQ = requestAnimationFrame(() => { fitDockQ = 0; fitDock(); }); }
  function fitDock() {
    // v237: READ everything first, then WRITE once, and skip when nothing moved. The old version reset styles, measured,
    // set, measured again in a loop, every second and after every redraw: each measure forced a full page layout
    // (1.6 s of the busy time in a 26-move replay on a slowed Pixel 7).
    const d = $('dock'), h = $('hand'); if (!d || !h) return;
    const W = window.innerWidth, vl = !!state && document.body.classList.contains('vlive');
    // reads
    const m = $('radialtab'), et = $('endtab');
    let mr = m && m.offsetWidth ? m.getBoundingClientRect() : null;
    if (mr && et && et.offsetWidth) { const er = et.getBoundingClientRect(); mr = { left: Math.min(mr.left, er.left), top: Math.min(mr.top, er.top), bottom: Math.max(mr.bottom, er.bottom) }; }   // the right dice clear End turn too
    const dice = [...document.querySelectorAll('.corner.tr .pdice, .corner.br .pdice, .corner.sd .pdice')].map((x) => ({ x, r: x.getBoundingClientRect(), ml: parseFloat(x.style.marginLeft) || 0 }));
    let lim = 0;
    if (vl) document.querySelectorAll('.corner.bl, .corner.br').forEach((c) => {
      if (c.style.display === 'none' || !c.offsetWidth) return;
      [c, c.querySelector('.pluck')].forEach((e) => { if (!e) return; const r = e.getBoundingClientRect(); if (r.width) lim = Math.max(lim, c.classList.contains('bl') ? r.right : W - r.left); });
    });
    const spec = !!h.querySelector('.spechand'), kids = spec ? [] : [...h.children];
    const cs = kids.length ? getComputedStyle(h) : null;
    const pad = cs ? (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.borderRightWidth) || 0) : 0;
    const kw = kids.reduce((a, k) => a + k.getBoundingClientRect().width, 0);
    const sel = h.querySelector('.specsel'), selMore = !!sel && sel.scrollWidth > sel.clientWidth + 2;
    // writes (only when they change)
    const set = (el, k, v) => { if (el.style[k] !== v) el.style[k] = v; };
    dice.forEach(({ x, r, ml }) => {
      let want = '';
      if (mr) { const right = r.right - ml; if (right > mr.left - 6 && r.bottom > mr.top - 4 && r.top < mr.bottom + 4) want = -(right - mr.left + 8) + 'px'; }
      set(x, 'marginLeft', want);
    });
    if (!vl || !lim) { set(d, 'maxWidth', ''); set(h, 'gap', ''); set(h, 'paddingLeft', ''); set(h, 'paddingRight', ''); return; }
    const room = W - 2 * (lim + 8);
    set(d, 'maxWidth', room + 'px');
    if (!spec) {
      let gap = 10, sidePad = 38;
      for (const g of [30, 24, 18, 14, 10]) { if (kw + g * Math.max(0, kids.length - 1) + 2 * 38 + pad <= room) { gap = g; break; } gap = g; }
      if (kw + gap * Math.max(0, kids.length - 1) + 2 * 38 + pad > room) sidePad = 12;
      set(h, 'gap', gap + 'px'); set(h, 'paddingLeft', sidePad === 38 ? '' : sidePad + 'px'); set(h, 'paddingRight', sidePad === 38 ? '' : sidePad + 'px');
      if (sidePad === 12 && h.scrollWidth > room) { set(h, 'paddingLeft', '6px'); set(h, 'paddingRight', '6px'); }   // one check, only on the tightest phones
    }
    if (sel) sel.classList.toggle('more', selMore);
  }
  window.addEventListener('resize', () => fitDockSoon());
  // the bottom corners can shift after a redraw (a photo or font arriving, a badge row appearing): re-fit every second too
  setInterval(() => { if (state && document.body.classList.contains('vlive') && document.body.classList.contains('ingame') && !document.hidden) fitDock(); }, 2000);   // v237: reads only unless something moved

  // times robbed, as a number on a tag hanging off the corner's inner edge (from the first robbery on)
  const robbedSeen = {}, robbedBumpAt = {};
  // who robbed whom, read from the engine's log (every steal since the game began, so games started on an
  // older version are complete too). One source for the pill, the sheet, dice stats, the award and the narrator.
  let robMemo = { key: null, m: null };
  function robberyMatrix(st) {
    st = st || state;
    const log = (st && st.log) || [], key = log.length + ':' + (log[0] || '') + ':' + st.players.map((p) => p.name).join(',');
    if (robMemo.key === key) return robMemo.m;
    const byName = {}; st.players.forEach((p) => { byName[p.name] = p.color; });
    const m = {};   // victim -> thief -> times
    log.forEach((l) => {
      const x = l.match(/^(.*) stole a card from (.+)\.$/); if (!x) return;
      const t = byName[x[1]], v = byName[x[2]]; if (!t || !v) return;
      (m[v] = m[v] || {})[t] = (m[v][t] || 0) + 1;
    });
    robMemo = { key, m };
    return m;
  }
  function robbedCount(color, st) { return Object.values(robberyMatrix(st)[color] || {}).reduce((a, b) => a + b, 0); }
  function robberImg(cls) { return ASSETS.robber ? `<img class="${cls || ''}" src="${ASSETS.robber}" alt="">` : '🦹'; }
  // tap a pill: who robbed whom this game (the tapped player first)
  function openRobberies(focus) {
    const P = state.players, m = robberyMatrix();
    const dot = (c) => `<span class="dot" style="background:${PCOLOR[c]}"></span>`;
    const nm = (c) => escapeHtml((P.find((p) => p.color === c) || {}).name || '?');
    const victims = P.map((p) => ({ c: p.color, by: m[p.color] || {}, n: robbedCount(p.color) })).filter((v) => v.n)
      .sort((a, b) => ((b.c === focus) - (a.c === focus)) || b.n - a.n);
    if (!victims.length) { showOverlay(`<div class="robsheet"><h3>${robberImg()} Who robbed who</h3><p class="muted" style="text-align:center">Nobody has been robbed yet.</p><button class="btn full" onclick="CATAN.close()">Done</button></div>`); return; }
    const thieves = P.map((p) => ({ c: p.color, n: victims.reduce((a, v) => a + (v.by[p.color] || 0), 0) })).sort((a, b) => b.n - a.n);
    let pair = null;
    victims.forEach((v) => Object.entries(v.by).forEach(([t, n]) => { if (!pair || n > pair.n) pair = { t, v: v.c, n }; }));
    const heads = `<div class="rbheads">`
      + (() => {   // a tie names everyone level at the top
        const top = thieves.filter((t) => t.n === thieves[0].n && t.n > 0);
        const who = top.length > 2 ? top.map((t) => dot(t.c)).join('') + `<span>${top.length}-way tie</span>` : top.map((t) => dot(t.c) + nm(t.c)).join(' & ');
        return `<div class="rbhead"><span class="rbl">Top thief</span><b>${who}</b><span class="rbs">${thieves[0].n} robber${thieves[0].n === 1 ? 'y' : 'ies'}${top.length > 1 ? ' each' : ''}</span></div>`;
      })()
      + (pair && pair.n > 1 ? `<div class="rbhead"><span class="rbl">Picked on most</span><b>${dot(pair.v)}${nm(pair.v)}</b><span class="rbs">by ${nm(pair.t)} · ${pair.n} times</span></div>` : '')
      + `</div>`;
    const rows = victims.map((v) => `<div class="rbrow${v.c === focus ? ' focus' : ''}"><div class="rbwho">${dot(v.c)}<b>${nm(v.c)}</b><span>robbed ${v.n}×</span></div>`
      + `<div class="rbby">by ${Object.entries(v.by).sort((a, b) => b[1] - a[1]).map(([t, n]) => `<span class="rbchip">${dot(t)}${nm(t)} ${n}</span>`).join('')}</div></div>`).join('');
    showOverlay(`<div class="robsheet"><h3>${robberImg()} Who robbed who</h3>${heads}${rows}<button class="btn full" onclick="CATAN.close()">Done</button></div>`);
    const o = $('overlay'); if (o) o.onclick = (e) => { if (e.target === o) CATAN.close(); };
  }
  function robbedPill(color) {
    const n = robbedCount(color);
    if (!n) { robbedSeen[color] = 0; return ''; }
    if (robbedSeen[color] != null && n > robbedSeen[color]) robbedBumpAt[color] = Date.now();   // went up -> shake it
    robbedSeen[color] = n;
    // the corners repaint often mid-animation: resume the shake where it was (negative delay) instead of restarting it
    const since = Date.now() - (robbedBumpAt[color] || 0), bump = since < 700;
    return `<span class="probbed${bump ? ' bump' : ''}"${bump ? ` style="animation-delay:-${since}ms"` : ''} title="Robbed ${n}×" onclick="event.stopPropagation();CATAN.robberies('${color}')">${robberImg()}<b>${n}</b></span>`;   // the board's own robber figure; tap -> who robbed who
  }
  // ---- luck meter: cards the dice paid each player vs what fair dice would have paid (engine: tally.cardsGot /
  // cardsFair, and luckLog after every roll). Games started before v205 have no log -> no meter.
  const LUCK_WARM_ROUNDS = 2, LUCK_FULL = 5;   // the first 2 rounds are too few rolls to mean anything; the bar is full at 5 cards
  function luckOf(color) { const t = state.tally && state.tally[color]; return t && t.cardsFair != null ? t.cardsGot - t.cardsFair : 0; }
  function luckWarm() { return (state.luckLog || []).length < LUCK_WARM_ROUNDS * state.players.length; }
  function fmtLuck(v) { const n = Math.round(v); return n > 0 ? '+' + n : n < 0 ? '−' + (-n) : '0'; }
  // the meter's own icon: a pair of 3D dice (never a real die face, which reads as "what was rolled")
  function luckIcon(cls) {
    const die = (dx, dy) => {
      const P = (pts) => pts.map(([x, y]) => `${x + dx},${y + dy}`).join(' ');
      const pip = (x, y) => `<circle cx="${x + dx}" cy="${y + dy}" r="0.95" fill="#3a240c"/>`;
      return `<polygon points="${P([[0, 4], [5, 1.5], [10, 4], [5, 6.5]])}" fill="#fff6df"/>`
        + `<polygon points="${P([[0, 4], [5, 6.5], [5, 12.5], [0, 10]])}" fill="#e6cf9c"/>`
        + `<polygon points="${P([[5, 6.5], [10, 4], [10, 10], [5, 12.5]])}" fill="#c49a4a"/>`
        + `<path d="M${P([[0, 4], [5, 1.5], [10, 4], [10, 10], [5, 12.5], [0, 10]])}Z M${P([[0, 4], [5, 6.5], [10, 4]])} M${P([[5, 6.5], [5, 12.5]])}" fill="none" stroke="#3a240c" stroke-width="0.8" stroke-linejoin="round"/>`
        + pip(5, 4) + pip(1.8, 6.6) + pip(3.3, 9.9) + pip(6.4, 7.2) + pip(7.5, 8.3) + pip(8.6, 9.4);
    };
    return `<svg class="${cls || 'lkico'}" viewBox="-0.5 -0.5 19.5 17" aria-hidden="true">${die(8.5, 0)}${die(0, 3.5)}</svg>`;
  }
  function luckStrip(p) {
    if (!state.luckLog || state.phase === 'setup') return '';
    const warm = luckWarm(), v = warm ? 0 : luckOf(p.color), n = Math.round(v);
    const fill = n ? `<i class="${n > 0 ? 'up' : 'down'}" style="--lk:${(Math.min(Math.abs(v) / LUCK_FULL, 1) * 50).toFixed(1)}%"></i>` : '';   // --lk: a height, or a width on the flat top-row gauge
    return `<span class="pluck${warm ? ' warm' : ''}" title="Dice luck" onclick="event.stopPropagation();CATAN.luck('${p.color}')">${luckIcon()}<span class="lkbar">${fill}</span><b>${warm ? '·' : fmtLuck(v)}</b></span>`;
  }
  // a word for the number, matching the end-of-game awards at the far ends
  function luckVerdict(v, warm) {
    if (warm) return ['Too early to tell', ''];
    const a = Math.abs(v);
    if (a < 1) return ['Right on average', ''];
    if (v > 0) return [a >= AWARD_MIN_LUCK_CARDS ? 'Blessed by the dice' : a >= 3 ? 'Lucky' : 'A little lucky', 'up'];
    return [a >= AWARD_MIN_LUCK_CARDS ? 'Cursed by the dice' : a >= 3 ? 'Unlucky' : 'A little unlucky', 'down'];
  }
  function openLuck(focus) {
    luckScrub = null;
    const P = state.players, log = state.luckLog || [], rolls = state.rolls || [];
    const fp = P.find((p) => p.color === focus) || P[0]; focus = fp.color;
    const mine = (c) => online && c === myColor;
    const nm = (c) => escapeHtml((P.find((p) => p.color === c) || {}).name || '?');
    const t = (state.tally || {})[focus] || {}, raw = luckOf(focus), v = Math.round(raw), warm = luckWarm();
    const them = mine(focus) ? 'you' : nm(focus), cards = (k) => `${k} card${k === 1 ? '' : 's'}`;
    const [word, tone] = luckVerdict(v, warm);
    const say = warm ? `Only ${log.length} roll${log.length === 1 ? '' : 's'} so far. The gauge wakes up after round ${LUCK_WARM_ROUNDS}.`
      : v > 0 ? `The dice have paid ${them} <b>${cards(v)} more</b> than average dice would have.`
      : v < 0 ? `The dice have paid ${them} <b>${cards(-v)} fewer</b> than average dice would have.`
      : `The dice have paid ${them} just what average dice would have.`;
    const pos = 50 + Math.max(-1, Math.min(1, raw / LUCK_FULL)) * 50;   // marker on the -5..+5 scale
    const hfill = Math.round(raw) ? `<i class="${raw > 0 ? 'up' : 'down'}" style="${raw > 0 ? 'left:50%' : `left:${pos}%`};width:${Math.abs(pos - 50)}%"></i>` : '';
    const hero = `<div class="lkhero">
        <div class="lkwho"><i style="background:${PCOLOR[focus]}"></i>${nm(focus)}${mine(focus) ? ' <span>(you)</span>' : ''}</div>
        <div class="lkbig ${warm ? '' : tone}">${fmtLuck(raw)}</div>
        <div class="lkword ${warm ? '' : tone}">${word}</div>
        <div class="lkscale"><span class="lkhbar">${hfill}<em style="left:${pos}%"></em></span><span class="lkends"><span>unlucky</span><span>fair</span><span>lucky</span></span></div>
        <p class="lksay">${say}</p>
        ${t.cardsFair != null ? `<div class="lktiles"><div><b>${t.cardsGot}</b><span>cards the dice paid</span></div><div><b>${Math.round(t.cardsFair)}</b><span>with average dice</span></div></div>` : ''}
      </div>`;
    const chips = P.map((p) => `<span class="lkchip${p.color === focus ? ' on' : ''}" onclick="CATAN.luck('${p.color}')"><i style="background:${PCOLOR[p.color]}"></i>${nm(p.color)}${mine(p.color) ? ' (you)' : ''} <b>${fmtLuck(luckOf(p.color))}</b></span>`).join('');
    // the chart: everyone's luck after every roll; the focused player bold, the rest faint behind
    const W = 520, H = 196, l = 30, r = 84, tp = 8, bt = 22, n = log.length;
    let chart = `<div class="lkempty">The chart starts with the first roll.</div>`;
    if (n) {
      const val = (i, k) => (i === 0 ? 0 : log[i - 1][k + 1] / 10);   // point 0 = the start, before any roll
      let R = 4; log.forEach((e) => e.slice(1).forEach((x) => { R = Math.max(R, Math.ceil(Math.abs(x) / 20) * 2); }));
      const X = (i) => l + i * (W - l - r) / n, Y = (y) => tp + (R - y) * (H - tp - bt) / (2 * R);
      const o = [`<rect x="${l}" y="${tp}" width="${W - l - r}" height="${Y(0) - tp}" fill="#4caf50" opacity=".07"/><rect x="${l}" y="${Y(0)}" width="${W - l - r}" height="${H - bt - Y(0)}" fill="#5c7bbd" opacity=".09"/>`];
      const step = R > 6 ? 4 : 2;
      for (let y = -R; y <= R; y += step) if (y) o.push(`<line x1="${l}" x2="${W - r}" y1="${Y(y)}" y2="${Y(y)}" stroke="#d8c49a" stroke-opacity=".1"/><text x="${l - 6}" y="${Y(y) + 4}" text-anchor="end" font-size="12" fill="#a8916a">${fmtLuck(y)}</text>`);
      o.push(`<line x1="${l}" x2="${W - r}" y1="${Y(0)}" y2="${Y(0)}" stroke="#fff3d6" stroke-opacity=".55" stroke-dasharray="5 4"/><text x="${l - 6}" y="${Y(0) + 4}" text-anchor="end" font-size="12" fill="#d8c49a">0</text><text x="${l + 5}" y="${Y(0) - 5}" font-size="11.5" fill="#d8c49a" opacity=".8">average dice</text>`);
      const per = P.length, rounds = Math.ceil(n / per), every = Math.max(1, Math.ceil(rounds / 8));
      for (let k = 0; k < rounds; k++) {
        if (k) o.push(`<line x1="${X(k * per)}" x2="${X(k * per)}" y1="${tp}" y2="${H - bt}" stroke="#d8c49a" stroke-opacity=".07"/>`);
        if (k % every === 0) o.push(`<text x="${X(Math.min(k * per + per / 2, n))}" y="${H - 6}" text-anchor="middle" font-size="12" fill="#a8916a">${k ? '' : 'Round '}${k + 1}</text>`);
      }
      const order = P.map((p, k) => k).filter((k) => P[k].color !== focus).concat(P.findIndex((p) => p.color === focus));
      order.forEach((k) => {
        const on = P[k].color === focus, pts = [];
        for (let i = 0; i <= n; i++) pts.push(`${X(i).toFixed(1)} ${Y(val(i, k)).toFixed(1)}`);
        o.push(`<path d="M${pts.join(' L')}" fill="none" stroke="${PCOLOR[P[k].color]}" stroke-width="${on ? 3.5 : 2}" stroke-linejoin="round" stroke-linecap="round" opacity="${on ? 1 : 0.4}"/>`
          + `<circle cx="${X(n)}" cy="${Y(val(n, k))}" r="${on ? 5 : 3.5}" fill="${PCOLOR[P[k].color]}" stroke="#1a0e04" stroke-width="2"/>`);
      });
      let last = -99;   // end labels, nudged apart so they never overlap
      P.map((p, k) => ({ p, y: Y(val(n, k)), v: val(n, k) })).sort((a, b) => a.y - b.y).forEach((e) => {
        const y = Math.max(e.y, last + 15); last = y;
        o.push(`<text x="${X(n) + 9}" y="${y + 4.5}" font-size="13" font-weight="${e.p.color === focus ? 800 : 600}" fill="${e.p.color === focus ? '#fff3d6' : '#b89f74'}">${nm(e.p.color)} ${fmtLuck(e.v)}</text>`);
      });
      o.push(`<g id="lkcur" style="display:none"><line id="lkcl" y1="${tp}" y2="${H - bt}" stroke="#fff3d6" stroke-opacity=".6"/>${P.map((p, k) => `<circle id="lkc${k}" r="4" fill="${PCOLOR[p.color]}" stroke="#1a0e04" stroke-width="1.5"/>`).join('')}</g>`);
      chart = `<svg class="lkchart" id="lkchart" viewBox="0 0 ${W} ${H}">${o.join('')}</svg><div class="lkread" id="lkread">Drag along the chart to replay any roll</div>`;
      luckScrub = { X, Y, val, n, l, r, W, off: rolls.length - n };
    }
    showOverlay(`<div class="lkhead">${luckIcon()}<span>Dice luck</span><button class="lkx" onclick="CATAN.close()" aria-label="Close">✕</button></div>
      <div class="lkgrid">${hero}<div class="lkside"><div class="lkchips">${chips}</div>${chart}</div></div>
      <div class="lkhow"><b>How it's worked out:</b> every roll, each settlement next to the number rolled earns 1 card and each city 2. We compare what the dice paid with what an average roll pays. Trades, ports and the robber don't count.</div>`);
    const o = $('overlay'); if (o) { o.onclick = (e) => { if (e.target === o) CATAN.close(); }; const sh = o.querySelector('.sheet'); if (sh) sh.classList.add('lucksheet'); }
    const svg = $('lkchart'); if (!svg || !luckScrub) return;
    const move = (e) => {
      const S = luckScrub, b = svg.getBoundingClientRect(), x = (e.clientX - b.left) * S.W / b.width;
      const i = Math.max(1, Math.min(S.n, Math.round((x - S.l) / ((S.W - S.l - S.r) / S.n))));
      $('lkcur').style.display = ''; const cl = $('lkcl'); cl.setAttribute('x1', S.X(i)); cl.setAttribute('x2', S.X(i));
      P.forEach((p, k) => { const c = $('lkc' + k); c.setAttribute('cx', S.X(i)); c.setAttribute('cy', S.Y(S.val(i, k))); });
      const e0 = log[i - 1], roller = P[e0[0]], rolled = rolls[i - 1 + S.off];
      $('lkread').innerHTML = `<span>Round ${Math.ceil(i / P.length)} · ${roller ? nm(roller.color) : '?'} rolled <b>${rolled != null ? rolled : '?'}</b></span>`
        + P.map((p, k) => `<span><i style="background:${PCOLOR[p.color]}"></i>${nm(p.color)} <b>${fmtLuck(S.val(i, k))}</b></span>`).join('');
    };
    svg.addEventListener('pointerdown', (e) => { move(e); try { svg.setPointerCapture(e.pointerId); } catch (_) {} });
    svg.addEventListener('pointermove', move);
  }
  let luckScrub = null;
  // ---- coach marks: dim the screen, spotlight a real element, a bubble pointing at it (one-time feature tours) ----
  let coach = null;   // { steps: [{ target(), html, last? }], i, onDone, timer }
  function coachStart(steps, onDone) {
    coachEnd(false);
    coach = { steps, i: 0, onDone, timer: setInterval(coachPlace, 300) };
    window.addEventListener('resize', coachPlace);
    coachPaint();
  }
  function coachEnd(done) {
    if (!coach) return;
    const c = coach; coach = null; clearInterval(c.timer); window.removeEventListener('resize', coachPlace);
    const el = $('coach'); if (el) el.remove();
    if (done && c.onDone) c.onDone();
  }
  function coachPaint() {
    let el = $('coach');
    if (!el) { el = document.createElement('div'); el.id = 'coach'; el.innerHTML = '<div class="coachspot"></div><div class="coachtip"></div>'; document.body.appendChild(el); }
    const st = coach.steps[coach.i], last = coach.i === coach.steps.length - 1;
    const dots = coach.steps.map((_, k) => `<i class="${k === coach.i ? 'on' : ''}"></i>`).join('');
    const tip = el.querySelector('.coachtip');
    tip.innerHTML = `<div class="coacharrow"></div>${st.html}<div class="coachfoot"><span class="coachdots">${dots}</span>`
      + (last ? '' : `<button class="coachskip" onclick="CATAN.coach('skip')">Skip</button>`)
      + (st.alt ? `<button class="coachalt" onclick="CATAN.coach('alt')">${st.alt}</button>` : '')
      + `<button class="coachnext" onclick="CATAN.coach('next')">${last ? 'Got it' : 'Next'}</button></div>`;
    tip.classList.remove('in'); void tip.offsetWidth; tip.classList.add('in');
    coachPlace();
  }
  function coachPlace() {
    if (!coach) return;
    const st = coach.steps[coach.i], t = st.target && st.target();
    if (!t || !t.getBoundingClientRect().width) { coachEnd(false); return; }   // the thing to point at is gone: try again another time
    const r = t.getBoundingClientRect(), pad = 6, el = $('coach');
    const spot = el.querySelector('.coachspot'), tip = el.querySelector('.coachtip'), arrow = tip.querySelector('.coacharrow');
    Object.assign(spot.style, { left: (r.left - pad) + 'px', top: (r.top - pad) + 'px', width: (r.width + 2 * pad) + 'px', height: (r.height + 2 * pad) + 'px' });
    const tw = tip.offsetWidth, th = tip.offsetHeight, vw = window.innerWidth, vh = window.innerHeight, gap = 16;
    const right = r.left + r.width / 2 < vw / 2;   // point toward the middle of the screen
    const left = right ? r.right + pad + gap : r.left - pad - gap - tw;
    const cy = r.top + r.height / 2, top = Math.max(8, Math.min(vh - th - 8, cy - th / 2));
    Object.assign(tip.style, { left: Math.max(8, Math.min(vw - tw - 8, left)) + 'px', top: top + 'px' });
    tip.classList.toggle('toleft', !right);
    arrow.style.top = Math.max(14, Math.min(th - 14, cy - top)) - 7 + 'px';
  }
  function coachAct(a) {
    if (!coach) return;
    const st = coach.steps[coach.i];
    if (a === 'alt' && st.onAlt) { const f = st.onAlt; coachEnd(true); f(); return; }
    if (a === 'skip' || coach.i === coach.steps.length - 1) { coachEnd(true); return; }
    coach.i++; coachPaint();
  }
  // the dice-luck tour: your own gauge, what the number means, then someone else's (tap to open the story)
  function luckTour() {
    const P = state.players, meI = Math.max(0, P.findIndex((p) => online && p.color === myColor));
    const other = P.findIndex((p, k) => k !== meI);
    const gauge = (k) => () => document.querySelector('#p-' + seatKey(k) + ' .pluck');
    const you = online && myColor ? 'you' : P[meI].name;
    return [
      { target: gauge(meI), html: `<div class="coachnew">New</div><h4>${luckIcon()} Dice luck</h4>
          <p>This gauge shows how kind the dice have been to ${you}.</p>
          <div class="coachkey"><span><i class="up"></i>Fills up green: lucky</span><span><i class="mid"></i>Middle line: average dice</span><span><i class="down"></i>Fills down blue: unlucky</span></div>` },
      { target: gauge(meI), html: `<h4>What the number means</h4>
          <div class="coachnums"><div><b class="up">+3</b><span>the dice paid 3 more cards than average dice would have</span></div>
          <div><b>0</b><span>right on average</span></div><div><b class="down">−2</b><span>2 fewer cards than average</span></div></div>
          <p class="coachs">It wakes up after round ${LUCK_WARM_ROUNDS}. Before that there are too few rolls to tell.</p>` },
      { target: gauge(other >= 0 ? other : meI), alt: 'Show me', onAlt: () => openLuck(P[other >= 0 ? other : meI].color),
        html: `<h4>Everyone has one</h4><p>Tap any gauge to see who the dice love, and how it changed roll by roll over the game.</p>` },
    ];
  }
  const HUD = ASSETS.hud || {};
  function resIc(r) { return (HUD.res && HUD.res[r]) ? `<img class="ri" src="${HUD.res[r]}" alt="${r}">` : ICON[r]; }
  function resOrb(r, n) {
    if (HUD.res && HUD.res[r]) {
      return `<span class="res"><img src="${HUD.res[r]}" alt="${r}" onerror="this.replaceWith(document.createTextNode('${ICON[r]}'))"><span class="rcount">${n}</span></span>`;
    }
    return `<span class="chip">${iconHTML(r)}${n}</span>`;
  }
  const HAND_ORDER = ['wheat', 'wood', 'ore', 'sheep', 'brick'];   // original app order
  function handBar() {
    // spectator: no hand of their own -> tap any player to inspect that player's resources.
    // Defaults to following whoever's up; the active player's chip carries a turn ring.
    const over = state.phase === 'ended';
    if ((online && !myColor) || over) {
      const ap = activePlayer();
      const viewColor = (specView && state.players.some((x) => x.color === specView)) ? specView : (over ? ((online && myColor) || state.winner) : ap.color);
      const vp = state.players.find((x) => x.color === viewColor) || ap;
      const chips = state.players.map((pl) => {
        const on = pl.color === viewColor, turn = pl.color === ap.color && state.phase !== 'ended';
        return `<button class="specpl${on ? ' on' : ''}${turn ? ' turn' : ''}" onclick="CATAN.specView('${pl.color}')">`
          + `<span class="specdot" style="background:${PCOLOR[pl.color]}"></span>${escapeHtml(pl.name)}</button>`;
      }).join('');
      const orbs = HAND_ORDER.map((r) => resOrb(r, Math.max(0, vp.resources[r]))).join('');
      if (over) {   // final reveal: the hand plus unplayed dev cards (VP cards called out); results via the trophy
        const devs = vp.devCards.concat(vp.newDevCards), vpc = devs.filter((d) => d === 'victory_point').length;
        const dev = `<span class="specdev">🎴 ${devs.length}${vpc ? ` · ⭐ ${vpc} VP` : ''}</span>`;
        return `<div class="spechand specview"><div class="specsel">${chips}</div><div class="specorbs">${orbs}</div>${dev}</div>`;
      }
      // a watcher's bar is just the cards of the player they're looking at: tap a corner to switch (it gets "👁 viewing");
      // your mic/camera and 😀 💬 are on your own face in the sea, and leaving is in the menu ("Stop")
      return `<div class="spechand specview specone"><span class="specwho"><span class="specdot" style="background:${PCOLOR[vp.color]}"></span>${escapeHtml(vp.name)}</span>`
        + `<div class="specorbs">${orbs}</div></div>`;
    }
    // online: show MY hand; pass-and-play: show the active player's
    const p = (online && myColor) ? state.players.find((x) => x.color === myColor) : activePlayer();
    if (!p) return '';
    // slim, original-style: five resource orbs + counts. Each orb honours the per-resource lag so it
    // ticks up/down exactly as that resource's card animates, instead of jumping ahead of the fly.
    return HAND_ORDER.map((r) => resOrb(r, Math.max(0, p.resources[r] - lagRes(p.color, r) + outRes(p.color, r)))).join('');
  }

  // the two dice faces shown at the active player's corner
  function diceFaces(d) {
    const [a, b] = d;
    const roll = animateDice ? ' rolling' : '';
    animateDice = false;
    if (HUD.dice && HUD.dice[a]) {
      return `<img class="d1${roll}" src="${HUD.dice[a]}" alt="${a}"><img class="d2${roll}" src="${HUD.dice[b]}" alt="${b}">`;
    }
    return `<span class="dice">🎲 ${a}+${b}</span>`;
  }
  // only at the very start of a fresh game — not on rejoin/mid-setup
  function isFreshStart(s) {
    return !!s && s.phase === 'setup' && s.setupIndex === 0 && Object.keys(s.settlements || {}).length === 0;
  }
  function isFreshSetup() { return isFreshStart(state); }
  // big 3..2..1 countdown in the centre, then `done()` — runs on every screen at game start
  let cdRunning = false;
  window.catanBusy = () => !!(NET.started || LOBBY.table || cdRunning);   // index.html: no update reload while true   // one countdown at a time; rows arriving meanwhile wait (NET.onRow), the newest is entered
  function showCountdown(done, from, label) {
    const el = $('countdown');
    if (!el) { if (done) done(); return; }
    if (cdRunning) return;
    cdRunning = true; el.classList.toggle('overpod', podOn());   // over the results: dim them behind the number
    let n = from || 3;
    (function step() {
      if (n <= 0) { el.classList.add('hidden'); el.innerHTML = ''; cdRunning = false; if (done) done(); return; }
      el.innerHTML = `${label ? `<div class="cd-label">${label}</div>` : ''}<div class="cd-num">${n}</div>`;   // re-set replays the pop animation
      el.classList.remove('hidden');
      playSound('click', 0.55);
      n--;
      setTimeout(step, aDur(900));
    })();
  }
  // "who goes first" spinner: corners light up around the table, decelerating, and
  // stop on the first player (already decided by the engine, so every device agrees).
  // ui.spinning holds off placement/active-highlight until it lands.
  function showFirstPlayerSpin(done) {
    const n = state.players.length;
    const ti = state.players.findIndex((p) => p.color === activeColor());   // the first player's seat
    if (ti < 0 || n < 2) { if (done) done(); return; }
    ui.spinning = true; renderPanels();   // drop any .active highlight while we spin
    const loops = 2 + Math.floor(Math.random() * 2);   // visual flourish only; the winner is already fixed
    const steps = loops * n + ti + 1;                  // the final highlight lands on ti
    let step = 0;
    const hi = (idx) => { for (let k = 0; k < n; k++) { const el = $('p-' + seatKey(k)); if (el) el.classList.toggle('spin-on', k === idx); } };
    const clear = () => { for (let k = 0; k < n; k++) { const el = $('p-' + seatKey(k)); if (el) el.classList.remove('spin-on', 'spin-win'); } };
    function tick() {
      hi(step % n); playSound('click', 0.35); step++;
      if (step >= steps) {
        const el = $('p-' + seatKey(ti)); if (el) { el.classList.remove('spin-on'); el.classList.add('spin-win'); }
        playSound(FIRST_SND, 0.7); toast(state.players[ti].name + ' goes first!');   // fanfare on landing
        setTimeout(() => { clear(); ui.spinning = false; if (done) done(); }, aDur(1500));
        return;
      }
      const remaining = steps - step;
      const interval = remaining > n + 1 ? 85 : 85 + (n + 1 - remaining) * 75;   // ease-out near the end
      setTimeout(tick, interval * aScale());
    }
    tick();
  }
  // big dice appear in the centre on roll, then fly down to the active corner
  function showDiceReveal(dice) {
    if (!dice || !HUD.dice || !HUD.dice[dice[0]]) { ui.diceRevealing = false; renderPanels(); afterAction(); render(); return; }
    playSound('roll', 0.7);
    const [a, b] = dice;
    const el = $('dicereveal');
    el.innerHTML = `<img class="d1" src="${HUD.dice[a]}" alt="${a}"><img class="d2" src="${HUD.dice[b]}" alt="${b}">`;
    el.classList.remove('hidden');
    el.style.transition = 'none';
    el.style.left = '50%'; el.style.top = '44%';
    el.style.transform = 'translate(-50%,-50%) scale(1)'; el.style.opacity = '1';
    const pi = state.players.findIndex((p) => p.color === activeColor());
    const seatEl = $('p-' + seatKey(pi));
    void el.offsetWidth;  // reflow so the next transition animates
    const ts = (0.55 * aScale()).toFixed(2), os = (0.4 * aScale()).toFixed(2), od = (0.2 * aScale()).toFixed(2);
    setTimeout(() => {
      const r = seatEl.getBoundingClientRect();
      el.style.transition = `left ${ts}s cubic-bezier(.4,0,.5,1), top ${ts}s cubic-bezier(.4,0,.5,1), transform ${ts}s ease, opacity ${os}s ease ${od}s`;
      el.style.left = (r.left + r.width / 2) + 'px';
      el.style.top = (r.top + r.height / 2) + 'px';
      el.style.transform = 'translate(-50%,-50%) scale(0.42)'; el.style.opacity = '0';
    }, aDur(700));
    setTimeout(() => {
      el.classList.add('hidden'); ui.diceRevealing = false;
      // hold each player's card count at the OLD value; every incoming card ticks it up as it lands
      const pm = productionMap(); ui.lag = {}; ui.out = {};
      for (const e of pm) lagIn(e.color, e.resource, e.count);
      renderCounts(); cinematicRoll(); afterAction(); render();
    }, aDur(1300));
  }
  // which producing hex sends which resource to which player on this roll
  function productionMap() {
    if (!state.dice) return [];
    const total = state.dice[0] + state.dice[1];
    if (total === 7) return [];
    const out = [];
    for (const hx of state.board.hexes) {
      if (hx.token !== total || hx.id === state.robberHex) continue;
      const res = hx.terrain;            // terrain name == resource (skip desert)
      if (!RES.includes(res)) continue;
      for (const vid of hx.vertices) {
        const b = state.settlements[vid];
        if (b) out.push({ hx, color: b.owner, resource: res, count: b.type === 'city' ? 2 : 1 });
      }
    }
    return out;
  }
  // animate an icon flying from one screen point to another. Anchored via left/top,
  // animated with transform (which iOS Safari handles reliably) via a keyframe.
  function flyImage(src, sx, sy, tx, ty, delay, opts) {
    if (!src) return;
    opts = opts || {};
    const hw = opts.w ? opts.w / 2 : (opts.card ? 20 : 22), hh = opts.h ? opts.h / 2 : (opts.card ? 28 : 22);
    const img = document.createElement('img');
    img.src = src;
    if (opts.w) img.style.width = opts.w + 'px'; if (opts.h) img.style.height = opts.h + 'px';
    const sc = aScale(), d = delay * sc, dur = (0.95 * sc).toFixed(2);
    const hits = () => {
      if (opts.sound) setTimeout(() => playSound(opts.sound, opts.vol), d);
      if (opts.onlift) setTimeout(opts.onlift, d + 60);                     // card leaves its source
      if (opts.onland) setTimeout(opts.onland, d + Math.round(880 * sc));   // ~when it reaches the panel
    };
    if (opts.arc) {
      // robber: a wrapper carries the point-to-point travel as ONE eased motion (accelerate once,
      // decelerate once — no midpoint stall), while the inner img adds the lift + size hop on top.
      const wrap = document.createElement('div');
      wrap.className = 'flywrap';
      wrap.style.left = (sx - hw) + 'px'; wrap.style.top = (sy - hh) + 'px';
      wrap.style.setProperty('--dx', (tx - sx).toFixed(1) + 'px');
      wrap.style.setProperty('--dy', (ty - sy).toFixed(1) + 'px');
      wrap.style.animation = `robbertravel ${dur}s ${Math.round(d)}ms cubic-bezier(.4,.1,.3,1) both`;
      img.style.animation = `robberhop ${dur}s ${Math.round(d)}ms ease-in-out both`;
      wrap.appendChild(img); document.body.appendChild(wrap);
      hits();
      setTimeout(() => wrap.remove(), d + 1050 * sc);
      return;
    }
    img.className = 'flyres' + (opts.card ? ' fcard' : '');
    img.style.left = (sx - hw) + 'px'; img.style.top = (sy - hh) + 'px';
    img.style.setProperty('--dx', (tx - sx).toFixed(1) + 'px');
    img.style.setProperty('--dy', (ty - sy).toFixed(1) + 'px');
    img.style.animation = `flyto ${dur}s ${Math.round(d)}ms ease both`;
    document.body.appendChild(img);
    hits();
    setTimeout(() => img.remove(), d + 1050 * sc);
  }
  function flyResource(res, sx, sy, tx, ty, delay, onland, onlift) {
    flyImage((HUD.res && HUD.res[res]) || (ASSETS.icons && ASSETS.icons[res]), sx, sy, tx, ty, delay, { sound: 'res_' + res, vol: 0.45, onland, onlift });
  }
  // Per-resource card lag. Displayed count = true − cards still flying IN + cards still flying OUT, so the
  // number walks with the animation: an arriving card ticks the receiver up as it LANDS, a departing card
  // ticks the giver down as it LIFTS. Tracked per (colour,resource) so your OWN hand orbs move one at a
  // time in step with each fly — not just the opponents' total. Set at detection (before the render) so
  // the count never flashes the new value first.
  function lagIn(color, res, n) { if (n > 0) { ui.lag = ui.lag || {}; (ui.lag[color] = ui.lag[color] || {})[res] = (ui.lag[color][res] || 0) + n; } }
  function lagOut(color, res, n) { if (n > 0) { ui.out = ui.out || {}; (ui.out[color] = ui.out[color] || {})[res] = (ui.out[color][res] || 0) + n; } }
  function landCard(color, res) { const m = ui.lag && ui.lag[color]; if (m && m[res] > 0) { m[res]--; renderCounts(); } }
  function liftCard(color, res) { const m = ui.out && ui.out[color]; if (m && m[res] > 0) { m[res]--; renderCounts(); } }
  function clearLag() { const had = (ui.lag && Object.keys(ui.lag).length) || (ui.out && Object.keys(ui.out).length); ui.lag = {}; ui.out = {}; if (had) renderCounts(); }
  function lagTrade(a, b, give, want) { RES.forEach((r) => { lagOut(a, r, give[r] || 0); lagIn(b, r, give[r] || 0); lagIn(a, r, want[r] || 0); lagOut(b, r, want[r] || 0); }); }
  function lagRes(color, res) { return (ui.lag && ui.lag[color] && ui.lag[color][res]) || 0; }
  function outRes(color, res) { return (ui.out && ui.out[color] && ui.out[color][res]) || 0; }
  function sumMap(m) { let t = 0; if (m) for (const k in m) t += m[k]; return t; }
  function lagTot(color) { return sumMap(ui.lag && ui.lag[color]); }
  function outTot(color) { return sumMap(ui.out && ui.out[color]); }
  // repaint both the corner totals AND your own per-resource hand orbs (a card just landed/lifted)
  // v237: a landing/lifting card only changes the resource NUMBER on each corner, so write that in place instead of
  // rebuilding all four corners (a roll paying 7 cards rebuilt them 7 times, badges, pictures and all); the next
  // render() still redraws everything. Falls back to the full redraw if a corner is not laid out as expected.
  function renderCounts() {
    let ok = true;
    state.players.forEach((p) => {
      const el = $('p-' + seatKey(state.players.indexOf(p))), st = el && el.querySelector('.pcol .pstat'), b = st && st.querySelector('b');
      if (!b) { ok = false; return; }
      const cards = RES.reduce((n, r) => n + p.resources[r], 0) - lagTot(p.color) + outTot(p.color);
      if (b.textContent !== String(cards)) b.textContent = cards;
      st.classList.toggle('over', cards > 7);
    });
    if (!ok) renderPanels();
    const h = $('hand'); if (h) h.innerHTML = handBar();
  }
  // screen-pixel position of a hex centre (accounts for viewBox + pan/zoom via the SVG CTM)
  function hexScreenXY(hexId, dyAdj) {
    const svg = $('board');
    if (!svg || !svg.getScreenCTM || !state.board.hexes[hexId]) return null;
    const m = svg.getScreenCTM(); if (!m) return null;
    const hx = state.board.hexes[hexId];
    const pt = svg.createSVGPoint(); pt.x = hx.cx; pt.y = hx.cy + (dyAdj || 0);
    const s = pt.matrixTransform(m);
    return { x: s.x, y: s.y, scale: m.a };
  }
  // fly the robber piece from its old hex to the new one — runs on every screen
  // ---- the robber wears the face of whoever last moved it: the robber's own body (head and hat cut away)
  //      with their photo (or seat portrait) as a big round head. Nothing covers the face, so any photo
  //      works as it is. It stands where the classic robber stands (hex centre, over the number), as before.
  // Geometry in hex units around the hex centre: body box x ±0.39 from y -0.62 (0.78 wide, art 117×173),
  // head circle r 0.31 centred 0.52 above the centre; the whole figure spans x ±0.39, y -0.83 … +0.53.
  const ROB = PHX ? { bx: -0.327, by: -0.62, bw: 0.654, bh: 1.153, hy: -0.592, hr: 0.27, top: -0.862, bot: 0.533 }   // Phoenicia Raider (design/rebrand README)
    : { bx: -0.39, by: -0.62, bw: 0.78, bh: 0.78 * 173 / 117, hy: -0.52, hr: 0.31, top: -0.83, bot: 0.53 };
  const robberBodyImg = new Image();
  robberBodyImg.src = ASSETS.robberBody || 'assets/robber-body.png';
  const robFaceImgs = {};   // preloaded faces, so the flying robber can be drawn the moment it moves
  function robFace(src) { if (src && !robFaceImgs[src]) { const im = new Image(); im.src = src; robFaceImgs[src] = im; } return robFaceImgs[src]; }
  function robberTokenSVG(rb, p, tappable) {
    const src = seatAvatarSrc(p, state.players.indexOf(p)); robFace(src);
    const cx = rb.cx, cy = rb.cy, hx = cx, hy = cy + ROB.hy, r = ROB.hr;
    const face = src
      ? `<image href="${src}" x="${hx - r}" y="${hy - r}" width="${2 * r}" height="${2 * r}" preserveAspectRatio="xMidYMid slice" clip-path="url(#robclip)"/>`
      : `<text x="${hx}" y="${hy + 0.12}" text-anchor="middle" font-size="0.36" font-weight="800" fill="#fff">${escapeHtml((p.name || '?')[0])}</text>`;
    return `<g class="robtoken"${tappable ? ' onclick="CATAN.robberInfo()"' : ''}>`
      + `<clipPath id="robclip"><circle cx="${hx}" cy="${hy}" r="${r}"/></clipPath>`
      + `<image href="${ASSETS.robberBody || 'assets/robber-body.png'}" x="${cx + ROB.bx}" y="${cy + ROB.by}" width="${ROB.bw}" height="${ROB.bh}" preserveAspectRatio="xMidYMid meet"/>`
      + (PHX ? `<circle cx="${hx}" cy="${hy}" r="${r + 0.03}" fill="#d8b25a"/>${face}<circle cx="${hx}" cy="${hy}" r="${r + 0.045}" fill="none" stroke="#0b1d3a" stroke-width="0.03"/></g>`
        : `<circle cx="${hx}" cy="${hy}" r="${r + 0.025}" fill="#2a1a0a"/>${face}`
      + `<circle cx="${hx}" cy="${hy}" r="${r}" fill="none" stroke="#3a1f10" stroke-width="0.03"/></g>`);
  }
  // the same figure drawn to an image for the flying robber (falls back to the classic robber until
  // the body and face images have loaded)
  function robberFlySrc() {
    const p = state.robberBy && state.players.find((x) => x.color === state.robberBy);
    const src = p && seatAvatarSrc(p, state.players.indexOf(p)), fi = robFace(src);
    if (!fi || !fi.complete || !fi.naturalWidth || !robberBodyImg.complete || !robberBodyImg.naturalWidth) return null;
    try {
      const S = 140, W = (ROB.bw) * S, H = (ROB.bot - ROB.top) * S;
      const cv = document.createElement('canvas'); cv.width = Math.round(W); cv.height = Math.round(H);
      const g = cv.getContext('2d'), X = (u) => (u - ROB.bx) * S, Y = (v) => (v - ROB.top) * S;
      g.drawImage(robberBodyImg, X(ROB.bx), Y(ROB.by), ROB.bw * S, ROB.bh * S);
      g.beginPath(); g.arc(X(0), Y(ROB.hy), (ROB.hr + (PHX ? 0.03 : 0.025)) * S, 0, Math.PI * 2); g.fillStyle = PHX ? '#d8b25a' : '#2a1a0a'; g.fill();
      g.save(); g.beginPath(); g.arc(X(0), Y(ROB.hy), ROB.hr * S, 0, Math.PI * 2); g.clip();
      const side = Math.min(fi.naturalWidth, fi.naturalHeight);   // centre-crop to a square (like "slice")
      g.drawImage(fi, (fi.naturalWidth - side) / 2, (fi.naturalHeight - side) / 2, side, side, X(-ROB.hr), Y(ROB.hy - ROB.hr), 2 * ROB.hr * S, 2 * ROB.hr * S);
      g.restore();
      return cv.toDataURL('image/png');
    } catch (_) { return null; }
  }
  function showRobberFly(fromHex, toHex) {
    const finish = () => { ui.robberFlying = false; afterAction(); render(); };
    const a = hexScreenXY(fromHex, -0.08), b = hexScreenXY(toHex, -0.08);
    if (!ASSETS.robber || !a || !b) { finish(); return; }
    // everyone sees the robber lift off its hex, arc across the board, and land on the new one —
    // as the thief's figure when we can draw it, else the classic robber (sized like the one on the board)
    const face = robberFlySrc();
    if (face) {
      const c = (ROB.top + ROB.bot) / 2, a2 = hexScreenXY(fromHex, c), b2 = hexScreenXY(toHex, c);
      flyImage(face, a2.x, a2.y, b2.x, b2.y, 0, { w: ROB.bw * a.scale, h: (ROB.bot - ROB.top) * a.scale, arc: true });
    } else flyImage(ASSETS.robber, a.x, a.y, b.x, b.y, 0, { w: 0.84 * a.scale, h: 0.95 * a.scale, arc: true });
    setTimeout(finish, aDur(1000));   // the arc animates ~0.95s, then the real piece settles at the new hex
  }
  function showResourceFly() {
    const map = productionMap();
    if (!map.length) return;
    const svg = $('board'); if (!svg || !svg.getScreenCTM) return;
    const ctm = svg.getScreenCTM(); if (!ctm) return;
    const STAGGER = 460;   // wider so each resource reads clearly one-at-a-time
    let delay = 0;
    // grouped by player, so each player's resources stream in as a clear sequence
    for (let pi = 0; pi < state.players.length; pi++) {
      const color = state.players[pi].color;
      const panel = $('p-' + seatKey(pi)); if (!panel) continue;
      const r = panel.getBoundingClientRect();
      const tx = r.left + r.width / 2, ty = r.top + r.height / 2;
      for (const e of map) {
        if (e.color !== color) continue;
        for (let k = 0; k < e.count; k++) {
          const pt = svg.createSVGPoint(); pt.x = e.hx.cx; pt.y = e.hx.cy;   // start dead-centre of the terrain
          const s = pt.matrixTransform(ctm);
          flyResource(e.resource, s.x, s.y, tx, ty, delay, () => landCard(color, e.resource));
          delay += STAGGER;
        }
      }
    }
  }
  // discarded cards fly FACE-UP from the player's corner to the bank (board center).
  // discards are public in Catan, so each resource is revealed — the opposite of a steal.
  // discards play one player at a time: while these cards fly, the next discarder
  // isn't prompted; the end callback re-runs afterAction to advance the sequence.
  function showDiscardFly(color, sel) {
    ui.discardAnimating = true;
    const pi = state.players.findIndex((p) => p.color === color);
    const panel = $('p-' + seatKey(pi));
    let delay = 0;
    if (panel) {
      const r = panel.getBoundingClientRect();
      const sx = r.left + r.width / 2, sy = r.top + r.height / 2;
      const svg = $('board');
      const br = svg ? svg.getBoundingClientRect()
                     : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
      const tx = br.left + br.width / 2, ty = br.top + br.height / 2;
      const STAGGER = 260;
      for (const res of RES) {
        for (let k = 0; k < (sel[res] || 0); k++) { flyResource(res, sx, sy, tx, ty, delay, null, () => liftCard(color, res)); delay += STAGGER; }
      }
    }
    setTimeout(() => { ui.discardAnimating = false; afterAction(); render(); }, aDur(delay + 1050));
  }
  // a stolen card flies FACE-DOWN from the victim's corner to the thief's corner
  // (the resource is kept secret — only that something was taken is shown)
  // the buyer's reveal: a "Development Card / X Card bought." dialog (matches the original)
  function showDevBought(card) {
    const o = $('overlay');
    o.innerHTML = `<div class="qdlg">
      <div class="qbanner">Development Card</div>
      <div class="qbody">
        <p class="qtext">${DEV_TITLE[card] || 'Development'} Card bought.</p>
        <button class="devboughtok" onclick="CATAN.devBoughtOk()"><img src="${HUDP}confirm.png" alt="OK"></button>
      </div></div>`;
    o.classList.remove('hidden', 'menu', 'devmode', 'trademode');
    o.classList.add('qmode');
    document.body.classList.remove('trading');
    $('radialtab').classList.add('hidden');   // no left-arrow tab behind the dialog
    endHide();
  }
  // everyone else: a face-down dev card flies from the deck (island centre) to the buyer
  function showDevBuyFly(buyerColor) {
    const pi = state.players.findIndex((p) => p.color === buyerColor);
    const panel = $('p-' + seatKey(pi)); if (!panel) return;
    const r = panel.getBoundingClientRect();
    const px = r.left + r.width / 2, py = r.top + r.height / 2;
    const svg = $('board');
    const br = svg ? svg.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    const cx = br.left + br.width / 2, cy = br.top + br.height / 2;
    playSound('buy', 0.5);
    flyImage((HUDP + 'dev-back.png'), cx, cy, px, py, 0, { card: true, w: 42, h: 58 });
  }
  // year of plenty: the 2 taken cards fly FACE-DOWN from the island centre into your panel
  function showYoPFly(color, resources) {
    const pi = state.players.findIndex((p) => p.color === color);
    const panel = $('p-' + seatKey(pi)); if (!panel) return;
    const r = panel.getBoundingClientRect();
    const px = r.left + r.width / 2, py = r.top + r.height / 2;
    const svg = $('board');
    const br = svg ? svg.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    const cx = br.left + br.width / 2, cy = br.top + br.height / 2;
    playSound('trade', 0.5);
    let d = 0;
    (resources || []).forEach((r2) => { flyImage((HUDP + 'cardback.png'), cx, cy, px, py, d, { card: true, onland: () => landCard(color, r2) }); d += 170; });
  }
  // monopoly: a staged show on EVERY screen (v250). The card is announced in the middle ("Ramzi plays
  // Monopoly / takes every Brick"), then each opponent in turn is ringed with their count and their cards
  // fly FACE-UP one by one into the player's corner while a tally counts up; it ends on "+7 Brick".
  // Non-blocking (pointer-events none) so the turn can carry on; the card counts tick with each fly.
  const RES_NAME = { brick: 'Brick', wood: 'Wood', sheep: 'Sheep', wheat: 'Wheat', ore: 'Ore' };   // as the picker names them
  let monoRun = 0;
  function showMonopolyFly(toColor, res, from) {
    const run = ++monoRun;
    const panelOf = (c) => $('p-' + seatKey(state.players.findIndex((p) => p.color === c)));
    const ctr = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r }; };
    const nameOf = (c) => { const p = state.players.find((x) => x.color === c); return p ? p.name : '?'; };
    const mine = online ? toColor === myColor : false;
    const who = mine ? 'You' : escapeHtml(nameOf(toColor));
    const resImg = (HUD.res && HUD.res[res]) || (ASSETS.icons && ASSETS.icons[res]);
    const rn = RES_NAME[res] || res;
    const total = from.reduce((a, f) => a + f.n, 0);
    const T = aDur;   // every step follows the animation-speed setting
    document.querySelectorAll('.monoshow, .monoring').forEach((e) => e.remove());
    const box = document.createElement('div');
    box.className = 'monoshow';
    box.style.setProperty('--pc', PCOLOR[toColor] || '#e0b64a');
    box.innerHTML = `<img class="mcard" src="${HUDP}dev-monopoly.png" alt="">
      <div class="mtxt"><div class="mhead">Monopoly!</div>
        <div class="mline">${who} ${mine ? 'take' : 'takes'} every</div>
        <div class="mres"><img src="${resImg}" alt=""><span>${rn}</span></div>
        <div class="mtally"><span class="mnum">0</span></div></div>`;
    document.body.appendChild(box);
    playSound('robber', 0.55);   // the "you're being robbed" sound, so it no longer sounds like a Knight
    const tally = box.querySelector('.mtally'), num = box.querySelector('.mnum');
    let got = 0;
    const later = (fn, ms) => setTimeout(() => { if (run === monoRun) fn(); }, ms);
    const finish = (t) => {
      later(() => {
        announce(`${nameOf(toColor)} played Monopoly on ${rn}: ${total ? 'took ' + total + ' 💰' : 'nobody had any 😬'}`);   // announce escapes
        if (total > 0) { num.textContent = '+' + total + ' ' + rn; tally.classList.add('done'); playSound('trade', 0.55); }
        else { tally.innerHTML = `<span class="mnone">Nobody had any ${rn} 😬</span>`; tally.classList.add('on'); }
        const tp = panelOf(toColor);
        if (tp && total > 0) ring(tp, '+' + total, 'gain');
      }, t);
      later(() => { box.classList.add('out'); }, t + T(1500));
      later(() => { box.remove(); document.querySelectorAll('.monoring').forEach((e) => e.remove()); }, t + T(1900));
    };
    // a coloured ring + count badge over a player's corner (an overlay, so a panel re-render can't drop it)
    function ring(panel, label, kind) {
      const r = panel.getBoundingClientRect();
      const el = document.createElement('div');
      el.className = 'monoring ' + kind;
      el.style.left = (r.left - 4) + 'px'; el.style.top = (r.top - 4) + 'px';
      el.style.width = (r.width + 8) + 'px'; el.style.height = (r.height + 8) + 'px';
      el.innerHTML = `<b>${label}</b>`;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), T(kind === 'gain' ? 1900 : 1400));
    }
    let t = T(1500);   // the announcement holds the stage first
    later(() => { box.classList.add('run'); tally.classList.add('on'); }, t - T(250));
    const stag = T(total > 12 ? 160 : 240);
    for (const f of from) {
      const fp = panelOf(f.color);
      if (!fp) continue;
      later(() => ring(fp, f.n ? '−' + f.n : '0', f.n ? 'loss' : 'zero'), t);
      if (!f.n) { t += T(650); continue; }
      later(() => playSound('whoosh', 0.5), t);   // a whoosh as each player who loses cards is hit
      t += T(380);
      for (let i = 0; i < f.n; i++) {
        setTimeout(() => {   // not `later`: a superseded show must still settle the held card counts
          const tp = panelOf(toColor), a = panelOf(f.color);
          if (!tp || !a) { liftCard(f.color, res); landCard(toColor, res); return; }
          const s0 = ctr(a), d0 = ctr(tp);
          if (run !== monoRun) { liftCard(f.color, res); landCard(toColor, res); return; }
          flyImage(resImg, s0.x, s0.y, d0.x, d0.y, 0, { sound: 'res_' + res, vol: 0.35,
            onlift: () => liftCard(f.color, res),
            onland: () => { if (run !== monoRun) return landCard(toColor, res); landCard(toColor, res); got++; num.textContent = '+' + got; tally.classList.remove('bump'); void tally.offsetWidth; tally.classList.add('bump'); } });
        }, t);
        t += stag;
      }
      t += T(520);   // breath before the next player
    }
    finish(t + T(500));
  }
  // a Monopoly from a remote state change: the engine logged "X monopolised R (+N)." in this update
  function detectMonopoly(a, s) {
    if (!a || !s || !s.log) return null;
    for (let i = (a.log ? a.log.length : 0); i < s.log.length; i++) {
      const m = /^(.*) monopolised (\w+) \(\+(\d+)\)\.$/.exec(s.log[i] || '');
      if (!m || RES.indexOf(m[2]) < 0) continue;
      const to = (s.players.find((p) => p.name === m[1]) || {}).color || s.order[s.currentPlayerIndex];
      const res = m[2];
      const from = a.players.filter((p) => p.color !== to).map((pa) => {
        const ps = s.players.find((p) => p.color === pa.color);
        return { color: pa.color, n: Math.max(0, (pa.resources[res] || 0) - ((ps && ps.resources[res]) || 0)) };
      });
      return { res, to, from };
    }
    return null;
  }
  // The card flies victim -> thief. Pass `res` to show it FACE-UP (the thief and the victim
  // know what changed hands); omit it and a face-down cardback flies (everyone else just sees
  // "a card moved from player X"), mirroring real Catan where the steal is secret to the table.
  function showStealFly(victimColor, thiefColor, res, reveal) {
    const vi = state.players.findIndex((p) => p.color === victimColor);
    const ti = state.players.findIndex((p) => p.color === thiefColor);
    const vp = $('p-' + seatKey(vi)), tp = $('p-' + seatKey(ti));
    if (!vp || !tp) return;
    const vr = vp.getBoundingClientRect(), tr = tp.getBoundingClientRect();
    // reveal (thief/victim) shows the card face-up; everyone else sees a face-down cardback. The count
    // callbacks always use the real `res` (state is shared) so both corners + the hand tick correctly.
    const img = (reveal && res && ((HUD.res || {})[res] || (ASSETS.icons || {})[res])) || (HUDP + 'cardback.png');
    flyImage(img, vr.left + vr.width / 2, vr.top + vr.height / 2,
      tr.left + tr.width / 2, tr.top + tr.height / 2, 0, { card: true, sound: 'whoosh', vol: 0.55, onlift: () => liftCard(victimColor, res), onland: () => landCard(thiefColor, res) });
  }
  function sumObj(o) { return RES.reduce((n, r) => n + ((o && o[r]) || 0), 0); }
  // a completed trade: face-down cards fly BOTH ways between the two traders at once
  function showTradeFly(aColor, bColor, giveObj, wantObj) {
    const ia = state.players.findIndex((p) => p.color === aColor);
    const ib = state.players.findIndex((p) => p.color === bColor);
    if (ia < 0 || ib < 0) return;
    const ea = $('p-' + seatKey(ia)), eb = $('p-' + seatKey(ib));
    if (!ea || !eb) return;
    const ra = ea.getBoundingClientRect(), rb = eb.getBoundingClientRect();
    const ax = ra.left + ra.width / 2, ay = ra.top + ra.height / 2, bx = rb.left + rb.width / 2, by = rb.top + rb.height / 2;
    const STAG = 210;
    playSound('trade', 0.5);
    // face-down cardbacks (the swap is secret to the table) but each carries its real resource in the
    // count callbacks, so a -> b cards tick a down / b up per-resource, then b -> a comes back.
    let d = 0;
    RES.forEach((r) => { for (let i = 0; i < ((giveObj && giveObj[r]) || 0); i++) { flyImage((HUDP + 'cardback.png'), ax, ay, bx, by, d, { card: true, onlift: () => liftCard(aColor, r), onland: () => landCard(bColor, r) }); d += STAG; } });
    d += 340;   // brief pause, THEN the return cards come back (sequential, not simultaneous)
    RES.forEach((r) => { for (let i = 0; i < ((wantObj && wantObj[r]) || 0); i++) { flyImage((HUDP + 'cardback.png'), bx, by, ax, ay, d, { card: true, onlift: () => liftCard(bColor, r), onland: () => landCard(aColor, r) }); d += STAG; } });
  }
  // a bank/port trade: the given resources fly to the bank (board centre), then one
  // comes back. Face-up, since a bank trade is open (your own cards at a known ratio).
  function showBankFly(color, giveObj, wantObj, covered) {
    const pi = state.players.findIndex((p) => p.color === color);
    const panel = $('p-' + seatKey(pi)); if (!panel) return;
    const r = panel.getBoundingClientRect();
    const px = r.left + r.width / 2, py = r.top + r.height / 2;
    const svg = $('board');
    const br = svg ? svg.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    const cx = br.left + br.width / 2, cy = br.top + br.height / 2;
    const res = HUD.res || {}, ic = ASSETS.icons || {};
    // observers (covered) see face-down cards so the resource type stays secret; the trader sees them face-up
    const img = (rr) => covered ? (HUDP + 'cardback.png') : (res[rr] || ic[rr]);
    const opt = covered ? { card: true } : {};
    const STAG = 120;
    playSound('trade', 0.5);
    let d = 0;
    RES.forEach((rr) => { for (let i = 0; i < (giveObj[rr] || 0); i++) { flyImage(img(rr), px, py, cx, cy, d, Object.assign({}, opt, { onlift: () => liftCard(color, rr) })); d += STAG; } });
    d += 340;   // all the given cards reach the bank, then your received cards come back
    RES.forEach((rr) => { for (let i = 0; i < (wantObj[rr] || 0); i++) { flyImage(img(rr), cx, cy, px, py, d, Object.assign({}, opt, { onland: () => landCard(color, rr) })); d += STAG; } });
  }
  // detect a confirmed trade from a remote state change (proposer's pendingTrade
  // cleared + resources actually moved) so spectators see the swap animation too
  function detectTrade(a, s) {
    if (!a || !a.pendingTrade || s.pendingTrade) return null;
    const pt = a.pendingTrade;
    const po = a.players.find((p) => p.color === pt.from), pn = s.players.find((p) => p.color === pt.from);
    if (!po || !pn || !RES.some((r) => po.resources[r] !== pn.resources[r])) return null;  // a cancel, not a trade
    let acc = null;
    for (const p of s.players) {
      if (p.color === pt.from) continue;
      const o = a.players.find((x) => x.color === p.color);
      if (o && RES.some((r) => o.resources[r] !== p.resources[r])) { acc = p.color; break; }
    }
    const terms = (acc && pt.counters && pt.counters[acc]) || pt;
    return acc ? { a: pt.from, b: acc, give: terms.give, want: terms.want } : null;
  }
  // a remote discard: a player's pending-discard count dropped + their cards shrank
  function detectDiscard(a, s) {
    if (!a || a.turnPhase !== 'discard') return null;
    for (const ps of s.players) {
      const pa = a.players.find((x) => x.color === ps.color);
      if (!pa) continue;
      if ((a.pendingDiscards[ps.color] || 0) <= (s.pendingDiscards[ps.color] || 0)) continue;
      const sel = {}; let any = false;
      RES.forEach((r) => { const d = (pa.resources[r] || 0) - (ps.resources[r] || 0); if (d > 0) { sel[r] = d; any = true; } });
      if (any) return { color: ps.color, sel };
    }
    return null;
  }
  // a robber steal, inferred from a remote state change: the player on the move gained exactly
  // one card (net) and a single opponent lost that same card. Trades net to zero, rolls/year-of-
  // plenty draw from the bank (no loser), monopoly moves many — so this pattern is steal-specific.
  function detectSteal(a, s) {
    if (!a) return null;
    const tot = (p) => RES.reduce((n, x) => n + (p.resources[x] || 0), 0);
    const thief = s.order[s.currentPlayerIndex];
    const ta = a.players.find((p) => p.color === thief), ts = s.players.find((p) => p.color === thief);
    if (!ta || !ts || tot(ts) !== tot(ta) + 1) return null;
    const res = RES.find((x) => (ts.resources[x] || 0) === (ta.resources[x] || 0) + 1);
    if (!res) return null;
    const v = a.players.find((pa) => {
      if (pa.color === thief) return false;
      const ps = s.players.find((p) => p.color === pa.color);
      return ps && tot(ps) === tot(pa) - 1 && (ps.resources[res] || 0) === (pa.resources[res] || 0) - 1;
    });
    return v ? { victim: v.color, thief, res } : null;
  }
  // a dev-card purchase, inferred from a remote state change: a player's dev-card count grew by
  // one (you only ever gain dev cards by buying; playing one removes it, end-of-turn just moves
  // new->playable with no net change). Everyone but the buyer sees a face-down card fly in.
  function detectDevBuy(a, s) {
    if (!a) return null;
    const n = (p) => p.devCards.length + p.newDevCards.length;
    for (const ps of s.players) {
      const pa = a.players.find((p) => p.color === ps.color);
      if (pa && n(ps) === n(pa) + 1) return { buyer: ps.color };
    }
    return null;
  }
  // a bank/port trade, inferred from a remote state change: exactly one player's resources
  // changed AND they both gave some and got some (a build is pure loss; a roll/year-of-plenty
  // pure gain; a steal/player-trade moves two players' cards). Reconstruct give/want from the diff.
  function detectBankTrade(a, s) {
    if (!a) return null;
    let who = null;
    for (const ps of s.players) {
      const pa = a.players.find((p) => p.color === ps.color);
      if (!pa) continue;
      if (RES.some((r) => (pa.resources[r] || 0) !== (ps.resources[r] || 0))) { if (who) return null; who = { pa, ps }; }
    }
    if (!who) return null;
    const give = {}, want = {}; let gaveAny = false, gotAny = false;
    RES.forEach((r) => {
      const d = (who.pa.resources[r] || 0) - (who.ps.resources[r] || 0);
      if (d > 0) { give[r] = d; gaveAny = true; } else if (d < 0) { want[r] = -d; gotAny = true; }
    });
    return (gaveAny && gotAny) ? { color: who.ps.color, give, want } : null;
  }
  // a new/upgraded building or a new road, from a remote state change — for the pop-in + camera on observers
  function detectPlacement(a, s) {
    if (!a) return null;
    for (const id in s.settlements) {
      if (!a.settlements[id] || a.settlements[id].type !== s.settlements[id].type) return { kind: 'v', id: Number(id) };
    }
    for (const id in s.roads) { if (!a.roads[id]) return { kind: 'e', id: Number(id) }; }
    return null;
  }
  function watchingTag() {   // "👁 N" shown to everyone in an online game when people are spectating
    if (!online) return '';
    const sp = LOBBY.spectators(), n = sp.length;
    return n ? ` <span class="watchtag${wHidden ? ' off' : ''}" onclick="event.stopPropagation();CATAN.wToggle()" title="${wHidden ? 'Show the watchers' : 'Hide the watchers'}">👁 ${n}</span>` : '';
  }
  function banner() {
    if (state.phase === 'ended') return `🏆 Game over — ${escapeHtml(state.players.find((p) => p.color === state.winner).name)} wins<span class="bmore">Results ›</span>${watchingTag()}`;
    // a game event just happened -> show it here (it reverts to the turn indicator when the feed clears)
    if (announceCur) return `<span class="bevent">${escapeHtml(announceCur)}</span>${watchingTag()}`;
    if (state.rps && (!state.rps.done || rpsBanner)) return `${rpsBanner || '✊ Deciding who starts…'}${watchingTag()}`;   // no turn, clock or poke until it's settled
    const p = activePlayer();
    if (online && !myColor) return `<span class="bdot" style="background:${PCOLOR[p.color]}"></span> 👁 Spectating — ${escapeHtml(p.name)}'s turn${clockHTML()}${watchingTag()}`;
    const phase = state.phase === 'setup' ? 'Setup' : (isMyTurn() ? 'your turn' : 'to play');
    return `<span class="bdot" style="background:${PCOLOR[p.color]}"></span> <span class="bname">${escapeHtml(p.name)}</span><span class="bphase">— ${phase}</span>${clockHTML()}${watchingTag()}`;
  }
  // ---- turn timer with auto-pass (vNEXT) -------------------------------------------------------
  // A game started with auto-pass on carries state.tc = { s: seconds per turn }. The clock is shared: every state
  // this phone writes goes through tcStamp, which keeps state.tk = { t: turn id, step, at: when that step started
  // (the writer's clock), used: turn time already spent }. Steps: 'T' the turn itself (roll, build, trade, Road
  // Building); 'R' the robber (move + steal) with its own TC_ROB_MS, the turn clock waits meanwhile; 'D<color>' one
  // player discarding on a 7, TC_DISC_MS each, the turn clock waits. Setup never auto-passes (the soft clock runs).
  // At zero the step's owner's phone acts for them; if it hasn't (asleep, offline), another seated phone does after
  // TC_GRACE_MS, the next seat first. A Knight is never played for you; a 7's discard comes off your biggest piles;
  // the robber goes to a desert (or a hex next to nobody) with no steal. Auto moves are tagged 'timeout' in the move log.
  const TC_ROB_MS = 15000, TC_DISC_MS = 30000, TC_GRACE_MS = 5000, TC_SECS = [30, 45, 60, 90], TC_DEF_S = 30;
  function tcAutoFor(ap, n) { return ap == null ? n >= 5 : !!ap; }   // auto = on for 5-6 players
  function tcCode(ap, sec) { return (ap == null ? 'a' : ap ? 'y' : 'n') + (sec || TC_DEF_S); }   // rides presence
  function tcParse(c) {
    const m = /^([ayn])(\d{2,3})$/.exec(String(c || ''));
    if (!m) return { ap: null, s: TC_DEF_S };
    const sec = parseInt(m[2], 10);
    return { ap: m[1] === 'a' ? null : m[1] === 'y', s: TC_SECS.includes(sec) ? sec : TC_DEF_S };
  }
  function tcOn(s) { return !!(s && s.tc && s.tc.s && s.phase === 'play' && (!s.rps || s.rps.done)); }
  // the same id all turn (before and after the roll), a new one each turn: completed rolls before this turn
  function tcTurnId(s) { return s.currentPlayerIndex + '.' + (((s.rolls || []).length) - (s.hasRolledThisTurn ? 1 : 0)); }
  function tcDiscarder(s) {   // = currentDiscarder(), for any state: after the roller, round the table, roller last
    const n = s.players.length, ri = s.currentPlayerIndex;
    for (let k = 1; k <= n; k++) { const p = s.players[(ri + k) % n]; if ((s.pendingDiscards[p.color] || 0) > 0) return p.color; }
    return null;
  }
  function tcStep(s) {
    if (!tcOn(s)) return null;
    if (s.turnPhase === 'discard') { const d = tcDiscarder(s); return d ? 'D' + d : null; }
    if (s.turnPhase === 'moveRobber' || s.turnPhase === 'steal') return 'R';
    return 'T';
  }
  // q counts the steps within the turn, so the turn resumed after a 7 or a Knight is not the same step as before it
  function tcKey(k) { return k.t + '|' + k.step + '|' + (k.q || 0); }
  function tcStamp(s, now) {
    if (!s || !s.tc) return;
    const step = tcStep(s); if (!step) return;
    now = now || Date.now();
    const t = tcTurnId(s), k = s.tk && s.tk.t === t ? s.tk : null;
    if (!k) { s.tk = { t, step, at: now, used: 0, q: 0 }; return; }
    if (k.step === step) return;
    let inc = k.step === 'T' ? Math.max(0, now - k.at) : 0;
    if (inc && tcSeen.key === tcKey(k)) inc = Math.min(inc, now - tcSeen.at);   // never more than this phone watched (clock skew)
    s.tk = { t, step, at: now, used: (k.used || 0) + inc, q: (k.q || 0) + 1 };
  }
  // where the clock is now: { step, owner, left (ms; below 0 = overdue), key } or null (no timer running)
  const tcSeen = { key: null, at: 0 };
  function tcNow() {
    const s = state, step = tcStep(s); if (!step) return null;
    const t = tcTurnId(s), k = s.tk, fresh = !!(k && k.t === t && k.step === step), now = Date.now();
    const key = fresh ? tcKey(k) : t + '|' + step + '|local';
    if (tcSeen.key !== key) { tcSeen.key = key; tcSeen.at = now; }
    // never more than this phone has watched itself, so a phone whose clock runs fast can't pass a turn early
    // (a stamp an older build didn't move along: this phone's own count)
    const e = Math.max(0, fresh ? Math.min(now - k.at, now - tcSeen.at) : now - tcSeen.at);
    const used = k && k.t === t ? (k.used || 0) : 0;
    if (step === 'T') return { step, owner: activeColor(), left: s.tc.s * 1000 - used - e, key };
    if (step === 'R') return { step, owner: activeColor(), left: TC_ROB_MS - e, key };
    return { step, owner: step.slice(1), left: TC_DISC_MS - e, key };
  }
  // an auto move is only written onto the same step (the same turn, step and step count)
  function tcGuard(s) { const st = tcStep(s), k = s.tk; return tcTurnId(s) + '|' + st + '|' + (k && k.t === tcTurnId(s) && k.step === st ? (k.q || 0) : '-'); }
  // the robber on a timeout: a desert nobody can be robbed at, else any hex nobody can be robbed at (the 5-6 player
  // island has two deserts; buildings of players with no cards don't count), else anywhere (then a random steal)
  function tcRobberHex(s, who) {
    const hs = s.board.hexes.filter((h) => h.id !== s.robberHex);
    const cards = (c) => { const p = s.players.find((x) => x.color === c); return p ? RES.reduce((n, r) => n + (p.resources[r] || 0), 0) : 0; };
    const safe = (h) => (h.vertices || []).every((v) => { const b = s.settlements[v]; return !b || b.owner === who || !cards(b.owner); });
    const tiers = [hs.filter((h) => h.terrain === 'desert' && safe(h)), hs.filter(safe), hs];
    const pick = tiers.find((x) => x.length);
    return pick ? pick[(Math.random() * pick.length) | 0].id : null;
  }
  function tcDiscardPick(s, who) {   // one at a time off the biggest pile (ties in hand order)
    const p = s.players.find((x) => x.color === who), have = Object.assign({}, p.resources), out = {};
    RES.forEach((r) => { out[r] = 0; });
    for (let need = s.pendingDiscards[who] || 0; need > 0; need--) {
      let best = null;
      HAND_ORDER.forEach((r) => { if ((have[r] || 0) > 0 && (best == null || have[r] > have[best])) best = r; });
      if (!best) break;
      have[best]--; out[best]++;
    }
    return out;
  }
  // my own step ran out: whatever I had open for it goes (a chat draft or a voice note being recorded stays)
  function tcCloseUI() {
    hideRollPrompt(); ui.knightDismissed = false; ui.pending = null;
    ui.mode = 'idle';
    if (!$('overlay').classList.contains('hidden') && !$('bcInput') && !document.querySelector('#overlay .vrec')) hideOverlay();
  }
  const tcAnn = {};
  function tcAnnounce(who, type, tid) {
    const k = tid + '|' + type + '|' + who; if (tcAnn[k]) return; tcAnn[k] = 1;
    const what = { rollDice: ' · dice rolled', moveRobber: ' · robber moved, no steal', steal: ' · random steal', discard: ' · cards discarded' }[type] || ' · turn passed';
    announce(`⏳ ${who === myColor ? "Time's up" : nameOf(who) + ' ran out of time'}${what}`);   // the banner escapes it
  }
  // a state from another phone with my timed-out move in it (my phone was asleep or slow): close what I had open
  let tcActN = null;
  function tcRemote(a, s) {
    const act = s && s._act; if (!act || act.auto !== 'timeout' || act.n === tcActN) return;
    tcActN = act.n;
    if (a) tcAnnounce(act.by, act.a && act.a.type, tcTurnId(a));
    if (act.by === myColor && s._w !== NET.myId) tcCloseUI();
  }
  function tcFire(i) {
    const s = state, who = i.owner, guard = tcGuard(s);
    let a = null;
    if (i.step === 'T') {
      if (s.turnPhase === 'roll') a = { type: 'rollDice' };   // never the Knight: just the dice
      else if (s.turnPhase === 'placeRoad') a = { type: 'endTurn', forfeit: true };   // Road Building: unplaced roads are lost
      else if (s.turnPhase === 'main') a = { type: 'endTurn' };
    } else if (i.step === 'R') {
      if (s.turnPhase === 'moveRobber') { const h = tcRobberHex(s, who); if (h != null) a = { type: 'moveRobber', hex: h }; }
      else if (s.turnPhase === 'steal' && (s.stealCandidates || []).length) a = { type: 'steal', victim: s.stealCandidates[(Math.random() * s.stealCandidates.length) | 0] };
    } else if (s.turnPhase === 'discard' && (s.pendingDiscards[who] || 0) > 0) a = { type: 'discard', resources: tcDiscardPick(s, who) };
    if (!a || !C.applyAction(s, a, who).ok) return;   // quietly: another phone got there first
    if (who === myColor) tcCloseUI();
    tcAnnounce(who, a.type, tcTurnId(s));
    if (a.type === 'rollDice') {
      ui.diceRevealing = true;
      if (dispatch(a, who, 'timeout', guard)) showDiceReveal(state.dice); else ui.diceRevealing = false;
      return;
    }
    if (a.type === 'discard') { RES.forEach((r) => lagOut(who, r, a.resources[r] || 0)); showDiscardFly(who, a.resources); }
    dispatch(a, who, 'timeout', guard);
  }
  const tcFired = {}, tcWarned = {};
  // a phone back from the background acts only once it has heard the server again (its state may be old)
  let tcWakeAt = 0;
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tcWakeAt = Date.now(); });
  function tcTick() {
    if (!state || !online || !inGame() || ARCHIVE || endView || document.hidden) return;
    const i = tcNow();
    const dl = $('tcdisc');   // the clock in my discard sheet
    if (dl) dl.textContent = i && i.step[0] === 'D' && ui.pending && i.owner === ui.pending.color ? ' · ' + fmtClock(Math.max(0, i.left) + 999) : '';
    if (!i || !myColor || (state.left || []).includes(myColor) || !state.players.some((p) => p.color === myColor)) return;
    if (i.owner === myColor && i.left > 0 && i.left <= 10000 && !tcWarned[i.key]) {   // 10 s left: a nudge
      tcWarned[i.key] = 1; playSound('knight', 0.7);
      try { if (navigator.vibrate) navigator.vibrate([80, 60, 80]); } catch (_) { }
    }
    if (i.left > 0 || ui.svEnding || APPGATE.outdated || ui.spinning) return;
    if (!PRACTICE.on && tcWakeAt && (Date.now() - tcWakeAt < 1500 || !(NET.heardAt > tcWakeAt))) return;
    if (ui.diceRevealing || ui.discardAnimating || ui.robberFlying) return;   // let this phone's animation land first
    if (i.owner !== myColor) {   // the stand-in: the seat after the owner first, then the next, 1.5 s apart
      const n = state.players.length, oi = state.players.findIndex((p) => p.color === i.owner), mi = state.players.findIndex((p) => p.color === myColor);
      if (-i.left < TC_GRACE_MS + ((mi - oi - 1 + n) % n) * 1500) return;
    }
    const fk = i.key + '|' + state.turnPhase;
    if (tcFired[fk] && Date.now() - tcFired[fk] < 4000) return;   // tried: give the write 4 s before trying again
    tcFired[fk] = Date.now();
    tcFire(i);
  }
  setInterval(tcTick, 500);

  // ---- soft turn timer + poke ("khalesna") -----------------------------------------------------
  // Online only. Each phone times the turn from when it saw it start (sync lag is a second or two).
  // Nothing happens at zero: the clock just goes red into overtime. After POKE_AFTER the others get
  // a "👉 khalesna" button; a poke buzzes the slow player and shows everyone who poked.
  const TURN_LIMIT_MS = 60000, POKE_AFTER_MS = 30000, POKE_GAP_MS = 20000;
  let turnKey = null, turnStart = 0, lastPokeAt = 0;
  const POKE_MERGE_MS = 3000, pokePile = { at: 0, names: [] };
  function turnLimit() { return TURN_LIMIT_MS; }
  // who the table is actually waiting on: a player still discarding on a 7, else whoever's turn it is
  function pokeTarget() {
    const d = state && state.turnPhase === 'discard' && state.pendingDiscards && currentDiscarder();
    return (d && d.color) || activeColor();
  }
  function pokeAfter() { return POKE_AFTER_MS; }
  function turnElapsed() {
    if (!state || (state.phase !== 'play' && state.phase !== 'setup')) return null;
    const k = state.phase + ':' + state.currentPlayerIndex + ':' + (state.phase === 'setup' ? state.setupIndex : '') + ':' + (state.rps ? (state.rps.done ? 'd' : 'p') : '');   // the clock starts once who-starts is settled
    if (k !== turnKey) { turnKey = k; turnStart = Date.now(); }
    return Date.now() - turnStart;
  }
  function fmtClock(ms) { const t = Math.floor(ms / 1000); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); }
  function clockHTML() {
    if (!online) return '';
    const tc = tcNow();
    if (tc) {   // auto-pass on: the shared clock, no overtime; a poke only if the turn is stuck past zero
      const l = Math.max(0, tc.left);
      const stuck = myColor && tc.owner !== myColor && tc.left < -10000 && Date.now() - lastPokeAt >= POKE_GAP_MS;
      return `<span class="btimer${l < 10000 ? ' over' : l < 20000 ? ' low' : ''}">⏳ ${fmtClock(l + 999)}</span>` + (stuck ? `<button class="bpoke hot" onclick="event.stopPropagation();CATAN.poke()">👉 khalesna</button>` : '');
    }
    const e = turnElapsed(); if (e == null) return '';
    const left = turnLimit() - e;
    const t = left >= 0 ? `<span class="btimer${left < 20000 ? ' low' : ''}">⏳ ${fmtClock(left)}</span>` : `<span class="btimer over">⏳ +${fmtClock(-left)}</span>`;
    const canPoke = myColor && pokeTarget() !== myColor && e >= pokeAfter() && Date.now() - lastPokeAt >= POKE_GAP_MS;
    return t + (canPoke ? `<button class="bpoke${left < 0 ? ' hot' : ''}" onclick="event.stopPropagation();CATAN.poke()">👉 khalesna</button>` : '');
  }
  // tick the clock in place (re-rendering the banner every second would eat taps on the poke button)
  setInterval(() => {
    if (!state || !online || !inGame() || announceCur || (state.phase !== 'play' && state.phase !== 'setup')) return;
    const b = $('banner'); if (!b) return;
    const html = clockHTML(), tm = b.querySelector('.btimer'), pk = b.querySelector('.bpoke');
    if (!tm || !!pk !== html.includes('bpoke')) { renderBanner(); return; }
    const tmp = document.createElement('div'); tmp.innerHTML = html;
    const nt = tmp.querySelector('.btimer'); if (nt) { tm.className = nt.className; tm.textContent = nt.textContent; }
    const np = tmp.querySelector('.bpoke'); if (np && pk) pk.className = np.className;
  }, 1000);
  function poke() {
    if (!online || !myColor || pokeTarget() === myColor || Date.now() - lastPokeAt < POKE_GAP_MS) return;
    lastPokeAt = Date.now();
    const target = pokeTarget(), tname = (state.players.find((p) => p.color === target) || {}).name || '';
    const msg = { type: 'poke', text: `👉 ${tname}: khalesna!`, url: 'p:' + target, color: myColor,
      name: (AUTH.me && AUTH.me.name) || (state.players.find((p) => p.color === myColor) || {}).name || null,
      avatar: (AUTH.me && AUTH.me.avatar) || null, code: NET.code || LOBBY.table || null };
    LOBBY.sendBroadcast(msg);
    showPoke(msg);
    renderBanner();
  }
  // everyone sees who poked whom; the poked player gets the buzz (an older client just shows the text bubble)
  function showPoke(msg) {
    const target = String(msg.url || '').startsWith('p:') ? String(msg.url).slice(2) : null;
    showBroadcast(Object.assign({}, msg, { type: 'text' }));
    if (!target || target !== myColor) return;
    playSound('knight', 0.9);
    try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch (_) { }
    const c = cornerOf(myColor); if (c) { c.el.classList.remove('poked'); void c.el.offsetWidth; c.el.classList.add('poked'); }
    let n = $('pokenote'); if (!n) { n = document.createElement('div'); n.id = 'pokenote'; document.body.appendChild(n); }
    // pokes landing within POKE_MERGE_MS of each other share one notice: "Sam & Alex: khalesna!"
    const who = msg.name || 'Someone', now = Date.now();
    if (now - pokePile.at > POKE_MERGE_MS) pokePile.names = [];
    if (!pokePile.names.includes(who)) pokePile.names.push(who);
    pokePile.at = now;
    const ns = pokePile.names;
    n.textContent = `${ns.length < 2 ? ns[0] : ns.slice(0, -1).join(', ') + ' & ' + ns[ns.length - 1]}: khalesna! 👉`;
    n.classList.remove('show'); void n.offsetWidth; n.classList.add('show');
    clearTimeout(n._t); n._t = setTimeout(() => n.classList.remove('show'), 2400);
  }
  function renderBanner() { const b = $('banner'); if (b && state) { b.innerHTML = banner(); renderWatchRail(); voiceMountVideos(); } }
  // ---- watchers around the island: everyone spectating floats as a round face in the sea beside the board ----
  // One size on every phone (44px). Spots in order: left of the island at mid-height, right of it, lower right, upper
  // right (clear of the corners and their dice); a fifth+ watcher folds the last spot into "+N". On a watcher's own
  // phone their face takes the left spot, with their camera/mic badges as switches and 😀 💬 under it. Live camera,
  // white talking glow, unread dot; tap = their messages + mute for me. Tap "👁 N" in the banner to hide/show them on
  // this phone (remembered). While the board is zoomed in they fade, since the island then fills the sea.
  // #watchrail is a full-screen, click-through layer; each .wseat is placed on an ellipse around the island.
  const WSZ = 44, WSPOTS = [180, 0, 28, 332];
  const WSPOTS_BIG = [180, 8, 28, 352];   // 5-6 players: the right-hand faces sit a little lower, clear of the top row
  let wrailSig = '', wHidden = (function () { try { return localStorage.getItem('catanHideWatchers') === '1'; } catch (_) { return false; } })();
  function boardBox() {
    let L = 1e9, T = 1e9, R = -1e9, B = -1e9;
    document.querySelectorAll('[clip-path^="url(#hc"]').forEach((e) => { const r = e.getBoundingClientRect(); if (!r.width) return; L = Math.min(L, r.left); T = Math.min(T, r.top); R = Math.max(R, r.right); B = Math.max(B, r.bottom); });
    return R > L ? { L, T, R, B } : null;
  }
  function renderWatchRail() {
    let r = $('watchrail');
    const me = AUTH.me && AUTH.me.id, list = online && state && inGame() ? LOBBY.spectators().slice() : [];
    const all = wHidden ? list.filter((w) => w.id === me && !myColor) : list;   // hidden: the others go, your own face (your controls) stays
    if (!all.length) { if (r) r.remove(); wrailSig = ''; return; }
    const iWatch = !myColor && all.some((w) => w.id === me);
    all.sort((a, b) => (b.id === me) - (a.id === me));   // you first: your face takes the left spot
    const shown = all.length > WSPOTS.length ? all.slice(0, WSPOTS.length - 1) : all, more = all.length - shown.length;
    const html = shown.map((w) => {
      const mine = w.id === me, k = 'w:' + w.id;
      const chat = mine && iWatch ? `<span class="wchat"><button class="pemo${$('emotray') && trayMode === 'emo' ? ' on' : ''}" onclick="event.stopPropagation();CATAN.openTray('emo')" aria-label="Emojis">${EMO_ICON}</button><button class="pchat${$('emotray') && trayMode === 'txt' ? ' on' : ''}" onclick="event.stopPropagation();CATAN.openTray('txt')" aria-label="Texts">${CHAT_ICON}</button></span>` : '';
      return `<div class="wseat${mine ? ' mine' : ''}" data-w="${escapeHtml(w.id)}"><span class="wpic vpic" data-vid="${escapeHtml(w.id)}" onclick="${mine && voiceOn() && !LIVE.room ? 'CATAN.voiceCard(this)' : `CATAN.showMsgs('${escapeHtml(k)}')`}">${faceHTML(w.name, w.avatar)}${voiceBadges(w.id)}${!mine && UNREAD[k] ? '<span class="wdot"></span>' : ''}</span>`
        + `<span class="wname">${escapeHtml(w.name || '?')}</span>${chat}</div>`;
    }).join('') + (more ? `<div class="wseat"><button class="wpic wmore" onclick="CATAN.wrailMore()">+${more}</button><span class="wname">watching</span></div>` : '');
    if (!r) { r = document.createElement('div'); r.id = 'watchrail'; document.body.appendChild(r); }
    if (html !== wrailSig) { wrailSig = html; r.innerHTML = html; }
    placeWatchers();
  }
  // seat each face on an ellipse just off the island's coast (measured at the default zoom; zoomed in = faded, kept still)
  function placeWatchers() {
    const r = $('watchrail'); if (!r) return;
    const zoomed = zoom.s > 1.03;
    r.classList.toggle('zfade', zoomed);
    if (zoomed) return;
    const bb = boardBox(); if (!bb) return;
    const gap = 26, cx = (bb.L + bb.R) / 2, cy = (bb.T + bb.B) / 2;
    const rx = (bb.R - bb.L) / 2 + gap + WSZ / 2, ry = (bb.B - bb.T) / 2 + gap * 0.4 + WSZ / 2;
    const et = $('endtab'), er = et && et.offsetWidth ? et.getBoundingClientRect() : null;   // small phones: keep clear of End turn
    [...r.children].forEach((el, i) => {
      const a = (state && state.players.length >= 5 ? WSPOTS_BIG : WSPOTS)[i] * Math.PI / 180;
      let x = Math.round(Math.max(4, Math.min(window.innerWidth - WSZ - 4, cx + rx * Math.cos(a) - WSZ / 2)));
      const y = Math.round(cy + ry * Math.sin(a) - WSZ / 2);
      if (er && x + WSZ > er.left - 6 && x < er.right && y + WSZ > er.top && y < er.bottom) x = Math.round(er.left - 6 - WSZ);
      const v = `translate(${x}px,${y}px)`; if (el.style.transform !== v) el.style.transform = v;
    });
  }
  let wPlaceQ = 0;
  function placeWatchersSoon() { if (wPlaceQ || !$('watchrail')) return; wPlaceQ = requestAnimationFrame(() => { wPlaceQ = 0; placeWatchers(); }); }
  window.addEventListener('resize', () => { if (state && inGame()) { wrailSig = ''; renderWatchRail(); voiceMountVideos(); } });

  function actionsBar() {
    if (state.phase === 'ended') return '';   // the results reopen from the 🏆 tab
    const tp = state.turnPhase, p = activePlayer();
    if (state.phase === 'setup') return `<div class="hint">Tap the board to ${tp === 'placeSettlement' ? 'place a settlement' : 'place a road'}.</div>`;
    if (tp === 'roll') {
      let b = `<button class="btn" onclick="CATAN.roll()">🎲 Roll dice</button>`;
      if (p.devCards.includes('knight')) b += `<button class="btn wood" onclick="CATAN.playKnight()">⚔️ Knight</button>`;
      return b;
    }
    if (tp === 'main') {
      const buildBtn = (mode, emoji) => (HUD.build && HUD.build[mode])
        ? `<button class="btn iconbtn" onclick="CATAN.build('${mode}')"><img src="${HUD.build[mode]}" alt="${mode}"></button>`
        : `<button class="btn wood" onclick="CATAN.build('${mode}')">${emoji}</button>`;
      let b = buildBtn('placeRoad', '🛣️') + buildBtn('placeSettlement', '🏠') + buildBtn('placeCity', '🏛️');
      b += `<button class="btn wood" onclick="CATAN.buyDev()">🎴 Dev</button>`;
      if (p.devCards.length) b += `<button class="btn wood" onclick="CATAN.openDev()">▶️ Card</button>`;
      b += `<button class="btn wood" onclick="CATAN.openTrade()">🔁 Trade</button><button class="btn end" onclick="CATAN.endTurn()">End turn</button>`;
      return b;
    }
    if (tp === 'placeRoad') return `<div class="hint">Place ${state.freeRoads} free road(s) — tap the board.</div>`;
    if (tp === 'moveRobber') return `<div class="hint">Tap a hex to move the robber.</div>`;
    return '';
  }

  // ---- overlays (unchanged logic) -----------------------------------------
  function showOverlay(html) { const o = $('overlay'); o.onclick = null; o.innerHTML = `<div class="sheet">${html}</div>`; o.classList.remove('hidden', 'menu', 'devmode', 'trademode', 'qmode', 'podmode', 'podintro'); document.body.classList.remove('trading'); const rr = $('radialroot'); rr.classList.remove('open'); rr.classList.add('hidden'); $('radialtab').classList.add('hidden'); $('settingstab').classList.add('hidden'); $('dicetab').classList.add('hidden'); $('trophytab').classList.add('hidden'); closeEmojiTray(); hideChip(); }
  function showFullMenu(html) { const o = $('overlay'); o.onclick = null; o.innerHTML = html; o.classList.remove('hidden', 'devmode', 'trademode', 'qmode'); o.classList.add('menu'); document.body.classList.remove('trading'); }
  // Re-render a menu sheet without replaying its slide-up / reloading images: if the
  // same view is already open, swap only its inner content; otherwise mount fresh.
  function paintMenu(view, html) {
    const o = $('overlay');
    const cur = (!o.classList.contains('hidden') && o.classList.contains('menu')) ? o.querySelector('.menuscreen') : null;
    if (cur && cur.dataset.view === view) {
      const tmp = document.createElement('div'); tmp.innerHTML = html;
      cur.innerHTML = tmp.firstElementChild.innerHTML;
    } else {
      showFullMenu(html);
      const ms = o.querySelector('.menuscreen'); if (ms) ms.dataset.view = view;
    }
  }
  function hideOverlay() { document.body.classList.remove('vwin'); const o = $('overlay'); o.classList.add('hidden'); o.classList.remove('menu', 'devmode', 'trademode', 'qmode', 'podmode', 'podintro'); document.body.classList.remove('trading'); o.innerHTML = ''; o.onclick = null; }
  // discard order: starting from the player AFTER the roller, around the table,
  // with the roller last (matches the original app).
  function discardOrder() {
    const n = state.players.length, ri = state.currentPlayerIndex;
    return state.players.map((p, i) => ({ p, k: ((i - ri - 1 + n) % n) })).sort((a, b) => a.k - b.k).map((x) => x.p);
  }
  function currentDiscarder() { return discardOrder().find((p) => (state.pendingDiscards[p.color] || 0) > 0); }
  function promptDiscards() {
    const cur = currentDiscarder();
    if (!cur) { ui.discardWait = false; render(); return; }   // everyone has discarded — afterAction moves on to the robber
    if (!online || cur.color === myColor) {
      // the discard is mandatory and takes the screen — but never orphan an active voice
      // recording (stop it cleanly) and the typed draft survives via bcDraft.
      if (VOICE.recording) finishRec(true);
      ui.discardWait = false;
      ui.pending = { color: cur.color, need: state.pendingDiscards[cur.color], sel: { brick: 0, wood: 0, sheep: 0, wheat: 0, ore: 0 } };
      renderDiscard();
    } else {
      // online: only the current discarder is prompted; everyone else waits and watches.
      ui.discardWait = true;
      // ...but don't steal an active compose box or voice recording for a purely
      // informational status — the banner already says whose turn it is.
      if ($('bcInput') || document.querySelector('#overlay .vrec')) return;
      showOverlay(`<h3>Discarding</h3><p id="dwait" class="muted" style="text-align:center;margin:10px 0"><b style="color:var(--gold)">${escapeHtml(cur.name)}</b> is discarding…</p>`);
    }
  }
  // discard (after a 7) — trade-style sheet: SWIPE a resource up into its slot to discard
  // it; the ✓ appears once you've discarded exactly the required number.
  function renderDiscard() {
    const { color, need, sel } = ui.pending;
    const p = state.players.find((x) => x.color === color);
    const res = HUD.res || {}, tr = HUD.trade || {};
    const total = RES.reduce((n, r) => n + sel[r], 0);
    const cols = HAND_ORDER.map((r) => {
      const hold = p.resources[r], d = sel[r];
      return `<div class="tcol" data-r="${r}">
        <div class="tslot give${d ? ' filled' : ''}${hold === 0 ? ' noarrow' : ''}">
          <img class="ahint" src="${tr.give || ''}" alt=""><img class="rimg" src="${res[r] || ''}" alt=""><span class="sct">${d || ''}</span></div>
        <div class="tmid"><img src="${res[r] || ''}" alt=""><span class="tcount">${hold - d}</span></div>
      </div>`;
    }).join('');
    showFullMenu(`<div class="traderoot discard">
      <div class="ttitle2">${escapeHtml(p.name)} — discard <span class="rpsn">${Math.max(0, need - total)}</span><span class="rpsn" id="tcdisc"></span></div>
      <div class="tradesheet">
        <div class="tgrid">${cols}</div>
      </div>
      <button class="tconfirm${total === need ? '' : ' hidden'}" onclick="CATAN.discSubmit()"><img src="${HUDP}confirm.png" alt="Confirm"></button>
    </div>`);
    $('overlay').classList.add('trademode');
    document.body.classList.add('trading');
    setTimeout(attachDiscardSwipe, 0);
  }
  // swipe up = discard one (down = undo); updates this column + the title + ✓ in place
  function discardStep(r, dir) {
    const s = ui.pending, p = state.players.find((x) => x.color === s.color);
    const total = RES.reduce((n, x) => n + s.sel[x], 0);
    if (dir > 0) { if (s.sel[r] >= p.resources[r] || total >= s.need) return; s.sel[r]++; }
    else { if (s.sel[r] <= 0) return; s.sel[r]--; }
    playSound('buy', 0.5);   // a card slid into / out of a slot (sfx_button_down)
    const col = document.querySelector('.traderoot.discard .tcol[data-r="' + r + '"]');
    if (!col) { renderDiscard(); return; }
    const d = s.sel[r], slot = col.querySelector('.tslot.give');
    slot.classList.toggle('filled', !!d); slot.querySelector('.sct').textContent = d || '';
    col.querySelector('.tmid .tcount').textContent = p.resources[r] - d;
    const newTotal = RES.reduce((n, x) => n + s.sel[x], 0);
    const ttl = document.querySelector('.ttitle2'); if (ttl) ttl.textContent = `${p.name} — discard ${Math.max(0, s.need - newTotal)}`;
    const cf = document.querySelector('.tconfirm'); if (cf) cf.classList.toggle('hidden', newTotal !== s.need);
  }
  function attachDiscardSwipe() {
    document.querySelectorAll('.traderoot.discard .tcol').forEach((col) => {
      const r = col.dataset.r; let sy = 0, drag = false;
      col.addEventListener('pointerdown', (e) => { drag = true; sy = e.clientY; try { col.setPointerCapture(e.pointerId); } catch (_) {} });
      col.addEventListener('pointerup', (e) => {
        if (!drag) return; drag = false;
        const dy = sy - (e.clientY || sy);
        if (dy > 16) discardStep(r, 1);
        else if (dy < -16) discardStep(r, -1);
        else if (e.target.closest('.tslot')) discardStep(r, 1);
      });
      col.addEventListener('pointercancel', () => { drag = false; });
    });
  }
  function promptSteal() {
    const cands = state.stealCandidates;
    if (cands.length === 1) { dispatch({ type: 'steal', victim: cands[0] }, activeColor(), 'steal'); return; }
    // several opponents on the hex: keep the island visible and blink their buildings;
    // the active player taps one to steal (handled as data-kind="steal" in onBoardClick)
    ui.mode = 'steal'; hideOverlay();
    if (isMyTurn()) toast('Tap a glowing building to steal from that player');
    render();
  }
  // Build screen — full-bleed, matching the original app's "Building" menu:
  // three piece cards (art + remaining count + resource cost), red X, resource bar.
  function openBuildMenu() {
    const p = activePlayer(), res = HUD.res || {}, b = HUD.build || {};
    const COST = { road: { brick: 1, wood: 1 }, settlement: { brick: 1, wood: 1, sheep: 1, wheat: 1 }, city: { ore: 3, wheat: 2 } };
    const can = (c) => RES.every((r) => (p.resources[r] || 0) >= (c[r] || 0));
    const costRow = (c) => RES.filter((r) => c[r]).map((r) => `<span class="ci"><img src="${res[r] || ''}" alt="${r}">${c[r]}</span>`).join('');
    const card = (mode, art, label, cost, left) => {
      const ok = can(cost) && left > 0;
      return `<div class="buildcard${ok ? '' : ' off'}" ${ok ? `onclick="CATAN.build('${mode}')"` : ''}>
        <div class="bclabel">${label}</div>
        <div class="binset">${art ? `<img src="${art}" alt="${label}">` : ''}<span class="bcount">${left}</span></div>
        <div class="bcost">${costRow(cost)}</div></div>`;
    };
    showFullMenu(`<div class="menuscreen">
      <div class="menutitle">Building</div>
      <div class="buildgrid">
        ${card('placeRoad', b.placeRoad, 'Road', COST.road, p.roadsLeft)}
        ${card('placeSettlement', b.placeSettlement, 'Settlement', COST.settlement, p.settlementsLeft)}
        ${card('placeCity', b.placeCity, 'City', COST.city, p.citiesLeft)}
      </div>
      <div class="menubar">${handBar()}</div>
      <button class="menuclose" onclick="CATAN.close()"><img src="${HUDP}decline.png" alt="Close"></button>
    </div>`);
  }
  // Cards screen — full-bleed, matching the original app (8267): a horizontal row
  // of parchment cards (composited faces: template + faded illustration), with the
  // title on the banner, the exact rules text, and the owned-count in the corner.
  const DEV_WAS = { knight: 'Knight', year_of_plenty: 'Year of Plenty', road_building: 'Road Building', monopoly: 'Monopoly', victory_point: 'Victory Point' };
  const DEV_TITLE = PHX ? { knight: 'Marine', year_of_plenty: 'Full Harbour', road_building: 'Road Builders', monopoly: 'Tyrian Purple', victory_point: 'Temple of Melqart' } : DEV_WAS;
  const DEV_RULES = PHX ? {
    knight: 'Move the Raider and steal a card.',
    year_of_plenty: 'Take any two resources from the bank.',
    road_building: 'Build two roads for free.',
    monopoly: 'Name a resource: everyone gives you all of theirs.',
    victory_point: 'One point. Kept secret until the end.',
  } : {
    knight: 'When you play this Card, you move the Robber and steal a Resource from the owner of an adjacent Settlement or City.',
    year_of_plenty: 'When you play this Card, you can select 2 Resources of your choice from the bank.',
    road_building: 'When you play this Card, you can build 2 Roads free of charge.',
    monopoly: 'When you play this Card, announce 1 type of Resource. All other players must give you their entire supply of that Resource type.',
    victory_point: 'You obtain an extra Victory Point with this Card, which will remain invisible to the other players until the end of the game.',
  };
  // full-screen development-cards carousel (matches the original app)
  function devViewOnly() { return !(state.phase === 'play' && state.turnPhase === 'main' && isMyTurn()); }
  function openDev() {
    const p = (online && myColor) ? state.players.find((x) => x.color === myColor) : activePlayer();
    const view = devViewOnly();   // look, don't play
    ui.devView = view;
    const res = HUD.res || {}, face = HUD.devFace || {}, art = HUD.devArt || {};
    const ORDER = ['knight', 'year_of_plenty', 'road_building', 'monopoly', 'victory_point'];
    const played = state.hasPlayedDevCardThisTurn;
    const cnt = (list) => list.reduce((m, c) => (m[c] = (m[c] || 0) + 1, m), {});
    const owned = cnt(p.devCards), fresh = cnt(p.newDevCards);

    // Buy card first — owned-coloured when you can afford it
    const COSTD = { ore: 1, wheat: 1, sheep: 1 };
    const canBuy = !view && RES.every((r) => (p.resources[r] || 0) >= (COSTD[r] || 0)) && state.devDeck.length > 0;
    const costRow = (c) => RES.filter((r) => c[r]).map((r) => `<span class="ci"><img src="${res[r] || ''}">${c[r]}</span>`).join('');
    let cards = `<div class="devcard2 buy${canBuy ? ' act' : ' dim'}" data-act="${canBuy ? 'buy' : ''}" style="background-image:url('${face.buy || ''}')" onclick="CATAN.devTap('${canBuy ? 'buy' : ''}')">
      ${canBuy && art.buy ? `<img class="dcolor" src="${art.buy}" alt="">` : ''}
      <div class="dtext">${PHX ? 'Buy a card' : 'Buy Development Card'}</div>
      <div class="dcost2">${costRow(COSTD)}</div>
      <div class="dremain2">${PHX ? `${state.devDeck.length} left in the deck` : `Dev. Cards remaining: ${state.devDeck.length}`}</div></div>`;

    // every card type, always shown; owned -> colour art overlay, count in the corner
    for (const c of ORDER) {
      const n = (owned[c] || 0) + (fresh[c] || 0);
      // a card you could play this turn (ignoring the once-per-turn rule). Still tappable
      // when the play is blocked (already played one / just bought it), so the tap can
      // EXPLAIN the rule rather than do nothing.
      const tappable = c !== 'victory_point' && n > 0;
      const tap = tappable ? (view ? 'wait' : `play:${c}`) : '';
      cards += `<div class="devcard2${n > 0 ? '' : ' dim'}${tappable ? ' act' : ''}" data-act="${tap}" style="background-image:url('${face[c] || ''}')" onclick="CATAN.devTap('${tap}')">
        ${n > 0 && art[c] ? `<img class="dcolor" src="${art[c]}" alt="">` : ''}
        <div class="dtitle">${DEV_TITLE[c]}</div>
        <div class="dtext">${DEV_RULES[c]}${PHX ? `<span class="dwas">was ${DEV_WAS[c]}</span>` : ''}</div>
        <div class="dcount">${n}</div></div>`;
    }

    showFullMenu(`<div class="devfull">
      <div class="devstrip" id="devstrip" onscroll="CATAN.devFocus()">${cards}</div>
      <button class="devnav left" onclick="CATAN.devScroll(-1)"><i></i></button>
      <button class="devnav right" onclick="CATAN.devScroll(1)"><i></i></button>
      <div class="devbar">${handBar()}</div>
      ${view ? '<div class="devview">View only · play cards on your turn</div>' : ''}
      <button class="devclose" onclick="CATAN.close()"><img src="${HUDP}decline.png" alt="Close"></button>
      <button class="devok hidden" id="devok" data-act="" onclick="CATAN.devOk()"><img src="${HUDP}confirm.png" alt="Confirm"></button>
    </div>`);
    $('overlay').classList.add('devmode');
    setTimeout(devFocus, 40);
  }
  // find the most-centred card; mark it focused and surface the ✓ if it's actionable
  function devFocus() {
    const strip = $('devstrip'); if (!strip) return;
    const mid = strip.scrollLeft + strip.clientWidth / 2;
    let best = null, bestD = 1e9;
    const cards = strip.querySelectorAll('.devcard2');
    cards.forEach((el) => { const c = el.offsetLeft + el.offsetWidth / 2, d = Math.abs(c - mid); if (d < bestD) { bestD = d; best = el; } });
    cards.forEach((el) => el.classList.toggle('focused', el === best));
    const ok = $('devok'); if (!ok) return;
    const act = best ? best.dataset.act : '';
    ok.dataset.act = act || '';
    ok.classList.toggle('hidden', !act || act === 'wait');
  }
  // play-confirmation panel ("Would you like to play this Development Card now?")
  function devConfirm(c) {
    const full = document.querySelector('.devfull'); if (!full || $('devconfirm')) return;
    const panel = document.createElement('div');
    panel.className = 'devconfirm'; panel.id = 'devconfirm';
    panel.innerHTML = `<div class="dcpanel">
      <div class="dcbanner">${DEV_TITLE[c]}</div>
      <div class="dcq">Would you like to play this Development Card now?</div>
      <button class="dcbtn no" onclick="CATAN.devCancelPlay()"><img src="${HUDP}decline.png" alt="No"></button>
      <button class="dcbtn yes" onclick="CATAN.dev('${c}')"><img src="${HUDP}confirm.png" alt="Yes"></button>
    </div>`;
    full.appendChild(panel);
  }
  function devAct(act) {
    if (!act) return;
    if (act === 'wait') { toast('You can play it on your turn'); return; }
    if (act === 'buy') { window.CATAN.buyDev(); }      // dispatch shows the "X Card bought." reveal
    else if (act.indexOf('play:') === 0) {
      const c = act.slice(5);
      if (state.hasPlayedDevCardThisTurn) { toast('You can only play one development card per turn'); return; }
      if (activePlayer().devCards.indexOf(c) < 0) { toast('You can’t play a development card the turn you buy it'); return; }
      devConfirm(c);
    }
  }
  // Year of Plenty — same trade/discard-style sheet, but you SWIPE 2 resources DOWN into
  // their slots to take them from the bank (the receive direction); ✓ once you've picked 2.
  function openYoP() { ui.yop = {}; renderYoP(); }
  function renderYoP() {
    const sel = ui.yop, p = activePlayer(), res = HUD.res || {}, tr = HUD.trade || {};
    const total = RES.reduce((n, r) => n + (sel[r] || 0), 0);
    const cols = HAND_ORDER.map((r) => {
      const hold = p.resources[r], d = sel[r] || 0, canTake = state.bank[r] > 0;
      return `<div class="tcol" data-r="${r}">
        <div class="tmid"><img src="${res[r] || ''}" alt=""><span class="tcount">${hold + d}</span></div>
        <div class="tslot want${d ? ' filled' : ''}${canTake ? '' : ' noarrow'}">
          <img class="ahint" src="${tr.get || ''}" alt=""><img class="rimg" src="${res[r] || ''}" alt=""><span class="sct">${d || ''}</span></div>
      </div>`;
    }).join('');
    showFullMenu(`<div class="traderoot discard">
      <div class="ttitle2">Year of Plenty — take <span class="rpsn">${Math.max(0, 2 - total)}</span></div>
      <div class="tradesheet"><div class="tgrid">${cols}</div></div>
      <button class="tclose" onclick="CATAN.yopCancel()"><img src="${HUDP}decline.png" alt="Cancel"></button>
      <button class="tconfirm${total === 2 ? '' : ' hidden'}" onclick="CATAN.yopSubmit()"><img src="${HUDP}confirm.png" alt="Confirm"></button>
    </div>`);
    $('overlay').classList.add('trademode');
    document.body.classList.add('trading');
    setTimeout(attachYoPSwipe, 0);
  }
  function yopStep(r, dir) {
    const sel = ui.yop, p = activePlayer();
    const total = RES.reduce((n, x) => n + (sel[x] || 0), 0);
    if (dir > 0) { if ((sel[r] || 0) >= state.bank[r] || total >= 2) return; sel[r] = (sel[r] || 0) + 1; }
    else { if ((sel[r] || 0) <= 0) return; sel[r]--; }
    playSound('buy', 0.5);   // a card slid into / out of a slot (sfx_button_down)
    const col = document.querySelector('.traderoot .tcol[data-r="' + r + '"]');
    if (!col) { renderYoP(); return; }
    const d = sel[r] || 0, slot = col.querySelector('.tslot.want');
    slot.classList.toggle('filled', !!d); slot.querySelector('.sct').textContent = d || '';
    col.querySelector('.tmid .tcount').textContent = p.resources[r] + d;
    const newTotal = RES.reduce((n, x) => n + (sel[x] || 0), 0);
    const ttl = document.querySelector('.ttitle2'); if (ttl) ttl.textContent = `Year of Plenty — take ${Math.max(0, 2 - newTotal)}`;
    const cf = document.querySelector('.tconfirm'); if (cf) cf.classList.toggle('hidden', newTotal !== 2);
  }
  function attachYoPSwipe() {
    document.querySelectorAll('.traderoot .tcol').forEach((col) => {
      const r = col.dataset.r; let sy = 0, drag = false;
      col.addEventListener('pointerdown', (e) => { drag = true; sy = e.clientY; try { col.setPointerCapture(e.pointerId); } catch (_) {} });
      col.addEventListener('pointerup', (e) => {
        if (!drag) return; drag = false;
        const dy = sy - (e.clientY || sy);
        if (dy < -16) yopStep(r, 1);          // swipe DOWN = take one from the bank
        else if (dy > 16) yopStep(r, -1);     // swipe UP = put it back
        else if (e.target.closest('.tslot')) yopStep(r, 1);
      });
      col.addEventListener('pointercancel', () => { drag = false; });
    });
  }
  function openMonopoly() {
    showOverlay(`<h3>Monopoly</h3><div class="grid">${RES.map((r) => `<button class="btn wood" onclick="CATAN.mono('${r}')">${resIc(r)} ${r}</button>`).join('')}</div><button class="btn ghost full" onclick="CATAN.close()">Cancel</button>`);
  }
  // per-device settings (music / sfx / animation speed / auto-zoom). Toggles persist here;
  // each setting's actual effect is wired separately.
  function openSettings() {
    const sw = (key) => `<button class="swtch${SETTINGS[key] ? ' on' : ''}" role="switch" aria-checked="${!!SETTINGS[key]}" onclick="CATAN.setToggle('${key}')"><span class="knob"></span></button>`;
    const toggle = (key, label) => `<div class="setrow"><span class="setlbl">${label}</span>${sw(key)}</div>`;
    const speeds = [['slow', 'Slow'], ['medium', 'Medium'], ['fast', 'Fast']];
    const seg = `<div class="setrow"><span class="setlbl">Animation speed</span>
      <div class="setseg">${speeds.map(([v, t]) => `<button class="${SETTINGS.anim === v ? 'on' : ''}" onclick="CATAN.setAnim('${v}')">${t}</button>`).join('')}</div></div>`;
    // music row carries the on/off toggle plus ‹ track › navigation when it's on
    const musicRow = `<div class="setrow"><span class="setlbl">Music</span>
      <div class="setctl">${SETTINGS.music ? `<button class="trknav" onclick="CATAN.musicPrev()" aria-label="Previous track">‹</button><span class="trknum">${musicIdx + 1}/${MUSIC.length}</span><button class="trknav" onclick="CATAN.musicNext()" aria-label="Next track">›</button>` : ''}${sw('music')}</div></div>`;
    showOverlay(`<div class="settingsmenu">
      <h3>Settings</h3>
      ${musicRow}
      ${toggle('sfx', 'Sound effects')}
      ${toggle('walkie', 'Hear voices')}
      ${seg}
      ${toggle('autozoom', 'Auto-zoom')}
      ${FRAMED && sidewaysUser() ? `<div class="setrow"><span class="setlbl">Sideways board</span><button class="setbtn" onclick="CATAN.sideFlip()">Flip it over</button></div>` : ''}
      <div class="setrow"><span class="setlbl">New-feature tips</span><button class="setbtn" onclick="CATAN.tipsAgain()"${(SETTINGS.seen || []).length ? '' : ' disabled'}>${(SETTINGS.seen || []).length ? 'Show again' : 'All unseen'}</button></div>
      <div class="setdiag">Sound engine: ${actx ? actx.state : 'not started'} · ${Object.keys(sndBuf).length}/${Object.keys(SFX).length} sounds · rebuilt ${audioRebuilds}×</div>
      <button class="btn full" onclick="CATAN.close()">Done</button>
    </div>`);
  }
  // ---- dice stats: how often each total 2–12 came up vs fair dice. Reads the engine's shared roll log
  //      (state.rolls), so every phone and spectator sees the same numbers. `from` = 'victory' adds a
  //      Back to the victory screen instead of closing to the board.
  const DICE_WAYS = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };   // of 36
  let diceFrom = null;
  function openDiceStats(from) {
    diceFrom = from || null;
    const rolls = (state && state.rolls) || [];
    const n = rolls.length;
    const counts = {}; for (let t = 2; t <= 12; t++) counts[t] = 0;
    rolls.forEach((t) => { counts[t]++; });
    const exp = (t) => n * DICE_WAYS[t] / 36;
    const top = Math.max(1, ...Object.values(counts), exp(7));   // shared scale for bars + expected outlines
    const pct = (v) => (100 * v / top).toFixed(1) + '%';
    const cols = Object.keys(counts).map(Number).map((t) => `<div class="ds-dcol" onclick="CATAN.diceDetail(${t})">
        <div class="ds-dplot">${n ? `<div class="ds-dexp" style="height:${pct(exp(t))}"></div>` : ''}
          <div class="ds-dbar" style="height:${pct(counts[t])}"><span class="ds-dval">${counts[t] || ''}</span></div></div>
        <div class="ds-dnum${t === 6 || t === 8 ? ' hot' : ''}">${t}</div></div>`).join('');
    const sevens = n ? `7s rolled: <b>${counts[7]}</b> · fair dice: ${exp(7).toFixed(1)}` : 'No rolls yet — the chart fills in as the game goes.';
    const back = diceFrom === 'victory'
      ? `<button class="btn full" onclick="CATAN.diceBack()">Back</button>`
      : `<button class="btn full" onclick="CATAN.close()">Done</button>`;
    showOverlay(`<div class="dicestats">
      <h3>Dice rolls</h3>
      <div class="ds-dsub">${n} roll${n === 1 ? '' : 's'}${diceFrom === 'victory' ? ' this game' : ' so far'}</div>
      <div class="ds-dchart">${cols}</div>
      <div class="ds-dkey"><span class="ds-kbar"></span>rolled <span class="ds-kexp"></span>fair dice</div>
      <div class="ds-ddetail" id="diceDetail">${sevens}</div>
      ${luckRows()}
      ${back}
    </div>`);
  }
  // one luck measure everywhere (v205): cards the dice paid vs what fair dice would have paid. Games from before
  // v205 have no card counts, so they keep the old "times a number came up" measure.
  function luckGap(t) {
    if (!t) return null;
    if (t.cardsFair != null) return { got: t.cardsGot, fair: t.cardsFair, cards: true };
    return t.numbersNormal > 0 ? { got: t.numbersHit, fair: t.numbersNormal, cards: false } : null;
  }
  // "luck so far" in dice stats: per player, cards the dice paid vs fair dice
  function luckRows() {
    const T = (state && state.tally) || {};
    let cards = true;
    const rows = state.players.filter((p) => luckGap(T[p.color])).map((p) => {
      const g = luckGap(T[p.color]); cards = g.cards;
      return `<div class="ds-luck"><span class="dot" style="background:${PCOLOR[p.color]}"></span><b>${escapeHtml(p.name)}</b>`
        + `<span>${g.cards ? `<b>${fmtLuck(g.got - g.fair)}</b> · got ${g.got} · fair ${Math.round(g.fair)}` : `hit ${g.got}× · normal ${Math.round(g.fair)}`}${robbedCount(p.color) ? ` · ${robberImg('rbi')}${robbedCount(p.color)}` : ''}</span></div>`;
    }).join('');
    const note = cards ? 'Cards the dice paid vs what fair dice would have paid · a city counts double'
      : 'Hit = rolls that paid that player · normal = usual with fair dice';
    return rows ? `<div class="ds-lucks">${rows}</div><div class="ds-lucknote">${note}</div>` : '';
  }
  // end-of-game awards (only the ones that clear their bar): Robber magnet + Blessed / Cursed by the dice
  const AWARD_MIN_ROBBED = 3, AWARD_MIN_LUCK = 4, AWARD_MIN_LUCK_CARDS = 5;   // cards swing more than "times hit"
  function gameAwards() {
    const T = (state && state.tally) || {};
    const name = (c) => escapeHtml((state.players.find((p) => p.color === c) || {}).name || '?');
    const ent = state.players.map((p) => ({ c: p.color, t: T[p.color], g: luckGap(T[p.color]) })).filter((e) => e.t);
    const out = [];
    const robbed = (e) => robbedCount(e.c);
    const rob = ent.slice().sort((a, b) => robbed(b) - robbed(a))[0];
    if (rob && robbed(rob) >= AWARD_MIN_ROBBED) out.push(['🦹', 'Robber magnet', `${name(rob.c)} got robbed ${robbed(rob)} times.`, rob.c, `robbed ${robbed(rob)} times`]);
    const gap = (e) => e.g.got - e.g.fair;
    const luck = ent.filter((e) => e.g).sort((a, b) => gap(b) - gap(a));
    const bar = luck.length && luck[0].g.cards ? AWARD_MIN_LUCK_CARDS : AWARD_MIN_LUCK;
    const line = (e) => e.g.cards ? `The dice paid ${name(e.c)} ${e.g.got} cards. Fair dice would have paid about ${Math.round(e.g.fair)}.`
      : `${name(e.c)}'s numbers came up ${e.g.got} times. Normal is about ${Math.round(e.g.fair)}.`;
    const short = (e) => e.g.cards ? `${e.g.got} cards, fair ${Math.round(e.g.fair)}` : `numbers hit ${e.g.got}, normal ${Math.round(e.g.fair)}`;
    if (luck.length && gap(luck[0]) >= bar) out.push(['🍀', 'Blessed by the dice', line(luck[0]), luck[0].c, short(luck[0])]);
    const worst = luck[luck.length - 1];
    if (worst && gap(worst) <= -bar) out.push(['💀', 'Cursed by the dice', line(worst), worst.c, short(worst)]);
    return out;
  }
  function diceDetail(t) {
    const rolls = (state && state.rolls) || [], n = rolls.length, el = $('diceDetail');
    if (!el || !n) return;
    const c = rolls.filter((x) => x === t).length, e = n * DICE_WAYS[t] / 36, d = c - e;
    el.innerHTML = `<b>${t}</b> came up <b>${c}</b> time${c === 1 ? '' : 's'} · fair dice: ${e.toFixed(1)} (${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1)})`;
    document.querySelectorAll('.dicestats .ds-dcol').forEach((col, i) => col.classList.toggle('sel', i + 2 === t));
  }
  // ---- trade -------------------------------------------------------------
  // describe a give/want bundle as little resource icons
  function offerStr(obj) {
    const res = HUD.res || {};
    const parts = RES.filter((r) => obj && obj[r]).map((r) => `<span class="rpsn">${obj[r]}</span><img class="ri" src="${res[r] || ''}">`);
    return parts.length ? parts.join(' ') : '—';
  }
  // open the trade builder (proposer, on your turn, when no offer is pending)
  function openTrade() {
    if (state.pendingTrade) { syncTradeUI(); return; }
    if (online && !isMyTurn()) { toast('Not your turn'); return; }
    ui.trade = { mode: 'players', actor: activeColor(), give: zeroRes(), want: zeroRes() };
    ui.tradeView = 'builder';
    renderTradeBuilder();
  }
  function zeroRes() { return { brick: 0, wood: 0, sheep: 0, wheat: 0, ore: 0 }; }
  // the player driving the swipe sheet: the offerer in the builder, or the responder in the counter sheet
  function tActorColor() { return (ui.trade && ui.trade.actor) || activeColor(); }
  function tActorPlayer() { return state.players.find((p) => p.color === tActorColor()) || activePlayer(); }
  function tBankMode() { return ui.trade && ui.trade.mode === 'bank'; }
  // a single signed "net" per resource: >0 = you give (bank: in ratio bundles), <0 = you want
  function tNetOf(r) { const t = ui.trade; if (t.give[r]) return tBankMode() ? Math.round(t.give[r] / bankRatio(tActorColor(), r)) : t.give[r]; if (t.want[r]) return -t.want[r]; return 0; }
  function tSetNet(r, net) {
    const t = ui.trade, hold = tActorPlayer().resources[r];
    if (tBankMode()) {
      const ratio = bankRatio(tActorColor(), r), maxGive = Math.floor(hold / ratio), cap = state.bank[r];
      net = Math.max(-cap, Math.min(maxGive, net));
      t.give[r] = net > 0 ? net * ratio : 0; t.want[r] = net < 0 ? -net : 0;
    } else {
      // give: capped by the actor's hand (a responder's pre-filled give they can't cover stays put, so a swipe up on
      // it is refused rather than clearing it). Receive from the table: anything, as at a real table (hands are
      // hidden; nobody holding it just means no or a counter). In a counter: what the offerer holds (they must pay).
      const giveCap = Math.max(hold, t.give[r] || 0);
      let recvCap = 19;   // every card of that resource in the game
      if (t.mode === 'respond') { const from = state.players.find((p) => p.color === t.offerFrom); recvCap = from ? (from.resources[r] || 0) : 0; }
      net = Math.max(-recvCap, Math.min(giveCap, net));
      t.give[r] = Math.max(0, net); t.want[r] = Math.max(0, -net);
    }
  }
  function tradeValid() {
    const t = ui.trade, color = tActorColor();
    if (tBankMode()) {
      const credits = RES.reduce((n, r) => n + t.give[r] / bankRatio(color, r), 0);
      const wantTot = RES.reduce((n, r) => n + t.want[r], 0);
      return credits >= 1 && credits === wantTot;
    }
    const gt = RES.reduce((n, r) => n + t.give[r], 0), wt = RES.reduce((n, r) => n + t.want[r], 0);
    return wt > 0 && (gt > 0 || online);   // giving nothing = an open request; online only (hotseat responders can't counter)
  }
  // an open request: you ask for something without offering anything ("what do you want for it?")
  function tOpenAsk() { const t = ui.trade; return !!t && t.mode === 'players' && RES.every((r) => !t.give[r]) && RES.some((r) => t.want[r]); }
  function isOpenAsk(pt) { return !!pt && !RES.some((r) => pt.give && pt.give[r]); }
  // B: a swipe that changes nothing says why: the column shakes, a short buzz, a line for two seconds
  function tradeRefused(r, dir) {
    const t = ui.trade, nm = (RES_NAME[r] || r).toLowerCase(), hold = tActorPlayer().resources[r] || 0;
    let msg;
    if (tBankMode()) {
      const ratio = bankRatio(tActorColor(), r), left = state.bank[r] || 0;
      if (dir > 0) msg = hold < ratio ? `${ratio} ${nm} buys 1 card (you have ${hold})` : `You only have ${hold} ${nm}`;
      else msg = left ? `The bank only has ${left} ${nm}` : `The bank has no ${nm} left`;
    } else if (dir > 0) msg = hold ? `You only have ${hold} ${nm}` : `You have no ${nm}`;
    else if (t.mode === 'respond') {
      const from = state.players.find((p) => p.color === t.offerFrom), n = from ? (from.resources[r] || 0) : 0, who = from ? from.name : 'They';
      msg = n ? `${who} only has ${n} ${nm}` : `${who} has no ${nm}`;
    } else msg = `That's every ${nm} in the game`;
    const root = document.querySelector('.traderoot'), col = root && root.querySelector('.tcol[data-r="' + r + '"]');
    if (!root || !col) return;
    col.classList.remove('tshake'); void col.offsetWidth; col.classList.add('tshake');
    try { if (navigator.vibrate) navigator.vibrate(40); } catch (_) { }
    let f = root.querySelector('.tflash');
    if (!f) { f = document.createElement('div'); f.className = 'tflash'; root.appendChild(f); }
    f.textContent = msg; f.classList.remove('on'); void f.offsetWidth;
    // just above the table (above the faces when they straddle its edge), centred on the column, kept on screen
    const sheet = root.querySelector('.tradesheet'), tg = root.querySelector('.ttargets');
    let top = sheet ? sheet.getBoundingClientRect().top : innerHeight / 2;
    if (tg && tg.offsetParent) top = Math.min(top, tg.getBoundingClientRect().top);
    const cr = col.getBoundingClientRect(), w = f.offsetWidth;
    f.style.left = Math.max(8, Math.min(innerWidth - w - 8, cr.left + cr.width / 2 - w / 2)) + 'px';
    f.style.top = Math.max(4, top - f.offsetHeight - 8) + 'px';
    f.classList.add('on');
    clearTimeout(tradeRefused.tm); tradeRefused.tm = setTimeout(() => f.classList.remove('on'), 2200);
  }
  // C: in a reply, a card you're asked for but don't have is outlined, ✓ stays hidden, and a line says what to do
  function tradeShortSync() {
    const t = ui.trade, root = document.querySelector('.traderoot.respond');
    if (!t || t.mode !== 'respond' || !root) return;
    const me = tActorPlayer(), short = RES.filter((r) => (t.give[r] || 0) > (me.resources[r] || 0));
    root.querySelectorAll('.tcol').forEach((col) => { const g = col.querySelector('.tslot.give'); if (g) g.classList.toggle('short', short.includes(col.dataset.r)); });
    const m = root.querySelector('.tmsg'); if (!m) return;
    if (!short.length) { m.classList.add('hidden'); return; }
    const parts = short.map((r) => { const n = me.resources[r] || 0, nm = (RES_NAME[r] || r).toLowerCase(); return n ? `only ${n} ${nm}` : `no ${nm}`; });
    m.textContent = `You have ${parts.join(' and ')}. Swap it for something you have, or decline.`;
    m.classList.remove('hidden');
  }
  function tradeRespondMode() { return !!(ui.trade && ui.trade.mode === 'respond'); }
  function tradeRespValid() {   // the responder must give and receive something, and be able to pay what they give
    const me = tActorPlayer(), t = ui.trade;
    return RES.some((r) => t.give[r]) && RES.some((r) => t.want[r]) && RES.every((r) => (me.resources[r] || 0) >= (t.give[r] || 0));
  }
  // one give/want placeholder slot. BOTH the arrow hint and the resource icon are always
  // in the DOM; the `filled` class shows/hides them via CSS. So a swipe never creates or
  // destroys any element (no image reload / flash) — it only flips a class + a number.
  function tradeSlotHTML(r, n, kind) {
    const res = HUD.res || {}, tr = HUD.trade || {};
    return `<div class="tslot ${kind}${n ? ' filled' : ''}">
      <img class="ahint" src="${(kind === 'give' ? tr.give : tr.get) || ''}" alt="">
      <img class="rimg" src="${res[r] || ''}" alt="">
      <span class="sct">${n || ''}</span></div>`;
  }
  // a single step (swipe/tap): flip the `filled` class + set the count on this column's
  // two slots, and toggle the ✓ — nothing else in the DOM is touched, so the board, the
  // targets and every other resource stay perfectly still.
  function tradeStep(r, dir) {
    const before = tNetOf(r);
    tSetNet(r, before + dir);
    if (tNetOf(r) !== before) playSound('buy', 0.5);   // a card slid into / out of a slot (sfx_button_down)
    else if (dir) { tradeRefused(r, dir); return; }
    const col = document.querySelector('.traderoot .tcol[data-r="' + r + '"]');
    if (!col) { renderTradeBuilder(); return; }
    const g = ui.trade.give[r], w = ui.trade.want[r];
    const setSlot = (sel, n) => { const s = col.querySelector(sel); if (!s) return; s.classList.toggle('filled', !!n); s.querySelector('.sct').textContent = n || ''; };
    setSlot('.tslot.give', g);
    setSlot('.tslot.want', w);
    // middle count = what you'd hold if this trade goes through (gave some, received some)
    const mid = col.querySelector('.tmid .tcount'); if (mid) mid.textContent = Math.max(0, tActorPlayer().resources[r] - g + w);
    const cf = document.querySelector('.tconfirm'); if (cf) cf.classList.toggle('hidden', !tradeRespondMode() ? !tradeValid() : !tradeRespValid());
    const title = document.querySelector('.traderoot .ttitle2'); if (title && !tBankMode()) title.textContent = tOpenAsk() ? 'Ask the table' : 'Players';
    tradeShortSync();
  }
  // switch Players <-> Bank IN PLACE (don't rebuild the sheet, which would replay the
  // slide-up animation): just retitle, move the highlight, show/hide ratios, clear the offer.
  function tradeSetMode(m) {
    if (ui.trade.mode === m) return;
    ui.trade.mode = m; ui.trade.give = zeroRes(); ui.trade.want = zeroRes();
    const bank = m === 'bank';
    const root = document.querySelector('.traderoot');
    if (!root) { renderTradeBuilder(); return; }
    const title = root.querySelector('.ttitle2'); if (title) title.textContent = bank ? 'Bank' : 'Players';
    root.querySelectorAll('.ttarget').forEach((el) => el.classList.toggle('on', el.classList.contains('chest') ? bank : !bank));
    const sheet = root.querySelector('.tradesheet'); if (sheet) sheet.classList.toggle('bank', bank);
    root.querySelectorAll('.tcol').forEach((col) => {
      col.querySelectorAll('.tslot').forEach((s) => { s.classList.remove('filled'); s.querySelector('.sct').textContent = ''; });
      const mid = col.querySelector('.tmid .tcount'); if (mid) mid.textContent = activePlayer().resources[col.dataset.r];
    });
    const cf = root.querySelector('.tconfirm'); if (cf) cf.classList.toggle('hidden', !tradeValid());
  }
  // trade table (matches the original): targets up top (other players + the bank chest),
  // then a row of resources you SWIPE up to give / down to receive, and a check-mark
  // that appears only when the offer is valid.
  function renderTradeBuilder() {
    const t = ui.trade, p = activePlayer(), color = activeColor(), res = HUD.res || {}, tr = HUD.trade || {};
    const bank = tBankMode();
    const others = state.players.filter((x) => x.color !== color);
    const avatar = (pl) => seatAvatarSrc(pl, state.players.indexOf(pl));
    const targets = others.map((pl) => `<div class="ttarget${bank ? '' : ' on'}" onclick="CATAN.tradeMode('players')">
        <div class="tav" style="border-color:${PCOLOR[pl.color]}"><img src="${avatar(pl)}" alt="" onerror="this.style.display='none'"></div></div>`).join('')
      + `<div class="ttarget chest${bank ? ' on' : ''}" onclick="CATAN.tradeMode('bank')"><img class="tchest" src="${tr.bank || ''}" alt=""></div>`;
    // 3 rows per resource: give placeholder (top) · your hand (middle) · want placeholder (bottom)
    const cols = HAND_ORDER.map((r) => {
      const hold = p.resources[r], ratio = bankRatio(color, r), g = t.give[r], w = t.want[r];
      return `<div class="tcol" data-r="${r}">
        ${tradeSlotHTML(r, g, 'give')}
        <div class="tmid"><img src="${res[r] || ''}" alt=""><span class="tcount">${hold - g + w}</span></div>
        ${tradeSlotHTML(r, w, 'want')}
        <div class="tratio">${ratio}:1</div>
      </div>`;
    }).join('');
    const valid = tradeValid();
    showFullMenu(`<div class="traderoot">
      <div class="ttitle2">${bank ? 'Bank' : tOpenAsk() ? 'Ask the table' : 'Players'}</div>
      <div class="tradesheet${bank ? ' bank' : ''}">
        <div class="ttargets">${targets}</div>
        <div class="tgrid">${cols}</div>
      </div>
      <button class="tclose" onclick="CATAN.tradeClose()"><img src="${HUDP}decline.png" alt="Cancel"></button>
      <button class="tconfirm${valid ? '' : ' hidden'}" onclick="CATAN.tradeConfirmTrade()"><img src="${HUDP}confirm.png" alt="Confirm"></button>
    </div>`);
    $('overlay').classList.add('trademode');
    document.body.classList.add('trading');     // hide the in-game HUD so the board shows clean above the sheet
    setTimeout(attachTradeSwipe, 0);
  }
  // each swipe up = give +1, swipe down = want +1 (single increment); slots are tappable too
  function attachTradeSwipe() {
    document.querySelectorAll('.traderoot .tcol').forEach((col) => {
      if (col._swipeOn) return; col._swipeOn = true;   // attach once per element — never stack listeners (each stacked one = an extra +1)
      const r = col.dataset.r; let sy = 0, drag = false;
      col.addEventListener('pointerdown', (e) => { drag = true; sy = e.clientY; try { col.setPointerCapture(e.pointerId); } catch (_) {} });
      col.addEventListener('pointerup', (e) => {
        if (!drag) return; drag = false;
        const dy = sy - (e.clientY || sy);
        if (dy > 16) tradeStep(r, 1);
        else if (dy < -16) tradeStep(r, -1);
        else if (e.target.closest('.tslot.give')) tradeStep(r, 1);
        else if (e.target.closest('.tslot.want')) tradeStep(r, -1);
      });
      col.addEventListener('pointercancel', () => { drag = false; });
    });
  }
  // proposer's view after sending — live reactions + confirm/cancel
  function renderTradeWait(pt) {
    // online: the board stays visible, each responder's answer rides on their corner portrait, and a slim
    // bar carries the offer + New offer / Cancel. Tapping an accepted/countered corner selects it here.
    if (online) { hideTradeSheets(); ui.tradeView = 'wait'; showTradePrompt(pt); return; }
    // offline hotseat: one device answers as each player -> keep the list
    const others = state.players.filter((p) => p.color !== pt.from);
    const rows = others.map((p) => {
      const acc = pt.acceptedBy.includes(p.color), dec = pt.declinedBy.includes(p.color), ctr = pt.counters && pt.counters[p.color];
      const canPay = RES.every((r) => (p.resources[r] || 0) >= (pt.want[r] || 0));
      let ctrl;
      if (ctr) {   // they countered: confirm on THEIR terms (offerer's frame: give ctr.give, get ctr.want)
        ctrl = `<span class="t-cnt">${offerStr(ctr.give)}<span class="for">→</span>${offerStr(ctr.want)}</span><button class="btn" onclick="CATAN.tradeConfirm('${p.color}')">Trade</button>`;
      } else if (acc) {
        ctrl = `<span class="t-acc">accepted</span><button class="btn" onclick="CATAN.tradeConfirm('${p.color}')">Trade</button>`;
      } else if (online) {
        // online: each player responds on their own device — proposer just watches
        ctrl = dec ? '<span class="t-dec">declined</span>' : '<span class="t-pend">deciding…</span>';
      } else {
        // hotseat: the one device acts as each player in turn
        ctrl = dec
          ? `<span class="t-dec">declined</span>${canPay ? `<button class="btn ghost" onclick="CATAN.tradeAs('accept','${p.color}')">Accept</button>` : ''}`
          : `<button class="btn ghost" onclick="CATAN.tradeAs('decline','${p.color}')">Decline</button><button class="btn" ${canPay ? '' : 'disabled'} onclick="CATAN.tradeAs('accept','${p.color}')">Accept</button>`;
      }
      return `<div class="trow2"><span class="cdot" style="background:${PCOLOR[p.color]}"></span><span class="tnm">${escapeHtml(p.name)}</span>${ctrl}</div>`;
    }).join('');
    const allDeclined = others.length > 0 && others.every((p) => pt.declinedBy.includes(p.color));
    paintMenu('trade-wait', `<div class="menuscreen trade">
      <div class="menutitle">Your offer</div>
      <div class="toffer"><span>You give ${offerStr(pt.give)}</span><span class="for">for</span><span>${offerStr(pt.want)}</span></div>
      <div class="tresp">${rows}</div>
      ${allDeclined ? '<p class="muted" style="text-align:center">Everyone declined.</p>' : ''}
      <div class="trow2 tfoot"><button class="btn ghost" onclick="CATAN.tradeReoffer()">New offer</button><button class="btn ghost" onclick="CATAN.tradeCancel()">Cancel</button></div>
    </div>`);
  }
  // slim offerer bar (online). Default: the offer + New offer / Cancel. When a responder's corner is
  // tapped (ui.tradeSel), it shows THAT player's terms + a Trade (confirm) button.
  function showTradePrompt(pt) {
    let bar = $('tradeprompt');
    if (!bar) { bar = document.createElement('div'); bar.id = 'tradeprompt'; ($('app') || document.body).appendChild(bar); }
    const sel = ui.tradeSel, ctrSel = sel && pt.counters && pt.counters[sel], accSel = sel && pt.acceptedBy.includes(sel);
    if (sel && !ctrSel && !accSel) ui.tradeSel = null;   // that response is gone (withdrawn) -> back to default
    if (ui.tradeSel && (ctrSel || accSel)) {
      const p = state.players.find((x) => x.color === ui.tradeSel), terms = ctrSel || { give: pt.give, want: pt.want };
      bar.innerHTML = `<div class="tpoffer"><b>${escapeHtml(p.name)}</b> ${ctrSel ? 'counters' : 'accepts'} — you give ${offerStr(terms.give)} <span class="for">for</span> ${offerStr(terms.want)}</div>
        <div class="tpbtns"><button class="btn ghost" onclick="CATAN.tradeViewResponse(null)">Back</button><button class="btn" onclick="CATAN.tradeConfirm('${ui.tradeSel}')">Trade</button></div>`;
    } else {
      const others = state.players.filter((p) => p.color !== pt.from);
      const allDec = others.length > 0 && others.every((p) => pt.declinedBy.includes(p.color));
      const open = isOpenAsk(pt), nRep = Object.keys(pt.counters || {}).length;
      const msg = allDec ? 'Everyone declined.' : !open ? 'Tap a ✓ or ? on a corner to trade.'
        : nRep ? `${nRep} ${nRep > 1 ? 'replies' : 'reply'}. Tap a ? to see what ${nRep > 1 ? 'each wants' : 'they want'}.` : 'Waiting for their prices…';
      bar.innerHTML = `<div class="tpoffer">${open ? `You asked for ${offerStr(pt.want)}` : `You give ${offerStr(pt.give)} <span class="for">for</span> ${offerStr(pt.want)}`}</div>
        <div class="tpmsg">${msg}</div>
        <div class="tpbtns"><button class="btn ghost" onclick="CATAN.tradeReoffer()">New offer</button><button class="btn ghost" onclick="CATAN.tradeCancel()">Cancel</button></div>`;
    }
    bar.style.display = 'flex';
  }
  function hideTradePrompt() { const bar = $('tradeprompt'); if (bar) bar.style.display = 'none'; }
  // responder's view (non-proposer): the offer under the offerer's face + your resources on the same
  // swipe sheet as the builder. Leave it as-is -> Accept; drag any resource -> it becomes a counter.
  function renderTradeRespond(pt, meColor) {
    const from = state.players.find((p) => p.color === pt.from), me = state.players.find((p) => p.color === meColor);
    const iAcc = pt.acceptedBy.includes(meColor), iDec = pt.declinedBy.includes(meColor), myCounter = pt.counters && pt.counters[meColor];
    // No sheet when auto-declining this turn (decline so the offerer isn't left waiting) or you already responded.
    // Short of what's asked, you still see the offer: swap the missing cards for ones you have (a counter) or decline.
    if (ui.autoDeclineIdx === state.currentPlayerIndex) {
      if (!iDec && !iAcc && !myCounter) dispatch({ type: 'declineTrade', tid: pt.id }, meColor, 'decline');
      hideTradeSheets(); return;
    }
    if (iAcc || iDec || myCounter) { hideTradeSheets(); return; }   // you've responded -> wait for the offerer
    ui.tradeView = 'respond';
    // pre-fill the swipe sheet from the responder's frame: they GIVE the offerer's `want`, RECEIVE the `give`
    const key = pt.from + ':' + JSON.stringify(pt.give) + '|' + JSON.stringify(pt.want);
    if (!ui.trade || ui.trade.mode !== 'respond' || ui.trade.offerKey !== key) {
      ui.trade = { mode: 'respond', actor: meColor, offerFrom: pt.from, offerKey: key,
        give: { ...zeroRes(), ...pt.want }, want: { ...zeroRes(), ...pt.give } };
    }
    if (ui.respondKey === key && $('overlay').querySelector('.traderoot.respond')) { return; }   // sheet already up (same offer) — leave its listeners alone
    ui.respondKey = key;
    const res = HUD.res || {};
    const cols = HAND_ORDER.map((r) => {
      const hold = me.resources[r], g = ui.trade.give[r], w = ui.trade.want[r];
      return `<div class="tcol" data-r="${r}">${tradeSlotHTML(r, g, 'give')}<div class="tmid"><img src="${res[r] || ''}" alt=""><span class="tcount">${Math.max(0, hold - g + w)}</span></div>${tradeSlotHTML(r, w, 'want')}</div>`;
    }).join('');
    const valid = tradeRespValid();
    const avatar = seatAvatarSrc(from, state.players.indexOf(from));
    showFullMenu(`<div class="traderoot respond">
      <div class="tofferhead">
        <div class="tav" style="border-color:${PCOLOR[pt.from]}"><img src="${avatar}" alt="" onerror="this.style.display='none'"></div>
        <div class="tofferline">${isOpenAsk(pt)
          ? `<b>${escapeHtml(from.name)}</b> needs ${offerStr(pt.want)} <span class="for">·</span> what do you want for it?`
          : `<b>${escapeHtml(from.name)}</b> gives ${offerStr(pt.give)} <span class="for">for</span> ${offerStr(pt.want)}`}</div>
      </div>
      <div class="tradesheet"><div class="tmsg hidden"></div><div class="tgrid">${cols}</div></div>
      <div class="trespbtns">
        <button class="tautodecline" onclick="CATAN.tradeAutoDecline()" title="Auto-decline every trade this turn"><img class="tadg" src="${(HUD.trade || {}).get || ''}" alt=""><img class="tadv" src="${(HUD.trade || {}).give || ''}" alt=""></button>
        <button class="tclose" onclick="CATAN.tradeRespDecline()"><img src="${HUDP}decline.png" alt="Decline"></button>
      </div>
      <button class="tconfirm${valid ? '' : ' hidden'}" onclick="CATAN.tradeRespSend()"><img src="${HUDP}confirm.png" alt="Send"></button>
    </div>`);
    $('overlay').classList.add('trademode');
    document.body.classList.add('trading');
    tradeShortSync();
    setTimeout(attachTradeSwipe, 0);
  }
  // the offer this phone is showing (answers carry its id: the engine refuses them if the offer changed meanwhile)
  function seenTid() { return state && state.pendingTrade ? state.pendingTrade.id : undefined; }
  // close the overlay only if it's a trade sheet (the offer builder or the respond sheet): an offer
  // starting/ending must never take down the Knight question, dev cards, build menu, settings…
  function hideTradeSheets() { const o = $('overlay'); if (o && o.querySelector('.traderoot.respond, .traderoot .ttargets, .menuscreen.trade')) hideOverlay(); }
  // drive the pending-trade overlays off the shared state, on every render
  function syncTradeUI() {
    // "auto-decline this turn" only lasts the offerer's turn — drop it once the turn advances
    if (state && ui.autoDeclineIdx != null && ui.autoDeclineIdx !== state.currentPlayerIndex) ui.autoDeclineIdx = null;
    const pt = state && state.phase !== 'ended' && state.pendingTrade;   // an offer left open when the game ended is void
    if (!pt || (online && !myColor)) {   // (spectators never answer offers)
      ui.respondKey = null; ui.tradeSel = null; hideTradePrompt();
      if (ui.tradeView === 'wait' || ui.tradeView === 'respond') { ui.tradeView = null; hideTradeSheets(); }
      return;
    }
    const meColor = online ? myColor : activeColor();
    if (pt.from === meColor) { ui.tradeView = 'wait'; renderTradeWait(pt); }
    else { ui.tradeView = 'respond'; renderTradeRespond(pt, meColor); }
  }

  function awardsHTML() {
    const a = gameAwards();
    if (!a.length) return '';
    return `<div class="awards"><div class="awhead">Awards</div>${a.map(([ic, t, why]) =>
      `<div class="award"><span class="awic">${ic}</span><div><b>${t}</b><span>${why}</span></div></div>`).join('')}</div>`;
  }
  function showVictory(quiet) {   // quiet = returning from the dice stats: no fanfare/confetti replay
    if (quittingNow) return;     // I just quit: no fanfare on my way out
    if (ARCHIVE) quiet = true;   // a past game: no fanfare
    victoryShownFor = gameKey(); victoryFinal = cupFinal(state); if (state.cup && voiceOn() && LIVE.room) document.body.classList.add('vwin');   // cups, with voice on: corners grow around the card (the podium shows the faces itself)
    if (!quiet) playSound('win', 0.8);
    if (state.cup) { showCupVictory(quiet); return; }
    if (!ARCHIVE) STATS.loaded = false;   // a game just ended -> every client refetches stats on the next lobby visit
    if (quiet) podMain(); else podIntro();
  }
  // ---- game over, option B (HANDOVER §8, canvas "Design & UX sweep" boards 13-20) -------------------------------
  // Beat 1 (podIntro, ~2 s, tap skips): just the winner, fanfare, confetti, nothing to read. Beat 2 (podMain): the top
  // three on podium steps (their live faces when on the call), 4th and lower in rows beside them, awards (or the tapped
  // player's score) in the same column, and one strip of actions at the bottom. Drawn on a fixed 580x393 stage scaled
  // to the screen, so it never scrolls. The rematch vote shows on the faces and in the strip (the pinned #rmbar only
  // shows while someone is on the board). Cups keep their own card (showCupVictory).
  const POD_W = 580, POD_H = 393, POD_INTRO_MS = 2200;
  let podSel = null, podTok = 0;
  function podOn() { const o = $('overlay'); return !!(o && o.classList.contains('podmode') && !o.classList.contains('podintro') && !o.classList.contains('hidden')); }
  function podFit() {
    const p = document.querySelector('#overlay .pod'); if (!p) return;
    const cs = getComputedStyle(document.documentElement), px = (v) => parseFloat(cs.getPropertyValue(v)) || 0;
    const w = innerWidth - px('--sa-l') - px('--sa-r'), h = innerHeight - px('--sa-t') - px('--sa-b');
    p.style.setProperty('--podk', Math.max(0.5, Math.min(1.7, w / POD_W, h / POD_H)).toFixed(3));
  }
  window.addEventListener('resize', () => setTimeout(podFit, 60));
  function podDomination(rows) {   // the winner held every rival under 10 (all VP revealed at game end); only a real win to 10+
    return rows.length > 1 && !state.quitBy && (state.targetPoints || 10) >= 10 && rows[0].vp >= (state.targetPoints || 10) && rows.every((s) => s.p.color === state.winner || s.vp < 10);
  }
  function podIntro() {
    const tok = ++podTok, rows = finishOrder(state), w = state.players.find((p) => p.color === state.winner), dom = podDomination(rows);
    const src = seatAvatarSrc(w, state.players.indexOf(w)), wr = rows.find((r) => r.p.color === w.color);
    showOverlay(`<div class="winwrap podin${dom ? ' domination' : ''}">
      <div class="winhead"><div class="winrays"></div><img class="crown" src="${HUDP}crown.png" alt="">
        <div class="winava" style="background:${PCOLOR[w.color]}">${src ? `<img src="${src}" alt="">` : ''}</div></div>
      <h2>${victoryTitle()}</h2><div class="podinsub">${wr ? wr.vp : ''} VP</div>
      ${dom ? '<div class="dombadge">DOMINATION<span>every rival held under 10</span></div>' : ''}
      <div class="podskip">tap to skip</div></div>`);
    const o = $('overlay'); o.classList.add('podmode', 'podintro');
    o.onclick = () => { if (tok === podTok) podMain(); };
    spawnConfetti(o, dom ? 120 : 64);
    if (dom) setTimeout(() => playSound('win', 0.55), 500);
    setTimeout(() => { if (tok === podTok && $('overlay').classList.contains('podintro')) podMain(); }, POD_INTRO_MS + (dom ? 600 : 0));
  }
  function podMain() {
    podTok++; podSel = null;
    showOverlay(podHTML());   // replaces the intro (and its confetti)
    const o = $('overlay'); o.classList.add('podmode');
    // tap empty space = look at the board (anything that does something, a player or the strip keeps its own tap)
    o.onclick = (e) => { if (!podOn() || (e.target.closest && e.target.closest('button, a, .pslot, .pdrow, #podpanel, .pstrip, .pnotes, .pasks'))) return; CATAN.viewBoard(); };
    podFit(); voiceMountVideos(); podRefresh(); syncRmBar();
  }
  const POD_ICO = {
    re: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.5-4.6M4 13a8 8 0 0 0 14.5 4.6"/><path d="M5 2.5v4h4M19 21.5v-4h-4"/></svg>',
    board: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z"/></svg>',
    dice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.4" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/></svg>',
    door: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M10 8l-4 4 4 4M6 12h10"/></svg>',
    tick: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    cross: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  };
  const ordinal = (n) => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
  // what a score is made of: settlements, cities, Longest Road, Largest Army, VP cards
  function podParts(c) {
    const p = state.players.find((x) => x.color === c); let st = 0, ci = 0;
    Object.values(state.settlements || {}).forEach((b) => { if (b.owner === c) { if (b.type === 'city') ci++; else st++; } });
    const vpc = p ? p.devCards.concat(p.newDevCards || []).filter((d) => d === 'victory_point').length : 0;
    return { st, ci, road: !!(p && p.hasLongestRoad), army: !!(p && p.hasLargestArmy), vpc, len: C.longestRoadLength(state, c), kn: p ? p.playedKnights : 0 };
  }
  function podBits(c) {
    const q = podParts(c), pc = ASSETS.pieces || {}, bd = HUD.badge || {}, im = (src, alt) => src ? `<img src="${src}" alt="${alt}">` : '';
    return (q.st ? `<span class="pbk">${im(pc.settlement && pc.settlement[c], 'settlements')}${q.st}</span>` : '')
      + (q.ci ? `<span class="pbk">${im(pc.city && pc.city[c], 'cities')}${q.ci}</span>` : '')
      + (q.road ? `<span class="pbk" title="Longest Road">${im(bd.road, 'Longest Road')}</span>` : '')
      + (q.army ? `<span class="pbk" title="Largest Army">${im(bd.army, 'Largest Army')}</span>` : '')
      + (q.vpc ? `<span class="pbk" title="VP cards">${im(bd.vp, 'VP cards')}${q.vpc}</span>` : '');
  }
  function podFace(p, cls, noBadges) {   // a player's picture: their live camera (data-vid) when they're on the call, else their photo
    const i = state.players.indexOf(p), src = seatAvatarSrc(p, i), pid = online ? seatPlayerId(p.color) : null;
    const img = src ? `<img class="pfimg" src="${src}" alt="" onerror="this.remove()">` : `<span class="pfini">${escapeHtml((p.name || '?')[0])}</span>`;
    return `<div class="${cls}"${pid ? ` data-vid="${escapeHtml(pid)}"` : ''} style="border-color:${PCOLOR[p.color]};background:${PCOLOR[p.color]}">${img}`
      + (noBadges ? '' : `<span class="pvb" data-vb="${p.color}">${pid ? voiceBadges(pid) : ''}</span>`);
  }
  function podHTML() {
    const rows = finishOrder(state), n = rows.length, top = rows.slice(0, Math.min(3, n)), rest = rows.slice(3);
    const vpOf = {}; rows.forEach((r, i) => { vpOf[r.p.color] = { vp: r.vp, place: i + 1 }; });
    const dom = podDomination(rows), quit = state.quitBy;
    // podium: 2nd left, 1st in the middle, 3rd right (two players: just the two, centred)
    const order = n >= 3 ? [1, 0, 2] : [1, 0], X = n >= 3 ? [0, 123, 246] : [61, 184];
    const stepH = [96, 74, 60];
    const slots = order.map((ri, k) => {
      const r = top[ri]; if (!r) return '';
      const p = r.p, c = p.color, me = online && c === myColor, first = ri === 0;
      return `<div class="pslot${first ? ' p1' : ''}" style="left:${X[k]}px">
        ${me ? '<span class="pyou">YOU</span>' : ''}${first ? '<img class="pcrown" src="' + HUDP + 'crown.png" alt="">' : ''}
        <div class="ptile" data-pc="${c}" onclick="CATAN.podPick('${c}')">${podFace(p, 'pface')}<span class="pnm">${escapeHtml(p.name)}</span></div>
          <span class="pmk" data-mk="${c}"></span></div>
        <div class="pstep" style="height:${stepH[ri]}px"><span class="prk">${ordinal(ri + 1)}</span>${c === quit ? '<span class="pquit">🚪 quit</span>' : ''}<b class="pstvp">${r.vp}<small>VP</small></b><span class="pbks">${podBits(c)}</span></div>
      </div>`;
    }).join('');
    const rowsH = rest.map((r, i) => {
      const p = r.p, c = p.color, me = online && c === myColor;
      return `<div class="pdrow${me ? ' me' : ''}" data-pc="${c}" onclick="CATAN.podPick('${c}')"><span class="prrk">${ordinal(i + 4)}</span>
        <div class="prfw">${podFace(p, 'prface', true)}</div><span class="pmk" data-mk="${c}"></span></div>
        <span class="prn">${escapeHtml(p.name)}${me ? ' <small>(you)</small>' : ''}${c === quit ? ' <span class="pquit">🚪 quit</span>' : ''}</span>
        <span class="vrow pvr" data-vb="${c}">${online && seatPlayerId(c) ? voiceBadges(seatPlayerId(c)) : ''}</span><b class="prvp">${r.vp}</b></div>`;
    }).join('');
    const notes = (ARCHIVE ? `<div class="pnote">📅 Final board · ${pastWhen()}</div>` : '')
      + (PRACTICE.on ? `<div class="pnote">🧪 Practice game: nothing recorded.</div><div id="podprac">${podPracHTML()}</div>` : state.friendly ? '<div class="pnote">🤝 Friendly game: not recorded in Stats.</div>' : '')
      + quitNoteHTML();
    return `<div class="pod${n >= 6 ? ' n6' : ''}${rest.length ? '' : ' norest'}">
      <div class="phead"><h2 id="vtitle">${victoryTitle()}</h2>${dom ? '<span class="pdom">DOMINATION</span>' : ''}</div>
      <div class="pasks" id="podask"></div>
      <div class="ppodium${n < 3 ? ' two' : ''}">${slots}<div class="pground"></div></div>
      <div class="pside">${notes ? `<div class="pnotes">${notes}</div>` : ''}${rowsH}<div id="podpanel">${podPanelHTML()}</div></div>
      <div class="pstrip" id="podstrip"></div>
    </div>`;
  }
  // the right-hand panel: the awards, or (after a tap on someone) how that player scored
  function podPanelHTML() {
    if (podSel) {
      const p = state.players.find((x) => x.color === podSel); if (!p) { podSel = null; return podPanelHTML(); }
      const c = p.color, q = podParts(c), vp = C.victoryPoints(state, c, true), pc = ASSETS.pieces || {}, bd = HUD.badge || {};
      const ln = (src, txt, pts) => `<div class="pdl">${src ? `<img src="${src}" alt="">` : '<i></i>'}<span>${txt}</span><b>${pts}</b></div>`;
      const T = (state.tally || {})[c], g = luckGap(T), rob = robbedCount(c);
      const extra = [g ? (g.cards ? `Dice paid ${g.got} cards, fair ${Math.round(g.fair)}.` : `Numbers came up ${g.got} times, normal ${Math.round(g.fair)}.`) : '',
        rob ? `Robbed ${rob === 1 ? 'once' : rob === 2 ? 'twice' : rob + ' times'}.` : '', (state.gg || []).includes(c) ? 'Said GG.' : ''].filter(Boolean).join(' ');
      return `<div class="pdet"><div class="pdh"><span>${escapeHtml(p.name)}</span><button class="pdx" onclick="event.stopPropagation();CATAN.podPick(null)" aria-label="Back to the awards">×</button></div>
        ${ln(pc.settlement && pc.settlement[c], `${q.st} settlement${q.st === 1 ? '' : 's'}`, q.st)}
        ${ln(pc.city && pc.city[c], `${q.ci} cit${q.ci === 1 ? 'y' : 'ies'}`, q.ci * 2)}
        ${ln(bd.road, q.road ? `Longest Road, ${q.len}` : `Longest road ${q.len}`, q.road ? 2 : 0)}
        ${ln(bd.army, q.army ? `Largest Army, ${q.kn} knight${q.kn === 1 ? '' : 's'}` : `${q.kn} knight${q.kn === 1 ? '' : 's'} played`, q.army ? 2 : 0)}
        ${q.vpc ? ln(bd.vp, `${q.vpc} VP card${q.vpc === 1 ? '' : 's'}`, q.vpc) : ''}
        <div class="pdl pdt"><i></i><span>Total</span><b>${vp} VP</b></div>
        ${extra ? `<div class="pdx2">${extra}</div>` : ''}</div>`;
    }
    const a = gameAwards();
    if (!a.length) return '<div class="pah">Awards</div><div class="pnone">No awards this game.</div>';
    return '<div class="pah">Awards</div>' + a.map(([ic, t, , c, short]) => {
      const p = state.players.find((x) => x.color === c);
      return `<div class="paw" onclick="CATAN.podPick('${c}')"><span class="paic">${ic}</span><span class="pat"><b>${t}</b>${escapeHtml(p ? p.name : '')}${short ? ', ' + short : ''}</span></div>`;
    }).join('');
  }
  function podPick(c) {
    podSel = c && c !== podSel ? c : null;
    const el = $('podpanel'); if (el) el.innerHTML = podPanelHTML();
    document.querySelectorAll('#overlay .pod [data-pc]').forEach((t) => t.classList.toggle('sel', t.getAttribute('data-pc') === podSel));
  }
  // the vote on each face: ✓ said yes, … not yet, ✗ said no (for 4 s after); GG tag for those who said it
  function podMark(c) {
    const rm = state.rm, gg = (state.gg || []).includes(c) ? '<i class="pgg">GG</i>' : '';
    return gg;   // v-NEXT: the vote lives in the strip (option A's design); all in = every face glows green (.pod.allin)
  }
  // the vote box in the strip: "Rematch?", a small face per player (✓ in, ✗ said no, dimmed = not yet), the time left
  function podVoteBox(rm, label, tail) {
    const faces = finishOrder(state).map(({ p }) => {
      const c = p.color, src = seatAvatarSrc(p, state.players.indexOf(p));
      const v = rm.votes && rm.votes[c] === 'y' ? 'y' : rm.no === c && !rm.cancel ? 'n' : 'w';
      return `<span class="pmf ${v}" style="border-color:${PCOLOR[c]};background:${PCOLOR[c]}" title="${escapeHtml(p.name)}">${src ? `<img src="${src}" alt="">` : `<b>${escapeHtml((p.name || '?')[0])}</b>`}`
        + (v === 'w' ? '' : `<i>${v === 'y' ? POD_ICO.tick : POD_ICO.cross}</i>`) + '</span>';
    }).join('');
    return `<div class="pvbox${tail ? ' end' : ''}"><span class="pq">${label}</span>${faces}${tail || '<span class="ptm" data-rmtm></span><span class="pprog" id="podprog" style="width:' + podPct(rm) + '%"></span>'}</div>`;
  }
  // practice: try the vote from the other side (a computer asks); the computers answer a vote within a few seconds
  function podPracHTML() { return PRACTICE.on && !rmPending(state.rm) ? '<button class="linkbtn pprac" onclick="CATAN.practiceBotAsk()">🧪 Let a computer ask for a rematch</button>' : ''; }
  function practiceBotAsk() {
    if (!PRACTICE.on || !state || state.phase !== 'ended' || rmPending(state.rm)) return;
    const b = PRACTICE.bots[(Math.random() * PRACTICE.bots.length) | 0], id = Math.random().toString(36).slice(2, 8);
    rmWrite((s) => { if (s.phase !== 'ended' || rmPending(s.rm)) return false; s.rm = { id, by: b, votes: { [b]: 'y' } }; });
  }
  function practiceRmTick() {   // each computer answers ~1.3 s apart; about 1 vote in 4, one of them says "not this time"
    const rm = state.rm; if (!PRACTICE.on || !rmPending(rm) || rmAllIn(rm)) return;
    if (!rmSeen[rm.id]) rmSeen[rm.id] = Date.now();
    if (!(rm.id in PRACTICE_RM_NO)) { const left = PRACTICE.bots.filter((c) => rm.by !== c); PRACTICE_RM_NO[rm.id] = left.length && Math.random() < 0.25 ? left[(Math.random() * left.length) | 0] : null; }
    const todo = PRACTICE.bots.filter((c) => !(rm.votes && rm.votes[c] === 'y'));
    const done = PRACTICE.bots.length - todo.length;
    if (!todo.length || Date.now() - rmSeen[rm.id] < 1300 * (done + 1)) return;
    const c = todo[0], no = PRACTICE_RM_NO[rm.id] === c, id = rm.id;
    rmWrite((s) => { if (!s.rm || s.rm.id !== id || !rmPending(s.rm)) return false; if (no) s.rm.no = c; else s.rm.votes[c] = 'y'; });
  }
  const PRACTICE_RM_NO = {};
  function podPct(rm) { const t0 = rmSeen[rm.id] || Date.now(); return Math.max(0, Math.min(100, 100 * (RM_MS - (Date.now() - t0)) / RM_MS)).toFixed(1); }
  function podTm(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function podStripHTML() {
    const B = (cls, click, ico, label, aria) => `<button class="btn wood pb${cls}" onclick="${click}"${aria ? ` aria-label="${aria}"` : ''}>${ico || ''}${label || ''}</button>`;
    const icons = () => B(' ic', 'CATAN.viewBoard()', POD_ICO.board, '', 'Look at the board') + B(' ic', "CATAN.openDiceStats('victory')", POD_ICO.dice, '', 'Dice stats');
    const full = () => B('', 'CATAN.viewBoard()', POD_ICO.board, 'Board') + B('', "CATAN.openDiceStats('victory')", POD_ICO.dice, 'Dice');
    if (ARCHIVE) return full() + B(' grow pexit', 'CATAN.closePast()', POD_ICO.door, 'Back to stats');
    if (!online || !myColor) return full() + B(' grow pexit', 'CATAN.confirmExit()', POD_ICO.door, 'Lobby');   // watching
    const gg = !(state.gg || []).includes(myColor) ? B('', 'CATAN.gg()', '', 'GG', 'Say good game') : '';
    const lobby = (lbl) => B(' pexit', 'CATAN.leaveEnded()', POD_ICO.door, lbl, 'Leave for the lobby');
    const rm = state.rm, left = state.left || [];
    if (left.length) return `<div class="pmsg">🚪 ${escapeHtml(nameList(left))} ${left.length > 1 ? 'have' : 'has'} left. No rematch.</div>` + gg + icons() + B(' ic pexit', 'CATAN.leaveEnded()', POD_ICO.door, '', 'Leave for the lobby');
    if (qvOpen(state)) return '<div class="pmsg">First the table votes at the top ↑</div>' + icons() + B(' ic pexit', 'CATAN.leaveEnded()', POD_ICO.door, '', 'Leave for the lobby');
    const exitI = B(' ic pexit', 'CATAN.leaveEnded()', POD_ICO.door, '', 'Leave for the lobby');
    if (rmPending(rm)) {
      if (rmAllIn(rm)) return `<div class="pgo">${POD_ICO.tick}Everyone's in!</div>`;
      if (rm.votes && rm.votes[myColor] === 'y') return podVoteBox(rm, 'Rematch?') + (rm.by === myColor ? B('', 'CATAN.rmCancel()', '', 'Cancel', 'Cancel the rematch') : '') + icons() + exitI;
      return podVoteBox(rm, 'Rematch?') + `<button class="btn pb pin" onclick="CATAN.rmVote('y')">I'm in</button>` + B(' pnot', "CATAN.rmVote('n')", '', 'Not now') + icons() + exitI;
    }
    if (rm && rm.id) {   // said no / ran out / cancelled: say so for 4 s, then the normal strip comes back
      const t0 = rmEndSeen[rm.id] || (rmEndSeen[rm.id] = Date.now());
      if (Date.now() - t0 < 4000) {
        const who = rm.no === myColor ? 'You' : escapeHtml(nameOf(rm.no));
        const msg = rm.cancel ? `${who} cancelled` : rm.no ? `${who}: not now` : 'Time ran out';
        return podVoteBox(rm, 'No rematch', `<span class="pnomsg">${msg}</span>`) + icons() + exitI;
      }
    }
    return `<button class="btn pb grow" onclick="CATAN.rmPropose()">${POD_ICO.re}${PHX ? 'Sail again' : 'Rematch'}</button>` + gg + full() + lobby(PRACTICE.on ? 'Back' : 'Lobby');
  }
  function podAskHTML() {   // v-NEXT: the question moved into the strip's vote box (kept as a no-op for the refresh)
    return '';
    const rm = state.rm;
    if (!online || !myColor || !rmPending(rm) || rmAllIn(rm) || (rm.votes && rm.votes[myColor] === 'y')) return '';
    return `<div class="pask">${POD_ICO.re}<span><b>${escapeHtml(nameOf(rm.by))}</b> wants a rematch</span><span class="ptm" data-rmtm></span></div>`;
  }
  function podTick() {
    const rm = state && state.rm; if (!rmPending(rm)) return;
    if (!rmSeen[rm.id]) rmSeen[rm.id] = Date.now();
    const left = RM_MS - (Date.now() - rmSeen[rm.id]), txt = podTm(left);
    document.querySelectorAll('#overlay [data-rmtm]').forEach((el) => { if (el.textContent !== txt) el.textContent = txt; });
    const pg = $('podprog'); if (pg) pg.style.width = Math.max(0, Math.min(100, 100 * left / RM_MS)).toFixed(1) + '%';
  }
  // cheap refresh (every second and on every update): only what changed is rewritten, so a tap never lands on a vanishing button
  function podRefresh() {
    if (!podOn() || !state || state.phase !== 'ended') return;
    const set = (el, h) => { if (el && el._k !== h) { el._k = h; el.innerHTML = h; } };
    set($('podstrip'), podStripHTML());
    set($('podask'), podAskHTML());
    set($('podprac'), podPracHTML());
    document.querySelectorAll('#overlay .pod [data-mk]').forEach((el) => set(el, podMark(el.getAttribute('data-mk'))));
    const pod = document.querySelector('#overlay .pod'); if (pod) pod.classList.toggle('allin', !!(rmPending(state.rm) && rmAllIn(state.rm)));
    podTick();
  }
  function podVoice() {   // mic / camera badges changed: redraw them (the pictures themselves are kept by voiceMountVideos)
    if (!podOn()) return;
    document.querySelectorAll('#overlay .pod [data-vb]').forEach((el) => {
      const id = online ? seatPlayerId(el.getAttribute('data-vb')) : null, h = id ? voiceBadges(id) : '';
      if (el._k !== h) { el._k = h; el.innerHTML = h; }
    });
  }
  // the game-over screen inside a cup: this game's winner + the standings (between games), or the champion
  function pastWhen() { const d = new Date(ARCHIVE.at); return `${MONTH_ABBR[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`; }
  function showCupVictory(quiet) {
    const k = state.cup, fin = cupFinal(state), T = cupTable(state);
    const hero = fin ? T[0].p : state.players.find((p) => p.color === state.winner);
    const src = seatAvatarSrc(hero, state.players.indexOf(hero));
    const title = fin ? `🏆 ${escapeHtml(hero.name)} wins ${escapeHtml(cupTitle(k))}!` : `${escapeHtml(hero.name)} wins game <span class="rpsn">${k.n}</span>`;
    const sub = fin ? `<div class="cupsub">${escapeHtml(cupSub(k))} · ${T[0].pts} pts · won ${T[0].wins} of ${T[0].places.length}${k.stop && k.n < k.games ? ' · ended early' : ''}</div>` : '';
    const btns = ARCHIVE ? `<button class="btn full" onclick="CATAN.closePast()">Back to stats</button>` : myColor ? `<button class="btn wood full" onclick="CATAN.leaveEnded()">${fin ? 'Back to lobby' : 'Step away · come back later'}</button>`
      : `<button class="btn full" onclick="CATAN.confirmExit()">Back to lobby</button>`;
    showOverlay(`<div class="winwrap${fin ? ' cupfinal' : ''}">
      <div class="winhead"><div class="winrays"></div><img class="crown" src="${HUDP}crown.png" alt="">
        <div class="winava" style="background:${PCOLOR[hero.color]}">${src ? `<img src="${src}" alt="">` : ''}</div>${fin ? '<span class="cuptrophy">🏆</span>' : ''}</div>
      <h2>${title}</h2>${sub}${ARCHIVE ? `<div class="pastnote">📅 Final board · ${pastWhen()}</div>` : ''}${state.friendly ? '<div class="quitnote">🤝 Friendly tournament: not recorded in Stats.</div>' : ''}${quitNoteHTML()}
      ${myColor ? `<div id="rmpanel">${rematchPanelHTML()}</div>` : ''}
      <div id="ggrow">${ggHTML()}</div>
      ${cupStandingsHTML()}
      ${fin ? cupAwardsHTML() : awardsHTML()}
      <div class="winrow"><button class="btn wood" onclick="CATAN.viewBoard()">🗺️ View board</button><button class="btn wood" onclick="CATAN.openDiceStats('victory')">📊 Dice stats</button></div>
      ${btns}</div>`);
    refreshGG(); syncRmBar();
    $('overlay').onclick = (e) => { if (e.target.id === 'overlay') CATAN.viewBoard(); };
    if (quiet) return;
    spawnConfetti($('overlay'), fin ? 140 : 50);
    if (fin) setTimeout(() => playSound('win', 0.6), 600);
  }
  // confetti uses the real ripped gold-star sprite, mixed with player-colour flecks
  function spawnConfetti(host, n) {
    if (!host) return;
    const colors = ['#e9c45a', '#ffd76b', '#cf3b34', '#2f6bd6', '#3da34d', '#e8c41f', '#ffffff'];
    const rnd = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < n; i++) {
      const star = Math.random() < 0.55;
      const c = document.createElement(star ? 'img' : 'i');
      c.className = 'confetti' + (star ? ' star' : '');
      if (star) { c.src = (HUDP + 'star.png'); const sz = rnd(12, 22).toFixed(0); c.style.width = sz + 'px'; c.style.height = sz + 'px'; }
      else { c.style.background = colors[(Math.random() * colors.length) | 0]; c.style.width = rnd(6, 11).toFixed(0) + 'px'; c.style.height = rnd(8, 15).toFixed(0) + 'px'; if (Math.random() < 0.45) c.style.borderRadius = '50%'; }
      c.style.left = rnd(0, 100).toFixed(1) + 'vw';
      c.style.setProperty('--sway', rnd(-70, 70).toFixed(0) + 'px');
      c.style.animationDuration = rnd(2.4, 4.6).toFixed(2) + 's';
      c.style.animationDelay = rnd(0, 2.2).toFixed(2) + 's';
      host.appendChild(c);
    }
  }

  let toastT = null;
  function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2200); }
  // ---- game-event feed: shows what just happened IN the top banner (in place of "X — your turn"),
  //      reverting to the turn indicator when the queue empties. Driven off the engine's state.log
  //      (+ owner diffs for longest road / largest army), so it fires the same for actor & observers.
  let announceT = null, announceQ = [], announceCur = null;
  function announce(msg) { if (!msg) return; announceQ.push(msg); if (!announceCur) nextAnnounce(); }
  function nextAnnounce() {
    if (!announceQ.length) { announceCur = null; renderBanner(); return; }
    announceCur = announceQ.shift(); renderBanner();
    clearTimeout(announceT); announceT = setTimeout(nextAnnounce, 2400);
  }
  // longest road / largest army aren't in the engine log -> announce them off an owner diff
  function announceMilestones(a, s) {
    if (!a || !s) return;
    const nm = (c) => { const p = (s.players || []).find((x) => x.color === c); return p ? p.name : null; };
    if (s.longestRoadOwner && s.longestRoadOwner !== a.longestRoadOwner) { const n = nm(s.longestRoadOwner); if (n) announce(`${n} now holds the Longest Road 🛣️`); }
    if (s.largestArmyOwner && s.largestArmyOwner !== a.largestArmyOwner) { const n = nm(s.largestArmyOwner); if (n) announce(`${n} now holds the Largest Army ⚔️`); }
  }
  // Map a raw engine log line to a feed message, or null to stay silent (setup, the "7 activates"
  // line, wins — those have their own on-screen feedback).
  function eventMsg(line) {
    if (!line) return null;
    let m;
    if ((m = line.match(/^(.*) rolled (\d+)\.$/))) return `${m[1]} rolled ${m[2]} 🎲`;
    if (/ built a road\.$/.test(line)) return line.replace(/\.$/, ' 🛤️');
    if (/ built a settlement\.$/.test(line)) return line.replace(/\.$/, ' 🏠');
    if (/ upgraded to a city\.$/.test(line)) return line.replace(/ upgraded to a city\.$/, ' built a city 🏛️');
    if (/ bought a development card\.$/.test(line)) return line.replace(/ bought a development card\.$/, ' bought a dev card 🎴');
    if (/ played a knight\.$/.test(line)) return line.replace(/ played a knight\.$/, ' played a Knight ⚔️');
    if (/ played Road Building\.$/.test(line)) return line.replace(/\.$/, ' 🛣️');
    if (/ played Year of Plenty\.$/.test(line)) return line.replace(/\.$/, ' 🌾');
    if (/ monopolised \w+ \(\+\d+\)\.$/.test(line)) return null;   // the Monopoly show posts its own line when the tally lands
    if ((m = line.match(/^(.*) stole a card from (.+)\.$/))) return `${m[1]} robbed ${m[2]} 🃏`;
    if ((m = line.match(/^(.*) traded with (.+)\.$/))) return `${m[1]} traded with ${m[2]} 🤝`;
    return null;
  }
  function announceFromLog(oldLog, newLog) {
    if (!newLog || !newLog.length) return;
    const start = (oldLog && oldLog.length) ? oldLog.length : 0;
    for (let i = start; i < newLog.length; i++) { const msg = eventMsg(newLog[i]); if (msg) announce(msg); }
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  // a photo must be an image we serve or an uploaded image (anything else could smuggle markup in)
  function safeImg(u) { return typeof u === 'string' && (/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(u) || /^assets\/[\w\-./]+$/.test(u) || !!portraitCode(u)) ? u : null; }
  function safeCode(c) { return typeof c === 'string' && /^[A-Z0-9]{4,6}$/.test(c); }
  // a player's round face: their uploaded photo if any, else their initial on a tinted disc
  function faceHTML(name, dataUrl, extra) {
    const cls = 'face' + (extra ? ' ' + extra : '');
    dataUrl = safeImg(dataUrl);
    if (dataUrl) return `<span class="${cls}"><img src="${dataUrl}" alt=""></span>`;
    return `<span class="${cls} init">${escapeHtml((String(name || '?').trim()[0] || '?')).toUpperCase()}</span>`;
  }
  // ---- broadcast messages: quick chat every online player sees -------
  // Default quick-chat presets, used until a player saves their own (managed in-game or from profile).
  const DEFAULT_QUICK_MSGS = ['yalla', 'haha', 'wtf', 'hek sarit?', 'ma32oul?!', 'shu hal 7azz', 'fayyish', 'wleeee', 'tfeh', 'bel marra', 'ahbil', 'habibi', 'tizeh fik', 'nikouna'];
  const BC_COOLDOWN = 1500;   // min gap between messages (anti-spam) — replaces the old 3-per-game cap
  let lastBcAt = 0, bctoastT = null;
  function bcReady() { return online && myColor && (Date.now() - lastBcAt >= BC_COOLDOWN); }
  // the quick-chat picker: your presets as one-tap chips + a custom typed message + edit
  function openQuickChat() {
    if (!online || !myColor) return;
    const chips = AUTH.quickList().map((m, i) => `<button class="qcchip" onclick="CATAN.quickSendIdx(${i})">${escapeHtml(m)}</button>`).join('');
    showOverlay(`<h3>Quick chat</h3>
      <div class="qcgrid">${chips}</div>
      <div class="trow2"><button class="btn wood" onclick="CATAN.openCustomMsg()">✏️ Type…</button><button class="btn ghost" onclick="CATAN.manageQuick('game')">⚙️ Edit</button></div>
      <div class="qcdiv"></div>
      <button id="qcmic" class="qcmic">🎤 <span>Tap to record a voice note</span></button>
      <button class="btn ghost full" onclick="CATAN.close()">Close</button>`);
    const o = $('overlay'); if (o) o.onclick = (e) => { if (e.target === o) CATAN.close(); };
    attachMic();
  }
  // Tap to record -> a recording panel with Send / Cancel (robust on iOS; press-and-hold there is
  //   fragile because the button gets replaced mid-hold, so the release never lands).
  let recTicker = null;
  function attachMic() {
    const mic = $('qcmic'); if (!mic) return;
    mic.addEventListener('click', () => { if (!VOICE.recording) startRecUI(); });
  }
  async function startRecUI() {
    const ok = await VOICE.start();
    if (!ok) return;
    const sh = document.querySelector('#overlay .sheet'); if (!sh) return;
    const o = $('overlay'); if (o) o.onclick = null;   // no tap-outside-to-close while recording — use Send/Cancel
    sh.innerHTML = `<div class="vrec"><div class="vrecdot"></div><div class="vrectime" id="vrectime">0:00</div>
      <div class="vrecbtns"><button class="btn" onclick="CATAN.recStop()">⏹ Send</button><button class="btn ghost" onclick="CATAN.recCancel()">Cancel</button></div>
      <div class="vrechint">Recording… tap Send when done (max 10s)</div></div>`;
    if (recTicker) clearInterval(recTicker);
    recTicker = setInterval(() => { const s = Math.min(10, Math.floor((Date.now() - VOICE.startT) / 1000)); const tt = $('vrectime'); if (tt) tt.textContent = '0:' + String(s).padStart(2, '0'); }, 150);
    VOICE.onauto = () => finishRec(false);   // hit 10s -> auto-send
  }
  function finishRec(cancel) {
    if (recTicker) { clearInterval(recTicker); recTicker = null; }
    const rec = VOICE.stop(cancel);
    hideOverlay(); render();
    if (rec) sendVoice(rec);
  }
  // draft survives forced interruptions (a 7 forcing YOU to discard replaces the overlay) —
  // kept on every keystroke, restored next time the box opens, cleared on send.
  let bcDraft = '';
  function openBroadcast() {
    if (!online || !myColor) return;
    showOverlay(`<h3>Quick message</h3>
      <input id="bcInput" class="authin" maxlength="50" placeholder="Say something…" autocomplete="off" value="${escapeHtml(bcDraft)}" oninput="CATAN.bcKeep(this.value)">
      <div class="trow2"><button class="btn ghost" onclick="CATAN.close()">Cancel</button><button class="btn" onclick="CATAN.sendBroadcast()">Send</button></div>`);
    const el = $('bcInput'); if (el) el.focus();   // synchronous -> iOS keyboard opens within the tap
  }
  // send a preset chip straight away
  function quickSend(text) {
    hideOverlay(); render();
    sendBroadcastText(text);
  }
  function sendBroadcastMsg() {
    const el = $('bcInput'); const text = (el && el.value || '').trim().slice(0, 50);
    bcDraft = '';   // sent (or deliberately submitted empty) -> the draft is done
    hideOverlay(); render();
    sendBroadcastText(text);
  }
  function sendBroadcastText(text) {
    text = (text || '').trim().slice(0, 50);
    if (!text || !online || !meKey()) return;
    if (Date.now() - lastBcAt < BC_COOLDOWN) { toast('Easy — one sec'); return; }
    lastBcAt = Date.now();
    const msg = { name: AUTH.me.name, avatar: AUTH.me.avatar || null, text, table: LOBBY.table || null, code: NET.code || LOBBY.table || null, color: myColor || null };
    LOBBY.sendBroadcast(msg);
    showBroadcast(Object.assign({}, msg, { color: meKey() }));   // local echo — broadcast doesn't deliver back to the sender
  }
  // ---- voice notes -------------------------------------------------------------------------
  // Recorded via Web Audio (NOT MediaRecorder, whose webm/opus won't play on iOS) and encoded to
  // WAV — universally playable on iOS/Android/desktop. Uploaded to a game-scoped Storage folder,
  // the URL broadcast over the same channel as text, purged when the game ends.
  const VOICE_MAX_MS = 10000, VOICE_RATE = 16000;
  function downsampleTo(buf, inRate, outRate) {
    if (outRate >= inRate) return buf;
    const ratio = inRate / outRate, outLen = Math.round(buf.length / ratio), out = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const start = Math.floor(i * ratio), end = Math.min(buf.length, Math.floor((i + 1) * ratio));
      let sum = 0, n = 0; for (let j = start; j < end; j++) { sum += buf[j]; n++; }
      out[i] = n ? sum / n : 0;
    }
    return out;
  }
  function encodeWav(samples, rate) {
    const n = samples.length, ab = new ArrayBuffer(44 + n * 2), v = new DataView(ab);
    const wr = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    wr(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); wr(8, 'WAVE'); wr(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    wr(36, 'data'); v.setUint32(40, n * 2, true);
    let o = 44; for (let i = 0; i < n; i++) { const s = Math.max(-1, Math.min(1, samples[i])); v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; }
    return new Blob([ab], { type: 'audio/wav' });
  }
  const VOICE = {
    ctx: null, stream: null, proc: null, source: null, chunks: [], inRate: 48000, recording: false, startT: 0, timer: null,
    async start() {
      if (this.recording) return false;
      if (WT.live) { toast('Stop talking first'); return false; }
      // Create the AudioContext + kick off getUserMedia synchronously (both must run inside the
      // user gesture on iOS), then await them.
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('Voice not supported here'); return false; }
      micSessionOn();
      this.ctx = new Ctx();
      const resumeP = this.ctx.resume().catch(() => { });
      let stream;
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
      catch (e) { try { this.ctx.close(); } catch (_) { } this.ctx = null; micSessionOff(); toast('Microphone access needed'); return false; }
      await resumeP;
      // iOS often re-suspends the context across the permission prompt — resume again so onaudioprocess fires
      if (this.ctx.state === 'suspended') { try { await this.ctx.resume(); } catch (_) { } }
      this.stream = stream;
      this.inRate = this.ctx.sampleRate; this.source = this.ctx.createMediaStreamSource(stream);
      this.proc = this.ctx.createScriptProcessor(4096, 1, 1); this.chunks = []; this.recording = true; this.startT = Date.now();
      this.proc.onaudioprocess = (e) => { if (this.recording) this.chunks.push(new Float32Array(e.inputBuffer.getChannelData(0))); };
      this.source.connect(this.proc); this.proc.connect(this.ctx.destination);
      this.timer = setTimeout(() => { if (VOICE.recording && VOICE.onauto) VOICE.onauto(); }, VOICE_MAX_MS);
      return true;
    },
    _teardown() {
      clearTimeout(this.timer);
      try { this.proc && (this.proc.onaudioprocess = null, this.proc.disconnect()); } catch (_) { }
      try { this.source && this.source.disconnect(); } catch (_) { }
      try { this.stream && this.stream.getTracks().forEach((t) => t.stop()); } catch (_) { }
      try { this.ctx && this.ctx.close(); } catch (_) { }
      this.proc = this.source = this.stream = this.ctx = null;
      micSessionOff();
      audioStale = true;   // the voice note used its own context: rebuild the SFX one on the next tap to be safe
    },
    stop(cancel) {
      if (!this.recording) return null;
      this.recording = false;
      const dur = Math.min(VOICE_MAX_MS, Date.now() - this.startT), inRate = this.inRate, chunks = this.chunks;
      this.chunks = []; this._teardown();
      if (cancel || dur < 500) return null;   // cancelled or too short -> discard
      let len = 0; chunks.forEach((c) => len += c.length);
      const flat = new Float32Array(len); let o = 0; chunks.forEach((c) => { flat.set(c, o); o += c.length; });
      return { blob: encodeWav(downsampleTo(flat, inRate, VOICE_RATE), VOICE_RATE), dur: Math.max(1, Math.round(dur / 1000)) };
    },
  };
  async function sendVoice(rec) {
    if (!rec || !online || !meKey()) return;
    if (Date.now() - lastBcAt < BC_COOLDOWN) { toast('Easy — one sec'); return; }
    lastBcAt = Date.now();
    if (PRACTICE.on) { showBroadcast({ type: 'voice', url: URL.createObjectURL(rec.blob), dur: rec.dur, name: AUTH.me.name, avatar: AUTH.me.avatar || null, color: meKey() }); return; }   // practice: played back here only
    const c = NET.init(); const code = LOBBY.table || NET.code;
    if (!c || !code) return;
    const path = code + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.wav';
    toast('Sending voice…');
    const up = await c.storage.from('voice').upload(path, rec.blob, { contentType: 'audio/wav', upsert: false });
    if (up.error) { toast('Voice failed'); return; }
    const url = c.storage.from('voice').getPublicUrl(path).data.publicUrl;
    const msg = { type: 'voice', url, dur: rec.dur, name: AUTH.me.name, avatar: AUTH.me.avatar || null, table: LOBBY.table || null, code: code || null, color: myColor || null };
    LOBBY.sendBroadcast(msg);
    showBroadcast(Object.assign({}, msg, { color: meKey() }));   // local echo — sender sees their own note bubble
  }
  // delete all of a game's voice clips (called when the game ends)
  async function purgeVoice(code) {
    if (!code) return; const c = NET.init(); if (!c) return;
    try {
      const { data } = await c.storage.from('voice').list(code, { limit: 200 });
      if (data && data.length) await c.storage.from('voice').remove(data.map((f) => code + '/' + f.name));
    } catch (_) { }
  }
  // best-effort sweep of orphaned clips from games that never cleaned up (throttled, on lobby entry)
  let voiceSweptAt = 0;
  async function sweepOldVoice() {
    const now = Date.now(); if (now - voiceSweptAt < 36e5) return; voiceSweptAt = now;   // at most hourly
    const c = NET.init(); if (!c) return;
    try {
      const { data: folders } = await c.storage.from('voice').list('', { limit: 200 });
      for (const f of (folders || [])) {
        if (f.id) continue;   // a real file at root (shouldn't happen) — skip; folders have id null
        const { data: files } = await c.storage.from('voice').list(f.name, { limit: 200 });
        const stale = (files || []).filter((x) => x.created_at && (now - new Date(x.created_at).getTime()) > 3 * 36e5).map((x) => f.name + '/' + x.name);
        if (stale.length) await c.storage.from('voice').remove(stale);
      }
      // also drop chat rows from games that never cleaned up (older than ~3h)
      await c.from('messages').delete().neq('code', 'LOBBY').lt('created_at', new Date(now - 3 * 36e5).toISOString());
    } catch (_) { }
  }
  // ---- walkie-talkie: tap the mic beside your corner, talk (max 15s), tap again to stop ----------------
  // Near-live: the mic is cut into ~0.5s chunks of 16 kHz PCM that go out as realtime broadcasts on the
  // game's channel (event 'wt': { c: color, id: talk id, s: seq, d: base64 int16, e: last chunk }). Nothing is
  // stored. Each phone plays them in order through the SFX AudioContext (already unlocked by the player's
  // taps, so no tap is needed per message) with a short jitter buffer. If that context can't play (no tap
  // since the app opened or came back, or the mic just flipped iOS into record mode), chunks are held and a
  // "Kay is talking · Listen" bar asks for one tap. Turning "Walkie-talkie sound" off in Settings is
  // announced every few seconds (event 'wtm'), so the others see a crossed-out speaker on that portrait.
  const WT_MAX_MS = 15000, WT_RATE = 16000, WT_CHUNK_S = 0.5, WT_LEAD_S = 0.3, WT_MUTE_TTL = 40000;
  const WT = {
    live: false, ctx: null, ownCtx: false, stream: null, src: null, proc: null, acc: [], accLen: 0, inRate: 48000, id: null, seq: 0, startT: 0, timer: null, ticker: null,
    talk: {},     // color -> ms until which that player's corner shows as talking
    mutedAt: {},  // color -> when we last heard they have walkie sound off (0 = on)
    rx: {},       // color -> { id, seq, next (actx time), pending: [Float32Array at WT_RATE] }
    listenFor: null,
  };
  function wtAvailable() { return !!(online && myColor && state && state.phase !== 'ended' && !(state.left || []).includes(myColor) && navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }
  function wtIsMuted(color) { return !!(WT.mutedAt[color] && Date.now() - WT.mutedAt[color] < WT_MUTE_TTL); }
  function wtTalking(color) { return color === myColor ? WT.live : (WT.talk[color] || 0) > Date.now(); }
  function wtSend(event, payload) {
    const ch = NET.channel; if (!ch) return;
    try { const r = ch.send({ type: 'broadcast', event, payload }); if (r && r.catch) r.catch(() => { }); } catch (_) { }
  }
  function wtB64(int16) {
    const u8 = new Uint8Array(int16.buffer, int16.byteOffset, int16.byteLength); let s = '';
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function wtUnB64(b64) {
    const s = atob(b64), n = s.length >> 1, out = new Float32Array(n);
    for (let i = 0; i < n; i++) { let v = s.charCodeAt(2 * i) | (s.charCodeAt(2 * i + 1) << 8); if (v & 0x8000) v -= 0x10000; out[i] = v / 0x8000; }
    return out;
  }
  function wtFlush(last) {
    let len = 0; WT.acc.forEach((c) => { len += c.length; });
    const flat = new Float32Array(len); let o = 0; WT.acc.forEach((c) => { flat.set(c, o); o += c.length; });
    WT.acc = []; WT.accLen = 0;
    if (!len && !last) return;
    const ds = downsampleTo(flat, WT.inRate, WT_RATE), pcm = new Int16Array(ds.length);
    for (let i = 0; i < ds.length; i++) { const v = Math.max(-1, Math.min(1, ds[i])); pcm[i] = v < 0 ? v * 0x8000 : v * 0x7fff; }
    wtSend('wt', { c: myColor, id: WT.id, s: WT.seq++, d: wtB64(pcm), e: last ? 1 : 0 });
  }
  async function wtStart() {
    if (WT.live || !wtAvailable()) return;
    if (VOICE.recording) { toast('Finish your voice note first'); return; }
    if (!NET.channel) { toast('Not connected'); return; }
    // the context and getUserMedia both start inside the tap (iOS), then we await them
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) { toast('Voice not supported here'); return; }
    WT.live = true; WT.startT = Date.now(); WT.id = Math.random().toString(36).slice(2, 8); WT.seq = 0; WT.acc = []; WT.accLen = 0;
    wtPaint();
    // iOS 17+: record on the game's own sound context with the session switched to record (the combination
    // that stayed loud afterwards in the iPhone test). Older iOS: a separate context, as in v208.
    micSessionOn();
    if (HAS_AUDIO_SESSION && (!actx || actx.state === 'closed')) initAudio();
    const own = !(HAS_AUDIO_SESSION && actx);
    const ctx = WT.ctx = own ? new Ctx() : actx; WT.ownCtx = own; const resumeP = ctx.resume().catch(() => { });
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) { WT.live = false; if (own) { try { ctx.close(); } catch (_) { } } WT.ctx = null; micSessionOff(); wtPaint(); toast('Microphone access needed'); return; }
    await resumeP;
    if (ctx.state === 'suspended') { try { await ctx.resume(); } catch (_) { } }
    if (!WT.live || WT.ctx !== ctx) { try { stream.getTracks().forEach((t) => t.stop()); } catch (_) { } return; }   // stopped while the prompt was up
    WT.stream = stream; WT.inRate = ctx.sampleRate;
    WT.src = ctx.createMediaStreamSource(stream); WT.proc = ctx.createScriptProcessor(4096, 1, 1);
    WT.proc.onaudioprocess = (e) => {
      if (!WT.live) return;
      const d = new Float32Array(e.inputBuffer.getChannelData(0)); WT.acc.push(d); WT.accLen += d.length;
      if (WT.accLen >= WT.inRate * WT_CHUNK_S) wtFlush(false);
    };
    WT.src.connect(WT.proc); WT.proc.connect(ctx.destination);
    WT.startT = Date.now();   // the 15s run from when the mic is actually open
    clearTimeout(WT.timer); WT.timer = setTimeout(() => wtStop(), WT_MAX_MS);
  }
  function wtStop(silent) {
    if (!WT.live) return;
    WT.live = false; clearTimeout(WT.timer);
    if (!silent && WT.proc) wtFlush(true);
    try { WT.proc && (WT.proc.onaudioprocess = null, WT.proc.disconnect()); } catch (_) { }
    try { WT.src && WT.src.disconnect(); } catch (_) { }
    try { WT.stream && WT.stream.getTracks().forEach((t) => t.stop()); } catch (_) { }
    if (WT.ownCtx) { try { WT.ctx && WT.ctx.close(); } catch (_) { } }
    WT.proc = WT.src = WT.stream = WT.ctx = null; WT.acc = []; WT.accLen = 0;
    micSessionOff();   // back to the loudspeaker (older iOS: rebuild the SFX context on the next tap)
    wtPaint();
  }
  // one chunk arrived from another phone
  function wtOnChunk(p) {
    if (!p || !p.c || p.c === myColor || !state || !state.players.some((x) => x.color === p.c) || typeof p.d !== 'string') return;
    let r = WT.rx[p.c];
    if (!r || r.id !== p.id) r = WT.rx[p.c] = { id: p.id, seq: -1, next: 0, pending: [] };
    if (p.s <= r.seq) return;   // duplicate / late
    r.seq = p.s;
    let pcm; try { pcm = wtUnB64(p.d); } catch (_) { return; }
    const dur = pcm.length / WT_RATE;
    if (!SETTINGS.walkie) { WT.talk[p.c] = Date.now() + dur * 1000 + 600; wtPaint(); return; }   // muted: just show who's talking
    if (audioHealthy()) wtPlay(p.c, pcm);
    else {
      r.pending.push(pcm);
      let tot = 0; r.pending.forEach((x) => { tot += x.length; }); while (tot > WT_RATE * 16 && r.pending.length > 1) tot -= r.pending.shift().length;
      WT.talk[p.c] = Date.now() + dur * 1000 + 1500;
      wtShowListen(p.c);
    }
    wtPaint();
  }
  // schedule one chunk right after the previous one from the same talker (resampled to the context's rate)
  function wtPlay(color, pcm) {
    if (!actx || !pcm.length) return;
    const r = WT.rx[color] || (WT.rx[color] = { id: null, seq: -1, next: 0, pending: [] });
    try {
      const rate = actx.sampleRate, n = Math.max(1, Math.round(pcm.length * rate / WT_RATE)), buf = actx.createBuffer(1, n, rate), out = buf.getChannelData(0), k = WT_RATE / rate;
      for (let i = 0; i < n; i++) { const x = i * k, j = x | 0, f = x - j, a = pcm[j] || 0, b = j + 1 < pcm.length ? pcm[j + 1] : a; out[i] = a + (b - a) * f; }
      const now = actx.currentTime; if (r.next < now + 0.05) r.next = now + WT_LEAD_S;
      const s = actx.createBufferSource(); s.buffer = buf;
      const g = actx.createGain(); g.gain.value = 1;
      s.connect(g); g.connect(actx.destination); s.start(r.next);
      r.next += buf.duration;
      WT.talk[color] = Date.now() + (r.next - now) * 1000 + 250;
    } catch (_) { }
  }
  // a tap unlocked the audio: play whatever was held back
  function wtFlushPending() {
    if (!audioHealthy()) return;
    let any = false;
    Object.keys(WT.rx).forEach((c) => { const r = WT.rx[c]; if (r.pending.length) { any = true; r.next = 0; r.pending.splice(0).forEach((pcm) => wtPlay(c, pcm)); } });
    if (any || WT.listenFor) wtHideListen();
    if (any) wtPaint();
  }
  function wtShowListen(color) {
    WT.listenFor = color;
    let b = $('wtlisten');
    if (!b) { b = document.createElement('div'); b.id = 'wtlisten'; document.body.appendChild(b); }
    const pl = state && state.players.find((x) => x.color === color);
    b.innerHTML = `<b class="wtldot"></b><span>${escapeHtml((pl && pl.name) || 'Someone')} is talking</span><button onclick="CATAN.wtListen()">${WT_SPK}Listen</button>`;
    clearTimeout(WT.listenT); WT.listenT = setTimeout(wtHideListen, 20000);
  }
  function wtHideListen() { WT.listenFor = null; clearTimeout(WT.listenT); const b = $('wtlisten'); if (b) b.remove(); }
  function wtListen() { unlockAudio(); setTimeout(wtFlushPending, 60); wtHideListen(); }
  // corner glow / badges / mic state, without a full re-render (renderPanels draws the same from WT)
  function wtPaint() {
    if (!state || !state.players) return;
    state.players.forEach((p, i) => { const el = $('p-' + seatKey(i)); if (el) el.classList.toggle('wtalk', wtTalking(p.color)); });
    const m = document.querySelector('.pwt'); if (m) { m.classList.toggle('live', WT.live); m.setAttribute('aria-label', WT.live ? 'Stop talking' : 'Talk to the table'); m.innerHTML = wtMicInner(); }
  }
  const WT_MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  const WT_SPK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>';
  const WT_MUTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
  function wtMicInner() {
    if (!WT.live) return WT_MIC;
    const left = Math.max(0, WT_MAX_MS - (Date.now() - WT.startT)), frac = left / WT_MAX_MS;
    return `<i class="wtstop"></i><svg class="wtring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><circle class="wtrun" cx="24" cy="24" r="21" stroke-dasharray="132" stroke-dashoffset="${(132 * (1 - frac)).toFixed(1)}"/></svg><span class="wtlive"><b></b>LIVE 0:${String(Math.ceil(left / 1000)).padStart(2, '0')}</span>`;
  }
  // the markup renderPanels adds to a corner: my mic, a talking badge, a muted badge
  function wtCornerBits(color) {
    if (!online || !state || state.phase === 'ended') return { mic: '', badge: '' };
    const mic = color === myColor && wtAvailable() && voiceDown() ? `<button class="pwt${WT.live ? ' live' : ''}" onclick="event.stopPropagation();CATAN.wt()" aria-label="${WT.live ? 'Stop talking' : 'Talk to the table'}">${wtMicInner()}</button>` : '';
    const badge = color !== myColor && wtIsMuted(color) ? `<span class="pwtmute" title="Walkie-talkie sound off">${WT_MUTE}</span>` : `<span class="pwteq"><i></i><i></i><i></i></span>`;
    return { mic, badge };
  }
  // tell the table whether my walkie sound is off (on change, and every 10s while it's off)
  function wtAnnounce() { if (online && myColor && NET.channel) wtSend('wtm', { c: myColor, m: SETTINGS.walkie ? 0 : 1 }); }
  function wtOnMute(p) {
    if (!p || !p.c || p.c === myColor) return;
    const was = wtIsMuted(p.c); WT.mutedAt[p.c] = p.m ? Date.now() : 0;
    if (was !== wtIsMuted(p.c) && state) renderPanels();
  }
  setInterval(() => {
    if (WT.live) wtPaint();   // the LIVE countdown + ring
    else if (state && Object.keys(WT.talk).some((c) => WT.talk[c] && WT.talk[c] < Date.now() + 400)) {
      Object.keys(WT.talk).forEach((c) => { if (WT.talk[c] < Date.now()) delete WT.talk[c]; }); wtPaint();
    }
  }, 250);
  setInterval(() => {
    if (online && myColor && state && state.phase !== 'ended' && !SETTINGS.walkie) wtAnnounce();
    if (state && Object.keys(WT.mutedAt).some((c) => WT.mutedAt[c] && !wtIsMuted(c))) { Object.keys(WT.mutedAt).forEach((c) => { if (!wtIsMuted(c)) WT.mutedAt[c] = 0; }); renderPanels(); }
  }, 10000);
  function wtReset() { wtStop(true); WT.talk = {}; WT.rx = {}; wtHideListen(); }

  // ---- live voice & video at the table (v215; spec: docs/prd-voice-video.md, trial: voice-trial/) ----
  // One LiveKit call per TABLE ("table-<code>"), joined as a listener whenever you're at a table (room, game,
  // victory, rematch, cup), so everyone hears everyone. Tapping your own picture turns your mic / camera on.
  // Audio plays through the game's own AudioContext (webAudioMix): the trial showed that only the game's audio
  // setup (silent keep-alive + rebuild on the first tap after the lock screen) survives a long iPhone lock.
  // Our server never carries media: phones <-> LiveKit. The pass comes from the Supabase function voice-token.
  const LIVE_LIB = 'livekit-client-2.22.4.umd.js';
  const LIVE = {
    cfg: null, lib: null, libP: null,
    room: null, roomName: null, connecting: false, fails: 0, retryAt: 0, joinedAt: 0, gen: 0, blocked: null, downNoted: false, wasLive: false,
    hidAt: 0, parked: null,   // background rule: when the app went to the background; the call we left because of it
    mic: false, cam: false,
    peers: {},        // identity -> { deaf } from their data messages
    mutedForMe: {},   // identity -> true: I muted them (only on my phone)
    mutedMe: {},      // identity -> true: they muted me
    vids: {},         // identity -> persistent <video> for their camera
    cvs: {},          // identity -> drawn canvases, re-attached after a corner rebuild (v239: no black blink)
    askOpen: false, autoDone: null,
  };
  function voiceOn() {   // on unless voice-config.json says off; "only": [names] limits it to those players (staged rollout)
    const c = LIVE.cfg;
    if (c && c.enabled === false) return false;
    if (c && Array.isArray(c.only) && !(AUTH.me && c.only.some((n) => String(n).toLowerCase() === String(AUTH.me.name || '').toLowerCase()))) return false;
    return !!(window.RTCPeerConnection && navigator.mediaDevices);
  }
  function voiceDown() { return !voiceOn() || !LIVE.room; }   // no call right now: the walkie-talkie button is the fallback
  // background rule: 3 min with the app in the background (phone locked, in a pocket, another app) and we leave the call,
  // so a forgotten phone stops using call minutes and stops listening. Back in the app = rejoin, mic off.
  const VOICE_AWAY_MS = 3 * 60 * 1000;
  function voiceAway() { return document.hidden && LIVE.hidAt > 0 && Date.now() - LIVE.hidAt >= VOICE_AWAY_MS; }
  function voiceWanted() {
    if (voiceAway()) return null;
    if (LIVE.cfg && voiceOn() && AUTH.me && AUTH.me.token && (PRACTICE.room || PRACTICE.on)) return 'table-' + practiceRoomCode();   // practice: a call of its own
    if (!LIVE.cfg || !voiceOn() || !AUTH.me || !AUTH.me.token || !LOBBY.table || ARCHIVE) return null;
    const code = String(LOBBY.table).replace(/[^A-Za-z0-9]/g, '').slice(0, 12);
    return code.length >= 2 ? 'table-' + code : null;
  }
  fetch('voice-config.json', { cache: 'no-store' }).then((r) => r.json()).then((c) => { LIVE.cfg = c || {}; voiceSync(); if (state) try { renderPanels(); } catch (_) { } }).catch(() => { LIVE.cfg = { enabled: true }; });
  function voiceLoadLib() {
    if (window.LivekitClient) return Promise.resolve(window.LivekitClient);
    if (!LIVE.libP) LIVE.libP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIVE_LIB; s.onload = () => ok(window.LivekitClient); s.onerror = () => { LIVE.libP = null; no(new Error('lib')); }; document.head.appendChild(s); });
    return LIVE.libP;
  }
  // keep the call matching where I am: join my table's call, leave it when I leave the table
  function voiceSync() {
    document.body.classList.toggle('vlive', !!(LIVE.cfg && AUTH.me && voiceOn()));   // bigger corners etc. only for players with voice
    const want = voiceWanted();
    if (LIVE.roomName && LIVE.roomName !== want) { if (voiceAway()) voicePark(); else voiceLeave(); }
    if (LIVE.parked && !document.hidden && LIVE.parked !== want) { LIVE.parked = null; LIVE.mutedForMe = {}; LIVE.autoDone = null; }   // came back somewhere else
    if (want && !LIVE.room && !LIVE.connecting && actx && Date.now() >= LIVE.retryAt) voiceJoin(want);
  }
  setInterval(voiceSync, 2000);
  async function voiceJoin(name) {
    const gen = ++LIVE.gen;   // a newer join or a leave makes this one stale
    LIVE.connecting = true; LIVE.roomName = name;
    const stale = () => gen !== LIVE.gen || voiceWanted() !== name;
    let room = null;
    try {
      const LK = await voiceLoadLib();
      const r = await fetch(`${window.SUPA.url}/functions/v1/voice-token`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: window.SUPA.anonKey }, body: JSON.stringify({ token: AUTH.me.token, room: name }) });
      const t = await r.json().catch(() => ({}));
      if (!r.ok || !t.ok) throw new Error(t.error || ('token ' + r.status));
      if (stale()) { if (gen === LIVE.gen) { LIVE.connecting = false; LIVE.roomName = null; } return; }   // left the table meanwhile
      room = new LK.Room({
        adaptiveStream: false,   // the pictures are tiny and drawn from a hidden player: never let LiveKit pause a video it thinks nobody watches
        dynacast: true,
        webAudioMix: { audioContext: actx },
        publishDefaults: { stopMicTrackOnMute: true },   // mic off really releases the mic (iPhone: back to normal playback)
        audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        videoCaptureDefaults: { resolution: { width: 320, height: 240, frameRate: 15 }, facingMode: 'user' },
      });
      voiceWire(room, LK);
      await room.connect(t.url, t.token, { autoSubscribe: true });
      if (stale()) { try { room.disconnect(); } catch (_) { } if (gen === LIVE.gen) { LIVE.connecting = false; LIVE.roomName = null; } return; }
      LIVE.room = room; LIVE.joinedAt = Date.now(); LIVE.fails = 0; LIVE.connecting = false; LIVE.downNoted = false;
      try { await room.startAudio(); } catch (_) { }
      voiceSendState(); voiceVolumes(); voiceRefresh();
      if (LIVE.parked === name) { LIVE.parked = null; toast('Voice back · your mic is off'); }
      voiceAfterJoin();
    } catch (e) {
      if (room) { try { room.disconnect(); } catch (_) { } }
      if (gen !== LIVE.gen) return;
      LIVE.connecting = false; LIVE.room = null; LIVE.roomName = null;
      LIVE.fails++; LIVE.retryAt = Date.now() + Math.min(60000, 5000 * LIVE.fails);
      voiceDownNote(); voiceRefresh();
    }
  }
  function voiceDownNote() {   // once per table: the walkie-talkie is back because voice can't connect
    if (LIVE.downNoted || !voiceDown() || !LOBBY.table) return;
    LIVE.downNoted = true; toast('Voice isn\'t available right now · the 🎤 walkie-talkie is back');
  }
  function voiceLeave() {
    LIVE.gen++;
    const r = LIVE.room; LIVE.room = null; LIVE.roomName = null; LIVE.connecting = false; LIVE.autoDone = null; LIVE.blocked = null; LIVE.downNoted = false; LIVE.retryAt = 0; LIVE.fails = 0;
    if (LIVE.mic || LIVE.cam) micSessionOff();
    LIVE.mic = false; LIVE.cam = false; LIVE.peers = {}; LIVE.mutedForMe = {}; LIVE.mutedMe = {};
    Object.keys(LIVE.vids).forEach((k) => { try { LIVE.vids[k].remove(); } catch (_) { } }); LIVE.vids = {};
    if (r) { try { r.disconnect(); } catch (_) { } }
    voiceRefresh();
  }
  // leaving because of the background rule: like voiceLeave, but the rejoin keeps the mic off (autoDone) and my mutes
  function voicePark() {
    const name = LIVE.roomName, done = LIVE.autoDone, mine = LIVE.mutedForMe;
    voiceLeave();
    LIVE.parked = name; LIVE.autoDone = done; LIVE.mutedForMe = mine; LIVE.wasLive = false;
  }
  function voiceWire(room, LK) {
    const E = LK.RoomEvent, again = () => { voiceVolumes(); voiceRefresh(); };
    room.on(E.TrackSubscribed, (track) => { if (track.kind === 'audio') { try { track.attach(); } catch (_) { } } again(); })   // with webAudioMix, attach() wires the voice into the game's sound engine.on(E.TrackUnsubscribed, (track) => { try { track.detach(); } catch (_) { } again(); })
      .on(E.TrackMuted, again).on(E.TrackUnmuted, again).on(E.LocalTrackPublished, again).on(E.LocalTrackUnpublished, again)
      .on(E.ParticipantConnected, () => { voiceSendState(); again(); })
      .on(E.ParticipantDisconnected, (p) => { delete LIVE.peers[p.identity]; delete LIVE.mutedMe[p.identity]; const v = LIVE.vids[p.identity]; if (v) { v.remove(); delete LIVE.vids[p.identity]; } again(); })
      .on(E.DataReceived, (payload, p) => voiceOnData(payload, p))
      .on(E.Disconnected, (reason) => {
        if (LIVE.room !== room) return;
        LIVE.room = null; LIVE.roomName = null; LIVE.mic = false; LIVE.cam = false; micSessionOff();
        const R = LK.DisconnectReason || {};
        if (reason === R.DUPLICATE_IDENTITY || reason === R.PARTICIPANT_REMOVED || reason === R.ROOM_DELETED) {
          LIVE.blocked = LIVE.roomName || 'x'; LIVE.retryAt = Infinity;   // another of my devices took over: don't fight it
          if (reason === R.DUPLICATE_IDENTITY) toast('Voice moved to your other device');
        } else { LIVE.fails++; LIVE.retryAt = Date.now() + Math.min(60000, 2000 * LIVE.fails); }
        voiceDownNote(); voiceRefresh();
      })
      .on(E.AudioPlaybackStatusChanged, () => { if (!room.canPlaybackAudio) audioStale = true; });   // the next tap rebuilds + restarts
  }
  // the game rebuilt its AudioContext (first tap after the lock screen, a voice note...): move the voices onto it
  function voiceOnCtx() {
    const r = LIVE.room; if (!r || !actx) return;
    try {
      r.options.webAudioMix = { audioContext: actx };
      r.startAudio().catch(() => { });
      r.remoteParticipants.forEach((p) => p.audioTrackPublications.forEach((pub) => { if (pub.track) { pub.track.detach(); pub.track.attach(); } }));
      voiceVolumes();
    } catch (_) { }   // never let voice break the game's sound
  }
  async function voiceSetMic(on) {
    const r = LIVE.room; if (!r) return;
    try {
      if (on) { wtStop(); micSessionOn(); }
      await r.localParticipant.setMicrophoneEnabled(on);
      LIVE.mic = on;
    } catch (e) { LIVE.mic = voiceLiveMic(); if (on) toast('Your mic is blocked: allow the microphone for this app in your phone\'s settings'); }   // v237: never claim off when it isn't
    if (!LIVE.mic) micSessionOff();
    voiceRefresh();
  }
  async function voiceSetCam(on) {
    const r = LIVE.room; if (!r) return;
    try { await r.localParticipant.setCameraEnabled(on); LIVE.cam = on; }
    catch (e) { LIVE.cam = voiceLiveCam(); if (on) { toast('Camera blocked: you\'re on audio'); if (!LIVE.mic) await voiceSetMic(true); } }   // v237: a failed switch-off stays 'on' (honest badge), and is retried
    voiceRefresh();
  }
  // v237: what the call is really sending (a switch-off attempted while the app was in the background can fail on Android)
  function voiceLiveMic() { const lp = LIVE.room && LIVE.room.localParticipant; try { return !!(lp && lp.isMicrophoneEnabled); } catch (_) { return false; } }
  function voiceLiveCam() { const lp = LIVE.room && LIVE.room.localParticipant; try { return !!(lp && lp.isCameraEnabled); } catch (_) { return false; } }
  // locking the phone / switching apps: mic and camera go off, and stay off on return (no surprise broadcast)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { LIVE.hidAt = Date.now(); setTimeout(voiceSync, VOICE_AWAY_MS + 500); }   // the 2 s check is slowed in the background
    else { LIVE.hidAt = 0; if (LIVE.parked) setTimeout(voiceSync, 0); }   // rejoin straight away, not at the next 2 s check
    if (document.hidden && LIVE.room && (LIVE.mic || LIVE.cam)) { LIVE.wasLive = true; if (LIVE.cam) voiceSetCam(false); if (LIVE.mic) voiceSetMic(false); }
    if (!document.hidden && LIVE.room) {
      // the background switch-off may not have finished, or may have failed: ask the call itself, not our own flags
      if (LIVE.mic || LIVE.cam || voiceLiveMic() || voiceLiveCam()) { if (LIVE.cam || voiceLiveCam()) voiceSetCam(false); if (LIVE.mic || voiceLiveMic()) voiceSetMic(false); }
      if (LIVE.wasLive) { LIVE.wasLive = false; toast('Voice back on · your mic is off'); }
    }
  });
  // what everyone needs to know about me: am I hearing voices at all ("Hear voices" in Settings)
  // v232 sideways board (rotate.html): how far the host page has turned this app (90, -90 or 0). The phone still thinks
  // it's upright, so its camera films sideways: every picture of this player is turned back by this angle when drawn
  // (vDraw), here and on everyone else's phone (sent with the call state as 'rot').
  let SIDE_ANGLE = 0;
  function voiceSend(obj, to) {
    const r = LIVE.room; if (!r) return;
    try { r.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(obj)), to ? { reliable: true, destinationIdentities: [to] } : { reliable: true }); } catch (_) { }
  }
  function voiceSendState() { voiceSend({ t: 'st', deaf: SETTINGS.walkie === false ? 1 : 0, mutes: Object.keys(LIVE.mutedForMe), rot: SIDE_ANGLE }); }
  function voiceOnData(payload, p) {
    let m; try { m = JSON.parse(new TextDecoder().decode(payload)); } catch (_) { return; }
    if (!p || !m) return;
    const me = AUTH.me && AUTH.me.id;
    if (m.t === 'st') {
      const was = JSON.stringify([LIVE.peers[p.identity], !!LIVE.mutedMe[p.identity]]);
      LIVE.peers[p.identity] = { deaf: !!m.deaf, rot: m.rot === 90 || m.rot === -90 ? m.rot : 0 };
      const has = Array.isArray(m.mutes) && m.mutes.indexOf(me) >= 0;
      if (has) LIVE.mutedMe[p.identity] = true; else delete LIVE.mutedMe[p.identity];
      if (was !== JSON.stringify([LIVE.peers[p.identity], !!LIVE.mutedMe[p.identity]])) voiceRefresh();   // the 15s heartbeat mustn't redraw anything
    } else if (m.t === 'mute') {
      if (m.target === me) { if (m.on) LIVE.mutedMe[p.identity] = true; else delete LIVE.mutedMe[p.identity]; }
      voiceSay(`${voiceNameOf(p.identity) || 'Someone'} ${m.on ? 'muted' : 'unmuted'} ${m.target === me ? 'you' : (voiceNameOf(m.target) || 'someone')}`);
      voiceRefresh();
    }
  }
  function voiceSay(msg) { if (state && online && document.body.classList.contains('ingame')) announce('🔇 ' + msg); else toast(msg); }
  function voiceNameOf(id) {
    if (AUTH.me && id === AUTH.me.id) return AUTH.me.name;
    const r = LIVE.room, p = r && (PRACTICE.fake[id] || r.remoteParticipants.get(id));
    if (p && p.name) return p.name;
    const s = (gameSeats || []).find((x) => x && x.playerId === id); return s ? s.name : null;
  }
  // mute someone for me only, and tell the table (they see it too)
  function voiceMuteForMe(id, on) {
    if (on) LIVE.mutedForMe[id] = true; else delete LIVE.mutedForMe[id];
    voiceVolumes();
    voiceSend({ t: 'mute', target: id, on: on ? 1 : 0 });
    voiceSay(`${AUTH.me.name} ${on ? 'muted' : 'unmuted'} ${voiceNameOf(id) || 'someone'}`);
    voiceSendState(); voiceRefresh();
  }
  // per-voice volume (works on iPhone because the voices go through Web Audio): 0 when muted-for-me or Hear voices is off
  function voiceVolumes() {
    const r = LIVE.room; if (!r) return;
    r.remoteParticipants.forEach((p) => p.audioTrackPublications.forEach((pub) => {
      if (pub.track && pub.track.setVolume) pub.track.setVolume(SETTINGS.walkie === false || LIVE.mutedForMe[p.identity] ? 0 : 1);
    }));
  }
  // ---- who is doing what, for the pictures (corners, room seats, watchers) ----
  function voicePart(id) {
    const r = LIVE.room; if (!r || !id) return null;
    if ((PRACTICE.on || PRACTICE.room) && PRACTICE.fake[id]) return PRACTICE.fake[id];   // practice: a computer player's pretend video/voice
    if (AUTH.me && id === AUTH.me.id) return r.localParticipant;
    return r.remoteParticipants.get(id) || null;
  }
  function voiceInfo(id) {
    const p = voicePart(id), mine = !!(AUTH.me && id === AUTH.me.id);
    if (!p) return null;
    const LK = window.LivekitClient, a = p.getTrackPublication(LK.Track.Source.Microphone), v = p.getTrackPublication(LK.Track.Source.Camera);
    const mic = mine ? LIVE.mic : !!(a && !a.isMuted), cam = mine ? LIVE.cam : !!(v && v.track && !v.isMuted);
    return { p, mine, mic, micMuted: !mic && cam, cam, deaf: mine ? SETTINGS.walkie === false : !!(LIVE.peers[id] && LIVE.peers[id].deaf), forMe: !!LIVE.mutedForMe[id], mutedMe: !!LIVE.mutedMe[id] };
  }
  const VI_MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  const VI_MICX = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M4 4l16 16"/></svg>';
  const VI_CAM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6.5" width="13" height="11" rx="2.5" fill="currentColor"/><path d="M15.5 10.5l6-3.5v10l-6-3.5z" fill="currentColor"/></svg>';
  const VI_CAMX = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6.5" width="13" height="11" rx="2.5"/><path d="M15.5 10.5l6-3.5v10l-6-3.5zM3 3l18 18"/></svg>';
  const VI_SPKX = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
  const VI_DEAF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 14v-2a9 9 0 0 1 18 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/><path d="M3 3l18 18"/></svg>';
  // badges on a picture: my own are buttons (one tap = mute / camera off); others' are plain markers
  const VBARS = '<span class="vbars"><i></i><i></i><i></i></span>';   // live sound bars (shown while talking)
  function voiceBadges(id, plain) {   // plain: inside another button (no nested buttons)
    const i = voiceInfo(id); if (!i) return '';
    if (plain && i.mine) i.mine = false;
    if (i.mine) {   // v226: my two badges ARE the controls: always both, one tap each (calm = on, red = off)
      return `<button class="vb vcam${LIVE.cam ? '' : ' vred'}" onclick="event.stopPropagation();CATAN.voiceCam(${LIVE.cam ? 'false' : 'true'})" aria-label="${LIVE.cam ? 'Turn camera off' : 'Turn camera on'}">${LIVE.cam ? VI_CAM : VI_CAMX}</button>`
        + `<button class="vb vmic${LIVE.mic ? '' : ' vred'}" onclick="event.stopPropagation();CATAN.voiceMic(${LIVE.mic ? 'false' : 'true'})" aria-label="${LIVE.mic ? 'Mute' : 'Unmute'}">${LIVE.mic ? VI_MIC + VBARS : VI_MICX}</button>`;
    }
    let s = '';
    if (i.cam) s += i.mine ? `<button class="vb vcam" onclick="event.stopPropagation();CATAN.voiceCam(false)" aria-label="Turn camera off">${VI_CAM}</button>` : `<span class="vb vcam">${VI_CAM}</span>`;
    if (i.forMe) s += `<button class="vb vgrey vmic" onclick="event.stopPropagation();CATAN.voiceMuteFor('${id}',false)" aria-label="Unmute for me">${VI_SPKX}</button>`;
    else if (i.mic) s += i.mine ? `<button class="vb vmic" onclick="event.stopPropagation();CATAN.voiceMic(false)" aria-label="Mute">${VI_MIC}${VBARS}</button>` : `<span class="vb vmic">${VI_MIC}${VBARS}</span>`;
    else if (i.micMuted) s += i.mine ? `<button class="vb vred vmic" onclick="event.stopPropagation();CATAN.voiceMic(true)" aria-label="Unmute">${VI_MICX}</button>` : `<span class="vb vred vmic">${VI_MICX}</span>`;
    else if (i.deaf) s += `<span class="vb vgrey vmic" title="Not hearing voices">${VI_DEAF}</span>`;
    return s;
  }
  function voiceTag(id) {
    const i = voiceInfo(id);
    // at the table but not in the call after 30s: an older app version, or voice blocked on that phone
    if (!i) return LIVE.room && id && !(AUTH.me && id === AUTH.me.id) && Date.now() - LIVE.joinedAt > 30000 && LOBBY.liveIds.has(id) ? '<span class="vtag" title="Not in the voice call (old app version?)">no voice</span>' : '';
    if (i.mine) return '';
    if (i.forMe) return '<span class="vtag" title="Muted for you">muted</span>';
    if (i.mutedMe) return '<span class="vtag" title="Has you muted">muted you</span>';
    if (i.deaf) return '<span class="vtag" title="Not hearing voices">can\'t hear</span>';
    return '';
  }
  // a picture element carries data-vid="<player id>": glow follows the voice, video replaces the photo
  function voiceRefresh() {
    if (state && document.body.classList.contains('ingame')) { try { renderPanels(); if (online && !myColor) { const h = $('hand'); if (h) h.innerHTML = handBar(); } } catch (_) { } }   // a watcher's switches live in the bottom bar
    else if (typeof renderLobby === 'function' && AUTH.me && LV.tab === 'play') { lobbySig = null; try { renderLobby(); } catch (_) { } }   // the chat tab keeps its scroll
    podVoice();
    voiceMountVideos();
  }
  // live camera pictures: each player's <video> plays in a hidden holder that never moves (iOS won't paint a
  // <video> inside the dimmed, often-redrawn corners), and every picture showing them gets a <canvas> that copies
  // its frames ~15 times a second. Works under any CSS filter / transform and survives every redraw.
  function voiceVideoEl(id, track) {
    let v = LIVE.vids[id];
    if (!v) {
      let h = document.getElementById('vholder');
      if (!h) { h = document.createElement('div'); h.id = 'vholder'; document.body.appendChild(h); }
      v = document.createElement('video'); v.muted = true; v.playsInline = true; v.autoplay = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
      h.appendChild(v); LIVE.vids[id] = v; v._id = id; vWatch(v);
    }
    if (v._track !== track) { try { track.attach(v); } catch (_) { } v._track = track; }
    if (v.paused) v.play().catch(() => { });
    return v;
  }
  function voiceMountVideos() {
    const r = LIVE.room, LK = window.LivekitClient, live = {};
    document.querySelectorAll('[data-vid]').forEach((box) => {
      const id = box.getAttribute('data-vid'), i = r && voiceInfo(id);
      let cv = box.querySelector(':scope > canvas.vvid');
      const pub = i && i.cam && LK ? i.p.getTrackPublication(LK.Track.Source.Camera) : null;
      if (pub && pub.track) {
        live[id] = true; voiceVideoEl(id, pub.track);
        if (!cv) {
          // v239: a corner rebuild (every 5 s for the online dots, and on every move) used to get a fresh black canvas that
          // stayed black until the next draw tick: a visible blink on every picture. Re-attach the canvas that already
          // holds this player's last frame instead (one per picture size, so it never shows stretched).
          const pool = LIVE.cvs[id] || (LIVE.cvs[id] = []), dpr = Math.min(1.5, window.devicePixelRatio || 1), bw = Math.round(box.clientWidth * dpr);
          cv = pool.find((c) => !c.isConnected && c.width === bw) || pool.find((c) => !c.isConnected);
          if (!cv) { cv = document.createElement('canvas'); pool.push(cv); if (pool.length > 4) pool.shift(); }
          cv.className = 'vvid' + (i.mine ? ' mine' : ''); box.appendChild(cv);
        }
      } else if (cv) cv.remove();
    });
    Object.keys(LIVE.vids).forEach((id) => { if (!live[id] && !(r && voiceInfo(id) && voiceInfo(id).cam)) { const v = LIVE.vids[id]; try { v.srcObject = null; v.remove(); } catch (_) { } delete LIVE.vids[id]; delete LIVE.cvs[id]; } });
  }
  // v237: a picture is only redrawn when its camera delivered a NEW frame (requestVideoFrameCallback where the browser
  // has it; if that stays silent for a second, e.g. an unpainted <video>, the 66 ms timer takes over as before), at most
  // 15x a second, never while the app is hidden, with one 2d context per canvas. Before, every picture was redrawn
  // 15x a second whatever the camera did.
  let vDrawAt = 0;
  const VFC = typeof HTMLVideoElement !== 'undefined' && 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
  function vWatch(v) {
    if (!VFC || v._vfc) return; v._vfc = true;
    const tick = () => { v._fresh = true; v._vfcAt = performance.now(); if (LIVE.vids[v._id] === v) v.requestVideoFrameCallback(tick); else v._vfc = false; };
    v.requestVideoFrameCallback(tick);
  }
  (function vDraw(t) {
    requestAnimationFrame(vDraw);
    if (!LIVE.room || document.hidden || t - vDrawAt < 66) return; vDrawAt = t;
    let drew = false; const podUp = podOn();
    document.querySelectorAll('canvas.vvid').forEach((cv) => {
      const box = cv.parentNode, id = box && box.getAttribute('data-vid'), v = id && LIVE.vids[id];
      if (!v || v.readyState < 2 || !v.videoWidth) return;
      if (podUp && !box.closest('#overlay')) return;   // the podium covers the corners: draw only its faces
      if (VFC && !v._fresh && cv.width && v._vfcAt && t - v._vfcAt < 1000) return;   // same frame as last time: nothing to draw
      drew = true;
      const dpr = Math.min(1.5, window.devicePixelRatio || 1), bw = Math.round(box.clientWidth * dpr), bh = Math.round(box.clientHeight * dpr);   // v237: 1.5x is plenty for a soft camera picture (was 2x: 1.8x the pixels)
      if (bw < 4 || bh < 4) return;
      if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }   // same shape as the picture: never stretched
      const rot = AUTH.me && id === AUTH.me.id ? SIDE_ANGLE : ((LIVE.peers[id] && LIVE.peers[id].rot) || 0);   // a sideways-board phone films on its side
      const w = cv.width, h = cv.height, vw = rot ? v.videoHeight : v.videoWidth, vh = rot ? v.videoWidth : v.videoHeight;
      const s = Math.max(w / vw, h / vh), dw = v.videoWidth * s, dh = v.videoHeight * s;
      try {
        const g = cv._g || (cv._g = cv.getContext('2d'));
        if (!rot) g.drawImage(v, (w - dw) / 2, (h - dh) / 2, dw, dh);
        else { g.save(); g.translate(w / 2, h / 2); g.rotate(rot * Math.PI / 180); g.drawImage(v, -dw / 2, -dh / 2, dw, dh); g.restore(); }
      } catch (_) { }
    });
    if (drew) for (const id in LIVE.vids) LIVE.vids[id]._fresh = false;
  })(0);
  // speaking glow: brighter when louder (LiveKit audio levels, 8x a second)
  setInterval(() => {
    const r = LIVE.room; if (!r || document.hidden) return;
    document.querySelectorAll('[data-vid]').forEach((el) => {
      const p = voicePart(el.getAttribute('data-vid')), lv = p ? Math.min(1, (p.audioLevel || 0) * 3) : 0;
      const on = lv > 0.06 && !(p && LIVE.mutedForMe[p.identity]), val = on ? lv.toFixed(2) : '0';
      if (el._vlv === val) return;   // v237: nothing changed -> no style work (this ran 8x a second on every picture)
      el._vlv = val;
      el.classList.toggle('vtalk', on);
      el.style.setProperty('--vlv', val);
      const c = el.closest('.corner'); if (c) c.classList.toggle('vtalkin', on || !!c.querySelector('[data-vid].vtalk'));   // v237: was a :has() rule
    });
  }, 125);
  setInterval(() => { if (LIVE.room) voiceSendState(); }, 15000);   // late joiners learn who's deaf / who muted whom
  // ---- your choice: asked once (Audio / Video / Just listen), remembered after that ----
  const LIVE_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function voiceAfterJoin() {
    if (LIVE.autoDone === LIVE.roomName) return;   // reconnects (e.g. after the lock screen) keep the mic OFF
    LIVE.autoDone = LIVE.roomName;
    const m = SETTINGS.voice;
    if (!m) { voiceAsk(); return; }
    if (m === 'audio' || m === 'video') {   // a remembered Video starts on Audio: the camera never switches on by itself
      voiceSetMic(true).then(() => { if (LIVE.mic) toast(m === 'video' ? '🎤 Your mic is on · tap 📷 to turn your camera on' : '🎤 Your mic is on'); });
    }
  }
  function voiceAsk() {
    if (LIVE.askOpen || document.getElementById('vask')) return;
    LIVE.askOpen = true;
    const d = document.createElement('div'); d.id = 'vask';
    d.innerHTML = `<div class="vaskcard"><div class="vasknew">NEW</div><div class="vaskh">Talk while you play</div>
      <p class="vasksub">Your table now has a live call. Everyone seated or watching can hear, and see, each other during the game.</p>
      <div class="vaskq">Pick how you join:</div>
      <button class="vopt" data-m="video">${VI_CAM}<span><b>Video and voice</b><small>They see and hear you</small></span></button>
      <button class="vopt" data-m="audio">${VI_MIC}<span><b>Voice only</b><small>They hear you, your camera stays off</small></span></button>
      <button class="vopt" data-m="listen">${VI_DEAF.replace('<path d="M3 3l18 18"/>', '')}<span><b>Just listen</b><small>Your mic and camera stay off. You still hear and see everyone</small></span></button>
      <p class="vasknote">We'll remember your choice. Change it any time with the 📷 and 🎤 next to your name.</p>
      <button class="vasklater">Decide later</button>
      ${LIVE_IOS ? '<p class="vasknote">On iPhone, while your mic is on, music plays at call volume and AirPods switch to call quality.</p>' : ''}</div>`;
    document.body.appendChild(d);
    d.addEventListener('click', (e) => { if (e.target === d) { d.remove(); LIVE.askOpen = false; } });   // not now: asked again at the next table
    d.querySelector('.vasklater').onclick = () => { d.remove(); LIVE.askOpen = false; };   // asked again at the next table
    d.querySelectorAll('.vopt').forEach((b) => b.onclick = () => {
      const m = b.getAttribute('data-m'); SETTINGS.voice = m; saveSettings();
      d.remove(); LIVE.askOpen = false;
      if (m === 'audio') voiceSetMic(true);
      else if (m === 'video') voiceSetMic(true).then(() => voiceSetCam(true));
    });
  }
  // ---- the card on your own picture ----
  // v221: place a popup next to the picture that opened it, with a small pointer back to it
  function popAt(el, ar) {
    const W = window.innerWidth, H = window.innerHeight, w = el.offsetWidth, h = el.offsetHeight, cx = ar.left + ar.width / 2;
    const left = Math.min(W - w - 6, Math.max(6, cx < W / 2 ? ar.left : ar.right - w));
    const below = ar.top + ar.height / 2 < H / 2, want = below ? ar.bottom + 11 : ar.top - h - 11;
    const top = Math.max(6, Math.min(H - h - 6, want));
    Object.assign(el.style, { left: left + 'px', top: top + 'px', right: '', bottom: '', transform: '' });
    el.classList.remove('pdn', 'pup');
    if (Math.abs(top - want) < 1) { el.classList.add(below ? 'pdn' : 'pup'); el.style.setProperty('--px', Math.max(16, Math.min(w - 16, cx - left)) + 'px'); }
  }
  const POPX = '<button class="popx" data-a="x" aria-label="Close">×</button>';
  function voiceCard(anchor) {
    const old = document.getElementById('vcard'); if (old) { old.remove(); return; }
    const c = document.createElement('div'); c.id = 'vcard';
    const r = LIVE.room;
    if (!r) c.innerHTML = `<div class="vch">Talk to the table</div><p class="vcnote">${voiceDown() ? 'Voice isn\'t available right now. Use the 🎤 walkie-talkie.' : 'Connecting to the table\'s voice…'}</p>`;
    else if (!LIVE.mic && !LIVE.cam) c.innerHTML = `<div class="vch">Talk to the table</div><div class="vcrow">
        <button class="vcbig" data-a="audio">${VI_MIC}<b>Audio</b><small>mic on</small></button>
        <button class="vcbig" data-a="video">${VI_CAM}<b>Video</b><small>camera + mic</small></button></div>`;
    else c.innerHTML = `<div class="vch">You're on the call</div>
        <button class="vcsw" data-a="mic">${VI_MIC}<span>Mic</span><i class="sw${LIVE.mic ? ' on' : ''}"></i></button>
        <button class="vcsw" data-a="cam">${VI_CAM}<span>Camera</span><i class="sw${LIVE.cam ? ' on' : ''}"></i></button>
        <button class="vcend" data-a="end">Leave the call</button><p class="vcnote">You'll still hear everyone.</p>`;
    if (state && online && myColor && document.body.classList.contains('ingame')) { if ((MSGLOG[myColor] || []).length) c.innerHTML += `<button class="vclink" data-a="msgs">My recent messages ›</button>`; }   // nothing to open when you sent none
    else if (LOBBY.table && !state) c.innerHTML += `<button class="vclink" data-a="colour">Change my colour ›</button>`;
    c.innerHTML = POPX + c.innerHTML;
    document.body.appendChild(c);
    const ar = anchor && anchor.getBoundingClientRect();
    if (ar && ar.width) popAt(c, ar);
    else { c.style.top = '50%'; c.style.left = '50%'; c.style.transform = 'translate(-50%,-50%)'; }
    const kill = () => { c.remove(); document.removeEventListener('pointerdown', outside, true); };
    const outside = (e) => { if (!c.contains(e.target)) kill(); };
    setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
    c.querySelectorAll('[data-a]').forEach((b) => b.onclick = async () => {
      const a = b.getAttribute('data-a'); kill();
      if (a === 'audio') await voiceSetMic(true);
      else if (a === 'video') { await voiceSetMic(true); await voiceSetCam(true); }
      else if (a === 'mic') await voiceSetMic(!LIVE.mic);
      else if (a === 'cam') await voiceSetCam(!LIVE.cam);
      else if (a === 'end') { await voiceSetCam(false); await voiceSetMic(false); }
      else if (a === 'msgs') showMsgHistory(myColor);
      else if (a === 'colour') CATAN.lvSheet('colour');
    });
  }
  // tap a watcher's face (beside the banner): their name and the mute-for-me line
  function voiceWho(id, anchor) {
    const old = document.getElementById('vcard'); if (old) old.remove();
    if (AUTH.me && id === AUTH.me.id) { if (!LIVE.room) voiceCard(anchor); return; }   // in the call, your badges are the controls
    const row = voiceMuteRow(id); if (!row) return;
    const c = document.createElement('div'); c.id = 'vcard';
    const watching = LOBBY.spectators().some((w) => w.id === id);
    c.innerHTML = `${POPX}<div class="vch">${escapeHtml(voiceNameOf(id) || '')}${watching ? ' · watching' : ''}</div>${row}`;
    document.body.appendChild(c);
    popAt(c, anchor.getBoundingClientRect());
    c.querySelector('.popx').onclick = () => kill();
    const kill = () => { c.remove(); document.removeEventListener('pointerdown', outside, true); };
    const outside = (e) => { if (!c.contains(e.target)) kill(); };
    setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
    c.querySelector('.vmuterow').addEventListener('click', kill);
  }
  // the extra line in another player's popover: mute them for me
  function voiceMuteRow(id) {
    if (!LIVE.room || !id || !voicePart(id) || (AUTH.me && id === AUTH.me.id)) return '';
    const nm = escapeHtml(voiceNameOf(id) || 'them'), on = !!LIVE.mutedForMe[id];
    return `<button class="vmuterow" onclick="CATAN.voiceMuteFor('${id}',${on ? 'false' : 'true'})">${on ? VI_MIC : VI_SPKX}<span>${on ? 'Unmute ' + nm : 'Mute ' + nm + ' for me'}</span></button>${on ? '' : '<div class="vcnote">Only you stop hearing them. The table will see that you did.</div>'}`;
  }

  // ---- practice table (v222): only for the test players. A local table with three computer players (two until v249): nothing is
  //      written to the game server (no games row, no chat rows, no stats), but the voice/video call is real
  //      (its own LiveKit room), so the call, the bigger corners and every in-game screen can be tried alone.
  //      Bot moves go through applyRemoteState, the same path a real remote player's move takes.
  const PRACTICE = { room: false, on: false, bots: [], timer: null, turnKey: null, acts: 0, busyUntil: 0, fake: {}, talkAt: 0, n: 0 };   // n: players picked at the practice table (0 = the account's default, practiceN)
  const PRACTICE_BOTS = [{ name: 'Zaatar', id: 'bot-zaatar' }, { name: 'Kibbeh', id: 'bot-kibbeh' }, { name: 'Tabbouleh', id: 'bot-tabbouleh' }, { name: 'Hummus', id: 'bot-hummus' }, { name: 'Fattoush', id: 'bot-fattoush' }];   // v-NEXT: 4 by default, 5 or 6 to try the bigger table   // v249: three, so all four corners are in use
  const PRACTICE_SAY = { robbed: ['sorry habibi', 'haha', 'tfeh'], won: ['yalla', 'fayyish'], seven: ['wleeee', 'ma32oul?!'], offer: ['yalla trade?', 'good deal habibi', 'anyone?'] };
  function practiceAllowed() { return !!(AUTH.me && /^test2?$/i.test(String(AUTH.me.name || '').trim())); }
  // the Phoenicia look (test switch): the same test logins; a phone that has it on goes back to classic when anyone else signs in
  const phxAllowed = () => practiceAllowed();
  function practiceRoomCode() { return 'P' + String((AUTH.me && AUTH.me.id) || 'x').replace(/[^A-Za-z0-9]/g, '').slice(0, 10); }
  function isBot(color) { return PRACTICE.on && PRACTICE.bots.indexOf(color) >= 0; }
  const BOT_PIPS = (t) => (t ? 6 - Math.abs(7 - t) : 0);
  function botVertexScore(s, v) {
    const hs = s.board.vertices[v].hexes.map((h) => s.board.hexes[h]);
    const kinds = new Set(hs.filter((h) => h.token).map((h) => h.terrain));
    return hs.reduce((n, h) => n + (h.robber ? 0 : BOT_PIPS(h.token)), 0) + kinds.size * 0.6 + Math.random() * 0.5;
  }
  const botTry = (s, col, a) => { const r = C.applyAction(s, a, col); return r.ok ? a : null; };
  function botTotal(p) { return RES.reduce((n, r) => n + (p.resources[r] || 0), 0); }
  // the computer player's next move in state s (null = nothing to do). opts.acts = moves already made this turn
  function botMove(s, col, acts) {
    const me = s.players.find((p) => p.color === col); if (!me) return null;
    if (s.phase === 'setup') {
      if (s.order[s.setupOrder[s.setupIndex]] !== col) return null;
      if (s.turnPhase === 'placeSettlement') {
        const vs = s.board.vertices.map((v) => v.id).sort((a, b) => botVertexScore(s, b) - botVertexScore(s, a));
        for (const v of vs) { const a = botTry(s, col, { type: 'buildSettlement', vertex: v }); if (a) return a; }
        return null;
      }
      const v = s.setupLastVertex, es = v == null ? [] : s.board.vertices[v].edges.slice().sort(() => Math.random() - 0.5);
      for (const e of es) { const a = botTry(s, col, { type: 'buildRoad', edge: e }); if (a) return a; }
      return null;
    }
    if (s.phase !== 'play' || (s.rps && !s.rps.done)) return null;
    if (s.turnPhase === 'discard') {
      let owed = (s.pendingDiscards && s.pendingDiscards[col]) || 0; if (owed <= 0) return null;
      const left = Object.assign({}, me.resources), give = {};
      while (owed > 0) { const r = RES.slice().sort((a, b) => left[b] - left[a])[0]; left[r]--; give[r] = (give[r] || 0) + 1; owed--; }
      return { type: 'discard', resources: give };
    }
    if (C.currentColor(s) !== col) return null;
    if (s.turnPhase === 'roll') {
      const onMe = Object.entries(s.settlements).some(([v, b]) => b.owner === col && s.board.vertices[v].hexes.includes(s.robberHex));
      if (onMe && !me.devCards.includes('monopoly') && Math.random() < 0.7) {   /* holding a Monopoly: keep this turn's one dev card for it */ const a = botTry(s, col, { type: 'playKnight' }); if (a) return a; }
      return { type: 'rollDice' };
    }
    if (s.turnPhase === 'moveRobber') {
      const human = PRACTICE.me;   // rob the human player first: more fun to practise against
      const score = (h) => { let n = 0; Object.entries(s.settlements).forEach(([v, b]) => { if (b.owner !== col && s.board.vertices[v].hexes.includes(h.id)) n += (b.type === 'city' ? 2 : 1) * (b.owner === human ? 2 : 1); }); return n * 10 + BOT_PIPS(h.token) + Math.random(); };
      const hx = s.board.hexes.filter((h) => h.id !== s.robberHex).sort((a, b) => score(b) - score(a));
      for (const h of hx) { const a = botTry(s, col, { type: 'moveRobber', hex: h.id }); if (a) return a; }
      return null;
    }
    if (s.turnPhase === 'steal') {
      const c = (s.stealCandidates || []).slice().sort((a, b) => (b === PRACTICE.me) - (a === PRACTICE.me))[0];
      return c ? { type: 'steal', victim: c } : null;
    }
    if (s.turnPhase !== 'main') return null;
    if (!s.hasPlayedDevCardThisTurn && me.devCards.includes('monopoly')) {   // v-next: a computer plays Monopoly when it pays (3+ cards), on the resource that hurts most, counting what I hold double
      const others = s.players.filter((p) => p.color !== col), hum = s.players.find((p) => p.color === PRACTICE.me);
      const haul = (r) => others.reduce((n, p) => n + (p.resources[r] || 0), 0);
      const mine = (r) => (hum && hum.color !== col && hum.resources[r]) || 0, score = (r) => haul(r) + 2 * mine(r);   // like the robber: aims at me first
      const r = RES.slice().sort((a, b) => score(b) - score(a))[0];
      if (haul(r) >= 3) { const a = botTry(s, col, { type: 'playMonopoly', resource: r }); if (a) return a; }
    }
    if (acts < 6) {
      const mine = Object.entries(s.settlements).filter(([, b]) => b.owner === col);
      for (const [v, b] of mine) if (b.type === 'settlement') { const a = botTry(s, col, { type: 'buildCity', vertex: +v }); if (a) return a; }
      const vs = s.board.vertices.map((v) => v.id).sort((a, b) => botVertexScore(s, b) - botVertexScore(s, a));
      for (const v of vs) { const a = botTry(s, col, { type: 'buildSettlement', vertex: v }); if (a) return a; }
      const roads = Object.values(s.roads).filter((c) => c === col).length;
      if (roads < mine.length * 2 + 3 && Math.random() < 0.75) {
        const es = s.board.edges.map((e) => e.id).sort(() => Math.random() - 0.5);
        for (const e of es) { const a = botTry(s, col, { type: 'buildRoad', edge: e }); if (a) return a; }
      }
      if (Math.random() < 0.4) { const a = botTry(s, col, { type: 'buyDevCard' }); if (a) return a; }
      if (botTotal(me) > 7) {   // too many cards in hand: swap the biggest pile at the bank for the scarcest
        const give = RES.slice().sort((a, b) => me.resources[b] - me.resources[a])[0], want = RES.slice().sort((a, b) => me.resources[a] - me.resources[b])[0];
        if (give !== want) { const a = botTry(s, col, { type: 'bankTrade', give, want }); if (a) return a; }
      }
    }
    return botTry(s, col, { type: 'endTurn' });
  }
  // a trade I offered: each bot says yes (if it can cover it, and half the time) or no, once
  function botTradeAnswer(s, col) {
    const t = s.pendingTrade; if (!t || t.from === col || t.acceptedBy.includes(col) || t.declinedBy.includes(col) || (t.counters && t.counters[col])) return null;
    const me = s.players.find((p) => p.color === col);
    const can = RES.every((r) => (me.resources[r] || 0) >= ((t.want && t.want[r]) || 0));
    if (can && isOpenAsk(t) && Math.random() < 0.6) {   // an open request: ask for 1 of what the offerer holds most of
      const from = s.players.find((p) => p.color === t.from), pick = RES.filter((r) => !(t.want[r]) && from && from.resources[r] > 0).sort((a, b) => from.resources[b] - from.resources[a])[0];
      if (pick) return { type: 'counterTrade', give: { [pick]: 1 }, want: { ...t.want }, tid: t.id };
    }
    if (!can && !isOpenAsk(t) && Math.random() < 0.6) {   // short of what I asked: swap the missing cards for its biggest piles (a counter)
      const want = {}; let ok = true;
      RES.forEach((r) => {
        const n = t.want[r] || 0; if (!n) return;
        const have = Math.min(n, me.resources[r] || 0), miss = n - have; if (have) want[r] = (want[r] || 0) + have;
        if (!miss) return;
        const sub = RES.filter((x) => !t.want[x] && !(t.give && t.give[x]) && (me.resources[x] || 0) - (want[x] || 0) >= miss).sort((a, b) => me.resources[b] - me.resources[a])[0];
        if (sub) want[sub] = (want[sub] || 0) + miss; else ok = false;
      });
      if (ok) return { type: 'counterTrade', give: { ...t.give }, want, tid: t.id };
    }
    return (can && !isOpenAsk(t) && Math.random() < 0.6) ? { type: 'acceptTrade', tid: t.id } : { type: 'declineTrade', tid: t.id };
  }
  // the computers offer ME trades on their turns, cycling the three kinds the trade screens handle: one I can't
  // cover (swap the missing card and counter), an open request (name my price), and a plain one I can accept
  function botOffer(s, col) {
    const me = s.players.find((p) => p.color === col), hum = s.players.find((p) => p.color === PRACTICE.me);
    if (!me || !hum) return null;
    const big = RES.slice().sort((a, b) => me.resources[b] - me.resources[a])[0]; if (!me.resources[big]) return null;
    const has = RES.filter((r) => r !== big && hum.resources[r] > 0).sort((a, b) => hum.resources[b] - hum.resources[a]);
    const lacks = RES.filter((r) => r !== big && !hum.resources[r]);
    const kind = PRACTICE.offerN % 3;
    if (kind === 0 && lacks.length) return { type: 'offerTrade', give: { [big]: 1 }, want: { [lacks[(Math.random() * lacks.length) | 0]]: 1 } };
    if (kind === 1 && has.length) return { type: 'offerTrade', give: {}, want: { [has[0]]: 1 } };
    if (has.length) return { type: 'offerTrade', give: { [big]: 1 }, want: { [has[(Math.random() * has.length) | 0]]: 1 } };
    return null;
  }
  // a computer's offer to me: the other computers pass at once; it waits for my answer (up to 45 s), then trades on
  // my terms (accept or counter) or withdraws (I declined, or no answer)
  function botOfferStep(pt) {
    for (const b of PRACTICE.bots) if (b !== pt.from && !pt.declinedBy.includes(b) && !pt.acceptedBy.includes(b)) return [b, { type: 'declineTrade', tid: pt.id }];
    const ctr = pt.counters && pt.counters[myColor];
    if (ctr || pt.acceptedBy.includes(myColor)) return [pt.from, { type: 'confirmTrade', with: myColor, tid: pt.id, cv: ctr ? ctr.v : 0 }];
    if (pt.declinedBy.includes(myColor) || Date.now() - (PRACTICE.offerAt || 0) > 45000) return [pt.from, { type: 'cancelTrade' }];
    return null;   // waiting for me
  }
  function botSay(color, list) {
    if (!state || Math.random() < 0.4) return;
    const p = state.players.find((x) => x.color === color); if (!p) return;
    const text = list[(Math.random() * list.length) | 0];
    setTimeout(() => { if (PRACTICE.on && state) showBroadcast({ type: 'text', text, name: p.name, color }); }, 900);
  }
  // one bot step per tick, paced like a person; waits while an animation or the who-starts spin plays
  function practiceTick() {
    if (!PRACTICE.on || !state || state.phase === 'ended' || ARCHIVE) return;
    if (ui.spinning || ui.diceRevealing || ui.discardAnimating || ui.robberFlying || Date.now() < PRACTICE.busyUntil) return;
    if (document.querySelector('.monoshow')) { PRACTICE.busyUntil = Date.now() + 2000; return; }   // let a Monopoly show play out, then a beat to take it in
    let col = null, a = null;
    if (state.phase === 'play' && state.turnPhase === 'discard') { const d = currentDiscarder(); if (d && isBot(d.color)) { col = d.color; a = botMove(state, col, 0); } }
    if (!a && state.pendingTrade && state.pendingTrade.from === myColor) {
      for (const b of PRACTICE.bots) { a = botTradeAnswer(state, b); if (a) { col = b; break; } }
    }
    if (!a && state.pendingTrade && isBot(state.pendingTrade.from)) {   // a computer's offer to me
      const st = botOfferStep(state.pendingTrade); if (!st) return;
      [col, a] = st;
    }
    if (!a) {
      const cur = activeColor();
      if (isBot(cur)) {
        const k = state.phase + ':' + state.currentPlayerIndex + ':' + state.setupIndex + ':' + (state.rolls ? state.rolls.length : 0);
        if (k !== PRACTICE.turnKey) { PRACTICE.turnKey = k; PRACTICE.acts = 0; }
        col = cur;
        if (state.phase === 'play' && state.turnPhase === 'main' && PRACTICE.offeredKey !== k && Math.random() < 0.7) {   // most turns, offer me a trade first
          PRACTICE.offeredKey = k; a = botOffer(state, col);
        }
        if (!a) a = botMove(state, col, PRACTICE.acts);
      }
    }
    if (!a) return;
    const r = C.applyAction(state, a, col);
    if (!r.ok) {   // a trade that can no longer go through (cards moved meanwhile): the computer withdraws it
      if (a.type === 'confirmTrade' && state.pendingTrade && isBot(state.pendingTrade.from)) { const c2 = C.applyAction(state, { type: 'cancelTrade' }, col); if (c2.ok) applyRemoteState(c2.state); }
      return;
    }
    if (a.type === 'offerTrade') { PRACTICE.offerAt = Date.now(); PRACTICE.offerN++; botSay(col, PRACTICE_SAY.offer); }
    if (state.phase === 'play' && state.turnPhase === 'main') PRACTICE.acts++;
    const pre = state;
    tcStamp(r.state);
    applyRemoteState(r.state);
    // paced like a person (v249: a roll sits for 4 s so the dice can be looked at); each move in the main phase gets 2-4 s of "thinking"
    const main = state.phase === 'play' && state.turnPhase === 'main' && ['endTurn', 'acceptTrade', 'declineTrade'].indexOf(a.type) < 0;
    PRACTICE.busyUntil = Date.now() + (a.type === 'endTurn' ? 1500 : a.type === 'rollDice' ? 4000 : main ? 2000 + Math.random() * 2000 : 1200);
    if (a.type === 'steal' && a.victim === myColor) botSay(col, PRACTICE_SAY.robbed);
    if (a.type === 'rollDice' && r.state.dice && r.state.dice[0] + r.state.dice[1] === 7 && pre) botSay(PRACTICE.bots.find((b) => b !== col) || col, PRACTICE_SAY.seven);
  }
  // a game already well under way: everyone (me included) plays the opening and ~6 rounds automatically,
  // stopping at the start of my turn, before anyone gets close to winning
  function practiceMidGame(players, target) {
    let s = C.createGame({ id: 'table', players, seed: (Math.random() * 1e9) | 0, targetPoints: target, randomFirst: true });
    s.whoStarts = 'random';
    const all = s.players.map((p) => p.color), me = PRACTICE.me;
    let guard = 0;
    const step = (col, acts) => { const a = botMove(s, col, acts); if (!a) return false; const r = C.applyAction(s, a, col); if (!r.ok) return false; s = r.state; return true; };
    while (s.phase === 'setup' && guard++ < 50) { if (!step(s.order[s.setupOrder[s.setupIndex]], 0)) break; }
    const rounds = 8 + ((Math.random() * 3) | 0);
    for (let t = 0; t < rounds * all.length + 1 && guard++ < 2000; t++) {
      const cur = C.currentColor(s);
      if (t >= rounds * all.length && cur === me) break;
      if (s.players.some((p) => C.victoryPoints(s, p.color) >= target - 4)) { if (cur === me) break; }
      // fast-forward: a few extra cards each turn so the board fills up (towns, cities, long roads, dev cards),
      // but nobody gets close to winning before I play
      const pl = s.players.find((p) => p.color === cur);
      if (C.victoryPoints(s, cur) < target - 4) for (let k = 0; k < 4; k++) { const r = RES[(Math.random() * RES.length) | 0]; if (s.bank[r] > 0) { s.bank[r]--; pl.resources[r]++; } }
      let acts = 0, inner = 0;
      while (C.currentColor(s) === cur && s.phase === 'play' && inner++ < 40) {
        if (s.turnPhase === 'discard') { all.forEach((c) => { while ((s.pendingDiscards[c] || 0) > 0 && step(c, 0)) { } }); continue; }
        if (!step(cur, acts)) break;
        if (s.turnPhase === 'main') acts++;
      }
      if (s.phase !== 'play') break;
    }
    if (s.phase === 'play' && C.currentColor(s) !== me) {   // land on my turn, ready to roll
      const mi = s.order.indexOf(me); if (mi >= 0 && s.turnPhase === 'roll') s.currentPlayerIndex = mi;
    }
    s.pendingTrade = null; s.log = (s.log || []).slice(-5);
    practiceTradeSetup(s);
    return s;
  }
  // Trade try-out (mid-game only). "test" lands as on game night: holding ore, and nobody at the table has any wood,
  // so asking for wood, the refusal lines and open requests can be tried. "test2" lands with no wheat and no wood,
  // so the computers' offers (from the next turn) include one they can't cover. Cards move to and from the bank, so
  // the totals stay true. (The Monopoly try-out this replaced is in git history, v258.)
  function practiceTradeSetup(s) {
    if (s.phase !== 'play') return;
    const nm = String((AUTH.me && AUTH.me.name) || '').trim().toLowerCase();
    const me = s.players.find((p) => p.color === PRACTICE.me); if (!me) return;
    const set = (p, r, n) => { while (p.resources[r] > n) { p.resources[r]--; s.bank[r]++; } while (p.resources[r] < n && s.bank[r] > 0) { s.bank[r]--; p.resources[r]++; } };
    if (nm === 'test') {
      s.players.forEach((p) => { if (p.color !== me.color) set(p, 'wood', 0); });
      set(me, 'wood', 0); set(me, 'ore', 3); set(me, 'wheat', 2); set(me, 'sheep', 1); set(me, 'brick', 1);   // 7 cards: a 7 costs nothing
      // land already rolled (a 5, paying nothing): the automatic roll could hand a computer some wood
      if (C.currentColor(s) === me.color && s.turnPhase === 'roll') { s.turnPhase = 'main'; s.hasRolledThisTurn = true; s.dice = [2, 3]; }
      PRACTICE.hint = 'Nobody has wood. Try trading for some';
    } else if (nm === 'test2') {
      set(me, 'wood', 0); set(me, 'wheat', 0); set(me, 'ore', 2); set(me, 'sheep', 3); set(me, 'brick', 2);
      PRACTICE.hint = 'The computers will offer you trades. End your turn and watch';
    }
  }
  // players at the practice table: what was picked, else 5 for the 'test' account and 6 for 'test2' (Karim's two
  // accounts for trying the 5 and 6 player games), 4 otherwise
  function practiceN() {
    if (PRACTICE.n) return PRACTICE.n;
    const nm = String((AUTH.me && AUTH.me.name) || '').trim().toLowerCase();
    return nm === 'test2' ? 6 : nm === 'test' ? 5 : 4;
  }
  function practiceSeats() {
    const pref = (LOBBY.myPref && LOBBY.myPref()) || 'red';
    const cols = SEAT_COLORS.filter((c) => c !== pref);
    return [{ color: pref, playerId: AUTH.me.id, name: AUTH.me.name, avatar: AUTH.me.avatar || null }]
      .concat(PRACTICE_BOTS.slice(0, practiceN() - 1).map((b, i) => ({ color: cols[i], playerId: b.id, name: b.name, avatar: PHX ? botFace(i) : null })));
  }
  function practiceStart(mid, quiet) {
    if (!practiceAllowed()) return;
    const seats = practiceSeats();
    PRACTICE.me = seats[0].color; PRACTICE.bots = seats.slice(1).map((x) => x.color);
    const players = seats.map((p) => ({ color: p.color, name: p.name })), target = 10;
    let s;
    try { s = mid ? practiceMidGame(players, target) : C.createGame({ id: 'table', players, seed: (Math.random() * 1e9) | 0, targetPoints: target, randomFirst: true }); }
    catch (e) { toast('Practice failed: ' + e.message); return; }
    s.whoStarts = 'random'; s.friendly = true;
    if (tcAutoFor(null, players.length)) s.tc = { s: TC_DEF_S };   // 5-6 players: the turn timer, as online
    PRACTICE.on = true; PRACTICE.room = false; PRACTICE.turnKey = null; PRACTICE.busyUntil = Date.now() + 1500; PRACTICE.offerN = 0; PRACTICE.offeredKey = null;
    LV.sheet = null; online = true; myColor = PRACTICE.me; gameSeats = seats; NET.started = true; NET.version = 0;
    victoryShownFor = null; endView = false;
    if (!PRACTICE.timer) PRACTICE.timer = setInterval(practiceTick, 450);
    enterGame(s);
    voiceSync();
    if (quiet) PRACTICE.hint = null;
    if (PRACTICE.hint) { const h = PRACTICE.hint; PRACTICE.hint = null; setTimeout(() => { if (PRACTICE.on) toast(h); }, 1800); }
  }
  function practiceToRoom() {   // back from the practice game to the practice table
    PRACTICE.on = false; PRACTICE.room = true; PRACTICE.bots = [];
    NET.started = false; NET.version = 0; online = false; myColor = null; gameSeats = null; state = null;
    hideOverlay(); showLobby();
  }
  // jump straight to the end: me (or the leading computer player) wins now
  function practiceWin(who) {
    if (!PRACTICE.on || !state || state.phase === 'ended') return;
    hideOverlay(); coachEnd(false);   // a first-time tour must not sit on top of the results
    const w = who === 'me' ? myColor : PRACTICE.bots.slice().sort((a, b) => C.victoryPoints(state, b) - C.victoryPoints(state, a))[0];
    practiceWrite((s) => { s.phase = 'ended'; s.winner = w; s.pendingTrade = null; s.log.push(`${(s.players.find((p) => p.color === w) || {}).name} wins!`); });
  }
  // ---- pretend video and voice for the computer players (only alongside a real call, only on this phone):
  //      a "camera" made from their portrait (gentle sway + blink), and now and then a short spoken line with the
  //      white speaking ring and sound bars. Zaatar is on video and sometimes mutes himself (red badge); Kibbeh is on audio only.
  const PRACTICE_LINES = ['Yalla, roll the dice!', 'Who has wheat?', 'No way, again a seven?', 'I need brick, anyone?', 'Nice move, habibi.', 'Come on, hurry up!', 'I am going for longest road.', 'Do not put the robber on me!'];
  function practiceCam(i) {
    const c = document.createElement('canvas'); c.width = 240; c.height = 280;
    const g = c.getContext('2d'), img = new Image(); let src = botFace(i) || ''; img.src = src;
    const t0 = Math.random() * 1000;
    const draw = () => {
      const t = (performance.now() + t0) / 1000;
      if (PHX) { const s2 = botFace(i) || ''; if (s2 !== src) { src = s2; img.src = s2; } }
      g.fillStyle = ['#4b5d6e', '#5e4b3c'][i % 2]; g.fillRect(0, 0, 240, 280);
      if (img.complete && img.naturalWidth) {
        const s = 1.08 + Math.sin(t * 0.7) * 0.02, w = 240 * s, h = 280 * s;
        g.drawImage(img, (240 - w) / 2 + Math.sin(t * 0.9) * 5, (280 - h) / 2 + Math.cos(t * 0.6) * 4, w, h);
      }
      g.fillStyle = 'rgba(0,0,0,' + (0.05 + Math.max(0, Math.sin(t * 3.1)) * 0.04) + ')'; g.fillRect(0, 0, 240, 280);   // a little camera flicker
    };
    setInterval(draw, 66); draw();
    return c.captureStream ? c.captureStream(15) : null;
  }
  function practiceFakes() {
    if (Object.keys(PRACTICE.fake).length) return;
    PRACTICE_BOTS.forEach((b, i) => {
      const f = { identity: b.id, name: b.name, audioLevel: 0, mic: true, cam: i === 0, stream: null, audioTrackPublications: new Map() };
      f.getTrackPublication = (src) => {
        if (src === 'microphone') return { isMuted: !f.mic, track: {} };
        if (!f.cam) return null;
        if (!f.stream) f.stream = practiceCam(i);
        return f.stream ? { isMuted: false, track: { attach: (v) => { v.srcObject = f.stream; return v; } } } : null;
      };
      PRACTICE.fake[b.id] = f;
    });
    voiceRefresh();   // their badges and camera show up right away
  }
  function practiceTalk() {
    if (!(PRACTICE.on || PRACTICE.room) || !LIVE.room) return;
    practiceFakes();
    if (Date.now() < PRACTICE.talkAt) return;
    PRACTICE.talkAt = Date.now() + 9000 + Math.random() * 9000;
    const seated = new Set(practiceSeats().map((x) => x.playerId));   // only the computers at the table talk (4 / 5 / 6 players)
    const fs = Object.values(PRACTICE.fake).filter((x) => seated.has(x.identity));
    const k = fs[0];   // Zaatar (on camera) mutes himself now and then: the red badge shows on his picture; he comes back later
    if (k && Math.random() < 0.25) { k.mic = !k.mic; voiceRefresh(); if (!k.mic) return; }
    const f = fs.filter((x) => x.mic)[(Math.random() * fs.filter((x) => x.mic).length) | 0]; if (!f) return;
    const line = PRACTICE_LINES[(Math.random() * PRACTICE_LINES.length) | 0], ms = 1400 + line.length * 55;
    const end = Date.now() + ms, tick = setInterval(() => { f.audioLevel = Date.now() < end ? 0.08 + Math.random() * 0.25 : 0; if (Date.now() >= end) clearInterval(tick); }, 110);
    if (LIVE.mutedForMe[f.identity] || SETTINGS.walkie === false || !window.speechSynthesis) return;   // muted for me: the ring stays off, nothing to hear
    try { const u = new SpeechSynthesisUtterance(line); u.rate = 1.05; u.pitch = f === fs[0] ? 0.8 : 1.25; u.volume = 0.9; speechSynthesis.speak(u); } catch (_) { }
  }
  setInterval(practiceTalk, 1000);
  function practiceLeave() { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (_) { } PRACTICE.room = false; PRACTICE.on = false; lobbySig = null; renderLobby(); voiceSync(); }
  // a local "server write": the mutation is applied to this phone's state, as if the row came back
  function practiceWrite(mutate) {
    if (!state) return;
    const s2 = JSON.parse(JSON.stringify(state));
    if (mutate(s2) === false) return;
    tcStamp(s2);
    applyRemoteState(s2);
  }
  function practiceRoomHTML() {
    const seats = practiceSeats();
    const me = seats[0], mine = `<div class="lvseat mine"><span class="lvcd" style="background:${PCOLOR[me.color]}"></span>`
      + `<span class="vpic vseat" data-vid="${AUTH.me.id}">${faceHTML(AUTH.me.name, AUTH.me.avatar, 'xl')}</span>`
      + `${lvNameRow(AUTH.me.id, escapeHtml(AUTH.me.name) + ' (you)')}${!LIVE.room && voiceOn() ? '<span class="lvhint">connecting the call…</span>' : ''}</div>`;
    const bots = seats.slice(1).map((b, i) => `<div class="lvseat"><span class="lvcd" style="background:${PCOLOR[b.color]}"></span>`
      + `<span class="vpic vseat" data-vid="${b.playerId}"${LIVE.room ? ` onclick="event.stopPropagation();CATAN.voiceWho('${b.playerId}',this)"` : ''}>${faceHTML(b.name, botFace(i), 'xl')}</span>${lvNameRow(b.playerId, escapeHtml(b.name))}${voiceTag(b.playerId)}<span class="lvhint">computer${LIVE.room ? ' · tap to mute' : ''}</span></div>`).join('');
    const pn = practiceN();
    return `<div class="lvsect">🧪 PRACTICE TABLE · ONLY YOU SEE THIS</div>
      <div class="seg lvseg" style="margin:0 0 10px">${[4, 5, 6].map((k) => `<button class="${pn === k ? 'on' : ''}" onclick="CATAN.practiceN(${k})">${k} players</button>`).join('')}</div>
      <div class="lvseats">${mine}${bots}</div>
      <div class="lvsub small" style="text-align:center;margin:10px 0">Nothing here reaches the real games or the stats. The call is real, so you can try your mic and camera.</div>
      <div class="lvact"><button class="btn full lvbig" onclick="CATAN.practiceStart(false)">Start a new game</button>
      <button class="btn wood full" style="margin-top:8px" onclick="CATAN.practiceStart(true)">Jump into a game in progress</button>
      <button class="linkbtn" onclick="CATAN.practiceStart(true, 'me')">🏆 Skip to a victory screen</button>
      <button class="linkbtn" onclick="CATAN.practiceLeave()">Leave the practice table</button></div>
      <p class="lvver">Catan · ${APP_VERSION}</p>`;
  }

  // ---- per-player message history: the last few messages (text + voice) each player sent this
  //      game, re-openable by tapping their corner portrait. Cleared on game entry (enterGame).
  const MSG_KEEP = 30;   // keep a generous history per player; the popover scrolls
  let MSGLOG = {};   // color -> [{...msg, ts}] (oldest first, capped)
  let UNREAD = {};   // color -> true while a new message hasn't been reviewed (drives the corner dot)
  function clearMsgLog() { MSGLOG = {}; UNREAD = {}; }
  function logMsg(msg) {
    if (!msg || !msg.color) return;
    const arr = (MSGLOG[msg.color] = MSGLOG[msg.color] || []);
    arr.push(Object.assign({ ts: Date.now() }, msg));
    if (arr.length > MSG_KEEP) arr.splice(0, arr.length - MSG_KEEP);
    if (online && state && msg.color !== meKey()) { UNREAD[msg.color] = true; renderPanels(); }   // dot for others' new messages
  }
  // relative "sent time" for the history rows (snapshot when the popover opens)
  function relTime(ts) {
    if (!ts) return '';
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 45) return 'just now';
    const m = Math.round(s / 60);
    if (m < 60) return m + ' min ago';
    return Math.round(m / 60) + ' hr ago';
  }
  // open a small popover of a player's recent messages, anchored to their corner
  function showMsgHistory(color) {
    const old = document.getElementById('msghist'); if (old) old.remove();
    UNREAD[color] = false;
    const log = (MSGLOG[color] || []).slice().reverse();   // newest first
    const seat = state ? state.players.findIndex((p) => p.color === color) : -1;
    const pos = seat >= 0 ? seatKey(seat) : null;
    const wc = isWKey(color) ? cornerOf(color) : null;   // a watcher: their face on the rail
    const corner = wc ? wc.el : pos ? $('p-' + pos) : null;
    const pl = wc || isWKey(color) ? { name: wName(color) } : state && state.players.find((p) => p.color === color);
    const rows = log.length ? log.map((m) => { const t = `<span class="mhtime">${relTime(m.ts)}</span>`; return m.type === 'voice'
      ? `<div class="mhrow"><button class="bcplay mhplay" data-url="${escapeHtml(m.url)}">▶</button><span class="mhtxt">🎤 0:${String(m.dur || 1).padStart(2, '0')}</span>${t}</div>`
      : `<div class="mhrow"><span class="mhtxt">${escapeHtml(String(m.text).slice(0, 50))}</span>${t}</div>`; }).join('')
      : `<div class="mhrow muted">No messages yet</div>`;
    const b = document.createElement('div');
    b.id = 'msghist';
    b.innerHTML = `<button class="popx" aria-label="Close">×</button><div class="mhscroll"><div class="mhhead">${escapeHtml((pl && pl.name) || '')}</div>${voiceMuteRow(isWKey(color) ? color.slice(2) : seatPlayerId(color))}${rows}</div>`;
    document.body.appendChild(b);
    // anchor to the player's picture (fall back to centred if no corner, e.g. offline)
    const pic = corner && (corner.querySelector('.pava') || corner);
    if (pic && pic.getBoundingClientRect().width) popAt(b, pic.getBoundingClientRect());
    else { b.style.top = '50%'; b.style.left = '50%'; b.style.transform = 'translate(-50%,-50%)'; }
    b.querySelectorAll('.mhplay').forEach((btn) => wireVoicePlay(btn, btn.getAttribute('data-url')));
    const kill = () => { b.remove(); document.removeEventListener('pointerdown', outside, true); };
    const outside = (e) => { if (!b.contains(e.target)) kill(); };
    b.querySelector('.popx').onclick = kill;
    setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);   // tap outside to dismiss
    renderPanels();   // refresh to drop the unread dot
  }
  function showBroadcast(msg) {
    if (msg && msg.type === 'emoji') { showEmojiMsg(msg); return; }
    if (msg && msg.type === 'poke') { showPoke(msg); return; }
    if (!msg || (!msg.text && msg.type !== 'voice')) return;
    logMsg(msg);   // keep it in the per-player history (tap a portrait to review)
    playSound('click', 0.4);
    // anchor a chat bubble to the speaker's corner when we're in the game view; else a banner
    const inGameView = $('title') && $('title').classList.contains('hidden');
    const seat = (inGameView && state && state.players && msg.color) ? state.players.findIndex((p) => p.color === msg.color) : -1;
    const pos = seat >= 0 ? seatKey(seat) : null;   // 'tl' | 'tr' | 'br' | 'bl'
    const corner = pos ? $('p-' + pos) : null;
    const wface = inGameView && isWKey(msg.color) ? cornerOf(msg.color) : null;
    if (wface) showBroadcastBubble(msg, wface.el.closest('.wseat') || wface.el, wface.pos === 'wr' ? 'mr' : 'ml');
    else if (corner && corner.style.display !== 'none') showBroadcastBubble(msg, corner, seatSide(pos));   // a top-row seat hangs its bubble like a top corner
    else showBroadcastBanner(msg);
  }
  // ---- rock-paper-scissors decides who starts (online, when the host picked it in the lobby) ----
  // Lives in the shared state: state.rps = { round, alive:[colors], picks:{color:'r'|'p'|'s'}, deadline,
  //   reveal:{round, picks, auto:[colors], winners:[colors], tooMany}, done, winner }. Each phone writes its
  //   own pick (changeable until the deadline); after it, any phone resolves the round (version-guarded,
  //   so once), filling silent players with a random hand marked 🎲. Exactly two shapes thrown -> those
  //   with the winning shape play on; all same / all three -> draw. 5 draws -> the game picks. The engine
  //   refuses every move until done; the winner is rotated to the front of the turn order.
  const RPS_CHOOSE_MS = 20000;   // the winner's time to choose when to go
  const RPS_FIRST_MS = 10000, RPS_PICK_MS = 5000, RPS_REVEAL_MS = 3400, RPS_WIN_MS = 4500, RPS_MAX_ROUNDS = 5;   // round 1 is roomier: people are still settling in / turning their phone
  const RPS_HAND = { r: '✊', p: '✋', s: '✌️' }, RPS_BEATS = { r: 's', s: 'p', p: 'r' };
  const rpsLocal = { seen: {}, resolving: {}, winShown: {}, allIn: {}, key: null, sel: new Set(), swapping: false, legend: false };
  const RPS_ALLIN_MS = 1000;   // everyone's picked -> reveal after this beat instead of waiting out the clock
  function newRps(players, delayMs, kind) {
    const alive = players.map((p) => p.color);
    if (kind === 'poker') return Object.assign({ kind: 'poker', round: 1, alive, picks: {}, deadline: Date.now() + delayMs + POKER_MS }, pkDeal(alive));
    return { round: 1, alive, picks: {}, deadline: Date.now() + delayMs + RPS_FIRST_MS };
  }
  // ---- poker hand: 5 cards each, hold what you like and draw the rest once (video-poker style), best hand starts ----
  // cards are 'Kh' style: rank 23456789TJQKA, suit s h d c. picks[color] = 'k' (kept) or 's<N>' (swapped N).
  const POKER_MS = 15000, POKER_REVEAL_MS = 5200, PK_RANKS = '23456789TJQKA';
  const PK_SUIT = { s: '♠', h: '♥', d: '♦', c: '♣' };
  const PK_RNAME = { T: '10', J: 'J', Q: 'Q', K: 'K', A: 'A' };
  const PK_PLURAL = { 2: 'Twos', 3: 'Threes', 4: 'Fours', 5: 'Fives', 6: 'Sixes', 7: 'Sevens', 8: 'Eights', 9: 'Nines', 10: 'Tens', 11: 'Jacks', 12: 'Queens', 13: 'Kings', 14: 'Aces' };
  const PK_ONE = { 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine', 10: 'Ten', 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' };
  function pkDeal(colors) {
    const deck = [];
    for (const r of PK_RANKS) for (const su of 'shdc') deck.push(r + su);
    for (let i = deck.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [deck[i], deck[j]] = [deck[j], deck[i]]; }
    const hands = {}; colors.forEach((c) => { hands[c] = deck.splice(0, 5); });
    return { deck, hands };
  }
  // score a 5-card hand: [category, tiebreak ranks…] compared left to right (higher wins)
  function pkScore(cards) {
    const v = cards.map((c) => PK_RANKS.indexOf(c[0]) + 2).sort((a, b) => b - a), suits = cards.map((c) => c[1]);
    const flush = suits.every((x) => x === suits[0]);
    const uniq = [...new Set(v)];
    let straightHi = 0;
    if (uniq.length === 5 && v[0] - v[4] === 4) straightHi = v[0];
    if (uniq.length === 5 && v[0] === 14 && v[1] === 5) straightHi = 5;   // A-2-3-4-5
    const cnt = {}; v.forEach((x) => { cnt[x] = (cnt[x] || 0) + 1; });
    const groups = Object.keys(cnt).map(Number).sort((a, b) => cnt[b] - cnt[a] || b - a), shape = groups.map((g) => cnt[g]).join('');
    if (straightHi && flush) return [8, straightHi];
    if (shape === '41') return [7].concat(groups);
    if (shape === '32') return [6].concat(groups);
    if (flush) return [5].concat(v);
    if (straightHi) return [4, straightHi];
    if (shape === '311') return [3].concat(groups);
    if (shape === '221') return [2].concat(groups);
    if (shape === '2111') return [1].concat(groups);
    return [0].concat(v);
  }
  function pkCmp(a, b) { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; }
  function pkName(sc) {
    const [cat, a, b] = sc;
    return cat === 8 ? (a === 14 ? 'Royal flush' : 'Straight flush') : cat === 7 ? 'Four ' + PK_PLURAL[a] : cat === 6 ? 'Full house'
      : cat === 5 ? 'Flush' : cat === 4 ? 'Straight' : cat === 3 ? 'Three ' + PK_PLURAL[a] : cat === 2 ? 'Two pair' : cat === 1 ? 'Pair of ' + PK_PLURAL[a] : PK_ONE[a] + ' high';
  }
  // "wins with a full house" / "a pair of Kings" / "Three Kings" / "Two pair" / "Ace high"
  function pkArticle(name) { return /^(Full|Flush|Straight|Royal|Pair)/.test(name) ? 'a ' + name.charAt(0).toLowerCase() + name.slice(1) : name; }
  function pkCardHTML(c, cls, extra) {
    const red = c[1] === 'h' || c[1] === 'd', r = PK_RNAME[c[0]] || c[0];
    return `<span class="pkc${red ? ' red' : ''}${cls ? ' ' + cls : ''}"${extra || ''}><span class="pkr">${r}<i>${PK_SUIT[c[1]]}</i></span><span class="pks">${PK_SUIT[c[1]]}</span><span class="pkr pkb">${r}<i>${PK_SUIT[c[1]]}</i></span></span>`;
  }
  // my swap: draw replacements from the shared deck in one atomic write (two players swapping at once can't clash)
  function pokerSwap() {
    const R = state && state.rps; if (!R || R.kind !== 'poker' || R.done || !myColor || !R.alive.includes(myColor) || R.picks[myColor] || Date.now() > R.deadline) return;
    const held = rpsLocal.sel || new Set(), round = R.round, me = myColor;
    const idx = [0, 1, 2, 3, 4].filter((i) => !held.has(i));   // video-poker style: every card you didn't HOLD is replaced
    rpsLocal.sel = new Set(); rpsLocal.swapping = true; syncRps(true);
    rpsUpdate((st) => {
      const Q = st.rps; if (!Q || Q.done || Q.round !== round || Q.picks[me]) return false;
      idx.forEach((i) => { if (Q.deck.length) Q.hands[me][i] = Q.deck.pop(); });
      Q.picks[me] = idx.length ? 's' + idx.length : 'k';
    }).then(() => { rpsLocal.swapping = false; syncRps(true); }, () => { rpsLocal.swapping = false; syncRps(true); });
  }
  function pokerToggle(i) {
    const R = state && state.rps; if (!R || R.picks[myColor]) return;
    const sel = rpsLocal.sel || (rpsLocal.sel = new Set());
    if (sel.has(i)) sel.delete(i); else sel.add(i);
    syncRps(true);
  }
  function rpsActive() { return !!(online && state && state.phase === 'setup' && state.rps); }
  // write to the shared game and apply the result here too (my own echo is deduped by version)
  async function rpsUpdate(mut) {
    if (PRACTICE.on) return practiceWrite(mut);
    const c = NET.init(); if (!c || !NET.code) return;
    const code = NET.code;
    for (let i = 0; i < 6; i++) {
      const { data, error } = await netTimeout(c.from('games').select('state,version').eq('code', code)).maybeSingle();
      if (error) return NET.lost(code);
      if (!data || !data.state || NET.code !== code) return;
      const s2 = JSON.parse(JSON.stringify(data.state));
      if (mut(s2) === false) { if (data.version > NET.version) { NET.version = data.version; applyRemoteState(data.state); } return; }
      tcStamp(s2);   // who-starts settled: the first turn's clock starts here
      s2._w = NET.myId; s2._av = APP_VERSION; s2._a = 'rps'; s2._n = writeNonce();
      const { data: upd, error: uerr } = await netTimeout(c.from('games').update({ state: s2, version: data.version + 1 }).eq('code', code).eq('version', data.version)).select('version');
      if (uerr) return NET.lost(code);
      if (upd && upd.length) { if (NET.code !== code) return; if (data.version + 1 > NET.version) NET.version = data.version + 1; applyRemoteState(s2); return; }
      await new Promise((r) => setTimeout(r, 80));
    }
    NET.lost(code);
  }
  function rpsPick(v) {
    const R = state && state.rps; if (!R || R.done || !myColor || !R.alive.includes(myColor) || Date.now() > R.deadline) return;
    const allIn = (Q) => Q.alive.every((c) => Q.picks[c]);
    if (allIn(R)) return;   // everyone's picked: hands are locked, the reveal is coming
    const round = R.round, me = myColor;
    R.picks[me] = v; syncRps(true);   // local echo; you can change it until the last person picks
    rpsLocal.myPick = { gk: gameKey(), round, v };   // if my write is still on its way when this phone resolves, my pick counts
    svUpdate((s) => { if (!s.rps || s.rps.done || s.rps.round !== round || allIn(s.rps)) return false; s.rps.picks[me] = v; });
  }
  function rpsResolve() {
    const R = state.rps, round = R.round, k = gameKey() + ':' + round;
    // one attempt in flight per GAME + round; a stalled attempt (network blip) is retried after 4s
    if (rpsLocal.resolving[k] && Date.now() - rpsLocal.resolving[k] < 4000) return;
    rpsLocal.resolving[k] = Date.now();
    rpsUpdate((s) => {
      const Q = s.rps; if (!Q || Q.done || Q.round !== round || Q.winner || (Q.reveal && Q.reveal.round === round)) return false;
      if (Q.kind === 'poker') {
        const auto = Q.alive.filter((c) => !Q.picks[c]), scores = {}, names = {}, hands = {};
        Q.alive.forEach((c) => { hands[c] = Q.hands[c].slice(); scores[c] = pkScore(hands[c]); names[c] = pkName(scores[c]); });
        const best = Q.alive.reduce((m, c) => (!m || pkCmp(scores[c], scores[m]) > 0 ? c : m), null);
        let winners = Q.alive.filter((c) => pkCmp(scores[c], scores[best]) === 0), tooMany = false;
        if (winners.length > 1 && round >= RPS_MAX_ROUNDS) { winners = [winners[(Math.random() * winners.length) | 0]]; tooMany = true; }
        Q.reveal = { kind: 'poker', round, hands, names, auto, winners, tooMany };
        if (winners.length === 1) { Q.winner = winners[0]; Q.chooseDeadline = Date.now() + POKER_REVEAL_MS + RPS_CHOOSE_MS; }
        else Object.assign(Q, { round: round + 1, alive: winners, picks: {}, deadline: Date.now() + POKER_REVEAL_MS + POKER_MS }, pkDeal(winners));   // a dead heat: just them, fresh cards
        return;
      }
      const mp = rpsLocal.myPick;
      if (myColor && mp && mp.gk === gameKey() && mp.round === round && Q.alive.includes(myColor) && !Q.picks[myColor]) Q.picks[myColor] = mp.v;
      const full = {}, auto = [];
      Q.alive.forEach((c) => { let v = Q.picks[c]; if (!v) { v = 'rps'[(Math.random() * 3) | 0]; auto.push(c); } full[c] = v; });
      const shapes = [...new Set(Object.values(full))];
      let winners = [], tooMany = false;
      if (shapes.length === 2) { const w = RPS_BEATS[shapes[0]] === shapes[1] ? shapes[0] : shapes[1]; winners = Q.alive.filter((c) => full[c] === w); }
      else if (round >= RPS_MAX_ROUNDS) { winners = [Q.alive[(Math.random() * Q.alive.length) | 0]]; tooMany = true; }
      Q.reveal = { round, picks: full, auto, winners, tooMany };
      const alive = winners.length ? winners : Q.alive;
      if (alive.length === 1) { Q.winner = alive[0]; Q.chooseDeadline = Date.now() + RPS_REVEAL_MS + RPS_CHOOSE_MS; }   // they choose when to go
      else { Q.round = round + 1; Q.alive = alive; Q.picks = {}; Q.deadline = Date.now() + RPS_REVEAL_MS + RPS_PICK_MS; }
    });
  }
  // the winner picks their position; everyone else keeps their place around the table, rotated to fit
  function rpsChooseMut(k, auto) {
    return (s) => {
      const Q = s.rps; if (!Q || Q.done || !Q.winner) return false;
      const seats = s.players.map((p) => p.color), n = seats.length, wi = seats.indexOf(Q.winner);
      const first = ((wi - (k - 1)) % n + n) % n;
      s.order = seats.slice(first).concat(seats.slice(0, first)); s.currentPlayerIndex = 0;
      Q.position = k; Q.chooseAuto = !!auto; Q.done = true;
    };
  }
  function rpsChoose(k) {
    const R = state && state.rps; if (!R || R.done || !R.winner || myColor !== R.winner) return;
    rpsUpdate(rpsChooseMut(k, false));
  }
  const ORD = ['1st', '2nd', '3rd', '4th'];
  function rpsPosHint(k, n) {   // the setup snake: 1…n, then n…1
    if (n === 1) return '';
    if (k === 1) return 'first pick, last back';
    if (k === n) return 'two in a row';
    return `${ORD[k - 1]}, then ${ORD[n - k]} back`;
  }
  function rpsChip(c, label, cls) {
    return `<span class="rpschip ${cls || ''}"><span class="dot" style="background:${PCOLOR[c]}"></span>${escapeHtml(nameOf(c))}<em>${label}</em></span>`;
  }
  // where the showdown is right now, on this phone's timeline:
  //   'pick' (the private card) -> 'reveal' (hands beside each corner on the board) -> next round, or 'win'
  //   (the winner's corner glows and gets a crown, then setup starts right there) -> 'gone'.
  function rpsMode() {
    if (!rpsActive()) return 'none';
    const R = state.rps, now = Date.now(), gk = gameKey();
    if (R.done && rpsLocal.winShown[R.winner + ':' + gk] === 'gone') return 'gone';
    if (R.done && !isFreshStart(state)) return 'gone';   // setup already under way (e.g. reopened the app): no replay
    if (R.reveal && !rpsLocal.seen[gk + ':' + R.reveal.round]) rpsLocal.seen[gk + ':' + R.reveal.round] = now;
    if (R.reveal && now - rpsLocal.seen[gk + ':' + R.reveal.round] < (R.reveal.kind === 'poker' ? POKER_REVEAL_MS : RPS_REVEAL_MS)) return 'reveal';
    return R.done ? 'win' : R.winner ? 'choose' : 'pick';
  }
  // the corners show the result: losers fade, winners glow (read by renderPanels on every redraw)
  function rpsCornerClass(color) {
    const m = rpsMode(); if (m !== 'reveal' && m !== 'win' && m !== 'choose') return '';
    const R = state.rps;
    if (m === 'win') return color === state.order[0] ? ' spin-win' : '';   // the player who starts glows (the winner keeps the crown)
    if (m === 'choose') return color === R.winner ? ' rps-won' : '';
    const V = R.reveal; if (!V.winners.length && !V.tooMany) return '';   // a draw: nobody fades
    if (V.kind === 'poker' && !V.hands[color]) return ' rps-out';   // sat this round out (lost an earlier one)
    return V.winners.includes(color) ? ' rps-won' : ' rps-out';
  }
  // v-NEXT: beside a seat is not always free. A top-row seat (5-6 players) has a neighbour beside it, so its hand goes
  // UNDER the plaque (aligned to its inner edge, clear of the camera cutout); my own hand goes ABOVE my seat, where it
  // no longer covers my emoji / text / walkie buttons (it did on every reveal before).
  // Called once the hand is on the page (so its width is known): kept 52px from both side edges, clear of a camera cutout.
  function handSpot(el, k, r) {
    const mine = k.seat === 'bl' && online && myColor && cornerOf(myColor) && cornerOf(myColor).el === k.el;
    if (!TOP_ROW[k.seat] && !mine) return;
    const w = el.offsetWidth, W = window.innerWidth, EDGE = 52;
    // a left-side seat lines its hand up with the plaque's inner (right) edge, a right-side seat with its inner (left) edge
    let x = k.pos[1] === 'l' ? r.right - w : r.left;
    x = Math.max(EDGE, Math.min(W - EDGE - w, x));
    el.style.right = ''; el.style.left = x + 'px';
    el.style.top = (TOP_ROW[k.seat] ? r.bottom + 10 : Math.max(4, r.top - 6 - el.offsetHeight)) + 'px';   // under a top-row plaque / above my seat
    // vNEXT: the far-right top seat's hand steps left of the round menu button (it sat on it, worse with the camera cutout on that side)
    const mt = TOP_ROW[k.seat] && k.pos[1] === 'r' && $('radialtab');
    if (mt && mt.offsetWidth) { const m = mt.getBoundingClientRect(), t = el.offsetTop; if (x + w > m.left - 6 && t + el.offsetHeight > m.top - 4 && t < m.bottom + 4) {
      const nx = Math.max(EDGE, m.left - 6 - w), hit = [...document.querySelectorAll('.rpsb, .pkb')].some((o) => o !== el && nx < o.offsetLeft + o.offsetWidth && o.offsetLeft < nx + w && t < o.offsetTop + o.offsetHeight && o.offsetTop < t + el.offsetHeight);
      if (!hit) el.style.left = nx + 'px';   // no room beside the neighbour's hand (narrow phone, cutout on the right): stays as before
    } }
    // narrow phones (top seats as chips): two hands can meet. A top-row hand drops below the one it would cover, mine
    // moves right of it. Laid-out boxes (offset*), not getBoundingClientRect: the pop-in animation scales them.
    const box = (e) => ({ l: e.offsetLeft, t: e.offsetTop, r: e.offsetLeft + e.offsetWidth, b: e.offsetTop + e.offsetHeight });
    document.querySelectorAll('.rpsb, .pkb').forEach((o) => {
      if (o === el) return; const q = box(o), c = box(el);
      if (!(c.l < q.r && q.l < c.r && c.t < q.b && q.t < c.b)) return;
      if (TOP_ROW[k.seat]) el.style.top = (q.b + 6) + 'px'; else el.style.left = (q.r + 6) + 'px';
    });
  }
  function rpsBoardClear() { document.querySelectorAll('.rpsb, .rpscrown, .pkb').forEach((el) => el.remove()); }
  // poker on the board: everyone else's 5 cards beside their corner, face-down while they decide, face-up at the reveal
  function pkBoard(R, V) {
    rpsBoardClear();
    const list = (V ? Object.keys(V.hands) : R.alive.filter((c) => c !== myColor)).sort((a, b) => (a === myColor) - (b === myColor));   // mine last: it steps round the others (handSpot)
    list.forEach((c) => {
      const k = cornerOf(c); if (!k) return;
      const r = k.el.getBoundingClientRect(), left = k.pos[1] === 'l', top = k.pos[0] === 't';
      const el = document.createElement('div');
      if (V) {
        const won = V.winners.includes(c), auto = V.auto.includes(c);
        el.className = 'pkb' + (won ? ' won' : ' lost');
        el.innerHTML = `<span class="pkfan">${V.hands[c].map((x) => pkCardHTML(x, 'sm')).join('')}</span><span class="pkname${won ? ' w' : ''}">${escapeHtml(V.names[c])}${auto ? ' · 🎲 kept' : ''}</span>`;
      } else {
        const p = R.picks[c];
        el.className = 'pkb';
        el.innerHTML = `<span class="pkfan">${'<span class="pkc back sm"></span>'.repeat(5)}</span><span class="pkname${p ? ' ok' : ''}">${!p ? 'deciding…' : p === 'k' ? '✓ kept' : '✓ swapped ' + p.slice(1)}</span>`;
      }
      el.style.top = (top ? Math.max(4, avatarCentre(k).y - 40) : avatarCentre(k).y - 40) + 'px';   // level with the player's portrait
      if (left) el.style.left = (r.right + 12) + 'px'; else el.style.right = (window.innerWidth - r.left + 12) + 'px';
      document.body.appendChild(el);
      handSpot(el, k, r);
    });
  }
  // each player's hand pops out beside their own corner (over the sea), all at once
  function rpsBoardHands(V) {
    rpsBoardClear();
    Object.keys(V.picks).sort((a, b) => (a === myColor) - (b === myColor)).forEach((c) => {   // mine last: it steps round the others (handSpot)
      const k = cornerOf(c); if (!k) return;
      const r = k.el.getBoundingClientRect(), left = k.pos[1] === 'l';
      const won = V.winners.includes(c) || (!V.winners.length && !V.tooMany), auto = V.auto.includes(c);
      const el = document.createElement('div');
      el.className = 'rpsb' + (won ? ' won' : ' lost') + (auto ? ' auto' : '');
      el.innerHTML = `<span class="rpsbh">${RPS_HAND[V.picks[c]]}</span>${auto ? '<span class="rpsdice">🎲</span><span class="rpsbtag">random</span>' : ''}`;
      el.style.top = (avatarCentre(k).y - 36) + 'px';   // level with the player's own portrait
      if (left) el.style.left = (r.right + 12) + 'px'; else el.style.right = (window.innerWidth - r.left + 12) + 'px';
      document.body.appendChild(el);
      handSpot(el, k, r);
    });
  }
  function rpsCrown(color) {
    // placed once the corner's "goes first" glow has finished growing, right on top of the portrait
    setTimeout(() => {
      const k = cornerOf(color); if (!k || (rpsMode() !== 'win' && rpsMode() !== 'choose') || document.querySelector('.rpscrown')) return;
      const av = k.el.querySelector('.pava') || k.el, r = av.getBoundingClientRect(), el = document.createElement('div');
      el.className = 'rpscrown'; el.textContent = '👑';
      el.style.left = (r.left + r.width / 2) + 'px'; el.style.top = (r.top + 6) + 'px';
      document.body.appendChild(el);
    }, 550);
  }
  let rpsBanner = null;   // the banner's line while the showdown runs (null = "Deciding who starts…")
  function setRpsBanner(line) { if (rpsBanner !== line) { rpsBanner = line; renderBanner(); } }
  // draws whichever moment we're in; only rebuilds what changed (so taps on the card survive)
  function rpsBodySync() {   // v237: body.rpsup / .rpsstrip mirror the card (the CSS used body:has(#rpsroot...), costly on every DOM change)
    const r = $('rpsroot'), up = !!(r && !r.classList.contains('hidden'));
    document.body.classList.toggle('rpsup', up); document.body.classList.toggle('rpsstrip', up && r.classList.contains('strip'));
  }
  function syncRps(force) { syncRpsInner(force); rpsBodySync(); }
  function syncRpsInner(force) {
    const root = $('rpsroot'), mode = rpsMode();
    const hideCard = () => { if (root) root.classList.add('hidden'); };
    if (!document.body.classList.contains('ingame')) { hideCard(); return; }   // only once the board (and its rotate gate) is up
    if (mode === 'none' || mode === 'gone') {
      hideCard(); if (rpsLocal.key) { rpsBoardClear(); rpsLocal.key = null; rpsBanner = null; }
      if (mode === 'gone' && ui.spinning) { ui.spinning = false; afterAction(); render(); }   // the intro is over for this phone: setup can go on
      return;
    }
    const R = state.rps, now = Date.now(), gk = gameKey();
    let key = '';
    if (mode === 'pick' && R.kind === 'poker') {
      const left = Math.max(0, Math.ceil((R.deadline - now) / 1000));
      const inGame = !!myColor && R.alive.includes(myColor), done = inGame && R.picks[myColor];
      if (!(rpsLocal.key || '').startsWith('pk:' + R.round + ':') || rpsLocal.pkGame !== gk) { rpsLocal.sel = new Set(); rpsLocal.pkGame = gk; }   // a new deal: nothing held yet
      const sel = rpsLocal.sel;
      key = 'pk:' + R.round + ':' + (inGame ? R.hands[myColor].join('') : '') + ':' + [...sel].sort().join('') + ':' + (done || '') + ':' + rpsLocal.swapping + ':' + rpsLocal.legend + ':' + R.alive.map((c) => c + (R.picks[c] || '')).join(',');
      if (key !== rpsLocal.key || force) {
        if (rpsLocal.key && !rpsLocal.key.startsWith('pk:')) renderPanels();   // a new round: un-fade the corners
        pkBoard(R, null);
        if (inGame) {
          const hand = R.hands[myColor], nm = pkName(pkScore(hand));
          const cards = hand.map((c, i) => pkCardHTML(c, (sel.has(i) ? 'sel' : '') + (done ? ' locked' : ''), done ? '' : ` onclick="CATAN.pkToggle(${i})"`)).join('');
          const waiting = R.alive.filter((c) => !R.picks[c] && c !== myColor);
          const act = done ? `<div class="pkwait">${rpsLocal.swapping ? 'Dealing your new cards…' : `Locked in${waiting.length ? ` · waiting for ${escapeHtml(nameList(waiting))}…` : ''}`}</div>`
            : `<div class="pkbtns"><button class="btn pkgo" onclick="CATAN.pkSwap()"${rpsLocal.swapping ? ' disabled' : ''}>${sel.size === 5 ? 'Keep all 5' : `Draw ${5 - sel.size} new card${5 - sel.size > 1 ? 's' : ''}`}</button></div>`;
          const legend = rpsLocal.legend ? `<div class="pklegend">Best to worst: Straight flush · Four of a kind · Full house · Flush · Straight · Three of a kind · Two pair · Pair · High card</div>` : '';
          let el = root;
          if (!el) { el = document.createElement('div'); el.id = 'rpsroot'; document.body.appendChild(el); }
          el.classList.remove('strip');
          el.innerHTML = `<div class="rpscard pkcard"><div class="rpshead"><b>🃏 ${R.round > 1 ? 'Deal again' : 'Your hand'}</b><span class="pkhand">${escapeHtml(nm)}</span><button class="pkinfo" onclick="CATAN.pkLegend()" aria-label="Hand rankings">ⓘ</button><span class="rpstime" id="rps-t">0:${String(left).padStart(2, '0')}</span></div>`
            + `<div class="pkrow">${cards}</div>${legend}${act}${done ? '' : `<div class="rpsnote">Tap the cards you want to keep (HELD). Draw replaces the rest, once.</div>`}</div>`;
          el.classList.remove('hidden');
        } else hideCard();
        setRpsBanner(R.round > 1 ? `🃏 ${escapeHtml(nameList(R.alive))} deal again…` : '🃏 Poker for who starts · best hand wins');
      }
      const t = $('rps-t'); if (t) t.textContent = '0:' + String(left).padStart(2, '0');
      const ak = gk + ':' + R.round;
      if (R.alive.every((c) => R.picks[c])) { if (!rpsLocal.allIn[ak]) rpsLocal.allIn[ak] = now; if (now - rpsLocal.allIn[ak] > RPS_ALLIN_MS) rpsResolve(); }
      else delete rpsLocal.allIn[ak];
      if (now > R.deadline + 600) rpsResolve();
    } else if (mode === 'pick') {
      const left = Math.max(0, Math.ceil((R.deadline - now) / 1000));
      const inGame = !!myColor && R.alive.includes(myColor), mine = inGame ? R.picks[myColor] : null;
      key = 'pick:' + R.round + ':' + mine + ':' + R.alive.map((c) => c + (R.picks[c] ? 1 : 0)).join(',');
      if (key !== rpsLocal.key || force) {
        rpsBoardClear();
        if (rpsLocal.key && rpsLocal.key.startsWith('reveal')) renderPanels();   // un-fade the corners
        if (inGame) {
          const btns = `<div class="rpsbtns">${'rps'.split('').map((v) => `<button class="rpsbtn${mine === v ? ' on' : ''}" onclick="CATAN.rps('${v}')" aria-label="${{ r: 'Rock', p: 'Paper', s: 'Scissors' }[v]}">${RPS_HAND[v]}</button>`).join('')}</div>`;
          const chips = R.alive.map((c) => rpsChip(c, R.picks[c] ? 'picked' : 'deciding…', R.picks[c] ? 'ok' : '')).join('');
          let el = root;
          if (!el) { el = document.createElement('div'); el.id = 'rpsroot'; document.body.appendChild(el); }
          el.classList.remove('strip');
          el.innerHTML = `<div class="rpscard"><div class="rpshead"><b>Who starts?</b>${R.round > 1 ? `<span class="rpsround">Round <span class="rpsn">${R.round}</span></span>` : ''}<span class="rpstime" id="rps-t">0:${String(left).padStart(2, '0')}</span></div>${btns}`
            + `<div class="rpschips">${chips}</div><div class="rpsnote">Hidden until everyone's picked. You can change it until the last person picks.</div></div>`;
          el.classList.remove('hidden');
        } else hideCard();   // out (or watching): follow it on the board, the banner says who's still in
        setRpsBanner(R.round > 1 ? `✊ ${escapeHtml(nameList(R.alive))} play round ${R.round}…` : null);
      }
      const t = $('rps-t'); if (t) t.textContent = '0:' + String(left).padStart(2, '0');
      // everyone's picked -> reveal after a 1s beat (lets the last pick land everywhere); the clock is the backstop
      const ak = gk + ':' + R.round;
      if (R.alive.every((c) => R.picks[c])) { if (!rpsLocal.allIn[ak]) rpsLocal.allIn[ak] = now; if (now - rpsLocal.allIn[ak] > RPS_ALLIN_MS) rpsResolve(); }
      else delete rpsLocal.allIn[ak];
      if (now > R.deadline + 600) rpsResolve();
    } else if (mode === 'reveal') {
      const V = R.reveal;
      key = 'reveal:' + V.round;
      if (V.kind === 'poker') {
        if (key !== rpsLocal.key || force) {
          hideCard(); renderPanels(); pkBoard(R, V);
          const w = V.winners;
          setRpsBanner(V.tooMany ? `Too many dead heats. The game decides 🎲: ${escapeHtml(nameOf(w[0]))}`
            : w.length > 1 ? `🃏 Dead heat: ${escapeHtml(nameList(w))} · deal again`
            : `🃏 ${escapeHtml(nameOf(w[0]))} wins with ${escapeHtml(pkArticle(V.names[w[0]]))}`);
          if (rpsLocal.key !== key) playSound('trade', 0.7);
        }
        rpsLocal.key = key; return;
      }
      if (key !== rpsLocal.key || force) {
        hideCard();
        renderPanels();   // fade losers / glow winners
        rpsBoardHands(V);
        const shapes = [...new Set(Object.values(V.picks))];
        setRpsBanner(V.tooMany ? `Too many draws. The game decides 🎲: ${escapeHtml(nameOf(V.winners[0]))}`
          : !V.winners.length ? 'Draw! Again'
          : `${RPS_HAND[V.picks[V.winners[0]]]} beats ${RPS_HAND[shapes.find((x) => x !== V.picks[V.winners[0]])]} · ${escapeHtml(nameList(V.winners))} ${V.winners.length > 1 ? 'play on' : 'wins' + (V.auto.includes(V.winners[0]) ? ' (on a random pick 🎲)' : '')}`);
        if (rpsLocal.key !== key) {
          playSound('click', 0.6);
          if (myColor && V.auto.includes(myColor)) toast(`You didn't pick in time, so the game threw ${RPS_HAND[V.picks[myColor]]} for you`);
        }
      }
    } else if (mode === 'choose') {
      const w = R.winner, mine = myColor === w, n = state.players.length;
      const left = Math.max(0, Math.ceil((R.chooseDeadline - now) / 1000));
      key = 'choose:' + w + ':' + mine;
      if (key !== rpsLocal.key || force) {
        rpsBoardClear(); renderPanels(); rpsCrown(w);
        if (mine) {
          let el = root;
          if (!el) { el = document.createElement('div'); el.id = 'rpsroot'; document.body.appendChild(el); }
          el.innerHTML = `<div class="rpscard"><div class="rpshead"><b>👑 You won!<br>When do you go?</b><span class="rpstime" id="rps-t">0:${String(left).padStart(2, '0')}</span></div>`
            + `<div class="rpspos">${Array.from({ length: n }, (_, i) => i + 1).map((k) => `<button class="rpsposbtn" onclick="CATAN.rpsChoose(${k})"><b>${ORD[k - 1]}</b><span>${rpsPosHint(k, n)}</span></button>`).join('')}</div><div class="rpsnote">no pick in time: 1st</div></div>`;
          el.classList.add('strip');   // docked at the bottom, no dim: the winner reads the map while choosing
          el.classList.remove('hidden');
        } else hideCard();
        setRpsBanner(`👑 ${escapeHtml(nameOf(w))} won · choosing when to go…`);
      }
      const t = $('rps-t'); if (t) t.textContent = '0:' + String(left).padStart(2, '0');
      if (now > R.chooseDeadline + 600) {   // no choice in time -> 1st (any phone, once)
        const ck = gk + ':choose';
        if (!rpsLocal.resolving[ck] || now - rpsLocal.resolving[ck] > 4000) { rpsLocal.resolving[ck] = now; rpsUpdate(rpsChooseMut(1, true)); }
      }
    } else {   // win
      const w = R.winner, wk = w + ':' + gk;
      key = 'win:' + w;
      if (key !== rpsLocal.key || force) {
        rpsBoardClear(); renderPanels();
        rpsCrown(w);
        const first = state.order[0];
        // everyone gets the same reveal card: what the winner chose, and the turn order it makes
        let el = root;
        if (!el) { el = document.createElement('div'); el.id = 'rpsroot'; document.body.appendChild(el); }
        el.classList.remove('strip');
        const head = R.chooseAuto ? `👑 ${escapeHtml(nameOf(w))} didn't choose, so goes <span class="rpsn">1st</span>`
          : `👑 ${escapeHtml(nameOf(w))} chose to go <span class="rpsn">${ORD[(R.position || 1) - 1]}</span>`;
        const seats = state.order.map((c, i) => {
          const pl = state.players.find((p) => p.color === c);
          return `<div class="rpsseat${i === 0 ? ' first' : ''}"><span class="rpsnum">${i + 1}</span>`
            + `<img src="${seatAvatarSrc(pl, state.players.indexOf(pl))}" alt="" style="border-color:${PCOLOR[c]}" onerror="this.style.visibility='hidden'">`
            + `<b>${escapeHtml(nameOf(c))}${c === w ? ' 👑' : ''}</b><em>${i === 0 ? 'starts' : '&nbsp;'}</em></div>`;
        }).join('<span class="rpsarr">→</span>');
        el.innerHTML = `<div class="rpscard rpsfinal"><div class="rpswinner">${head}</div><div class="rpslineup">${seats}</div></div>`;
        el.classList.remove('hidden');
        setRpsBanner(R.chooseAuto ? `👑 ${escapeHtml(nameOf(w))} didn't choose, so goes 1st`
          : `👑 ${escapeHtml(nameOf(w))} chose to go ${ORD[(R.position || 1) - 1]}${first !== w ? ` · ${escapeHtml(nameOf(first))} starts` : ''}`);
      }
      if (!rpsLocal.winShown[wk]) {
        rpsLocal.winShown[wk] = now;
        playSound(FIRST_SND, 0.7);
        setTimeout(() => {
          rpsLocal.winShown[wk] = 'gone'; rpsBoardClear(); rpsBanner = null; rpsLocal.key = null;
          ui.spinning = false; afterAction(); render();   // setup begins at the winner's corner
        }, RPS_WIN_MS);
      }
    }
    rpsLocal.key = key;
  }
  setInterval(() => { if (rpsActive()) syncRps(); }, 250);
  // ---- GG: say "good game" when it's over. Who said it lives in the finished game (state.gg), so
  //      anyone opening the results later still sees it; each new GG floats up from that portrait.
  const ggSeen = {};   // gameKey -> colours whose GG has already been animated here
  function ggHTML() {
    if (!online || !state || state.phase !== 'ended') return '';
    const gg = state.gg || [];
    const btn = myColor && !gg.includes(myColor) ? `<button class="btn ggbtn" onclick="CATAN.gg()">🤝 GG</button>` : '';
    return btn + (gg.length ? `<div class="ggwho">🤝 GG from ${escapeHtml(nameList(gg))}</div>` : '');
  }
  function refreshGG() {
    if (!state || state.phase !== 'ended' || ARCHIVE) return;
    const el = $('ggrow'); if (el) el.innerHTML = ggHTML();
    podRefresh();
    const k = gameKey(), seen = (ggSeen[k] = ggSeen[k] || new Set());
    (state.gg || []).forEach((c) => { if (!seen.has(c)) { seen.add(c); emojiBurst(c, 'GG', 3, 0); playSound('click', 0.4); } });
  }
  function sayGG() {
    if (!online || !myColor || !state || state.phase !== 'ended' || (state.gg || []).includes(myColor)) return;
    const me = myColor;
    const mut = (s) => { if (s.phase !== 'ended') return false; s.gg = s.gg || []; if (s.gg.includes(me)) return false; s.gg.push(me); };
    const s2 = JSON.parse(JSON.stringify(state)); if (mut(s2) === false) return;
    state.gg = s2.gg; refreshGG();
    svUpdate(mut);
  }
  // ---- rematch by unanimous vote ---------------------------------------------------------------
  // Lives in the finished game's state: state.rm = { id, by, votes: {color: 'y'}, no?: color, lapsed?: bool }
  // and state.left = [colors who walked away]. Anyone left -> no rematch. Every seat must say yes;
  // one "not this time" (or the asker's Cancel: no = asker + cancel) or RM_MS without everyone ends it. All in -> a clear 5·4·3·2·1, then go.
  const RM_MS = 60000, rmSeen = {}, rmStarted = {};   // v-NEXT: 60 s to answer (was 30)
  let victoryShownFor = null, victoryFinal = false, cupQvDrawn = null, quittingNow = false;
  function gameKey() { return state && state.board ? state.board.hexes.map((h) => (h.terrain || '?')[0] + (h.token || '')).join('') + state.players.map((p) => p.color).join('') : ''; }
  function nameList(cs) { const ns = cs.map(nameOf); return ns.length < 2 ? (ns[0] || '') : ns.slice(0, -1).join(', ') + ' & ' + ns[ns.length - 1]; }
  function rmPending(rm) { return !!rm && !rm.no && !rm.lapsed; }
  // ---- quick tournament ("cup"): a series of games at one table, points for every finish -------
  // Lives on the game state (state.cup) and rides from game to game through the rematch write.
  //   cup = { name, games, n (this game's number), host (playerId), hist: [past games], stop }
  //   each past game = { place: {color: 1..n}, vp: {color: VP}, robbed: {color: times robbed} }
  // Between games everyone readies up (the rematch vote, never lapsing); the next game waits for all.
  const CUP_PTS = { 2: [3, 0], 3: [3, 1, 0], 4: [3, 2, 1, 0], 5: [3, 2, 1, 0, 0], 6: [3, 2, 1, 0, 0, 0] };
  const CUP_NAMES = ['Yalla Classic', 'Khalesna Cup', 'Habibi Open', 'Shu Hal 7azz Trophy', 'Ma32oul?! Masters', 'Wleeee Invitational',
    'Fayyish Finals', 'Tfeh Trophy', 'Ya Haram Open', 'Hek Sarit? Cup', 'Slakh Series', 'Khroti Classic', 'Yalla Yalla Open', 'Habibi Masters', 'Khalesna Classic'];
  function pickCupName(avoid) {
    let recent = []; try { recent = JSON.parse(localStorage.getItem('catanCupRecent') || '[]'); } catch (_) { }
    const pool = CUP_NAMES.filter((n) => n !== avoid && !recent.includes(n));
    const name = (pool.length ? pool : CUP_NAMES)[(Math.random() * (pool.length || CUP_NAMES.length)) | 0];
    try { localStorage.setItem('catanCupRecent', JSON.stringify([name].concat(recent).slice(0, 6))); } catch (_) { }
    return name;
  }
  // the name to show: the cup's own name (old "Kay's Cup" style names read as "3-game tourney")
  function cupTitle(k, games) {
    const name = k && typeof k === 'object' ? k.name : k, g = k && typeof k === 'object' ? k.games : games;
    return !name || /'s Cup$/.test(name) ? `${g || 3}-game tourney` : name;
  }
  // a name already used by a past cup gets the next number: "Yalla Classic", "Yalla Classic #2", "#3"…
  function uniqueCupName(name) {
    const base = String(name).replace(/ #\d+$/, '').trim();
    const esc = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), re = new RegExp('^' + esc + '(?: #(\\d+))?$', 'i');
    let max = 0;
    STATS.cups().forEach((c) => { const m = String(c.name || '').match(re); if (m) max = Math.max(max, m[1] ? +m[1] : 1); });
    return max ? base + ' #' + (max + 1) : base;
  }
  function cupWhen(at) { if (!at) return ''; const d = new Date(at); return MONTH_ABBR[d.getMonth()] + ' ' + d.getDate(); }
  function cupSub(k) { return `${k.games}-game tourney${k.at ? ' · ' + cupWhen(k.at) : ''}`; }
  // finishing order: the actual winner is ALWAYS 1st (a surrender winner may not lead on VP), a
  // mid-game quitter always last, everyone else by VP
  function finishOrder(s) {
    const win = s.winner, quitter = s.quitBy || null;
    return s.players.map((p) => ({ p, vp: C.victoryPoints(s, p.color, true) }))
      .sort((a, b) => {
        const aq = a.p.color === quitter, bq = b.p.color === quitter;
        if (aq !== bq) return aq ? 1 : -1;
        const aw = a.p.color === win, bw = b.p.color === win;
        if (aw !== bw) return aw ? -1 : 1;
        return b.vp - a.vp;
      });
  }
  function cupRecord(s) {
    const g = { place: {}, vp: {}, robbed: {} };
    finishOrder(s).forEach(({ p, vp }, i) => { g.place[p.color] = i + 1; g.vp[p.color] = vp; g.robbed[p.color] = robbedCount(p.color, s); });
    return g;
  }
  function cupFinal(s) { return !!(s && s.cup && s.phase === 'ended' && (s.cup.stop || s.cup.n >= s.cup.games)); }
  function cupBetween(s) { return !!(s && s.cup && s.phase === 'ended' && !cupFinal(s)); }
  function cupHist(s) {
    const uncounted = s.quitBy && s.qv && !(s.qv.done && s.qv.count);   // a quit game counts only once the table says so
    return (s.cup.hist || []).concat(s.phase === 'ended' && s.winner && !uncounted ? [cupRecord(s)] : []);
  }
  // the standings: cup points, then games won, then total VP across the cup
  function cupTable(s) {
    const H = cupHist(s), pts = CUP_PTS[s.players.length] || CUP_PTS[4];
    return s.players.map((p) => {
      const c = p.color, places = H.map((g) => g.place[c] || 0);
      return { p, places, pts: places.reduce((a, pl) => a + (pl ? pts[pl - 1] || 0 : 0), 0), wins: places.filter((x) => x === 1).length,
        vp: H.reduce((a, g) => a + (g.vp[c] || 0), 0), robbed: H.reduce((a, g) => a + (g.robbed[c] || 0), 0) };
    }).sort((a, b) => b.pts - a.pts || b.wins - a.wins || b.vp - a.vp);
  }
  const MEDAL = ['🥇', '🥈', '🥉'];
  function placeIc(pl) { return pl ? (MEDAL[pl - 1] || ORD[pl - 1]) : '–'; }
  function cupGain(s, color) { const pl = cupRecord(s).place[color]; const v = (CUP_PTS[s.players.length] || CUP_PTS[4])[pl - 1] || 0; return v ? '+' + v : ''; }
  // the standings card on the game-over screen: between games (this game's finish + running total) or final (every game)
  function cupStandingsHTML() {
    const s = state, k = s.cup, T = cupTable(s), fin = cupFinal(s);
    const head = fin ? `<div class="cuprow cuphd"><span></span><span>${escapeHtml(cupTitle(k))}</span>${T[0].places.map((_, i) => `<span class="cupc">G${i + 1}</span>`).join('')}<span class="cupc">Pts</span></div>`
      : `<div class="cuprow cuphd"><span></span><span>${escapeHtml(cupTitle(k))} · after game <span class="rpsn">${k.n}</span> of <span class="rpsn">${k.games}</span></span><span class="cupc">This game</span><span class="cupc">Pts</span></div>`;
    const cols = fin ? `22px minmax(0,1fr) ${T[0].places.map(() => '34px').join(' ')} 44px` : '22px minmax(0,1fr) 92px 44px';
    const rows = T.map((r, i) => `<div class="cuprow${i === 0 ? ' lead' : ''}" style="grid-template-columns:${cols}"><span class="cuprk">${i + 1}</span>`
      + `<span class="nm"><span class="dot" style="background:${PCOLOR[r.p.color]}"></span>${escapeHtml(r.p.name)}${fin && i === 0 ? ' 👑' : ''}</span>`
      + (fin ? r.places.map((pl) => `<span class="cupc">${placeIc(pl)}</span>`).join('')
        : `<span class="cupc">${placeIc(r.places[r.places.length - 1])} <b class="cupgain">${cupGain(s, r.p.color)}</b></span>`)
      + `<span class="cupc cuppts">${r.pts}</span></div>`).join('');
    const tie = fin && T.length > 1 && T[0].pts === T[1].pts
      ? `<div class="cupnote">${escapeHtml(T[0].p.name)} and ${escapeHtml(T[1].p.name)} tied on ${T[0].pts}. ${T[0].wins !== T[1].wins ? 'Most games won' : 'Most points scored'} breaks it.</div>` : '';
    return `<div class="cupbox">${head.replace('class="cuprow cuphd"', `class="cuprow cuphd" style="grid-template-columns:${cols}"`)}${rows}${tie}</div>`;
  }
  // cup-long awards on the champion screen
  function cupAwardsHTML() {
    const T = cupTable(state), out = [];
    const rob = T.slice().sort((a, b) => b.robbed - a.robbed)[0];
    if (rob && rob.robbed) out.push(`<span class="cupaw"><b>${robberImg('cupawimg')} Robber magnet</b> · ${escapeHtml(rob.p.name)}, robbed ${rob.robbed}× in the cup</span>`);
    const vp = T.slice().sort((a, b) => b.vp - a.vp)[0];
    if (vp) out.push(`<span class="cupaw"><b>⭐ Most points scored</b> · ${escapeHtml(vp.p.name)}, ${vp.vp} VP</span>`);
    return out.length ? `<div class="cupaws">${out.join('')}</div>` : '';
  }
  // between games: readying up lives in the pinned bar; the card keeps the host's way out
  function cupReadyHTML() {
    const k = state.cup;
    const hostHere = state.players.some((p) => gameSeatId(p.color) === k.host && (isPlayerOnline(p.color) || !!LOBBY.presence[k.host]));   // away (asleep) still counts
    const canStop = AUTH.me && (AUTH.me.id === k.host || !hostHere);   // the host can end it; anyone can if the host has gone
    return canStop ? `<button class="linkbtn" onclick="CATAN.cupStop()">End the cup now</button>` : '';
  }
  function gameSeatId(color) { const s = (gameSeats || []).find((x) => x && x.color === color); return (s && s.playerId) || null; }
  function rmAllIn(rm) { return rmPending(rm) && state.players.every((p) => rm.votes && rm.votes[p.color] === 'y'); }
  function rematchPanelHTML() {
    if (!online || !myColor || !state || state.phase !== 'ended') return '';
    if (cupBetween(state)) return cupReadyHTML();
    if (qvOpen(state)) return '';   // first the table decides whether the quit game counts
    const left = state.left || [];
    if (left.length) return `<div class="rmleft">🚪 ${escapeHtml(nameList(left))} ${left.length > 1 ? 'have' : 'has'} left. A rematch isn't possible.</div>`;
    const rm = state.rm;
    if (!rmPending(rm)) {
      const note = rm && rm.no ? `<div class="rmnote">${rm.cancel ? `${escapeHtml(nameOf(rm.no))} cancelled the rematch` : `✗ ${escapeHtml(nameOf(rm.no))}: not this time`}</div>`
        : rm && rm.lapsed ? `<div class="rmnote">The rematch lapsed. Not everyone answered.</div>` : '';
      return note + `<button class="btn full" style="margin-bottom:9px" onclick="CATAN.rmPropose()">🔁 ${state.cup ? 'Rematch the cup' : 'Rematch'}? Ask the table</button>`;
    }
    if (!rmSeen[rm.id]) rmSeen[rm.id] = Date.now();
    return `<div class="rmnote">🔁 Rematch asked. Answer in the bar at the top ↑</div>`;
  }
  // ---- the pinned rematch bar: slides down over the results AND the board, so nobody misses a vote ----
  const rmChimed = {}, rmEndSeen = {};
  function rmChips(rm) {
    return state.players.map((p) => {
      const yes = !!(rm && rm.votes && rm.votes[p.color] === 'y'), off = !yes && !isPlayerOnline(p.color);
      return `<span class="rmbchip${yes ? ' y' : ''}"><span class="dot" style="background:${PCOLOR[p.color]}"></span>${escapeHtml(p.name)} ${yes ? '✓' : off ? '💤' : '…'}</span>`;
    }).join('');
  }
  // returns { cls, html } for the bar, or null when there's nothing to ask
  const qvShown = {};
  function rmBarModel() {
    if (online && myColor && state && (state.phase === 'play' || state.phase === 'setup')) {   // someone's been gone a while: offer to end it
      const away = absentColors(); if (!away.length) return null;
      const mins = Math.floor((Date.now() - Math.min(...away.map((c) => offSince[c]))) / 60000);
      return { cls: '', html: `<div class="rmbt"><div class="rmbh">💤 ${escapeHtml(nameList(away))} ${away.length > 1 ? 'have' : 'has'} been offline for ${mins} min</div>`
        + `<div class="rmbsub">End the game? It won't go in the stats.</div></div>`
        + `<button class="btn rmbyes" onclick="CATAN.endAbsent()">End the game</button>` };
    }
    if (!online || !myColor || !state || state.phase !== 'ended') return null;
    if (state.quitBy && state.qv) {   // after a quit: the "does it count?" vote
      const v = state.qv, voters = qvVoters(state), wn = escapeHtml(nameOf(state.winner));
      const pts = C.victoryPoints(state, state.winner, true), tgt = state.targetPoints || 10;
      const chips = voters.map((c) => { const a = v.votes[c], off = !a && !isPlayerOnline(c);
        return `<span class="rmbchip${a === 'y' ? ' y' : a === 'n' ? ' n' : ''}"><span class="dot" style="background:${PCOLOR[c]}"></span>${escapeHtml(nameOf(c))} ${a === 'y' ? '✓' : a === 'n' ? '✗' : off ? '💤' : '…'}</span>`; }).join('');
      if (v.done) {   // the outcome, briefly, then the normal rematch bar can take over
        const t0 = qvShown[NET.code + ':' + v.deadline] || (qvShown[NET.code + ':' + v.deadline] = Date.now());
        if (Date.now() - t0 < 6000) return { cls: v.count ? 'go' : 'no', html: `<div class="rmbt"><div class="rmbh">${v.count ? `✓ Counted: ${wn}'s win` : '✗ Not counted'}</div><div class="rmbsub">${v.count ? 'It goes in the stats.' : "This game won't appear in the stats."}${v.auto ? ' Not everyone voted in time.' : ''}</div></div>` };
      } else {
        const mine = v.votes[myColor];
        return { cls: '', qtimer: v.deadline, html: `<div class="rmbt"><div class="rmbh"><span>🚪 ${escapeHtml(nameOf(state.quitBy))} ${state.quitAbsent ? 'went offline' : 'quit'} · Count it as <b>${wn}</b>'s win (${pts} of ${tgt})?</span><span class="rmbtm" id="rmbsecs"></span></div>`
          + `<div class="rmbsub">Everyone must agree. One "no" and the game doesn't count.</div><div class="rmbchips">${chips}</div></div>`
          + (mine ? `<div class="rmbwait">⏳ Waiting for the others…</div>`
            : `<button class="btn rmbyes" onclick="CATAN.qvVote(1)">✓ Count it</button><button class="btn wood rmbno" onclick="CATAN.qvVote(0)">Don't count</button>`) };
      }
      if (!v.done) return null;
    }
    const rm = state.rm, pend = rmPending(rm), P = state.players;
    const waitFor = () => nameList(P.filter((p) => !(rm.votes && rm.votes[p.color] === 'y')).map((p) => p.color));
    if (cupBetween(state)) {   // a cup: ready up for the next game (no timer, no "no")
      const k = state.cup, next = k.n + 1, mine = pend && rm.votes[myColor] === 'y';
      if (pend && rmAllIn(rm)) return { cls: 'go', html: `<div class="rmbt"><div class="rmbh">🏆 Everyone's ready! Game ${next} starting…</div><div class="rmbchips">${rmChips(rm)}</div></div>` };
      return { cls: '', html: `<div class="rmbt"><div class="rmbh">🏆 ${escapeHtml(cupTitle(k))} · <b>game ${next} of ${k.games}</b></div><div class="rmbchips">${rmChips(pend ? rm : null)}</div></div>`
        + (mine ? `<div class="rmbwait">⏳ Waiting for ${escapeHtml(waitFor())}…</div>` : `<button class="btn rmbyes" onclick="CATAN.${pend ? "rmVote('y')" : 'rmPropose()'}">✓ Ready for game ${next}</button>`) };
    }
    if (!rm || (state.left || []).length) return null;
    if (!pend) {   // said no / ran out: say so for a few seconds, then slide away
      const t0 = rmEndSeen[rm.id] || (rmEndSeen[rm.id] = Date.now());
      if (Date.now() - t0 > 4000) return null;
      return { cls: 'no', html: `<div class="rmbt"><div class="rmbh">${rm.cancel ? `<b>${escapeHtml(nameOf(rm.no))}</b> cancelled the rematch` : rm.no ? `✗ <b>${escapeHtml(nameOf(rm.no))}</b>: not this time` : 'Not everyone answered'}</div><div class="rmbsub">No rematch.</div></div>` };
    }
    if (rmAllIn(rm)) return { cls: 'go', html: `<div class="rmbt"><div class="rmbh">🔁 Everyone's in! Rematch starting…</div><div class="rmbchips">${rmChips(rm)}</div></div>` };
    const mine = rm.votes[myColor] === 'y';
    const head = mine ? `🔁 Rematch · you're in` : `🔁 <b>${escapeHtml(nameOf(rm.by))}</b> wants ${state.cup ? 'to rematch the cup' : 'a rematch'}`;
    return { cls: '', timer: true, html: `<div class="rmbt"><div class="rmbh">${head}<span class="rmbtm" id="rmbsecs"></span></div><div class="rmbchips">${rmChips(rm)}</div></div>`
      + (mine ? `<div class="rmbwait">⏳ Waiting for ${escapeHtml(waitFor())}…</div>` + (rm.by === myColor ? `<button class="btn wood rmbno" onclick="CATAN.rmCancel()">Cancel</button>` : '')
        : `<button class="btn rmbyes" onclick="CATAN.rmVote('y')">✓ I'm in</button><button class="btn wood rmbno" onclick="CATAN.rmVote('n')">Not this time</button>`) };
  }
  // draw it (only rewritten when its content changes, so a tap never lands on a vanishing button)
  function syncRmBar() {
    rmChime();
    const onPod = podOn() && state && state.phase === 'ended' && !cupBetween(state) && !qvOpen(state);   // the podium shows the vote itself
    const m = onPod ? null : rmBarModel(); let el = $('rmbar');
    if (!m) { if (el) el.classList.remove('show'); return; }
    if (!el) { el = document.createElement('div'); el.id = 'rmbar'; document.body.appendChild(el); }
    const k = m.cls + '|' + m.html;
    if (el._k !== k) { el._k = k; el.innerHTML = m.html; }
    el.className = 'show' + (m.cls ? ' ' + m.cls : '');
    const t = $('rmbsecs'), rm = state.rm;
    if (t && m.timer && rm) { if (!rmSeen[rm.id]) rmSeen[rm.id] = Date.now(); t.textContent = podTm(RM_MS - (Date.now() - rmSeen[rm.id])); }
    if (t && m.qtimer) { const left = Math.max(0, m.qtimer - Date.now()); t.textContent = Math.floor(left / 60000) + ':' + String(Math.floor((left % 60000) / 1000)).padStart(2, '0'); }
  }
  function rmChime() {
    if (!state || !myColor) return; const rm = state.rm;   // watchers don't vote
    // a quit vote just opened and I haven't voted -> chime + buzz, once
    if (qvOpen(state) && !state.qv.votes[myColor] && !rmChimed['qv' + state.qv.deadline]) {
      rmChimed['qv' + state.qv.deadline] = true; playSound('trade', 0.8);
      try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch (_) { }
    }
    // somebody else just asked and I haven't answered -> chime + buzz, once per question
    if (rm && rmPending(rm) && !(state.left || []).length && rm.by !== myColor && !(rm.votes[myColor] === 'y') && !rmChimed[rm.id]) {
      rmChimed[rm.id] = true; playSound('trade', 0.8);
      try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch (_) { }
    }
  }
  // re-render just the panel (never the whole victory card: no fanfare, no scroll jump)
  function refreshRematch() {
    if (!state || state.phase !== 'ended') return;
    if (state.cup && cupFinal(state) !== victoryFinal && !endView) { showVictory(); return; }   // the cup was just ended -> the champion screen
    if (state.cup && state.quitBy && state.qv && state.qv.done && cupQvDrawn !== gameKey() + ':' + state.qv.deadline && !$('vtitle') && document.querySelector('#overlay .winwrap') && !endView) {
      cupQvDrawn = gameKey() + ':' + state.qv.deadline; showVictory(true); return;   // the vote settled: standings + champion change with it
    }
    refreshGG();
    const rm = state.rm;
    const el = $('rmpanel'); if (el) el.innerHTML = rematchPanelHTML();
    const qn = $('quitnote'); if (qn) qn.outerHTML = quitNoteHTML();
    const vt = $('vtitle'); if (vt && state.quitBy) vt.innerHTML = victoryTitle();
    syncRmBar();   // the vote itself: pinned at the top, over the board (on the podium: the strip and the faces)
    podRefresh();
    if (rmAllIn(rm) && !rmStarted[rm.id]) {
      rmStarted[rm.id] = true;
      setTimeout(() => { if (state && state.phase === 'ended') { if (PRACTICE.on) showCountdown(() => { if (PRACTICE.on && state && state.phase === 'ended') practiceStart(false); }, 5, 'Rematch in'); else LOBBY.rematch(true); } }, 700);   // every phone tries; the version guard lets one win
    }
  }
  // write to the finished game: local echo now, shared via the version-guarded update
  function rmWrite(mut) {
    const s2 = JSON.parse(JSON.stringify(state));
    if (mut(s2) === false) return;
    state.rm = s2.rm; state.left = s2.left; state.gg = s2.gg; if (s2.cup) state.cup = s2.cup; refreshRematch();
    svUpdate(mut);
  }
  function rmPropose() {
    if (!online || !myColor || !state || state.phase !== 'ended') return;
    const id = Math.random().toString(36).slice(2, 8), me = myColor;
    rmWrite((s) => { if (s.phase !== 'ended' || (s.left && s.left.length && !cupBetween(s)) || rmPending(s.rm)) return false; s.rm = { id, by: me, votes: { [me]: 'y' } }; });
  }
  function rmCancel() {   // whoever asked can take it back (shows as their "no", so older builds understand it too)
    const rm = state && state.rm; if (!rmPending(rm) || rm.by !== myColor) return;
    const id = rm.id, me = myColor;
    rmWrite((s) => { if (!s.rm || s.rm.id !== id || !rmPending(s.rm) || rmAllIn(s.rm)) return false; s.rm.no = me; s.rm.cancel = true; });
  }
  function rmVote(v) {
    const rm = state && state.rm; if (!rmPending(rm) || !myColor) return;
    const id = rm.id, me = myColor;
    rmWrite((s) => { if (!s.rm || s.rm.id !== id || !rmPending(s.rm)) return false; if (v === 'y') s.rm.votes[me] = 'y'; else s.rm.no = me; });
  }
  // walking away from a finished game is recorded, so the table knows a rematch can't happen
  function markLeft(color) {
    if (!color || !state || state.phase !== 'ended' || cupBetween(state)) return;   // a cup waits for whoever stepped away
    const mut = (s) => {
      if (s.phase !== 'ended') return false;
      s.left = s.left || []; if (!s.left.includes(color)) s.left.push(color);
      if (qvOpen(s)) qvSettle(s, Date.now() > s.qv.deadline);   // I was a voter: without me it may now be settled
    };
    // if my leaving settles a quit vote that counts, write the result now (this phone won't be around after)
    const s2 = JSON.parse(JSON.stringify(state));
    if (mut(s2) !== false && state.qv && !state.qv.done && s2.qv && s2.qv.done && s2.qv.count) { state.qv = s2.qv; recordResult(); }
    svUpdate(mut);
  }
  // the 30s clock: keep the countdown ticking, and let any phone call time on an unanswered proposal
  setInterval(() => {
    if (state && online && (state.phase === 'play' || state.phase === 'setup') && !ARCHIVE) { syncRmBar(); return; }   // the offline bar ("End the game") lives in play/setup
    if (!state || state.phase !== 'ended' || !online) { const b = $('rmbar'); if (b) b.classList.remove('show'); return; }
    if (qvOpen(state) && Date.now() > state.qv.deadline + 1000) {   // nobody settled it in 5 min -> the near-win rule decides
      if (!rpsLocal.resolving['qv' + state.qv.deadline] || Date.now() - rpsLocal.resolving['qv' + state.qv.deadline] > 4000) {
        rpsLocal.resolving['qv' + state.qv.deadline] = Date.now();
        svUpdate((s) => { if (!qvOpen(s)) return false; qvSettle(s, true); });
      }
    }
    syncRmBar(); podRefresh(); practiceRmTick();
    const rm = state.rm; if (!rmPending(rm) || rmAllIn(rm) || cupBetween(state)) return;   // the cup's ready-up never lapses
    if (!rmSeen[rm.id]) rmSeen[rm.id] = Date.now();
    if (Date.now() - rmSeen[rm.id] > RM_MS) { const id = rm.id; rmWrite((s) => { if (!s.rm || s.rm.id !== id || !rmPending(s.rm) || rmAllIn(s.rm)) return false; s.rm.lapsed = true; }); return; }
    const el = $('rmpanel'); if (el) el.innerHTML = rematchPanelHTML();
  }, 1000);
  // ---- narrator: the game itself comments when something is worth a remark ----------------------
  // Built from shared state (rolls, tallies, public VP), so every phone says roughly the same thing.
  // At most one line every NARR_GAP_ROLLS rolls (a near-win call skips the wait), each said once.
  const NARR_GAP_ROLLS = 3;
  let narrLastRoll = -99, narrated = new Set(), narrGame = null;
  function narrate(a, s) {
    if (!a || !s || s.phase !== 'play' || !s.players) return;
    const gid = s.board.hexes.map((h) => h.terrain[0] + (h.token || '')).join('');   // a new board = a new game -> fresh memory
    if (gid !== narrGame) { narrGame = gid; narrLastRoll = -99; narrated = new Set(); }
    const rolls = s.rolls || [], n = rolls.length, lines = [];   // [priority, key, text]
    s.players.forEach((p) => {   // public VP only: hidden VP cards stay hidden
      if (C.victoryPoints(s, p.color, false) === (s.targetPoints || 10) - 1) lines.push([3, 'near:' + p.color, `${p.name} is one point away`]);
    });
    const T = s.tally || {};
    s.players.forEach((p) => {
      const rc = robbedCount(p.color, s), step = rc >= 5 ? 5 : rc >= 3 ? 3 : 0;
      if (step) lines.push([2, 'rob:' + p.color + ':' + step, `${p.name} has been robbed ${rc} times`]);
    });
    if (n > ((a.rolls || []).length)) {   // a roll just happened
      const last = rolls[n - 1];
      if (last === 7 && rolls[n - 2] === 7) lines.push([2, '77:' + n, 'Back-to-back 7s']);
      if (last !== 7 && rolls.slice(-4).filter((x) => x === last).length >= 3) lines.push([1, 'hot:' + n, `${last} keeps coming up: 3 of the last 4 rolls`]);
      [[6, 15], [8, 15], [5, 18], [9, 18]].forEach(([num, th]) => {
        let k = 0; for (let i = n - 1; i >= 0 && rolls[i] !== num; i--) k++;
        if (k === th) lines.push([1, 'dry:' + num + ':' + n, `No ${num} for ${th} rolls`]);
      });
    }
    const pick = lines.filter((l) => !narrated.has(l[1])).sort((x, y) => y[0] - x[0])[0];
    if (!pick || (pick[0] < 3 && n - narrLastRoll < NARR_GAP_ROLLS)) return;
    narrated.add(pick[1]); narrLastRoll = n;
    announce('🎙️ ' + pick[2]);
  }
  // ---- express yourself: emoji tray, bursts, reactable moments, suggested chips ----------------
  // Emoji ride the messages table as type 'emoji': body = emoji, dur = taps in this chunk, and
  // url = 'r:<run id>|t:<tap offsets>|m:<moment key>' (m last: a v135 client then just skips the pill).
  // A run of taps streams out in ~0.5s chunks; each carries its taps' ms offsets from the run's first
  // tap, so other screens replay your real rhythm with the counter climbing, even if chunks clump.
  // three rows of nine: faces; reactions, gestures + projectiles; then ❤️ 🥕 🐇 and the five resources (⋯ "more" ends it)
  const EMO_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 14.5c1 1.4 2.4 2 4 2s3-.6 4-2"/><circle cx="9" cy="10" r=".7" fill="currentColor"/><circle cx="15" cy="10" r=".7" fill="currentColor"/></svg>';
  const WAVE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2"/></svg>';
  const CHAT_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 4C7 4 3 7.2 3 11.2c0 2.1 1.1 4 2.9 5.3L5.2 20l3.9-2c.9.2 1.9.3 2.9.3 5 0 9-3.2 9-7.1S17 4 12 4z"/></svg>';   // outline, like 😀 and 🎤
  // the chat tray's emojis (v213: Karim's set and order, most-used first). A player who edits theirs gets SETTINGS.emojis (the same space-separated string, synced with their other settings); otherwise this default.
  const EMOJI_DEFAULT = '😡 🖕 🤮 😂 💪 🍅 🥚 🥕 💩 🍌 🐰 🐒 🐭 🐥 👀 👍 👎 😜 ❤️ 💔 😮 😩 🤦 🤷 😭 🤑 😒 😴 🥱 😘 🫣 🐑 👏 💯 🔥 🤝 🙏 🍻 🧿 🤡 🌾 🐍 🪵 🪨 🧱 🇱🇧 🇸🇦 🇦🇪 🇮🇪 🇬🇷 🇳🇱 🍆';
  function trayEmojis() { const v = SETTINGS.emojis; return (typeof v === 'string' && v.trim() ? v : EMOJI_DEFAULT).split(' ').filter((e) => e && e !== '|'); }
  const EMO_CHUNK_MS = 500, EMO_IDLE_MS = 700, EMO_MAX = 40, MOMENT_LIVE_MS = 8000, CHIP_MS = 4000, CHIP_GAP_MS = 10000;
  let emoRun = null, emoFlushT = null, emoIdleT = null, trayT = null, chipT = null, lastChipAt = 0, pillT = null;
  const emoPlay = {};   // incoming runs: run id -> { at: local time of its first tap, last: latest scheduled tap, n }
  const moments = {};   // key -> { text, at, counts: { emoji: n } }; key is shared by every client (log index)
  let liveMoment = null;
  function myCorner() {
    if (state && online && !myColor && AUTH.me) { const w = document.querySelector('#watchrail .wseat.mine'); return w ? { el: w, pos: 'wl' } : null; }
    if (!state || !myColor) return null;
    const i = state.players.findIndex((p) => p.color === myColor);
    return i < 0 ? null : { el: $('p-' + seatKey(i)), pos: seatKey(i) };
  }
  function cornerOf(color) {
    if (isWKey(color)) { const w = document.querySelector('#watchrail .wseat[data-w="' + CSS.escape(color.slice(2)) + '"] .wpic'); if (!w) return null; const q = w.getBoundingClientRect(); return { el: w, pos: q.left + q.width / 2 > window.innerWidth / 2 ? 'wr' : 'wl' }; }
    const i = state ? state.players.findIndex((p) => p.color === color) : -1;
    const el = i < 0 ? null : $('p-' + seatKey(i));
    return (el && el.style.display !== 'none') ? { el, pos: seatSide(seatKey(i)), seat: seatKey(i) } : null;   // pos: the corner it belongs to
  }
  function avatarCentre(corner) {
    const av = corner.el.querySelector('.pavawrap') || corner.el.querySelector('.pava') || corner.el;
    const r = av.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  // n emoji float out of a player's portrait toward the board, plus a "×n" combo tag
  function emojiBurst(color, emoji, n, combo) {
    const pt = podOn() && document.querySelector('#overlay .pod [data-pc="' + color + '"]');
    const c = pt ? { el: pt, pos: 'bl' } : cornerOf(color); if (!c) return;   // on the podium: from their face
    const o = avatarCentre(c), top = c.pos[0] === 't', left = c.pos[1] === 'l';
    const k = Math.min(n, 12);
    for (let i = 0; i < k; i++) {
      const e = document.createElement('span');
      e.className = 'emofloat'; e.textContent = emoji;
      e.style.left = o.x + 'px'; e.style.top = o.y + 'px';
      e.style.setProperty('--dx', ((left ? 1 : -1) * (20 + Math.random() * 70)).toFixed(0) + 'px');
      e.style.setProperty('--dy', ((top ? 1 : -1) * (90 + Math.random() * 70)).toFixed(0) + 'px');
      e.style.setProperty('--rot', (Math.random() * 40 - 20).toFixed(0) + 'deg');
      e.style.animationDelay = (i * 0.09).toFixed(2) + 's';
      document.body.appendChild(e);
      setTimeout(() => e.remove(), 1900 + i * 90);
    }
    if (combo > 1) comboTag(color, emoji + ' ×' + combo);
  }
  function comboTag(color, label) {
    const pt = podOn() && document.querySelector('#overlay .pod [data-pc="' + color + '"]');
    const c = pt ? { el: pt, pos: 'bl' } : cornerOf(color); if (!c) return;
    const o = avatarCentre(c), top = c.pos[0] === 't', left = c.pos[1] === 'l';
    {
      const id = 'emocombo-' + color; let t = document.getElementById(id);
      if (!t) { t = document.createElement('span'); t.id = id; t.className = 'emocombo'; document.body.appendChild(t); }
      t.textContent = label;
      const r = c.el.getBoundingClientRect();   // beside the corner, over the sea — never on its stats
      t.style.left = (left ? r.right + 34 : r.left - 34) + 'px'; t.style.top = o.y + 'px';
      if (TOP_ROW[c.seat]) { t.style.left = (r.left + r.width / 2) + 'px'; t.style.top = (r.bottom + 30) + 'px'; }   // a neighbour sits beside it
      const tray = color === meKey() && $('emotray');   // my own tray is open there -> sit just above it
      if (tray) { const tr = tray.getBoundingClientRect(); t.style.left = (left ? tr.left + 40 : tr.right - 40) + 'px'; t.style.top = (tr.top - 16) + 'px'; }
      t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop');
      clearTimeout(t._t); t._t = setTimeout(() => t.remove(), 1600);
    }
  }
  // a thrown emoji arcs (spinning) from the thrower's portrait to the target's, then splats and sticks
  function emojiThrow(from, to, emoji) {
    const a = cornerOf(from), b = cornerOf(to);
    if (!a || !b || !document.body.animate) { emojiBurst(from, emoji, 1, 0); return; }
    const o = avatarCentre(a), d = avatarCentre(b), dx = d.x - o.x, dy = d.y - o.y;
    const lift = -Math.min(150, 60 + Math.abs(dx) * 0.18), spin = (Math.random() < 0.5 ? -1 : 1) * 360;
    const e = document.createElement('span');
    e.className = 'emothrow'; e.textContent = emoji; e.style.left = o.x + 'px'; e.style.top = o.y + 'px';
    document.body.appendChild(e);
    const anim = e.animate([
      { transform: 'translate(-50%,-50%) translate(0px,0px) scale(0.7) rotate(0deg)' },
      { transform: `translate(-50%,-50%) translate(${dx * 0.5}px,${dy * 0.5 + lift}px) scale(1.35) rotate(${spin / 2}deg)` },
      { transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) scale(1) rotate(${spin}deg)` },
    ], { duration: 650, easing: 'cubic-bezier(.35,0,.65,1)' });
    playSound('whoosh', 0.2);
    let landed = false;   // land once: on the animation's end, or by timer if the browser never reports it (backgrounded tab)
    const land = () => { if (landed) return; landed = true; e.remove(); splat(to, emoji); };
    anim.onfinish = land; setTimeout(land, 720);
  }
  function splat(color, emoji) {
    const c = cornerOf(color); if (!c) return;
    const o = avatarCentre(c);
    const old = document.querySelectorAll('.emosplat[data-c="' + color + '"]');
    if (old.length >= 6) old[0].remove();   // a barrage keeps at most six stuck on a face
    const s = document.createElement('span');
    s.className = 'emosplat'; s.dataset.c = color; s.textContent = emoji;
    s.style.left = (o.x + Math.random() * 18 - 9) + 'px'; s.style.top = (o.y + Math.random() * 18 - 9) + 'px';
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 3200);
    c.el.classList.remove('hit'); void c.el.offsetWidth; c.el.classList.add('hit');
    playSound('click', color === myColor ? 0.6 : 0.35);
  }
  // a moment collects reactions from everyone: "Sam robbed Alex · 😂 3 😡 1" under the banner
  function addReaction(key, emoji, n) {
    if (!key) return;
    const m = (moments[key] = moments[key] || { text: null, at: 0, counts: {} });
    m.counts[emoji] = (m.counts[emoji] || 0) + n;
    showPill(key);
  }
  function showPill(key) {
    const m = moments[key], el = $('momentpill'); if (!m || !m.text || !el || !inGame()) return;
    const counts = Object.entries(m.counts).sort((a, b) => b[1] - a[1]).map(([e, n]) => `<span class="mpc">${e} ${n}</span>`).join('');
    if (!counts) return;
    el.innerHTML = `<span class="mpt">${escapeHtml(m.text)}</span>${counts}`;
    el.classList.remove('hidden', 'out'); el.classList.add('bump'); setTimeout(() => el.classList.remove('bump'), 220);
    clearTimeout(pillT); pillT = setTimeout(() => { el.classList.add('out'); setTimeout(() => el.classList.add('hidden'), 250); }, 6000);
  }
  // one tap = one emoji floating out right away; the run streams to the others in chunks (see above)
  function sendEmoji(emoji, key, target) {
    const me = meKey(); if (!online || !me) return;
    target = (target && target !== myColor) ? target : null;
    if (!key && liveMoment && moments[liveMoment] && Date.now() - moments[liveMoment].at < MOMENT_LIVE_MS) key = liveMoment;
    if (emoRun && (emoRun.emoji !== emoji || emoRun.key !== key || emoRun.target !== target)) endEmojiRun();
    if (!emoRun) emoRun = { id: Math.random().toString(36).slice(2, 8), emoji, key, target, t0: Date.now(), n: 0, taps: [] };
    if (emoRun.n >= EMO_MAX) return;
    emoRun.n++; emoRun.taps.push(Date.now() - emoRun.t0);
    if (target) { emojiThrow(me, target, emoji); if (emoRun.n > 1) comboTag(me, `${emoji} ×${emoRun.n} → ${nameOf(target)}`); }
    else emojiBurst(me, emoji, 1, emoRun.n);
    if (key) addReaction(key, emoji, 1);
    if (!emoFlushT) emoFlushT = setTimeout(flushEmoji, EMO_CHUNK_MS);
    clearTimeout(emoIdleT); emoIdleT = setTimeout(endEmojiRun, EMO_IDLE_MS);
  }
  function flushEmoji() {   // send the taps since the last chunk
    clearTimeout(emoFlushT); emoFlushT = null;
    const r = emoRun; if (!r || !r.taps.length) return;
    const taps = r.taps; r.taps = [];
    LOBBY.sendBroadcast({ type: 'emoji', text: r.emoji, dur: taps.length, url: `r:${r.id}|t:${taps.join(',')}` + (r.target ? '|a:' + r.target : '') + (r.key ? '|m:' + r.key : ''),
      name: (AUTH.me && AUTH.me.name) || null, avatar: (AUTH.me && AUTH.me.avatar) || null, code: NET.code || LOBBY.table || null, color: myColor });
  }
  function endEmojiRun() {
    clearTimeout(emoIdleT); emoIdleT = null;
    flushEmoji();
    emoRun = null;
  }
  // replay a chunk at the sender's rhythm; a late (clumped) chunk still climbs, just a touch faster
  function showEmojiMsg(msg) {
    const emoji = String(msg.text || '').slice(0, 16);
    if (!emoji || !inGame()) return;
    const seg = {};
    String(msg.url || '').split('|').forEach((x) => { const i = x.indexOf(':'); if (i > 0) seg[x.slice(0, i)] = x.slice(i + 1); });
    const key = seg.m || null, target = seg.a || null, n = Math.max(1, Math.min(EMO_MAX, msg.dur || 1));
    let taps = (seg.t || '').split(',').filter((x) => x !== '').map(Number).filter((x) => x >= 0);
    if (!taps.length) taps = Array.from({ length: n }, (_, i) => i * 110);   // older sender / showcase bots: a made-up rhythm
    const runId = seg.r || ('x' + Math.random()), now = Date.now();
    const run = (emoPlay[runId] = emoPlay[runId] || { at: now - taps[0], last: 0, n: 0 });
    playSound('click', 0.3);
    taps.slice(0, EMO_MAX).forEach((off) => {
      const when = Math.max(run.at + off, run.last + 70, now);
      run.last = when;
      setTimeout(() => {
        if (!inGame()) return;
        run.n++;
        if (target) { emojiThrow(msg.color, target, emoji); if (run.n > 1) comboTag(msg.color, `${emoji} ×${run.n} → ${nameOf(target)}`); }
        else emojiBurst(msg.color, emoji, 1, run.n);
        if (key) addReaction(key, emoji, 1);
      }, when - now);
    });
    clearTimeout(run.gc); run.gc = setTimeout(() => { delete emoPlay[runId]; }, 15000);
  }
  // the tray fans out of your portrait; it stays open while you tap (mash away), closes on an outside tap
  // ---- chat trays (v213): 😀 opens big emojis (tap = burst, drag onto a player = throw), 💬 opens texts with a
  //      type box and Voice note. Swipe sideways inside a tray to flip between the two. They open ABOVE the three
  //      buttons, so the buttons stay visible. ⚙️ edits the open one (saved per player as you go).
  let trayMode = null, traySwipedAt = 0;   // 'emo' | 'txt' while a tray is open
  function openTray(mode) {
    const t0 = $('emotray');
    if (t0 && trayMode === mode && !trayDraft) { closeEmojiTray(); return; }   // its own button again = close
    const c = myCorner(); if (!c || !c.el) { openQuickChat(); return; }
    hideChip();
    let t = t0;
    if (!t) { t = document.createElement('div'); t.id = 'emotray'; t.className = 'from-left'; document.body.appendChild(t); wireTraySwipe(t); requestAnimationFrame(() => t.classList.add('in')); }
    const flip = t0 && trayMode && trayMode !== mode;
    trayDraft = null; trayMode = mode;
    trayMain(t);
    if (flip) { t.classList.remove('slidel', 'slider'); void t.offsetWidth; t.classList.add(mode === 'txt' ? 'slidel' : 'slider'); }
    bumpTray(); paintChatBtn();
  }
  function openEmojiTray() { openTray('emo'); }
  function paintChatBtn() {
    const open = !!$('emotray'), e = document.querySelector('.pemo'), c = document.querySelector('.pchat');
    if (e) e.classList.toggle('on', open && trayMode === 'emo'); if (c) c.classList.toggle('on', open && trayMode === 'txt');
  }
  // above the button row, left-aligned with it; falls back to beside it when there's no room above
  function placeTray(t) {
    const bs = [...document.querySelectorAll('.corner .pemo, .corner .pchat, .corner .pwt, #watchrail .pemo, #watchrail .pchat')].map((b) => b.getBoundingClientRect()).filter((r) => r.width);
    const c = myCorner(); if (!c || !c.el) return;
    const cr = c.el.getBoundingClientRect();
    const box = bs.length ? { l: Math.min(...bs.map((r) => r.left)), t: Math.min(...bs.map((r) => r.top)), r: Math.max(...bs.map((r) => r.right)), b: Math.max(...bs.map((r) => r.bottom)) } : { l: cr.right + 4, t: cr.top, r: cr.right + 4, b: cr.bottom };
    const above = box.t - 12 >= 190;
    const left = above ? box.l : box.r + 6, room = window.innerWidth - left - 10;
    const w = trayMode === 'emo' ? Math.min(8, Math.max(5, Math.floor((room - 47) / 52))) * 52 + 47 : Math.min(470, room);   // 46px emojis + 6px gaps + side gutters to scroll on
    t.style.width = w + 'px'; t.style.left = left + 'px'; t.style.right = '';
    const bn = $('banner'), bnr = bn && bn.offsetWidth ? bn.getBoundingClientRect() : null;
    const ceil = bnr && left < bnr.right && left + w > bnr.left ? bnr.bottom + 6 : 6;   // v221: never under the turn banner
    t.style.maxHeight = Math.min(above ? box.t - 6 - ceil : window.innerHeight - 6 - ceil, trayMode === 'emo' && !trayDraft ? 300 : 9999) + 'px';   // emojis: ~4½ rows, the rest scroll
    t.style.top = '0px';
    const g = t.querySelector('.etbig');
    if (g && !trayDraft) {   // whole rows only, and a fade at the bottom when more scroll
      g.style.maxHeight = ''; g.classList.remove('more');
      const extra = t.offsetHeight - g.clientHeight, avail = parseFloat(t.style.maxHeight) - extra;
      if (g.scrollHeight > avail) {   // whole rows, plus a faded peek of the next one to say "scroll"
        const fit = Math.max(1, Math.floor((avail - 18) / 52));
        g.style.maxHeight = (fit * 52 + 18) + 'px'; g.style.flex = 'none'; g.classList.add('more');
      }
    }
    const h = t.offsetHeight, bottom = above ? box.t - 6 : box.b;
    t.style.top = Math.max(ceil, bottom - h) + 'px';
  }
  function trayDots() { return `<div class="etdots"><i class="${trayMode === 'emo' ? 'on' : ''}"></i><i class="${trayMode === 'txt' ? 'on' : ''}"></i></div>`; }
  function trayMain(t) {
    t.classList.remove('editing'); t.style.height = '';
    if (trayMode === 'emo') {
      let hint = 0; try { hint = +localStorage.getItem('catanThrowHint') || 0; localStorage.setItem('catanThrowHint', hint + 1); } catch (_) { }
      const emo = trayEmojis().map((e) => `<button class="emobtn" data-e="${escapeHtml(e)}">${e}</button>`).join('');
      t.innerHTML = `<div class="ethead"><span class="etlbl">${hint < 4 ? 'Tap to send · hold and drag onto a player to throw' : 'Emojis'}</span><button class="etact sm" onclick="CATAN.trayEdit()">⚙️ Edit</button></div>
        <div class="etbig">${emo}</div>${trayDots()}`;
      wireTrayDrag(t);
    } else {
      const txt = AUTH.quickList().map((m, i) => `<button class="etpill" onclick="CATAN.trayText(${i})">${escapeHtml(m)}</button>`).join('');
      t.innerHTML = `<div class="ethead"><input id="etType" class="ettype" maxlength="50" placeholder="Type a message…" autocomplete="off" enterkeyhint="send" onkeydown="if(event.key==='Enter')CATAN.traySend()" oninput="CATAN.trayBump()"><button class="etact gold" onclick="CATAN.traySend()">Send</button>
        <button class="etvn" onclick="CATAN.trayVoice()">${WAVE_ICON}Voice note</button><button class="etact sm" onclick="CATAN.trayEdit()" aria-label="Edit texts">⚙️</button></div>
        <div class="etpills">${txt}</div>${trayDots()}`;
    }
    placeTray(t);
  }
  // swipe sideways inside the tray = flip emojis <-> texts (a drag that ends outside the tray is a throw instead)
  function wireTraySwipe(t) {
    let st = null;
    t.addEventListener('pointerdown', (e) => { t._held = false; st = (t.classList.contains('editing') || (e.target.closest && e.target.closest('input'))) ? null : { x: e.clientX, y: e.clientY, id: e.pointerId }; }, true);
    t.addEventListener('touchmove', (e) => { if (t.classList.contains('holding')) e.preventDefault(); }, { passive: false });   // an emoji is lifted: no scrolling
    t.addEventListener('pointerup', (e) => {
      if (!st || e.pointerId !== st.id || t._held) { st = null; return; }
      const dx = e.clientX - st.x, dy = e.clientY - st.y; st = null;
      const r = t.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      if (Math.abs(dx) < 50 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
      traySwipedAt = Date.now();
      openTray(trayMode === 'emo' ? 'txt' : 'emo');
    }, true);
  }
  // ---- edit: reorder / remove / add, for whichever tray is open (saved as you go) ----
  let trayDraft = null;   // { e: [emojis], t: [texts] } while editing
  function trayEdit() {
    const t = $('emotray'); if (!t) return;
    clearTimeout(trayT);   // no auto-close while editing
    if (!trayDraft) trayDraft = { e: trayEmojis(), t: AUTH.quickList().slice() };
    t.classList.add('editing'); t.style.height = '';
    const D = trayDraft;
    if (trayMode === 'emo') {
      const tiles = D.e.map((e, i) => `<span class="ettile" data-v="${escapeHtml(e)}">${e}<b class="etx" data-del="${i}">×</b></span>`).join('');
      t.innerHTML = `<div class="ethead"><b>Your emojis</b><span class="etlbl" style="margin:0 0 0 8px">drag to move · × to remove</span><button class="etact gold" onclick="CATAN.trayDone()">Done</button></div>
        <div class="etbig" id="etE">${tiles}<button class="etadd" onclick="CATAN.trayAdd()" aria-label="Add an emoji">＋</button></div>
        <div class="etfoot"><button class="etact" onclick="CATAN.trayReset()">↺ Back to the group's set</button></div>`;
      wireReorder($('etE'), '.ettile', (vals) => { D.e = vals; saveTrayEmojis(); });
    } else {
      const chips = D.t.map((m, i) => `<span class="etpill ed" data-v="${escapeHtml(m)}">${escapeHtml(m)}<b class="etx" data-del="${i}">×</b></span>`).join('');
      t.innerHTML = `<div class="ethead"><b>Your texts</b><span class="etlbl" style="margin:0 0 0 8px">drag to move · × to remove</span><button class="etact gold" onclick="CATAN.trayDone()">Done</button></div>
        <div class="etnew"><input id="etNew" maxlength="50" placeholder="Add a text" autocomplete="off" onkeydown="if(event.key==='Enter')CATAN.trayAddText()"><button class="etact" onclick="CATAN.trayAddText()">Add</button></div>
        <div class="etpills" id="etT">${chips}</div>
        <div class="etfoot"><button class="etact" onclick="CATAN.trayReset()">↺ Back to the group's set</button></div>`;
      wireReorder($('etT'), '.etpill', (vals) => { D.t = vals; saveTrayTexts(); });
    }
    t.querySelectorAll('.etx').forEach((x) => x.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation(); ev.preventDefault();
      const list = trayMode === 'emo' ? D.e : D.t;
      list.splice(+x.dataset.del, 1); if (trayMode === 'emo') saveTrayEmojis(); else saveTrayTexts();
      trayEdit();
    }));
    placeTray(t);
  }
  function saveTrayEmojis() {
    const v = trayDraft.e.join(' ');
    SETTINGS.emojis = (v === EMOJI_DEFAULT || !trayDraft.e.length) ? null : v;
    saveSettings();
  }
  function saveTrayTexts() { qmDraft = trayDraft.t.slice(0, 16); if (AUTH.me) AUTH.me.quickMsgs = qmDraft.slice(); persistQuick(); }
  // drag a tile/pill to a new spot: the node moves live; the order is read back from the DOM on release
  function wireReorder(box, sel, done) {
    if (!box) return;
    box.querySelectorAll(sel).forEach((el) => el.addEventListener('pointerdown', (ev) => {
      if (ev.target.classList.contains('etx')) return;
      ev.preventDefault();
      // listen on the document: moving the node in the DOM drops pointer capture, so events stop reaching it
      const sx = ev.clientX, sy = ev.clientY, pid = ev.pointerId; let moved = false;
      const move = (m) => {
        if (m.pointerId !== pid) return;
        if (!moved && Math.hypot(m.clientX - sx, m.clientY - sy) < 6) return;
        moved = true; el.classList.add('drag');
        el.style.pointerEvents = 'none';
        const over = document.elementFromPoint(m.clientX, m.clientY);
        el.style.pointerEvents = '';
        const tgt = over && over.closest && over.closest(sel);
        if (!tgt || tgt === el || tgt.parentNode !== box) return;
        const items = [...box.querySelectorAll(sel)];
        box.insertBefore(el, items.indexOf(tgt) > items.indexOf(el) ? tgt.nextSibling : tgt);
      };
      const up = (u) => {
        if (u.pointerId !== pid) return;
        document.removeEventListener('pointermove', move, true); document.removeEventListener('pointerup', up, true); document.removeEventListener('pointercancel', up, true);
        el.classList.remove('drag');
        if (moved) { done([...box.querySelectorAll(sel)].map((x) => x.dataset.v)); trayEdit(); }
      };
      document.addEventListener('pointermove', move, true); document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
    }));
  }
  // ＋ : search every emoji (the list loads the first time it's needed)
  let EMOJI_ALL = null;
  async function trayAdd() {
    const t = $('emotray'); if (!t) return;
    t.innerHTML = `<div class="ethead"><b>Add an emoji</b><button class="etact" onclick="CATAN.trayEdit()">Back</button></div>
      <input class="etsearch" id="etQ" placeholder="Search: money, flag, cat, fire…" autocomplete="off"><div class="etres" id="etR"><span class="etlbl">Loading…</span></div>`;
    t.style.height = '1000px';   // as tall as placeTray allows
    placeTray(t);
    if (!EMOJI_ALL) { try { EMOJI_ALL = await (await fetch('emoji-data.json')).json(); } catch (_) { const r = $('etR'); if (r) r.innerHTML = '<span class="etlbl">Couldn\'t load the list. Check your connection.</span>'; return; } }
    const q = $('etQ'); if (!q) return;
    const draw = () => {
      const v = q.value.trim().toLowerCase(), have = new Set(trayDraft.e), r = $('etR'); if (!r) return;
      const btn = (e, n) => `<button class="emobtn${have.has(e) ? ' had' : ''}" title="${escapeHtml(n)}" onclick="CATAN.trayPick('${e}')">${e}</button>`;
      r.innerHTML = v ? EMOJI_ALL.flatMap(([, l]) => l.filter(([, n]) => n.includes(v)).map(([e, n]) => btn(e, n))).slice(0, 240).join('') || '<span class="etlbl">Nothing found</span>'
        : EMOJI_ALL.map(([g, l]) => `<div class="etcat">${escapeHtml(g)}</div>` + l.map(([e, n]) => btn(e, n)).join('')).join('');
    };
    q.addEventListener('input', draw); draw();
  }
  function trayPick(e) {
    if (!trayDraft || !e) return;
    if (!trayDraft.e.includes(e)) { trayDraft.e.push(e); saveTrayEmojis(); toast('Added ' + e); }
    trayEdit();
  }
  window.addEventListener('resize', () => { const t = $('emotray'); if (t) placeTray(t); });
  function nameOf(color) { return ((state && state.players.find((p) => p.color === color)) || {}).name || ''; }
  // which other player's portrait is under this point (null = nobody / yourself)
  function throwTargetAt(x, y) {
    const el = document.elementFromPoint(x, y), corner = el && el.closest && el.closest('.corner');
    if (!corner || !state) return null;
    const i = state.players.findIndex((_, k) => $('p-' + seatKey(k)) === corner);
    const c = i >= 0 ? state.players[i].color : null;
    return c && c !== myColor ? c : null;
  }
  // emoji gestures (v214): quick tap = send; touch-and-move = scroll (up/down) or flip trays (sideways);
  // HOLD a moment = the emoji lifts and follows your finger everywhere: drop it on a player to throw, elsewhere to cancel
  const HOLD_MS = 260;
  function wireTrayDrag(t) {
    t.querySelectorAll('.emobtn[data-e]').forEach((b) => {
      b.addEventListener('pointerdown', (ev) => {
        const e = b.dataset.e, sx = ev.clientX, sy = ev.clientY, pid = ev.pointerId;
        let held = false, moved = false, ghost = null, over = null;
        const mark = (c) => { if (over === c) return; if (over && cornerOf(over)) cornerOf(over).el.classList.remove('throwtarget'); over = c; if (c && cornerOf(c)) cornerOf(c).el.classList.add('throwtarget'); };
        const inTray = (x, y) => { const r = t.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
        const holdT = setTimeout(() => {
          if (moved || !b.isConnected) return;
          held = true; t._held = true; t.classList.add('holding'); b.classList.add('lift');
          try { b.setPointerCapture(pid); } catch (_) { }
          ghost = document.createElement('span'); ghost.className = 'emoghost'; ghost.textContent = e;
          ghost.style.left = sx + 'px'; ghost.style.top = sy + 'px'; document.body.appendChild(ghost);
          clearTimeout(trayT);
        }, HOLD_MS);
        const move = (m) => {
          if (m.pointerId !== pid) return;
          if (!held) { if (Math.hypot(m.clientX - sx, m.clientY - sy) > 8) { moved = true; clearTimeout(holdT); } return; }
          ghost.style.left = m.clientX + 'px'; ghost.style.top = m.clientY + 'px';
          mark(inTray(m.clientX, m.clientY) ? null : throwTargetAt(m.clientX, m.clientY));
        };
        const up = (u) => {
          if (u.pointerId !== pid) return;
          document.removeEventListener('pointermove', move, true); document.removeEventListener('pointerup', up, true); document.removeEventListener('pointercancel', up, true);
          clearTimeout(holdT); b.classList.remove('lift'); t.classList.remove('holding');
          if (held) {
            if (ghost) ghost.remove();
            const tgt = u.type === 'pointerup' && !inTray(u.clientX, u.clientY) ? throwTargetAt(u.clientX, u.clientY) : null;
            mark(null); if (tgt) sendEmoji(e, null, tgt);
          } else if (u.type === 'pointerup' && !moved) sendEmoji(e);
          bumpTray();
        };
        document.addEventListener('pointermove', move, true); document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
      });
    });
  }
  function bumpTray() {
    clearTimeout(trayT); if (trayDraft) return;
    trayT = setTimeout(() => { const a = document.activeElement; if (a && a.id === 'etType' && $('emotray')) { bumpTray(); return; } closeEmojiTray(); }, 10000);   // never while you're typing
  }
  function closeEmojiTray() { clearTimeout(trayT); trayDraft = null; const t = $('emotray'); if (t) t.remove(); trayMode = null; paintChatBtn(); }
  document.addEventListener('pointerdown', (e) => {
    const t = $('emotray'); if (!t) return;
    if (t.contains(e.target) || (e.target.closest && e.target.closest('.pchat, .pemo'))) return;
    closeEmojiTray();
  }, true);
  // ---- moments: shared, reactable game events + the suggested chip by your portrait ----
  // Keys come from the shared state (log index / log length), so every client agrees on them.
  function noteMoments(a, s) {
    if (!online || !a || !s || !s.players || s.phase !== 'play') return;
    const me = myColor, byName = (n) => (s.players.find((p) => p.name === n) || {}).color;
    const nm = (c) => (s.players.find((p) => p.color === c) || {}).name || '?';
    const evs = [];
    const log = s.log || [], start = (a.log || []).length;
    for (let i = start; i < log.length; i++) {
      const line = log[i]; let m;
      if ((m = line.match(/^(.*) stole a card from (.+)\.$/))) {
        const thief = byName(m[1]), victim = byName(m[2]);
        evs.push({ key: 'L' + i, text: `${m[1]} robbed ${m[2]}`, mine: me === victim || me === thief,
          emoji: me === victim ? '😡' : me === thief ? '😈' : '😂' });
      } else if ((m = line.match(/^(.*) monopolised (\w+)/))) {
        const who = byName(m[1]);
        evs.push({ key: 'L' + i, text: `${m[1]} played Monopoly`, mine: true, emoji: me === who ? '😈' : '😡' });
      } else if ((m = line.match(/^(.*) rolled (\d+)\.$/))) {
        if (+m[2] === 7) {
          const owe = Object.keys(s.pendingDiscards || {}).filter((c) => s.pendingDiscards[c] > 0);
          if (owe.length) evs.push({ key: 'L' + i, text: `7 — ${owe.map(nm).join(', ')} must discard`, mine: owe.includes(me),
            emoji: owe.includes(me) ? '😭' : '😂' });
        } else {
          const tot = (pl) => RES.reduce((n, r) => n + (pl.resources[r] || 0), 0);
          const gains = s.players.map((p) => { const was = a.players.find((x) => x.color === p.color); return { c: p.color, g: was ? tot(p) - tot(was) : 0 }; })
            .sort((x, y) => y.g - x.g);
          if (gains[0] && gains[0].g >= 3) evs.push({ key: 'L' + i, text: `${nm(gains[0].c)} got ${gains[0].g} cards from one roll`,
            mine: gains[0].c === me, emoji: gains[0].c === me ? '🤑' : '😤' });
        }
      }
    }
    const holder = (field, label) => {
      if (!s[field] || s[field] === a[field]) return;
      const was = a[field];
      evs.push({ key: field + ':' + log.length, text: `${nm(s[field])} took the ${label}`, mine: me === s[field] || me === was,
        emoji: me === s[field] ? '💪' : me === was ? '😤' : '👀' });
    };
    holder('longestRoadOwner', 'Longest Road'); holder('largestArmyOwner', 'Largest Army');
    if (!evs.length) return;
    evs.forEach((ev) => {
      const m = (moments[ev.key] = moments[ev.key] || { text: null, at: 0, counts: {} });
      m.text = ev.text; m.at = Date.now();
      liveMoment = ev.key;
      if (Object.keys(m.counts).length) showPill(ev.key);   // reactions that beat the state here
    });
    const pick = evs.filter((e) => e.mine).pop() || evs[evs.length - 1];
    setTimeout(() => suggestChip(pick.emoji, pick.key), 900);   // let the event's own animation land first
  }
  // never mid-action: no chip while placing, choosing, discarding, or with any dialog open
  function busyForChip() {
    return !inGame() || !state || state.phase !== 'play' || !$('overlay').classList.contains('hidden') || !!ui.confirm
      || (ui.mode && ui.mode !== 'idle') || !!$('emotray') || (isMyTurn() && ['moveRobber', 'steal', 'discard'].includes(state.turnPhase))
      || !!(state.pendingDiscards && state.pendingDiscards[myColor] > 0);
  }
  function suggestChip(emoji, key) {
    if (!online || !myColor || busyForChip() || Date.now() - lastChipAt < CHIP_GAP_MS) return;
    const c = myCorner(); if (!c || !c.el) return;
    lastChipAt = Date.now();
    hideChip();
    // reads as a QUESTION, never as something sent: "😡 Send? ↗" in a dashed pill with a draining timer bar,
    // off the corner's inner edge (away from the portrait, where real emoji float out). Tap -> solid, then it launches.
    const left = c.pos[1] === 'l', r = c.el.getBoundingClientRect();
    const b = document.createElement('button');
    b.id = 'reactchip';
    b.innerHTML = `<span class="e">${emoji}</span><span class="t">Send?</span><span class="arr">↗</span>`;
    b.style.setProperty('--chipms', CHIP_MS + 'ms');
    b.style.top = (r.top + 4) + 'px';
    if (left) b.style.left = (r.right + 12) + 'px'; else b.style.right = (window.innerWidth - r.left + 12) + 'px';
    b.onclick = (e) => {
      e.stopPropagation(); clearTimeout(chipT);
      b.classList.add('sent');   // solid for a beat: your suggestion just became a real message
      setTimeout(() => { sendEmoji(emoji, key); hideChip(); }, 170);
    };
    document.body.appendChild(b);
    requestAnimationFrame(() => b.classList.add('in'));
    chipT = setTimeout(hideChip, CHIP_MS);
  }
  function hideChip() { clearTimeout(chipT); const b = $('reactchip'); if (b) b.remove(); }
  // a speech bubble that hangs off the speaker's corner avatar, pointing back at it:
  //   top corners -> below + tail up;  bottom corners -> above + tail down;
  //   tail aligned under the avatar, bubble extending toward screen centre.
  function showBroadcastBubble(msg, corner, pos) {
    const top = pos[0] === 't', left = pos[1] === 'l';
    const cr = corner.getBoundingClientRect();
    const avEl = corner.querySelector('.pavawrap') || corner.querySelector('.pava') || corner.querySelector('.wpic') || corner;
    const ar = avEl.getBoundingClientRect(), avCx = ar.left + ar.width / 2;
    const id = 'bcb-' + (msg.color || msg.name);
    const old = document.getElementById(id); if (old) old.remove();   // one bubble per speaker
    const b = document.createElement('div');
    b.id = id;
    const isVoice = msg.type === 'voice', side = pos === 'ml' || pos === 'mr';   // a watcher in the sea: beside the face (toward the board), tail pointing at it
    b.className = 'bcbubble ' + (side ? (pos === 'mr' ? 'b-side b-sider' : 'b-side') : (top ? 'b-top' : 'b-bot') + ' ' + (left ? 'b-left' : 'b-right')) + (isVoice ? ' bcvoice' : '');
    b.innerHTML = isVoice
      ? `<button class="bcclose" aria-label="Close">×</button><button class="bcplay" aria-label="Play">▶</button><span class="bctext">🎤 0:${String(msg.dur || 1).padStart(2, '0')}</span>`
      : `<button class="bcclose" aria-label="Close">×</button><span class="bctext">${escapeHtml(String(msg.text).slice(0, 50))}</span>`;
    document.body.appendChild(b);
    const gap = 8, tail = 20;   // tail sits ~20px from the bubble's near edge
    if (side) { b.style.top = (ar.top + ar.height / 2 - 20) + 'px'; if (pos === 'mr') b.style.right = (window.innerWidth - ar.left + 14) + 'px'; else b.style.left = (ar.right + 14) + 'px'; }
    else if (top) b.style.top = (cr.bottom + gap + (corner.classList.contains('sb') || corner.classList.contains('sc') ? 38 : 0)) + 'px';   // an inner top-row seat: one row lower, so two neighbours can talk at once
    else b.style.bottom = (window.innerHeight - cr.top + gap) + 'px';
    if (side) { }
    else if (left) b.style.left = Math.max(6, avCx - tail) + 'px';
    else b.style.right = Math.max(6, window.innerWidth - avCx - tail) + 'px';
    // vNEXT: a top-row bubble never covers the round menu button (a two-line bubble under a tall call plaque reached it).
    // Laid-out box (offset*): the pop-in starts at 70% scale.
    const mt = top && !left && $('radialtab');
    if (mt && mt.offsetWidth) { const m = mt.getBoundingClientRect(), qr = b.offsetLeft + b.offsetWidth, qb = b.offsetTop + b.offsetHeight; if (qr > m.left - 6 && qb > m.top - 4) b.style.right = (window.innerWidth - m.left + 6) + 'px'; }
    const kill = () => { b.classList.add('out'); setTimeout(() => b.remove(), 200); };
    const t = setTimeout(kill, isVoice ? 13000 : 7000);   // voice lingers longer so there's time to tap play
    b.querySelector('.bcclose').onclick = () => { clearTimeout(t); b.remove(); };
    if (isVoice) wireVoicePlay(b.querySelector('.bcplay'), msg.url);
    requestAnimationFrame(() => b.classList.add('in'));
  }
  // hook a ▶/⏸ play toggle to a voice clip (preloads so the first tap is snappy)
  function wireVoicePlay(btn, url) {
    if (!btn) return;
    const audio = new Audio(url); audio.preload = 'auto';
    audio.onended = () => { btn.textContent = '▶'; };
    btn.onclick = (e) => {
      e.stopPropagation();
      if (audio.paused) { audio.play().then(() => { btn.textContent = '⏸'; }).catch(() => toast('Playback failed')); }
      else { audio.pause(); btn.textContent = '▶'; }
    };
  }
  // fallback when not in the game view (e.g. sitting in the table lobby): a top banner
  function showBroadcastBanner(msg) {
    const el = $('bctoast'); if (!el) return;
    const isVoice = msg.type === 'voice';
    el.innerHTML = `${faceHTML(msg.name, msg.avatar, 'sm')}<span class="bcname">${escapeHtml(msg.name)}</span>` +
      (isVoice ? `<button class="bcplay" aria-label="Play">▶</button><span class="bctext">🎤 0:${String(msg.dur || 1).padStart(2, '0')}</span>` : `<span class="bctext">${escapeHtml(String(msg.text).slice(0, 50))}</span>`);
    el.classList.add('show');
    if (isVoice) wireVoicePlay(el.querySelector('.bcplay'), msg.url);
    clearTimeout(bctoastT); bctoastT = setTimeout(() => el.classList.remove('show'), isVoice ? 9000 : 5000);
  }
  // ---- manage quick-chat presets (add / edit / delete) — reachable in-game or from Manage Profile.
  //      `qmReturn` remembers where to go on Done; `qmDraft` is the working list (saved on each change).
  let qmReturn = 'game', qmDraft = null;
  function manageQuickMsgs(from) {
    if (!AUTH.me) { showLobby(); return; }
    qmReturn = from || qmReturn;
    if (!qmDraft) qmDraft = AUTH.quickList().slice();
    const rows = qmDraft.length
      ? qmDraft.map((m, i) => `<div class="qmrow"><input class="qmedit authin" maxlength="50" value="${escapeHtml(m)}" oninput="CATAN.quickEdit(${i}, this.value)"><button class="qmdel" onclick="CATAN.quickDel(${i})" aria-label="Delete">✕</button></div>`).join('')
      : `<p class="muted small" style="text-align:center;padding:6px 0">No messages yet — add a few.</p>`;
    const body = `<p class="muted small" style="text-align:center;margin:0 0 8px">Tap to edit. These are your one-tap chat presets.</p>
      <div class="qmlist">${rows}</div>
      <div class="qmadd"><input id="qmNew" class="authin" maxlength="50" placeholder="Add a message…" autocomplete="off"><button class="btn wood" onclick="CATAN.quickAdd()">Add</button></div>`;
    // From the profile (a menu screen at z-40) the overlay (z-30) would be hidden behind it — so render
    // a full menu card there. In-game (title hidden) an overlay is correct.
    if (qmReturn === 'profile') {
      titleCard(`<div class="lobhead"><button class="lobback" onclick="CATAN.manageProfile()" title="Back">←</button><h3>💬 Quick messages</h3></div>
        ${body}<p class="verline">Changes save automatically</p>`);
    } else {
      showOverlay(`<h3>Quick messages</h3>${body}<button class="btn full" style="margin-top:10px" onclick="CATAN.quickDone('game')">Done</button>`);
    }
  }
  function persistQuick() { if (!qmDraft) return; AUTH.setQuickMsgs(qmDraft).then((r) => { if (r && !r.ok) toast(r.error || 'Save failed'); }); }
  // ---- white flag (concede) — coordinated through the GAME ROW (version-guarded). Each
  //      player raises their own flag whenever they like, and can lower it again while the
  //      game is live. The moment everyone-but-one has a flag up, the lone player still
  //      standing wins. Flags live in state.sv = { flags:[colors] }, replicated to all. ---
  function seatedColors() { return state ? state.players.map((p) => p.color) : []; }
  function leaderColor(s) {
    return s.players.map((p) => ({ c: p.color, vp: C.victoryPoints(s, p.color, true) }))
      .sort((a, b) => b.vp - a.vp)[0].c;
  }
  function flagsOf(s) { return (s && s.sv && s.sv.flags) ? s.sv.flags : []; }
  function iAmFlagged() { return online && myColor && flagsOf(state).indexOf(myColor) >= 0; }
  // version-guarded read-modify-write on the game row (mirrors NET.syncAction).
  async function svUpdate(mutate) {
    if (PRACTICE.on) return practiceWrite(mutate);
    const c = NET.init(); if (!c || !NET.code) return;
    const code = NET.code;
    // only touch this phone's screen if it's still in the same game (a "leave" may have happened meanwhile)
    const stillHere = () => NET.started && online && NET.code === code;
    for (let i = 0; i < 6; i++) {
      const { data, error } = await netTimeout(c.from('games').select('state,version').eq('code', code)).maybeSingle();
      if (error) { if (stillHere()) NET.lost(code); return; }   // this phone's optimistic echo is undone by the next row
      if (!data || !data.state) return;
      const s2 = JSON.parse(JSON.stringify(data.state));
      if (mutate(s2) === false) {   // nothing to write, but the server may know more than this phone does
        if (stillHere() && data.version > NET.version) { NET.version = data.version; applyRemoteState(data.state); }
        return;
      }
      tcStamp(s2);
      s2._w = NET.myId; s2._av = APP_VERSION; s2._a = 'meta'; s2._n = writeNonce();   // flag, vote, rematch, gg: never touches cards
      const phase = s2.phase === 'ended' ? 'ended' : 'playing';
      const { data: upd, error: uerr } = await netTimeout(c.from('games')
        .update({ state: s2, version: data.version + 1, phase }).eq('code', code).eq('version', data.version)).select('version');
      if (uerr) { if (stillHere()) NET.lost(code); return; }
      if (upd && upd.length) {
        // apply the merged result here too: our own echo is ignored as a duplicate, so without this a tap that
        // landed on the server a moment before ours would never show on this phone
        if (stillHere() && data.version + 1 > NET.version) { NET.version = data.version + 1; applyRemoteState(s2); }
        return;
      }
      await new Promise((r) => setTimeout(r, 80));
    }
    if (stillHere()) NET.lost(code);
  }
  function raiseFlag() {
    if (!online || !myColor || !state || state.phase !== 'play' || state.players.length < 2 || iAmFlagged()) return;
    state.sv = state.sv || { flags: [] }; if (!state.sv.flags) state.sv.flags = [];
    state.sv.flags.push(myColor); render();                                  // local echo (my own write comes back deduped)
    svUpdate((s) => { s.sv = s.sv || { flags: [] }; if (!s.sv.flags) s.sv.flags = []; if (s.sv.flags.indexOf(myColor) < 0) s.sv.flags.push(myColor); });
  }
  function lowerFlag() {
    if (state && state.sv && state.sv.flags) { state.sv.flags = state.sv.flags.filter((c) => c !== myColor); if (!state.sv.flags.length) delete state.sv; render(); }
    svUpdate((s) => { if (s.sv && s.sv.flags) { s.sv.flags = s.sv.flags.filter((c) => c !== myColor); if (!s.sv.flags.length) delete s.sv; } });
  }
  // everyone-but-one conceded -> the lone player still standing wins. Single writer = winner.
  let svEndTimer = null;
  async function endByFlags(winner) {
    if (ui.svEnding) return; ui.svEnding = true;
    if (svEndTimer) clearTimeout(svEndTimer);
    // svUpdate applies the server's merged result here (so the win is shown + recorded only once it's real);
    // if the game had already ended another way, nothing is written and that ending stands
    await svUpdate((s) => { if (s.phase !== 'play') return false; s.winner = winner; s.phase = 'ended'; delete s.sv; });
    if (state && state.phase !== 'ended') ui.svEnding = false;   // the write didn't land: a later flag can try again
  }
  // a seated player quits mid-game (via Leave -> confirm). The leader among those still in wins;
  // the quitter takes a recorded penalty (a loss). We push the ended state through the game row so
  // every client records it the normal way (dedup-safe), then the quitter leaves the table.
  // when someone walks out mid-game, the points leader among the rest takes the win
  function quitLeader(s, quitter) {
    return s.players.filter((p) => p.color !== quitter)
      .map((p) => ({ p, c: p.color, vp: C.victoryPoints(s, p.color, true) }))
      .sort((a, b) => b.vp - a.vp)[0] || null;
  }
  // the line every results screen shows after a quit, so nobody wonders why the order looks off
  // ---- after a quit, the players still in the game vote (unanimously) on whether it counts ----------
  // state.qv = { deadline, votes: {color: 'y'|'n'}, done, count, auto }. Everyone still in the game votes, the
  // leader included. All yes -> it counts (leader's win, quitter last); one no -> it doesn't count at all (no
  // stats row). Unanswered after QV_MS -> it counts only if the leader was within 2 points of winning.
  const QV_MS = 5 * 60 * 1000;
  function qvVoters(s) { const gone = s.left || []; return s.players.filter((p) => p.color !== s.quitBy && !gone.includes(p.color)).map((p) => p.color); }
  function qvOpen(s) { return !!(s && s.phase === 'ended' && s.quitBy && s.qv && !s.qv.done); }
  function qvNearWin(s) { return C.victoryPoints(s, s.winner, true) >= (s.targetPoints || 10) - 2; }
  // settle the vote inside a mutation (so every phone agrees): any "no" ends it, all "yes" counts it
  function qvSettle(s, timedOut) {
    const v = s.qv, voters = qvVoters(s);
    if (voters.some((c) => v.votes[c] === 'n')) { v.done = true; v.count = false; return; }
    if (!voters.length || timedOut) { v.done = true; v.count = qvNearWin(s); v.auto = true; return; }   // everyone left, or time ran out
    if (voters.every((c) => v.votes[c] === 'y')) { v.done = true; v.count = true; }
  }
  function qvVote(yes) {
    if (!qvOpen(state) || !myColor || state.qv.votes[myColor]) return;
    const me = myColor;
    const mut = (s) => { if (!qvOpen(s) || s.qv.votes[me]) return false; s.qv.votes[me] = yes ? 'y' : 'n'; qvSettle(s, false); };
    const s2 = JSON.parse(JSON.stringify(state)); if (mut(s2) === false) return;
    state.qv = s2.qv; refreshRematch();   // results are recorded only from the server's copy (see svUpdate)
    svUpdate(mut);
  }
  // "Sam wins!", unless a quit ended it and the table hasn't (yet) agreed it counts
  function victoryTitle() {
    const w = escapeHtml(nameOf(state.winner));
    if (state.quitBy && state.qv && !(state.qv.done && state.qv.count)) return state.qv.done ? 'Game not counted' : 'Game ended early';
    return PHX ? `${w} takes the Throne` : `${w} wins!`;
  }
  function quitNoteHTML() {
    const q = state && state.quitBy; if (!q) return '';
    const qn = escapeHtml(nameOf(q)), wn = escapeHtml(nameOf(state.winner)), v = state.qv;
    const head = `🚪 <b>${qn}</b> ${state.quitAbsent ? 'went offline and the game was ended' : 'quit mid-game'}. <b>${wn}</b> was leading.`;
    if (!v) return `<div class="quitnote" id="quitnote">${head} ${wn} gets the win and ${qn} is placed last.</div>`;   // an older game, before the vote
    if (!v.done) return `<div class="quitnote" id="quitnote">${head} Everyone still in the game votes on whether it counts. Answer in the bar at the top ↑</div>`;
    return `<div class="quitnote" id="quitnote">${head} ${v.count ? `<b>Counted</b>: ${wn}'s win, ${qn} placed last.` : `<b>Not counted</b>: this game won't appear in the stats.`}${v.auto ? ' (Not everyone voted in time.)' : ''}</div>`;
  }
  // `absent`: other players' colors who went offline (ended on their behalf from a phone still here)
  async function endByQuit(absent) {
    if (!online || !myColor || !state || (state.phase !== 'play' && !(absent && state.phase === 'setup'))) return false;
    const out = absent && absent.length ? absent : [myColor];
    const lead = state.players.filter((p) => !out.includes(p.color))
      .map((p) => ({ c: p.color, vp: C.victoryPoints(state, p.color, true) })).sort((a, b) => b.vp - a.vp)[0];
    if (!lead) return false;   // nobody to hand the win to -> caller falls back to plain abandon
    const winner = lead.c;
    const q = out[0];
    ui.svEnding = true;
    // the others vote on whether this counts (see qvSettle). No vote when it can't count: a friendly game, or
    // ended because someone went offline (being away isn't walking out, and the only voters would gain from it)
    const qv = (state.friendly || absent) ? { deadline: Date.now(), votes: {}, done: true, count: false } : { deadline: Date.now() + QV_MS, votes: {} };
    // the quitter has left (no rematch can wait on them); a quit also ends a tournament there and then
    const quitMut = (s) => { if (s.phase !== 'play' && !(absent && s.phase === 'setup')) return false; s.winner = winner; s.phase = 'ended'; s.quitBy = q; s.qv = qv; delete s.sv; s.left = (s.left || []).concat(out.filter((c) => !(s.left || []).includes(c))); if (absent) s.quitAbsent = true; if (s.cup) s.cup.stop = true; };
    if (!absent) quitMut(state);   // the quitter's phone moves on at once; the others get it via the write
    await svUpdate(quitMut);
    return true;
  }
  // checked from afterAction on every state change: trigger the win when only one stands
  function syncSurrenderUI() {
    if (!online || !myColor || ui.svEnding || !state || !state.sv || state.phase !== 'play') return;
    const seats = seatedColors(); if (seats.length < 2) return;
    const flags = flagsOf(state).filter((c) => seats.indexOf(c) >= 0);
    if (flags.length < seats.length - 1) return;                            // more than one still standing
    const standing = seats.filter((c) => flags.indexOf(c) < 0);
    const winner = standing.length ? standing[0] : leaderColor(state);      // all flagged (rare race) -> leader takes it
    if (winner === myColor) { endByFlags(winner); return; }
    // The finale is normally written by the winner's device — but the winner may have the app
    // CLOSED (everyone else flagged while they were away), and a dead device can't finalize;
    // the game would hang in limbo until they reopen. Fallback: the first seated color with a
    // LIVE heartbeat ends it on the offline winner's behalf. Deterministic single writer; the
    // version-guarded write + result dedup make a rare double-finalize harmless.
    const liveSeat = (c) => { const id = seatPlayerId(c); return !!id && LOBBY.liveIds.has(id); };
    if (!liveSeat(winner) && seats.filter((c) => c !== winner && liveSeat(c))[0] === myColor) endByFlags(winner);
  }
  // toast the table when a white flag goes up or down (diff old vs new shared state)
  function flagToast(a, s) {
    if (!a || !s) return;
    const fa = flagsOf(a), fs = flagsOf(s);
    const nm = (c) => { const p = (s.players || []).find((x) => x.color === c); return p ? p.name : 'A player'; };
    const raised = fs.filter((c) => fa.indexOf(c) < 0), lowered = fa.filter((c) => fs.indexOf(c) < 0);
    if (raised.length) toast('🏳️ ' + raised.map(nm).join(', ') + (raised.length > 1 ? ' want to surrender — raised white flags' : ' wants to surrender — raised the white flag'));
    else if (lowered.length) toast(lowered.map(nm).join(', ') + (lowered.length > 1 ? ' are back in' : ' is back in'));
  }

  let renderedBoardKey = null;
  function render() {
    const tt = $('title');
    if (tt && !tt.classList.contains('hidden')) return;   // a menu/lobby is up -> never paint the board under it
    document.body.classList.add('ingame');   // board is showing -> portrait now forces the rotate gate
    document.body.classList.toggle('spectating', !!(online && !myColor));   // drives the spectator chrome
    document.body.classList.toggle('gameover', state.phase === 'ended');   // final-reveal hand bar layout
    renderPanels();
    $('banner').innerHTML = banner();
    // Static terrain is built once per game; only the dynamic layer (pieces, roads,
    // robber, placement spots) is rebuilt each action — so the terrain never reloads.
    const area = $('board-area');
    if (renderedBoardKey !== state.id || !$('board') || !$('board-dyn')) {
      area.innerHTML = boardSVG('static') + boardSVG('dynamic');
      renderedBoardKey = state.id;
    } else {
      $('board-dyn').outerHTML = boardSVG('dynamic');   // replaces only the dynamic SVG
    }
    $('board-dyn').addEventListener('click', onBoardClick);
    $('board-dyn').addEventListener('pointerdown', startRobberDrag);   // drag the robber on a 7
    $('hand').innerHTML = handBar();
    // actions: in roll/main the radial menu holds them (bottom stays clear);
    // in setup / guided sub-states show the hint at the bottom.
    const tp = state.turnPhase;
    // The radial is the universal in-game menu: always available (so Leave/Exit is always
    // reachable, including off-turn and for spectators); it pulses only when it's your
    // turn to act, and the build/trade/end/dev actions only appear then.
    const radialPhase = state.phase === 'play' && tp === 'main' && isMyTurn();
    $('radialwrap').innerHTML = radialButtons();
    // Resolve the trade / surrender overlays FIRST: hideTab (below) keys off whether an overlay is
    // open, so a just-completed trade must close its overlay before we decide the radial tab's
    // visibility — otherwise the radial entry point stays hidden after every trade.
    syncTradeUI();      // show/refresh/close the pending-trade overlays off shared state
    // the cards screen opened on someone else's turn becomes playable the moment it's mine (and vice versa)
    if ($('overlay').classList.contains('devmode') && !$('devconfirm') && ui.devView !== undefined) {
      if (isMyTurn() && state.phase === 'play' && state.turnPhase !== 'main' && state.turnPhase !== 'roll') hideOverlay();   // the robber etc. needs the board
      else if (ui.devView !== devViewOnly()) openDev();
    }
    syncSurrenderUI();  // show/refresh/close the surrender vote off shared state
    // hide the radial tab during forced, uninterruptible steps (placing the robber, the
    // ✓/✗ confirm, picking a steal victim) and behind any open dialog/menu
    // picking a spot for an OPTIONAL build (Build menu, turnPhase 'main') — not forced placements
    // (setup, road-building card) where there's nothing to cancel. Drives the lone-✗ cancel affordance.
    const placing = state.phase === 'play' && state.turnPhase === 'main'
      && (ui.mode === 'placeSettlement' || ui.mode === 'placeCity' || ui.mode === 'placeRoad');
    const hideTab = !!ui.confirm || placing || ui.mode === 'moveRobber' || ui.mode === 'steal' || !$('overlay').classList.contains('hidden');
    $('radialtab').classList.toggle('hidden', hideTab || state.phase === 'ended');
    $('trophytab').classList.toggle('hidden', hideTab || state.phase !== 'ended');   // game over: reopen the results
    $('settingstab').classList.add('hidden');   // settings + dice stats live in the radial's arc now
    $('radialtab').classList.toggle('pulse', radialPhase && !hideTab);
    const endWas = !$('endtab').classList.contains('hidden');
    if (radialPhase && !hideTab) $('endtab').classList.remove('hidden'); else endHide();   // End turn beside ←, your turn after the roll only
    if (endWas !== !$('endtab').classList.contains('hidden')) placeWatchersSoon();
    $('dicetab').classList.add('hidden');
    // ✓/✗ once a spot is chosen; a lone ✗ while still choosing (so you can back out of the build)
    $('confirmbar').classList.toggle('hidden', !ui.confirm && !placing);
    $('cfm-yes').classList.toggle('hidden', !ui.confirm);
    justPlaced = null;  // pop-in only plays on the render right after placement
    $('leavetab').classList.add('hidden');   // exit lives in the radial menu now
    // the "show game map" roll prompt only belongs in your own pre-roll phase
    if (!(state.phase === 'play' && tp === 'roll' && isMyTurn())) hideRollPrompt();
    if (!ARCHIVE) startMusic();       // keep the playlist going in-game (no-op if off / already playing)
    if (rpsActive()) syncRps();
  }

  // the radial cluster: your four actions around a centre close button, plus a small arc of
  // utilities (Settings, Dice stats, Leave) just outside it on the left
  const UTIL_ICON = {
    settings: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="6.6" fill="none" stroke="#f0dcb0" stroke-width="3.4" stroke-dasharray="2.6 2.6"/><circle cx="10" cy="10" r="5.2" fill="#f0dcb0"/><circle cx="10" cy="10" r="2.1" fill="#151515"/></svg>',
    dice: '<svg viewBox="0 0 20 20" fill="#e9c45a"><rect x="2.5" y="10" width="4" height="7" rx="1"/><rect x="8" y="4" width="4" height="13" rx="1"/><rect x="13.5" y="8" width="4" height="9" rx="1"/></svg>',
    exit: '<svg viewBox="0 0 20 20" fill="none" stroke="#ff9d8f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 3.5H5.5v13H11"/><path d="M9 10h8M14 7l3 3-3 3"/></svg>',
  };
  function radialButtons() {
    const R = 72;
    // build/trade/end only on your turn's main phase; Cards any time during play (view-only off-turn)
    const canAct = state.phase === 'play' && state.turnPhase === 'main' && isMyTurn();
    const hasHand = state.phase === 'play' && (!online || !!myColor);
    let html = `<button class="radbtn center" onclick="CATAN.closeRadial()"><img src="${HUDP}radial/close.png" alt="close"></button>`;
    if (hasHand) {
      [{ k: 'build', label: 'Build', x: 0, y: -R, on: canAct },
       { k: 'trade', label: 'Trade', x: R, y: 0, on: canAct },
       { k: 'end', label: 'End turn', x: 0, y: R, on: canAct },
       { k: 'dev', label: 'Cards', x: -R, y: 0, on: true }].forEach((it) => {
        html += `<button class="radbtn${it.on ? '' : ' off'}" style="--x:${it.x}px;--y:${it.y}px" onclick="CATAN.radial('${it.k}')"><img src="${HUDP}radial/${it.k}.png" alt="${it.label}"></button>`;
      });
    }
    const utils = [{ k: 'settings', label: 'Settings', x: -167, y: -83, click: 'CATAN.closeRadial();CATAN.openSettings()' }];
    if (state.phase === 'play') utils.push({ k: 'dice', label: 'Dice stats', x: -196, y: 0, click: 'CATAN.closeRadial();CATAN.openDiceStats()' });
    utils.push({ k: 'exit', label: (online && !myColor) ? 'Stop' : 'Leave', x: -167, y: 83, click: 'CATAN.closeRadial();CATAN.exitGame()' });
    utils.forEach((u) => {
      html += `<button class="radbtn util${u.k === 'exit' ? ' out' : ''}" style="--x:${u.x}px;--y:${u.y}px" onclick="${u.click}">${UTIL_ICON[u.k]}<span class="ulbl">${u.label}</span></button>`;
    });
    return html;
  }
  // End turn beside the ← menu button: the first tap arms it for 2 s (ring + "Tap again to end turn"), a second tap
  // inside that window ends the turn; otherwise it quietly settles back (guards against a stray tap)
  let endArm = 0;
  function endDisarm() { if (endArm) { clearTimeout(endArm); endArm = 0; } const e = $('endtab'); if (e) e.classList.remove('armed'); }
  function endHide() { endDisarm(); const e = $('endtab'); if (e) e.classList.add('hidden'); }
  function endTap() {
    const e = $('endtab');
    if (!state || state.phase !== 'play' || state.turnPhase !== 'main' || !isMyTurn() || ui.confirm) { endHide(); return; }
    if (endArm) { endDisarm(); window.CATAN.endTurn(); return; }
    e.classList.remove('armed'); void e.offsetWidth; e.classList.add('armed');   // restart the ring
    try { if (navigator.vibrate) navigator.vibrate(30); } catch (err) { }
    endArm = setTimeout(endDisarm, 2000);
  }
  function closeRadial() {
    const r = $('radialroot');
    r.classList.remove('open');
    setTimeout(() => r.classList.add('hidden'), 180);
  }

  window.CATAN = {
    roll: () => { animateDice = true; dispatch({ type: 'rollDice' }); },
    // start-of-turn "Question" dialog: play the knight first, just roll, or peek at the map
    qKnight: () => { ui.knightDismissed = false; hideRollPrompt(); hideOverlay(); dispatch({ type: 'playKnight' }); },
    qRoll: () => { hideOverlay(); doAutoRoll(); },
    qMap: () => { ui.knightDismissed = true; hideOverlay(); render(); showRollPrompt(); },
    qReopen: () => { ui.knightDismissed = false; hideRollPrompt(); showKnightQuestion(); },
    devBoughtOk: () => { hideOverlay(); render(); },
    endTurn: () => dispatch({ type: 'endTurn' }),
    buyDev: () => dispatch({ type: 'buyDevCard' }),
    playKnight: () => dispatch({ type: 'playKnight' }),
    build: (mode) => { hideOverlay(); ui.mode = mode; ui.confirm = null; render(); if (mode === 'placeCity') toast('Tap a settlement to upgrade'); else if (mode === 'placeSettlement') toast('Tap a highlighted spot'); },
    confirmPlace: () => { const c = ui.confirm; if (!c) return; ui.confirm = null; skipRobberFly = !!c.dragged; dispatch(c.action, c.color); skipRobberFly = false; },
    cancelPlace: () => {
      if (ui.confirm) { ui.confirm = null; render(); }   // a spot was chosen -> back to choosing
      else { ui.mode = 'idle'; render(); }                // still choosing -> abort the build, back to the board
    },
    openDev, openTrade, openMonopoly, openYoP,
    openSettings,
    wt: () => { if (WT.live) wtStop(); else wtStart(); },
    wtListen: () => wtListen(),
    setToggle: (key) => { SETTINGS[key] = !SETTINGS[key]; saveSettings(); openSettings(); if (key === 'music') { if (SETTINGS.music) startMusic(); else stopMusic(); } if (key === 'sfx' || key === 'walkie') keepAudioSession(); if (key === 'walkie') { wtAnnounce(); if (!SETTINGS.walkie) wtHideListen(); voiceVolumes(); voiceSendState(); voiceRefresh(); } },
    musicNext: () => musicSkip(1),
    musicPrev: () => musicSkip(-1),
    setAnim: (v) => { SETTINGS.anim = v; saveSettings(); openSettings(); },
    // radial menu
    openRadial: () => {
      if (ui.knightDismissed) { window.CATAN.qReopen(); return; }   // X tab during Show game map → back to the question
      const r = $('radialroot'); r.classList.remove('hidden'); requestAnimationFrame(() => r.classList.add('open'));
    },
    closeRadial,
    endTap: () => endTap(),
    radial: (k) => {
      closeRadial();
      if (k === 'roll') window.CATAN.roll();
      else if (k === 'build') openBuildMenu();
      else if (k === 'trade') openTrade();
      else if (k === 'dev') openDev();
      else if (k === 'end') window.CATAN.endTurn();
    },
    close: () => { hideOverlay(); render(); },
    openDiceStats: (from) => openDiceStats(from),
    openPast: (gid) => openPastGame(decodeURIComponent(gid)).catch(() => { toast("Couldn't open that game"); if (ARCHIVE && !NET.started) closePastGame(); }),
    closePast: () => closePastGame(),
    endAbsent: () => { const a = absentColors(); if (a.length) endByQuit(a).catch(() => { }); },
    diceDetail: (t) => diceDetail(t),
    diceBack: () => showVictory(true),
    openEmojiTray: () => openEmojiTray(),
    rmPropose: () => rmPropose(),
    rps: (v) => rpsPick(v),
    pkToggle: (i) => pokerToggle(i),
    pkSwap: () => pokerSwap(),
    pkLegend: () => { rpsLocal.legend = !rpsLocal.legend; syncRps(true); },
    rpsChoose: (k) => rpsChoose(k),
    robberInfo: () => { const by = state && state.robberBy; if (!by) return; const v = state.robberVictim; toast(`${nameOf(by)} put the robber here${v ? ` and robbed ${nameOf(v)}` : ''}`); },
    robberies: (c) => openRobberies(c),
    luck: (c) => openLuck(c),
    coach: (a) => coachAct(a),
    tipsAgain: () => { SETTINGS.seen = []; saveSettings(); hideOverlay(); if (state && state.phase === 'play') { afterAction(); render(); } },   // replays the one-time tours
    gg: () => sayGG(),
    rmVote: (v) => rmVote(v),
    rmCancel: () => rmCancel(),
    podPick: (c) => podPick(c),
    practiceBotAsk: () => practiceBotAsk(),
    qvVote: (y) => qvVote(!!y),
    poke: () => poke(),
    emo: (e) => { sendEmoji(e); bumpTray(); },
    emoMore: () => { closeEmojiTray(); openQuickChat(); },
    openTray: (m) => openTray(m),
    trayText: (i) => { if (Date.now() - traySwipedAt < 400) return; const m = AUTH.quickList()[i]; if (!m) return; closeEmojiTray(); quickSend(m); },
    traySend: () => { const el = $('etType'), v = (el && el.value || '').trim(); if (!v) return; closeEmojiTray(); sendBroadcastText(v); },
    trayBump: () => bumpTray(),
    trayVoice: () => {   // straight into recording (VOICE.start must begin inside this tap on iOS)
      closeEmojiTray();
      showOverlay(`<h3>Voice note</h3><button id="qcmic" class="qcmic">🎤 <span>Tap to record a voice note</span></button><button class="btn ghost full" onclick="CATAN.close()">Close</button>`);
      attachMic(); startRecUI();
    },
    trayEdit: () => trayEdit(),
    trayDone: () => { const t = $('emotray'); trayDraft = null; if (t) { trayMain(t); bumpTray(); } },
    trayAdd: () => trayAdd(),
    trayPick: (e) => trayPick(e),
    trayAddText: () => {
      const el = $('etNew'), v = (el && el.value || '').trim().slice(0, 50); if (!v || !trayDraft) return;
      if (trayDraft.t.length >= 16) { toast('Max 16 texts'); return; }
      trayDraft.t.push(v); saveTrayTexts(); trayEdit(); const n = $('etNew'); if (n) n.focus();
    },
    trayReset: () => {   // the open tray's list only
      if (!trayDraft) return;
      if (trayMode === 'emo') { trayDraft.e = EMOJI_DEFAULT.split(' '); saveTrayEmojis(); } else { trayDraft.t = DEFAULT_QUICK_MSGS.slice(); saveTrayTexts(); }
      trayEdit();
    },
    viewBoard: () => { endView = true; hideOverlay(); render(); syncRmBar(); },   // dismiss the victory to study the final board
    showResults: () => { if (state && state.phase === 'ended') showVictory(true); },
    bannerTap: () => { if (state && state.phase === 'ended' && $('overlay').classList.contains('hidden')) showVictory(true); },
    dev: (c) => { hideOverlay(); if (c === 'knight') dispatch({ type: 'playKnight' }); else if (c === 'road_building') dispatch({ type: 'playRoadBuilding' }); else if (c === 'year_of_plenty') openYoP(); else if (c === 'monopoly') openMonopoly(); },
    // dev-cards carousel
    devTap: (act) => devAct(act),
    devOk: () => devAct(($('devok') || {}).dataset ? $('devok').dataset.act : ''),
    devFocus: () => devFocus(),
    devScroll: (dir) => { const s = $('devstrip'); if (!s) return; const card = s.querySelector('.devcard2'); const stride = card ? card.offsetWidth + 18 : 200; s.scrollBy({ left: dir * stride, behavior: 'smooth' }); },
    devCancelPlay: () => { const el = $('devconfirm'); if (el) el.remove(); },
    yopCancel: () => { ui.yop = null; hideOverlay(); render(); },
    yopSubmit: () => { const sel = ui.yop || {}, picks = []; RES.forEach((r) => { for (let i = 0; i < (sel[r] || 0); i++) picks.push(r); }); if (picks.length !== 2) return; hideOverlay(); dispatch({ type: 'playYearOfPlenty', resources: [picks[0], picks[1]] }); },
    mono: (r) => { hideOverlay(); dispatch({ type: 'playMonopoly', resource: r }); },
    // switch target (players <-> bank) in place — no sheet rebuild / re-animation
    tradeMode: (m) => tradeSetMode(m),
    // one step toward give (dir +1) or want (dir -1) on a resource; swipe does the same
    tStep: (r, dir) => tradeStep(r, dir),
    tradeConfirmTrade: () => { if (!tradeValid()) return; if (tBankMode()) window.CATAN.tradeBank(); else window.CATAN.tradeSend(); },
    tradeSend: () => { const t = ui.trade, give = {}, want = {}; RES.forEach((r) => { if (t.give[r]) give[r] = t.give[r]; if (t.want[r]) want[r] = t.want[r]; }); dispatch({ type: 'offerTrade', give, want }); },
    tradeBank: () => {
      const t = ui.trade, color = activeColor();
      const giveUnits = [], wantCards = [];
      RES.forEach((r) => { const u = Math.round(t.give[r] / bankRatio(color, r)); for (let i = 0; i < u; i++) giveUnits.push(r); });
      RES.forEach((r) => { for (let i = 0; i < t.want[r]; i++) wantCards.push(r); });
      if (!wantCards.length || giveUnits.length !== wantCards.length) return;
      // v250: the whole exchange is ONE move (bankExchange), saved once: all of it lands or none of it. It used to be one
      // move per card received, each saved separately, so a dropped save could leave half an exchange done.
      // Apply FIRST (same synchronous tick, so the new count never paints), THEN hold the count and fly so it ticks down/up.
      const give = {}, want = {}; RES.forEach((r) => { if (t.give[r]) give[r] = t.give[r]; if (t.want[r]) want[r] = t.want[r]; });
      const check = C.applyAction(state, { type: 'bankExchange', give, want }, color);
      if (!check.ok && !/Unknown/.test(check.error)) { toast(check.error); return; }   // refused: keep the sheet open to fix it
      ui.tradeView = null; hideOverlay();
      if (check.ok) dispatch({ type: 'bankExchange', give, want });
      else for (let i = 0; i < wantCards.length; i++) dispatch({ type: 'bankTrade', give: giveUnits[i], want: wantCards[i] });   // an older cached engine
      RES.forEach((r) => { lagOut(color, r, t.give[r] || 0); lagIn(color, r, t.want[r] || 0); }); renderCounts();
      showBankFly(color, t.give, t.want);
    },
    tradeClose: () => { ui.tradeView = null; hideOverlay(); render(); },
    tradeAccept: () => dispatch({ type: 'acceptTrade', tid: seenTid() }, online ? myColor : activeColor()),
    tradeDecline: () => dispatch({ type: 'declineTrade', tid: seenTid() }, online ? myColor : activeColor()),
    tradeAs: (kind, color) => dispatch({ type: kind === 'accept' ? 'acceptTrade' : 'declineTrade' }, color),  // hotseat: respond as a player
    tradeConfirm: (c) => { ui.tradeSel = null; const pt = state.pendingTrade || {}; dispatch({ type: 'confirmTrade', with: c, tid: pt.id, cv: pt.id != null ? (((pt.counters || {})[c] || {}).v || 0) : undefined }, online ? myColor : activeColor()); },
    tradeViewResponse: (c) => { ui.tradeSel = c; render(); },   // offerer taps a corner to review/confirm that response
    tradeCancel: () => dispatch({ type: 'cancelTrade' }),
    // responder ✓: unchanged from the offer -> accept; adjusted -> counter (offerer's frame: give = my
    // receive = ui.trade.want; want = my give = ui.trade.give)
    tradeRespSend: () => {
      const t = ui.trade, pt = state.pendingTrade; if (!t || !pt) return;
      const give = {}, want = {};
      RES.forEach((r) => { if (t.want[r]) give[r] = t.want[r]; if (t.give[r]) want[r] = t.give[r]; });
      const unchanged = RES.every((r) => (give[r] || 0) === (pt.give[r] || 0) && (want[r] || 0) === (pt.want[r] || 0));
      dispatch(unchanged ? { type: 'acceptTrade', tid: seenTid() } : { type: 'counterTrade', give, want, tid: seenTid() }, online ? myColor : activeColor());
    },
    tradeRespDecline: () => dispatch({ type: 'declineTrade', tid: seenTid() }, online ? myColor : activeColor()),
    tradeAutoDecline: () => { ui.autoDeclineIdx = state.currentPlayerIndex; dispatch({ type: 'declineTrade', tid: seenTid() }, online ? myColor : activeColor()); },
    tradeReoffer: () => { dispatch({ type: 'cancelTrade' }); openTrade(); },   // drop the offer + reopen the builder
    steal: (c) => { hideOverlay(); dispatch({ type: 'steal', victim: c }, activeColor()); },
    disc: (r, d) => { const s = ui.pending, p = state.players.find((x) => x.color === s.color), next = s.sel[r] + d, total = RES.reduce((n, x) => n + s.sel[x], 0); if (next < 0 || next > p.resources[r]) return; if (d > 0 && total >= s.need) return; s.sel[r] = next; renderDiscard(); },
    discSubmit: () => { const s = ui.pending; hideOverlay(); RES.forEach((r) => lagOut(s.color, r, s.sel[r] || 0)); showDiscardFly(s.color, s.sel); dispatch({ type: 'discard', resources: s.sel }, s.color); },
    _boardSVG: () => boardSVG(),
  };

  const SEAT_COLORS = ['red', 'blue', 'green', 'yellow', 'purple', 'black'];   // 5th and 6th seats: purple, black
  // Seat-color assignment honouring player preferences (profile -> presence `pref`).
  // Each contested color goes to ONE random claimant; everyone else draws from the
  // remaining colors in seat order. Runs only on the host (single writer), so plain
  // Math.random is safe — the result ships to everyone in the game row.
  function assignSeatColors(seated) {
    const byId = {}, taken = new Set();
    const wants = {};   // color -> [ids that asked for it]
    seated.forEach((p) => { if (p.pref && SEAT_COLORS.includes(p.pref)) (wants[p.pref] = wants[p.pref] || []).push(p.id); });
    for (const c of SEAT_COLORS) {
      const w = wants[c]; if (!w || !w.length) continue;
      byId[w[(Math.random() * w.length) | 0]] = c;   // random winner among the claimants
      taken.add(c);
    }
    const rest = SEAT_COLORS.filter((c) => !taken.has(c));
    seated.forEach((p) => { if (!byId[p.id]) byId[p.id] = rest.shift(); });
    return byId;
  }
  // win target by player count — mirrors the engine's targetForCount (2p is a 15-pt house rule)
  function targetForN(n) { return n === 2 ? 15 : n === 3 ? 13 : n === 4 ? 11 : 10; }
  // Scale the New Game card so the whole title screen always fits the viewport,
  // on any device, without scrolling or clipping.
  function fitTitle() {
    const title = $('title'); if (!title || title.classList.contains('hidden')) return;
    const body = title.querySelector('.t-body'), card = title.querySelector('.t-card');
    if (!body || !card) return;
    card.style.transform = 'none';
    // scale the card to FILL the body — up or down — bounded by both height and width
    // so it uses the landscape space instead of sitting small with dead margins.
    // leave real breathing room top+bottom so the card's last row (e.g. the lobby
    // footer) never lands at the very screen edge / iOS home-indicator zone, where taps
    // are unreliable or absorbed by the system.
    const sH = (body.clientHeight - 48) / card.offsetHeight;
    const sW = (body.clientWidth - 16) / card.offsetWidth;
    // Never shrink content (and its tap targets) below 90% to make it fit — past that the
    // card BODY SCROLLS instead (t-body overflow-y + the card's auto-margins handle it).
    const s = Math.max(0.9, Math.min(sH, sW, 1.7));
    card.style.transform = 'scale(' + s.toFixed(3) + ')';
  }
  // Recompute the fit several times after a (re)launch: the web font and the iOS PWA
  // viewport both settle a beat AFTER first paint. If we only measured once on the first
  // frame we'd sometimes catch a too-small card / too-tall viewport and over-scale to the
  // 1.7x cap (the "launches zoomed-in, needs a refresh" bug). Re-measuring on fonts-ready,
  // window load, and a couple of short delays self-corrects without a manual refresh.
  function scheduleFit() {
    requestAnimationFrame(fitTitle);
    setTimeout(fitTitle, 120);
    setTimeout(fitTitle, 400);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitTitle).catch(() => {});
  }
  // iPhone home-screen app: iOS reports (and only draws) a viewport shorter than the real screen by the status-bar
  // strip, so the bottom of the screen is out of reach. Measure that missing strip; the lobby's tab bar then drops
  // the safe-area padding it no longer needs (the cut-off line already sits above the home bar), and the strip
  // below is painted in the tab bar's colour so it reads as one bar down to the edge.
  // Running inside rotate.html's frame (the sideways board, every player since v234). The host page keeps the frame
  // inside the safe area, so the iPhone viewport fix and the camera-cutout nudges below stay off in here.
  const FRAMED = (function () { try { return window.top !== window; } catch (_) { return true; } })();
  if (FRAMED) document.documentElement.classList.add('framed');   // v233: safe-area margins are zero in here (index.html --sa-*)
  function fitAppHeight() {
    const root = document.documentElement;
    if (FRAMED || window.navigator.standalone !== true) { root.classList.remove('ios-pwa'); return; }   // only the iOS home-screen app
    // v244: the correction (screen height minus innerHeight, item 21) only applies while the page runs UNDER the status
    // bar (translucent style, top inset > 0). An icon added with the opaque style (v243 meta) starts below the bar, top
    // inset 0, and iOS withholds nothing at the bottom. The style is baked in per install, so both cases exist.
    const portrait = window.matchMedia ? window.matchMedia('(orientation: portrait)').matches : window.innerHeight > window.innerWidth;
    const h = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
    const saT = parseFloat(getComputedStyle(root).getPropertyValue('--sa-t')) || 0;
    root.style.setProperty('--vp-gap', (saT > 0 ? Math.max(0, h - window.innerHeight) : 0) + 'px'); root.classList.add('ios-pwa');
  }
  fitAppHeight();
  window.addEventListener('resize', fitAppHeight);
  window.addEventListener('orientationchange', () => setTimeout(fitAppHeight, 80));
  // v225: in landscape the camera cutout (notch / Dynamic Island / punch-hole) is mid-height on one side edge.
  // Mark which side, so the few things that live mid-height on an edge (the round menu button) step away from it.
  // window.orientation: 90 = turned so the phone's top is on the left; -90 = on the right.
  let HOST_ORIENT = 0;   // v240: the host page's window.orientation (the frame itself can't read it reliably)
  function markCutSide() {
    let a = FRAMED ? HOST_ORIENT : (typeof window.orientation === 'number' ? window.orientation : (screen.orientation && typeof screen.orientation.angle === 'number' ? (screen.orientation.angle === 270 ? -90 : screen.orientation.angle) : 0));   // v240: framed = what the host told us (0 while turned)
    // v248: the iPhone home-screen app reports window.orientation 0 and screen.orientation "portrait-primary/0" in
    // landscape (measured on Karim's 16 Pro), while its side insets are symmetric (62/62): the camera side cannot be
    // known. Then, in landscape with a cutout, step the edge buttons in on BOTH sides (not on the turned board: there
    // the host already placed the frame and the inset is the home-indicator strip, handled by html.sideturned).
    const cs = getComputedStyle(document.documentElement), insL = parseFloat(cs.getPropertyValue('--sa-l')) || 0, insR = parseFloat(cs.getPropertyValue('--sa-r')) || 0;
    const unknown = a === 0 && window.innerWidth > window.innerHeight && (insL > 0 || insR > 0) && !document.documentElement.classList.contains('sideturned');
    document.body.classList.toggle('cut-l', a === 90 || unknown);
    document.body.classList.toggle('cut-r', a === -90 || unknown);
  }
  markCutSide();
  window.addEventListener('orientationchange', () => setTimeout(markCutSide, 60));
  // Sideways board (v230, every player since v234; HANDOVER §8 items 63-67). rotate.html hosts the app in a frame and
  // turns it 90 degrees while the board is up and the phone is upright, so nobody has to rotate the phone. Framed: tell
  // the host who is signed in and whether the board is showing. Not framed: signing in here moves you to rotate.html
  // (only from the plain lobby, never from a room or a game); index.html's head script does the same at launch.
  // v237: staged rollout. Anyone signed in, unless voice-config.json carries "sidewaysOnly": [names]; then only those
  // players get the turned board (the others run unturned in the frame, i.e. like the plain page). Before the config
  // has been read nobody is sent to rotate.html. index.html's head script only redirects at launch when the cached answer
  // (localStorage catanSideOK) is '1'; otherwise sidewaysSync moves an allowed player over from the lobby.
  function sidewaysUser() {
    if (!(AUTH.me && String(AUTH.me.name || '').trim())) return false;
    const c = LIVE.cfg; if (!c) return false;
    if (Array.isArray(c.sidewaysOnly) && !c.sidewaysOnly.some((n) => String(n).toLowerCase() === String(AUTH.me.name).toLowerCase())) return false;
    return true;
  }
  let sideSig = '';
  function sidewaysSync() {
    const ingame = document.body.classList.contains('ingame');
    if (AUTH.me && LIVE.cfg) { try { localStorage.setItem('catanSideOK', sidewaysUser() ? '1' : '0'); } catch (_) { } }
    if (FRAMED) {
      const user = sidewaysUser() ? AUTH.me.name : null, inlobby = document.body.classList.contains('inlobby'), sig = ingame + '|' + user + '|' + inlobby;
      if (sig === sideSig) return; sideSig = sig;
      try { window.parent.postMessage({ catanSideways: 1, ingame, user, inlobby }, location.origin); } catch (_) { }   // v241: inlobby -> the host paints the strip under the short viewport in the tab bar's colour
      return;
    }
    if (sidewaysUser() && !ingame && /^https?:$/.test(location.protocol) && !LOBBY.table && !NET.started) location.replace('rotate.html');
  }
  window.CATAN.sideFlip = () => {
    try { localStorage.setItem('catanSideFlip', localStorage.getItem('catanSideFlip') === '1' ? '0' : '1'); } catch (_) { }
    try { window.parent.postMessage({ catanSideways: 1, ingame: document.body.classList.contains('ingame'), user: sidewaysUser() ? AUTH.me.name : null, inlobby: document.body.classList.contains('inlobby'), flipped: 1 }, location.origin); } catch (_) { }
  };
  setInterval(sidewaysSync, 1000);
  if (FRAMED) window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== window.parent || !e.data || e.data.catanSideAngle === undefined) return;
    const a = e.data.catanSideAngle === 90 || e.data.catanSideAngle === -90 ? e.data.catanSideAngle : 0;
    document.documentElement.classList.toggle('sideturned', a !== 0);   // v237: the phone's up/down is the game's sideways (touch-action axes swap)
    if (a !== SIDE_ANGLE) { SIDE_ANGLE = a; voiceSendState(); }
    // v240: unturned, the frame fills the screen and we lay out against the host's real insets (html.framed zeroes
    // them by default, which is right only while the host keeps the turned frame inside the safe area)
    const root = document.documentElement, sa = e.data.sa || {};
    ['t', 'r', 'b', 'l'].forEach((k) => { if (typeof sa[k] === 'number') root.style.setProperty('--sa-' + k, sa[k] + 'px'); else root.style.removeProperty('--sa-' + k); });   // v246: turned too (the home-indicator side)
    if (!a && e.data.standalone) { root.style.setProperty('--vp-gap', (e.data.gap || 0) + 'px'); root.classList.add('ios-pwa'); } else { root.style.removeProperty('--vp-gap'); root.classList.remove('ios-pwa'); }
    HOST_ORIENT = a ? 0 : (typeof e.data.orient === 'number' ? e.data.orient : 0);
    markCutSide();
  });
  if (window.MutationObserver) { try { new MutationObserver(() => sidewaysSync()).observe(document.body, { attributes: true, attributeFilter: ['class'] }); } catch (_) { } }
  window.addEventListener('resize', markCutSide);
  window.addEventListener('pageshow', fitAppHeight);
  window.addEventListener('resize', fitTitle);
  window.addEventListener('load', scheduleFit);
  window.addEventListener('pageshow', scheduleFit);            // PWA resume / bfcache restore
  window.addEventListener('orientationchange', () => setTimeout(fitTitle, 80));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fitTitle);
  // A direct landscape launch fires no resize/orientationchange, so the early fits run
  // against an unsettled viewport (card scaled too small -> wood shows below it). Watch
  // the title box and re-fit the moment iOS settles it to the real viewport size.
  if (window.ResizeObserver) { try { new ResizeObserver(() => fitTitle()).observe($('title')); } catch (_) {} }

  // ---- board zoom (pinch / drag / wheel / double-tap) ----------------------
  // Only the island (#board-area) is transformed; every HUD layer is a sibling,
  // so the corners and resource bar stay pinned. The browser's own page-zoom is
  // suppressed (touch-action:none + gesture preventDefault) so we own the gesture.
  const zoom = { s: 1, tx: 0, ty: 0, swallowClick: false };
  const MAXZ = 3;
  let zArea = null, zStage = null;
  const zPts = new Map();           // active pointers: id -> {x,y}
  let zPinch = null, zPan = null, zMoved = false, zDownTime = 0, zLastTap = 0, zLastTapX = 0, zLastTapY = 0;
  function zRect() { return (zStage || (zStage = $('app'))).getBoundingClientRect(); }
  function zApply(animate) {
    if (!zArea) return;
    zArea.style.transition = animate ? 'transform .26s ease' : 'none';
    zArea.style.transform = `translate(${zoom.tx.toFixed(2)}px,${zoom.ty.toFixed(2)}px) scale(${zoom.s.toFixed(4)})`;    placeWatchersSoon(); if (animate) setTimeout(placeWatchersSoon, 300);   // the watchers follow the island, or fade while zoomed in
  }
  function zClamp() {
    const r = zRect(), W = r.width, H = r.height;
    if (zoom.s < 1) zoom.s = 1;
    const s = zoom.s;
    // The #board layers span local [-0.5·W, 1.5·W] × [-0.5·H, 1.5·H] (2x, centred).
    // translate(t)·scale(s) maps that edge to t ∓ 0.5·s·W / t + 1.5·s·W, so keeping the
    // viewport fully over water means t ∈ [W(1−1.5s), 0.5·s·W] (and likewise vertically).
    // That structural range is exactly "half the island off" at s=1, and opens up as you
    // pinch in — so you can always drag but never expose the bare ocean backdrop.
    const txLo = W * (1 - 1.5 * s), txHi = 0.5 * s * W;
    const tyLo = H * (1 - 1.5 * s), tyHi = 0.5 * s * H;
    // Vertical: full structural slack — up to half the island can slide off the top/bottom.
    zoom.ty = Math.min(tyHi, Math.max(tyLo, zoom.ty));
    // Horizontal: keep the whole island (+ its port badges) on screen at the default zoom,
    // a touch stricter than just-touching. Relax by the pinch overscroll so a zoomed-in
    // board can still be dragged side to side.
    const base = Math.min(W, H) / VB_HALF;              // px per board unit at s = 1
    const islandHalfPx = (boardHalfW + 1.0) * base;     // +1 unit of slack for the ports
    const txCap = Math.max(0, (W / 2 - islandHalfPx) * 0.8) + Math.max(0, s - 1) * W;
    zoom.tx = Math.min(Math.min(txHi, txCap), Math.max(Math.max(txLo, -txCap), zoom.tx));
  }
  // zoom toward a focal screen point, keeping the content under it fixed
  function zoomTo(newS, fx, fy) {
    const r = zRect();
    newS = Math.min(MAXZ, Math.max(1, newS));
    const lx = fx - r.left, ly = fy - r.top;            // focal in stage-local px
    const cx = (lx - zoom.tx) / zoom.s, cy = (ly - zoom.ty) / zoom.s; // content point under focal
    zoom.s = newS; zoom.tx = lx - newS * cx; zoom.ty = ly - newS * cy;
    zClamp(); zApply(false);
  }
  function resetZoom() { zoom.s = 1; zoom.tx = 0; zoom.ty = 0; zApply(true); if (ui.confirm) { ui.confirm = null; render(); } }

  // ---- cinematic auto-zoom: pan the camera to where the action is, hold, ease back home ----
  // Gated per-device on SETTINGS.autozoom; any manual pan/pinch/wheel supersedes a running tour.
  const CINE_Z_HEX = 2.2, CINE_Z_SPOT = 2.7, CINE_MS = 1100;   // slow, smooth glide
  let cineToken = 0, cineRunning = false;
  function cineSleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
  function cineApply(ms) {
    if (!zArea) return;
    zArea.style.transition = 'transform ' + ms + 'ms cubic-bezier(.45,.05,.55,.95)';   // gentle ease-in-out
    zArea.style.transform = `translate(${zoom.tx.toFixed(2)}px,${zoom.ty.toFixed(2)}px) scale(${zoom.s.toFixed(4)})`;    placeWatchersSoon(); setTimeout(placeWatchersSoon, ms + 40);
  }
  // identity-space content coords (stage px at zoom=1) of any SVG point, robust to the current transform
  function svgContentPoint(sx, sy) {
    const svg = $('board'); if (!svg || !svg.getScreenCTM) return null;
    const m = svg.getScreenCTM(); if (!m) return null;
    const pt = svg.createSVGPoint(); pt.x = sx; pt.y = sy;
    const s = pt.matrixTransform(m), r = zRect();
    return { x: (s.x - r.left - zoom.tx) / zoom.s, y: (s.y - r.top - zoom.ty) / zoom.s };
  }
  function hexContent(id) { const h = state.board.hexes[id]; return h ? svgContentPoint(h.cx, h.cy) : null; }
  function vertContent(id) { return svgContentPoint(vX(id), vY(id)); }
  function edgeContent(id) { const e = state.board.edges[id]; if (!e) return null; const v = e.v; return svgContentPoint((vX(v[0]) + vX(v[1])) / 2, (vY(v[0]) + vY(v[1])) / 2); }
  function cameraTo(c, scale, ms) {
    if (!c) return;
    const r = zRect();
    zoom.s = Math.min(MAXZ, Math.max(1, scale));
    zoom.tx = r.width / 2 - zoom.s * c.x; zoom.ty = r.height / 2 - zoom.s * c.y;
    zClamp(); cineApply(aDur(ms));   // aDur so the glide scales with anim-speed, matching the fly delays
  }
  function cameraHome(ms) { zoom.s = 1; zoom.tx = 0; zoom.ty = 0; cineApply(aDur(ms)); }
  // translate only — keep the current zoom scale (a true pan). At full-board view this is a no-op.
  function cameraPanTo(c, ms) { if (!c) return; const r = zRect(); zoom.tx = r.width / 2 - zoom.s * c.x; zoom.ty = r.height / 2 - zoom.s * c.y; zClamp(); cineApply(aDur(ms)); }
  // auto-zoom is on for this device and no Monopoly show is on screen (Karim: no auto-zoom during a Monopoly)
  function cineOK() { return SETTINGS.autozoom && !document.querySelector('.monoshow'); }
  // a Monopoly starts: drop a running auto-zoom and glide back to the whole board (a manual zoom is left alone)
  function monoCamHome() { if (cineRunning) { cancelCine(); cameraHome(CINE_MS); } }
  function cancelCine() { if (cineRunning) { cineToken++; cineRunning = false; clearLag(); } }   // a manual gesture takes over; snap counts to true totals
  // run an async camera sequence; a newer sequence or a manual gesture (both bump cineToken) supersedes it
  async function runCine(seq, opts) {
    if (!cineOK() || !zArea) return;
    const my = ++cineToken; cineRunning = true;
    const alive = () => my === cineToken;
    try { await seq(alive); } catch (_) { }
    if (alive()) { if (!(opts && opts.stay)) cameraHome(CINE_MS); cineRunning = false; }   // glide back out unless asked to hold the frame
  }
  // fly one producing hex's resources to the owners' panels (used as the roll tour lands on each hex)
  // base[hexId] = the hex's identity-space centre (captured before the tour zoomed). We derive the
  // on-screen start from the zoom TARGET (zoom.s/tx/ty) rather than the live transform, so the cards
  // always launch from the terrain's settled centre even if read mid-glide.
  function flyHexProduction(group, base) {
    const c = base[group.hx.id]; if (!c) return;
    const r = zRect();
    const sx = r.left + zoom.tx + zoom.s * c.x, sy = r.top + zoom.ty + zoom.s * c.y;
    let delay = 0;
    for (const e of group.entries) {
      const pi = state.players.findIndex((p) => p.color === e.color);
      const panel = $('p-' + seatKey(pi)); if (!panel) continue;
      const pr = panel.getBoundingClientRect(), tx = pr.left + pr.width / 2, ty = pr.top + pr.height / 2;
      for (let k = 0; k < e.count; k++) { flyResource(e.resource, sx, sy, tx, ty, delay, () => landCard(e.color, e.resource)); delay += 230; }
    }
  }
  // roll: tour each producing hex in turn, flying its cards as the camera lands; else fly everything at once
  function cinematicRoll() {
    const map = productionMap();
    if (!cineOK() || !zArea || !map.length) { showResourceFly(); return; }
    const byHex = new Map();
    for (const e of map) { const g = byHex.get(e.hx.id) || { hx: e.hx, entries: [] }; g.entries.push(e); byHex.set(e.hx.id, g); }
    const groups = [...byHex.values()];
    const base = {};   // capture each producing hex's identity-space centre BEFORE the tour moves the camera
    for (const g of groups) base[g.hx.id] = hexContent(g.hx.id);
    runCine(async (alive) => {
      for (const g of groups) {
        if (!alive()) return;
        cameraTo(hexContent(g.hx.id), CINE_Z_HEX, CINE_MS);
        await cineSleep(aDur(CINE_MS + 80)); if (!alive()) return;   // let the glide settle before the cards fly
        flyHexProduction(g, base);
        await cineSleep(aDur(950)); if (!alive()) return;            // linger while the cards land, then glide to the next
      }
    });
  }
  function cinematicHex(id) { runCine(async () => { cameraTo(hexContent(id), CINE_Z_HEX, CINE_MS); await cineSleep(aDur(CINE_MS + 80)); }); }
  // 2nd setup settlement: one card flies in from each adjacent producing terrain, one at a time
  function flySettlementGrant(grant) {
    const svg = $('board'); if (!svg || !svg.getScreenCTM || !grant.items.length) return; const ctm = svg.getScreenCTM(); if (!ctm) return;
    const pi = state.players.findIndex((p) => p.color === grant.color);
    const panel = $('p-' + seatKey(pi)); if (!panel) return;
    const r = panel.getBoundingClientRect(), tx = r.left + r.width / 2, ty = r.top + r.height / 2;
    let delay = 0;
    for (const it of grant.items) {
      const pt = svg.createSVGPoint(); pt.x = it.hx.cx; pt.y = it.hx.cy;
      const sc = pt.matrixTransform(ctm); flyResource(it.resource, sc.x, sc.y, tx, ty, delay, () => landCard(grant.color, it.resource)); delay += aDur(430);   // sequence, one terrain at a time
    }
  }
  function cinematicPlace(kind, id, mine, grant) {
    const c = kind === 'e' ? edgeContent(id) : vertContent(id);
    const setup = state && state.phase === 'setup';
    // SETUP: a settlement and its road share ONE zoom-in — for the placer AND observers with auto-zoom
    // on. Zoom in on the settlement and HOLD (no zoom-out); glide back out only once the road lands.
    if (setup) {
      if (kind === 'e') { cancelCine(); cameraHome(CINE_MS); return; }   // road down -> now glide home
      // The 2nd-settlement starting cards MUST fly no matter what the camera does — dispatch
      // already held the counts (lagIn), and only the landing cards tick them back up. landCard
      // is a no-op once the lag was cleared, so flying after a cancel can't double-count.
      const flyGrant = () => { if (mine && grant && grant.items && grant.items.length) flySettlementGrant(grant); };
      // auto-zoom off (runCine would bail): no camera hold — just fly the cards at the current view
      if (!cineOK() || !zArea) { flyGrant(); return; }
      // settlement: hold. Don't cancelCine on the placer — that would wipe the grant-card lag set in
      // dispatch; a fresh runCine already supersedes any prior tour via its token.
      runCine(async (alive) => {
        cameraTo(c, CINE_Z_SPOT, CINE_MS);
        await cineSleep(aDur(CINE_MS + 80));
        flyGrant();   // even if superseded mid-glide — the cards still land and settle the counts
        if (!alive()) return;
        if (mine && grant && grant.items && grant.items.length) await cineSleep(aDur(grant.items.length * 430 + 450));   // linger while they stream in
      }, { stay: true });
      return;
    }
    // MAIN GAME: zoom in on the new piece, linger, then glide out — placer (brief) and observers (longer),
    // gated on SETTINGS.autozoom via runCine so anyone with auto-zoom off stays put.
    cancelCine();
    runCine(async (alive) => {
      cameraTo(c, CINE_Z_SPOT, CINE_MS);
      await cineSleep(aDur(CINE_MS + (mine ? 80 : 650))); if (!alive()) return;
    });
  }

  function zMid() { const a = [...zPts.values()]; return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 }; }
  function zDist() { const a = [...zPts.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
  function initBoardZoom() {
    zArea = $('board-area'); if (!zArea || zArea._zoomInit) return; zArea._zoomInit = true;
    zArea.addEventListener('pointerdown', (e) => {
      cancelCine();   // a touch on the board means the player wants control — drop any running auto-zoom
      if (zPts.size === 0) zoom.swallowClick = false;   // fresh gesture, clear stale flag
      zPts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      // NB: do NOT capture the pointer on a plain press. Capturing redirects the
      // follow-up `click` to #board-area, so it never reaches the placement handler
      // on #board (its child) — which silently broke tap/click-to-build on desktop.
      // We only capture once a real drag/pinch starts (see pointermove / 2nd pointer).
      if (zPts.size === 1) { zMoved = false; zDownTime = e.timeStamp; zPan = { x: e.clientX, y: e.clientY, tx: zoom.tx, ty: zoom.ty }; }
      else if (zPts.size === 2) {
        zPan = null; zPinch = { d: zDist(), s: zoom.s, tx: zoom.tx, ty: zoom.ty };
        for (const id of zPts.keys()) { try { zArea.setPointerCapture(id); } catch (_) { } }  // a pinch is a drag, capture is safe
      }
    });
    zArea.addEventListener('pointermove', (e) => {
      if (!zPts.has(e.pointerId)) return;
      zPts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (zPts.size >= 2 && zPinch) {
        const ratio = zDist() / (zPinch.d || 1), m = zMid();
        zoom.s = Math.min(MAXZ, Math.max(1, zPinch.s * ratio));
        const r = zRect(), lx = m.x - r.left, ly = m.y - r.top;
        const cx = (lx - zPinch.tx) / zPinch.s, cy = (ly - zPinch.ty) / zPinch.s;
        zoom.tx = lx - zoom.s * cx; zoom.ty = ly - zoom.s * cy;
        zClamp(); zApply(false); zMoved = true; e.preventDefault();
      } else if (zPts.size === 1 && zPan) {
        zoom.tx = zPan.tx + (e.clientX - zPan.x); zoom.ty = zPan.ty + (e.clientY - zPan.y);
        if (Math.abs(e.clientX - zPan.x) + Math.abs(e.clientY - zPan.y) > 6) {
          if (!zMoved) { try { zArea.setPointerCapture(e.pointerId); } catch (_) { } }  // became a drag: now capture
          zMoved = true;
        }
        zClamp(); zApply(false); e.preventDefault();
      }
    });
    const up = (e) => {
      if (!zPts.has(e.pointerId)) return;
      const wasOne = zPts.size === 1;
      zPts.delete(e.pointerId);
      if (zPts.size < 2) zPinch = null;
      if (zPts.size === 1) { const p = [...zPts.values()][0]; zPan = { x: p.x, y: p.y, tx: zoom.tx, ty: zoom.ty }; }
      if (zPts.size === 0) {
        if (zMoved) { zoom.swallowClick = true; }   // dragged/pinched -> not a placement
        else if (wasOne) {                          // a clean tap: check for double-tap
          const dt = e.timeStamp - zLastTap, near = Math.hypot(e.clientX - zLastTapX, e.clientY - zLastTapY) < 32;
          const offset = zoom.s > 1.02 || Math.abs(zoom.tx) > 1 || Math.abs(zoom.ty) > 1;
          if (dt < 300 && near && offset) { resetZoom(); zoom.swallowClick = true; zLastTap = 0; }
          else { zLastTap = e.timeStamp; zLastTapX = e.clientX; zLastTapY = e.clientY; }
        }
      }
    };
    zArea.addEventListener('pointerup', up);
    zArea.addEventListener('pointercancel', up);
    // desktop: wheel to zoom at the cursor, double-click to reset
    zArea.addEventListener('wheel', (e) => { e.preventDefault(); cancelCine(); zoomTo(zoom.s * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); }, { passive: false });
    zArea.addEventListener('dblclick', (e) => { if (zoom.s > 1.02) { resetZoom(); zoom.swallowClick = true; e.preventDefault(); } });
    // kill iOS Safari's legacy page-zoom gesture even where touch-action misses
    ['gesturestart', 'gesturechange', 'gestureend'].forEach((g) =>
      document.addEventListener(g, (e) => e.preventDefault(), { passive: false }));
    window.addEventListener('resize', () => { zClamp(); zApply(false); });
  }

  // ===== online multiplayer (Supabase realtime, server-of-record = the games row) =====
  // The active player's browser applies its move with the SAME engine, then writes the
  // new state to Supabase; Realtime fans it out to the other phones. No host needs to be
  // online — Supabase holds the shared truth and is always up.
  let online = false, myColor = null;
  let endView = false;   // the victory screen was dismissed to look at the final board (don't re-pop it)
  let specView = null;   // spectators: which player's resources to show in the hand bar (null = follow whoever's up)
  function enterGame(s) {
    if (!s.archived) ARCHIVE = null;
    Object.keys(offSince).forEach((k) => { delete offSince[k]; });   // offline clocks are per game
    wtReset();
    state = s; ui = { mode: 'idle', pending: null }; resetZoom(); renderedBoardKey = null; specView = null; endView = false;
    lastBcAt = 0; clearMsgLog();   // reset chat cooldown + per-player message history on entry
    const t = $('title'); if (t) t.classList.add('hidden');
    hideOverlay();
    document.body.style.background = GAME_BG;   // sea canvas behind the board
    if (isFreshSetup()) ui.spinning = true;   // ceremony in progress: hold prompts + active highlight
    render();   // show the board first (no placement / active highlight yet)
    const bd = $('board'); if (bd) bd.classList.add('enter');
    // the 3·2·1 countdown already ran over the lobby; on the island we go straight to
    // the who-goes-first spin, then begin setup
    if (isFreshSetup() && s.rps && online) { syncRps(true); return; }   // rock-paper-scissors decides who starts (or just did: its result card, never the random spin too)
    if (isFreshSetup()) showFirstPlayerSpin(() => { afterAction(); render(); });
    else { afterAction(); render(); }
  }
  // infer what a remote player did (state diff) so spectators hear the right sound
  function soundForRemote(a, b) {
    try {
      const sett = (st) => Object.keys(st.settlements || {}).length;
      const cities = (st) => Object.values(st.settlements || {}).filter((x) => x.type === 'city').length;
      if (sett(b) > sett(a)) return playSound('settlement');
      if (cities(b) > cities(a)) return playSound('city');
      if (Object.keys(b.roads || {}).length > Object.keys(a.roads || {}).length) return playSound('road');
      if (a.robberHex !== b.robberHex) return playSound('robber');
      if ((a.devDeck || []).length > (b.devDeck || []).length) return playSound('buy');
      // a roll is handled in applyRemoteState (it shows the big dice + plays its own sound)
    } catch (_) { }
  }
  // afterAction sets the input mode for the active player; render must follow it.
  // When a roll arrives from another player, show the big center dice on every screen.
  function applyRemoteState(s) {
    const a = state;
    flagToast(a, s);   // someone raised/lowered a white flag -> tell the table
    announceFromLog(a && a.log, s.log);   // dev-card buys/plays -> top announcement on observers' screens
    announceMilestones(a, s);             // longest road / largest army changing hands
    noteMoments(a, s);                    // reactable moments + suggested reaction chip
    narrate(a, s);                        // occasional commentary line in the banner feed
    const rolled = !!(a && a.turnPhase === 'roll' && s.turnPhase !== 'roll' && s.dice && s.hasRolledThisTurn);
    const trade = detectTrade(a, s);
    const disc = detectDiscard(a, s);
    const robberMoved = !!(a && a.robberHex !== s.robberHex);   // thief moved -> fly it on every screen
    const mono = detectMonopoly(a, s);   // the staged Monopoly show on every other screen
    const stolen = (!rolled && !trade && !disc && !mono) ? detectSteal(a, s) : null;   // card flies victim->thief on every screen
    const devBuy = detectDevBuy(a, s);   // a face-down dev card flies to the buyer on every other screen
    const bankTrade = (!rolled && !trade && !disc && !mono) ? detectBankTrade(a, s) : null;   // face-down cards fly to/from the bank
    const placed = detectPlacement(a, s);   // a building/road went down -> pop-in + camera on observers too
    if (!rolled && !trade && !disc && a) soundForRemote(a, s);   // roll/trade/discard/robber have their own sound+animation
    tcRemote(a, s);   // a move the turn timer made: tell the table (and close what the timed-out player had open)
    state = s;
    if (rolled) ui.diceRevealing = true;   // suppress the corner dice during the reveal
    if (disc) ui.discardAnimating = true;  // defer the next discard prompt until this one's cards land
    if (robberMoved) ui.robberFlying = true;
    if (placed) justPlaced = placed;       // observers get the pop-in too
    if (mono) monoCamHome();               // no auto-zoom during a Monopoly: back to the whole board first (before any counts are held)
    // hold card counts behind the transfer flies so the numbers tick with the animation
    if (stolen) { lagOut(stolen.victim, stolen.res, 1); lagIn(stolen.thief, stolen.res, 1); }
    if (trade) lagTrade(trade.a, trade.b, trade.give, trade.want);
    if (bankTrade) RES.forEach((r) => { lagOut(bankTrade.color, r, (bankTrade.give && bankTrade.give[r]) || 0); lagIn(bankTrade.color, r, (bankTrade.want && bankTrade.want[r]) || 0); });
    if (disc) RES.forEach((r) => lagOut(disc.color, r, (disc.sel && disc.sel[r]) || 0));
    if (mono) { mono.from.forEach((f) => lagOut(f.color, mono.res, f.n)); lagIn(mono.to, mono.res, mono.from.reduce((x, f) => x + f.n, 0)); }
    const keepMode = ['placeSettlement', 'placeCity', 'placeRoad'].includes(ui.mode) ? ui.mode : null;
    afterAction();
    // someone else's move (a trade answer, a flag) doesn't cancel the road/settlement I'm placing
    if (keepMode && ui.mode === 'idle' && state.phase === 'play' && state.turnPhase === 'main' && isMyTurn()) ui.mode = keepMode;
    render();
    if (rolled) showDiceReveal(s.dice);
    if (disc) showDiscardFly(disc.color, disc.sel);   // everyone watches each player's discard; end -> afterAction
    if (robberMoved) showRobberFly(a.robberHex, s.robberHex);
    if (trade) showTradeFly(trade.a, trade.b, trade.give, trade.want);
    if (stolen) {
      // only the thief and the victim see WHICH card; everyone else sees a face-down card move
      const reveal = myColor === stolen.victim || myColor === stolen.thief;
      const fly = () => showStealFly(stolen.victim, stolen.thief, stolen.res, reveal);   // real resource for the counts; face-up only for thief + victim
      robberMoved ? setTimeout(fly, aDur(450)) : fly();   // let the robber land first if both happened at once
    }
    if (mono) showMonopolyFly(mono.to, mono.res, mono.from);
    if (devBuy) showDevBuyFly(devBuy.buyer);   // the buyer themselves already saw it face-up via their own dispatch
    if (bankTrade) showBankFly(bankTrade.color, bankTrade.give, bankTrade.want, true);   // covered: the trader saw it face-up
    if (placed && !robberMoved && !rolled) cinematicPlace(placed.kind, placed.id, false);   // observer: gentle pan to the new piece
  }
  function genCode() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += a[(Math.random() * a.length) | 0]; return s; }
  // The group's standing table: "Start a game" uses it whenever nobody's there, so most games share
  // one code. Whoever starts it is its creator (host); with no creator present the first seated
  // player hosts (startTable/lvRoomHost fall back to ready[0]). 5 chars so a random 4-char genCode
  // can never collide with it.
  const HOME_CODE = 'TABLE';

  const NET = {
    client: null, code: null, version: 0, isHost: false, started: false, channel: null, players: [],
    myId: (function () { let id; try { id = localStorage.getItem('catanId'); if (!id) { id = 'c' + Math.random().toString(36).slice(2, 10); localStorage.setItem('catanId', id); } } catch (_) { id = 'c' + Math.random().toString(36).slice(2, 10); } return id; })(),
    init() {
      if (this.client) return this.client;
      if (!window.supabase || !window.SUPA) { toast('Online not configured'); return null; }
      this.client = window.supabase.createClient(window.SUPA.url, window.SUPA.anonKey);
      return this.client;
    },
    // watch the row for THIS table's game (this.code). No-op while browsing (no table).
    lastMsgId: 0,
    subscribe() {
      const c = this.init(); if (!c || !this.code) return;
      const code = this.code;
      if (this.channel) { try { c.removeChannel(this.channel); } catch (_) { } }
      this.channel = c.channel('game-' + code)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'games', filter: 'code=eq.' + code }, (p) => { if (p.new) NET.onRow(p.new); })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: 'code=eq.' + code }, (p) => { if (p.new) NET.onMsg(p.new); })   // chat, fast path
        .on('broadcast', { event: 'wt' }, (m) => { if (NET.code === code) wtOnChunk(m && m.payload); })    // walkie-talkie audio
        .on('broadcast', { event: 'wtm' }, (m) => { if (NET.code === code) wtOnMute(m && m.payload); })   // someone's walkie sound on/off
        .subscribe((st) => { if (st === 'SUBSCRIBED' && !SETTINGS.walkie) setTimeout(wtAnnounce, 500); });
      // only show messages from now on (not the whole history) — start the cursor at the current max id
      NET.msgReady = false;   // until the cursor is known, the poll doesn't fetch chat (it would replay old games' messages)
      const cursor = () => c.from('messages').select('id').eq('code', code).order('id', { ascending: false }).limit(1)
        .then(({ data, error }) => { if (error || NET.code !== code) return; NET.lastMsgId = Math.max(NET.lastMsgId || 0, (data && data[0]) ? data[0].id : 0); NET.msgReady = true; }, () => { });
      NET.lastMsgId = 0; cursor(); NET.msgCursor = cursor;
      if (this.poll) clearInterval(this.poll);
      NET.headKey = null; NET.polling = false;   // a poll stuck on the old subscription never blocks the new one
      if (NET.subCode !== code) { NET.subCode = code; NET.heardAt = Date.now(); }   // (a watchdog re-wire keeps the silence clock running)
      this.poll = setInterval(async () => {
        if (!NET.code || NET.polling) return;
        NET.polling = true;
        try {
          // a tiny check first (version + phase); the full row (state + everyone's photos) only when it changed
          // and realtime hasn't already delivered it, or this phone is re-syncing (version -1), or every 30s
          const { data: head, error: herr } = await netTimeout(c.from('games').select('version,phase').eq('code', NET.code)).maybeSingle();
          if (herr) return;   // transient network/DB blip -> keep the state we have (never boot on a failed fetch)
          NET.heardAt = Date.now();
          const hk = head ? head.version + ':' + head.phase : 'none';
          const stale = Date.now() - (NET.fullAt || 0) > (NET.started ? 30000 : 5000);
          const needFull = head && (NET.version === -1 || stale || hk !== NET.headKey || (NET.started && head.version !== NET.version));
          if (!head) { NET.headKey = hk; NET.onRow({ phase: 'idle' }); }
          else if (needFull) {
            const { data, error } = await netTimeout(c.from('games').select('*').eq('code', NET.code)).maybeSingle();
            if (error) return;
            NET.headKey = hk; NET.fullAt = Date.now();
            NET.onRow(data || { phase: 'idle' });   // realtime is primary; poll is the safety net
          }
        } finally { NET.polling = false; }
        // chat: poll new messages (the reliable fallback when realtime drops, esp. on iOS/PWA)
        if (!NET.msgReady) { if (NET.msgCursor) NET.msgCursor(); return; }
        const { data: msgs } = await c.from('messages').select('*').eq('code', NET.code).gt('id', NET.lastMsgId).order('id', { ascending: true }).limit(50);
        if (msgs && msgs.length) msgs.forEach((m) => NET.onMsg(m));
      }, 2500);
    },
    // a chat message arrived (via realtime or poll) — dedup by monotonic id, skip my own echo
    onMsg(row) {
      if (!row || !row.id || row.id <= this.lastMsgId) return;
      this.lastMsgId = row.id;
      if (row.type === 'go') { if (!this.started) lvGoIn(row); return; }   // a room nudge to the host — lobby only
      const from = row.color || (row.sender ? 'w:' + row.sender : null);   // a watcher's message: no colour, keyed by who sent it
      if (from && from === meKey()) return;   // mine — already shown locally on send
      showBroadcast({ type: row.type || 'text', text: row.body, url: row.url, dur: row.dur, name: row.name, avatar: row.avatar, color: from, code: row.code });   // 'emoji': body = emoji, dur = tap count, url = 'm:<moment key>'
    },
    unsubscribeGame() {
      wtReset();
      const c = this.init();
      if (c && this.channel) { try { c.removeChannel(this.channel); } catch (_) { } this.channel = null; }
      if (this.poll) { clearInterval(this.poll); this.poll = null; }
    },
    onRow(row) {
      NET.heardAt = Date.now();
      if (row && row.version != null) NET.headKey = row.version + ':' + row.phase;   // the poll's cheap check compares against this
      if (LOBBY.cupRow && !(row && row.state && row.state.phase === 'ended')) { LOBBY.cupRow = null; lobbySig = null; }
      if (!row || !row.state || (row.phase !== 'playing' && row.phase !== 'ended')) {
        LOBBY.lastRow = null;
        // if the game went idle while still in progress (someone left / it was abandoned), it did NOT
        // complete -> nothing was recorded. Tell whoever's still here so it's clear it doesn't count.
        const abandoned = this.started && state && state.phase !== 'ended';
        if (this.started) { this.started = false; this.version = 0; online = false; myColor = null; LOBBY.toLobby(); }
        else if (LOBBY.inProgress) { LOBBY.inProgress = false; renderLobby(); }   // the game I could watch just ended
        if (abandoned) toast('Game abandoned — not recorded');
        return;   // table is idle -> stay in / return to the lobby
      }
      // a FINISHED game only stays on screen for those still looking at it. Anyone else (incl. a player
      // who already left it) treats the table as free: no re-entry, no Watch, a new game can start.
      if (!this.started && row.state.phase === 'ended') {
        LOBBY.lastRow = null;
        // a cup paused between games: its players get a way back in (the cup waits for them)
        const mine = cupBetween(row.state) && (row.players || []).some((p) => p.playerId === (AUTH.me && AUTH.me.id));
        if ((LOBBY.cupRow ? LOBBY.cupRow.version : undefined) !== (mine ? row.version : undefined)) { LOBBY.cupRow = mine ? row : null; lobbySig = null; renderLobby(); }
        if (LOBBY.inProgress) { LOBBY.inProgress = false; renderLobby(); }
        return;
      }
      if (this.started && row.version === this.version) return;   // dedup my own echo / poll repeats
      // v250: my own write echoing back while more of my moves are still saving. This phone is already ahead of it, so
      // drawing it would step the screen BACK (cards vanish, then return). The version is left alone on purpose: the
      // next save then sees the row moved and applies the merged result, so nobody else's change is ever skipped.
      if (this.started && this.inflight > 0 && this.version !== -1 && row.version > this.version && row.state._w === this.myId) return;
      if (this.started && row.version < this.version) {
        // A lower version is EITHER a stale read (a poll response that raced a realtime update —
        // common) or the row was genuinely replaced (table reset + new game while this device
        // slept). Distinguish by GAME IDENTITY: the same board means it's still my game.
        const bfp = (s) => (((s && s.board && s.board.hexes) || []).map((h) => ((h.terrain || '?')[0]) + (h.token || '')).join(''));
        if (state && row.state && bfp(state) === bfp(row.state)) return;   // stale read of my own game -> ignore
        this.started = false; online = false; myColor = null;
        const seat2 = (row.players || []).find((p) => p.playerId === (AUTH.me && AUTH.me.id));
        if (!seat2 && LOBBY.mode !== 'spectate') { this.version = row.version; LOBBY.lastRow = row; gameSeats = row.players || null; toast('A new game started at this table'); LOBBY.toLobby(); LOBBY.inProgress = true; lobbySig = null; renderLobby(); return; }
        // seated (or spectating) in the new game -> fall through and enter it like a fresh join
      }
      this.version = row.version;
      LOBBY.lastRow = row;
      const seat = (row.players || []).find((p) => p.playerId === (AUTH.me && AUTH.me.id));
      if (!ARCHIVE || this.started || seat || LOBBY.mode === 'spectate') gameSeats = row.players || null;   // carries each seat's uploaded avatar for the board/corners
      if (this.started) {
        myColor = seat ? seat.color : null;
        // a fresh game arriving while we're on an ended one = a rematch -> replay the 3·2·1 intro for everyone
        if (cdRunning) return;   // the countdown enters the newest row (LOBBY.lastRow) when it ends
        if (isFreshStart(row.state) && state && state.phase === 'ended') { ui.svEnding = false; showCountdown(() => enterGame((LOBBY.lastRow && LOBBY.lastRow.state) || row.state), 5, row.state.cup ? (row.state.cup.n > 1 ? 'Game ' + row.state.cup.n + ' in' : 'Cup starts in') : 'Rematch in'); return; }
        applyRemoteState(row.state); return;   // already in -> just sync
      }
      // not in the game yet: seated players + anyone who chose Spectate enter now;
      // idle lobby-watchers get a "Watch" button instead of being yanked in.
      const iSeated = !!seat, iSpectate = LOBBY.mode === 'spectate';
      if (iSeated || iSpectate) {
        myColor = seat ? seat.color : null; online = true;
        LOBBY.enterAs(iSeated ? 'play' : 'spectate');
        this.started = true;
        const Rq = row.state.rps, underway = Rq && (Rq.done || Rq.round > 1 || Object.keys(Rq.picks || {}).length);   // rejoining: no replay
        if (isFreshStart(row.state) && !underway) showCountdown(() => enterGame((LOBBY.lastRow && LOBBY.lastRow.state) || row.state));   // 3·2·1 only on a real fresh start
        else enterGame(row.state);
      } else {
        // a game is running and I'm idling in the lobby -> offer Watch. Only re-render on the
        // transition; otherwise every in-game move (version bump) would rebuild the lobby and
        // make its buttons (Switch player, Watch) un-tappable mid-rebuild.
        if (!ARCHIVE) online = true;
        if (!LOBBY.inProgress) { LOBBY.inProgress = true; renderLobby(); }
      }
    },
    // Serialize syncs: chained actions (e.g. moveRobber -> auto-steal) must hit the server
    // in order, or the second reads a state where it's invalid, "reverts", and the move is lost.
    _syncQ: Promise.resolve(),
    inflight: 0,
    syncAction(action, actor, auto, guard) {
      this.inflight++;
      this._syncQ = this._syncQ.then(() => this._doSync(action, actor, auto, guard)).catch(() => { }).then(() => {
        this.inflight--;
        if (!this.inflight && this.version > 0 && state && state.phase === 'ended') recordResult();   // the win is confirmed now
      });
      return this._syncQ;
    },
    // A move is applied on this phone first, then written here. If it can't be written, this phone must
    // never stay out of step with the game (a lost "End turn" used to freeze everyone): `lost()` makes the
    // next poll/realtime row re-apply the server's state, which keeps the move if it landed, else undoes it.
    async _doSync(action, actor, auto, guard) {
      const c = this.init(); if (!c) return;
      const before = this.version, code = this.code;
      for (let i = 0; i < 8; i++) {
        const { data, error } = await netTimeout(c.from('games').select('state,version').eq('code', code)).maybeSingle();
        if (error) { if (i < 4) { await new Promise((res) => setTimeout(res, 700 * (i + 1))); continue; } return this.lost(code); }   // nothing written yet: safe to retry
        if (!data || !data.state) return;
        // a timed-out move made for a step that has since moved on (the player acted, another phone got there): drop it
        if (guard && tcGuard(data.state) !== guard) { applyRemoteState(data.state); if (data.version > this.version) this.version = data.version; return; }
        const r = C.applyAction(data.state, action, actor);
        if (!r.ok) { applyRemoteState(data.state); if (data.version > this.version) this.version = data.version; if (/Trade$|Exchange$/.test(action.type)) toast(action.type === 'bankExchange' ? "Exchange didn't go through: " + r.error : r.error); return; }
        if (data.state.sv && r.state.phase !== 'ended') r.state.sv = data.state.sv;   // keep a live surrender vote across moves
        tcStamp(r.state);
        r.state._w = this.myId;   // who wrote this row: my own echoes are skipped while my later moves are still saving (onRow)
        r.state._av = APP_VERSION; r.state._a = action.type; r.state._n = writeNonce();   // app version + move, for the database's audit log (server/migrate-audit.sql)
        // the move itself, for the move log (server/migrate-moves.sql): it carries this save's tag, so a later save that
        // only copies it along is never mistaken for a new move
        r.state._act = { a: action, by: actor, n: r.state._n }; if (auto) r.state._act.auto = auto;
        // v253: never save a state where cards appeared or vanished (the database refuses it too). Stay on the server's copy.
        const bad = cardProblems(r.state);
        if (bad && !cardProblems(data.state)) { applyRemoteState(data.state); if (data.version > this.version) this.version = data.version; toast("That move didn't add up, so it wasn't saved"); console.warn('card check refused', action, bad); return; }
        const phase = r.state.phase === 'ended' ? 'ended' : 'playing';
        const { data: upd, error: uerr } = await netTimeout(c.from('games')
          .update({ state: r.state, version: data.version + 1, phase }).eq('code', code).eq('version', data.version)).select('version');
        if (uerr) return this.lost(code);   // the write may or may not have landed: never re-send it, re-sync instead
        if (upd && upd.length) {
          if (this.code !== code) return;
          if (data.version + 1 > this.version) this.version = data.version + 1;
          if (data.version !== before) applyRemoteState(r.state);   // someone wrote first: show the merged result
          return;
        }
        await new Promise((res) => setTimeout(res, 70));
      }
      this.lost(code);
    },
    lost(code) {
      if (this.code !== code || !this.started) return;
      this.version = -1;   // the next row (poll or realtime) is applied even at the same version
      toast('Connection hiccup · syncing with the game…');
    },
  };

  // v254: a fresh tag on every save. A build older than v254 copies the previous save's tags, so an unchanged (or
  // missing) tag tells the database's audit log the save came from an old build (server/migrate-audit-2.sql).
  function writeNonce() { return Math.random().toString(36).slice(2, 10); }
  // v254: minimum build. version.json {"min": "vNNN"} is bumped by hand only for a release that matters for the game's
  // integrity (a cosmetic deploy leaves it alone, so nobody is reloaded mid-game for it). A phone below it can't make
  // moves, sees an "Update" bar, and reloads by itself at a calm moment (not on its turn, not in a countdown); a reload
  // mid-game walks straight back into the game (LOBBY.join). At most one automatic reload per 2 minutes, so a phone that
  // gets the old build again (offline) never loops.
  const APPGATE = {
    outdated: false, checkedAt: 0,
    num: (v) => parseInt(String(v || '').replace(/[^0-9]/g, ''), 10) || 0,
    check(force) {
      if (!force && Date.now() - this.checkedAt < 60000) return;
      this.checkedAt = Date.now();
      fetch('version.json?x=' + Date.now(), { cache: 'no-store' }).then((r) => r.json()).then((c) => {
        const was = this.outdated;
        this.outdated = !!(c && c.min && this.num(c.min) > this.num(APP_VERSION));
        if (this.outdated) { this.show(); this.maybeReload(); } else if (was) this.hide();
      }).catch(() => { });
    },
    calm() {
      if (cdRunning || document.hidden) return false;
      if (document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) return false;
      return !(NET.started && state && state.phase !== 'ended' && isMyTurn());
    },
    maybeReload() {
      if (!this.outdated || !this.calm()) return;
      let last = 0; try { last = Number(sessionStorage.getItem('catanGateReload')) || 0; } catch (_) { }
      if (Date.now() - last < 120000) return;
      try { sessionStorage.setItem('catanGateReload', String(Date.now())); } catch (_) { }
      location.reload();
    },
    show() {
      let el = $('appgate');
      if (!el) {
        el = document.createElement('div'); el.id = 'appgate';
        el.innerHTML = '<span>A new version is out. Update to keep playing.</span><button class="btn wood" onclick="location.reload()">Update</button>';
        document.body.appendChild(el);
      }
      el.classList.add('show');
    },
    hide() { const el = $('appgate'); if (el) el.classList.remove('show'); },
  };
  // v253: the same card rules the database guard checks (server/migrate-audit.sql): each resource across hands + bank
  // is 19, nothing below 0, knights (played included) 14, VP cards 5, the other dev cards at most 2 (played ones aren't
  // kept). Returns null when all is well, else what's off.
  function cardProblems(s) {
    if (!s || !Array.isArray(s.players) || !s.bank) return null;
    const out = {};
    RES.forEach((r) => {
      const n = (s.bank[r] || 0) + s.players.reduce((t, p) => t + ((p.resources && p.resources[r]) || 0), 0);
      if (n !== 19) out[r] = n;
      if ((s.bank[r] || 0) < 0 || s.players.some((p) => ((p.resources && p.resources[r]) || 0) < 0)) out[r + '_negative'] = true;
    });
    const all = (s.devDeck || []).concat(...s.players.map((p) => (p.devCards || []).concat(p.newDevCards || [])));
    const cnt = (c) => all.filter((x) => x === c).length;
    const kn = cnt('knight') + s.players.reduce((t, p) => t + (p.playedKnights || 0), 0);
    if (kn !== 14) out.knight = kn;
    if (cnt('victory_point') !== 5) out.victory_point = cnt('victory_point');
    ['road_building', 'year_of_plenty', 'monopoly'].forEach((c) => { if (cnt(c) > 2) out[c] = cnt(c); });
    return Object.keys(out).length ? out : null;
  }
  // give up on a request after 10s (a hung request on iOS used to block every later move behind it)
  function netTimeout(q) {
    try {
      if (!q || !q.abortSignal) return q;
      if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) return q.abortSignal(AbortSignal.timeout(10000));
      if (typeof AbortController !== 'undefined') { const ac = new AbortController(); setTimeout(() => ac.abort(), 10000); return q.abortSignal(ac.signal); }   // older iOS
    } catch (_) { }
    return q;
  }
  // ===== lobby: presence (who's online + ready) + explicit table formation ===
  // read a presence entry's lobby mode (back-compat with the old {ready} payload)
  function pmode(p) { return p.mode || (p.ready ? 'ready' : 'idle'); }
  const PRESENCE_GRACE = 22000;   // keep a briefly-vanished member visible this long (rides out phone sleep/background)
  const LOBBY = {
    channel: null, presence: {}, mode: 'idle', readyAt: 0, inProgress: false, lastRow: null, table: null, created: null, targetPoints: null,
    cup: 0,          // host's lobby choice: 0 = one game, N = a cup of N games (rides presence as ws 'cup:N')
    autoPass: null, turnSec: TC_DEF_S,   // host's turn timer: null = auto (on for 5-6 players) | true | false; seconds a turn
    friendly: false, // host's lobby choice: true = 🤝 friendly (not in stats); rides presence as a trailing 'f' in ws
    cupRow: null,    // a cup paused between games at this table that I'm seated in (shows "Back to the cup")
    whoStarts: (function () { try { const v = localStorage.getItem('catanWhoStarts'); return v === 'random' || v === 'poker' ? v : 'rps'; } catch (_) { return 'rps'; } })(),   // host's lobby choice (default: rock-paper-scissors)
    lastSeen: {},          // id -> last time seen live (ms) — powers the grace window
    lastPayload: {},       // id -> last-known presence payload (kept so a grace member keeps its name/avatar)
    liveIds: new Set(),    // ids present RIGHT NOW (no grace) — used for AFK/skip detection
    join() {
      const c = NET.init(); if (!c || !AUTH.me) return;
      if (!this.table) {   // the app was closed between tournament games: put me back at that table
        let last = null; try { last = localStorage.getItem('catanLastTable'); } catch (_) { }
        this.rejoinUntil = Date.now() + 60000;   // for a minute after opening, findMyGame also walks me back in (if this read fails)
        if (last) netTimeout(c.from('games').select('state,players,updated_at').eq('code', last)).maybeSingle().then(({ data }) => {
          // a running game I'm seated in (the app reloaded mid-game) or a cup paused between games: back in, no tap
          const seat = data && data.state && (data.players || []).find((p) => p && p.playerId === AUTH.me.id);
          // only a game that's actually going on (a move in the last 10 min): an abandoned one stays a card in the lobby
          const live = seat && data.state.phase !== 'ended' && !(data.state.left || []).includes(seat.color) && Date.now() - new Date(data.updated_at).getTime() < 10 * 60000;
          const mine = seat && (live || cupBetween(data.state));
          if (mine && !this.table && !NET.started) this.enterTable(last);
        }, () => { });
      }
      if (this.table) { NET.code = this.table; NET.subscribe(); }   // re-watch our table's game if we're sitting at one
      else NET.unsubscribeGame();                                   // browsing the table list -> no game watch
      // Presence is DB-BACKED (heartbeat row + poll, server-stamped ages): the realtime socket dies
      // silently on mobile, so "who's online" must never depend on it — the same lesson that moved
      // chat and game state onto polled tables. Different phones can no longer see different rosters.
      if (this.channel) { try { c.removeChannel(this.channel); } catch (_) { } this.channel = null; }   // retire the old WebSocket presence channel
      this.track();           // announce myself now…
      this.pollPresence();    // …and fetch the roster now
      pollLobbyChat();        // …and the group chat
      this.findMyGame(true);  // …and whether I left a game running
      startHeartbeat();       // …then keep both fresh on a timer
      sweepOldVoice();   // best-effort cleanup of orphaned voice clips (throttled hourly)
    },
    // `created` = the code I created via "New game", so everyone can see who owns/hosts each table
    // pref: the color this player wants NEXT game — a table-session override (prefGame) if they
    // changed it at the table, else their profile preference. undefined = no override in play.
    // effective color preference: the table-session override if set, else the profile default
    myPref() { return this.prefGame !== undefined ? this.prefGame : ((AUTH.me && AUTH.me.prefColor) || null); },
    myPayload() { return { id: AUTH.me.id, name: AUTH.me.name, avatar: AUTH.me.avatar || null, pref: this.myPref(), mode: this.mode, readyAt: this.readyAt, table: this.table || null, created: this.created || null, target: this.targetPoints || null, ws: (this.cup ? 'cup:' + this.cup + ':' + ({ rps: 'r', poker: 'p' }[this.whoStarts] || 'x') : this.whoStarts) + (this.friendly ? (this.cup ? 'f' : ':f') : ''), tc: tcCode(this.autoPass, this.turnSec) }; },
    // announce my state: heartbeat row on the server + an optimistic local echo so my own UI updates
    // instantly (the poll confirms it a few seconds later)
    track() {
      if (!AUTH.me) return;
      const p = this.myPayload();
      this.presence[p.id] = Object.assign({}, this.presence[p.id] || {}, p, { away: false }); this.liveIds.add(p.id);
      const c = NET.init(); if (c) c.rpc('presence_beat', { p }).then(() => { }, () => { });
    },
    creatorOf(code) { return this.online().find((p) => (p.table || null) === code && p.created === code) || null; },
    // who can start the room: its creator, unless their phone is asleep (then the first seated player who's here)
    // (a quick switch to WhatsApp to invite people doesn't hand the room over: only 90s+ without the app does)
    roomHost() { const cr = this.creatorOf(this.table), ready = this.readyList(); return (cr && !(cr.away && cr.age > 90) ? cr : null) || ready.find((p) => !p.away) || cr || ready[0] || null; },
    gameName(code) { if (code === HOME_CODE) return 'Main Game'; const c = this.creatorOf(code); return c ? c.name + "'s Game" : 'Game'; },
    // enter / switch tables (a table is a presence grouping keyed by a game code)
    enterTable(code) { LV.gos = {}; this.friendly = false; this.autoPass = null; this.turnSec = TC_DEF_S; if (this.created !== code) this.created = null; try { localStorage.setItem('catanLastTable', code); } catch (_) { } this.table = code; NET.code = code; this.mode = 'idle'; this.readyAt = 0; this.inProgress = false; this.targetPoints = null; this.prefGame = undefined; NET.subscribe(); this.track(); lobbySig = null; renderLobby(); },
    leaveTable() { this.cupRow = null; this.created = null; try { localStorage.removeItem('catanLastTable'); } catch (_) { } this.table = null; NET.code = null; this.mode = 'idle'; this.readyAt = 0; this.inProgress = false; this.targetPoints = null; this.prefGame = undefined; NET.unsubscribeGame(); this.track(); lobbySig = null; renderLobby(); },
    // Chat rides a polled table (like the game state), NOT realtime broadcast — so it survives
    // iOS/PWA WebSocket drops. Insert a row; every client picks it up via postgres_changes + poll.
    sendBroadcast(msg) {
      if (PRACTICE.on || PRACTICE.room) return;   // practice: messages stay on this phone (already shown locally)
      const c = NET.init(); const code = msg.code || NET.code || this.table;
      if (!c || !code) return;
      c.from('messages').insert({
        code, color: msg.color || null, name: msg.name || null, avatar: msg.avatar || null,
        type: msg.type || 'text', body: msg.text || null, url: msg.url || null, dur: msg.dur || null,
        sender: (AUTH.me && AUTH.me.id) || null,
      }).then(({ error }) => { if (error) toast('Message failed'); });
    },
    // a game I'm seated in that's still running (the app was closed mid-game): the lobby offers the way back
    myGame: null, myGameAt: 0,
    async findMyGame(force) {
      const c = NET.init(); if (!c || !AUTH.me || NET.started) return;
      if (!force && Date.now() - this.myGameAt < 10000) return;
      this.myGameAt = Date.now();
      const me = AUTH.me.id;
      // only rows with a seat for me (server-side containment), and only small columns: the `players`
      // column carries everyone's photos, so it is read for the one matching game and only when it changes
      // a running game, or a cup paused between games (its row is 'ended' until the next game starts)
      const { data, error } = await netTimeout(c.from('games').select('code,phase,updated_at,sphase:state->>phase,kc:state->cup').in('phase', ['playing', 'ended']).filter('players', 'cs', JSON.stringify([{ playerId: me }])));
      if (error || !Array.isArray(data)) return;
      const paused = (r) => r.phase === 'ended' && r.kc && !r.kc.stop && r.kc.n < r.kc.games;
      const hit = data.find((r) => safeCode(r.code) && r.phase === 'playing' && r.sphase !== 'ended') || data.find((r) => safeCode(r.code) && paused(r));
      let g = null;
      if (hit) {
        if (this.myGame && this.myGame.code === hit.code && !!this.myGame.cup === paused(hit) && Date.now() - (this.myGame.at || 0) < 60000) return;   // same game, recently checked
        const { data: r, error: e2 } = await netTimeout(c.from('games').select('players,sleft:state->left').eq('code', hit.code)).maybeSingle();
        if (e2 || !r) return;
        const seat = (r.players || []).find((p) => p && p.playerId === me);
        if (seat && !(r.sleft || []).includes(seat.color)) g = { code: hit.code, names: r.players.filter((p) => p && p.playerId !== me).map((p) => p.name), at: Date.now(), cup: paused(hit) ? { name: cupTitle(hit.kc), next: hit.kc.n + 1, of: hit.kc.games } : null, recent: Date.now() - new Date(hit.updated_at).getTime() < 10 * 60000 };
      }
      const key = (x) => (x ? x.code + ':' + x.names.join(',') + ':' + (x.cup ? x.cup.next : '') : '');
      if (key(g) === key(this.myGame)) { if (g) this.myGame.at = g.at; return; }
      this.myGame = g; lobbySig = null;
      if (g && !g.cup && g.recent && !NET.started && !this.table && Date.now() < (this.rejoinUntil || 0)) { this.rejoinUntil = 0; CATAN.lvRejoin(g.code); return; }   // just opened / reloaded: straight back in
      if (!NET.started) renderLobby();
    },
    // fetch the roster from the DB. A failed fetch keeps the roster we have (a blip never empties the lobby).
    async pollPresence() {
      const c = NET.init(); if (!c || !AUTH.me) return;
      const { data, error } = await c.rpc('presence_list');
      if (error || !Array.isArray(data)) return;
      this.applyPresence(data);
    },
    applyPresence(rows) {
      const live = {};
      this.liveIds = new Set();
      rows.forEach((r) => {
        if (!r || !r.id || r.mode === 'gone') return;   // 'gone' = logged out on purpose
        const m = { id: r.id, name: r.name, avatar: r.avatar, pref: r.pref, mode: r.mode, readyAt: Number(r.ready_at) || 0, table: r.table_code || null, created: r.created || null, target: r.target || null, ws: r.ws || null, tc: r.tc || null, age: Number(r.age_s) || 0 };
        const age = Number(r.age_s) || 0;
        if (age < 18) { this.liveIds.add(r.id); live[r.id] = m; }               // fresh heartbeat (5s cadence + slack)
        else live[r.id] = Object.assign(m, { away: true });                     // phone asleep — keep in the roster, dimmed
      });
      // my own entry reflects LOCAL truth — a beat may still be in flight after a mode change
      if (AUTH.me) { const p = this.myPayload(); live[p.id] = Object.assign(live[p.id] || {}, p, { away: false }); this.liveIds.add(p.id); }
      this.presence = live;
      if (!NET.started) renderLobby();
      else { renderBanner(); if (state) { renderPanels(); if (state.phase === 'play' || state.phase === 'setup') syncRmBar(); } }   // in-game: refresh watch count + online dots (+ the offline bar)
    },
    online() { return Object.values(this.presence); },
    tableMembers() { return this.online().filter((p) => (p.table || null) === this.table); },   // who's at MY table
    readyList() { return this.tableMembers().filter((p) => pmode(p) === 'ready').sort((a, b) => a.readyAt - b.readyAt); },
    spectators() { return this.tableMembers().filter((p) => pmode(p) === 'spectate'); },
    setReady() { this.mode = this.mode === 'ready' ? 'idle' : 'ready'; this.readyAt = this.mode === 'ready' ? Date.now() : 0; this.track(); renderLobby(); },
    setSpectate() { this.mode = this.mode === 'spectate' ? 'idle' : 'spectate'; this.readyAt = 0; this.track(); renderLobby(); },
    enterAs(role) { this.mode = role === 'play' ? 'playing' : 'spectate'; this.readyAt = 0; this.inProgress = false; this.track(); },
    toLobby() { this.mode = 'idle'; this.readyAt = 0; this.inProgress = false; this.track(); showLobby(); },   // table idle -> back to lobby
    watch() { const row = this.lastRow; if (!row || !row.state) { toast('No game to watch'); return; } myColor = null; online = true; this.enterAs('spectate'); NET.started = true; NET.version = row.version; enterGame(row.state); },   // join an in-progress game as a spectator (no countdown)
    async startTable() {
      if (this.starting) return;   // a double tap must not deal two different boards
      this.starting = true;
      try { await this.startTableNow(); } finally { this.starting = false; }
    },
    async startTableNow() {
      try { await this.pollPresence(); } catch (_) { }   // the freshest roster: someone who just sat down (or left) a second ago
      const ready = this.readyList();
      if (ready.length < 2) { toast('Need at least 2 players ready'); return; }
      const host = this.roomHost();   // the game's creator starts it (fallback: first seated player who's here)
      if (!host || host.id !== AUTH.me.id) { toast('Only the game creator can start'); return; }
      if (!ready.some((r) => r.id === host.id)) { toast('Ready up before starting'); return; }
      const asleep = ready.filter((p) => p.away && p.id !== AUTH.me.id);
      const seated = ready.filter((p) => !asleep.includes(p)).slice(0, MAX_SEATS), n = seated.length;
      if (n < 2) { toast('Need at least 2 players with the app open'); return; }
      if (asleep.length) toast(`Started without ${nameList2(asleep.map((p) => p.name))} (phone asleep)`);
      // honour preferred colors; ties resolved randomly. The host's OWN pref comes from local
      // state — its presence echo may lag behind a just-tapped lobby swatch.
      const colorOf = assignSeatColors(seated.map((p) => p.id === AUTH.me.id ? Object.assign({}, p, { pref: this.myPref() }) : p));
      const players = seated.map((p, i) => ({ seat: i, color: colorOf[p.id], name: p.name, playerId: p.id, avatar: p.avatar || null }));
      const playerN = n;   // the seats actually dealt in (idle "here, not seated" people don't change the target)
      // a stand-in host (the creator's phone has been gone a while) starts the game the CREATOR set up
      const cr = this.creatorOf(this.table), fromCr = cr && cr.id !== AUTH.me.id ? wsInfo(cr.ws) : null;
      const set = fromCr ? { target: cr.target != null ? cr.target : null, whoStarts: fromCr.ws, friendly: fromCr.friendly, cup: fromCr.cup, cupName: '', tc: tcParse(cr.tc) }
        : { target: this.targetPoints, whoStarts: this.whoStarts, friendly: this.friendly, cup: this.cup, cupName: this.cupName, tc: { ap: this.autoPass, s: this.turnSec } };
      const target = (set.target != null ? set.target : targetForN(playerN));   // host's chosen win target, else the count default
      let gstate;
      try { gstate = C.createGame({ id: 'table', players: players.map((p) => ({ color: p.color, name: p.name })), seed: (Math.random() * 1e9) | 0, targetPoints: target, randomFirst: true }); }
      catch (e) { toast('Start failed: ' + e.message); return; }
      gstate.whoStarts = set.whoStarts;
      if (set.friendly) gstate.friendly = true;   // 🤝 not recorded in stats
      if (tcAutoFor(set.tc.ap, playerN)) gstate.tc = { s: set.tc.s };   // ⏳ the turn timer passes a turn that runs out
      if (set.cup) {
        try { await STATS.load(); } catch (_) { }   // past cups, so a repeated name gets its number
        gstate.cup = { id: Math.random().toString(36).slice(2, 10), name: uniqueCupName((set.cupName || '').trim() || pickCupName()), games: set.cup, n: 1, host: host.id, hist: [], at: Date.now() };
      }
      if (gstate.whoStarts === 'rps' || gstate.whoStarts === 'poker') gstate.rps = newRps(gstate.players, 4500, gstate.whoStarts);   // the 3·2·1 countdown runs first
      const c = NET.init();
      // never start OVER a live game — a stale ready-screen (slow fetch, resumed PWA) must not
      // clobber a match in progress on this code. Check the row right before writing.
      const { data: cur } = await c.from('games').select('*').eq('code', NET.code).maybeSingle();
      if (cur && cur.phase === 'playing' && cur.state && cur.state.phase !== 'ended') { toast('A game is already running at this table'); NET.onRow(cur); return; }
      if (cur && cupBetween(cur.state) && Date.now() - (this.cupKillAt || 0) > 6000) { this.cupKillAt = Date.now(); toast(`${cupTitle(cur.state.cup)} is paused here. Tap Start again to end it`); return; }
      if (cur && cur.state && cur.state.phase === 'ended') { purgeVoice(NET.code); try { c.rpc('clear_game_chat', { p_code: NET.code }).then(() => { }, () => { }); } catch (_) { } }   // the finished game's chat goes with it
      // write over exactly the row we just checked (version-guarded), so two Start taps can't both land
      let error = null;
      if (cur) {
        const r = await c.from('games').update({ phase: 'playing', players, state: gstate, target_points: target, version: (cur.version || 0) + 1, host_id: AUTH.me.id })
          .eq('code', NET.code).eq('version', cur.version).select('version');
        error = r.error; if (!error && (!r.data || !r.data.length)) { toast('Someone just started a game here'); return; }
      } else ({ error } = await c.from('games').insert({ code: NET.code, phase: 'playing', players, state: gstate, target_points: target, version: 1, host_id: AUTH.me.id }));
      if (error) toast('Start failed: ' + error.message);   // realtime drives everyone in
    },
    async reset() {   // end this table's game -> its members back to the table lobby.
      // Guarded by SEAT, not by my possibly-stale version: a player seated in the live row is
      // entitled to end it, retrying the compare-and-swap around concurrent moves (a silent no-op
      // here left the row 'playing' and the poll yanked the quitter straight back into the game).
      // A client NOT seated in a live row is a stale old session on the reused standing code —
      // it must never idle someone else's game.
      const c = NET.init(); if (!c || !NET.code) return;
      const code = NET.code;
      for (let i = 0; i < 4; i++) {
        const { data: cur } = await c.from('games').select('version,phase,players,state').eq('code', code).maybeSingle();
        if (!cur) return;   // no row -> nothing to reset
        const seated = (cur.players || []).some((p) => p && p.playerId === (AUTH.me && AUTH.me.id));
        if (cur.phase === 'playing' && cur.state && !seated) return;   // someone else's live game -> hands off
        const { data } = await c.from('games').update({ phase: 'idle', state: null, players: [], version: 0 })
          .eq('code', code).eq('version', cur.version).select('code');
        if (data && data.length) {
          purgeVoice(code);   // the game's over -> drop its voice clips
          try { c.rpc('clear_game_chat', { p_code: code }).then(() => { }, () => { }); } catch (_) { }   // ...and its chat
          return;
        }
        await new Promise((r) => setTimeout(r, 150));   // raced a concurrent move -> re-read, try again
      }
    },
    // rematch: start a fresh game with the SAME seated players + win target, straight from the
    // victory screen. Version-guarded so two people tapping it doesn't spawn two games.
    async rematch(quiet) {
      const c = NET.init(); if (!c || !NET.code) return;
      if (svEndTimer) { clearTimeout(svEndTimer); svEndTimer = null; }   // cancel the surrender auto-return-to-lobby
      const seats = (gameSeats || []).filter((s) => s && s.color);
      if (seats.length < 2) { toast('Need the same players to rematch'); return; }
      const players = seats.map((p, i) => ({ seat: i, color: p.color, name: p.name, playerId: p.playerId || null, avatar: p.avatar || null }));   // rematch keeps everyone's color
      const target = (state && state.targetPoints) || targetForN(players.length);
      let gstate;
      try { gstate = C.createGame({ id: 'table', players: players.map((p) => ({ color: p.color, name: p.name })), seed: (Math.random() * 1e9) | 0, targetPoints: target, randomFirst: true }); }
      catch (e) { toast('Rematch failed: ' + e.message); return; }
      gstate.whoStarts = (state && state.whoStarts) || 'random';   // a rematch keeps the table's choice
      if (state && state.friendly) gstate.friendly = true;          // …and stays friendly
      if (state && state.tc) gstate.tc = { s: state.tc.s };        // …and keeps its turn timer
      if (state && state.cup) {   // next game of the cup carries the results so far; after the final, "rematch the cup" starts a fresh one
        const fin = cupFinal(state);
        gstate.cup = Object.assign({}, state.cup, { n: fin ? 1 : state.cup.n + 1, hist: fin ? [] : cupHist(state), stop: false }, fin ? { id: Math.random().toString(36).slice(2, 10), name: uniqueCupName(pickCupName(state.cup.name)), at: Date.now() } : {});
      }
      if (gstate.whoStarts === 'rps' || gstate.whoStarts === 'poker') gstate.rps = newRps(gstate.players, 6500, gstate.whoStarts);   // after the 5·4·3·2·1
      let prevV = NET.version > 0 ? NET.version : 1;
      if (quiet || !(NET.version > 0)) {
        let ok = !quiet, row = null;
        for (let i = 0; i < (quiet ? 5 : 1); i++) {   // the automatic start: only on the SERVER's word that everyone said yes
          ({ data: row } = await c.from('games').select('state,version').eq('code', NET.code).maybeSingle());
          const rs = row && row.state;
          if (!rs || rs.phase !== 'ended' || (rs.left || []).length || !rmPending(rs.rm)) return;   // over, or a "No" landed
          if (!quiet || rs.players.every((p) => rs.rm.votes && rs.rm.votes[p.color] === 'y')) { ok = true; break; }
          await new Promise((r) => setTimeout(r, 1200));   // the last "yes" may still be on its way
        }
        if (!ok || !row) return;
        prevV = row.version;
      }
      const { data, error } = await c.from('games')
        .update({ phase: 'playing', players, state: gstate, target_points: target, version: prevV + 1 })
        .eq('code', NET.code).eq('version', prevV).select('version');
      if (error) { toast('Rematch failed: ' + error.message); return; }
      if ((!data || !data.length) && !quiet) toast('Starting rematch…');   // someone else already tapped it — their write drives us in
    },
    leave() {
      this.myGame = null;
      const c = NET.init();
      if (c && AUTH.me) { try { c.rpc('presence_beat', { p: Object.assign(this.myPayload(), { mode: 'gone', table: null }) }).then(() => { }, () => { }); } catch (_) { } }   // drop off the roster immediately
      if (c && this.channel) { try { c.removeChannel(this.channel); } catch (_) { } this.channel = null; }
      if (c && NET.channel) { try { c.removeChannel(NET.channel); } catch (_) { } NET.channel = null; }
      if (NET.poll) { clearInterval(NET.poll); NET.poll = null; }
      stopHeartbeat();
      this.presence = {}; this.lastSeen = {}; this.lastPayload = {}; this.liveIds = new Set();
      this.mode = 'idle'; this.readyAt = 0; this.inProgress = false; this.lastRow = null; this.table = null; online = false; myColor = null; NET.started = false; NET.code = null;
    },
  };
  // A single 3s heartbeat while connected: expire stale presence-grace entries.
  let heartbeat = null;
  function startHeartbeat() { if (heartbeat) return; heartbeat = setInterval(() => { try { APPGATE.check(); APPGATE.maybeReload(); LOBBY.track(); LOBBY.pollPresence(); if (!NET.started) { pollLobbyChat(); LOBBY.findMyGame(); } netWatchdog(); } catch (_) { } }, 5000); }
  // The game must keep hearing from the server. If this phone has heard nothing for 12s it rebuilds its
  // connection; after 40s it reloads (and walks straight back into the game: LOBBY.join).
  function netWatchdog() {
    const typing = document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
    if (window.catanUpdatePending && !window.catanBusy() && AUTH.me && !document.hidden && !ARCHIVE && !typing) { window.catanUpdatePending = false; location.reload(); return; }   // a waiting update: now's a calm moment
    if (!NET.code || document.hidden) { NET.heardAt = Date.now(); return; }   // nothing to watch / asleep: start the clock afresh on wake
    const quiet = Date.now() - (NET.heardAt || Date.now());
    if (quiet > 40000 && NET.started) { toast('Reconnecting…'); location.reload(); return; }
    if (quiet > 12000 && Date.now() - (NET.rewiredAt || 0) > 12000) { NET.rewiredAt = Date.now(); NET.subscribe(); }
  }
  function stopHeartbeat() { if (heartbeat) { clearInterval(heartbeat); heartbeat = null; } }
  // On wake (tab visible / window focus / network back), republish our presence right away so a
  // phone that slept doesn't linger as "away" on everyone else's screen, and refresh what we see.
  function onWake() {
    if (document.hidden) return;
    try { LOBBY.track(); LOBBY.pollPresence(); } catch (_) { }
    if (NET.started) renderBanner(); else { lobbySig = null; renderLobby(); }
  }
  document.addEventListener('visibilitychange', onWake);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) APPGATE.check(); });
  window.addEventListener('focus', onWake);
  window.addEventListener('online', onWake);
  // ===== lobby chat — ONE continuous group conversation shown in BOTH the games list and the
  // table lobby (messages table, fixed code 'LOBBY'; polled — same reliable transport as in-game
  // chat). 48h retention server-side.
  const LCHAT = { msgs: [], lastId: 0, loaded: false, loading: false };
  let lchatDraft = '';
  async function pollLobbyChat() {
    const c = NET.init(); if (!c || !AUTH.me || LCHAT.loading) return;
    LCHAT.loading = true;
    try {
      const first = !LCHAT.lastId;   // first load: the newest 50 (then keep catching up oldest-first)
      let { data, error } = await c.from('messages').select('id,name,avatar,body,type,sender,created_at')
        .eq('code', 'LOBBY').gt('id', LCHAT.lastId).order('id', { ascending: !first }).limit(50);
      if (first && Array.isArray(data)) data = data.reverse();
      if (!error && Array.isArray(data) && data.length) {
        data.forEach((m) => { if (m.id > LCHAT.lastId) { LCHAT.lastId = m.id; if (m.type !== 'voice' && !LCHAT.msgs.some((x) => x.id === m.id)) LCHAT.msgs.push(m); } });
        LCHAT.msgs.sort((a, b) => a.id - b.id);   // my own sent message may already be in, ahead of one sent just before it
        if (LCHAT.msgs.length > 100) LCHAT.msgs = LCHAT.msgs.slice(-100);
        renderLobbyChat();
      }
      LCHAT.loaded = true;
    } catch (_) { }
    LCHAT.loading = false;
  }
  async function sendLobbyChat() {
    const el = $('lchatIn'); const text = (el && el.value || '').trim().slice(0, 200);
    if (!text) return;
    lchatDraft = ''; if (el) el.value = '';
    const c = NET.init(); if (!c || !AUTH.me) return;
    const { data, error } = await c.from('messages')
      .insert({ code: 'LOBBY', name: AUTH.me.name, avatar: AUTH.me.avatar || null, sender: AUTH.me.id, type: 'text', body: text })
      .select('id,name,avatar,body,type,sender,created_at').maybeSingle();
    if (error) { toast('Message failed'); lchatDraft = text; renderLobbyChat(); return; }
    // show it now, but leave the cursor alone: a friend's message posted just before mine still has to arrive
    if (data && !LCHAT.msgs.some((m) => m.id === data.id)) { LCHAT.msgs.push(data); LCHAT.msgs.sort((a, b) => a.id - b.id); renderLobbyChat(); }
  }
  function renderLobbyChat() {
    lvFillPeek(); if (lvOn()) lvChrome();
    const el = $('lchatlist'); if (!el) return;
    const nearBottom = !el.childElementCount || el.scrollHeight - el.scrollTop - el.clientHeight < 80 || (LCHAT.msgs.length && LCHAT.msgs[LCHAT.msgs.length - 1].sender === (AUTH.me && AUTH.me.id));
    if (LV.tab === 'chat') { lvMarkSeen(); lvChrome(); }
    const mineId = AUTH.me && AUTH.me.id;
    el.innerHTML = LCHAT.msgs.length
      ? LCHAT.msgs.map((m) => {   // oldest first, newest at the bottom (like any messenger)
        const t = m.created_at ? relTime(new Date(m.created_at).getTime()) : '', mine = m.sender === mineId;
        return `<div class="lvmsg${mine ? ' mine' : ''}">${mine ? '' : faceHTML(m.name, m.avatar, 'sm')}<div class="lvbub">${mine ? '' : `<b class="lvwho">${escapeHtml(m.name || '?')}</b>`}`
          + `${escapeHtml(m.body || '')}<span class="lvt">${t}</span></div></div>`;
      }).join('')
      : (LCHAT.loaded ? '<p class="lcempty">Say hi. Everyone in the group sees this.</p>' : '<p class="lcempty">Loading…</p>');
    if (nearBottom) el.scrollTop = el.scrollHeight;   // don't yank someone reading older messages
  }
  let lobbySig = null;
  // Menu navigation (Switch player / Change PIN / Back to players / Back to lobby) fires on
  // pointerup via a capture-phase delegate on document. pointerup (not click) so a re-render
  // landing between press and release can't swallow it, and because some mobile browsers drop
  // the synthetic click on these screen-switching buttons while pointerup always lands.
  document.addEventListener('pointerup', (e) => {
    const b = e.target && e.target.closest && e.target.closest('[data-nav]');
    if (!b) return;
    const a = b.getAttribute('data-nav');
    if (a === 'logout') CATAN.lobbyLogout();
    else if (a === 'changepin') CATAN.authChangePin();
    else if (a === 'players') CATAN.backToPlayers();
    else if (a === 'lobby') CATAN.showLobby();
    else if (a === 'profile') CATAN.manageProfile();
    else if (a === 'profback') CATAN.manageProfile();
    else if (a === 'stats') CATAN.openStats();
    else if (a === 'back') CATAN.lobbyBack();
    else if (a.startsWith('tab:')) CATAN.lvTab(a.slice(4));
  }, true);
  // ---- Stats — real data from public.game_results (one row written per finished game) ----
  // In-memory game shape: { date:'Jun 29', ym:'2026-06', standings:[{n,pts,lr,la}] } (index 0 = winner).
  const MONTH_FULL = { Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', May: 'May', Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December' };
  const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function pkey(s) { return s.id || s.n; }   // player identity key: persistent id if present, else the name
  const STATS_MIN_GAMES = 5;   // games needed to be ranked on the Stats board
  // One clock for the whole group: every phone files a game under the same night, month and year, wherever it is.
  // (Before, each phone used its own time zone: on a phone in Dubai, games finished after 9 pm in Amsterdam on 30 Nov
  // counted in December, so its December had 16 games and everyone else's 12.) Times on screen stay in the phone's time.
  const GROUP_TZ = 'Europe/Amsterdam';
  const NIGHT_SHIFT = 6 * 3600e3;   // a game night runs until 6 in the morning
  let groupFmt = null;
  function groupDay(t) {   // 'YYYY-MM-DD' of the moment t on the group clock (falls back to the phone's clock)
    try {
      groupFmt = groupFmt || new Intl.DateTimeFormat('en-US', { timeZone: GROUP_TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
      const p = {}; groupFmt.formatToParts(new Date(t)).forEach((x) => { p[x.type] = x.value; });
      if (p.year && p.month && p.day) return p.year + '-' + p.month + '-' + p.day;
    } catch (e) { /* no time-zone support */ }
    const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function nightOf(at) { return groupDay(at - NIGHT_SHIFT); }   // the game night a finish time belongs to
  const STATS = {
    games: [], loaded: false, loading: null, nameMap: {},
    // fetch finished games from the DB (cached; a new result clears `loaded` to force a refetch)
    load(force) {
      if (STATS.loading) return STATS.loading;
      if (STATS.loaded && !force) return Promise.resolve();
      const c = NET.init();
      if (!c) { STATS.loaded = true; STATS.games = []; return Promise.resolve(); }
      // `snap` = the saved final board's game id (only its id: the boards themselves load on tap). If the
      // `final` column isn't there yet, fall back to the plain list.
      const q = (cols) => c.from('game_results').select(cols).order('finished_at', { ascending: false }).limit(1000);
      STATS.loading = q('game_id,standings,finished_at,snap:final->>id').then((r) => (r.error ? q('game_id,standings,finished_at') : r)).then(
        ({ data, error }) => {
          STATS.loading = null; STATS.loaded = true;
          if ((error || !data) && force && STATS.games.length) return;   // a failed refresh keeps the games we already have
          STATS.loadedAt = Date.now();
          STATS.games = ((!error && data) ? data : []).filter((r) => Array.isArray(r.standings) && r.standings.length).map((r) => {
            // month and year come from the game's night on the group clock, so every phone counts the same games
            const d = new Date(r.finished_at), mo = d.getMonth(), nt = nightOf(d.getTime());
            return { gid: r.game_id || null, snap: !!r.snap, at: d.getTime(), date: MONTH_ABBR[mo] + ' ' + d.getDate() + ', ' + d.getFullYear(), nt, ym: nt.slice(0, 7),
              standings: r.standings.map((s) => ({ id: s.id || null, n: s.name, pts: s.pts, lr: s.lr ? 1 : 0, la: s.la ? 1 : 0, pen: s.penalty ? 1 : 0, cup: s.cup || null })) };
          });
          // Resolve the LATEST display name per identity key (games are newest-first, so the first
          // name seen for a key wins). Keying on the persistent player id means a rename never
          // splits a player's history — their old games and new games stay one row.
          STATS.nameMap = {};
          STATS.games.forEach((g) => g.standings.forEach((s) => { const k = pkey(s); if (!STATS.nameMap[k]) STATS.nameMap[k] = s.n; }));
        },
        () => { STATS.loading = null; STATS.loaded = true; if (!(force && STATS.games.length)) STATS.games = []; });
      return STATS.loading;
    },
    nameFor(k) { return (STATS.nameMap && STATS.nameMap[k]) || k; },
    seasonLabel(ym) { if (!ym) return ''; const p = ym.split('-'); const lbl = MONTH_FULL[MONTH_ABBR[(+p[1]) - 1]]; return (+p[0] === new Date().getFullYear()) ? lbl : lbl + ' ' + p[0]; },
    // compact label for the season strip: "Jul" in the current year, "Jul '25" otherwise
    seasonPill(ym) { const p = ym.split('-'); const mo = MONTH_ABBR[(+p[1]) - 1]; return (+p[0] === new Date().getFullYear()) ? mo : mo + " '" + String(p[0]).slice(2); },
    seasons() { const u = [...new Set(STATS.games.map((g) => g.ym))]; u.sort(); return u; },
    curSeason() { const s = STATS.seasons(); return s[s.length - 1]; },
    years() { return [...new Set(STATS.games.map((g) => +g.ym.split('-')[0]))].sort((a, b) => b - a); },   // desc
    monthsIn(year) { return STATS.seasons().filter((ym) => +ym.split('-')[0] === year).sort().reverse(); },   // yms in a year, newest first
    monthShort(ym) { return MONTH_ABBR[(+ym.split('-')[1]) - 1]; },   // "Jul" (the year is shown separately in the year row)
    filter(season) { return season === 'all' ? STATS.games : String(season).length === 4 ? STATS.games.filter((g) => g.ym.startsWith(season + '-')) : STATS.games.filter((g) => g.ym === season); },
    board(games, min = STATS_MIN_GAMES) {
      const m = {}, get = (k) => (m[k] = m[k] || { key: k, gp: 0, w: 0, ps: 0, lr: 0, la: 0, pen: 0 });
      games.forEach((g) => {
        g.standings.forEach((s, i) => { const p = get(pkey(s)); p.gp++; p.ps += i + 1; if (i === 0) p.w++; if (s.lr) p.lr++; if (s.la) p.la++; if (s.pen) p.pen++; });
      });
      // ranked by win % (ties: more wins, then better average place); fewer than STATS_MIN_GAMES games sit below, unranked
      return Object.values(m).map((p) => ({ key: p.key, name: STATS.nameFor(p.key), gp: p.gp, w: p.w, lr: p.lr, la: p.la, pen: p.pen, winpct: Math.round((100 * p.w) / p.gp), rate: p.w / p.gp, ranked: p.gp >= min, avg: p.ps / p.gp }))
        .sort((a, b) => (b.ranked - a.ranked) || b.rate - a.rate || b.w - a.w || a.avg - b.avg);
    },
    streak(key, games = STATS.games) {
      const gs = games.filter((g) => g.standings.some((s) => pkey(s) === key)).slice().reverse();   // oldest -> newest
      let best = 0, run = 0; gs.forEach((g) => { if (pkey(g.standings[0]) === key) { run++; if (run > best) best = run; } else run = 0; });
      return { cur: run, best };
    },
    h2h(key, games = STATS.games) {
      const h = {};
      games.forEach((g) => { const me = g.standings.findIndex((s) => pkey(s) === key); if (me < 0) return;
        g.standings.forEach((s, i) => { const ok = pkey(s); if (ok === key) return; const o = (h[ok] = h[ok] || { w: 0, l: 0, name: STATS.nameFor(ok) }); if (me < i) o.w++; else o.l++; }); });
      return h;
    },
    // every cup, newest first: its final standings are the rows of its latest recorded game
    cups() {
      const by = {};
      STATS.games.forEach((g) => {
        const c = g.standings[0] && g.standings[0].cup; if (!c || !c.id) return;
        // a cup idle past the 6h cleanup can never resume: it ended early, its leader is the champion
        if (!by[c.id] || c.n > by[c.id].n) by[c.id] = { id: c.id, name: c.name, n: c.n, of: c.of, fin: !!c.fin || c.n >= c.of || Date.now() - g.at > 6 * 36e5, date: (by[c.id] && by[c.id].date) || g.date, rows: g.standings.filter((x) => x.cup).slice().sort((a, b) => a.cup.cr - b.cup.cr) };
      });
      return Object.values(by);
    },
    detail(key, games = STATS.games) { const a = STATS.board(games).find((p) => p.key === key); return a ? { ...a, ...STATS.streak(key, games), h2h: STATS.h2h(key, games) } : null; },
  };
  // Write one row when a game ends. Every seated client attempts it; a board-fingerprint game_id
  // (identical on every device, stable across reconnects) dedups so exactly one row lands.
  let lastRecorded = null;
  function recordResult() {
    if (ARCHIVE || !online || !NET.code || !NET.client || !state || state.phase !== 'ended' || !state.winner) return;   // a past game on screen is never re-recorded
    if (state.friendly) return;   // 🤝 friendly: played for fun, never in the stats
    if (NET.inflight > 0) return;   // my own move is still on its way: record once the server has it (see syncAction)
    if (state.quitBy && state.qv && (!state.qv.done || !state.qv.count)) return;   // a quit: only once the table votes to count it
    const seatId = {};   // color -> persistent player id, from the game's seat map (rename-proof stats key)
    (gameSeats || []).forEach((s) => { if (s && s.color) seatId[s.color] = s.playerId || null; });
    const quitter = state.quitBy || null;
    const rows = finishOrder(state);   // winner 1st, a mid-game quitter last, the rest by VP
    // a cup game also carries the cup's running standings (cp points, cr rank): its latest game = the final table
    const cupRank = {}; if (state.cup) cupTable(state).forEach((r, i) => { cupRank[r.p.color] = { cp: r.pts, cr: i + 1 }; });
    const standings = rows.map(({ p, vp }, i) => {
      const s = { id: seatId[p.color] || null, name: p.name, color: p.color, pts: vp, place: i + 1, lr: p.hasLongestRoad ? 1 : 0, la: p.hasLargestArmy ? 1 : 0 };
      if (p.color === quitter) s.penalty = 1;   // quit mid-game -> flagged (shown in the Penalties column)
      if (cupRank[p.color]) s.cup = Object.assign({ id: state.cup.id || ((state.cup.host || '') + ':' + state.cup.name), name: state.cup.name, n: state.cup.n, of: state.cup.games, fin: cupFinal(state) ? 1 : 0 }, cupRank[p.color]);
      return s;
    });
    const fp = ((state.board && state.board.hexes) || []).map((h) => ((h.terrain || '?')[0]) + (h.token || '')).join('');
    const gameId = (NET.code || '?') + ':' + fp + (quitter ? ':q' : '');   // a quit end is a distinct record
    if (lastRecorded === gameId) return;
    lastRecorded = gameId;
    const row = { game_id: gameId, code: NET.code, player_count: state.players.length, standings };
    const save = (r) => NET.client.from('game_results').upsert(r, { onConflict: 'game_id', ignoreDuplicates: true });
    let snap = null; try { snap = finalSnapshot(state); } catch (_) { }
    // the final board rides along; if that write fails for any reason, the result alone still lands
    save(snap ? Object.assign({ final: snap }, row) : row).then(({ error }) => {
      if (!error) { STATS.loaded = false; return; }
      if (!snap) { console.warn('stats save failed:', error.message); return; }
      save(row).then(({ error: e2 }) => { if (e2) console.warn('stats save failed:', e2.message); else STATS.loaded = false; });
    });
  }
  // the finished game as it looked at the end (stats' "past game" viewer). Drops what means nothing
  // after the game (rng seed, undrawn deck, who-starts hands, open trades/votes, setup steps); keeps the
  // seat map minus photos (those come from the roster when it's viewed).
  const SNAP_DROP = ['rngState', 'devDeck', 'rps', 'pendingTrade', 'stealCandidates', 'pendingDiscards', 'setupOrder', 'setupIndex', 'setupLastVertex', 'sv', 'rm'];
  function finalSnapshot(st) {
    const o = JSON.parse(JSON.stringify(st));
    SNAP_DROP.forEach((k) => { delete o[k]; });
    o.seats = (gameSeats || []).filter(Boolean).map((x) => ({ color: x.color, playerId: x.playerId || null, name: x.name || null }));
    return o;
  }
  // ---- a past game's final board, read-only (opened from Stats → Recent games) ----
  async function openPastGame(gid) {
    const c = NET.init(); if (!c || NET.started) return;
    const { data, error } = await c.from('game_results').select('final,finished_at').eq('game_id', gid).maybeSingle();
    if (NET.started) return;   // a real game started while this was loading: it wins
    if (error || !data || !data.final || !data.final.board) { toast("This game's board wasn't saved"); return; }
    const s = data.final, roster = LV.roster || [];
    s.devDeck = s.devDeck || []; s.archived = true;
    gameSeats = (s.seats || []).map((x) => { const r = roster.find((q) => q && String(q.name || '').toLowerCase() === String(x.name || '').toLowerCase()); return Object.assign({}, x, { avatar: (r && r.avatar) || null }); });
    ARCHIVE = { at: new Date(data.finished_at).getTime() };
    online = false; myColor = null; victoryShownFor = null;
    enterGame(s);
  }
  function closePastGame() { ARCHIVE = null; showLobby(); }
  const ROAD_ICO = (ASSETS.pieces && ASSETS.pieces['road-eastwest'] && (ASSETS.pieces['road-eastwest'].yellow || ASSETS.pieces['road-eastwest'].red)) || '';
  let statsSeason = null;   // null = latest month with games, 'all' = all time, 'YYYY' = a whole year, 'YYYY-MM' = a month
  let ST3 = null;   // { view: 'main' | 'nights' | 'custom', key, a, b, cal: 'YYYY-MM' }
  let statsMore = 12;       // recent-games items on screen; "Show more games" adds 12, a new filter resets it
  let statsCount = 'big';   // 'big' = 3 & 4 players (the default: the group doesn't count 2-player games); null = all sizes; 2 | 3 | 4 = only that many
  function recentRowsHTML(games, limit) {
    const gs = limit ? games.slice(0, limit) : games;
    return gs.map((g) => {
      const others = g.standings.slice(1).map((s) => escapeHtml(s.n)).join(', ');
      return `<div class="rgrow"><span class="rgwin">🏆 ${escapeHtml(g.standings[0].n)}</span>` +
        `<span class="rgfield">${others}</span><span class="rgdate">${g.standings.length}p · ${g.date}</span></div>`;
    }).join('');
  }
  // the stats screens draw into the Stats tab when the lobby frame is up, else as their own card
  function statsOut(html) {
    ST3 = null;   // any redraw closes the range sheet
    if (lvOn()) { LV.tab = 'stats'; LV.sheet = null; const sh = $('lv-sheet'); if (sh) sh.innerHTML = ''; const d = $('lobby-dyn'); if (d) d.innerHTML = `<div class="lvstats">${html}</div>`; lvChrome(); return; }
    titleCard(html);
  }
  // ---- Stats screens (v183): filters as chips, a podium, a photo leaderboard, cups card, recent games ----
  function stAv(name, cls) { const r = (LV.roster || []).find((x) => x && String(x.name).toLowerCase() === String(name).toLowerCase()); return faceHTML(name, r && r.avatar, cls); }
  function stWhen(at) {
    if (!at) return '';
    const d = new Date(at), now = new Date(), day = 86400000;
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    if (at >= start) return 'Today<br>' + hm;
    if (at >= start - day) return 'Yesterday';
    return MONTH_ABBR[d.getMonth()] + ' ' + d.getDate() + (d.getFullYear() !== now.getFullYear() ? ', ' + d.getFullYear() : '');
  }
  function stArg(k) { return encodeURIComponent(k).replace(/'/g, '%27'); }
  // cups, rebuilt from the tagged game rows (latest game of each cup = its final standings)
  // ---- Cups inside Stats (2026-11-12): a cup is one card among the recent games, trophies sit on people,
  // and each cup has its own page (cup table + its games). Cup points only decide the cup: every cup game
  // also counts as a normal win or loss on the leaderboard.
  const TROPHY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 3h12v3h3v3a5 5 0 0 1-5 5h-.3A6 6 0 0 1 13 16.9V19h4v2H7v-2h4v-2.1A6 6 0 0 1 8.3 14H8a5 5 0 0 1-5-5V6h3zm0 5H5v1a3 3 0 0 0 1.1 2.3zm12 0v3.3A3 3 0 0 0 19 9V8z"/></svg>';
  function gCup(g) { const c = g.standings[0] && g.standings[0].cup; return c && c.id ? c : null; }
  // cups with a game among `games` (the month / size filter on screen), newest first
  function cupsIn(games) { const ids = new Set(); games.forEach((g) => { const c = gCup(g); if (c) ids.add(c.id); }); return STATS.cups().filter((c) => ids.has(c.id)); }
  function cupGames(id) { return STATS.games.filter((g) => { const c = gCup(g); return c && c.id === id; }).sort((a, b) => gCup(b).n - gCup(a).n); }
  function cupWins(games) { const w = {}; cupsIn(games).filter((c) => c.fin).forEach((c) => { const k = pkey(c.rows[0]); w[k] = (w[k] || 0) + 1; }); return w; }
  function trophyTag(n) { return n ? `<span class="st2tro" title="Cups won">${TROPHY_SVG}${n > 1 ? n : ''}</span>` : ''; }
  function cupLine(c) {
    const champ = STATS.nameFor(pkey(c.rows[0])), second = c.rows[1] ? STATS.nameFor(pkey(c.rows[1])) : '';
    const len = c.n < c.of ? (c.fin ? `${c.n} of ${c.of} games, ended early` : `${c.n} of ${c.of} played so far`) : `${c.of} games`;
    return { champ, title: c.fin ? `${champ} won ${cupTitle(c.name, c.of)}` : `${cupTitle(c.name, c.of)} · unfinished`, sub: len + (c.fin && second ? ` · ${second} 2nd` : '') };
  }
  function cupCardHTML(c, open) {
    const L = cupLine(c), gs = cupGames(c.id);
    const inner = open ? gs.map((g) => { const w = g.standings[0];
      return `<div class="st2cg"><span class="st2cgn">Game ${gCup(g).n}</span>${stAv(w.n, 'sm')}<span class="st2cgt">${escapeHtml(w.n)} won · beat ${escapeHtml(g.standings.slice(1).map((x) => x.n).join(', '))}</span></div>`; }).join('') : '';
    return `<button class="st2cc${open ? ' open' : ''}" onclick="CATAN.statsCup('${stArg(c.id)}')"><span class="st2cch"><span class="st2cci">${TROPHY_SVG}</span><span class="st2gt"><b>${escapeHtml(L.title)}</b><span>${escapeHtml(L.sub)}</span></span><span class="st2gw">${stWhen(gs[0] ? gs[0].at : 0)}<span class="st2gv">›</span></span></span>${inner}</button>`;
  }
  function statsCupScreen(id) {
    const c = STATS.cups().find((x) => x.id === id);
    if (!c) { statsScreen(); return; }
    const L = cupLine(c), gs = cupGames(id), vp = {};
    gs.forEach((g) => g.standings.forEach((x) => { const k = pkey(x); vp[k] = (vp[k] || 0) + (x.pts || 0); }));
    const ptsRule = c.rows.length >= 4 ? '3 for a win, 2 for 2nd, 1 for 3rd' : c.rows.length === 3 ? '3 for a win, 1 for 2nd' : '3 for a win';
    const table = c.rows.map((r, i) => { const k = pkey(r);
      return `<button class="st2ct" onclick="CATAN.statsPlayer('${stArg(k)}')"><span class="st2rk">${i + 1}</span>${stAv(STATS.nameFor(k), 'sm')}<b>${escapeHtml(STATS.nameFor(k))}</b><span class="st2ctv">${vp[k] || 0}</span><span class="st2ctp">${r.cup.cp}</span></button>`; }).join('');
    const games = gs.map((g) => { const w = g.standings[0], open = g.snap && g.gid ? ` onclick="CATAN.openPast('${encodeURIComponent(g.gid)}')"` : '';
      return `<div class="st2g${open ? ' tap' : ''}"${open}>${stAv(w.n, 'sm')}<span class="st2gt"><b>Game ${gCup(g).n} · ${escapeHtml(w.n)} won</b><span>beat ${escapeHtml(g.standings.slice(1).map((x) => x.n).join(', '))}</span></span><span class="st2gw">${stWhen(g.at)}${open ? '<span class="st2gv">🗺️ board ›</span>' : ''}</span></div>`; }).join('');
    const unplayed = c.fin ? Array.from({ length: Math.max(0, c.of - c.n) }, (_, i) => `<div class="st2g dim"><span class="st2gt"><b>Game ${c.n + i + 1}</b><span>not played</span></span></div>`).join('') : '';
    const last = gs[0] ? new Date(gs[0].at) : null;
    statsOut(`<div class="st2" id="st2player"><div class="st2phead"><button class="lobback" onclick="CATAN.openStats()" title="Back to stats">←</button><h3>${escapeHtml(cupTitle(c.name, c.of))}</h3></div>
      <div class="st2champ big">${stAv(L.champ, c.fin ? 'xl' : 'md')}<div><b>${c.fin ? escapeHtml(L.champ) + ' is the champion' : 'Not finished yet'}</b><span>${c.of}-game cup${c.n < c.of && c.fin ? ', ended early after ' + c.n : ''}${last ? ' · ' + MONTH_ABBR[last.getMonth()] + ' ' + last.getDate() : ''}</span></div></div>
      <div class="st2sect"><span>CUP TABLE</span><span class="st2cth"><span>VP</span><span>PTS</span></span></div><div class="st2list">${table}</div>
      <div class="st2note">Cup points: ${ptsRule}. Ties go to most wins, then most VP. They decide the cup only: every cup game also counts as a normal win or loss on the leaderboard.</div>
      <div class="st2sect">GAMES</div><div class="st2list">${games}${unplayed}</div></div>`);
  }
  // table-size filter, shared by the Stats screen and a player's page: 'big' (3 & 4, default) | null (all) | 2 | 3 | 4
  function statsSizes() { const sizes = [...new Set(STATS.games.map((g) => g.standings.length))].sort(); if (typeof statsCount === 'number' && !sizes.includes(statsCount)) statsCount = 'big'; return sizes; }
  function sizeGames(gs) { return statsCount === 'big' ? gs.filter((g) => g.standings.length >= 3) : statsCount ? gs.filter((g) => g.standings.length === statsCount) : gs; }
  function bigLabel() { return STATS.games.some((g) => g.standings.length >= 5) ? '3+ players' : '3 & 4 players'; }   // 'big' = 3 or more (5-6 count too)
  function sizeLabel() { return statsCount === 'big' ? bigLabel() : statsCount ? statsCount + ' players' : 'all sizes'; }
  // ---- Stats filters (2026-12, option H on the design canvas, boards 26-27): one bar, the same on the Stats screen and a
  // player's page, pinned while the list scrolls. Row 1: ‹ November 2026 ▾ › (the arrows step month by month, year by year
  // or night by night; a range with nothing to step to shows × = back to this month). Tapping the name opens one sheet with
  // every range: game nights, last 30 days / 3 months, months and years, all time, custom dates (a calendar). Row 2: Players.
  // statsSeason encodes the range: null = latest month · 'YYYY-MM' · 'YYYY' · 'all' · 'n:YYYY-MM-DD' (a game night) ·
  // 'r:30' / 'r:3m' (up to today) · 'c:YYYY-MM-DD:YYYY-MM-DD' (custom, by night, both ends included)
  const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function ymdOf(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function ymdDate(s) { const p = s.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); }
  function gNight(g) { return g.nt || (g.nt = nightOf(g.at)); }
  function nightNow() { return nightOf(Date.now()); }
  function dayLbl(s) { const d = ymdDate(s); return WEEKDAY[d.getDay()] + ' ' + d.getDate() + ' ' + MONTH_ABBR[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''); }
  function shortDay(s) { const d = ymdDate(s); return d.getDate() + ' ' + MONTH_ABBR[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''); }
  function nightName(s) { const t = nightNow(), y = ymdOf(new Date(ymdDate(t).getTime() - 864e5 + 7200e3)); return s === t ? 'Tonight' : s === y ? 'Last night' : dayLbl(s); }
  function hhmm(at) { const d = new Date(at); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function nightsOf(gs) { return [...new Set(gs.map(gNight))].sort(); }   // oldest first
  function rollFrom(r) {   // 3 months back on the same day (clamped: 31 May -> 28/29 Feb), at the same time of day
    const d = new Date(); if (r === '30') return d.getTime() - 30 * 864e5;
    const t = new Date(d.getFullYear(), d.getMonth() - 3, 1, d.getHours(), d.getMinutes()); t.setDate(Math.min(d.getDate(), new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate())); return t.getTime();
  }
  function gamesWord(n) { return n + ' game' + (n === 1 ? '' : 's'); }
  // the range on screen: what it holds, what to call it, where the arrows go
  function statsPeriod() {
    const s0 = statsSeason || '', all = STATS.games, months = STATS.seasons(), years = STATS.years().map(String);
    let P = null, m;
    if (s0 === 'all') P = { kind: 'all', games: all };
    else if (/^\d{4}$/.test(s0) && years.includes(s0)) P = { kind: 'year', games: STATS.filter(s0), list: years.slice().sort() };
    else if (/^\d{4}-\d\d$/.test(s0) && months.includes(s0)) P = { kind: 'month', games: STATS.filter(s0), list: months };
    else if ((m = /^n:(\d{4}-\d\d-\d\d)$/.exec(s0))) P = { kind: 'night', d: m[1], games: all.filter((g) => gNight(g) === m[1]), list: nightsOf(sizeGames(all)).map((n) => 'n:' + n) };
    else if (s0 === 'r:30' || s0 === 'r:3m') { const from = rollFrom(s0.slice(2)); P = { kind: 'roll', from, games: all.filter((g) => g.at >= from) }; }
    else if ((m = /^c:(\d{4}-\d\d-\d\d):(\d{4}-\d\d-\d\d)$/.exec(s0)) && m[1] <= m[2]) P = { kind: 'custom', a: m[1], b: m[2], games: all.filter((g) => gNight(g) >= m[1] && gNight(g) <= m[2]) };
    const s = P ? s0 : STATS.curSeason();
    if (!P) P = { kind: 'month', games: STATS.filter(s), list: months };
    P.s = s;
    const n = sizeGames(P.games).length;
    if (P.kind === 'month') { P.label = MONTH_FULL[STATS.monthShort(s)] + ' ' + s.split('-')[0]; P.head = P.label; P.small = gamesWord(n); P.inTxt = 'in ' + P.label; }
    else if (P.kind === 'year') { P.label = 'All of ' + s; P.head = s; P.small = gamesWord(n); P.inTxt = 'in ' + s; }
    else if (P.kind === 'all') { const f = all.length ? new Date(all[all.length - 1].at) : new Date(); P.label = 'All time'; P.head = 'All time'; P.small = 'since ' + MONTH_ABBR[f.getMonth()] + ' ' + f.getFullYear() + ' · ' + gamesWord(n); P.inTxt = 'recorded yet'; }
    else if (P.kind === 'night') { const gs = sizeGames(P.games), nm = nightName(P.d); P.label = nm; P.head = dayLbl(P.d); P.inTxt = 'on ' + P.head;
      P.small = (nm !== P.head ? P.head + ' · ' : '') + gamesWord(n) + (gs.length ? ' · ' + hhmm(gs[gs.length - 1].at) + (gs.length > 1 ? '–' + hhmm(gs[0].at) : '') : ''); }
    else if (P.kind === 'roll') { P.label = s === 'r:30' ? 'Last 30 days' : 'Last 3 months'; P.head = P.label; P.small = shortDay(ymdOf(new Date(P.from))) + ' – today · ' + gamesWord(n); P.inTxt = 'in the ' + P.label.toLowerCase(); }
    else { P.label = P.a === P.b ? dayLbl(P.a) : shortDay(P.a) + ' – ' + shortDay(P.b); P.head = P.label; P.small = 'Custom · ' + gamesWord(n); P.inTxt = P.a === P.b ? 'on ' + P.label : 'between ' + shortDay(P.a) + ' and ' + shortDay(P.b); }
    if (P.list) { P.prev = P.list.filter((x) => x < s).pop() || null; P.next = P.list.find((x) => x > s) || null; }
    // short ranges can't wait for 5 games: a night (or a week or less of custom dates) ranks everyone who played
    P.min = P.kind === 'night' || (P.kind === 'custom' && Math.round((ymdDate(P.b) - ymdDate(P.a)) / 864e5) <= 6) ? 1 : STATS_MIN_GAMES;
    return P;
  }
  function statsBarHTML(P, key) {
    const k = key ? `, '${stArg(key)}'` : '', ka = key ? `'${stArg(key)}'` : "''";
    const arrow = (to, lbl, ch) => `<button class="st3arr" aria-label="${lbl}"${to ? ` onclick="CATAN.statsSeason('${to}'${k})"` : ' disabled'}>${ch}</button>`;
    const unit = P.kind === 'year' ? 'Year' : P.kind === 'night' ? 'Night' : 'Month';
    const left = P.list ? arrow(P.prev, unit + ' before', '‹') : `<button class="st3arr st3x" aria-label="Back to this month" onclick="CATAN.statsSeason(''${k})">×</button>`;
    const right = P.list ? arrow(P.next, unit + ' after', '›') : '<span class="st3arr" aria-hidden="true"></span>';
    const sizes = statsSizes();
    const seg = (v, on, lbl) => `<button class="st3seg${on ? ' on' : ''}" onclick="CATAN.statsCount(${v === null ? 'null' : typeof v === 'number' ? v : `'${v}'`}${k})">${lbl}</button>`;
    const segs = sizes.length < 2 ? '' : `<div class="st3row"><span class="st3lab">Players</span><div class="st3segs">${seg('big', statsCount === 'big', '3+')}${sizes.filter((x) => x >= 3).map((x) => seg(x, statsCount === x, x)).join('')}${sizes.includes(2) ? seg(2, statsCount === 2, '2') : ''}${seg(null, statsCount === null, 'All')}</div></div>`;
    return `<div class="st3bar"><div class="st3row"><div class="st3per">${left}<button class="st3pick" onclick="CATAN.statsSheet('main', ${ka})"><span class="st3lb"><span>${escapeHtml(P.label)}</span><i>▾</i></span><small>${escapeHtml(P.small)}</small></button>${right}</div></div>${segs}</div>`;
  }
  // ---- the range sheet (drawn into the lobby's sheet slot; any stats redraw closes it)
  function stSheetDraw() {
    let host = $('lv-sheet');
    if (!host) { host = $('st3host') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'st3host' })); }
    host.innerHTML = ST3 ? `<div class="lvdim" onclick="CATAN.statsSheet(null)"></div><div class="lvsheet st3sh" role="dialog" aria-label="Show games from">${stSheetBody()}</div>` : '';
  }
  function stNightSum(gs) {   // "Ramzi won 3" / "Nasam & Lapen won 2 each"
    const b = STATS.board(gs, 1).sort((x, y) => y.w - x.w || x.avg - y.avg), top = b.filter((p) => p.w === b[0].w);
    return top.length === 1 ? `${top[0].name} won ${top[0].w}` : top.length === 2 ? `${top[0].name} & ${top[1].name} won ${top[0].w} each` : `${top.length} players won ${top[0].w} each`;
  }
  function stSheetBody() {
    const P = statsPeriod(), k = ST3.key ? `, '${stArg(ST3.key)}'` : '', ka = ST3.key ? `'${stArg(ST3.key)}'` : "''";
    const sz = sizeGames(STATS.games), go = (s) => `CATAN.statsSeason('${s}'${k})`;
    const opt = (s, title, sub) => `<button class="st3opt${P.s === s ? ' on' : ''}" onclick="${go(s)}"><b>${escapeHtml(title)}</b><span>${escapeHtml(sub)}</span></button>`;
    const view = (v, title, sub) => `<button class="st3opt" onclick="CATAN.statsSheet('${v}', ${ka})"><b>${escapeHtml(title)} ›</b><span>${escapeHtml(sub)}</span></button>`;
    const head = (title) => `<div class="lvgrab"></div><div class="st3shh">${ST3.view !== 'main' ? `<button class="st3back" onclick="CATAN.statsSheet('main', ${ka})" aria-label="Back">‹</button>` : ''}<span class="lvst">${title}</span></div>`;
    const nights = nightsOf(sz).reverse();
    if (ST3.view === 'nights') {
      let mo = '';
      return head('Pick a night') + `<div class="st3nights">${nights.map((n) => { const gs = sz.filter((g) => gNight(g) === n), d = ymdDate(n), mk = MONTH_FULL[MONTH_ABBR[d.getMonth()]] + ' ' + d.getFullYear();
        const h = mk !== mo ? `<div class="st3sg">${escapeHtml(mk.toUpperCase())}</div>` : ''; mo = mk;
        return h + `<button class="st3nrow${P.s === 'n:' + n ? ' on' : ''}" onclick="${go('n:' + n)}"><b>${escapeHtml(dayLbl(n))}</b><span>${gamesWord(gs.length)} · ${escapeHtml(stNightSum(gs))}</span></button>`; }).join('') || '<p class="muted">No games for this size yet.</p>'}</div>`;
    }
    if (ST3.view === 'custom') {
      const first = STATS.games.length ? gNight(STATS.games[STATS.games.length - 1]) : nightNow(), today = nightNow();
      const cal = ST3.cal, cy = +cal.slice(0, 4), cm = +cal.slice(5, 7) - 1, played = new Set(sz.map(gNight));
      const a = ST3.a, b = ST3.b || ST3.a;
      const lead = (new Date(cy, cm, 1).getDay() + 6) % 7, days = new Date(cy, cm + 1, 0).getDate(), cells = [];
      for (let i = 0; i < lead; i++) cells.push('<span></span>');
      for (let dd = 1; dd <= days; dd++) {
        const s = cal + '-' + String(dd).padStart(2, '0'), off = s > today, inR = a && s >= a && s <= b;
        const cls = 'st3day' + (inR ? ' in' : '') + (s === a ? ' a' : '') + (s === b && a ? ' b' : '') + (played.has(s) ? ' g' : '') + (s === today ? ' now' : '');
        cells.push(`<button class="${cls}"${off ? ' disabled' : ` onclick="CATAN.statsDay('${s}')"`} aria-label="${escapeHtml(dayLbl(s))}">${dd}</button>`);
      }
      const prevM = ymdOf(new Date(cy, cm - 1, 1)).slice(0, 7), nextM = ymdOf(new Date(cy, cm + 1, 1)).slice(0, 7);
      const n = a ? sz.filter((g) => gNight(g) >= a && gNight(g) <= b).length : 0;
      return head('Custom dates') + `<div class="st3flds"><div class="st3fld${!a || ST3.b ? ' on' : ''}"><span>FROM</span>${a ? escapeHtml(dayLbl(a)) : 'Tap a day'}</div><div class="st3fld${a && !ST3.b ? ' on' : ''}"><span>TO</span>${ST3.b ? escapeHtml(dayLbl(ST3.b)) : a ? 'Tap the last day' : '–'}</div></div>
        <div class="st3calh"><button class="st3arr" aria-label="Month before"${prevM >= first.slice(0, 7) ? ` onclick="CATAN.statsCal('${prevM}')"` : ' disabled'}>‹</button><b>${MONTH_FULL[MONTH_ABBR[cm]]} ${cy}</b><button class="st3arr" aria-label="Month after"${nextM <= today.slice(0, 7) ? ` onclick="CATAN.statsCal('${nextM}')"` : ' disabled'}>›</button></div>
        <div class="st3cal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => `<span class="st3dw">${x}</span>`).join('')}${cells.join('')}</div>
        <div class="st3hint">A gold dot = a day you played. Tap the first day, then the last.</div>
        <button class="btn full st3go"${a ? ` onclick="${go(a === b ? 'n:' + a : 'c:' + a + ':' + b)}"` : ' disabled'}>${a ? 'Show ' + gamesWord(n) : 'Pick the first day'}</button>`;
    }
    const lastN = nights[0];
    const mos = STATS.years().map((y) => `<div class="st3yr"><b>${y}</b><div class="st3mos">${STATS.monthsIn(y).slice().reverse().map((ym) => { const c = sz.filter((g) => g.ym === ym).length;
      return `<button class="st3mo${P.s === ym ? ' on' : ''}${c ? '' : ' dim'}" onclick="${go(ym)}">${STATS.monthShort(ym)}</button>`; }).join('')}<button class="st3mo${P.s === String(y) ? ' on' : ''}" onclick="${go(String(y))}">All of ${y}</button></div></div>`).join('');
    return head('Show games from') + `<div class="st3sg">GAME NIGHTS</div><div class="st3opts">${lastN ? opt('n:' + lastN, nightName(lastN) === dayLbl(lastN) ? 'Last game night' : nightName(lastN), dayLbl(lastN) + ' · ' + gamesWord(sz.filter((g) => gNight(g) === lastN).length)) : ''}${view('nights', 'Pick a night', nights.length + ' night' + (nights.length === 1 ? '' : 's') + ' so far')}</div>
      <div class="st3sg">UP TO TODAY</div><div class="st3opts">${opt('r:30', 'Last 30 days', gamesWord(sz.filter((g) => g.at >= rollFrom('30')).length))}${opt('r:3m', 'Last 3 months', gamesWord(sz.filter((g) => g.at >= rollFrom('3m')).length))}</div>
      <div class="st3sg">MONTHS AND YEARS</div>${mos}
      <div class="st3sg">EVERYTHING ELSE</div><div class="st3opts">${opt('all', 'All time', gamesWord(sz.length))}${view('custom', 'Custom dates', 'pick a start and end')}</div>`;
  }
  // one game night: who won it (most wins, then best average place), a small table, then its games
  function stNightHTML(games, board) {
    const b = board.slice().sort((x, y) => y.w - x.w || x.avg - y.avg), top = b.filter((p) => p.w === b[0].w);
    const t = top[0], avg = (p) => p.avg.toFixed(1);
    const names = top.map((p) => p.name), title = top.length === 1 ? `${t.name} won the night` : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}, ${t.w} win${t.w === 1 ? '' : 's'} each`;
    const sub = gamesWord(games.length) + ' · ' + (top.length === 1 ? `${t.w} of ${t.gp}` : avg(top[0]) !== avg(top[1]) ? `${top[0].name} ahead on average place (${avg(top[0])} vs ${avg(top[1])})` : 'level on average place too');
    const rows = b.map((p, i) => `<button class="st3nr" onclick="CATAN.statsPlayer('${stArg(p.key)}')"><span class="st2rk">${i + 1}</span>${stAv(p.name, 'sm')}<b>${escapeHtml(p.name)}</b><span class="w">${p.w}</span><span>${p.gp}</span><span>${avg(p)}</span></button>`).join('');
    return `<div class="st2champ big">${stAv(t.name, 'md')}<div><b>${escapeHtml(title)}</b><span>${escapeHtml(sub)}</span></div></div>
      <div class="st2sect"><span>THE NIGHT</span><span class="st3nh"><span>WON</span><span>OF</span><span>AVG</span></span></div><div class="st2list">${rows}</div>
      <div class="st2note">A night runs until 6 in the morning. Ranked by wins, then average place (1 = first).</div>`;
  }
  function statsScreen() {
    const back = lvOn() ? '' : `<div class="lobhead"><button class="lobback" onclick="CATAN.showLobby()" title="Back to lobby">←</button><h3>🏆 Stats</h3></div>`;
    if (!STATS.loaded) { statsOut(`${back}<p class="muted" style="text-align:center;padding:26px 0">Loading…</p>`); STATS.load().then(() => statsScreen()); return; }
    if (Date.now() - (STATS.loadedAt || 0) > 60000 && !STATS.loading) {   // games finished elsewhere since: refresh quietly
      const sig = (STATS.games[0] || {}).at + ':' + STATS.games.length;
      STATS.load(true).then(() => { if ((STATS.games[0] || {}).at + ':' + STATS.games.length !== sig && LV.tab === 'stats' && lvOn() && !$('st2player')) statsScreen(); });
    }
    if (!STATS.games.length) { statsOut(`${back}<p class="muted" style="text-align:center;padding:22px 8px;line-height:1.5">No games recorded yet.<br>Finish an online game and it'll show up here.</p>`); return; }
    const P = statsPeriod(), night = P.kind === 'night';
    const games = sizeGames(P.games);
    const board = STATS.board(games, P.min);
    const selLbl = P.head;   // always with the year
    const ranked = board.filter((p) => p.ranked), unranked = board.filter((p) => !p.ranked), tw = cupWins(games);
    const pod = ranked.slice(0, 3), order = [pod[1], pod[0], pod[2]].filter(Boolean);
    const podium = pod.length ? `<div class="st2pod">${order.map((p) => { const i = pod.indexOf(p);
      return `<button class="st2pc p${i + 1}" onclick="CATAN.statsPlayer('${stArg(p.key)}')">${i === 0 ? '<span class="st2crown">👑</span>' : ''}${stAv(p.name, i === 0 ? 'xl' : 'md')}<b>${escapeHtml(p.name)}${trophyTag(tw[p.key])}</b><span class="st2pct">${p.winpct}%</span><span class="st2sub">${p.w} of ${p.gp}</span><span class="st2step">${i + 1}</span></button>`; }).join('')}</div>` : '';
    const row = (p, rk) => `<button class="st2row${p.ranked ? '' : ' dim'}" onclick="CATAN.statsPlayer('${stArg(p.key)}')"><span class="st2rk">${rk}</span>${stAv(p.name, 'md')}<span class="st2nm"><b>${escapeHtml(p.name)}${trophyTag(tw[p.key])}</b><span>${p.w} win${p.w === 1 ? '' : 's'} · ${p.gp} game${p.gp === 1 ? '' : 's'}${p.ranked ? '' : ' · not ranked yet'}</span></span>`
      + `<span class="st2wp"><b>${p.winpct}%</b><span class="st2bar"><i style="width:${p.winpct}%"></i></span></span><span class="st2go">›</span></button>`;
    const rows = ranked.slice(3).map((p, i) => row(p, i + 4)).join('') + unranked.map((p) => row(p, '–')).join('');
    // recent games, newest first: a cup's games fold into one card where its latest game sits; the newest cup is open
    const seen = new Set(), items = [];
    let firstCup = true;
    let more = false;
    for (const g of games) {
      if (items.length >= statsMore) { more = true; break; }
      const c = gCup(g);
      if (c) { if (seen.has(c.id)) continue; seen.add(c.id); const cup = STATS.cups().find((x) => x.id === c.id); if (cup) { items.push(cupCardHTML(cup, firstCup)); firstCup = false; continue; } }
      const w = g.standings[0], open = g.snap && g.gid ? ` onclick="CATAN.openPast('${encodeURIComponent(g.gid)}')"` : '';
      items.push(`<div class="st2g${open ? ' tap' : ''}"${open}>${stAv(w.n, 'sm')}<span class="st2gt"><b>${escapeHtml(w.n)} won</b><span>beat ${escapeHtml(g.standings.slice(1).map((x) => x.n).join(', '))} · ${g.standings.length} players</span></span><span class="st2gw">${night ? hhmm(g.at) : stWhen(g.at)}${open ? '<span class="st2gv">🗺️ board ›</span>' : ''}</span></div>`);
    }
    const recent = items.join('');
    const gamesHTML = `<div class="st2sect">${night ? 'GAMES' : 'RECENT GAMES · ' + escapeHtml(selLbl.toUpperCase())}</div><div class="st2list">${recent}${more ? '<button class="st2more" onclick="CATAN.statsMore()">Show more games</button>' : ''}</div>`;
    const body = !games.length ? `<p class="muted" style="text-align:center;padding:22px 8px">No ${statsCount === 'big' ? '3 or 4-player ' : statsCount ? statsCount + '-player ' : ''}games ${escapeHtml(P.inTxt)}.</p>`
      : night ? stNightHTML(games, board) + gamesHTML
      : `${podium}
         ${rows ? `<div class="st2sect"><span>LEADERBOARD · ${escapeHtml(selLbl.toUpperCase())}</span><span>WIN %</span></div><div class="st2list">${rows}</div>` : ''}
         <div class="st2note">Ranked by win %, from ${P.min === 1 ? '1 game' : P.min + ' games'}. Cup games count too. Tap anyone for head to head.</div>
         ${gamesHTML}`;
    statsOut(`${back}<div class="st2">${statsBarHTML(P, '')}
      ${body}</div>`);
  }
  function statsPlayerScreen(key) {
    if (!STATS.games.some((g) => g.standings.some((x) => pkey(x) === key))) { statsScreen(); return; }
    const P = statsPeriod(), games = sizeGames(P.games), d = STATS.detail(key, games);
    const when = P.kind === 'all' ? 'all time' : P.head;
    const head = (name) => `<div class="st2phead"><button class="lobback" onclick="CATAN.openStats()" title="Back to stats">←</button><h3>${escapeHtml(name)}</h3></div>${statsBarHTML(P, key)}`;
    if (!d) { statsOut(`<div class="st2" id="st2player">${head(STATS.nameFor(key))}<p class="muted" style="text-align:center;padding:22px 8px">No ${escapeHtml(sizeLabel().replace('players', 'player'))} games for ${escapeHtml(STATS.nameFor(key))} ${P.kind === 'all' ? 'yet' : escapeHtml(P.inTxt)}.</p></div>`); return; }
    const mine = games.filter((g) => g.standings.some((x) => pkey(x) === key));
    const form = mine.slice(0, 10).reverse().map((g) => pkey(g.standings[0]) === key ? '<i class="w">W</i>' : '<i class="l">L</i>').join('');
    const seconds = mine.filter((g) => g.standings[1] && pkey(g.standings[1]) === key).length;
    const rank = STATS.board(games, P.min).filter((p) => p.ranked).findIndex((p) => p.key === key);
    const cups = cupsIn(games).filter((c) => c.fin), myCups = cups.filter((c) => c.rows.some((r) => pkey(r) === key)), cupsWon = myCups.filter((c) => pkey(c.rows[0]) === key).length;
    const tiles = [[d.avg.toFixed(1), 'AVG PLACE'], [d.cur, 'STREAK · BEST ' + d.best], [myCups.length ? cupsWon + ' / ' + myCups.length : '–', 'CUPS WON'],
      [d.lr, '🛣️ LONGEST ROAD'], [d.la, '⚔️ LARGEST ARMY'], [seconds, 'TIMES 2ND']].map((t) => `<div class="st2tile"><b>${t[0]}</b><span>${t[1]}</span></div>`).join('');
    const h2h = Object.keys(d.h2h).sort((a, b) => (d.h2h[b].w + d.h2h[b].l) - (d.h2h[a].w + d.h2h[a].l)).map((ok) => { const r = d.h2h[ok], tot = r.w + r.l, pct = tot ? Math.round(100 * r.w / tot) : 50;
      return `<div class="st2h">${stAv(r.name, 'sm')}<b>vs ${escapeHtml(r.name)}</b><span class="st2split"><span class="st2sc"><span class="pos">${r.w}</span> – <span class="neg">${r.l}</span></span><span class="st2sb"><i style="width:${pct}%"></i></span></span></div>`; }).join('');
    statsOut(`<div class="st2" id="st2player">${head(d.name)}
      <div class="st2ptop">${stAv(d.name, 'xl')}<div class="st2big"><b>${d.winpct}%</b><span>${d.w} win${d.w === 1 ? '' : 's'} from ${d.gp} game${d.gp === 1 ? '' : 's'}${rank >= 0 ? ' · #' + (rank + 1) : ' · not ranked yet'}</span><div class="st2form">${form}</div></div></div>
      <div class="st2tiles">${tiles}</div>
      <div class="st2sect">HEAD TO HEAD</div><div class="st2list">${h2h}</div>
      <div class="st2note">Head to head: who finished higher, in every game you both played (${escapeHtml(sizeLabel())}, ${escapeHtml(when)}).</div></div>`);
  }
  // ===== Lobby (v170): three tabs (Play · Chat · Stats) over the SAME tables/presence plumbing.
  // Play shows one card for what's happening now; a table is a "room" of four seats. Taking a seat
  // is the old "ready" (enterTable + ready in one tap); the host is whoever started the room.
  const LV = {
    tab: 'play',     // 'play' | 'chat' | 'stats'
    sheet: null,     // bottom sheet: 'settings' | 'colour' | 'guard:<code>'
    last: null,      // { at, code, text } the game I just left, shown in its room for a while
    chatSeen: (function () { try { return +localStorage.getItem('catanChatSeen') || 0; } catch (_) { return 0; } })(),
    roster: [], rosterAt: 0,   // every registered player {name, avatar}, so the offline ones show too
    gos: {},          // sender id -> when they last hit "Go!" in this room (👉 on their seat, count on Start)
    goAt: 0,          // my own last "Go!" (15s cooldown)
  };
  const GO_SHOW_MS = 6000, GO_COUNT_MS = 120000, GO_COOLDOWN_MS = 15000;
  // a seated guest nudges the host: "Go!"
  function lvGo() {
    if (!LOBBY.table || !AUTH.me) return;
    const now = Date.now();
    if (now - LV.goAt < GO_COOLDOWN_MS) { toast('Nudged. Give them a sec'); return; }
    LV.goAt = now; LV.gos[AUTH.me.id] = now;
    LOBBY.sendBroadcast({ type: 'go', text: 'Go!', code: LOBBY.table, name: AUTH.me.name, avatar: AUTH.me.avatar || null, color: null });
    lvGoTick();
  }
  function lvGoIn(row) {
    if (!row.sender || row.sender === (AUTH.me && AUTH.me.id) || row.code !== LOBBY.table) return;
    LV.gos[row.sender] = Date.now();
    const host = lvRoomHost();
    if (host && host.id === AUTH.me.id) {   // the host gets the buzz
      toast(`👉 ${row.name || 'Someone'}: Go!`);
      try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch (_) { }
      playSound('click', 0.7);
    }
    lvGoTick();
  }
  // re-render now, and again when the 👉 should fade
  function lvGoTick() { lobbySig = null; renderLobby(); setTimeout(() => { lobbySig = null; renderLobby(); }, GO_SHOW_MS + 100); }
  function lvGoKey() { const now = Date.now(); return Object.keys(LV.gos).filter((k) => now - LV.gos[k] < GO_SHOW_MS).sort().join(',') + '|' + Object.keys(LV.gos).filter((k) => now - LV.gos[k] < GO_COUNT_MS).length + '|' + (now - LV.goAt < 2500 ? 1 : 0); }
  // fetch the full player list (the sign-in screen's list), at most every 2 minutes
  function lvLoadRoster() {
    if (Date.now() - LV.rosterAt < 120000) return;
    LV.rosterAt = Date.now();
    AUTH.list().then((r) => { if (r && r.length) { LV.roster = r; lobbySig = null; renderLobby(); } }, () => { });
  }
  // Build the frame (header · body · tabs · sheet slot) ONCE per entry. Only an explicit
  // showLobby() calls this; background ticks only refill its parts.
  function lobbyShell() {
    const t = $('title');
    t.innerHTML = `<div class="lv" id="lv-root"><div class="lvhdr" id="lv-hdr"></div><div class="lvbody" id="lobby-dyn"></div><nav class="lvtabs" id="lv-tabs"></nav><div id="lv-sheet"></div></div>`;
    t.classList.add('lvmode'); document.body.classList.add('inlobby');
    t.classList.remove('hidden'); hideOverlay(); stopMusic(); document.body.classList.remove('ingame');
    lobbySig = null; LV.hdrHTML = LV.tabsHTML = null;
  }
  function lvOn() { const t = $('title'); return !!(AUTH.me && t && !t.classList.contains('hidden') && $('lv-root')); }
  // the host's choices ride presence in `ws`: 'rps' | 'random' | 'cup:N' (v169) | 'cup:N:r' / 'cup:N:x'
  function wsInfo(ws) {
    let s = String(ws || ''); const friendly = /f$/.test(s) && (s.startsWith('cup:') || s.endsWith(':f'));
    if (friendly) s = s.endsWith(':f') ? s.slice(0, -2) : s.slice(0, -1);
    return Object.assign(wsInfo0(s), { friendly });
  }
  function wsInfo0(s) {
    if (s.startsWith('cup:')) { const p = s.split(':'); return { cup: parseInt(p[1], 10) || 3, ws: p[2] === 'x' ? 'random' : p[2] === 'p' ? 'poker' : 'rps' }; }
    return { cup: 0, ws: s === 'random' || s === 'poker' ? s : 'rps' };
  }
  function lvArg(v) { return encodeURIComponent(String(v || '')).replace(/'/g, '%27'); }   // safe inside onclick='…'
  function nameList2(ns) { return ns.length < 2 ? (ns[0] || '') : ns.slice(0, -1).join(', ') + ' & ' + ns[ns.length - 1]; }
  function namesAnd(ns) { return ns.length < 2 ? (ns[0] || '') : ns.slice(0, -1).join(', ') + ' and ' + ns[ns.length - 1]; }
  // every OTHER table, grouped from presence: who's there, who's seated, who hosts
  function lvTables() {
    const tables = {};
    LOBBY.online().forEach((p) => { if (p.table && safeCode(p.table) && p.id !== AUTH.me.id) (tables[p.table] = tables[p.table] || []).push(p); });
    return Object.keys(tables).map((code) => {
      const m = tables[code], here = m.filter((p) => !p.away);
      const playing = here.some((p) => pmode(p) === 'playing');   // a game is live only if a player's phone is still answering
      const room = here.some((p) => ['ready', 'idle', 'spectate'].includes(pmode(p)));   // someone's actually in the room
      const ready = m.filter((p) => pmode(p) === 'ready').sort((a, b) => a.readyAt - b.readyAt);
      const host = m.find((p) => p.created === code) || ready[0] || m[0];
      return { code, m, playing, room, ready, host };
    }).filter((t) => t.playing || t.room);   // just-finished or gone-quiet tables don't get a card
  }
  function lvGathering() { return lvTables().filter((t) => !t.playing).sort((a, b) => b.m.length - a.m.length); }
  function lvTableName(t) { return t.host ? t.host.name + "'s game" : 'A game'; }
  function lvRoomHost() {
    const members = LOBBY.tableMembers();
    return LOBBY.roomHost() || members.find((p) => p.created === LOBBY.table) || null;
  }
  function lvRoomName() {
    if (LOBBY.cupRow) return cupTitle(LOBBY.cupRow.state.cup);
    const h = lvRoomHost();
    if (!h && LOBBY.inProgress) return 'Live game';
    return !h ? 'Game room' : h.id === AUTH.me.id ? 'Your game' : h.name + "'s game";
  }
  // one line that says how the game is set up (host's live choices; guests read them off presence)
  function lvSettingsLine(host, n) {
    const isMe = host && host.id === AUTH.me.id;
    const tgt = isMe ? LOBBY.targetPoints : (host ? host.target : null);
    const w = isMe ? { cup: LOBBY.cup, ws: LOBBY.whoStarts, friendly: LOBBY.friendly } : wsInfo(host && host.ws);
    // a guest only knows the host's timer once presence carries it (server/migrate-turnclock.sql); until then, say nothing
    const tc = isMe ? { ap: LOBBY.autoPass, s: LOBBY.turnSec } : (host && host.tc ? tcParse(host.tc) : null), tcTxt = tc && tcAutoFor(tc.ap, n) ? ` · ⏳ ${tc.s} s turns` : '';
    const pts = tgt != null ? tgt : (n >= 2 ? targetForN(n) + ' (auto)' : 'auto');
    return (w.cup ? `🏆 ${isMe && (LOBBY.cupName || '').trim() ? escapeHtml(LOBBY.cupName.trim()) : 'Tournament'} · ${w.cup} games to ${pts}` : `🎯 Win at ${pts} · One game`) + ' · <span class="nw">' + ({ rps: '✊ Rock-paper-scissors to start', poker: '🃏 Poker hand to start' }[w.ws] || '🎲 Random start') + '</span>' + (w.friendly ? ' · 🤝 Friendly' : '') + tcTxt;
  }
  function lvMini(p, crown) {
    return `<div class="lvmini">${crown ? '<span class="lvminicrown">👑</span>' : ''}${faceHTML(p.name, p.avatar, 'md' + (crown ? ' hostring' : ''))}<span class="lvmn">${escapeHtml(p.name)}</span></div>`;
  }
  // v-NEXT: a table seats up to 6 (5-6 play on the bigger island). Four seats show as open until four are taken,
  // then the 5th and 6th; a 7th ready player gets in line, as before.
  const MAX_SEATS = 6;
  function openSeats(n) { return Math.max(0, (n >= 4 ? MAX_SEATS : 4) - n); }
  const LV_OPEN = `<div class="lvmini"><span class="lvopen"></span><span class="lvmn muted">Free</span></div>`;   // a headcount: Join is the way in

  // ---- Play tab, not in a room: one card for what's happening now ----
  function lvPlayHTML() {
    const tabs = lvTables(), others = LOBBY.online().filter((p) => p.id !== AUTH.me.id);
    const gathering = tabs.filter((t) => !t.playing).sort((a, b) => b.m.length - a.m.length);
    const mg = LOBBY.myGame;
    const live = tabs.filter((t) => t.playing && !(mg && t.code === mg.code));
    let hero, more = [];
    if (mg) {   // the app was closed mid-game: that game waits for me
      hero = mg.cup
        ? `<div class="lvhero hot"><div class="lvkick">🏆 ${escapeHtml(mg.cup.name.toUpperCase())} · GAME ${mg.cup.next} OF ${mg.cup.of} NEXT</div><div class="lvh1">Your cup is waiting for you</div>
        <div class="lvsub small">${mg.names.length ? `With ${escapeHtml(namesAnd(mg.names))}. ` : ''}The next game starts when everyone's ready.</div>
        <button class="btn full lvbig" onclick="CATAN.lvRejoin('${mg.code}')">🏆 Back to the cup</button></div><button class="linkbtn" onclick="CATAN.lvStart()">Start a separate game instead</button>`
        : `<div class="lvhero hot"><div class="lvkick"><span class="lvrec"></span>YOUR GAME IS STILL ON</div><div class="lvh1">${mg.names.length ? `You're playing with ${escapeHtml(namesAnd(mg.names))}` : 'You left a game running'}</div>
        <div class="lvsub small">Your seat is waiting. Everyone else sees you as offline until you're back.</div>
        <button class="btn full lvbig" onclick="CATAN.lvRejoin('${mg.code}')">Back to your game</button></div>`;
      more = gathering.map((t) => `<button class="lvrowg" onclick="CATAN.lvJoin('${t.code}')"><span><b>${escapeHtml(lvTableName(t))}</b> · ${t.ready.length} seated</span><b class="gold">Join ›</b></button>`)
        .concat(live.map((t) => `<button class="lvrowg" onclick="CATAN.lvWatchJoin('${t.code}')"><span><span class="lvrec"></span> <b>${escapeHtml(namesAnd(t.m.filter((p) => pmode(p) === 'playing').map((p) => p.name)))}</b> playing</span><b class="gold">Watch ›</b></button>`));
    } else if (gathering.length) {
      const g = gathering[0], seated = g.ready.slice(0, MAX_SEATS), full = g.ready.length >= MAX_SEATS;
      const nobodyHosts = !g.m.some((p) => p.created === g.code) && !g.ready.length;
      const who = nobodyHosts ? 'Friends are gathering' : `${escapeHtml(g.host.name)} is getting a game going`;
      const idle = g.m.filter((p) => !p.away && (pmode(p) === 'idle' || pmode(p) === 'spectate'));
      hero = `<div class="lvhero hot"><div class="lvkick"><span class="lvlive"></span>STARTING SOON</div><div class="lvh1">${who}</div>
        <div class="lvminis${seated.length >= 4 ? ' many' : ''}">${seated.map((p) => lvMini(p, p.id === g.host.id)).join('')}${LV_OPEN.repeat(openSeats(seated.length))}</div>
        ${idle.length ? `<div class="lvsub small">Also here: ${escapeHtml(namesAnd(idle.map((p) => p.name)))}</div>` : ''}
        <div class="lvchip">${lvSettingsLine(g.host, Math.min(MAX_SEATS, Math.max(2, g.m.filter((p) => pmode(p) !== 'spectate').length + 1)))}</div>
        <button class="btn full lvbig" onclick="CATAN.lvJoin('${g.code}')">${full ? 'Join · first in line' : seated.length === MAX_SEATS - 1 ? 'Join · last seat' : 'Join'}</button>
        <button class="linkbtn" onclick="CATAN.lvWatchJoin('${g.code}')">Just watch</button></div>`;
      more = gathering.slice(1).map((t) => `<button class="lvrowg" onclick="CATAN.lvJoin('${t.code}')"><span><b>${escapeHtml(lvTableName(t))}</b> · ${t.ready.length} seated</span><b class="gold">Join ›</b></button>`)
        .concat(live.map((t) => `<button class="lvrowg" onclick="CATAN.lvWatchJoin('${t.code}')"><span><span class="lvrec"></span> <b>${escapeHtml(namesAnd(t.m.filter((p) => pmode(p) === 'playing').map((p) => p.name)))}</b> playing</span><b class="gold">Watch ›</b></button>`));
      more.push(`<button class="linkbtn" onclick="CATAN.lvStartGo()">Start a separate game instead</button>`);
    } else if (live.length) {
      const t = live[0], players = t.m.filter((p) => pmode(p) === 'playing');
      hero = `<div class="lvhero"><div class="lvkick"><span class="lvrec"></span>LIVE NOW</div><div class="lvh1">${escapeHtml(namesAnd(players.map((p) => p.name)))} ${players.length > 1 ? 'are' : 'is'} playing</div>
        <div class="lvminis left">${players.map((p) => lvMini(p, false)).join('')}</div>
        <button class="btn full lvbig" onclick="CATAN.lvWatchJoin('${t.code}')">👁 Watch</button></div>`;
      more = live.slice(1).map((x) => `<button class="lvrowg" onclick="CATAN.lvWatchJoin('${x.code}')"><span><span class="lvrec"></span> <b>${escapeHtml(namesAnd(x.m.filter((p) => pmode(p) === 'playing').map((p) => p.name)))}</b> playing</span><b class="gold">Watch ›</b></button>`);
      const free = others.filter((p) => !p.table).length;
      more.push(`<button class="btn wood full" onclick="CATAN.lvStart()">${free ? 'Start a game with the others' : 'Start another game'}</button>`);
    } else {
      const n = others.length;
      hero = `<div class="lvhero"><div class="lvkick">TONIGHT</div><div class="lvh1">Nobody's playing yet</div>
        <div class="lvsub">${n ? `${n} friend${n > 1 ? 's are' : ' is'} online. Start a game and they'll see it right here.` : `Nobody else is online right now. Start a game and friends will see it when they open the app.`}</div>
        <button class="btn full lvbig" onclick="CATAN.lvStart()">Start a game</button></div>`;
    }
    // everyone in the group: online first (with what they're doing), then the rest greyed out as offline
    const onNames = new Set(LOBBY.online().map((p) => String(p.name || '').toLowerCase()));
    const offline = LV.roster.filter((r) => r && r.name && !onNames.has(String(r.name).toLowerCase())).sort((a, b) => String(a.name).localeCompare(b.name));
    const faces = others.map((p) => {
      const st = p.away ? 'away' : !p.table ? 'online' : pmode(p) === 'playing' ? 'playing' : pmode(p) === 'results' ? 'just finished' : 'in a room';
      return `<button class="lvface${p.away ? ' away' : ''}" onclick="CATAN.lvStatsFor('${lvArg(p.name)}','${lvArg(p.id)}')">${faceHTML(p.name, p.avatar, 'md')}<span class="lvdot${p.away || p.table ? ' busy' : ''}"></span><b>${escapeHtml(p.name)}</b><span class="lvfst">${st}</span></button>`;
    }).join('') + offline.map((r) => `<button class="lvface off" onclick="CATAN.lvStatsFor('${lvArg(r.name)}','')">${faceHTML(r.name, r.avatar, 'md')}<span class="lvdot off"></span><b>${escapeHtml(r.name)}</b><span class="lvfst">offline</span></button>`).join('');
    return `${hero}${more.join('')}
      ${faces ? `<div class="lvsect">FRIENDS · ${others.length} ONLINE</div><div class="lvfaces">${faces}</div>` : ''}
      <div id="lv-peek"></div>
      ${practiceAllowed() ? `<button class="btn wood full" style="margin-top:14px" onclick="CATAN.practice()">🧪 Practice table · you + 3 computer players</button>` : ''}
      <p class="lvver">Catan · ${APP_VERSION}</p>`;
  }

  // ---- Play tab, in a room: four seats, the settings line, one primary action ----
  // v228: a seat's name with its mic/camera badges beside it (as in the game), not on the face
  function lvNameRow(id, nameHTML) { const vb = voiceBadges(id); return vb ? `<span class="lvnrow"><b>${nameHTML}</b><span class="vrow">${vb}</span></span>` : `<b>${nameHTML}</b>`; }
  function lvSeat(p, isHost) {
    const mine = p.id === AUTH.me.id, pref = mine ? LOBBY.myPref() : p.pref, col = pref && PCOLOR[pref];
    return `<div class="lvseat${isHost ? ' host' : ''}${mine ? ' mine' : ''}${p.away ? ' away' : ''}"${mine ? ` onclick="CATAN.lvSheet('colour')"` : ''}>`
      + `${isHost ? '<span class="lvcrown">👑</span>' : ''}<span class="lvcd${col ? '' : ' any'}"${col ? ` style="background:${col}"` : ''}></span>`
      + `${Date.now() - (LV.gos[p.id] || 0) < GO_SHOW_MS ? '<span class="lvgo">👉 Go!</span>' : ''}<span class="vpic vseat" data-vid="${p.id}"${LIVE.room && !mine ? ` onclick="event.stopPropagation();CATAN.voiceWho('${p.id}',this)"` : ''}>${faceHTML(p.name, p.avatar, 'xl')}</span>${lvNameRow(p.id, escapeHtml(p.name) + (mine ? ' (you)' : ''))}${voiceTag(p.id)}${mine ? '<span class="lvhint">tap: colour or stand up</span>' : !mine && p.away ? '<span class="lvhint">away…</span>' : ''}</div>`;
  }
  function lvRoomHTML() {
    // a cup paused between games that I'm in: the whole tab is the cup
    if (LOBBY.cupRow) {
      const s = LOBBY.cupRow.state, k = s.cup, T = cupTable(s), rm = s.rm, votes = (rm && !rm.no && !rm.lapsed && rm.votes) || {};
      const rows = T.map((r, i) => `<div class="lvcuprow${i === 0 ? ' lead' : ''}"><b class="lvrk">${i + 1}</b><span class="dot" style="background:${PCOLOR[r.p.color]}"></span><b class="nm">${escapeHtml(r.p.name)}</b>`
        + `<span class="lvrdy${votes[r.p.color] === 'y' ? ' ok' : ''}">${votes[r.p.color] === 'y' ? '✓ ready' : '…'}</span><b class="lvcpts">${r.pts}</b></div>`).join('');
      return `<div class="lvhero hot"><div class="lvkick">🏆 ${escapeHtml(cupTitle(k).toUpperCase())} · GAME ${k.n + 1} OF ${k.games} NEXT</div><div class="lvh1">Waiting for you</div>
        <div class="lvcup">${rows}</div>
        <button class="btn full lvbig" onclick="CATAN.cupRejoin()">🏆 Back to the cup</button></div>
        <div class="lvsub small" style="text-align:center">The cup waits for everyone.</div>`;
    }
    if (LOBBY.inProgress) {
      return `<div class="lvhero"><div class="lvkick"><span class="lvrec"></span>LIVE NOW</div><div class="lvh1">A game is on at this table</div>
        <button class="btn full lvbig" onclick="CATAN.lobbyWatch()">👁 Watch</button></div>`;
    }
    const members = LOBBY.tableMembers(), ready = LOBBY.readyList(), host = lvRoomHost(), iAmHost = !!host && host.id === AUTH.me.id;
    const creator = LOBBY.creatorOf(LOBBY.table), canEdit = iAmHost && (!creator || creator.id === AUTH.me.id);   // a stand-in host can start, not re-set the game
    const seated = ready.slice(0, MAX_SEATS), line = ready.slice(MAX_SEATS);
    const iSeated = seated.some((p) => p.id === AUTH.me.id), inLine = line.some((p) => p.id === AUTH.me.id);
    // v-NEXT: the seats are the buttons. Standing: tap an open seat to sit. Seated: tap your own seat for colour or to
    // stand up. The gold button is only ever about the game (Start / Go!). Not seated = one "watching" row.
    const standing = !iSeated && !inLine, full = seated.length >= MAX_SEATS;
    const notSeated = members.filter((p) => p.id !== AUTH.me.id && (pmode(p) === 'idle' || pmode(p) === 'spectate'));
    const playerN = seated.length >= 2 ? seated.length : (Math.min(MAX_SEATS, members.filter((m) => pmode(m) !== 'spectate').length) || seated.length);   // the auto target follows who's seated
    const openTile = standing
      ? `<button class="lvseat empty live" onclick="CATAN.lvSit()"><span class="lvplus">+</span><span class="lvsit">Sit here</span></button>`
      : `<div class="lvseat empty">Open seat</div>`;
    const myPos = line.findIndex((p) => p.id === AUTH.me.id);
    const lineTile = inLine
      ? `<button class="lvseat mine lvq" onclick="CATAN.lobbyReady()">${faceHTML(AUTH.me.name, AUTH.me.avatar, 'sm')}<span class="lvqt"><b>${myPos > 0 ? `You're number ${myPos + 1} in line` : "You're next in line"}</b><span class="lvhint">tap to leave the line</span></span></button>`
      : standing && full ? `<button class="lvseat empty live lvq" onclick="CATAN.lvSit()"><span class="lvplus">+</span><span class="lvsit">Get in line for the next seat</span></button>` : '';
    const seats = seated.map((p) => lvSeat(p, host && p.id === host.id)).join('') + openTile.repeat(openSeats(seated.length)) + lineTile;
    const extras = [];
    const others = line.filter((p) => p.id !== AUTH.me.id);
    if (others.length) extras.push(`<div class="lvline">⏳ <span><b>${escapeHtml(namesAnd(others.map((p) => p.name)))}</b> · ${inLine ? 'in line too' : 'first in line if a seat opens'}</span></div>`);
    if (notSeated.length || standing) {
      const faces = notSeated.map((w) => LIVE.room ? `<span class="vpic vmini" data-vid="${w.id}" onclick="CATAN.voiceWho('${w.id}',this)">${faceHTML(w.name, w.avatar, 'sm')}${voiceBadges(w.id)}</span>` : faceHTML(w.name, w.avatar, 'sm')).join('')
        + (standing ? `<span class="lvyou">${faceHTML(AUTH.me.name, AUTH.me.avatar, 'sm')}</span>` : '');
      const names = notSeated.map((p) => escapeHtml(p.name)).concat(standing ? ['you'] : []);
      extras.push(`<div class="lvline lvwatch"><span class="lvwf">${faces}</span><span><b>${namesAnd(names)}</b> · watching</span></div>`);
    }
    if (voiceOn() && !iSeated) extras.push(LIVE.room
      ? `<div class="vchip"><span class="vpic vmini vchipface" data-vid="${AUTH.me.id}">${faceHTML(AUTH.me.name, AUTH.me.avatar, 'sm')}</span><span>Talk to the table</span><span class="vrow">${voiceBadges(AUTH.me.id)}</span></div>`   // v227: tap 📷 / 🎤
      : `<button class="vchip" onclick="CATAN.voiceCard(this)">${VI_MIC}<span>Talk to the table</span><span class="vpic vmini vchipface" data-vid="${AUTH.me.id}">${faceHTML(AUTH.me.name, AUTH.me.avatar, 'sm')}${voiceBadges(AUTH.me.id, true)}</span></button>`);
    const onResults = members.filter((p) => pmode(p) === 'results' && p.id !== AUTH.me.id);
    if (onResults.length) extras.push(`<div class="lvline">🏁 <span><b>${escapeHtml(namesAnd(onResults.map((p) => p.name)))}</b> · still on the last game's results</span></div>`);
    const last = LV.last && LV.last.code === LOBBY.table && Date.now() - LV.last.at < 1800000 ? `<div class="lvlast">🏆 Last game: ${escapeHtml(LV.last.text)}</div>` : '';
    const setl = `<${canEdit ? 'button' : 'div'} class="lvsetl"${canEdit ? ` onclick="CATAN.lvSheet('settings')"` : ''}><span>${lvSettingsLine(creator || host || { id: AUTH.me.id }, playerN)}</span>${canEdit ? '<b class="gold">Edit ›</b>' : ''}</${canEdit ? 'button' : 'div'}>`;
    let act;
    if (iSeated && iAmHost) {
      const wantGo = seated.filter((p) => p.id !== AUTH.me.id && Date.now() - (LV.gos[p.id] || 0) < GO_COUNT_MS).length;
      act = ready.length < 2 ? `<div class="lvstatus">Waiting for at least 1 more player…</div>`
        : `<button class="btn full lvbig" onclick="CATAN.lobbyStart()">${LOBBY.cup ? `🏆 Start ${escapeHtml((LOBBY.cupName || '').trim() || 'the tourney')} · ${seated.length} players` : `Start · ${seated.length} players`}${wantGo ? ` · ${wantGo} want to go` : ''}</button>`;
    } else if (iSeated) {
      // a creator who's standing (after a game everyone is) keeps the table: say so, rather than "to start"
      const hostUp = host && !seated.some((p) => p.id === host.id);
      act = `<div class="lvstatus">⏳ Waiting for ${escapeHtml(host ? host.name : 'the host')} to ${hostUp ? 'sit down' : 'start'}</div>`
        + `<button class="btn full lvbig lvgobtn" onclick="CATAN.lvGo()">${Date.now() - LV.goAt < 2500 ? 'Go! ✓' : 'Go!'}</button>`;
    } else if (inLine) {
      act = `<div class="lvhelp">You get the first seat that opens</div>`;
    } else if (full) {
      act = `<div class="lvhelp">All ${MAX_SEATS} seats are taken</div>`;
    } else {
      act = `<div class="lvhelp">Tap an open seat to play</div><div class="lvghost">${creator && creator.id === AUTH.me.id ? 'Start' : 'Go!'} · once you sit</div>`;
    }
    return `${last}<div class="lvseats">${seats}</div>${extras.join('')}${setl}<div class="lvact">${act}</div>`;
  }

  // Game settings: the turn timer (auto = on for 5-6 players)
  function tcSettingsHTML(n) {
    const ap = LOBBY.autoPass, on = tcAutoFor(ap, n), sec = LOBBY.turnSec;
    const why = ap == null ? (n >= 2 ? `Auto: on for 5 or 6 players, so ${on ? 'on' : 'off'} with ${n}. ` : 'Auto: on for 5 or 6 players. ') : '';
    const txt = on ? `${why}When the clock runs out, the turn passes on by itself. Discarding on a 7 (30 s each) and moving the robber (15 s) don't count. Never during the opening placements.`
      : `${why}The clock only shows. Nobody's turn is passed for them.`;
    return `<div><div class="lvlbl">Turn timer</div><div class="seg lvseg"><button class="${ap == null ? 'on' : ''}" onclick="CATAN.lobbyAutoPass('a')">Auto</button><button class="${ap === true ? 'on' : ''}" onclick="CATAN.lobbyAutoPass('y')">⏳ On</button><button class="${ap === false ? 'on' : ''}" onclick="CATAN.lobbyAutoPass('n')">Off</button></div>
      ${on ? `<div class="lvpts nums tcsecs">${TC_SECS.map((v) => `<button class="${sec === v ? 'on' : ''}" onclick="CATAN.lobbyTurnSec(${v})">${v} s</button>`).join('')}</div>` : ''}
      <div class="lvsub small" style="margin-top:6px">${txt}</div></div>`;
  }
  // ---- sheets ----
  function lvSheetHTML() {
    const s = LV.sheet; if (!s) return '';
    let body = '';
    if (s === 'settings') {
      const n = Math.min(MAX_SEATS, LOBBY.tableMembers().filter((m) => pmode(m) !== 'spectate').length);
      const cup = LOBBY.cup, tgt = LOBBY.targetPoints, nums = [];
      for (let v = cup ? 6 : 9; v <= 15; v++) nums.push(v);
      body = `<div class="lvst">Game settings</div>
        <div><div class="lvlbl">Counts in stats?</div><div class="seg lvseg"><button class="${!LOBBY.friendly ? 'on' : ''}" onclick="CATAN.lobbyFriendly(0)">🏆 Ranked</button><button class="${LOBBY.friendly ? 'on' : ''}" onclick="CATAN.lobbyFriendly(1)">🤝 Friendly</button></div>
          <div class="lvsub small" style="margin-top:6px">${LOBBY.friendly ? 'Just for fun: this game won\'t appear in Stats.' : 'The result goes in Stats, as usual.'}</div></div>
        <div><div class="lvlbl">Format</div><div class="seg lvseg"><button class="${!cup ? 'on' : ''}" onclick="CATAN.lobbyCup(0)">One game</button><button class="${cup ? 'on' : ''}" onclick="CATAN.lobbyCup(3)">🏆 Tournament</button></div></div>
        ${cup ? `<div><div class="lvlbl">Tournament name</div><div class="lvname"><input class="lvnamein" maxlength="28" value="${escapeHtml(LOBBY.cupName || '')}" placeholder="Name it, or tap 🎲" oninput="CATAN.lobbyCupName(this.value)" onchange="CATAN.lobbyCupNameDone()"><button onclick="CATAN.lobbyCupReroll()" aria-label="Random name">🎲</button></div></div>` : ''}
        ${cup ? `<div class="lvrowc"><div><div class="lvlbl">Games in the cup</div><div class="lvstep"><button onclick="CATAN.lobbyCup(${cup - 1})" aria-label="Fewer">−</button><b>${cup}</b><button onclick="CATAN.lobbyCup(${cup + 1})" aria-label="More">+</button></div></div>`
          + `<div class="lvsub small" style="text-align:right">${n === 3 ? '3 · 1 · 0' : n === 2 ? '3 · 0' : '3 · 2 · 1 · 0'} pts<br>per finish</div></div>` : ''}
        <div><div class="lvlbl">${cup ? 'Each game to' : 'Points to win'}</div>
          <div class="lvpts"><button class="auto${tgt == null ? ' on' : ''}" onclick="CATAN.lobbyTargetAuto()">Auto · ${n >= 2 ? targetForN(n) + ' for ' + n + ' players' : 'by player count'}</button></div>
          <div class="lvpts nums">${nums.map((v) => `<button class="${tgt === v ? 'on' : ''}" onclick="CATAN.lobbyTarget(${v})">${v}</button>`).join('')}</div></div>
        <div><div class="lvlbl">Who starts</div><div class="seg lvseg"><button class="${LOBBY.whoStarts === 'rps' ? 'on' : ''}" onclick="CATAN.lobbyWhoStarts('rps')">✊ Rock-paper-scissors</button><button class="${LOBBY.whoStarts === 'poker' ? 'on' : ''}" onclick="CATAN.lobbyWhoStarts('poker')">🃏 Poker hand</button><button class="${LOBBY.whoStarts === 'random' ? 'on' : ''}" onclick="CATAN.lobbyWhoStarts('random')">🎲 Random</button></div>${LOBBY.whoStarts === 'poker' ? '<div class="lvsub small" style="margin-top:6px">Everyone is dealt 5 cards, holds the ones they like and draws new ones for the rest, once. Best hand wins and picks when to go.</div>' : ''}</div>
        ${tcSettingsHTML(n)}`;
    } else if (s === 'colour') {
      const mine = LOBBY.myPref(), others = LOBBY.tableMembers().filter((p) => p.id !== AUTH.me.id && pmode(p) === 'ready');
      body = `<div class="lvst">${LOBBY.mode === 'ready' ? 'Your seat' : 'Your colour this game'}</div>
        <div class="lvsw">${SEAT_COLORS.map((c) => { const w = others.find((p) => p.pref === c);
          return `<button class="lvswb${mine === c ? ' on' : ''}" onclick="CATAN.lobbyPref('${c}')"><i style="background:${PCOLOR[c]}">${w ? faceHTML(w.name, w.avatar, 'xs') : ''}</i><span>${w ? escapeHtml(w.name) + ' wants' : c[0].toUpperCase() + c.slice(1)}</span></button>`; }).join('')}
          <button class="lvswb${!mine ? ' on' : ''}" onclick="CATAN.lobbyPref(null)"><i class="any">Any</i><span>No pref</span></button></div>
        <div class="lvsub small">If two people want the same colour, the game settles it at random when it starts. Your default lives in your profile.</div>
        ${LOBBY.mode === 'ready' ? '<button class="btn wood full" onclick="CATAN.lvStand()">Stand up</button>' : ''}`;
    } else if (s.startsWith('guard:')) {
      const code = s.slice(6), g = lvTables().find((t) => t.code === code);
      if (!g) { LV.sheet = null; return ''; }
      const seated = g.ready.slice(0, MAX_SEATS);
      body = `<div class="lvst">${escapeHtml(lvTableName(g))} already has ${g.m.length} waiting</div>
        <div class="lvsub">Starting your own splits the group.</div>
        <div class="lvminis${seated.length >= 4 ? ' many' : ''}">${seated.map((p) => lvMini(p, p.id === g.host.id)).join('')}${LV_OPEN.repeat(openSeats(seated.length))}</div>
        <button class="btn full lvbig" onclick="CATAN.lvJoin('${code}')">Join ${escapeHtml(lvTableName(g))}</button>
        <button class="btn wood full" onclick="CATAN.lvStartGo()">Start a separate game anyway</button>`;
      return `<div class="lvdim" onclick="CATAN.lvSheet(null)"></div><div class="lvsheet"><div class="lvgrab"></div>${body}</div>`;
    }
    return `<div class="lvdim" onclick="CATAN.lvSheet(null)"></div><div class="lvsheet"><div class="lvgrab"></div>${body}<button class="btn full lvbig" onclick="CATAN.lvSheet(null)">Done</button></div>`;
  }

  // ---- Chat tab ----
  function lvChatHTML() {
    const g = !LOBBY.table && lvGathering()[0];
    const strip = LOBBY.table ? `<button class="lvstrip" data-nav="tab:play">⚔️ <span>Back to <b>${escapeHtml(lvRoomName())}</b></span><b class="gold">›</b></button>`
      : g ? `<button class="lvstrip" onclick="CATAN.lvJoin('${g.code}')">⚔️ <span><b>${escapeHtml(lvTableName(g))}</b> · ${Math.min(4, g.ready.length)} of 4 in</span><b class="gold">Join ›</b></button>` : '';
    return `${strip}<div class="lvchat"><div class="lvmsgs" id="lchatlist"></div>
      <div class="lvinp"><input id="lchatIn" maxlength="200" placeholder="Message the group…" autocomplete="off" value="${escapeHtml(lchatDraft)}" oninput="CATAN.lchatKeep(this.value)"
        onkeydown="if(event.key==='Enter'){event.preventDefault();CATAN.lchatSend();}"><button class="lvsend" onclick="CATAN.lchatSend()" aria-label="Send">↑</button></div></div>`;
  }
  function lvUnread() { const me = AUTH.me && AUTH.me.id; return LCHAT.msgs.filter((m) => m.id > LV.chatSeen && m.sender !== me).length; }
  function lvMarkSeen() { if (LCHAT.lastId > LV.chatSeen) { LV.chatSeen = LCHAT.lastId; try { localStorage.setItem('catanChatSeen', String(LV.chatSeen)); } catch (_) { } } }
  function lvFillPeek() {
    const el = $('lv-peek'); if (!el) return;
    const m = LCHAT.msgs[LCHAT.msgs.length - 1];
    el.innerHTML = m ? `<button class="lvpeek" data-nav="tab:chat">${faceHTML(m.name, m.avatar, 'sm')}<span class="lvpk"><span><b>${escapeHtml(m.name || '?')}</b> ${escapeHtml(m.body || '')}</span><span class="lvpt">${m.created_at ? relTime(new Date(m.created_at).getTime()) : ''} · open chat</span></span><b class="muted">›</b></button>` : '';
  }
  // header + tabs refresh cheaply on every tick (only rewritten when they actually change)
  function lvHeaderHTML() {
    const av = `<button class="lvme" data-nav="profile" aria-label="Profile">${faceHTML(AUTH.me.name, AUTH.me.avatar, 'sm')}</button>`;
    if (LV.tab === 'play' && LOBBY.table) return `<button class="lobback" data-nav="back" aria-label="Back">←</button><div class="lvttl">${escapeHtml(lvRoomName())}</div>${av}`;
    if (LV.tab === 'chat') return `<div class="lvttl">Chat</div><span class="lvon">● ${LOBBY.online().length} online</span>${av}`;
    if (LV.tab === 'stats') return `<div class="lvttl">Stats</div>${av}`;
    return `<div class="lvlogo">CATAN<span class="lvflag" aria-label="Lebanon">🇱🇧</span></div>${av}`;
  }
  function lvTabsHTML() {
    const u = lvUnread();
    const t = (k, ico, lbl, extra) => `<button class="lvtab${LV.tab === k ? ' on' : ''}" data-nav="tab:${k}"><i><span class="lvico">${ico}</span>${extra || ''}</i>${lbl}</button>`;
    return t('play', '⚔️', 'Play') + t('chat', '💬', 'Chat', u && LV.tab !== 'chat' ? `<span class="lvbadge">${u > 9 ? '9+' : u}</span>` : '') + t('stats', '🏆', 'Stats');
  }
  function lvChrome() {
    const h = $('lv-hdr'), tb = $('lv-tabs'); if (!h || !tb) return;
    const hh = lvHeaderHTML(), th = lvTabsHTML();   // compare with what WE last wrote (the DOM's innerHTML is normalised)
    if (LV.hdrHTML !== hh) { LV.hdrHTML = hh; h.innerHTML = hh; }
    if (LV.tabsHTML !== th) { LV.tabsHTML = th; tb.innerHTML = th; }
  }
  function renderLobby() {
    if (NET.started || ARCHIVE || !AUTH.me) return;
    document.body.classList.remove('ingame');   // lobby is a menu -> the rotate gate must never cover it
    const dynEl = $('lobby-dyn'), t = $('title');
    if (!dynEl || !t || t.classList.contains('hidden') || !$('lv-root')) return;   // not the visible screen -> never clobber it
    lvChrome();
    lvLoadRoster();
    if (LV.tab === 'stats') { if (!dynEl.firstChild) statsScreen(); return; }   // the stats screens draw themselves
    const all = LOBBY.online();
    // the chat tab only re-renders when its join strip changes (a rebuild would steal the keyboard)
    const g = LV.tab === 'chat' && lvGathering()[0];
    const live = LV.tab === 'chat' ? [LOBBY.table, g ? g.code + ':' + g.ready.length : '']
      : all.map((p) => p.id + ':' + (p.table || '') + ':' + pmode(p) + ':' + p.name + ':' + (p.readyAt || 0) + ':' + (p.target || '') + ':' + (p.ws || '') + ':' + (p.tc || '') + ':' + (p.created || '') + ':' + (p.pref || '') + ':' + (p.away ? 'a' : '') + ':' + (p.avatar ? p.avatar.length + p.avatar.slice(-12) : 0)).sort();
    const sig = JSON.stringify([PRACTICE.room, PRACTICE.room && !!LIVE.room, LV.tab, LV.sheet, LV.roster.length, lvGoKey(), LOBBY.friendly, LOBBY.autoPass, LOBBY.turnSec, LOBBY.table, LOBBY.inProgress, LOBBY.mode, LOBBY.targetPoints, LOBBY.whoStarts, LOBBY.cup, LOBBY.cupRow && LOBBY.cupRow.version, LOBBY.prefGame, LV.last && LV.last.at, live]);
    if (sig === lobbySig) return;
    const ae = document.activeElement;
    if (ae && ae.tagName === 'INPUT' && ae.closest && (ae.closest('#lv-sheet') || ae.id === 'lchatIn')) return;   // typing (a name, a chat message): redraw once you're done
    lobbySig = sig;
    if (LV.tab === 'chat') { dynEl.innerHTML = lvChatHTML(); renderLobbyChat(); }
    else if (PRACTICE.room) dynEl.innerHTML = practiceRoomHTML();
    else { dynEl.innerHTML = LOBBY.table ? lvRoomHTML() : lvPlayHTML(); lvFillPeek(); }
    const sh = $('lv-sheet'); if (sh) sh.innerHTML = lvSheetHTML();
    voiceMountVideos();   // live camera pictures survive the redraw
  }
  window.CATAN.openStats = () => statsScreen();
  const statsRedraw = (key) => { statsMore = 12; if (key) statsPlayerScreen(decodeURIComponent(key)); else statsScreen(); };
  window.CATAN.statsSeason = (s, key) => { statsSeason = s || null; ST3 = null; statsRedraw(key); };
  // the range sheet: 'main' | 'nights' | 'custom' (null closes it); the custom view starts on the range on screen
  window.CATAN.statsSheet = (v, key) => {
    if (!v) { ST3 = null; stSheetDraw(); return; }
    const P = statsPeriod(), was = ST3;
    ST3 = { view: v, key: key ? decodeURIComponent(key) : '', a: was && was.a, b: was && was.b, cal: was && was.cal };
    if (v === 'custom' && !ST3.cal) { ST3.a = P.kind === 'custom' ? P.a : null; ST3.b = P.kind === 'custom' ? P.b : null; ST3.cal = (ST3.b || (STATS.games[0] ? gNight(STATS.games[0]) : nightNow())).slice(0, 7); }   // the newest month with games
    stSheetDraw(); const sh = document.querySelector('.st3sh'); if (sh && was && was.view !== v) sh.scrollTop = 0;
  };
  window.CATAN.statsCal = (ym) => { if (ST3) { ST3.cal = ym; stSheetDraw(); } };
  window.CATAN.statsDay = (s) => { if (!ST3) return; if (!ST3.a || ST3.b) { ST3.a = s; ST3.b = null; } else if (s < ST3.a) ST3.a = s; else ST3.b = s; stSheetDraw(); };   // first tap = start, next = end
  window.CATAN.statsCount = (n, key) => { statsCount = n; statsRedraw(key); };
  window.CATAN.statsMore = () => { const d = $('lobby-dyn'), y = d ? d.scrollTop : 0; statsMore += 12; statsScreen(); if (d) d.scrollTop = y; };
  window.CATAN.statsPlayer = (n) => statsPlayerScreen(decodeURIComponent(n));
  window.CATAN.statsCup = (id) => statsCupScreen(decodeURIComponent(id));
  window.CATAN.lobbyBack = () => { if (PRACTICE.room) practiceLeave(); else if (LOBBY.table) CATAN.leaveTable(); else CATAN.lobbyLogout(); };
  window.CATAN.lvTab = (t) => {
    LV.tab = t === 'chat' || t === 'stats' ? t : 'play'; LV.sheet = null; lobbySig = null;
    const d = $('lobby-dyn'); if (d) d.innerHTML = '';
    if (LV.tab === 'chat') lvMarkSeen();
    renderLobby();
    if (LV.tab === 'stats') statsScreen();
  };
  window.CATAN.lvSheet = (k) => { LV.sheet = k || null; lobbySig = null; renderLobby(); };
  // one tap = into the room AND seated (the old enter-table + "I'm ready")
  window.CATAN.lvJoin = (code) => {
    LV.sheet = null; LV.tab = 'play';
    LOBBY.enterTable(code); LOBBY.mode = 'ready'; LOBBY.readyAt = Date.now(); LOBBY.track(); lobbySig = null; renderLobby();
  };
  // watch: into the room as a spectator; a running game takes spectators straight in (NET.onRow)
  // back into a game I'm seated in: entering its table seats me again (NET.onRow finds my seat)
  window.CATAN.lvRejoin = (code) => { LV.sheet = null; LV.tab = 'play'; LOBBY.myGame = null; LOBBY.enterTable(code); };
  window.CATAN.lvWatchJoin = (code) => {
    LV.sheet = null; LV.tab = 'play';
    LOBBY.enterTable(code); LOBBY.mode = 'spectate'; LOBBY.track(); lobbySig = null; renderLobby();
  };
  // "Start a game": friends already gathering -> offer their room first (the old creation guard)
  window.CATAN.lvStart = () => { const g = lvGathering()[0]; if (g) CATAN.lvSheet('guard:' + g.code); else lvStartGo(); };
  // a new room, me seated as host: the standing table when nobody's using it, else a fresh code
  async function lvStartGo() {
    if (LV.starting) return; LV.starting = true;
    let homeBusy = LOBBY.online().some((p) => p.id !== AUTH.me.id && p.table === HOME_CODE);
    // the home table can also hold a game everyone closed the app on (or a paused cup): nobody shows up
    // there in presence, but starting on it would bounce off the live row -> use a fresh table instead
    if (!homeBusy) {
      try {
        const c = NET.init();
        const { data } = c ? await netTimeout(c.from('games').select('phase,kc:state->cup').eq('code', HOME_CODE)).maybeSingle() : { data: null };
        if (data && (data.phase === 'playing' || (data.phase === 'ended' && data.kc && !data.kc.stop && data.kc.n < data.kc.games))) homeBusy = true;
      } catch (_) { }
    }
    LV.starting = false;
    const code = homeBusy ? genCode() : HOME_CODE;
    LV.sheet = null; LV.tab = 'play'; LOBBY.created = code;
    LOBBY.enterTable(code); LOBBY.mode = 'ready'; LOBBY.readyAt = Date.now(); LOBBY.track(); lobbySig = null; renderLobby();
  }
  window.CATAN.lvStartGo = () => lvStartGo();
  window.CATAN.lvGo = () => { lvGo(); setTimeout(() => { lobbySig = null; renderLobby(); }, 2600); };
  // tap a face in the lobby -> that player's Stats page (by player id, else by name for the offline list)
  window.CATAN.lvStatsFor = (name, id) => {
    name = decodeURIComponent(name || ''); id = decodeURIComponent(id || '');
    const go = () => {
      const board = STATS.board(STATS.games);
      const hit = (id && board.find((p) => p.key === id)) || board.find((p) => String(p.name).toLowerCase() === name.toLowerCase());
      LV.tab = 'stats'; LV.sheet = null; lobbySig = null; renderLobby();
      if (hit) statsPlayerScreen(hit.key); else { statsScreen(); toast(`No games recorded for ${name} yet`); }
    };
    if (STATS.loaded) go(); else STATS.load().then(go);
  };
  window.CATAN.lobbyAutoPass = (v) => { LOBBY.autoPass = v === 'y' ? true : v === 'n' ? false : null; LOBBY.track(); lobbySig = null; renderLobby(); };
  window.CATAN.lobbyTurnSec = (v) => { LOBBY.turnSec = TC_SECS.includes(v) ? v : TC_DEF_S; LOBBY.track(); lobbySig = null; renderLobby(); };
  window.CATAN.lobbyFriendly = (on) => { LOBBY.friendly = !!on; LOBBY.track(); lobbySig = null; renderLobby(); };
  window.CATAN.lobbyTargetAuto = () => { LOBBY.targetPoints = null; LOBBY.track(); lobbySig = null; renderLobby(); };
  window.CATAN.lobbyWhoStarts = (v) => { LOBBY.whoStarts = v === 'rps' || v === 'poker' ? v : 'random'; try { localStorage.setItem('catanWhoStarts', LOBBY.whoStarts); } catch (_) { } LOBBY.track(); lobbySig = null; renderLobby(); };
  window.CATAN.lobbyTarget = (v) => { LOBBY.targetPoints = Math.max(LOBBY.cup ? 6 : 9, Math.min(15, parseInt(v, 10) || 13)); LOBBY.track(); lobbySig = null; renderLobby(); };
  window.CATAN.joinTable = (code) => LOBBY.enterTable(code);
  window.CATAN.leaveTable = () => LOBBY.leaveTable();
  window.CATAN.lobbyReady = () => LOBBY.setReady();
  // the room's seats are the controls: an open seat (or the line tile) sits you; your seat's sheet stands you up
  window.CATAN.lvSit = () => { if (LOBBY.mode !== 'ready') LOBBY.setReady(); };
  window.CATAN.lvStand = () => { LV.sheet = null; lobbySig = null; if (LOBBY.mode === 'ready') LOBBY.setReady(); else renderLobby(); };
  // pick a color for THIS game only (doesn't touch the profile preference)
  window.CATAN.lobbyPref = (c) => { LOBBY.prefGame = c; LOBBY.track(); lobbySig = null; renderLobby(); };
  window.CATAN.lobbySpectate = () => LOBBY.setSpectate();
  window.CATAN.lobbyWatch = () => LOBBY.watch();
  window.CATAN.lobbyStart = () => LOBBY.startTable();
  window.CATAN.practice = () => { if (!practiceAllowed()) return; if (LOBBY.table) LOBBY.leaveTable(); PRACTICE.room = true; LV.tab = 'play'; LV.sheet = null; lobbySig = null; renderLobby(); voiceSync(); };
  window.CATAN.practiceStart = (mid, win) => { practiceStart(!!mid, !!win); if (win && PRACTICE.on) setTimeout(() => practiceWin(win), 2500); };
  window.CATAN.practiceWin = (who) => practiceWin(who);
  window.CATAN.practiceLeave = () => practiceLeave();
  window.CATAN.practiceN = (n) => { PRACTICE.n = n; lobbySig = ''; renderLobby(); };
  window.CATAN.practiceToRoom = () => practiceToRoom();
  // hoisted helpers registered here, after window.CATAN exists, so onclick="CATAN.x()" works
  window.CATAN.sendBroadcast = sendBroadcastMsg;
  window.CATAN.bcKeep = (v) => { bcDraft = String(v || '').slice(0, 50); };   // keep the draft on every keystroke
  window.CATAN.lchatKeep = (v) => { lchatDraft = String(v || '').slice(0, 200); };   // lobby-chat draft survives re-renders
  window.CATAN.lchatSend = () => sendLobbyChat();
  window.CATAN.openQuickChat = () => openQuickChat();
  // spectator taps a player chip -> view their resources; tapping the active one again returns to follow-the-turn
  window.CATAN.specView = (color) => { specView = (specView === color) ? null : color; const h = $('hand'); if (h) h.innerHTML = handBar(); if (online && !myColor) renderPanels(); };   // watchers: the corner's "👁 viewing" tag moves too   // v237: only the bottom bar changes
  window.CATAN.quickSendIdx = (i) => { const t = AUTH.quickList()[i]; if (t) quickSend(t); };
  window.CATAN.recStop = () => finishRec(false);
  window.CATAN.recCancel = () => finishRec(true);
  window.CATAN.showMsgs = (color) => showMsgHistory(color);
  window.CATAN.wToggle = () => { wHidden = !wHidden; try { localStorage.setItem('catanHideWatchers', wHidden ? '1' : '0'); } catch (_) { } toast(wHidden ? 'Watchers hidden. Tap 👁 to show them' : 'Watchers shown'); renderBanner(); voiceMountVideos(); };
  window.CATAN.wrailMore = () => { const me = AUTH.me && AUTH.me.id; toast('👁 ' + LOBBY.spectators().map((w) => (w.id === me ? 'you' : w.name)).join(', ')); };
  window.CATAN.voiceCard = (el) => voiceCard(el);
  window.CATAN.voiceWho = (id, el) => voiceWho(id, el);
  // v231: your own taps also update the remembered choice, so the next table starts the way you left it:
  // mic off -> silent; mic on -> voice (camera on -> 'video', which still rejoins with the camera OFF)
  function voiceRemember() { const m = !LIVE.mic ? 'listen' : LIVE.cam ? 'video' : 'audio'; if (SETTINGS.voice !== m) { SETTINGS.voice = m; saveSettings(); } }
  window.CATAN.voiceMic = async (on) => { await voiceSetMic(!!on); if (LIVE.mic === !!on) { toast(LIVE.mic ? '🎤 Mic on' : 'Mic off'); voiceRemember(); } };   // (a blocked mic keeps its own message)
  window.CATAN.voiceCam = async (on) => { await voiceSetCam(!!on); if (LIVE.cam === !!on) { toast(LIVE.cam ? '📷 Camera on' : 'Camera off'); voiceRemember(); } };
  window.CATAN.voiceMuteFor = (id, on) => { const h = document.getElementById('msghist'); if (h) h.remove(); voiceMuteForMe(id, !!on); };
  window.CATAN.openCustomMsg = () => openBroadcast();
  window.CATAN.manageQuick = (from) => manageQuickMsgs(from);
  let qmSaveT = null;
  window.CATAN.quickEdit = (i, v) => { if (qmDraft && i < qmDraft.length) { qmDraft[i] = String(v).slice(0, 50); clearTimeout(qmSaveT); qmSaveT = setTimeout(persistQuick, 800); } };   // typing saves too (not only Add/Delete/Done)
  window.CATAN.quickDel = (i) => { if (qmDraft) { qmDraft.splice(i, 1); persistQuick(); manageQuickMsgs(); } };
  window.CATAN.quickAdd = () => { const el = $('qmNew'); const v = (el && el.value || '').trim().slice(0, 50); if (!v) return; if (!qmDraft) qmDraft = []; if (qmDraft.length >= 16) { toast('Max 16 messages'); return; } qmDraft.push(v); persistQuick(); manageQuickMsgs(); };
  window.CATAN.quickDone = (from) => { clearTimeout(qmSaveT); persistQuick(); qmDraft = null; if (from === 'profile') manageProfile(); else { hideOverlay(); render(); } };
  window.CATAN.raiseFlag = () => { hideOverlay(); raiseFlag(); };
  window.CATAN.lowerFlag = () => { hideOverlay(); lowerFlag(); };
  // v250: your own flag is pinned on your portrait (the talk buttons hid it beside the corner); tap it to take it back
  window.CATAN.flagTap = () => {
    if (!iAmFlagged() || !state || state.phase !== 'play') return;
    showOverlay(`<h3>Lower your white flag?</h3>
      <p class="muted" style="text-align:center;margin:6px 0 12px">You're back in the game. The table sees your flag come down.</p>
      <button class="btn full" style="padding:16px;font-size:16px" onclick="CATAN.lowerFlag()">⬇ Lower it, keep playing</button>
      <button class="btn wood full" style="padding:14px;font-size:15px;margin-top:9px" onclick="CATAN.close()">Keep it up</button>`);
    const o = $('overlay'); o.onclick = (e) => { if (e.target === o) CATAN.close(); };
  };
  window.CATAN.exitGame = () => {
    // ensure no higher layer (radial root sits at z-31, above the overlay) eats taps
    const rr = $('radialroot'); if (rr) { rr.classList.remove('open'); rr.classList.add('hidden'); }
    if (PRACTICE.on) {
      showOverlay(`<h3>Leave the practice game?</h3><p class="muted" style="text-align:center;margin:6px 0 12px">Nothing is recorded. You go back to the practice table.</p>
        <button class="btn full" style="padding:16px;font-size:16px" onclick="CATAN.close()">Cancel · keep playing</button>
        <div class="trow2" style="margin-top:9px"><button class="btn wood" onclick="CATAN.practiceWin('me')">🏆 I win</button><button class="btn wood" onclick="CATAN.practiceWin('bot')">😩 A computer wins</button></div>
        <button class="btn wood full" style="padding:15px;font-size:15px;margin-top:9px" onclick="CATAN.practiceToRoom()">Back to the practice table</button>`);
      return;
    }
    const spectator = online && !myColor;   // a watcher: leaving just returns them to the lobby
    const endsForAll = online && myColor;   // a seated player leaving ends the table
    // quitting a LIVE game (not one that's already ended) costs a penalty; a finished game leaves cleanly
    const midGame = endsForAll && state && state.phase === 'play' && state.players.length > 1;
    const ttl = spectator ? 'Stop watching?' : midGame ? 'Quit the game?' : 'Leave game?';
    const sub = spectator ? 'You go back to the lobby. The game keeps going for the players.'
      : midGame && state.friendly ? "Quitting ends this friendly game for everyone. Nothing goes in the stats."
      : midGame ? (() => { const l = quitLeader(state, myColor); return `Quitting ends the game for everyone. The others then vote on whether it counts: if they all agree${l ? `, ${escapeHtml(l.p.name)} gets the win as the points leader (${l.vp} VP) and` : ','} you're placed last.`; })()
      : endsForAll ? 'This ends the game for everyone.' : 'You will leave this game.';
    const act = spectator ? 'Leave to lobby' : midGame ? 'Quit · finish last' : endsForAll ? 'End game' : 'Leave game';
    // big, full-width stacked targets — Cancel is the prominent safe action, leave is below
    // seated online players can raise/lower a white flag (concede). Last one standing wins.
    const canFlag = endsForAll && state && state.phase === 'play' && state.players.length > 1;
    const voteBtn = !canFlag ? '' : (iAmFlagged()
      ? `<button class="btn wood full" style="padding:14px;font-size:15px;margin-top:9px" onclick="CATAN.lowerFlag()">⬇ Lower white flag — keep fighting</button>`
      : `<button class="btn wood full" style="padding:14px;font-size:15px;margin-top:9px" onclick="CATAN.raiseFlag()">🏳️ Raise white flag — give up</button>`);
    showOverlay(`<h3>${ttl}</h3>
      <p class="muted" style="text-align:center;margin:6px 0 12px">${sub}</p>
      <button class="btn full" style="padding:16px;font-size:16px" onclick="CATAN.close()">${spectator ? 'Cancel — keep watching' : 'Cancel — keep playing'}</button>
      ${voteBtn}
      <button class="btn ${spectator ? 'wood' : 'end'} full" style="padding:15px;font-size:15px;margin-top:9px" onclick="CATAN.confirmExit()">${act}</button>`);
    const o = $('overlay'); o.onclick = (e) => { if (e.target === o) CATAN.close(); };   // tap outside the card to cancel
  };
  window.CATAN.confirmExit = async () => {
    hideOverlay();
    const leaving = myColor;
    if (!online) { NET.started = false; showLobby(); return; }
    const wasSpectator = !myColor;
    // seated player quitting a LIVE game: hand the win to the leader + take a penalty, then leave the
    // table WITHOUT wiping the game row, so the others receive the ended state and record it too.
    if (!wasSpectator && state && state.phase === 'play' && state.players.length > 1) {
      let quit = false;
      quittingNow = true;
      try { quit = await endByQuit(); } catch (_) { }
      quittingNow = false;
      if (quit) { NET.started = false; online = false; myColor = null; NET.version = 0; exitGameUI(); LOBBY.leaveTable(); return; }
    }
    if (!wasSpectator && state && state.phase === 'ended') { markLeft(leaving); NET.started = false; online = false; myColor = null; NET.version = 0; LOBBY.toLobby(); return; }   // game's over -> just me; the others keep the final board
    NET.started = false; online = false; myColor = null; NET.version = 0;
    if (wasSpectator) { LOBBY.mode = 'idle'; LOBBY.inProgress = false; showLobby(); return; }   // watcher leaves -> lobby, game untouched
    // seated player ending the game: idle the table FIRST, then re-enter the lobby —
    // otherwise re-subscribing reads the still-'playing' row and bounces us back in.
    try { await LOBBY.reset(); } catch (_) { }
    showLobby();
  };
  window.CATAN.lobbyLogout = () => { clearTimeout(qmSaveT); qmDraft = null; LOBBY.leave(); AUTH.clear(); showIdentity('list'); };   // the next person on this phone starts from their own list
  window.CATAN.backToPlayers = () => showIdentity('list');   // offline setup -> homepage (player picker)
  window.CATAN.tableReset = () => LOBBY.reset();
  // leave a FINISHED game: only this device goes back to the lobby — the row keeps the ended game for
  // whoever's still looking, and onRow won't pull me back in (a rematch / new game at the table still will)
  window.CATAN.leaveEnded = () => {
    if (PRACTICE.on) { practiceToRoom(); return; }
    try { const r = finishOrder(state); LV.last = { at: Date.now(), code: NET.code, text: `${r[0].p.name} won, ${r[0].vp} to ${r[1] ? r[1].vp : 0}` }; } catch (_) { }
    markLeft(myColor); NET.started = false; NET.version = 0; online = false; myColor = null; LOBBY.toLobby(); };
  window.CATAN.rematch = () => (PRACTICE.on ? practiceStart(false) : LOBBY.rematch());
  // back into a cup paused between games: the finished game's screen, to ready up for the next one
  window.CATAN.cupRejoin = () => {
    const row = LOBBY.cupRow, seat = row && (row.players || []).find((p) => p.playerId === (AUTH.me && AUTH.me.id));
    if (!seat) return;
    LOBBY.cupRow = null; myColor = seat.color; online = true; gameSeats = row.players || null;
    LOBBY.enterAs('play'); NET.started = true; NET.version = row.version;
    victoryShownFor = null; enterGame(row.state);
  };
  // end the cup early: the standings so far are final
  window.CATAN.cupStop = () => {
    if (!cupBetween(state)) return;
    const mut = (s) => { if (!cupBetween(s)) return false; s.cup.stop = true; s.rm = null; };
    const s2 = JSON.parse(JSON.stringify(state)); if (mut(s2) === false) return;
    state.cup = s2.cup; state.rm = null; showVictory();
    svUpdate(mut);
  };
  window.CATAN.lobbyCupName = (v) => { LOBBY.cupName = String(v || '').slice(0, 28); };   // no re-render while typing (keeps the keyboard)
  window.CATAN.lobbyCupNameDone = () => { lobbySig = null; renderLobby(); };
  window.CATAN.lobbyCupReroll = () => { LOBBY.cupName = pickCupName(LOBBY.cupName); lobbySig = null; renderLobby(); };
  window.CATAN.lobbyCup = (n) => {
    if (n && !LOBBY.cup && !LOBBY.cupName) LOBBY.cupName = pickCupName();   // switching to a tournament: start with a name
    LOBBY.cup = n ? Math.max(2, Math.min(9, n | 0)) : 0;
    if (!LOBBY.cup && LOBBY.targetPoints != null && LOBBY.targetPoints < 9) LOBBY.targetPoints = 9;   // short targets are a cup thing
    LOBBY.track(); lobbySig = null; renderLobby();
  };

  // ===== identity / PIN auth (persistent player + device auto-login) =========
  const AUTH = {
    me: null,
    async rpc(fn, args) {
      const c = NET.init(); if (!c) return { ok: false, error: 'offline' };
      try { const { data, error } = await c.rpc(fn, args); if (error) return { ok: false, error: error.message, net: true }; return data; }
      catch (e) { return { ok: false, error: String(e), net: true }; }
    },
    saved() { try { return JSON.parse(localStorage.getItem('catanAuth') || 'null'); } catch (_) { return null; } },
    save(me) { this.me = me; try { localStorage.setItem('catanAuth', JSON.stringify(me)); } catch (_) { } },
    clear() { this.me = null; try { localStorage.removeItem('catanAuth'); } catch (_) { } },
    async resume() {
      const s = this.saved(); if (!s || !s.token) return false;
      let r = await this.rpc('player_resume', { p_token: s.token });
      for (let i = 0; i < 2 && r && r.net; i++) { await new Promise((ok) => setTimeout(ok, 1500)); r = await this.rpc('player_resume', { p_token: s.token }); }
      if (r && r.net) { this.me = Object.assign({}, s); return true; }   // can't reach the server: keep you signed in, it'll catch up
      if (r && r.ok) { this.me = { id: r.id, name: r.name, token: s.token, avatar: r.avatar || null, quickMsgs: Array.isArray(r.quick_msgs) ? r.quick_msgs : null, prefColor: r.pref_color || null }; applyProfileSettings(r.settings); return true; }
      return false;
    },
    async login(name, pin) {
      const r = await this.rpc('player_login', { p_name: name, p_pin: pin });
      if (r && r.ok) { this.save({ id: r.id, name: r.name, token: r.token, avatar: r.avatar || null, quickMsgs: Array.isArray(r.quick_msgs) ? r.quick_msgs : null, prefColor: r.pref_color || null }); applyProfileSettings(r.settings); return { ok: true }; }
      return { ok: false, error: (r && r.error) || 'Login failed' };
    },
    async create(name, pin) {
      const r = await this.rpc('player_create', { p_name: name, p_pin: pin });
      if (r && r.ok) { this.save({ id: r.id, name: r.name, token: r.token, avatar: null, quickMsgs: null }); return { ok: true }; }
      return { ok: false, error: (r && r.error) || 'Could not create player' };
    },
    // a player's quick-chat presets — their saved list, or the shared defaults until they customise
    quickList() { const m = this.me && this.me.quickMsgs; return (Array.isArray(m) && m.length) ? m : DEFAULT_QUICK_MSGS.slice(); },
    async setQuickMsgs(arr) {
      if (!this.me) return { ok: false, error: 'Not logged in' };
      const clean = (arr || []).map((s) => String(s).trim().slice(0, 50)).filter(Boolean).slice(0, 16);
      const r = await this.rpc('player_set_quick_msgs', { p_token: this.me.token, p_msgs: clean });
      if (r && r.ok) { this.me.quickMsgs = clean; this.save(this.me); }
      return r;
    },
    async setSettings(s) { if (!this.me) return { ok: false, error: 'Not logged in' }; return await this.rpc('player_set_settings', { p_token: this.me.token, p_settings: s }); },
    // preferred seat color (one of SEAT_COLORS) or null = no preference
    async setPrefColor(color) {
      if (!this.me) return { ok: false, error: 'Not logged in' };
      const r = await this.rpc('player_set_pref_color', { p_token: this.me.token, p_color: color || null });
      if (r && r.ok) { this.me.prefColor = color || null; this.save(this.me); }
      return r;
    },
    // returns [{name, avatar}] (older server returned bare name strings — normalise both)
    async list() { const r = await this.rpc('player_list', {}); return Array.isArray(r) ? r.map((p) => typeof p === 'string' ? { name: p, avatar: null } : p) : (r && r.net ? null : []); },   // null = couldn't reach the server
    async setPin(oldPin, newPin) {
      if (!this.me) return { ok: false, error: 'Not logged in' };
      const r = await this.rpc('player_set_pin', { p_token: this.me.token, p_old: oldPin, p_new: newPin });
      if (r && r.ok && r.token) { this.me.token = r.token; this.save(this.me); }   // a new PIN comes with a new login (other devices sign in again)
      return r;
    },
    async setName(name) {
      if (!this.me) return { ok: false, error: 'Not logged in' };
      const r = await this.rpc('player_set_name', { p_token: this.me.token, p_name: name });
      if (r && r.ok) { this.me.name = r.name; this.save(this.me); }
      return r;
    },
    async setAvatar(dataUrl) {
      if (!this.me) return { ok: false, error: 'Not logged in' };
      const r = await this.rpc('player_set_avatar', { p_token: this.me.token, p_avatar: dataUrl });
      if (r && r.ok) { this.me.avatar = dataUrl || null; this.save(this.me); }
      return r;
    },
    async start() {
      if (!NET.init()) { titleCard(`<h3>Catan</h3><p class="muted" style="text-align:center;margin:10px 0">Can't reach the game server. Check your connection and reopen the app.</p>`); return; }
      titleCard(`<h3>Catan</h3><p class="muted small" style="text-align:center">Connecting…</p>`);
      if (await this.resume()) showLobby(); else showIdentity();
    },
  };

  function titleCard(html) {
    const t = $('title'); t.classList.remove('lvmode'); document.body.classList.remove('inlobby');
    const banner = (ASSETS.logo)
      ? `<div class="t-banner"><img src="${ASSETS.logo}" alt="CATAN"></div>`
      : `<div class="t-banner"><h2 style="color:#e9c45a;text-align:center;line-height:30vh;font-family:var(--serif)">CATAN</h2></div>`;
    t.innerHTML = `${banner}<div class="t-body"><div class="t-card">${html}<p class="verline">Catan · ${APP_VERSION}</p></div></div>`;
    t.classList.remove('hidden'); hideOverlay(); stopMusic(); document.body.classList.remove('ingame');   // pre-game: portrait allowed
    document.body.style.background = MENU_BG;   // canvas (incl. iOS safe-area strip) matches the wood menu
    $('leavetab').classList.add('hidden'); $('radialtab').classList.add('hidden'); endHide(); $('settingstab').classList.add('hidden'); $('dicetab').classList.add('hidden'); $('trophytab').classList.add('hidden');
    scheduleFit();
  }
  async function showIdentity(mode) {
    mode = mode || 'list';
    const got = mode === 'list' ? await AUTH.list() : [];
    const names = got || [];
    if (mode === 'list') {
      const list = got === null ? `<p class="muted" style="text-align:center;margin:8px 0">Can't reach the game server.</p><button class="btn full" onclick="CATAN.backToPlayers()">Try again</button>`
        : names.length
        ? names.map((n) => `<button class="btn full authrow" onclick="CATAN.authPick('${lvArg(n.name)}')">${faceHTML(n.name, n.avatar)}<span class="anm">${escapeHtml(n.name)}</span></button>`).join('')
        : `<p class="muted" style="text-align:center;margin:8px 0">No players yet — create one.</p>`;
      titleCard(`<div class="lobhead"><h3>Login</h3><div class="lobtools"><button class="lobtool" data-nav="stats" title="Stats & leaderboard">🏆</button></div></div>
        <div class="authlist">${list}</div>
        <button class="btn wood full" onclick="CATAN.authNew()">+ New player</button>`);
    } else if (mode === 'new') {
      titleCard(`<div class="lobhead"><button class="lobback" onclick="CATAN.authBack()" title="Back">←</button><h3>New player</h3></div>
        <input id="auName" class="authin" placeholder="Your name" maxlength="20" autocomplete="off"/>
        <input id="auPin" class="authin" type="password" inputmode="numeric" placeholder="Choose a PIN (4+ digits)" autocomplete="off"/>
        <div id="auErr" class="auerr"></div>
        <button class="btn full" onclick="CATAN.authCreate()">Create &amp; enter</button>`);
    } else if (mode.indexOf('login:') === 0) {
      const name = decodeURIComponent(mode.slice(6));
      titleCard(`<div class="lobhead"><button class="lobback" onclick="CATAN.authBack()" title="Back">←</button><h3>${escapeHtml(name)}</h3></div>
        <input id="auPin" class="authin" type="password" inputmode="numeric" placeholder="Enter your PIN" autocomplete="off"/>
        <div id="auErr" class="auerr"></div>
        <button class="btn full" onclick="CATAN.authLogin('${lvArg(name)}')">Log in</button>`);
      // focus SYNCHRONOUSLY, still inside the name-tap gesture, so iOS opens the keyboard
      const el = $('auPin'); if (el) el.focus();
    }
  }
  // Returning to a menu (esp. after spectating a live game): tear down every game-layer
  // element so nothing lingers over the lobby — a stray fly/countdown layer, the rotate
  // gate, or a half-open radial can all make the footer look dead.
  function exitGameUI() {
    endHide();
    ['leavetab', 'radialtab', 'settingstab', 'dicetab', 'trophytab', 'dicereveal', 'toast', 'confirmbar', 'countdown'].forEach((id) => { const e = $(id); if (e) e.classList.add('hidden'); });
    const rr = $('radialroot'); if (rr) { rr.classList.remove('open'); rr.classList.add('hidden'); }
    document.querySelectorAll('.flyres, .robberdrag, .emofloat, .emocombo, .emothrow, .emosplat, .emoghost, #cuppill, #rmbar, #watchrail').forEach((el) => el.remove());
    wrailSig = '';
    document.body.classList.remove('inlobby');
    closeEmojiTray(); hideChip(); const mp = $('momentpill'); if (mp) mp.classList.add('hidden'); const rpr = $('rpsroot'); if (rpr) rpr.classList.add('hidden'); rpsBodySync(); rpsBoardClear();
    document.body.classList.remove('ingame', 'trading', 'gameover');
    hideOverlay();
  }
  function showLobby() {
    if (window.catanUpdatePending && !NET.started && !LOBBY.table) { window.catanUpdatePending = false; location.reload(); return; }   // a new build arrived mid-game: take it now
    if (!AUTH.me) { showIdentity(); return; }
    if (PHX && !phxAllowed()) { phxSet(false); return; }   // Phoenicia look is for the test logins only
    exitGameUI();      // clear any lingering game layer before the lobby paints
    lobbyShell();      // build the frame (title + footer + empty dyn slot) once
    LOBBY.join();
    renderLobby();     // fill the tabs (Play lands on what's happening now)
    STATS.load().then(() => { if (!NET.started && !LOBBY.table && $('lobby-dyn')) { lobbySig = null; renderLobby(); } });   // fill the recent-games strip once results load
    purgeStaleGames();   // auto-clean abandoned/idle games whenever someone opens the lobby
    lastRecorded = null;   // a fresh lobby visit re-arms the one-shot result writer for the next game
  }
  // throttled housekeeping: ask the server to drop idle/abandoned games (see server/cleanup.sql)
  let lastPurge = 0;
  function purgeStaleGames() {
    const now = Date.now();
    if (now - lastPurge < 300000) return;   // at most once per 5 min per device
    lastPurge = now;
    const c = NET.client; if (!c) return;
    c.rpc('purge_stale_games').then(({ error }) => { if (error) console.warn('purge failed:', error.message); }, () => {});
  }
  window.CATAN.authPick = (n) => showIdentity('login:' + n);
  window.CATAN.authNew = () => showIdentity('new');
  window.CATAN.authBack = () => showIdentity('list');
  window.CATAN.authCreate = async () => { const r = await AUTH.create(($('auName') || {}).value, ($('auPin') || {}).value); if (r.ok) showLobby(); else { const e = $('auErr'); if (e) e.textContent = r.error; } };
  window.CATAN.authLogin = async (n) => { const r = await AUTH.login(decodeURIComponent(n), ($('auPin') || {}).value); if (r.ok) showLobby(); else { const e = $('auErr'); if (e) e.textContent = r.error; } };
  window.CATAN.authLogout = () => { LOBBY.leave(); AUTH.clear(); showIdentity('list'); };
  window.CATAN.showLobby = () => showLobby();
  window.CATAN.authChangePin = () => {
    titleCard(`<div class="lobhead"><button class="lobback" data-nav="profback" title="Back">←</button><h3>Change PIN</h3></div>
      <input id="auOld" class="authin" type="password" inputmode="numeric" placeholder="Current PIN" autocomplete="off"/>
      <input id="auNew" class="authin" type="password" inputmode="numeric" placeholder="New PIN (4+ digits)" autocomplete="off"/>
      <div id="auErr" class="auerr"></div>
      <button class="btn full" onclick="CATAN.authDoChangePin()">Save</button>`);
  };
  window.CATAN.authDoChangePin = async () => { const r = await AUTH.setPin(($('auOld') || {}).value, ($('auNew') || {}).value); if (r && r.ok) { toast('PIN changed'); manageProfile(); } else { const e = $('auErr'); if (e) e.textContent = (r && r.error) || 'Failed'; } };

  // ===== Manage Profile: photo (cropper) + nickname + change PIN ==================
  function manageProfile() {
    const me = AUTH.me; if (!me) { showLobby(); return; }
    titleCard(`<div class="lobhead"><button class="lobback" data-nav="lobby" title="Back to lobby">←</button><h3>Profile</h3></div>
      <div class="profhead">
        <button class="profpic" onclick="${PHX ? 'CATAN.pickPortrait()' : 'CATAN.pickAvatar()'}" aria-label="${PHX ? 'Choose a portrait' : 'Change photo'}">${faceHTML(me.name, me.avatar, 'lg')}<span class="profcam">${PHX ? '✎' : '📷'}</span></button>
        ${PHX && portraitCode(me.avatar) ? `<span class="profwho">${PORTRAIT_INFO[portraitCode(me.avatar)]}</span>` : ''}
        <div class="profhbtns">
          ${PHX ? `<button class="btn wood" onclick="CATAN.pickPortrait()">${portraitCode(me.avatar) ? 'Change portrait' : 'Choose a portrait'}</button>` : ''}
          <button class="btn wood" onclick="CATAN.pickAvatar()">${PHX ? 'Use my photo' : me.avatar ? 'Change photo' : 'Add photo'}</button>
          ${me.avatar ? `<button class="btn ghost" onclick="CATAN.clearAvatar()">Remove</button>` : ''}
        </div>
      </div>
      <label class="proflbl">Nickname</label>
      <div class="profname">
        <input id="profName" class="authin" maxlength="20" value="${escapeHtml(me.name)}" autocomplete="off"/>
        <button class="btn wood" onclick="CATAN.saveName()">Save</button>
      </div>
      <div id="profErr" class="auerr"></div>
      <label class="proflbl">${PHX ? 'Your House' : 'Preferred color'}</label>
      <div class="prefrow">
        ${SEAT_COLORS.map((c) => `<button class="prefsw${AUTH.me.prefColor === c ? ' on' : ''}" style="background:${PCOLOR[c]}" onclick="CATAN.setPrefColor('${c}')" aria-label="${PHX ? HOUSE[c] : c}">${PHX ? `<img src="${crestSrc(c)}" alt="">` : ''}</button>`).join('')}
        <button class="prefnone${!AUTH.me.prefColor ? ' on' : ''}" onclick="CATAN.setPrefColor(null)">No preference</button>
      </div>
      ${PHX && AUTH.me.prefColor ? `<span class="prefhouse">House ${HOUSE[AUTH.me.prefColor]}</span>` : ''}
      ${phxAllowed() || PHX ? `<div class="setrow phxrow"><span class="setlbl">Phoenicia look<span class="phxsub">Test only. New art, sounds and names on this phone.</span></span><button class="swtch${PHX ? ' on' : ''}" role="switch" aria-checked="${PHX}" onclick="CATAN.phxToggle()"><span class="knob"></span></button></div>` : ''}
      <button class="btn wood full" onclick="CATAN.manageQuick('profile')">💬 Quick messages</button>
      <button class="btn wood full" data-nav="changepin">🔒 Change PIN</button>
      <button class="btn ghost full" data-nav="logout">Switch player</button>`);
  }
  window.CATAN.manageProfile = () => manageProfile();
  // ---- Phoenicia portrait picker (board 8-9 on the rebrand canvas): Ancient by House, Today by region; tap a face, then
  //      "Use this portrait". Saved like a photo (the face file's path), so every phone at the table shows it.
  let ppTab = 'ancient', ppSel = null;
  function pickPortrait(keepScroll) {
    const me = AUTH.me; if (!me || !PHX) { manageProfile(); return; }
    const body = keepScroll && document.querySelector('#title .t-body'), top = body ? body.scrollTop : 0;
    if (ppSel == null) ppSel = portraitCode(me.avatar);
    const house = me.prefColor && HOUSE[me.prefColor];
    const ring = me.prefColor ? PCOLOR[me.prefColor] : '#b58c3a';
    const cell = (c, l1, l2) => `<button class="ppcell${c === ppSel ? ' on' : ''}" onclick="CATAN.ppPick('${c}')" aria-label="${escapeHtml(l1 + (l2 ? ', ' + l2 : ''))}">`
      + `<span class="ppface"><img src="${portraitSrc(c)}" alt="" loading="lazy">${c === ppSel ? '<i class="ppcheck">✓</i>' : ''}</span>`
      + `<span class="ppl1">${escapeHtml(l1)}</span>${l2 ? `<span class="ppl2">${escapeHtml(l2)}</span>` : ''}</button>`;
    const ancient = ppTab === 'ancient';
    const chips = ancient
      ? PORTRAITS_ANCIENT.map(([h], i) => `<button class="ppchip" onclick="CATAN.ppJump(${i})"><img src="phx/crests/${h.toLowerCase()}.png" alt="">${h}</button>`).join('')
      : PORTRAITS_TODAY.map(([r], i) => `<button class="ppchip" onclick="CATAN.ppJump(${i})">${r}</button>`).join('');
    const secs = ancient
      ? PORTRAITS_ANCIENT.map(([h, sub, ppl], i) => `<section class="ppsec" id="pps${i}"><div class="pphead"><img src="phx/crests/${h.toLowerCase()}.png" alt=""><div><b>House ${h}</b><span>${sub}</span></div></div>`
        + `<div class="ppgrid">${ppl.map(([c, role, place]) => cell(c, role, place)).join('')}</div></section>`).join('')
      : PORTRAITS_TODAY.map(([r, ppl], i) => `<section class="ppsec" id="pps${i}"><div class="pphead"><div><b>${r}</b><span>${ppl.length} faces</span></div></div>`
        + `<div class="ppgrid">${ppl.map(([c, place]) => cell(c, place, '')).join('')}</div></section>`).join('');
    titleCard(`<div class="lobhead"><button class="lobback" data-nav="profile" title="Back to profile">←</button><h3>Choose your portrait</h3></div>
      <div class="pptop">
        <span class="ppme" style="--ring:${ring}">${ppSel ? `<img src="${portraitSrc(ppSel)}" alt="">` : faceHTML(me.name, me.avatar, 'lg')}${house ? `<img class="ppcrest" src="${crestSrc(me.prefColor)}" alt="">` : ''}</span>
        <div class="ppwho"><b>${escapeHtml(me.name)}${house ? ` · House ${house}` : ''}</b><span>${ppSel ? PORTRAIT_INFO[ppSel] : 'Tap a face below'}</span><small>Any face sits in any House: the ring and crest follow your House.</small>
          <button class="linkbtn pplink" onclick="CATAN.pickAvatar()">Use my photo instead</button></div>
      </div>
      <div class="ppseg"><button class="${ancient ? 'on' : ''}" onclick="CATAN.ppTab('ancient')">Ancient <small>24</small></button><button class="${ancient ? '' : 'on'}" onclick="CATAN.ppTab('today')">Today <small>36</small></button></div>
      <div class="ppchips">${chips}</div>
      ${secs}
      ${ppSel && ppSel !== portraitCode(me.avatar) ? `<div class="ppbar"><button class="btn full" onclick="CATAN.ppUse()">Use this portrait</button></div>` : ''}`);
    const card = document.querySelector('#title .t-card'); if (card) card.classList.add('ppcard');   // a long list: full size, scrolls
    if (top) { const b2 = document.querySelector('#title .t-body'); if (b2) b2.scrollTop = top; }
  }
  window.CATAN.pickPortrait = () => { const cur = portraitCode(AUTH.me && AUTH.me.avatar); if (cur) ppTab = cur[0] === 'M' ? 'today' : 'ancient'; ppSel = null; pickPortrait(); };
  window.CATAN.ppTab = (t) => { ppTab = t === 'today' ? 'today' : 'ancient'; pickPortrait(); };
  window.CATAN.ppPick = (c) => { if (Object.prototype.hasOwnProperty.call(PORTRAIT_INFO, c)) { ppSel = c; pickPortrait(true); } };
  window.CATAN.ppJump = (i) => { const el = $('pps' + i); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
  let ppBusy = false;
  window.CATAN.ppUse = async () => {
    if (!ppSel || !AUTH.me || ppBusy) return;
    ppBusy = true;
    try {
      const r = await AUTH.setAvatar(portraitSrc(ppSel));
      if (r && r.ok) { LOBBY.track(); ppSel = null; toast('Portrait saved'); manageProfile(); }
      else toast((r && r.error) || 'Could not save the portrait');
    } finally { ppBusy = false; }
  };
  // Phoenicia look: saved on this phone only; the art set is picked as the app starts, so it reloads (never at a table)
  function phxSet(on) {
    try { if (on) localStorage.setItem('catanPhx', '1'); else localStorage.removeItem('catanPhx'); } catch (_) { }
    location.reload();
  }
  window.CATAN.phxToggle = () => {
    if (window.catanBusy && window.catanBusy()) { toast('Leave the table first'); return; }
    if (!PHX && !phxAllowed()) return;
    phxSet(!PHX);
  };
  window.CATAN.setPrefColor = async (c) => {
    const r = await AUTH.setPrefColor(c);
    if (r && r.ok) { LOBBY.track(); manageProfile(); }   // re-track so the lobby/table sees the new preference
    else toast((r && r.error) || 'Could not save color');
  };
  window.CATAN.saveName = async () => {
    const el = $('profName'); const v = (el && el.value || '').trim();
    if (v === AUTH.me.name) { manageProfile(); return; }
    const r = await AUTH.setName(v);
    if (r && r.ok) { LOBBY.track(); toast('Nickname updated'); manageProfile(); }
    else { const e = $('profErr'); if (e) e.textContent = (r && r.error) || 'Could not rename'; }
  };
  window.CATAN.clearAvatar = async () => { const r = await AUTH.setAvatar(null); if (r && r.ok) { LOBBY.track(); manageProfile(); } else toast((r && r.error) || 'Failed'); };

  // --- photo picker -> cropper -------------------------------------------------
  let cropImg = null, cropState = null, cropUrl = null;
  function freeCropUrl() { if (cropUrl) { try { URL.revokeObjectURL(cropUrl); } catch (_) {} cropUrl = null; } }
  window.CATAN.pickAvatar = () => {
    let inp = $('avatarFile');
    if (!inp) { inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.id = 'avatarFile'; inp.style.display = 'none'; inp.addEventListener('change', onAvatarFile); document.body.appendChild(inp); }
    inp.value = ''; inp.click();
  };
  function onAvatarFile(e) {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    freeCropUrl();
    cropUrl = URL.createObjectURL(f);   // kept alive until the cropper closes (revoking early left a dead src)
    const img = new Image();
    img.onload = () => openCropper(img);
    img.onerror = () => { freeCropUrl(); toast("Couldn't read that image"); };
    img.src = cropUrl;   // <img> decodes HEIC on iOS where createImageBitmap can't
  }
  function openCropper(img) {
    cropImg = img;
    const ov = $('cropper');
    ov.classList.remove('hidden');
    const frame = ov.querySelector('.cropframe');
    const CB = Math.min(frame.clientWidth, frame.clientHeight);
    const base = Math.max(CB / img.naturalWidth, CB / img.naturalHeight);   // cover
    cropState = { CB, base, z: 1, tx: 0, ty: 0, iw: img.naturalWidth, ih: img.naturalHeight };
    const el = ov.querySelector('.cropimg');
    el.src = img.src;
    clampCrop(); applyCrop();
    bindCropGestures(ov);
  }
  function clampCrop() {
    const s = cropState, scale = s.base * s.z;
    const halfW = (s.iw * scale - s.CB) / 2, halfH = (s.ih * scale - s.CB) / 2;   // max pan so image still covers
    s.tx = Math.max(-halfW, Math.min(halfW, s.tx));
    s.ty = Math.max(-halfH, Math.min(halfH, s.ty));
  }
  function applyCrop() {
    const s = cropState, ov = $('cropper'), el = ov.querySelector('.cropimg');
    el.style.transform = `translate(-50%,-50%) translate(${s.tx}px,${s.ty}px) scale(${(s.base * s.z).toFixed(4)})`;
  }
  function bindCropGestures(ov) {
    if (ov._bound) return; ov._bound = true;
    const pts = new Map(); let pinch = null, pan = null;
    const stage = ov.querySelector('.cropframe');
    stage.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); stage.setPointerCapture(e.pointerId);
      if (pts.size === 1) pan = { x: e.clientX, y: e.clientY, tx: cropState.tx, ty: cropState.ty };
      else if (pts.size === 2) { const a = [...pts.values()]; pinch = { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), z: cropState.z }; pan = null; } });
    stage.addEventListener('pointermove', (e) => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size >= 2 && pinch) { const a = [...pts.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); cropState.z = Math.max(1, Math.min(5, pinch.z * d / (pinch.d || 1))); clampCrop(); applyCrop(); }
      else if (pan) { cropState.tx = pan.tx + (e.clientX - pan.x); cropState.ty = pan.ty + (e.clientY - pan.y); clampCrop(); applyCrop(); } });
    const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (pts.size === 1) { const p = [...pts.values()][0]; pan = { x: p.x, y: p.y, tx: cropState.tx, ty: cropState.ty }; } };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    stage.addEventListener('wheel', (e) => { e.preventDefault(); cropState.z = Math.max(1, Math.min(5, cropState.z * Math.exp(-e.deltaY * 0.0015))); clampCrop(); applyCrop(); }, { passive: false });
    ov.querySelector('.cropzoom').addEventListener('input', (e) => { cropState.z = 1 + Number(e.target.value) / 100 * 4; clampCrop(); applyCrop(); });
  }
  window.CATAN.cropCancel = () => { $('cropper').classList.add('hidden'); cropImg = null; freeCropUrl(); };
  window.CATAN.cropConfirm = async () => {
    const s = cropState, OUT = 256, scale = s.base * s.z;
    const sw = s.CB / scale, sh = s.CB / scale;                          // source square in image px
    const sx = s.iw / 2 - s.tx / scale - sw / 2, sy = s.ih / 2 - s.ty / scale - sh / 2;
    const cv = document.createElement('canvas'); cv.width = OUT; cv.height = OUT;
    const ctx = cv.getContext('2d');
    ctx.drawImage(cropImg, sx, sy, sw, sh, 0, 0, OUT, OUT);
    let data = cv.toDataURL('image/jpeg', 0.72);
    if (data.length > 90000) data = cv.toDataURL('image/jpeg', 0.5);      // keep it light for the DB + presence
    $('cropper').classList.add('hidden'); cropImg = null; freeCropUrl();
    const btn = document.querySelector('.profpic'); if (btn) btn.style.opacity = '0.5';
    const r = await AUTH.setAvatar(data);
    if (r && r.ok) { LOBBY.track(); manageProfile(); } else { manageProfile(); toast((r && r.error) || 'Upload failed'); }
  };

  function boot() {
    const rv = document.getElementById('radialver'); if (rv) rv.textContent = APP_VERSION;   // in-game: shown in the radial menu
    initBoardZoom();
    AUTH.start();
  }
  document.addEventListener('DOMContentLoaded', boot);
  if (document.readyState !== 'loading') boot();
})();
