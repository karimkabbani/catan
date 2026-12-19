# Phoenicia sounds and music (2026-12-19)

Every sound in `prototype/assets/audio/` comes from the original app and has to be replaced before a store release:
16 short effects that the game plays, 3 music tracks played as a looping playlist at 20% volume, and
`dice_roll.mp3`, which nothing plays (drop it). The new files keep the old names, so the theme can swap the folder.

## Tools

- **Effects: ElevenLabs Sound Effects.** Type a description, set the length, get a few takes. Good at physical
  sounds (dice on wood, coins, stone, a sheep).
- **Music: try ElevenLabs Music first** (one subscription for both), **Suno as the fallback** if the music doesn't
  sound right to you. Stable Audio (Stability AI) is a third option; it says it trained only on licensed music,
  which helps with the IP lawyer check. Avoid Udio: its terms reportedly changed after its 2025 deal with Universal Music.
- **Paid plan only**, and only files made while subscribed: free tiers generally don't allow use in a store app.
  Screenshot the plan's commercial-use terms the day you sign up, for the IP lawyer brief. (Prices, plan names and
  terms not verified here; check on the sites.)

## How we work

1. Generate 3 to 4 takes of each sound, listen, keep the best one, and save it under the file name in the table
   (any format the site gives). Drive folder: `02 Projects/catan/rebrand-art/sound/`.
2. Claude can't listen to audio, so your ear is the quality check. Claude does the technical side: trims silence,
   adds short fades, matches loudness (effects to today's level, about -21 LUFS; music evened out so the 20% volume
   still works), makes the music loop without a jump, converts to small mp3 files, checks lengths against the
   animations, and mocks the result in the app for you to try.
3. If a take is close but wrong (too long, too much echo), tell Claude what's wrong; a reworded prompt usually fixes
   it on the next try.

Rules for every effect prompt: no music, no voices (except the sheep), close-up and dry (no echo), so they sit under
voice chat and don't tire after 200 plays.

## Effects (16)

| File | When it plays | Length | Prompt |
|---|---|---|---|
| `button_up.mp3` | Any tap | 0.2 s | A single soft tap of a fingertip on a small polished wooden game piece, very short, close-up, dry, no echo |
| `button_down.mp3` | Buying a card | 0.3 s | One small bronze token set down firmly on a wooden table, a short clean clack, close-up, dry, no echo |
| `whoosh.mp3` | Cards flying across the table | 0.4 s | A quick soft whoosh of a linen sail flapping once in the wind, short, nothing after it |
| `dice_finished.mp3` | Dice roll | 1.0 s | Two small bone dice thrown onto a wooden table, a short tumble, then they settle, close-up, dry, no echo |
| `road.mp3` | Road built | 2.0 s | Three flat paving stones laid one after another onto packed earth, three quick stone thuds and a short scrape, outdoors, close-up |
| `village.mp3` | Settlement built | 1.8 s | Two quick taps of a mason's hammer on stone, then a small wooden door swings shut with a soft knock, outdoors, close-up |
| `city.mp3` | City built | 3.0 s | A heavy stone block lowered into a city wall with a deep thud, two taps of a mason's hammer, then one bronze bell rings once and fades out |
| `robber.mp3` | The Raider moves or steals | 1.2 s | A heavy wool cloak swishes past, then a small leather pouch of coins is snatched with a quick jingle, sly and fast, close-up, no voice |
| `trade.mp3` | Trade done, and the chime for a trade offer | 1.4 s | A few silver coins dropped into a leather pouch with a bright clink, then a small ship's bell rings once, short and clear |
| `knight.mp3` | Alert: 10 seconds left on your turn, or someone pokes you (not the Marine card, despite the file name) | 1.2 s | Round 2 prompt: attention alert, two quick strikes on a small bright bronze hand bell, ding ding, urgent but friendly, close-mic, dry |
| `res_brick.mp3` | Brick collected | 0.9 s | Two sun-dried mud bricks knocked together, a dry earthy clack with a little crumble, close-up |
| `res_lumber.mp3` | Wood collected | 0.5 s | A cedar log dropped onto a small pile of logs, one short hollow wooden thud, close-up |
| `res_wool.mp3` | Wool collected | 1.3 s | A single sheep bleats once, short and friendly, outdoors, no other animals |
| `res_grain.mp3` | Grain collected | 1.5 s | A handful of dry wheat grain poured into a woven reed basket, a soft rustle, close-up |
| `res_ore.mp3` | Ore collected | 0.7 s | A chunk of raw copper ore set down on stone, a short heavy mineral clink, close-up |
| `fanfare.mp3` | Victory | 3.0 s | A short triumphant royal flourish on two ancient bronze trumpets over a rolling frame drum, ending on one big drum hit, no voices |

If the fanfare sounds thin as an effect, make it with the music tool instead (same description, 5 seconds).

## Music (3 tracks)

All three: instrumental, no vocals, about 2 minutes, calm enough to talk over (the game has voice chat), no sudden
loud parts or big build-up, and it ends the way it started so it can loop. Authentic Levantine and Mediterranean
instruments; not "Arabian Nights", not snake-charmer, not an epic film trailer, no religious chant.

**`ingame_01.mp3`, the harbour:**
```
Instrumental, no vocals. Calm, warm background music for a board game set in an ancient Phoenician harbour city like Tyre or Byblos. A solo oud plays a gentle, unhurried melody in maqam Bayati, a ney flute answers it now and then, a soft frame drum keeps a slow pulse around 80 BPM, and a low string drone underneath. Sparse and quiet so people can talk over it. No sudden loud parts, no build-up, no ending flourish: it ends the way it began so it loops. Not Arabian Nights, not snake-charmer music, not an epic film score. 2 minutes.
```

**`ingame_02.mp3`, the market:**
```
Instrumental, no vocals. Light, friendly background music for a board game set in an ancient Phoenician market town. A qanun plays a lilting melody in maqam Nahawand, with an oud on the low notes and a riq (small tambourine) and darbuka playing a soft, steady rhythm around 95 BPM. Cheerful but relaxed and quiet, so people can talk over it. No sudden loud parts, no build-up, ends the way it began so it loops. Not Arabian Nights, not belly-dance music, not an epic film score. 2 minutes.
```

**`ingame_03.mp3`, at sea:**
```
Instrumental, no vocals. Slow, open background music for a board game about Phoenician merchant ships crossing the Mediterranean. A ney flute plays long, breathing phrases in maqam Kurd over a soft low oud and a deep frame drum that beats like slow oars, around 70 BPM, with a faint sound of waves far in the background. Calm and spacious, quiet enough to talk over. No sudden loud parts, no build-up, ends the way it began so it loops. Not Arabian Nights, not an epic film score. 2 minutes.
```

## Round 1, generated 2026-12-19

Made through the ElevenLabs connection in Claude Code (Creator plan): model `eleven_music_v2_5`, the three prompts
above (without the "2 minutes."), `duration_seconds` 120, instrumental, one take each. Cost 900 credits per track,
2,700 in total. The takes stay in Karim's ElevenLabs account (one flow, "ufr6Eo2iVapS0UhKN2Do").

Processed with `design/rebrand/sound/process_music.py` (fades, a gentle level ride capped at 3 dB, -18 LUFS, 128 kbps):

| Track | Raw take | After processing |
|---|---|---|
| ingame_01 harbour | -11.9 LUFS, gets 3-4 dB louder at 0:50, stops mid-phrase | -18.4 LUFS, step about 2 dB, 1 s fade in, 5 s fade out |
| ingame_02 market | -17.1 LUFS, steady, stops mid-phrase | -18.4 LUFS, 1 s fade in, 5 s fade out |
| ingame_03 at sea | -17.8 LUFS, 30 s drone intro then 6 dB louder when the flute enters, fades out by itself | -18.4 LUFS, step about 4 dB |

For comparison the current tracks are -14.3, -19.6 and -25.0 LUFS, so the volume jumps between songs today.
Karim approved all three on 2026-12-19. The processed files are in `design/rebrand/assets-phoenicia/audio/`.

## Round 2, a darker cinematic set (2026-12-19)

Karim's ask: something with the feel of a big fantasy TV score, "soothing, but also the drama and action", with a
Phoenician colour in the vocals, without copying anything. ElevenLabs refuses prompts that name an artist, show or
song (`bad_prompt`), and a style is not protected by copyright, only a melody is. So the prompts describe the musical
ingredients (solo cello, minor key, rolling ostinato, distant war drums, a wordless female voice) and swap the usual
Western colours for Levantine ones (qanun instead of hammered dulcimer, ney, darbuka, maqam). Never call the music
"Game of Thrones style" in the store listing or marketing.

Same model and settings as round 1, 900 credits each. Vocals are wordless (custom "lyrics" of vowels only), so there
are no words to get wrong in Arabic or anything else.

**`ingame_04.mp3`, The Houses (wordless female voice):**
```
Dark, majestic medieval-fantasy orchestral score with Levantine colour. A solo cello carries a brooding minor-key theme in maqam Nahawand over a rolling 6/8 ostinato of low strings, a qanun shimmers above it, and soft frame drums pulse like distant war drums, around 84 BPM. A wordless female voice in a Levantine style sings a few long, melismatic phrases in the middle, then drops out. Dramatic and tense but restrained and steady: medium-low energy throughout, no big crescendo, no trailer hits, no brass blasts, and it ends the way it began so it loops. Not Arabian Nights, not belly-dance music.
```
Lyrics: `[Intro] {cello and low strings, no vocals} [Instrumental] {qanun joins the cello theme} [Vocal] Aaah... aaah... Ooh... aaah... [Instrumental] {cello theme returns, no vocals} [Outro] {low strings, as at the start}` (one section per line).

**`ingame_05.mp3`, Dusk (low choir and female voice, the soothing one):**
```
Slow, melancholic cinematic piece with Levantine instruments. A ney flute plays a sad, noble melody in maqam Kurd over warm sustained low strings and a soft oud, with a deep frame drum on every other bar, around 66 BPM. A low wordless choir hums underneath, and a lone female voice answers the ney once or twice with a few soft, wordless phrases. Soothing and spacious, with a sense of old kingdoms and loss, but quiet enough to talk over. No crescendo, no ending flourish: it ends the way it began so it loops. Not Arabian Nights, not a religious chant.
```
Lyrics: `[Intro] {ney over low strings, no vocals} [Verse] {low choir humming} Mmm... mmm... [Vocal] Aaah... ooh... [Instrumental] {ney and oud, no vocals} [Vocal] Ooh... aaah... [Outro] {ney over low strings, as at the start}`.

**`ingame_06.mp3`, The fleet (instrumental, the action one):**
```
Driving, tense orchestral piece with Levantine percussion. Staccato low strings and cellos play a relentless minor-key ostinato in maqam Bayati, darbuka and frame drums keep a steady marching rhythm around 108 BPM, an oud doubles the ostinato, and short horn swells answer it from a distance. Feels like warships rowing out at dawn, but held at a steady medium energy so people can still talk: no big climax, no trailer hits, no sudden loud parts, and it ends the way it began so it loops. Instrumental, no vocals. Not Arabian Nights, not an epic trailer.
```

| Track | Raw take | After processing |
|---|---|---|
| ingame_04 The Houses | -11.8 LUFS, 3-4 dB louder from 0:40, 1 s silence at the start, fades out by itself | -18.4 LUFS, LRA 4.2 |
| ingame_05 Dusk | -17.0 LUFS, quiet first seconds, long natural fade-out | -18.4 LUFS, LRA 7.2 (the most dynamic) |
| ingame_06 The fleet | -14.7 LUFS, steady, hard start and stop | -18.4 LUFS, LRA 2.2, 1 s fade in, 5 s fade out |

Karim liked all three (2026-12-19): kept as candidates in `design/rebrand/assets-phoenicia/audio/`, use decided later.
Not checked by ear (Claude can't listen): whether the voice is really there and wordless, and whether anything sounds
too close to a known theme. Karim's call. Open question for later: a voice under voice chat competes with speech more
than instruments do, so if these are kept, think about vocals only in the lobby or victory screen, or one voiced track
in the in-game rotation.

## Effects, round 1 (2026-12-19)

All 16 prompts from the table above, `eleven_text_to_sound_v3`, prompt influence 0.5, the table's lengths (0.5 s
minimum), 4 takes each, plus a 5-second music-tool fanfare as a fifth option. About 180 credits in total.

Processed with `design/rebrand/sound/process_sfx.py`: silence trimmed, edges de-clicked, loudness matched to the file
each one replaces (loudest 400 ms, measured with silence padded around it) so the volumes in `app.js` still hold, a
look-ahead limiter taking off at most 6 dB, mono 96 kbps mp3. Sharp hits (some takes of the road, settlement, city,
Raider, brick and ore) still come out a few dB under today's heavily compressed files; the picker marks them "quieter".

Karim picks on the sound picker page, https://claude.ai/artifact/7xBvwDAqEvyf6nzFCSRktC (play today's sound and takes
A to D side by side, Keep or Redo plus a note). Picks save to the page's database, collection `picks`, one document per
effect: `{take: "A".."E" | "redo" | "", note, at}`. Claude reads them back, puts the kept takes in
`design/rebrand/assets-phoenicia/audio/` under the game's file names, and rewrites the prompts for any redo.

Round-1 result (picks read 2026-12-19): kept **Grain C** and **Wool C** (now in `assets-phoenicia/audio/` as
`res_grain.mp3` and `res_wool.mp3`); the other 14 marked redo with notes. The common thread: today's sounds are
richer, longer and more realistic; ours were too thin. Specific asks: a dashboard-button click for taps, a tap with a
coin for buying, a card flying for the whoosh, real dice on wood, a mini fanfare for the settlement, a big bell for the
city, a light villain laugh for the Raider, more and heavier coins for trades, an axe for lumber, a pickaxe ding for
ore, a royal fanfare for the win.

Correction: `knight.mp3` is not the Marine card. In `app.js` it is the alert for 10 seconds left on your turn and for
being poked. The effects table above now says so.

## Effects, round 2 (2026-12-19)

Spectrograms of today's sounds first (the dice has about 10 bounces that slow down, the road about 12 knocks, the
settlement is tonal brass, the city two bell strikes with a long ring, the robber opens with a laugh, the brick ends on
a metallic ching, the ore one sustained ring). The prompts describe those sound types in words; the original audio is
never sent to ElevenLabs. Prompt influence 0.6, 4 takes each, about 270 credits.

| Effect | Length | Prompt |
|---|---|---|
| button_up (tap) | 0.5 s, cut to 0.3 | Crisp, satisfying UI button click, like pressing a small button on a dashboard, one clean tick, very short, close-mic, dry |
| button_down (buy) | 0.5 s, cut to 0.4 | Satisfying purchase confirm click, a crisp UI button press with a tiny bright coin clink, short and positive, close-mic, dry |
| whoosh | 0.5 s | A single playing card flicked fast through the air, quick crisp paper swish, close-mic, dry |
| dice_finished | 1.0 s | Two wooden dice rolled across a wooden board game table, realistic, a quick clatter of many small bounces that slow down and settle, rich woody clicks, close-mic |
| road | 2.7 s | Quick burst of building work: a wooden mallet knocking stakes and planks into place, a lively rhythm of about a dozen rich woody knocks, close-mic |
| village (settlement) | 1.8 s | Short bright brass horn flourish, a little celebration: three quick rising notes then one held note, cheerful, no drums |
| city | 3.0 s | Large bronze tower bell struck twice, deep majestic ring with a long resonant decay, the second strike fuller, grand |
| robber (Raider) | 1.2 s | Sly mischievous thief chuckle, a short playful villain laugh, heh heh heh, cheeky and light-hearted, not scary, close-mic, dry |
| trade | 1.4 s | A big handful of heavy gold coins poured onto a pile of coins, many rich weighty metallic clinks, close-mic |
| knight (alert) | 1.2 s | Attention alert: two quick strikes on a small bright bronze hand bell, ding ding, urgent but friendly, close-mic, dry |
| res_brick | 1.0 s | Fired clay bricks stacked onto a pile, two or three hard ceramic knocks with a bright ringing clink, almost metallic, close-mic |
| res_lumber | 0.5 s | A single sharp axe chop into a dry wooden log, crisp woody thwack, close-mic, dry |
| res_ore | 0.8 s | A steel pickaxe striking hard rock, a bright metallic ding that rings out briefly, mining, close-mic, dry |
| fanfare (win) | 3.0 s | Royal victory fanfare, regal brass trumpets and timpani, a rising heraldic call ending on a big held triumphant chord, crowning a king |

Music-tool takes (`eleven_music_v2_5`) as extra options, since brass reads better as music than as an effect:

- Settlement, takes E and F (3 s): "A very short, bright celebratory brass jingle: a small horn plays three quick rising
  notes and one held note, cheerful and proud, ancient Mediterranean flavour, no drums, no vocals."
- Win, takes E, F and G (5 s): "A short royal victory fanfare for a coronation: regal brass trumpets in unison play a
  rising heraldic call over rolling timpani and a frame drum, swelling into a big triumphant held chord with a cymbal
  crash. Majestic, celebratory, ancient Mediterranean colour. Instrumental, no vocals."

Same processing as round 1. Almost every take now matches today's level; still quieter by 5 to 11 dB: brick A, B, D and
road A, C, D (sharp hits the limiter can't lift further without audible squashing).

Same picker page, version 2. Picks save to collection `picks2`, same document shape as round 1. Grain and Wool show
their round-1 keeper already marked; every other row shows Karim's round-1 note above the new takes.

Round-2 result (picks2, 2026-12-19): kept **Tap D**, **Lumber D** and **Ore C** (now `button_up.mp3`,
`res_lumber.mp3`, `res_ore.mp3`). Eleven still open, with notes: buy too futuristic (should be the tap, deeper and
bigger); whoosh longer with more fade in and out; dice longer (drop, roll, settle); road should be a horse and cart on a
road; settlement like a rooster crow done as a fanfare, less celebratory (liked F); city two loud dings, not deep and far
away; robber sneakier and a bit longer; trade "higher and fuller"; nudge (the alert) "come on, let's play" in a
Phoenician way; brick two or three bricks in a row; win: liked A, B, C and G, wants a slight drum roll before it.

## Effects, round 3 (2026-12-19)

Measured today's sounds against the round-2 takes first (spectral centroid, the 15% and 85% energy points, onset count,
decay). What the numbers said:

| Sound | Today | Round 2 | What changed in the prompt |
|---|---|---|---|
| Trade | centre 4.9 kHz, energy from 1.4 kHz | centre 11 kHz, 99% above 4 kHz | Ours were too high and thin, not too low. Prompt asks for a full, chunky mid-range jingle, not tinkly. Round 3: centre 4.9 to 6.8 kHz, energy from 0.8 to 1.1 kHz |
| City | centre 0.96 kHz | 0.65 to 0.77 kHz | Brighter, closer, two strikes, no reverb. Round 3 overshot to about 4.3 kHz, so they may sound small |
| Road | 17 onsets | 3 to 5 | Horse and cart, hooves, wheels, footsteps. Round 3: 7 to 14 onsets |
| Brick | 5 onsets, centre 3 kHz | 1 onset, 1 kHz | Three bricks; extra takes E to H use a steel trowel for the bright ring (G is closest: 3 onsets, 3.7 kHz) |
| Dice | 8 onsets in 0.9 s | 3 to 4 in 0.5 s | Longer roll, capped at 1.6 s (the dice stay on screen 1.3 s before resource cards fly). Takes E to H, 6 to 9 onsets |
| Buy | broadband click, 0.1 s | narrow tonal blips (the "futuristic" feel) | A chunky physical button, no beep. Round 3 is broadband with some low body |
| Settlement | narrow band 1.4 to 1.6 kHz, 12 onsets: a solo high trumpet with fast notes | broad, lower | Solo trumpet, rooster-crow shape. Sound-effect takes A and B now sit in today's band |

Prompts (sound effects at prompt influence 0.6):

| Effect | Length | Prompt |
|---|---|---|
| button_down (buy) | 0.5 s, cut to 0.45 | A chunky physical push button pressed down firmly on a wooden game console: one solid, satisfying mechanical clack with a little low thump of body, slightly deeper and bigger than a light tap. Natural and acoustic, no beep, no electronic tone, no synth. Close-mic, dry. |
| whoosh | 0.8 s | A playing card swept fast past the ear: a smooth airy whoosh that swells in softly, peaks, and fades away, with a light papery flutter. Bright and breathy, no low rumble, close-mic, dry. |
| dice_finished (E-H) | 2.0 s, cut to 1.6 | Two wooden dice thrown onto a long wooden table: they land with a clack, tumble and roll for about a second in a fast rattle of many small clicks, bounce a few more times, slow down and settle with a final wobble. Realistic, crisp, close-mic, dry. |
| road | 2.8 s | A small horse-drawn wooden cart rolling along a stone road at a walk: steady clip-clop of hooves, wooden wheels rumbling and creaking over the stones, a few footsteps of people walking beside it. Busy, lively and rich, close and present, daytime outdoors, no music. |
| village (A, B) | 1.8 s | A single bright trumpet plays a short playful herald call shaped like a rooster's crow: a quick ornamented run of fast notes rising up, then one long high held note. Solo trumpet, cheeky and proud, not a big celebration, no drums, no other instruments. |
| city (A-D) | 3.0 s | A medium bronze bell struck twice right next to the listener: ding, dong, two loud clear strikes, the second a little lower, each with a bright ringing tone that rings out and fades. Close, present and bright, no reverb, not distant, not deep or muffled. |
| city (E, F) | 3.0 s | A large brass ship's bell struck twice close by: ding, dong, two loud, clear, full-bodied strikes with a warm mid tone and a bright edge, each ringing out for a second. Present and close, not tiny, not tinny, not distant, no reverb. |
| robber | 2.0 s | A sly thief sneaking: two soft tiptoe steps, then a quiet mischievous snicker under his breath, hehehe, slick and pleased with himself, sneaky and playful, light-hearted, not scary, not evil. Close-mic, dry. |
| trade | 1.6 s | A heavy leather purse of gold coins tipped out onto a wooden table: a full, chunky jingle of many coins spilling together, rich mid-range metallic clatter with a bright shimmer on top, coins sliding and settling for a moment after. Weighty and full, not tinkly, close-mic, dry. |
| knight / nudge (A, B) | 1.2 s | Two short, friendly blasts on a seashell horn, a conch trumpet blown by a sailor: hoo-hoot, a little impatient, like calling someone back to the table. Warm, breathy, clear, close-mic, dry, no reverb. |
| knight / nudge (C, D) | 1.2 s | Impatient fingers drumming on a small frame drum with jingles, a Middle Eastern riq: tap tap tap, jingle, a quick playful come-on rhythm. Close-mic, dry. |
| knight / nudge (E, F) | 1.2 s | Three quick friendly knocks of knuckles on a wooden ship's door, knock knock knock, a playful come-on, are you there. Close-mic, dry. |
| res_brick (A-D) | 1.3 s | Three fired clay bricks set down one after another onto a stack: clack, clack, clack, hard bright ceramic knocks with a ringing clink on each, quick and even. Close-mic, dry. |
| res_brick (E-H) | 1.4 s | A bricklayer sets three bricks in quick succession, tapping each into place with a steel trowel: tok-tink, tok-tink, tok-tink, a hard clay knock with a bright metallic trowel ring each time. Close-mic, dry. |
| fanfare (A-D) | 3.5 s | A short, light snare drum roll builds for half a second, then regal brass trumpets ring out a rising royal fanfare over timpani, ending on a big held triumphant chord. Crowning a king, majestic and celebratory. |

Music tool (`eleven_music_v2_5`, instrumental):

- Settlement C, D, E (3 s): "A tiny solo trumpet call, about two seconds, shaped like a rooster's crow: a short pickup,
  a quick ornamented run of fast notes that rises, then one long bright high note held to the end. Playful and proud, a
  herald announcing a new village, ancient Mediterranean colour. Solo trumpet only, no drums, no other instruments, no vocals."
- Win E, F (asked 5 s, came back 9 s with a lead-in; E cut to start at 3.55 s because its lead-in was 3 s of near-silent
  ticks; F keeps its 1 s snare roll): "A short royal victory fanfare: it opens with a brief, light snare drum roll, then
  regal brass trumpets in unison play a rising heraldic call over rolling timpani, swelling into a big triumphant held
  chord with a cymbal crash. Majestic, celebratory, ancient Mediterranean colour. Instrumental, no vocals."

Nudge, voice takes G to J: "Yalla, yalla!" (Arabic for "come on") in Levantine Arabic, `eleven_v4`, text
`[playfully, impatient] يلا يلا!`, library voices Micho (male, Beirut; G, H) and Mimi (female, Beirut; I, J). A voice
line suits a Lebanese table; for a wider audience the conch horn is the neutral Phoenician choice (murex and conch
shells are the House of Tyre's emblem).

Not shown on the page: brick B, C, F (one knock only) and dice A to D (no longer than today's). The page also shows the
round-2 favourites for the win (2A, 2B, 2C, 2G) and the settlement (2F) to compare. About 360 credits for round 3.

Picks save to collection `picks3`, same document shape.

Round-3 result (picks3, 2026-12-19): kept **Buy D, Whoosh C, Dice H, Road D, Settlement A, Raider C, Trade C**
(saved under the game's file names) and **Nudge E** (the knock) and **Brick E** (trowel). Brick E measured 8 dB and Nudge E
3 dB under today's level: more limiting can't fix that (the energy is in 1 to 2 ms clicks), so the levelled versions
(E2) use a compressor before the usual processing (brick: `acompressor` threshold 0.03, ratio 6, attack 0.05 ms,
release 40 ms; nudge: same with a 90 Hz high-pass first so room rumble isn't raised). Both now within 1 dB of today's,
same three knocks. Karim confirms E or E2 on the page; `assets-phoenicia/audio/` holds his exact E picks until then.
`process_sfx.py` now takes `PHX_MAX_GR` and `PHX_RELEASE` from the environment for such cases.

Still open: city ("a big doom doom, loud, not rushed; these don't work") and win ("an iconic drum roll, then the big
fanfare, majestic and royal, announcing the throne").

## Effects, round 4 (2026-12-19)

Today's city: two equal strikes 0.95 s apart with a loud sustained hum (only 8 dB under the strike), centre about
1 kHz. Four new two-strike prompts all came back as one strike, so the takes are built (`sound/compose.py bell`): one
strike repeated 1.0 s later at 95%, 3.3 s, faded. Strikes from: "A huge bronze city bell in a tower struck twice, slow
and heavy: DOONG ... DOONG, the second strike a full second after the first. Deep, loud and powerful, recorded up close,
with a strong sustained hum that rings on between and after the strikes. Majestic, solid, not distant, not tinny, no
echo." (takes B and C of that prompt give city A and B) and "One strike of a huge bronze tower bell, recorded up close: a
deep, loud, powerful DOONG with a strong sustained hum that rings out for two seconds. Majestic, solid, not distant,
not tinny, no echo." (city C and D). Centres 0.8 to 1.2 kHz, today's is 0.96.

Win:
- A to C: drum roll ("A crisp snare drum roll that builds from soft to loud over one and a half seconds, a classic drum
  roll before a big announcement, stopping right before the hit, no cymbal, close-mic, dry.", take A, first 1.45 s, 5 dB
  under the fanfare) in front of round-2 effects A, B, C, which Karim liked (`sound/compose.py roll`). About 4.2 s.
- D, E: "An iconic snare drum roll builds for a second, then a big royal brass fanfare bursts out over timpani and
  cymbals while a crowd cheers, ending on a huge triumphant held chord. Majestic, royal, victorious, announcing a
  champion." (4.5 s).
- F to I, music tool, asked 6 s, came back 8 to 10 s: "A royal victory fanfare for the winner of a game: it opens with
  an iconic snare drum roll that builds for about one second, then a big orchestral fanfare bursts in: regal trumpets
  and horns play a bold, triumphant heraldic melody over timpani and crashing cymbals, ending on a huge held major
  chord. Majestic, royal, celebratory and victorious, like crowning a champion. Ancient Mediterranean colour.
  Instrumental, no vocals." Tails faded where they fall 32 dB under the peak: 4.9 to 9.2 s. The win sound also plays
  when the first player is chosen at the start, so a long one would need trimming or a shorter cut there.

About 230 credits. Picks save to collection `picks4`; the page lists the four open rows first.

Round-4 result (picks4, 2026-12-19): kept **Win I** (music tool, 9.2 s: a soft 3 s roll, then the fanfare) and the
levelled **Brick E2** and **Nudge E2**. All three saved under the game's file names. The win sound also plays when the
first player is chosen; at 9 s it will run on into the first turn, so that moment probably wants a short cut of the
same take (the fanfare burst only, about 3 s). Decide when the sounds are wired into the app.

City note: "they need to be a little bit higher, and maybe with some background wind indicating altitude... like wind,
not brown noises."

## Effects, round 5 (2026-12-19)

City only. The round-4 double strikes raised 3 semitones (E: 5) with `rubberband` so the timing stays the same, and a
wind bed underneath (`sound/bellwind.py`): "Steady high-altitude wind blowing past the top of a stone bell tower: airy
and breathy with a soft, high whistle, light and open, no low rumble, no storm, no birds, no other sounds." (4 s, three
takes; A and C used). The wind is high-passed at 350 Hz twice so it reads as air rather than rumble, starts 0.25 s
before the first strike and sits 18 dB under the bell (G: 12 dB, F: none). Centres now 1.0 to 1.45 kHz (today's 0.96).
About 20 credits. Picks save to collection `picks5`.

Round-5 result: **City C** kept (the bell from the single-strike prompt, raised 3 semitones, wind 18 dB under). All 16
original effects are now chosen and in `assets-phoenicia/audio/` under the game's file names.

## New sound: who goes first (2026-12-19)

Karim: the start-of-game moment should get its own sound, "more like a fanfare, music tool", instead of the victory
fanfare (which at 9 s would also run into the first turn). In `app.js` this is the `playSound('win', 0.7)` where the
seat spinner lands (`spinFirst`, around line 1390); wiring it means a new key, e.g. `first: 'assets/audio/first.mp3'`.

Music tool, instrumental, asked 4 s:
- A to C: "A short herald fanfare announcing who goes first in a game: two bright trumpets play a quick, bold call,
  answered by a short rising flourish, ending on a clear held note with a single timpani hit. Proud and upbeat, a
  beginning rather than a victory. Ancient Mediterranean colour. Brass and timpani only, no vocals."
- D to F: "A short ceremonial opening fanfare: a ram's horn and bright trumpets sound a call over a frame drum, like the
  opening of royal games, ending on an expectant held chord. Energetic and welcoming, a beginning rather than a
  victory. Ancient Mediterranean colour. Instrumental, no vocals."

Levelled to today's victory sound (A to C and F land about 3 dB under it), tails faded: 2.6 to 5.2 s. About 180
credits. On the picker page as "Goes first", picks in `picks5` (doc `first`).

Result: **Goes first D** kept (ram's horn and trumpets over a frame drum, 5.2 s), saved as `first.mp3`.

## Final effects (2026-12-19)

All in `design/rebrand/assets-phoenicia/audio/`, levelled to the file each replaces, mono 96 kbps.

| File | Plays when | Chosen | What it is |
|---|---|---|---|
| `button_up.mp3` | any button tap | round 2, D | dashboard button click |
| `button_down.mp3` | buying a card, card slots | round 3, D | chunky physical button |
| `whoosh.mp3` | cards stolen or lost | round 3, C | playing card swept past |
| `dice_finished.mp3` | dice roll | round 3, H | wooden dice land, roll and settle, 1.6 s |
| `road.mp3` | building a road | round 3, D | horse and cart on a stone road |
| `village.mp3` | building a settlement | round 3, A | solo trumpet, rooster-crow call |
| `city.mp3` | upgrading to a city | round 5, C | big bell struck twice a second apart, raised 3 semitones, tower wind |
| `robber.mp3` | moving the Raider | round 3, C | tiptoes and a sly snicker |
| `trade.mp3` | trades, offer and message chime | round 3, C | purse of coins tipped out |
| `knight.mp3` | 10 s left, or poked | round 3, E (levelled E2) | three knocks on a ship's door |
| `res_brick.mp3` | brick collected | round 3, E (levelled E2) | three bricks tapped in with a trowel |
| `res_lumber.mp3` | lumber collected | round 2, D | axe chop |
| `res_ore.mp3` | ore collected | round 2, C | pickaxe on rock with a ding |
| `res_grain.mp3` | grain collected | round 1, C | |
| `res_wool.mp3` | wool collected | round 1, C | |
| `fanfare.mp3` | someone wins | round 4, I | music tool: soft drum roll, royal fanfare, 9.2 s |
| `first.mp3` | the game picks who starts (new) | D | music tool: ram's horn and trumpets, 5.2 s |

Not yet in the app. Wiring them means copying these over `prototype/assets/audio/` (same names), adding a `first` key to
the `SFX` map and pointing the spinner's `playSound('win', 0.7)` at it. Total spent on effects across five rounds:
about 1,250 credits.

## Music picker (2026-12-19)

https://claude.ai/artifact/4Q4B57ExtK4o8kchzKtA6e: the six new tracks, each with a player and a choice of where it
plays (in the game, home and lobby screens, not used) plus a note; today's three tracks to compare. A "Game volume"
switch plays at 20% (the app's `musicEl.volume`) through a Web Audio gain so it also works on iPhone, and "Friends
talking" loops 30 s of table chatter (ElevenLabs sound effect, normalised to about -20 LUFS, roughly voice-chat level)
on top. Picks save to collection `music`, one document per track (`t1`..`t6`) plus `overall`:
`{role: "game" | "lobby" | "none" | "", note, at}`. Home and lobby music would be new: the app plays music only in a game.

Repetition matters more than it looks: a game runs 30 to 60 minutes and the playlist loops, so today's 6-minute loop
repeats 5 to 10 times. Each new track is 2 minutes, so every track added to the game list buys 2 minutes before a repeat.

## Parked (Karim: "not now", 2026-12-19)

- **Music ducking under voice chat:** when anyone talks (the speaking-glow loop already reads LiveKit audio levels
  8 times a second), fade the music from 20% to about 7% in 0.15 s, back over about 1.5 s. How consoles and Discord do it.
- **iPhone music volume:** the music is a plain `Audio` element with `volume = 0.2` (`prototype/app.js`, `ensureMusicEl`).
  iOS ignores page-set volume, so on iPhone it most likely plays at full level. Fix: route it through the game's
  AudioContext with a gain node, like the effects and voices. Not yet checked on a real phone.
- **Vocal tracks (04, 05):** lobby or victory screen rather than the in-game rotation, or one voiced track plus ducking.
