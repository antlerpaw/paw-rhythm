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
| Standard | Spinner max 477 RPM, direction reversal unwinds partial rotation, release stops reading, 100 per full spin and 1100 after clear | same signed rotation tracker, HUD shows RPM and CLEAR |
| Standard | ScoreV1, accuracy, grades, mods EZ NF HT DC HR DT NC HD FL SD PF SO RX AP AT FI AC MR RD HO MU BR ST SW SV FR BU GR DF TC WG DP RP MG CN SY BL SI | same stable set, FL blacks out the playfield outside a lit circle on the focus point at 1.12x, radius shrinks at 100x and 200x combo, resets on combo break and widens in breaks, NC is DT with pitch raised and never stacks with DT, HT or DC, DC is HT with pitch lowered at 0.75 speed and 0.30 score and never stacks with HT, DT or NC, SD fails on a miss or slider tick at 1.00x, tail miss never fails SD, PF is SS or quit at 1.00x and fails on any non-max judgement including slider head and tail and catch small droplet, EZ lives absorb, NF excludes SD and PF, PF replaces SD, SO auto spins Standard spinners at 287 RPM at 0.90x with cursor input ignored, RX auto clicks Standard objects on aim at 0.00x unranked, no hold for sliders, spinner held with SPM doubled, manual taps ignored, score stays 0, AP auto flies the Standard cursor at 0.00x unranked, arriving before the window opens, following the slider ball and circling the spinner at 477 RPM, aim ignored, click timing and slider hold still the player's, holding never clicks, AP excludes RX and SO, AT auto plays Standard at 0.00x unranked, cursor, on-time clicks, slider hold and 477 RPM spinner all the game, manual input ignored, perfect demo even on a coarse frame clock, AT excludes RX, AP and SO, FI is mania only at 1.00x, notes invisible for the top 35 percent of the fall then fading in to opaque at the judgement line, hold bodies fade along their length, missed notes stay visible, FI excludes HD and silvers S/SS only in mania, AC fails at 1.00x when 90 percent accuracy is unreachable with a perfect rest in all four modes, EZ lives absorb, NF wins over AC, AC replaces SD and PF, MR is mania only at 1.00x, columns flip left to right, odd centre column stays, holds flip whole, timing untouched, stacks with FI, HD and speed mods, RD is mania only at 1.00x, a seeded column permutation shuffles the whole chart, chords and holds move whole, timing untouched, fresh seed each play, never identity above 1K, stacks with MR, FI and speed mods, HO is mania only at 0.90x, every hold and converted slider hold becomes a tap at its head, column, head timing and count untouched, no tail release, unhit misses at the head OK edge, stacks with MR, RD, FI and speed mods, MU is 1.00x in all modes, music volume fades linearly with combo to silent at 100x, hitsounds stay full, combo break restores full music, BR is Standard only at 1.00x, the whole playfield turns one revolution per 10 seconds around the centre, cursor stays in screen space, taps and slider tracking inverse-rotate into playfield coordinates, chart timing and judgements untouched, ST is Standard only at 1.00x, once a slider head is hit losing tracking before the tail breaks combo at once and every remaining tick, repeat and the tail miss even after re-entering held, perfect tracking plays nomod, a missed head keeps the usual tail salvage, head part keeps the final judgement at least 50, SV is Score V2 at 1.00x in all modes, capped 1,000,000 before other mod multipliers, 700,000 combo portion earned per combo increment over the triangular max-combo sum so FC is exactly 700,000 and a break forfeits the high-combo tail, 300,000 accuracy portion as earned accuracy weight over judgeable objects ending at 300,000 times accuracy, flat ScoreV1 points pay nothing under SV, DT+SV SS is 1,120,000, RX/AP/AT+SV stays 0, FR is Standard only at 1.00x, every object in a combo appears when the first object of that combo appears (first hit time minus preempt), approach circles still arrive per object, appear times only move earlier, timing, positions and judgements untouched, BU is Standard only at 1.00x, every judged object leaves one bubble at its position, combo colour when hit and black when missed, rising and wobbling while it fades over 1200 ms, spinner from the centre, timing, score and judgements untouched, GR is Standard only at 1.00x here, objects appear at 0.25x circle size and grow linearly to full size at their hit time with no approach circles, judged radius is the drawn radius so early edge taps miss the still-small object, at or after hit time full radius like nomod, sliders grow to head time then track nomod, DF is Standard only at 1.00x here, objects appear at 4.00x circle size and deflate linearly to full size at their hit time with no approach circles, judged radius is the drawn radius so early far taps hit the still-large object, at or after hit time full radius like nomod, sliders deflate to head time then track nomod, DF excludes GR, TC is Standard only at 1.02x, hit circles and slider heads invisible with numbers, only approach circles show shrinking to exactly the judged radius at hit time, follow points hidden, slider bodies balls tails and spinners stay visible, judged radius timing and judgements nomod, TC excludes HD GR DF, WG is Standard only at 1.00x here, every circle and slider sways as one rigid body along its own seeded direction, 16 osu!pixels either way on a 360 ms period, same map wiggles the same way every play, drawn position is the judged position for taps and slider tracking, autopilot aims at the wiggling centre, spinners stay centred, timing radius and judgements nomod, WG excludes AT, DP is Standard only at 1.00x here, objects are drawn at 0.35x circle size and 0.25 alpha at appear and scale and fade linearly to full at hit time beside the approach circle, judged radius stays nomod full size unlike GR and DF, sliders gain depth to head time then track nomod, DP excludes GR DF, RP is Standard only at 1.00x here, every circle and slider is pushed directly away from the cursor within 180 osu!pixels by (1 - d/180) * 24 px as one rigid body by its head offset, drawn position is the judged position for taps and slider tracking, autopilot aims at the charted centre inside the repelled circle so its click lands, spinners stay centred, timing radius and judgements nomod, RP excludes AT, MG is Standard only at 1.00x here, every circle and slider is pulled directly toward the cursor within 180 osu!pixels by (1 - d/180) * 24 px capped at d so the centre never overshoots past the cursor, as one rigid body by its head offset, drawn position is the judged position for taps and slider tracking, autopilot aims at the charted centre where the pull is zero, spinners stay centred, timing radius and judgements nomod, MG excludes AT and RP, CN is Cinema at 0.00x, the game plays the map itself exactly like AT with manual input ignored and score 0 but the whole HUD is hidden, CN replaces AT and excludes RX AP SO WG RP MG, other modes hide the HUD at 0.00x, SY is Standard only at 1.00x, objects coloured by beat snap 1/1 white 1/2 red 1/3 purple 1/4 blue 1/6 pink 1/8 yellow 1/12 teal 1/16 grey off-snap dark grey, phase from last uninherited timing point, coarsest snap within 3 ms wins, overrides skin combo colours, stacks with all mods, timing and judgements nomod, other modes 1.00x only, BL is Standard only at 1.12x, shutters cover the playfield above and below the cursor leaving a lit band centred on it, half-height 120 shrinking to 90 at 100x combo and 60 at 200x, full on combo break, fully open in breaks, BL excludes FL, timing positions and judgements nomod, other modes 1.12x only, SI is Standard only at 1.00x, no approach circles, hit circles and slider heads appear at 0.30x rotated -360 degrees and spin and grow linearly to full size upright at hit time, judged radius positions and judgements nomod, SI excludes HD TC GR DF DP, other modes 1.00x only |
| Taiko | GREAT 50-3*OD, OK and MISS piecewise by OD | same, don and kat, hit before MISS window does nothing, unhit note misses at MISS edge, effective OD with mods |
| Taiko | kat from whistle or clap bit, large from finish bit, slider is a drumroll, spinner is a swell | same objects, large pays double on one hit, alternating roll and swell hits 300, swell clear bonus 1100, SW is taiko only at 1.00x, every don and kat flips colour and judged key together, large included, timing, count and drumroll/swell alternation untouched |
| Catch | Catcher base size 106.75, allowed catch range 0.8, scale 1-0.7*(CS-5)/5 | same catch width |
| Catch | Walk 0.5 px/ms, dash 1.0 px/ms, hyperdash when dash cannot reach | same speeds, hyper marked on fruit and drops |
| Catch | Banana shower: banana at spinner start and end, duration split into smallest power of two segments with 50 to 100 ms spacing | same timing, x placement seeded deterministic |
| Catch | Small droplets only fill gaps over 80 ms between fruit or drops, subdivided evenly into intervals of at most 100 ms | same anchor gaps, along slider path |
| Catch | Fruit 300, large droplet 30 combo, small droplet 10, banana 1100 | same scores |
| Mania | PERFECT 16, GREAT 64-3*OD, GOOD 97-3*OD, OK 127-3*OD, MEH 151-3*OD, MISS 188-3*OD | same native windows |
| Mania | Convert windows PERFECT 16, GREAT 34 or 47, GOOD 67 or 77, OK 97, MEH 121, MISS 158 | same convert set |
| Mania | Hold judgement from head and tail error, body release caps at MEH | same tiers |
| Mania | Native key count from CS, column from x position | same, layouts 1K to 10K, key mods 1K to 9K at 1.00x force the column count for a play and exclude each other, last one wins in applyMods, other modes only the 1.00x multiplier |
| All | Grades: Standard and Taiko by top judgement proportion with strict cutoffs, Catch and Mania by accuracy bands, D below C | same stable rules, S and SS with HD are silver SH and SSH in all modes, own lifetime buckets, FL ships and gives silver too, FI recognised but that mod not shipped |
| Catch | Accuracy is caught fruit, drops and droplets over all of them, bananas excluded | same catch rate |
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
and download use public beatmap mirror APIs that answer without a
key and send CORS headers, tried in order with a hard timeout each
so a slow mirror can never hang the UI:

1. hinai (`https://mirror.hinamizawa.ai/api/v1/hinai/search`,
   `.../api/v1/hinai/d/{id}`), CheeseGull shaped JSON, CORS `*`.
2. catboy.best (`https://catboy.best/api/search`,
   `https://catboy.best/d/{id}`), same shape, CORS `*`.
3. osu.direct (`https://osu.direct/api/search`,
   `https://osu.direct/api/d/{id}`), same shape, kept last because
   it was observed hanging far past 12 seconds on 2026-12-26, which
   is what left the phone UI stuck on "Searching beatmapsets..."
   for Freedom Dive in the single mirror, no timeout build.

Search timeout is 8 seconds per mirror. HTTP errors, invalid JSON,
non-list responses and empty or fully filtered results fall through
to the next mirror, the status line names the mirror being tried,
and if every mirror fails the UI shows the per mirror errors with a
Retry search button plus the official listing link. One search at a
time, debounced 700 ms, results cached in the page, amount capped
at 24, mode and status passed to the API, sort applied locally.
Download and play tries the same mirrors in order with a 45 second
timeout each and verifies the .osz zip signature before unzipping.
Cover and preview are hotlinked at runtime from the official public
CDN (`assets.ppy.sh`, `b.ppy.sh/preview`), never stored here.
Downloaded sets are unzipped in the browser and played locally,
nothing is uploaded and nothing is redistributed. Every card links
to the official beatmap page. Some mirrors omit favourites and
play counts, those chips are hidden instead of showing zeroes.

Verified live 2026-12-26 after the fix: Freedom Dive returns 24
sets with xi - FREEDOM DiVE (39804, Approved) first, Rockefeller
Street returns 24 sets with Getter Jaani sets first, both in about
2 to 3 seconds from the hinai mirror, and the download endpoints
answer 200 with .osz bytes. Before the fix the same Freedom Dive
search hung with no results on a real phone.

## Honest gaps

| Gap | State |
|---|---|
| Online scores, pp, star rating | not implemented, local scores only |
| Storyboard, background, video, skin images | not rendered, original stage only |
| Hitsound samples from skins | not loaded, original synthesized hitsounds only |
| Editor | placement, BPM timing, mode and .osu export only |
| Taiko | large notes pay double on one correct hit, both-keys-at-once bonus not modelled (one don and one kat key) |
| Catch | banana shower x placement is deterministic approximation (timing follows the real rule), fruit stacking on plate is simplified |
| Mania converts | column generation defaults to 4K from x position, not the full convert algorithm |
| HP passive drain | approximated rate by HP value |
| Music | builtin track is a simple original synth loop, imported audio is the real song |
| Beatmap browsing | mirror search and download, no official account features, no pp or online scores, genre and language filters not exposed by the mirror |
