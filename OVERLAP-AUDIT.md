# Overlap audit and fix plan (2026-12-01)

**Status (2026-12-01):** built on branch `claude/sweet-albattani-33bj95`, not deployed. Karim's calls: watchers small on
the podium; 568-wide is low priority; the rematch bar (my call) sits behind ordinary sheets but stays on top of the end
screens, where it carries the vote. Done: everything below except the low items listed in HANDOVER §8 (entry "overlaps,
fixed in one batch"). Rerun `tests/device/overlap` after any layer change.

Why: Karim saw components sitting on top of each other in ways nobody designed (a watcher's video face on the end
screen). This audit looked for every such case so they can be fixed in one batch.

How: a headless scanner (`tests/device/overlap/`) rendered 57 in-game states at five phone sizes (285 screens) and
hit-tested every widget against every other; a second pass drove the things that appear on their own (chat bubbles,
emoji, card flights, Monopoly, tips, pokes, walkie, rematch bar) into every state; a third covered the pre-game screens
in portrait. Every finding below was confirmed on a screenshot unless marked UNVERIFIED. Real phones not tested.

## The short version

Almost everything traces back to five causes. Fix the causes, not the 44 symptoms. Counts: R1 18 findings, R2 4, R3 2, R4 19, R5 2 (a few have two causes; T13 is a plain ordering bug). 10 are high.

| # | Root cause | What it produces |
|---|---|---|
| R1 | **Two stacking worlds.** `#app` is `position:fixed` (index.html:56), which makes it its own stacking context. About 30 layers are appended to `document.body` instead (watchers, tray, popovers, bubbles, emoji, card flights, Monopoly show, coach tips, rematch bar, who-starts, poke, walkie pill, cup pill...). Anything on body paints above everything inside `#app` (every sheet, the podium, the radial menu, the toast, the "rotate your device" gate), whatever the z-index numbers say. 110 hand-picked z-index values in index.html, no scale. | Watchers on every sheet and on the podium (and over the Knight question's buttons, so a tap opens their messages instead), tips over the podium, rematch bar over the cup card, flights over dice stats, Monopoly ring over the build sheet's close button, chat bubbles over sheets, watchers over the toast. The `body.rpsup` z rules (index.html:166-168, 2270) do nothing. The portrait gate needs a hand-kept hide list (index.html:2092-2093) that already misses #vcard, #wtlisten, #vask, flights. |
| R2 | **No "mode" rule.** Popovers and effects don't know that a sheet opened, the game ended or you left. | The emoji tray stays over a sheet opened by someone else (`showFullMenu`, app.js:2237, doesn't close it; `showOverlay` does). Voice card / message history stay open under a forced discard. Coach tip survives into the podium. Leaving mid-animation carries tips, Monopoly flights (raw `setTimeout`s keep spawning), bubbles, popovers and the walkie pill into the lobby (`exitGameUI`, app.js:~8456, misses them). |
| R3 | **Anchors measured from hidden or moved elements.** | In trading mode (`body.trading` hides the corners) card flights start or end at the top-left (0,0) and chat bubbles from right-hand players land off-screen and are lost. Bubbles, popovers, rps hands, splats don't re-place on resize/flip (UNVERIFIED). |
| R4 | **Fixed-pixel HUD with no space budget on small or crowded screens.** | 5-6 players at 667 wide and below: the turn banner covers two top seats. Spectating 6p: banner wraps to two lines, same. 568 wide (and long names at 667): hand bar runs under the bottom-left plaque. Watchers sit on the dice and on the board at 568. Confirm ✓/✗ overlap the right plaques at 568. Rematch bar covers both top plaques and the banner. Your open trade offer covers your own chat button. |
| R5 | **Popover placement only avoids one neighbour.** | Chat bubbles avoid only the menu button (app.js:5788), so they land on ✓/✗ while placing and on End turn, and they take taps. Walkie pill collides with the cup pill / moment pill (both top-centre). |

## Findings

Severity: **H** hides or blocks something you need, **M** clearly wrong-looking, **L** cosmetic or rare.
Sizes: se 568x320, s 667x375 (iPhone SE/8), m 844x390 (iPhone 13/14), pm 932x430 (Pro Max), px 915x412 (Pixel 7).

### In game

| ID | What overlaps what | When | Sizes | Sev | Cause |
|---|---|---|---|---|---|
| G1 | Watcher faces (live video) on top of the end-screen podium, over the player cards | game ends with watchers | all | H | R1 |
| G2 | Watcher faces on top of every sheet: build, trade, dev cards, dice stats, settings, luck, robberies, discard, Year of Plenty, Monopoly, trade reply, cup card, podium intro | any sheet with watchers | all | H | R1 |
| G3 | Watcher faces over the Knight question's "Play Knight Card" / "Throw the dice" buttons; tapping the face opens their messages | start of turn holding a knight, with watchers | all | H | R1 |
| G4 | Watcher faces over the radial menu buttons (trade, dice stats) | radial open | all, worst at se | M | R1 |
| G5 | Rematch/cup bar (top) covers the cup card's header | cup between games | m | M | R1 + R4 |
| G6 | Rematch bar covers both top player plaques and the turn banner | after "Board" on the end screen, rematch pending | all | M | R4 |
| G7 | Turn banner covers the inner top seats (sb, sc) with 5-6 players | 5-6 players | se, s | H | R4 |
| G8 | Spectating 6p: banner wraps to two lines and covers sb/sc; your own watcher face, the emoji/chat buttons, the dice and the "viewing" tag pile up bottom-left; two watchers overlap each other | spectator, 6 players | s, se | M | R4 |
| G9 | Hand bar's first card runs under the bottom-left plaque's luck gauge | always at se; long names at s | se, s | M | R4 |
| G10 | Watcher faces on top of your dice and on the board's edge tiles | watchers | se (s for spectators) | M | R4 |
| G11 | Confirm ✓/✗ overlap the right-hand plaques | placing a piece | se | L | R4 |
| G12 | Your open trade offer bar covers your own chat button (and emoji button at se) | own offer pending | se, s | M | R4 |
| G13 | Watcher faces cut into the toast ("Tap a glowing building...") | any toast with watchers | se, s, m | L | R1 |
| G14 | "Dice stats" label cut off at the left edge in the radial menu | radial open | se | L | R4 |

### Things that appear on their own (bubbles, emoji, flights, tips)

| ID | What overlaps what | Repro | Sev | Cause |
|---|---|---|---|---|
| T1 | Coach tip on top of the podium (and any sheet opened after it) | tip showing, game ends | H | R1 + R2 (`maybeNews` app.js:409, nothing ends coach on a sheet) |
| T2 | Tips, Monopoly flights, bubbles, popovers, walkie pill follow you into the lobby | leave mid-Monopoly with a bubble and a tip up | H | R2 (`exitGameUI` app.js:~8456) |
| T3 | Chat bubbles land on ✓/✗ while placing and on End turn, and catch the tap | right-hand player chats while you place | H | R5 (app.js:5788) |
| T4 | Emoji tray stays above a sheet another player opened for you (trade reply, discard) | tray open, offer arrives | H | R2 (`showFullMenu` app.js:2237) |
| T5 | Trading mode: cards fly from/to the top-left corner; bubbles from right-hand players go off-screen (lost) | your discard sheet open while others discard or buy | H/M | R3 (`cornerOf`/`showBroadcast` check only inline display, app.js:5313, 4525; flights app.js:1614-1806) |
| T6 | Remote card flights draw over dice stats / settings / build; the dice reveal itself is hidden under the sheet | someone rolls while you're in a sheet | M | R1 |
| T7 | Monopoly show and ring over the build sheet; ring over the sheet's close button | remote Monopoly while a sheet is open | M | R1 |
| T8 | Chat bubbles and emoji throws over sheets | chat while dice stats is open | M | R1 (`inGameView`, app.js:4519, is true with a sheet open) |
| T9 | Voice card / message history stay open under a sheet that opens by itself | popover open, then a 7 forces your discard | M | R2 |
| T10 | Who-starts: the "corners above the dim" rules don't work | any rps phase | M | R1 (index.html:166-168) |
| T11 | Voice card and walkie pill show over "rotate your device" | portrait in game, walkie arrives | M | R1 (hand list index.html:2092-2093) |
| T12 | Walkie "listen" pill on top of the cup pill / moment pill | walkie in a cup game | M | R5 |
| T13 | Robber flight and stolen card play over the podium intro | win by Knight from a remote move | L/M | order in `applyRemoteState` (app.js:~6715-6735) |
| T14 | "Join the call?" sheet over the podium / countdown / who-starts | voice room connects late | L/M | R1 |
| T15 | Rematch/offline bar over the trade sheet | player offline > N min, open Trade | L/M (may be intended) | R1 |
| T16 | Cup pill over sheets | cup game, open Trade | L | R1 |
| T17 | Watchers and bubbles above the rematch countdown dim | countdown over the podium | L | R1 |
| T18 | Bubbles, popovers, rps hands, splats keep stale positions after resize/flip | rotate or flip mid-bubble | L | R3, UNVERIFIED |

### Pre-game screens (portrait)

Sizes: 320x568, 375x667, 390x844, 430x932, plus a notch pass and short "keyboard" viewports.

| ID | What overlaps or clips what | When | Sizes | Sev | Cause |
|---|---|---|---|---|---|
| P1 | **Table messages in a room are invisible**: the message banner (`#bctoast`, incl. voice notes and their play button) draws under the lobby | someone sends a message while you sit in a room | all | H | R1, inverse case: `#bctoast` z34 < `#title` z40, both in `#app` (index.html:1476, 2130); `showBroadcast` falls back to the banner whenever `#title` is up (app.js:4519-4526) |
| P2 | Room with 5-6 seats and long names: the right column of seat cards runs off-screen, page scrolls sideways | 5-6 seated, long names | 320 | M | `.lvseats{grid-template-columns:1fr 1fr}` (index.html:278) needs `minmax(0,1fr)` |
| P3 | "Starting soon" hero and the "already has N waiting" sheet: 6th face clipped; names run into each other | 6 ready at a table | 320 clip, 375-390 names | M | `.lvminis.many .lvmini` 50px vs `.lvmn` 64px (index.html:253, 279) |
| P4 | "Live now" hero with 5-6 players: faces spill past the card; at 320 only 4 of 6 shown | 5-6 playing | all | M | `.lvminis.left{gap:18px}` no wrap (index.html:250) |
| P5 | Colour sheet: 5th swatch cut ("Purp") | tap your seat | 320 | M | `.lvsw` 5 fixed circles (index.html:348-350) |
| P6 | Sign-in list: names cut to two letters ("Ra…" for both Ramzi and Rami) | sign-in | 320 | M | 2-column grid + 22px button padding (index.html:1453, 1465-1466, 2158) |
| P7 | Update gate and toasts shrink to half the screen and wrap (gate 5 lines tall at 320, covers the hero title and top seats, and sits above sheets) | update available; any long toast | all, worst 320 | M / L | `left:50%` + `translateX(-50%)` shrink-to-fit caps width at 50vw (index.html:1471, 2076) |
| P8 | Toast lands on the room settings line, the chat peek row, the colour sheet text | any toast in the lobby | all | L | toast `bottom:150px` was placed for the game screen (index.html:2076) |
| P9 | Stats opened from sign-in: sticky filter bar floats ~44px down, rows show above it when scrolled | scroll Stats from sign-in | all | L/M | `fitTitle` scales the card (app.js:6284-6300), which breaks `position:sticky` (index.html:407) |
| P10 | Chat with keyboard open: input half under the tab bar; after focus the join strip clips under the header | short viewport (Android resize) | 375x380 | M | `.lvchat{min-height:220px}` (index.html:356); iOS UNVERIFIED |
| P11 | Voice popover stays on top of the 3-2-1 countdown; countdown digit has no dim over the room | popover open when the game starts | all | L | R1 + countdown backdrop only on results (index.html:987) |
| P12 | Profile colour circles squeezed into ovals by the "No preference" pill (not an overlap) | profile | 320, 375 | L | `.prefsw` no `flex:none` (index.html:1519) |

P2-P10 and P12 are R4 (no space budget), before the game.

Not reached: real iOS keyboard, real insets in the home-screen app, real camera tiles.

## The fix, in one batch

Order matters: steps 1-2 remove most findings at once and change what the small-screen fixes have to dodge.

1. **One layer system (fixes R1; G1-G5, G13, T1, T6-T8, T10-T11, T14-T17, P1, P11).**
   - Add one host `#fx` inside `#app` (after `#stage`), and mount every body-level layer there through one helper
     (`fxHost()`). Keep only `#vholder` (video sink, must stay invisible and untouched) and `#appgate` (must beat the
     rotate gate) on body. `#tradeprompt` already mounts in `#app` (app.js:2862): same pattern.
   - Replace the 110 numbers with a named scale in `:root`: board 0, HUD 5-10, world effects (watchers, bubbles, emoji,
     flights, Monopoly, dice reveal, pills) 12-28, sheets (`#overlay`) 30, radial 31, personal popovers (tray, chip,
     message history, voice card) 34-36, notices (toast, poke) 40, rematch bar 45, countdown 50, modals (join-call,
     cropper) 60, coach 80, rotate gate 200. Every rule uses `var(--z-...)`.
   - With one world, the rotate gate covers everything by itself: delete the hand-kept hide lists
     (index.html:2092-2093, 2100-2101).
   - Watchers on the end screen: they go behind the dim like the board. (Option: draw them small on the podium, like
     the players' faces. Karim's call.)
   - Emoji fired from podium faces (app.js:5323, 5346) must stay visible: render those inside `#overlay` when the podium
     is up.
   - The `body.rpsup` rules come back to life: scope them so corners never beat a sheet.
   - Notices (`#bctoast`, toast, poke) sit above `#title` too, so room messages show (P1). Countdown gets its dim in
     the lobby (P11).
2. **One mode rule (fixes R2; T2, T4, T9, T1).**
   - `closePopovers()` (tray, reaction chip, message history, voice card) called from `showOverlay`, `showFullMenu`,
     `showDevBought`, `showKnightQuestion`, `hideOverlay`, the podium and `exitGameUI`.
   - Coach ends whenever a sheet opens.
   - Register every transient element and its timer in one set; `exitGameUI` and a game change clear it. Monopoly's
     raw timeouts settle the counts without flying.
3. **Anchors (fixes R3, R5; T3, T5, T12, T18).**
   - `visibleRect(el)` (null when hidden or zero-size). Flights with a hidden end skip the flight and settle counts
     directly (the Monopoly code already does this for a missing panel). A bubble whose corner is hidden falls back to
     the top banner notice.
   - Bubbles avoid a short list of "never cover" targets (✓/✗, End turn, menu button, dice tab) and don't take taps
     except their × button.
   - Top-centre pills (walkie, cup, moment) stack in one column instead of sharing a spot.
   - Re-place open popovers and bubbles on resize/flip.
4. **Small-screen collisions (fixes R4; G6-G12, G14).**
   - 5-6 players: banner gets a max width that ends before the inner top seats (shorter text, ellipsis), never two
     lines.
   - Hand bar: clamp between the bottom plaques including their luck gauge (`handfit.js` measures this; it passed at
     568 only with fewer cards and short names). Long names: plaque width capped.
   - Watchers: placement avoids the dice and the confirm bar, not just End turn (app.js:2190-2206).
   - Confirm ✓/✗ at 568: move inward or shrink.
   - Rematch bar: one compact row on phones, below the banner, not over the top plaques.
   - Own trade offer bar: sits clear of the emoji/chat buttons.
   - Radial labels: keep inside the screen.
5. **Pre-game fit (P2-P10, P12).** `minmax(0,1fr)` grids for seats and swatches; mini-face rows wrap or shrink
   with 5-6; sign-in list one column at 320; gate and toast `width:max-content; max-width:92vw` instead of the 50%
   shrink trap; toast position per screen (lobby vs board); sticky bar outside the scaled card (or scale with zoom
   instead of transform); chat input pinned above the tab bar.
6. **Guardrail.** Add `tests/device/overlap` to the merge checklist: every scenario's `pokes` must be empty, and new
   `pairs` against the last run need a look. Add scenarios as features land.

Effort: about a day of build plus a regression sweep (it touches every layer). Main risks: positions are computed for
`position:fixed` against the viewport, which stays true inside `#app` only while `#app` has no transform, filter or
will-change (the sideways board rotates the iframe in rotate.html, not `#app`, so it is safe); the video sink must not
move; the podium emoji path.

## Decisions for Karim

1. End screen with watchers: hide them behind the dim (simplest), or show them small on the podium?
2. 568-wide phones (iPhone SE 1st gen, 5s): does anyone at the table still use one? If not, G9-G11 at that size drop to
   low.
3. Rematch bar: is it fine for it to cover the sheets when someone has been offline for minutes (T15), or should it
   wait behind them?
