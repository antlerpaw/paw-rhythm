# Paw Rhythm mechanics

Paw Rhythm is a separate game. Mechanics numbers and screen layout
structure were studied from the osu! wiki and the ppy/osu FOSS project
(MIT licence, studied 2026-12-26). All code, names, artwork, music and
hitsounds here are original. No osu! branding, assets, beatmaps, skins or
music are copied or redistributed. Imported beatmaps and skins are user
files played locally, never uploaded, scraped or bypassing any login.

Sources:
- ppy/osu source (MIT): https://github.com/ppy/osu
- Judgement: https://osu.ppy.sh/wiki/en/Gameplay/Judgement
- Catch mode: https://osu.ppy.sh/wiki/en/Game_mode/osu!catch
- Mania judgement: https://osu.ppy.sh/wiki/en/Gameplay/Judgement/osu%21mania
- File formats: https://osu.ppy.sh/wiki/en/Client/File_formats

## Full flow

Startup animation with expanding paw ring, title rise and loading bar,
then main menu with round logo button, music visualizer, now playing line
and Play, Edit, Settings and Import items, then song select, gameplay,
pause, results, and back to song select or main menu. Browsers block audio
before a user gesture, so music starts on the first tap or key press. That
is why no music plays on a cold page load.

## Music and hitsounds

- Main menu and song select preview: imported beatmap audio from the map
  preview point when a beatmap set was imported, otherwise original
  synthesized Paw Rhythm menu music per difficulty.
- Gameplay: imported audio in sync with the song clock, DT and HT change
  playback rate. Builtin maps play the original synthesized track.
- Hitsounds are original synthesized samples: normal, whistle, finish,
  clap, don, kat, fruit, droplet, banana, mania key, miss and combo break.
  Music and hitsounds can be toggled in Settings.

## Implemented numbers

| Mode | Mechanic | Paw Rhythm |
|---|---|---|
| Standard | Hit windows 300: 80-6*OD, 100: 140-8*OD, 50: 200-10*OD ms | same, notelock on earliest object |
| Standard | Approach preempt 1200+120*(5-AR) below AR5, 1200-150*(AR-5) above | same, approach ring 3x to 1x |
| Standard | Circle radius 54.4-4.48*CS, slider follow circle 2.4x | same |
| Standard | Slider curves B, C, P, L, arc length, ticks, repeats, spinner required spins | same formulas |
| Standard | ScoreV1, accuracy, grades, mods EZ NF HT HR DT HD | same stable set |
| Taiko | GREAT 50-3*OD, OK and MISS piecewise by OD | same, don and kat |
| Catch | Catcher base size 106.75, allowed catch range 0.8, scale 1-0.7*(CS-5)/5 | same catch width |
| Catch | Walk 0.5 px/ms, dash 1.0 px/ms, hyperdash when dash cannot reach | same speeds, hyperfruit marked |
| Catch | Fruit 300, large droplet 30 combo, small droplet 10, banana 1100 | same scores |
| Mania | PERFECT 16, GREAT 64-3*OD, GOOD 97-3*OD, OK 127-3*OD, MEH 151-3*OD, MISS 188-3*OD | same native windows |
| Mania | Convert windows PERFECT 16, GREAT 34 or 47, GOOD 67 or 77, OK 97, MEH 121, MISS 158 | same convert set |
| Mania | Hold judgement from head and tail error, body release caps at MEH | same tiers |
| Mania | Native key count from CS, column from x position | same, layouts 1K to 10K |
| All | .osu parsing, .osz and .osk local unzip, skin combo colours | same subset, local only |

## Beatmap browsing and local download

Listing structure studied from the ppy/osu beatmap listing flow:
search box, mode filter, status filter, sort, beatmapset cards with
cover, title, artist, mapper, difficulty stars, plays and favourites,
audio preview, then download into the local library. Original code
and names, no osu! assets stored in this repository.

Source choice, legal first: the official osu! API v2 beatmapset
search requires OAuth client credentials and official .osz downloads
require a logged in session. Paw Rhythm does not bypass a login,
does not scrape osu.ppy.sh pages and does not bulk download. Search
and download use the public osu.direct mirror API
(`https://osu.direct/api/search`, `https://osu.direct/api/d/{id}`),
which answers without a key and sends CORS headers. One debounced
request per user search, results cached in the page, amount capped
at 24, mode and status passed to the API, sort applied locally.
Cover and preview are hotlinked at runtime from the official public
CDN (`assets.ppy.sh`, `b.ppy.sh/preview`), never stored here.
Downloaded sets are unzipped in the browser and played locally,
nothing is uploaded and nothing is redistributed. Every card links
to the official beatmap page, and if the mirror is down the UI says
so and links to the official listing plus manual Import.

Verified 2026-12-26: searching Rockefeller Street returns ranked
Getter Jaani sets from the mirror, and the download endpoint answers
200 with the .osz for the top set.

## Honest gaps

| Gap | State |
|---|---|
| Online scores, pp, ScoreV2, star rating | not implemented, local scores only |
| Storyboard, background, video, skin images | not rendered, original stage only |
| Hitsound samples from skins | not loaded, original synthesized hitsounds only |
| Editor | placement, BPM timing, mode and .osu export only |
| Taiko | no drum rolls, swells or large notes |
| Catch | banana shower placement is deterministic approximation, fruit stacking on plate is simplified |
| Mania converts | column generation defaults to 4K from x position, not the full convert algorithm |
| HP passive drain | approximated rate by HP value |
| Music | builtin track is a simple original synth loop, imported audio is the real song |
| Beatmap browsing | mirror search and download, no official account features, no pp or online scores, genre and language filters not exposed by the mirror |
