# Phoenicia art prompts (2026-12-19)

One art set from here on (decided 2026-12-19). The Middle East set (`assets-mena/`) is the base; the classic set
(`assets/`) is archived and no longer extended. What changes:

| Item | Phoenicia set |
|---|---|
| Tiles, roads, ports, panels | Middle East set as it is |
| Portraits | The 60 new ones (`portrait-prompts.md`), with five redone (below) |
| Settlement and city | Redo: Phoenician stone house, walled harbour city with a tower |
| Robber | Redo: a hooded sea raider. A hood keeps the "robber wears the robbing player's face" feature, which the fox can't do |
| Development cards | Redo all five faces and the back for the Phoenician world |
| House crests and the throne | New (the mocks use line-drawing stand-ins) |
| Pieces for seats 5 and 6 | No new art: the build script tints the new pieces purple (Tylos) and black (Carthage) |

How the sheets are used: everything on flat magenta so `build_assets.py` can cut it. Parts drawn in plain light grey
get the player or House colour in code. Save the downloads in Drive `02 Projects/catan/rebrand-art/mena/` under the
names given (`phoenicia_…`); the build script will read them in place of the `mena_` sheets.

## 1. Board art: five sheets, one paste

Paste in the ChatGPT chat where the Middle East pieces were made, if it still exists; otherwise attach our current
`assets-mena/pieces/city-red.png` and `settlement-red.png` as the style reference.

```
I'm making the art for a board game set in ancient Phoenicia, around 800 BC: Tyre, Sidon, Byblos, Arwad, Carthage and Tylos (Bahrain). Five images, same painted realistic style, soft light from the upper left, each on a flat pure magenta (#FF00FF) background with nothing else on it: no ground, no shadows on the background, no text, no letters, no numbers anywhere. Authentic to the Phoenician world: never Greek, Roman, medieval, Islamic-era or fantasy. Make image 1 now, then stop. Each time I say "next", make the following one. Name each file as I say.

IMAGE 1, file name phoenicia_pieces.png: two game pieces side by side, seen from a 45-degree top-down three-quarter angle. Left: a small Phoenician house of cut sandstone, a flat roof with a low parapet, a cloth sun awning stretched over half the roof, a small wooden door, one window with wooden shutters, two clay jars by the door. Right: a walled Phoenician harbour city: a short stretch of stone city wall with an arched gate, one tall square tower with a crenellated top like the island fortress of Arwad, two flat-roofed houses with sun awnings behind the wall, a short pole on the tower with a small pennant flying to the LEFT. Each piece stands on a flat round base plate a little wider than the building. The base plate, the roof tops, the sun awnings, the doors, the shutters and the pennant are all the same plain light grey, so I can recolour them for each player. The stone walls stay natural warm sandstone.

IMAGE 2, file name phoenicia_robber.png: the robber, twice, side by side, same size and pose: a sea raider of the ancient Mediterranean standing and facing the viewer at the same 45-degree angle, a hooded dark wool cloak, a coil of rope over one shoulder, a sack of stolen goods in one hand. Left: the face hidden in the shadow of the hood, only two small glowing eyes. Right: exactly the same figure, but the hood is empty and dark inside, no face and no eyes. No weapons.

IMAGE 3, file name phoenicia_cards.png: six playing cards in a 3 by 2 grid, upright, rounded corners, a thin gold frame, a painted scene filling each card, no text. Top row, left to right: (1) a Phoenician marine on a ship's deck, bronze conical helmet, round shield and spear; (2) workers laying a paved stone road down to a harbour; (3) a harbour quay piled with amphorae of oil and wine, sacks of grain, bales of wool and cedar logs. Bottom row: (4) a merchant at a market stall holding up a bolt of purple-dyed cloth, scales and silver on the table; (5) a temple at sunset with a pair of tall bronze pillars at its entrance, like the twin pillars of the temple of Melqart in Tyre; (6) the card back: deep navy blue with a gold border pattern and a gold Phoenician merchant ship in the centre (horse-head prow, curled stern, square sail).

IMAGE 4, file name phoenicia_crests.png: six round crests in a 3 by 2 grid, the same size, for six noble houses. Each is a round medallion with a gold rim and one raised gold emblem in the centre, bold and simple so it reads when tiny. The flat round field inside each rim is plain light grey, so I can recolour it. Top row, left to right: a pearl in an open oyster shell (Tylos), a spiky murex sea-snail shell (Tyre), a glass flask (Sidon). Bottom row: a cedar tree (Byblos), a stone sea tower on a rock with waves (Arwad), a date palm (Carthage). No text.

IMAGE 5, file name phoenicia_throne.png: the Throne of Phoenicia, seen from the front and slightly above: a carved throne in the authentic Phoenician style, its two sides formed by winged sphinxes, like the throne on King Ahiram's sarcophagus from Byblos, gold details, a cushion in Tyrian purple, a low footstool. Empty, nobody sitting on it. Not made of swords, no dragons.
```

## 2. Portrait redos: five single portraits

Paste in the portraits chat (it holds the style). Each comes back as one medallion; it replaces the code shown.
M36 (Tuareg) stays: the indigo is authentic, and the player colour sits on the ring outside the portrait.

```
Five single replacement portraits now, each one circular medallion on flat pure magenta, the same painting style, face filling about two-thirds of the circle, soft simple background. Make the first now, then stop; each time I say "next", make the following one. Name each file as I say.

1, file name portraits_A4.png: a sailor from Tyre in his 20s, around 800 BC, short curly black beard, wool cap, a rope over his shoulder, a Phoenician ship behind him with a plain bow, no eye or symbol painted on the ship.
2, file name portraits_A16.png: a Babylonian astronomer in his 70s, around 800 BC, long white beard in tight rows of curls, a tall rounded cap with a decorated band exactly as on Assyrian and Babylonian stone reliefs (not a fez, not a felt hat), a clay tablet, a ziggurat at dusk behind him.
3, file name portraits_A23.png: a weaver from Sardinia in her 50s, around 800 BC, olive skin, dark hair with grey streaks under a striped wool headscarf, dark brown eyes, no freckles, a loom and round stone towers (nuraghi) behind her. She must look clearly different from the Cypriot potter.
4, file name portraits_M26.png: a Kurdish woman in her 40s in Kurdish folk dress: a tall round hat wrapped with colourful fringed scarves, a long layered dress, no coins anywhere, the mountains of Kurdistan behind her.
5, file name portraits_M5.png: a Bahraini woman in her 40s, black abaya with gold-embroidered cuffs, a loosely draped black shayla showing her hairline, reading glasses pushed up on her head, small pearl earrings, the Manama seafront at dusk behind her. She must look clearly different from the Alexandrian woman in the black melaya.
```

## 3. Result (2026-12-19) and the throne redo

All five sheets and five portraits came back clean on magenta. `build_assets.py --theme phoenicia` cuts them into
`assets-phoenicia/` (pieces in six colours, robber pair, cards with transparent corners, crests tinted per House
plus grey masters, throne). Checked: the recolourable parts are plain grey and tint cleanly, including purple and
black; the pennant flies left; the empty-hood robber matches the other exactly; the card order matches the build
script; the crests read at 28 px. Arwad's crest field is darkened to ochre in code, because the gold tower
disappeared on the yellow field.

The throne needs one redo: the sphinxes came out with young women's faces, a blunt fringed bob and a gold
headband, which reads as Cleopatra, not as the winged lions of the Ahiram throne. Paste in the same chat:

```
Redo image 5 only, file name phoenicia_throne.png, same style, same angle, same magenta background, same cushion and footstool. The two sides of the throne are winged sphinxes like the throne on King Ahiram's sarcophagus from Byblos and the Megiddo ivories: a powerful lion's body and lion's paws, large curved feathered wings sweeping back along the sides of the throne, and a stern, beardless male face. Each sphinx wears a plain striped royal headcloth that falls behind the ears onto the shoulders, or a tall Phoenician double crown. No fringe or bangs, no bob haircut, no headband, no jewellery, no make-up, nothing feminine or Egyptian-queen. The lion should dominate: the head small in proportion to the body. Carved cedar with ivory and gold inlay, palmette and rosette patterns rather than lotus flowers.
```

## 4. Robber redo (2026-12-19)

The first robber is drawn from 45 degrees above, like the pieces. The app's robber is drawn straight on (the live
one stands front-on, hands on hips), and after a steal it shows the thief's photo as a big round head on a
headless body (`robberTokenSVG` in `app.js`). Seen from above, the shoulders are foreshortened and a front-on face
looks stuck on. So: front view at eye level, and the second figure headless with the hood down. The body is kept neutral (long cloak, no bare
limbs, no beard) because any player's photo becomes its head, women's included. If ChatGPT keeps
drawing a head on the second one, use the first and cut the hood away in code, as was done for the live robber.

```
Redo image 2 only, file name phoenicia_robber.png, same painted style, same flat magenta background. The robber, twice, side by side, same size and pose, seen straight from the front at eye level, not from above: a sea raider of ancient Phoenicia standing square to the viewer, feet apart, wrapped in a long dark wool cloak with a red woven border that falls to the ankles and hides the body, so the figure could be a man or a woman: no bare arms or legs, no beard, no muscles showing. Wrapped leather boots, hands wrapped in dark cloth. A coil of rope over one shoulder, a sack of stolen goods in one hand, the other hand on the hip, a wide and solid silhouette. Left: the hood up, the face hidden in its shadow, only two small glowing eyes. Right: exactly the same figure, pose and clothes, but the hood is pushed back and lies folded around the shoulders like a collar, and there is no head and no neck: the figure ends flat at the collar with nothing above it. No weapons, no ground, no shadow.
```

Result: both redos came back usable on the first try. The throne's sphinxes now have stern male faces under striped
headcloths, gold wings, rosettes and palmettes. The robber is front-on in a long cloak, and the second figure ends at
a folded hood with no head; tested with women's and men's portraits as the head (`screens/10b-robber-faces.jpg`).

## 5. Game-screen icons, painted (2026-12-19)

Karim's verdict on the code-drawn HUD (board 13): the flat glyphs look weak next to the painted art. Fine as they
are: the menu arrow, the cards fan, the confetti star, the resource card back. Weak: the dice, roll, end turn, the
hammer, the crown; so-so: close, confirm, trade, give/get. The split from here: ChatGPT paints the glyphs, code
keeps the navy disc with the gold rim (identical on every button, exact to size) and drops each glyph into it.
The six dice faces are painted too: today's dice are worn carved bone, ours were flat clip-art.

Two images, one paste, same chat. Save in Drive `02 Projects/catan/rebrand-art/mena/` under the names given.

```
I'm making the game-screen icons for a board game set in ancient Phoenicia, around 800 BC. Two images, in the same painted realistic style as a richly illustrated board game, soft light from the upper left, each on a flat pure magenta (#FF00FF) background with nothing else on it: no ground, no shadows on the background, no text, no letters, no numbers (the dice show dots only). Every object is drawn with bold, chunky shapes and strong contrast, because it will be shown only 40 to 60 pixels wide on a phone. Make image 1 now, then stop. When I say "next", make image 2. Name each file as I say.

IMAGE 1, file name phoenicia_dice.png: six die faces in a 3 by 2 grid, all the same size, each seen straight from above with no tilt and no perspective, a square face with softly rounded corners. The material is old ivory or bone, warm cream with faint wear, tiny scratches and slightly darker edges. The dots are drilled deep into the bone and inlaid with dark blue lapis lazuli, all the same size. Use the standard dot patterns: top row, left to right, one dot in the centre; two dots on one diagonal; three dots on one diagonal. Bottom row: four dots in the four corners; four corners plus one in the centre; two columns of three. Count the dots carefully. Leave clear magenta space between the faces.

IMAGE 2, file name phoenicia_icons.png: eight separate icons in a 4 by 2 grid, each centred in its own cell with clear magenta space around it, nothing touching. Top row, left to right: (1) two dice made of the same ivory with lapis dots, tumbling in mid-air at different angles; (2) one of those dice sitting still, with a thick curved arrow in glossy red enamel with a thin gold edge sweeping past it from left to right, as if passing the turn on; (3) a stonemason's hammer with a heavy bronze head and a short cedar-wood handle, resting diagonally on a small block of cut sandstone; (4) a gold royal crown of the ancient Near East, seen from the front: a solid gold band with five tall pointed spikes, a pearl on the tip of each spike, the band set with red carnelian and blue lapis stones. Bottom row: (5) a thick X made of glossy red enamel with a thin gold edge; (6) a thick tick mark made of glossy green enamel with a thin gold edge; (7) a thick arrow pointing straight up, glossy red enamel with a thin gold edge; (8) the same arrow pointing straight down in glossy green enamel with a thin gold edge.
```

What happens next: the build script cuts both sheets, keys out the magenta, checks the dice dot counts, sizes each
glyph into the navy and gold button (roll, end turn, build, close, confirm, decline), makes the trade button from
the two arrows, and writes `dice-1..6`, `crown`, `trade/arrow-give` and `trade/arrow-get` under the same names.

Result (2026-12-19): both sheets came back clean on magenta, every dice face with the right dot count, nothing
touching. `mk_hud2.py <assets-phoenicia> <hud> <dir with the two sheets>` cuts them: dice-1..6 (144 px), roll,
end turn, build, close, decline, confirm and trade set into the code disc (trade = the two arrows tucked together),
the crown at its own shape, and the give/get arrows. Canvas board 13 updated.
