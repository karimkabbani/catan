# Portrait prompts (2026-12-18)

24 candidate portraits for Phoenicia, to pick from: 12 ancient (the Phoenician world, two per House, one
woman and one man each) and 12 modern (the Arab world today, game-night clothes). Six ChatGPT sheets of four,
all in one ChatGPT chat so the style holds. Save the sheets to Drive `02 Projects/catan/rebrand-art/portraits/`.
ChatGPT names its downloads `portraits_sheet_N.png` (N = sheet number, `portraits_sheet_2_v2.png` is the
redone Sheet 2), so keep those names. Folder id 1OiGloyuPhV6q0hqevWYUFa0E3DjlWYkC. Every new prompt states the
file name it wants ("name the file portraits_sheet_16.png"), so the download needs no renaming.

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

## Round 2: broader cast (2026-12-19)

Karim: the first 24 were well made but not diverse enough (one Gulf look, no Saudi, no tarbush, no folkloric
dress; the ancient set mostly Levantine). Round 2 adds 36: 12 ancient from the peoples Phoenicia traded with
(Saba, Kush, Egypt, Babylon, Cyprus, Aram, Libya, Tartessos, the Garamantes, Assyria, Sardinia, Qedarite Arabia)
and 24 modern, about half in traditional or folk dress named garment by garment, so ChatGPT doesn't blur one
country's dress into another's (Saudi, Emirati, Omani, Yemeni, Hadrami, Kuwaiti, Lebanese, Palestinian,
Damascene, Iraqi, Kurdish, Armenian-Lebanese, Jordanian, Upper Egyptian, Alexandrian, Sudanese, Nubian,
Moroccan, Amazigh, Algerian, Tuareg). Half women. Traditional dress keeps its real colours (a red tarbush);
the House ring still carries the player colour. Paste in the same ChatGPT chat as round 1, then "next" eight times.
Codes on the picking board: A13-A24 (sheets 7-9), M13-M36 (sheets 10-15).

```
Great work. Now nine more sheets, same rules as before: 2x2 circular medallions on flat pure magenta, the same painting style, faces filling about two-thirds of the circle, soft simple backgrounds, and everyone clearly different from all 24 people so far. One image per sheet. Make Sheet 7 now, then stop; each time I say "next", make the following sheet.

Changes for this round:
- Traditional and folk dress is welcome. It must be accurate to that exact place and worn naturally, the way a real person wears it at home, a wedding or a festival, never like a costume or a stereotype.
- Traditional dress keeps its true colours (a red tarbush, embroidered dresses), just not neon. Everything else stays in natural tones.
- Faces fully visible unless I say otherwise.

Sheets 7 to 9 are ANCIENT, around 800 BC: the peoples the Phoenicians traded with. They must not look Greek or Roman.

SHEET 7 (ancient)
- Top left: a woman in her 30s, an incense trader from the kingdom of Saba (ancient Yemen). Brown skin, dark hair under a light headcloth, gold earrings, a small bowl of frankincense, a stone city and desert hills behind her.
- Top right: a man in his 40s, a gold trader from the Nile kingdom of Kush (ancient Sudan). Very dark brown skin, shaved head, a broad gold collar, white linen, the Nile and the pyramids of Kush behind him.
- Bottom left: a woman in her 50s, an Egyptian healer. Kohl-lined eyes, black braided hair to the shoulders, a simple beaded collar, a temple with painted columns behind her.
- Bottom right: a man in his 70s, a Babylonian astronomer. Long white beard in tight curls, tall rounded cap, a clay tablet, a ziggurat at dusk behind him.

SHEET 8 (ancient)
- Top left: a woman in her 20s, a potter from Cyprus. Light olive skin, wavy brown hair pinned up, clay on her hands, painted jars on shelves behind her.
- Top right: a man in his 30s, a horse trader from Aramean Damascus. Thick curly black beard, wool headband, fringed wool shawl, horses and orchards behind him.
- Bottom left: a woman in her 70s, a Libyan tribal elder from the North African coast, an ancestor of the Amazigh. Deeply lined face, traditional chin tattoos, heavy silver jewellery, striped wool shawl, dry hills behind her.
- Bottom right: a man in his 20s, a silver miner from Tartessos in southern Spain. Fair skin, reddish-brown hair and beard, leather cap, a lump of silver ore, hills and a mine entrance behind him.

SHEET 9 (ancient)
- Top left: a woman in her 40s, an oasis trader of the Garamantes of the Sahara. Dark brown skin, dark headwrap, silver earrings, a palm oasis and red rock behind her.
- Top right: a man in his 60s, an Assyrian envoy. Square-cut black-and-grey beard in rows of curls, fringed shawl with bronze pins, a carved stone relief wall behind him.
- Bottom left: a woman in her 20s, a weaver from Sardinia. Freckles, light brown hair in long braids, wool shawl, round stone towers (nuraghi) behind her.
- Bottom right: a man in his 50s, a caravan chief of the Qedarite Arabs of northern Arabia. Sun-darkened skin, short greying beard, simple headcloth, a camel caravan and desert behind him.

Sheets 10 to 15 are MODERN, present day.

SHEET 10 (modern)
- Top left: a Saudi man in his 40s. Red-and-white checked shemagh with a black agal, white thobe, the Riyadh skyline at dusk behind him.
- Top right: a Saudi grandfather in his 70s. Brown bisht cloak with gold trim over a white thobe, red-and-white shemagh and black agal, the mud-brick old town of Diriyah behind him.
- Bottom left: a Saudi woman in her 20s from Jeddah. Black abaya worn open over modern clothes, a loose patterned headscarf, the coral-stone houses of Al-Balad behind her.
- Bottom right: an Emirati grandmother in her 70s. Black shayla and the traditional gold-coloured burqa face mask (battoulah) over her brows and nose, kind eyes, a courtyard with a palm tree behind her.

SHEET 11 (modern)
- Top left: an Omani man in his 30s. Embroidered kumma cap, white dishdasha with a tassel at the neck, Muttrah harbour behind him.
- Top right: a Yemeni man in his 50s. Patterned wrapped turban, jacket over a white robe, the tower houses of old Sana'a behind him.
- Bottom left: a woman in her 40s from Hadramawt, Yemen. The tall pointed straw madhalla hat over a black headscarf, face uncovered, the mud-brick towers of Shibam behind her.
- Bottom right: a Kuwaiti woman in her 30s. Business blazer, loose cream headscarf, gold earrings, the Kuwait Towers behind her.

SHEET 12 (modern)
- Top left: a Lebanese villager in his 60s from Mount Lebanon. Red tarbush, white shirt, black embroidered vest, a stone village and terraced hills behind him.
- Top right: a Lebanese woman in her 20s in dabke costume. Embroidered dark velvet vest, a headband of small gold coins, a village festival with string lights behind her.
- Bottom left: a Palestinian grandmother in her 60s. Hand-embroidered tatreez thob, white head veil, olive trees behind her.
- Bottom right: a Damascene man in his 50s. Red tarbush, dark jacket, thick moustache, an old Damascus courtyard behind him.

SHEET 13 (modern)
- Top left: an Iraqi man in his 40s. Black-and-white yashmagh with a black agal, grey dishdasha, date palms along the Euphrates behind him.
- Top right: a Kurdish woman in her 40s. Kurdish folk dress: a long layered dress and a coin-trimmed headscarf, the mountains of Kurdistan behind her.
- Bottom left: an Armenian-Lebanese man in his 30s from Bourj Hammoud, Beirut. Thick dark eyebrows, rolled-up shirt sleeves, a jeweller's workshop behind him.
- Bottom right: a Jordanian woman in her 20s, a university student. Denim jacket, patterned headscarf, the Roman columns of Jerash behind her.

SHEET 14 (modern)
- Top left: an Upper Egyptian farmer in his 60s. Galabeya and white turban, sugar-cane fields behind him.
- Top right: an Alexandrian woman in her 30s. Classic black melaya wrap over a floral dress, gold bracelets, the Alexandria seafront behind her.
- Bottom left: a Sudanese woman in her 40s. A toob wrap in deep ochre and gold, a Khartoum market street behind her.
- Bottom right: a Nubian man in his 20s from Aswan. Dark skin, white galabeya, brightly painted Nubian houses behind him.

SHEET 15 (modern)
- Top left: a Moroccan grandfather in his 70s. Hooded striped wool djellaba, the Fes medina behind him.
- Top right: an Amazigh woman in her 60s from the Atlas mountains. Traditional chin tattoos, heavy silver and amber jewellery, striped wool shawl, an Atlas village behind her.
- Bottom left: an Algerian woman in her 20s in a karakou: embroidered velvet jacket with gold thread, the white city of Algiers behind her.
- Bottom right: a Tuareg man in his 30s from southern Algeria. Indigo tagelmust turban with the veil lowered so his face shows, Sahara dunes behind him.
```

## Round 2 result (2026-12-19)

All nine sheets came back usable with no redos, and the downloads were already named `portraits_sheet_7.png` …
`portraits_sheet_15.png`. All 15 originals are 1360 px, clean magenta, four 608 px circles each. Copies (webp)
are in `portraits/sheets/`, the 60 cut-outs (300 px) in `portraits/candidates/`; picking boards 5 (ancient) and
6 (modern, by region) on the rebrand canvas. Cut: the art mask is magenta-free pixels, each circle cropped to
96% (Sheet 1 drew small faces, so its four are cropped to 74%, centred a little high).

Sheet to code: sheets 1-3 → A1-A12, 4-6 → M1-M12, 7-9 → A13-A24, 10-15 → M13-M36, each sheet top left, top
right, bottom left, bottom right.

To look at twice: A4 has a painted eye on the ship behind him (the motif Karim turned down for the icon); A16's
cap reads a little like a modern felt hat; A17 and A23 (Cypriot potter, Sardinian weaver) look alike; M22 and
M26 (dabke dancer, Kurdish woman) both wear gold coins; M5 and M30 are both smiling women in black headscarves;
M36's indigo tagelmust is close to the blue player colour. Each can be fixed with the one-portrait redo line above.

## Redos (2026-12-19)

A4, A16, A23, M26 and M5 came back as single 1200 px medallions (`portraits_A4.png` …), each fixing its flag:
A4's ship has a plain bow, A16 wears a banded Babylonian cap, A23 is an older Sardinian weaver with grey-streaked
hair (no longer close to A17), M26 wears the Kurdish kofi with fringed scarves and no coins, M5 is a Bahraini woman
in a black shayla with pearl earrings and the Manama seafront (no longer close to M30). They replace the old
cut-outs in `portraits/candidates/`; originals as `portraits/sheets/redo-<code>.webp`. M36 stays as it is.
