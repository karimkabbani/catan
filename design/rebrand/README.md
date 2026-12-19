# Rebrand art (app-store version)

Original art to replace the ripped official art before any app-store release. Made with ChatGPT's
image tool (text prompts only, never their art as input) in December 2026, then cut out and recoloured
by `build_assets.py`. **Not wired into the game yet**: the live game still uses `prototype/assets/`.

- Originals (full size, as generated): Google Drive, `02 Projects/catan/rebrand-art/`
- Game-ready set (this folder's `assets/`): also in Drive, `02 Projects/catan/rebrand-art/final/`
- Exploration and comparisons: Rebrand art canvas https://claude.ai/artifact/N1qFgEmZW1mChosELAffsA

## Name (locked 2026-12-18)

**Phoenicia: Houses of the Sea** (Arabic فينيقيا). Store title "Phoenicia: Houses of the Sea" (28 of 30 characters),
home-screen name "Phoenicia". The Phoenicians were sea traders, and an old tradition (Herodotus; Strabo on the
Bahrain islands Tyros and Arados) has them coming from the Gulf, so the name covers the Gulf art too.

- Six player Houses, Gulf to Carthage: Tylos (ancient Bahrain, pearls), Tyre (purple dye), Sidon (glass),
  Byblos (cedar), Arwad (island fortress), Carthage (the new city). Win line: "Ramzi of House Tyre takes the
  Throne of Phoenicia".
- Positioning: multiplayer first, a game night with your friends, with voice and video at the table. The store
  subtitle and screenshots should lead with that (subtitle idea: "Game night with your friends", 28 of 30).
  Computer players already exist (the practice table, test accounts only, simple greedy bots); before a store
  release open it to everyone as "Play against the computer", so an App Reviewer can play alone and a new
  player whose friends aren't on the app yet has something to do.
- Brand colours: sea navy and gold (not purple). Wordmark in Cinzel, Arabic in Amiri (both free fonts, OFL).
- Spelling: players will type "Phonecia", "Phenicia", "Pheonicia", "Phoneicia"; put these in the store's
  keyword field.
- Avoid "Settle/Settlers", "Catan" and Game of Thrones phrases ("Game of", "Winter is Coming") anywhere in
  the store listing.
- Before a release: a full trademark search (EU and US, classes 9, 28 and 41), the name reserved in
  App Store Connect, domains, and the IP lawyer check. Only light web searches have been done so far: no
  current game or app called Phoenicia was found (a 2007 board game of that name is out of print).
- First-pass TMview search (2026-12-19; EU, UK, US and most national offices, not Lebanon or the Gulf): 258
  marks contain "Phoenicia" or "Phoenician", almost all food, hotels and goods. Live in classes 9, 28 or 41: none
  at the EU, UK or Benelux offices; Spain and Italy have Sheraton's "PHOENICIAN" resort marks (41); the US has two
  music marks with "Phoenician" (41) and one pending "PHOENICIA" in class 9 (serial 99844327, Xiaoxia Fan, filed
  2026-05-25, goods not yet checked); also Argentina, Australia, China and Morocco (consulting). The 2007 board
  game was never registered (no Rio Grande, JKLM or Lehmann marks), Phoenician Entertainment's marks are all dead,
  and nothing in class 28 is live. "Houses of the Sea": no marks at all. Still needed: the US 99844327 goods
  list, the Gulf and Lebanon (not in TMview), App Store and Play names, and the lawyer.
- WIPO Global Brand Database (2026-12-19, Karim's export, 101 marks with the word "phoenicia", all offices): the
  only live mark in classes 9, 28 or 41 in the Arab world is "PHOENICIA CONSEIL & FORMATION" in Morocco
  (consulting and training). The rest there are tobacco (UAE, Egypt, Jordan) and the Beirut hotel group Phoenicia
  International Hotels and Resorts (hotel classes in Kuwait, Qatar, Oman, Jordan, Egypt, Tunisia, Sudan, the EU
  and UK). Nothing in Saudi Arabia or Lebanon, which this database may not cover. Ask the lawyer whether the
  hotel group could claim a well-known mark across classes.
- Houses: "House Tyre" etc. is a centuries-old naming habit (House of Saud) and safe. Keep clear of Game of
  Thrones' look: no dragons, no sword throne, don't call the crests "sigils", no slogans that play on the show.

## App icon (chosen 2026-12-18)

A gold Phoenician merchant ship on navy: horse-head prow (the authentic Phoenician cue), spiral stern, three
amphorae on deck, plain ivory sail. Made in ChatGPT in four passes: ship alone; a frame (ChatGPT drew a
diamond, dropped); a painted eye on the bow (read as Greek and looked stuck on, dropped); then the jars cut
from four to three so they read at 60 pt. Checked at real sizes (180, 64, 60 and 29 pt) on light and dark
home screens and under the Apple, Android round, Android squircle and web "maskable" masks.

`build_icon.py <source>` writes the set to `icon/`: `icon-1024.png` (App Store), `icon-play-512.png` (Google
Play), `apple-touch-icon.png` (180) and `icon-167.png`, `icon-192.png` / `icon-512.png` (web manifest),
`icon-maskable-512.png` and `icon-android-1024.png` (the painting shrunk so the whole ship fits the round
safe zone). Source: ChatGPT's original, `rebrand-art/phoenicia_icon.png` in Drive (1254 px PNG); every
file is RGB with no transparency, as the App Store requires.

## Wordmark (built 2026-12-18)

Set from fonts, not painted, so the letters (and the Arabic joins) are exact and every version matches:
PHOENICIA in Cinzel Black, فينيقيا in Amiri Bold, "Houses of the Sea" in Cinzel Bold, and on one variant the
22-letter Phoenician alphabet (Noto Sans Phoenician), right to left as the Phoenicians wrote it. All SIL Open
Font License (`wordmark/fonts/`), which allows them in a logo; the SVGs are outlined, so they need no font.
Gold = a vertical gold gradient with a dark edge, a light top rim and a soft shadow.

`wordmark/build_wordmark.py` (needs `pip install fonttools uharfbuzz`) writes SVGs; each has a transparent
2048 px PNG beside it:

| File | Use |
|---|---|
| `wordmark-gold` | Main mark, on dark (navy, sea, title screen) |
| `wordmark-gold-abc` | The same with the Phoenician alphabet underneath: THE title-screen and loading-screen mark (Karim, 2026-12-18); nowhere small (too fine) |
| `wordmark-navy` | On light backgrounds (white, parchment) |
| `wordmark-white` | One colour, over photos and video: only on a darkened or blurred image (over the live board the subtitle gets lost) |
| `wordmark-short-gold` / `-navy` | PHOENICIA alone: anywhere the mark is under about 200 px wide (the Arabic and subtitle stop reading at 160 px) |
| `lockup-gold` | App icon beside the wordmark: store banners, website header |

## Screens (mocked 2026-12-18)

Four screens in the new brand, on the rebrand canvas (top row) and as renders in `screens/`: sign-in, lobby
home, at the table, victory (landscape). Same structure as today's app, new skin: navy and gold, Cinzel for
headings, the system font for body text and numbers.

- Each player has a House, shown under their name and as a small crest on their portrait. A House follows the
  player colour, which the sample portraits wear as a scarf: red Tyre (murex shell), blue Sidon (glass flask),
  green Byblos (cedar), yellow Arwad (sea tower). Tylos and Carthage take colours 5 and 6.
- New copy: "Join the table", "Play against the computer", "Waiting for Ramzi to set sail", "Ready to sail" (a
  guest's Go!; the host's button reads "Set sail · 4 players"), "Ramzi of House Sidon takes the Throne of
  Phoenicia", "Sail again". The Play tab icon is a sail.
- Placeholders: the House crests and the throne are simple line drawings, to be replaced by generated art.
  Names and portraits are samples.
- Portraits (2026-12-19): 60 candidates from ChatGPT, Arab world only, half women, ages 20s to 70s. 24 ancient
  (the Phoenician cities, then the peoples they traded with) and 36 modern (Levant, Gulf and Arabia, Iraq and
  Kurdistan, Nile, Maghreb), about half the modern ones in traditional or folk dress. Picking boards 5 and 6 on
  the canvas (renders `screens/5-portraits-ancient.jpg`, `screens/6-portraits-modern.jpg`), cut-outs in
  `portraits/candidates/` (codes A1-A24, M1-M36), prompts and sheet-to-code mapping in `portrait-prompts.md`.
  The new portraits wear no player colour: the colour moves to the ring and the House crest. Waiting for
  Karim's pick. Boards: `cd screens/src && python3 mk_boards.py`, then `gen.py s5.tpl` / `s6.tpl` as below.
- Portrait picker (mocked 2026-12-19, boards 7-9, renders `screens/7-profile.jpg`, `8-picker-ancient.jpg`,
  `9-picker-today.jpg`): all 60 portraits on offer. Profile: portrait or your own photo, nickname, and "Your House"
  (replaces today's preferred colour; Tylos purple, Carthage black). The picker has two tabs: Ancient, grouped by
  House (each House's own two plus the peoples it traded with: Tylos with Babylon, Saba, Qedar; Tyre with Damascus,
  Tartessos; Sidon with Cyprus; Byblos with Egypt, Kush; Arwad with Assyria; Carthage with Libya, the Garamantes,
  Sardinia) and Today, grouped by region; chips jump to a section. Any face sits in any House: the ring and crest
  take the House colour, so the grouping is only for browsing. New players start with a random portrait, and
  computer players draw from the pool without repeating a face at the table. Source: `screens/src/mk_picker.py`.
- The art set (board 10, 2026-12-19, render `screens/10-art-set.jpg`): crests, settlement and city in the six
  House colours, the Raider with a woman's and a man's photo as the head, the throne, the six cards with their
  new names, effect lines and the "was …" hint. Source:
  `screens/src/s10.tpl` with the blob ids in `phx_assets.json`.
- In the game (board 11, 2026-12-19, renders `screens/11-ingame.jpg` and `screens/11-ingame-cards.jpg`): the real
  app at 852x393 (phone landscape), mid-game on Karim's turn, with the Phoenicia set and a navy and gold skin; the
  Raider wears Kay's photo. Then the card sheet with the new cards. Made from a LOCAL hooked copy of `prototype/`,
  never shipped: `screens/src/ingame/` has the skin (`phx.css`), the patch that applies it and the new game terms
  (`patch_phx.py` + `extra_patch.py`; the `ROB` geometry, number coins, House under the name, crest on the portrait,
  "?" on 3:1 harbours, card layout) and the HUD art makers (`mk_hud.py`, `mk_hud2.py`). Use them as the spec when
  wiring the theme in.
- Buttons, menus and markers (board 13, `screens/13-*.jpg`, 2026-12-19): every HUD file redrawn (see `hud/` below),
  with a before/after sheet (`13-hud-sheet.jpg`, made by `mk_hudsheet.py`) and the screens that use them: the action
  menu, the build menu, the trade screen, the placement markers and the card sheet. The mock patch swaps
  `assets/hud/` for `phx/hud/`, turns the brown panel washes navy and drops the olive box behind the build tiles.
  Karim's verdict the same day: the flat code glyphs look weak next to the painted art (dice, roll, end turn,
  hammer and crown worst; close, confirm, trade and give/get so-so; the arrow, cards fan, star and card back fine;
  the markers too solid). Markers redone as see-through ghosts like the original. The glyphs and dice go to ChatGPT
  (`phoenicia-prompts.md` section 5); code keeps the navy disc and gold rim and drops each painted glyph into it.
  Done the same day: run `mk_hud2.py` with a third argument, the folder holding `phoenicia_dice.png` and
  `phoenicia_icons.png` (Drive `rebrand-art/mena/`), and the painted dice, button icons, crown and arrows replace
  the code-drawn ones. Karim approved the HUD set on 2026-12-19.
  Round 2 the same day, after Karim's notes (board 11 updated, `screens/11-pieces.jpg`):
  - Numbers: as decided for the board earlier, a big white number in Caudex (bold) with a dark outline straight on
    the land, a red disc only behind 6 and 8, and no probability dots. Bigger than the live app (0.64 hex units,
    0.58 on the red disc). Round 1 had wrongly used parchment coins with dots.
  - Sea: one continuous water texture (`assets-phoenicia/tiles/sea-seamless.webp`, made by `mk_sea.py`) as an SVG
    pattern under the whole water grid, with only a faint light hex line, instead of one clipped tile per hex
    (which looked like a mosaic).
  - Cities: drawn about 1.4 times a settlement's size (they used to share one box, so the wider city came out barely
    taller), and every building stands on an oval base in its House colour, because the colour on the roofs alone
    was too small to read on yellow and green.
- Player corners (board 12, `screens/12-corners-*.jpg`): four ways to show the House colour. A, the whole plaque in
  the House colour shaded darker toward the bottom with the gold frame (yellow pushed to amber `#e3a514` so it doesn't
  read olive when shaded); B, colour fading into navy; C, navy plaque with a House-colour frame (slow to find); D,
  colour plaque with a navy name band (needs the plaque rearranged). **Karim chose B (2026-12-19).** The first B mixed
  the bright colour straight into navy and went muddy (red to maroon, yellow to olive), so the chosen B keeps the
  fade in the House's own hue (amber for yellow) and darkens it, reaching navy only at the dark bottom: stops at
  0 / 34 / 66 / 86 / 100% in `screens/src/ingame/phx.css` (the default `.corner` style there; A, C and D stay behind
  body classes for comparison). Ivory names and numbers with a dark shadow.
  Top-row plaques run the same fade upward (flipped, Karim's call the same day), so on every plaque the colour faces
  the board and navy sits at the screen edge, where the name is: every name on navy, every portrait on colour.
- Rebuild a render: `cd screens/src && python3 gen.py s3.tpl Phoenicia-3-Table 390 844 "title"`, then
  `node shot.js $PWD/preview/Phoenicia-3-Table.html 390 844 out.png` (needs `project/` and `preview/` folders
  next to it; `gen.py` also writes the canvas file with the canvas's own image links).

## What's in `assets/`

| Folder | Files | Notes |
|---|---|---|
| `tiles/` | forest, hills, pasture, fields, mountains, desert, sea (`.webp`, 1024 px square) | The game crops tiles to a hex; keep the important parts away from the corners. `sea` is the seamless water texture. |
| `pieces/` | `settlement-`, `city-`, `road-` × red, blue, green, yellow | Player colour on the base plate, roof, door, shutters, flag. Roads have rounded ends so two roads meet cleanly at a corner; draw them as long as the edge plus their own height. |
| `robber/` | `robber.png`, `robber-body.png` | `robber-body` has an empty hood for the robbing player's face. |
| `ports/` | wood, brick, sheep, wheat, ore, `any` (blank, for 3:1), `pier.png` | Medallion background matches the terrain colour. Draw a large "?" on `any` in code (same font as the numbers) for 3:1 ports. The same medallions work in the resource bar. |
| `resources/` | the five resources as standalone objects | For cards, trade screens. |
| `cards/` | knight, road-building, year-of-plenty, monopoly, victory-point, back (`.webp`) | Paintings without titles: add the card name in code. |
| `avatars/` | `p1-red` … `p4-yellow` | Default portraits, scarf in the seat colour. |
| `ui/` | `wood.webp`, `parchment.webp`, `badge-road.png` | Panel textures; the longest-road badge for the player panels (light road on a dark outline, reads on every player colour). |

Player colours (base RGB before shading): red 158,22,16 · blue 30,66,150 · green 24,96,34 · yellow 196,152,6
(measured against the original pieces, which are darker than the first take).

## Game terms (decided 2026-12-19)

New names for the Catan-specific terms, each card with a one-line effect so nobody has to learn anything.
Generic terms stay: Longest Road, the five resources, points.

| Classic | Phoenicia | Effect line on the card |
|---|---|---|
| Knight | Marine | Move the Raider and steal a card |
| Road Building | Road Builders | Build two roads for free |
| Year of Plenty | Full Harbour | Take any two resources |
| Monopoly | Tyrian Purple | Everyone gives you all of one resource |
| Victory Point | Temple of Melqart | One point |
| Robber | the Raider | |
| Largest Army | Greatest Fleet | |

Why: a full set of Catan's own names is what makes a store reviewer or Catan's owner see a clone; "Monopoly" is
Hasbro's trademark; the art already shows a marine, a harbour, a purple merchant and a temple. Tyrian purple was
Tyre's famous dye monopoly; Melqart was Tyre's god, and his temple's twin pillars are on the card ("Twin Pillars"
is the fallback if a god's name on a card is a problem in the Gulf).

Transition: while the friends learn them, the web version shows the old name small under the new one
("was Knight"). That hint is a setting of the web build only: the App Store and Google Play builds never show the
classic names (they would bring back the clone look and Hasbro's mark).

## `assets-phoenicia/`: the set we ship (built 2026-12-19)

`python3 design/rebrand/build_assets.py <rebrand-art/mena> --theme phoenicia`. Reads the `phoenicia_*.png` sheets
and falls back to `mena_*.png` for everything not redrawn (tiles, sea, ports, pier, road, textures, the four default
portraits). Same folders and file names as `assets-mena/`, plus:

- `pieces/`: six colours. Purple (Tylos) and black (Carthage) are tinted in code from the grey parts.
- `robber/robber.png` (glowing eyes in the hood) and `robber-body.png` (the same figure, hood down, no head: the
  thief's photo becomes its head, as in the live app). Drawn front-on at eye level like the live robber, in a long
  cloak with no bare limbs or beard, so a woman's photo fits as well as a man's (`screens/10b-robber-faces.jpg`).
  Both cut with one box, so they line up. App geometry when wiring it in (hex units, `ROB` in `app.js`): body
  0.654 wide x 1.153 tall from y -0.62, head circle r 0.27 centred at y -0.592. No fox.
- `cards/`: the five faces and the back, with transparent rounded corners. The sheet is keyed only from the outside
  in (`key_outside`), so the merchant's purple cloth stays solid.
- `crests/<house>.png` with the field in the House colour (Arwad's yellow darkened to ochre so its gold tower reads),
  and `<house>-grey.png` masters.
- `hud/`: a drop-in for `prototype/assets/hud/`: every file the app loads from there by path, under the same name
  and shape, so the theme only has to point at this folder (plus the card list at `cards/*.webp`).
  - Dice (ivory, navy pips) and the plaque badges (`badge-res` fan of cards, `badge-card` card back, `badge-vp` gold
    star, `badge-army` Greatest Fleet ship from the app icon, `badge-road` copied from `ui/`): `mk_hud.py`.
  - The rest (2026-12-19, board 13): `mk_hud2.py`. Navy buttons with a gold rim for the action menu (`radial/`:
    open is an arrow, end turn a die and an arrow, as in today's app; build a hammer, trade green-down and red-up
    arrows, cards a fan of our card backs, roll, close) and `confirm` / `decline`; a gold `crown` and eight-point
    `star`; a parchment resource `cardback` with a navy frame and star medallion; build-menu tiles with the piece in
    plain sandstone on sand; placement markers (ghosts of our road, settlement and city, white at 40% with a thin
    solid rim as measured on the original, plus a faint navy halo so they show on our cream hex rims); the trade `bank` as the merchant ship and give/get arrows; `wood.png`, now a seamless navy texture
    (the name stays so the CSS variable keeps working). The development cards and resource medallions are copied in
    under their old names where the app loads them by path (`dev-back`, `dev-monopoly`, `res-*.png`); the card list
  in `CATAN_ASSETS` points at `cards/*.webp`.
  - Not redrawn because the app never loads them: `bar`, `orb`, `victory-star`, `build-knight`, `dev-bg`. Leave them
    out of store builds.
- `ui/throne.png` for the victory screen: winged lion sphinxes with stern male faces, as on the Ahiram throne (the
  first try had Cleopatra faces; redone 2026-12-19).

25 of the 60 files are byte-identical to `assets-mena/` (git stores them once). The mena build is unchanged by the
phoenicia theme (rebuilt and compared byte for byte).

## `assets-mena/`: the Phoenicia base set (chosen 2026-12-19)

One art set from 2026-12-19: this one, with the settlement, city, robber, development cards and portraits redone
for Phoenicia, plus House crests and the throne (prompts and the item-by-item table in `phoenicia-prompts.md`).
The classic set in `assets/` is archived and no longer extended; `--theme classic` still rebuilds it.

Original notes:

A second pass with a Middle East look (Levant, Gulf): cedar forest, mud-brick hills, olive terraces, wind-tower
cities, Gulf sea, Levant and Gulf portraits, star-pattern card backs. Same folders and file names as `assets/`, minus
`resources/`, plus `robber/robber-fox.png` (a fennec fox; the folk-tale thief `robber.png` is kept too, the choice is still
open). The city comes from its own sheet, `mena_city.png`, not the pieces sheet: the settlement's house plus a
round stone tower with a dome in the player colour, so a city reads as "two coloured roofs" like the official one, and
a short flag flying left, clear of the number token up-right of it (a flag flying right covered it). The script adds,
for this theme only: a wider player-colour base plate under settlements (the domed city is drawn with a wide one
already), the classic sea shifted halfway toward turquoise (hue 194, brightness 99), and the inlay wood at 40%
contrast so the HUD stays calm. Cities are scaled by their base plate (276 px), so a flag doesn't shrink the building:
size pieces by the building, not by the image box. The script can still cut a tall flag pole and flip a flag
(`city_pole_cut`, `city_flag_flip`) if a later city needs it. The mountains are colour-graded (45% toward grey,
slightly cooler, contrast x1.3, brightness 128): drawn pale and beige, they sat too close to the desert.
Originals in Drive, `02 Projects/catan/rebrand-art/mena/` (files prefixed `mena_`).

## Rebuild

```
python3 design/rebrand/build_assets.py <folder with the Drive originals>
python3 design/rebrand/build_assets.py <folder with the mena_ originals> --theme mena
```

Needs Pillow and numpy. The Drive originals must use the names listed at the top of the script. Sheets with
several objects are on a flat magenta background; the crop boxes in the script match the current sheets, so a
regenerated sheet with a different layout needs its boxes checked.

## Still to do before a store release

- Wire the set into `prototype/` (`window.CATAN_ASSETS` in `index.html`) and check it on phones.
- Replace the rest of the ripped material: sounds and music (brief and prompts in `sound-prompts.md`: ElevenLabs
  for the 16 effects, ElevenLabs Music or Suno for the 3 tracks, same file names), the Fertigo font (the in-game mock uses Cinzel). The
  game-screen art is done (`hud/`, board 13); the panels' brown wood washes become navy when the theme is wired
  (`patch_phx.py` maps them).
- The name, app icon, wordmark and screen mocks are done (above); the trademark search and IP lawyer check are still to do.
- The Phoenicia art batch is complete (pieces, robber, cards, crests, throne, five portrait redos).
