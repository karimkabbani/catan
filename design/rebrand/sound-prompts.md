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

## Parked (Karim: "not now", 2026-12-19)

- **Music ducking under voice chat:** when anyone talks (the speaking-glow loop already reads LiveKit audio levels
  8 times a second), fade the music from 20% to about 7% in 0.15 s, back over about 1.5 s. How consoles and Discord do it.
- **iPhone music volume:** the music is a plain `Audio` element with `volume = 0.2` (`prototype/app.js`, `ensureMusicEl`).
  iOS ignores page-set volume, so on iPhone it most likely plays at full level. Fix: route it through the game's
  AudioContext with a gain node, like the effects and voices. Not yet checked on a real phone.
- **Vocal tracks (04, 05):** lobby or victory screen rather than the in-game rotation, or one voiced track plus ducking.
