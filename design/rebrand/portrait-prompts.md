# Portrait prompts (2026-12-18)

24 candidate portraits for Phoenicia, to pick from: 12 ancient (the Phoenician world, two per House, one
woman and one man each) and 12 modern (the Arab world today, game-night clothes). Six ChatGPT sheets of four,
all in one ChatGPT chat so the style holds. Save the sheets to Drive `02 Projects/catan/rebrand-art/portraits/`
as `ancient-1.png` … `ancient-3.png`, `modern-1.png` … `modern-3.png`.

Why these rules:
- No player colour in the clothes: the player colour moves to the ring and House crest around the face, so
  any portrait can sit in any seat (the current set wears red/blue/green/yellow scarves, which forces a match).
- Magenta background and a 2x2 layout: `build_assets.py` already cuts that layout (`key_magenta`, 2x2 boxes).
- Half the cast are women, ages 20s to 70s, head coverings on some and not others, skin tones from light olive
  to deep brown, places from the Gulf to North Africa.

## Single prompt (paste once, then type "next" five times)

One image of 24 would make each face about 250 px and ChatGPT mixes up the details, so this keeps four per
image but needs only one paste. The six per-sheet prompts below say the same thing.

```
I need 24 painted portraits for a board game, made as six separate images of four people each. One image per sheet, never combine sheets. Make Sheet 1 now, then stop. Each time I say "next", make the following sheet.

Every image:
- Square. Four circular portrait medallions in a 2x2 grid on a flat pure magenta (#FF00FF) background. The circles are the same size and don't touch. No frames, rings, borders, text or labels.
- Realistic oil painting with rich detail and warm golden-hour light, like premium board-game art. The same painting style in all six images.
- Head and shoulders, face centred and filling about half the circle, looking at the viewer with a warm, confident expression. Natural, realistic faces, no caricature or exaggerated features. A softly blurred background scene inside each circle.
- Clothes in natural tones (linen, cream, sand, brown, charcoal, black) with small gold details. No large areas of bright red, blue, green or yellow.

Sheets 1 to 3 are ANCIENT: the Phoenician world around 800 BC, the seafaring traders of the eastern Mediterranean, the Gulf and North Africa. Linen tunics, wrapped wool cloaks, gold earrings, bead necklaces. They must not look Greek or Roman.

Sheets 4 to 6 are MODERN: present-day people from the Arab world, in everyday clothes they'd wear to a game night with friends. Traditional dress only where stated. No stereotypes, no costume look.

SHEET 1 (ancient)
- Top left: a woman in her 30s, a pearl diver from the Gulf island of Tylos (ancient Bahrain). Sun-browned skin, hair wrapped in a plain cloth, pearl earrings, calm shallow sea behind her.
- Top right: a man in his 60s, a pearl and date merchant from Tylos. Deep brown skin, short white beard, cream wrap, date palms and sea behind him.
- Bottom left: a woman in her 40s, master of the purple-dye works of Tyre. Olive skin, dark hair held back by a thin gold band, a small murex-shell pendant, dye vats softly blurred behind her.
- Bottom right: a man in his 20s, a young sailor from Tyre. Olive skin, short dark beard, pointed felt cap, coiled rope over one shoulder, ships' masts behind him.

SHEET 2 (ancient)
- Top left: a woman in her 20s, a glassmaker of Sidon. Light olive skin, hair tied up in a headscarf, holding a small clear glass flask near her face, warm furnace glow behind her.
- Top right: a man in his 50s, the harbour master of Sidon, born in Egypt. Brown skin, greying beard, wool cloak with a bronze clasp, harbour wall and boats behind him.
- Bottom left: a woman in her 60s, a scribe of Byblos. Grey hair under a light shawl, kind eyes, a papyrus scroll, a stone temple behind her.
- Bottom right: a man in his 30s, a cedar shipwright of Byblos. Tanned skin, full dark beard, sawdust on his tunic, cedar-covered hills behind him.

SHEET 3 (ancient)
- Top left: a woman in her 40s, a ship captain from the island fortress of Arwad. Weathered sun-tanned face, long dark braid, wind in her hair, island walls and sea behind her.
- Top right: a man in his 70s, a navigator of Arwad who steers by the stars. White beard, deep lines around his eyes, a dusk sky with the first stars behind him.
- Bottom left: a woman in her 30s, the founder-queen of Carthage, in the spirit of the legendary Elissa. Olive skin, dark hair under a fine veil with a slim gold diadem, calm authority, a new city on a hill behind her.
- Bottom right: a man in his 30s, an Amazigh (Berber) trader from the North African coast near Carthage. Light brown skin, short curly beard, hooded wool cloak, olive groves and sea behind him.

SHEET 4 (modern)
- Top left: a woman in her 30s from Beirut. Curly dark hair, denim jacket over a white T-shirt, a rooftop at dusk with the sea behind her.
- Top right: a man in his 30s from Byblos, Lebanon. Stubble, linen shirt with rolled sleeves, the old harbour behind him.
- Bottom left: a woman in her 20s from Cairo. Beige hijab, light cardigan, cafe lanterns softly blurred behind her.
- Bottom right: a man in his 50s from Cairo. Moustache, glasses, open-collar shirt, a backgammon board on the cafe table behind him.

SHEET 5 (modern)
- Top left: a woman in her 40s from the Gulf. Black abaya and a loosely worn black shayla, small gold earrings, a modern waterfront at dusk behind her.
- Top right: a man in his 20s from the Gulf. White thobe and white ghutra, a seafront promenade at night behind him.
- Bottom left: a woman in her 60s, a Moroccan grandmother. Cream headscarf, warm wide smile, a riad courtyard with a fountain behind her.
- Bottom right: a man in his 40s from Sudan. Dark brown skin, white jalabiya, the Nile at sunset behind him.

SHEET 6 (modern)
- Top left: a woman in her 50s, a Palestinian-Jordanian teacher from Amman. Short grey-streaked hair, charcoal cardigan, the hills of Amman at sunset behind her.
- Top right: a man in his 70s, a grandfather from Aleppo. Grey beard, flat cap, an old stone alley behind him.
- Bottom left: a woman in her 20s from Baghdad. Long dark hair, an oud resting on her shoulder, the Tigris riverfront at dusk behind her.
- Bottom right: a man in his 20s from Tunis. Curly hair, grey hoodie, a white-walled coastal village and the sea behind him.
```

## Ancient 1 (Tylos and Tyre)

```
Create a square image: four circular portrait medallions in a 2x2 grid on a flat pure magenta (#FF00FF) background. The circles are the same size and don't touch. No frames, rings, borders, text or labels.

Style: realistic oil painting with rich detail and warm golden-hour light, like premium board-game art. Head and shoulders, face centred and filling about half the circle, looking at the viewer with a warm, confident expression. Natural, realistic faces, no caricature or exaggerated features. A softly blurred background scene inside each circle.

Clothes in natural tones (linen, cream, sand, brown, charcoal, black) with small gold details. No large areas of bright red, blue, green or yellow.

Era: the Phoenician world around 800 BC, the seafaring traders of the eastern Mediterranean, the Gulf and North Africa. Linen tunics, wrapped wool cloaks, gold earrings, bead necklaces. They must not look Greek or Roman.

Top left: a woman in her 30s, a pearl diver from the Gulf island of Tylos (ancient Bahrain). Sun-browned skin, hair wrapped in a plain cloth, pearl earrings, calm shallow sea behind her.
Top right: a man in his 60s, a pearl and date merchant from Tylos. Deep brown skin, short white beard, cream wrap, date palms and sea behind him.
Bottom left: a woman in her 40s, master of the purple-dye works of Tyre. Olive skin, dark hair held back by a thin gold band, a small murex-shell pendant, dye vats softly blurred behind her.
Bottom right: a man in his 20s, a young sailor from Tyre. Olive skin, short dark beard, pointed felt cap, coiled rope over one shoulder, ships' masts behind him.
```

## Ancient 2 (Sidon and Byblos)

```
Same layout, style, clothing rules and era as the last image. Four new people:

Top left: a woman in her 20s, a glassmaker of Sidon. Light olive skin, hair tied up in a headscarf, holding a small clear glass flask near her face, warm furnace glow behind her.
Top right: a man in his 50s, the harbour master of Sidon, born in Egypt. Brown skin, greying beard, wool cloak with a bronze clasp, harbour wall and boats behind him.
Bottom left: a woman in her 60s, a scribe of Byblos. Grey hair under a light shawl, kind eyes, a papyrus scroll, a stone temple behind her.
Bottom right: a man in his 30s, a cedar shipwright of Byblos. Tanned skin, full dark beard, sawdust on his tunic, cedar-covered hills behind him.
```

## Ancient 3 (Arwad and Carthage)

```
Same layout, style, clothing rules and era as the last image. Four new people:

Top left: a woman in her 40s, a ship captain from the island fortress of Arwad. Weathered sun-tanned face, long dark braid, wind in her hair, island walls and sea behind her.
Top right: a man in his 70s, a navigator of Arwad who steers by the stars. White beard, deep lines around his eyes, a dusk sky with the first stars behind him.
Bottom left: a woman in her 30s, the founder-queen of Carthage, in the spirit of the legendary Elissa. Olive skin, dark hair under a fine veil with a slim gold diadem, calm authority, a new city on a hill behind her.
Bottom right: a man in his 30s, an Amazigh (Berber) trader from the North African coast near Carthage. Light brown skin, short curly beard, hooded wool cloak, olive groves and sea behind him.
```

## Modern 1 (Lebanon and Egypt)

```
Same layout, style and clothing rules as the last image, but now present-day people from the Arab world, in everyday clothes they'd wear to a game night with friends. Traditional dress only where I say so. Natural faces, no stereotypes, no costume look. Four new people:

Top left: a woman in her 30s from Beirut. Curly dark hair, denim jacket over a white T-shirt, a rooftop at dusk with the sea behind her.
Top right: a man in his 30s from Byblos, Lebanon. Stubble, linen shirt with rolled sleeves, the old harbour behind him.
Bottom left: a woman in her 20s from Cairo. Beige hijab, light cardigan, café lanterns softly blurred behind her.
Bottom right: a man in his 50s from Cairo. Moustache, glasses, open-collar shirt, a backgammon board on the café table behind him.
```

## Modern 2 (the Gulf, Morocco, Sudan)

```
Same layout, style and rules as the last image: present-day people from the Arab world, everyday clothes, natural faces, no costume look. Four new people:

Top left: a woman in her 40s from the Gulf. Black abaya and a loosely worn black shayla, small gold earrings, a modern waterfront at dusk behind her.
Top right: a man in his 20s from the Gulf. White thobe and white ghutra, a seafront promenade at night behind him.
Bottom left: a woman in her 60s, a Moroccan grandmother. Cream headscarf, warm wide smile, a riad courtyard with a fountain behind her.
Bottom right: a man in his 40s from Sudan. Dark brown skin, white jalabiya, the Nile at sunset behind him.
```

## Modern 3 (Jordan, Syria, Iraq, Tunisia)

```
Same layout, style and rules as the last image: present-day people from the Arab world, everyday clothes, natural faces, no costume look. Four new people:

Top left: a woman in her 50s, a Palestinian-Jordanian teacher from Amman. Short grey-streaked hair, charcoal cardigan, the hills of Amman at sunset behind her.
Top right: a man in his 70s, a grandfather from Aleppo. Grey beard, flat cap, an old stone alley behind him.
Bottom left: a woman in her 20s from Baghdad. Long dark hair, an oud resting on her shoulder, the Tigris riverfront at dusk behind her.
Bottom right: a man in his 20s from Tunis. Curly hair, grey hoodie, a white-walled coastal village and the sea behind him.
```

## Fixing one portrait

If one face comes out wrong (caricatured, wrong age, colourful clothes), keep the sheet and ask:

```
Redo only the [top left] portrait, keep the other three exactly as they are.
```

## Result (2026-12-19)

All six sheets came back usable; the Sheet 2 glassmaker was redone once (she came out a near-copy of the Sheet 1
pearl diver). Chat copies of the sheets are in `portraits/chat-copies/`; the 24 cut-outs (300 px, codes A1-A12
and M1-M12) are in `portraits/candidates/` and on the rebrand canvas board "Pick the portraits". Sheet 1 drew
the faces small, so its cut-outs are cropped tighter. The final set gets rebuilt from ChatGPT's original PNGs
(Drive `rebrand-art/portraits/`) once Karim picks.
