# Paw Rhythm

Paw Rhythm is a separate four mode rhythm web game by Antler & Paw Labs.
It is not part of Snake 3D. Snake 3D only links here:
https://antlerpaw.github.io/snake-3d/

Play: https://antlerpaw.github.io/paw-rhythm/

Mechanics numbers and layout structure were studied from the osu! wiki and
the ppy/osu FOSS project under the MIT licence. All code, names and artwork
in this repository are original. No osu! branding, assets, beatmaps, skins
or music are copied or redistributed. Beatmaps and skins you import are
files you downloaded yourself, played locally in your browser, never
uploaded.

## News

- Session stats show finished plays and their average accuracy, including retries,
  failed plays and practice. They reset when the page reloads.
- Song select has local favourites: add or remove the selected difficulty,
  then filter the library to favourites while still using search. Favourites
  survive reloads on this device and are included in player data exports.
  Importing a newer backup replaces favourites; older backups leave them intact. Identity uses source, title, artist, creator, difficulty
  and native mode, so maps with identical metadata share a favourite.
  PL: ulubione poziomy, filtr laczy sie z wyszukiwaniem; zapis lokalny.

- Audio / input calibration in Settings: listen to two count-in clicks,
  then tap along to eight clicks with the button or Space. At least five
  taps are needed; the median timing suggests a universal offset which
  can be applied and saved locally. A late tap gives a negative offset.
  The existing shared game clock uses that value for judgement in all
  modes. Use the same audio device and input used for play; repeat the
  measurement after changing devices. Positive offset advances game time.
  PL: kalibracja w Settings, dwa odliczenia i osiem uderzen, mediana,
  zapis offsetu i wplyw na ocene we wszystkich trybach.
  SZ: c!PR calibration clicks+tap median>offset save; judgement all modes.

- 2026-12-29: No Scope hidden-at customisation. NS only hid
  the cursor and catcher at the fixed default of 10 combo, but
  lazer lets the player pick the hidden-at combo. Song select
  now shows a No Scope hidden at slider when NS is on: 0 (hidden
  from the first object) to 50 combo in whole steps, default
  10, saved locally, and deep links can set it, for example
  ?mods=NS,NF&ns=25&play=1. The Standard cursor and trail and
  the Catch catcher fade on the chosen value, a combo break and
  a break gap still restore visibility at once, and the live
  readout shows the percent and the target, NO SCOPE 60% @25.
  Judgement, positions and timing stay nomod at 1.00x, and a
  stray hidden-at never turns NS on by itself.
  PL: NS hidden-at 0-50 combo, default 10, slider w select,
  ?ns=25, readout NO SCOPE 60% @25.
  SZ: c!NS hidden-at 0-50 def10 slider+?ns=, readout @25.
  Tests 167/167.

- 2026-12-29: Custom rate. DT, NC, HT and DC only ran at the
  fixed stable rates, but lazer lets the player pick the clock
  rate per mod. Song select now shows a Custom rate slider when
  a speed mod is on: DT and NC accept 1.01x to 2.00x (default
  1.50x), HT and DC accept 0.50x to 0.99x (default 0.75x),
  saved locally, and deep links can set it, for example
  ?mods=DT,NF&rate=1.8&play=1. The score multiplier moves in
  0.1 rate steps the wiki way, DT/NC 0.02x per step from the
  1.12x default band and HT/DC 0.10x per step from 0.30x, AR
  and OD follow the chosen rate, and a live RATE readout shows
  in every mode. Wind Up, Wind Down and Adaptive Speed still
  replace the fixed speed mods, so a stray rate never leaks in.
  PL: DT/NC rate 1.01-2.00, HT/DC 0.50-0.99, slider w select,
  ?rate=1.8, readout RATE, mnoznik co 0.1 rate.
  SZ: c!rate DT 1.01-2 HT .5-.99 slider+?rate=, RATE readout.
  Tests 166/166.

- 2026-12-29: Mirror axis customisation. MR only flipped
  Standard objects horizontally, but lazer Mirror (Reflection)
  lets the player choose the axis. Song select now shows a
  Mirror axis selector (Horizontal, Vertical, H+V) when MR is
  on, saved locally, and deep links can set it, for example
  ?mods=MR,NF&mr=both&play=1. Vertical flips y to 384 - y,
  H+V flips both, sliders flip whole with curve, ticks and
  tail, and the live readout shows MIRROR, MIRROR V or
  MIRROR H+V. Catch fruit and Mania columns still flip
  horizontally only, the wiki rule; Taiko keeps the 1.00x
  multiplier and readout. Drawn position is judged position.
  PL: MR os do wyboru H/V/H+V w select, ?mr=both, readout
  MIRROR H+V, Catch/Mania dalej tylko poziomo.
  SZ: c!MR os H/V/H+V select+?mr=, readout MIRROR H+V.
  Tests 165/165.

- 2026-12-29: Mirror in Standard and Catch. MR only flipped
  mania columns, so Standard objects and Catch fruit always
  played unmirrored even though lazer Mirror covers all three
  modes. MR stays beside AC in song select at 1.00x: Standard
  objects flip horizontally (x becomes 512 - x, the lazer
  default axis), sliders flip whole with curve, ticks and tail,
  Catch fruit, droplets and bananas flip before hyperfruit
  marking so hyperdash distances are unchanged, and a live
  MIRROR readout shows in every mode. The drawn position is
  the judged position, timing and judgements are nomod. MR
  excludes HR in toggleMod and applyMods, the wiki osu!
  incompatibility. Taiko only gets the 1.00x multiplier and
  the readout. Deep links can preselect it, for example
  ?mods=MR,NF&play=1.
  PL: MR 1.00x, Standard i Catch tez flip poziomy x=512-x,
  slider caly, readout MIRROR, excl HR.
  SZ: c!MR 1.00x std+catch flip x, slider caly, MIRROR, HR out.
  Tests 164/164.

- 2026-12-29: Transform mod. TR was missing, so Standard objects
  always appeared on their charted centre. TR now sits beside DS
  in song select at 1.00x: every object appears offset by
  (preempt - fadeIn) / 2 in a direction theta that advances by
  fadeIn / 1000 radians per object, then eases InOutSine onto its
  centre exactly at the hit time, with a live TRANSFORM readout
  of the next entry direction. The drawn position is the judged
  position, sliders move as one rigid body, spinners stay centred,
  and TR excludes WG, MG, RP, FR and DP, the wiki
  incompatibilities. In the other three modes only the 1.00x
  multiplier and the readout apply. Deep links can preselect it,
  for example ?mods=TR,NF&play=1.
  PL: TR 1.00x, obiekty wjezdzaja z rotujacego kierunku na
  centrum dokladnie na czas hitu.
  SZ: c!TR 1.00x theta rot, obj ease-in centre hit.
  Tests 162/162.

- 2026-12-29: Dual Stages mod. DS was missing, so a mania
  convert could never get its second stage. DS now sits beside
  NS in song select at 1.00x: on converted maps every note is
  judged on both stages, so the default 4K convert plays as
  4K+4K with a pink stage separator and a live DUAL STAGES
  readout, holds duplicated whole, mirror and random acting
  inside each stage. The base is capped at 5K so two stages
  stay inside the 10K layout. Native mania maps ignore DS,
  the wiki convert-only rule. In the other three modes only
  the 1.00x multiplier and the readout apply. Deep links can
  preselect it, for example ?mode=mania&mods=DS,NF&play=1.
  PL: DS 1.00x, convert manii dostaje druga scene, kazda nuta
  sedziowana na obu, 4K+4K, natywne mapy ignoruje.
  SZ: c!DS 1.00x convert 4K+4K, nuta x2 stage, native out.
  Tests 161/161.

- 2026-12-29: Mania 10K mod. Key mods stopped at 9K, so a 10K
  play was impossible even though the 10K layout already existed
  in maniaKeys. 10K now sits beside 9K in song select at 1.00x:
  it forces ten mania columns for the play, overriding settings,
  key mods exclude each other in the toggle, and if several reach
  applyMods anyway the last one wins (10K parses as ten, not 1).
  The settings selector offers 10K too. Layout is A S D F V N J
  K L Semicolon, five keys per hand. In the other three modes
  only the 1.00x multiplier applies. Deep links can preselect
  it, for example ?mode=mania&mods=10K,NF&play=1.
  PL: 10K 1.00x wymusza 10 kolumn manii, nadpisuje ustawienia,
  wyklucza inne key mody, ostatni wygrywa, layout A S D F V N J
  K L ;.
  SZ: c!10K 1.00x 10 kolumn, settings out, key mody out, last
  win, A S D F V N J K L ;.
  Tests 159/159.

- 2026-12-29: No Scope mod. NS used to mean the local No Spin
  here, but in lazer NS is No Scope and it was missing, so the
  cursor and catcher never hid. NS now sits beside CS in song
  select at 1.00x: the Standard cursor and trail and the Catch
  catcher fade out progressively as combo grows, fully hidden at
  10 combo (the lazer default hidden-at value), restored at once
  by a combo break and temporarily during breaks, with a live
  NO SCOPE visibility readout. Judgement, positions and timing
  never move, only the drawing fades. NS excludes Bloom in
  toggleMod and applyMods, the wiki incompatibility. In Taiko
  and Mania only the 1.00x multiplier and the readout apply.
  No Spin keeps its spinner auto-complete behaviour under the
  local code NP beside CO at 0.90x, still excluding Spun Out.
  Deep links can preselect it, for example ?mods=NS,NF&play=1.
  PL: NS to No Scope 1.00x, kursor i catcher znikaja do 10 combo,
  readout NO SCOPE, wyklucza BM; No Spin teraz NP 0.90x.
  SZ: c!NS 1.00x kursor/catcher gaśnie do 10x, readout, BM out;
  No Spin=NP 0.90x.
  Tests 158/158.

- 2026-12-29: Mania key mods completed. Only 4K to 7K could be
  picked as mods, so 1K, 2K, 3K, 8K and 9K plays were impossible
  even though the key layouts already existed. The full 1K to 9K
  set now sits beside NP in song select in key order at 1.00x:
  the picked count forces that many mania columns for the play,
  overriding settings, key mods exclude each other in the toggle,
  and if several reach applyMods anyway the last one wins. The
  settings selector offers the same 1K to 9K range, 1K is Space
  alone and 9K is A S D F Space J K L Semicolon, with short SPC
  and ; lane labels so they fit narrow 9K lanes. In the other
  three modes only the 1.00x multiplier applies. Deep links can
  preselect one, for example ?mode=mania&mods=9K,NF&play=1.
  PL: mody 1K-9K komplet, wymuszaja liczbe kolumn manii na gre,
  nadpisuja ustawienia, wykluczaja sie, ostatni wygrywa.
  Tests 157/157.

- 2026-12-29: Constant Speed mod. CS used to be missing and mania
  scroll ignored the map slider velocity entirely. Mania now
  scrolls with SV the way lazer does, a 2.0x section twice as
  fast and a 0.5x section half as fast, reset by a red timing
  line, and CS beside SR in song select at 1.00x pins the scroll
  to a constant speed ignoring SV, with a live CONSTANT SPEED
  readout. Judgement times never move, only the drawing. In the
  other three modes only the 1.00x multiplier and the readout
  apply. CS has no incompatible mods. Deep links can preselect
  it, for example ?mode=mania&mods=CS,NF&play=1.
  PL: CS 1.00x, mania scroll z SV, CS ignoruje SV, readout
  CONSTANT SPEED, brak wykluczen.
  Tests 155/155.

- 2026-12-29: Simplified Rhythm mod. SR used to be missing, so
  Taiko 1/6 patterns always judged on their tricky snap. SR now
  sits beside MF in song select at 0.60x with a live SIMPLIFIED
  RHYTHM readout: taiko notes on a pure 1/6 or 5/6 snap move to
  the nearest 1/4 snap, the lazer default conversion, while 1/3
  and 2/3 notes stay because that conversion is opt-in and off.
  A moved note landing on an existing note collapses into it,
  keeping the large flag. Drumrolls and swells keep their times,
  and in the other three modes only the 0.60x multiplier and the
  readout apply. SR has no incompatible mods. Deep links can
  preselect it, for example ?mode=taiko&mods=SR,NF&play=1.
  PL: SR 0.60x, taiko 1/6 i 5/6 na najblizsze 1/4, 1/3 bez zmian,
  readout SIMPLIFIED RHYTHM, brak wykluczen.
  Tests 154/154.

- 2026-12-28: Moving Fast mod. MF used to be missing, so the Catch
  catcher always walked by default and dashed only while Shift was
  held. MF now sits beside FF in song select at 1.00x with a live
  MOVING FAST DASH/WALK readout: the catcher dashes by default at
  twice walk speed and holding dash slows it to walk speed for
  fine placement, hyperdash still multiplying on top. In the other
  three modes only the 1.00x multiplier and the readout apply. MF
  is incompatible with AT, CN and RX. Deep links can preselect it,
  for example ?mode=catch&mods=MF,NF&play=1.
  PL: MF 1.00x, dash domyslnie, trzymany dash zwalnia do walk,
  readout MOVING FAST DASH/WALK, wyklucza AT CN RX.
  Tests 152/152.

- 2026-12-28: Floating Fruits mod. FF used to be missing, so Catch
  fruit always fell on the nomod line and judged at the object
  time. FF now sits beside TP in song select at 1.00x with a live
  FLOATING FRUITS readout. Fruit, droplets and bananas bob above
  and below the fall line in a sine phased by x position, so
  neighbours float out of step, and judgement uses the floated
  centre reaching the plate instead of the nomod time, shifting
  the judged moment by at most about 85ms at the default preempt.
  The bob stays slower than the fall, so every object still
  judges exactly once. In the other three modes only the 1.00x
  multiplier and the readout apply. FF has no incompatible mods
  and stacks with RF, AT and CN. Deep links can preselect it,
  for example ?mode=catch&mods=FF,NF&play=1.
  PL: FF 1.00x, owoce plywaja w sinusie od x, judgement z
  plywajacej pozycji na talerzu (max ok. 85ms), readout FLOATING
  FRUITS, brak wykluczen.
  Tests 151/151.

- 2026-12-28: Target Practice mod. TP used to be missing, so Standard
  circles always judged tap timing. TP now sits beside CL in song
  select at 1.00x with a live TARGET PRACTICE readout and white
  target rings drawn on every circle. Judgement reads aim distance
  from the centre in three rings instead of timing: inner third
  300, middle third 100, outer third 50, so a late tap dead centre
  still earns 300 and an on-time tap on the rim only 50. The tap
  still has to land inside the MEH timing window and inside the
  circle. Sliders and spinners keep nomod judgement, and in the
  other three modes only the 1.00x multiplier and the readout
  apply. TP excludes SD, DA, RD, AT and CN both ways. Deep links
  can preselect it, for example ?mods=TP,NF&play=1.
  PL: TP 1.00x, judgement z dystansu od srodka w 3 ringach
  (300/100/50), ringi na kolkach, readout TARGET PRACTICE,
  wyklucza SD DA RD AT CN.
  Tests 150/150.

- 2026-12-28: Classic mod. CL used to be missing, so there was no
  way to ask for stable behaviour by name. CL now sits beside RF in
  song select at 1.00x with a live CLASSIC readout at the playfield
  top. Honest scope: nomod here already is classic for the slider
  head (only the MEH window is needed, head accuracy never counts,
  the whole slider is judged once by parts hit), for the slider
  tail (no leniency, tracking read at the end time) and for
  spinners (100 per full spin, 1100 bonus after the clear), so CL
  keeps those instead of faking a second copy. What CL really
  changes in Standard is the note lock and the head display: while
  a slider is still sliding no later object accepts a tap at all,
  where nomod lets the next head be hit mid-slider, and a hit
  slider head shows no 300/100/50 judgement burst, only its combo,
  the one judgement appearing at the slider end like stable. In
  the other three modes only the 1.00x multiplier and the readout
  apply. CL excludes ST both ways, the one wiki incompatibility.
  Deep links can preselect it, for example ?mods=CL,NF&play=1.
  PL: CL 1.00x, klasyczny notelock podczas slidera, head bez
  judgement bursta tylko combo, readout CLASSIC, wyklucza ST.
  Tests 148/148.

- 2026-12-28: Rotten Fruits mod. RF used to be missing, so Catch
  always rewarded catching the fruit. RF now sits beside TD in song
  select at 0.10x, catch only like lazer: judgement inverts, so
  dodging fruit and droplets scores, combos and counts accuracy
  exactly like catching them nomod, while catching one is a miss
  that breaks combo and drains HP. Fruit and droplets draw in an
  off-brown tint with a dull stem, hyperfruit still flashes red and
  a dodged hyperfruit still grants its hyperdash, and bananas stay
  bonus only, 1100 caught and nothing dodged, never a miss. A live
  ROTTEN FRUITS readout sits at the playfield top in Catch; in the
  other three modes only the 0.10x multiplier applies. RF excludes
  AT and CN both ways. Deep links can preselect it, for example
  ?mode=catch&mods=RF,NF&play=1. PL: RF 0.10x, catch odwrocony,
  omijanie owocow punktuje, lapanie to miss, brazowy tint, banany
  bonus, wyklucza AT CN. Tests 146/146.

- 2026-12-28: Touch Device mod. TD used to be missing, so a play
  made by tapping a phone screen recorded nothing about how it was
  played. TD now sits beside DA in song select at 1.00x, and like
  the lazer System mod it also awards itself: the first touch
  pointerdown during a play adds TD to that play's active mods, in
  the HUD label and as a live TOUCH DEVICE readout at the playfield
  top in every mode, and the score saves under TD. Mouse, pen and
  keys never award it, timing and judgements are untouched, and TD
  excludes AT, CN, AP and BM both ways, so a touch never lands
  over them either. Deep links can preselect it, for example
  ?mods=TD&play=1. PL: TD 1.00x, dotyk w grze sam doklada TD do
  HUD i readout TOUCH DEVICE, mysz pioro klawisz nie, wyklucza AT
  CN AP BM. Tests 143/143.

- 2026-12-28: Bloom in every mode. BM used to bloom only the
  Standard cursor; in Mania, Taiko and Catch it changed nothing
  but the 1.00x multiplier. The focus point now blooms on the
  same curve everywhere, 1.00x at 0 combo rising linearly to
  3.00x at 100 combo: a disc over the taiko hit point, the drawn
  catcher plate and body in Catch, and a disc over each mania
  receptor, shown live as BLOOM 2.00x. A combo break shrinks it
  back at once; timing and judgements are untouched, the judged
  catch width and mania columns stay nomod, and BM still excludes
  FL. Deep links can preselect it, for example
  ?mode=mania&mods=BM,NF&play=1. PL: BM 1.00x, punkt skupienia
  rosnie z combo 1.00x do 3.00x przy 100 takze w mania taiko
  catch, wyklucza FL. Tests 142/142.

- 2026-12-28: Barrel Roll in every mode. BR used to turn only the
  Standard playfield; in Mania, Taiko and Catch it changed nothing
  but the 1.00x multiplier. The lane, fruit, catcher and columns
  now turn on the same wheel, one revolution every 10 seconds,
  shown live as BARREL ROLL plus the angle in degrees. Pointer
  input inverse-rotates, so the catcher target, mania column and
  taiko side land where things appear; keys judge as nomod and
  timing and judgements are untouched. Deep links can preselect
  it, for example ?mode=mania&mods=BR,NF&play=1. PL: BR 1.00x,
  pole obraca sie takze w mania taiko catch, wskaznik inverse.
  Tests 142/142.

- 2026-12-28: Synesthesia in every mode. SY used to colour only
  Standard objects by beat snap; in Mania, Taiko and Catch it
  changed nothing but the 1.00x multiplier. Notes, beats and
  fruit now take the same snap colours (1/1 white, 1/2 red,
  1/4 blue, and so on), shown live as SYNESTHESIA. Taiko keeps a
  don/kat core dot so the key stays readable, catch bananas stay
  yellow and hyperfruit still flashes red. Timing and judgements
  are untouched. Deep links can preselect it, for example
  ?mode=mania&mods=SY&play=1. PL: SY 1.00x, kolory snap takze w
  mania taiko catch, don/kat kropka zostaje. Tests 142/142.

- 2026-12-28: Fade In in every mode. FI used to fade notes only in
  Mania; in Standard, Taiko and Catch it changed nothing but the
  1.00x multiplier. Objects, beats and fruit now stay invisible
  while more than 65 percent of the approach window is left, then
  fade in linearly to fully opaque at the hit moment, shown live
  as FADE IN. Timing and judgements are untouched, FI still wins
  over HD and CO excludes it. Deep links can preselect it, for
  example ?mode=taiko&mods=FI&play=1. PL: FI 1.00x, nuty pojawiaja
  sie pozno takze w standard taiko catch, wyklucza HD CO.
  Tests 141/141.

- 2026-12-28: Blinds in every mode. BL used to shutter only
  Standard; in Mania, Taiko and Catch it changed nothing but the
  1.12x multiplier. The shutters now leave a lit band on the same
  focus point Flashlight uses (cursor, taiko hit point, catcher,
  mania judgement line): half-height 120, 90 at 100x combo, 60 at
  200x, opening to 192 during breaks, shown live as BLINDS 120.
  Timing and judgements are untouched and BL still excludes FL.
  Deep links can preselect it, for example
  ?mode=mania&mods=BL,NF&play=1. PL: BL 1.12x, zaluzje takze w
  mania taiko catch, pas 120, 90 przy 100x, 60 przy 200x, 192 w
  przerwie, wyklucza FL. Tests 140/140.

- 2026-12-28: Flashlight live readout. FL already darkened every
  mode outside the lit circle, but nothing on screen said so or
  showed the current radius. The playfield top now reads
  FLASHLIGHT 175, dropping to 130 at 100x combo and 95 at 200x,
  back to 175 on a combo break and widening to 340 during breaks,
  in Standard, Mania, Taiko and Catch alike. It is the lowest
  priority readout: DA, HIDDEN, BLOOM, ADAPTIVE and WIND UP or
  DOWN still win when stacked. Deep links can preselect it, for
  example ?mode=mania&mods=FL,NF&play=1. PL: FL pokazuje na zywo
  FLASHLIGHT i promien 175, 130 przy 100x, 95 przy 200x, 340 w
  przerwie, kazdy tryb. Tests 140/140.

- 2026-12-28: Hidden in every mode. HD used to fade objects only in
  Standard; in Mania, Taiko and Catch it changed nothing but the
  1.06x multiplier. Keys, beats and fruit now fade out on the way
  in on the same curve as Standard: opaque when they appear,
  invisible once 40 percent of the approach window is left, shown
  live as HIDDEN. Hold bodies fade along their length. Timing and
  judgements are untouched, FI still wins over HD and CO excludes
  it. Deep links can preselect it, for example
  ?mode=mania&mods=HD&play=1. PL: HD 1.06x, nuty znikaja przed
  uderzeniem takze w mania taiko catch, wyklucza FI CO.
  Tests 140/140.

- 2026-12-28: Difficulty Adjust mod. DA used to be missing, so a
  map always played at its own difficulty values unless HR or EZ
  scaled them. DA now sits beside BM in song select at 1.00x:
  picking it shows AR, OD, CS and HP sliders (0 to 10, step 0.1,
  saved on the device), the play uses exactly those values, shown
  live as DA AR9.0 OD8.0 CS4.0 HP5.0, and DT or HT still scale
  time on top. DA excludes HR and EZ. Deep links can preselect
  it, for example ?mods=DA&da=9,8,4,5&play=1. PL: DA 1.00x,
  suwaki AR OD CS HP 0-10 w song select, wyklucza HR EZ.
  Tests 139/139.

- 2026-12-28: Bloom mod. BM used to be missing, so the cursor never
  grew. BM now sits beside AS in song select at 1.00x: the cursor
  blooms with combo, 1.00x at 0 combo rising linearly to 3.00x at
  100 combo and staying there (ring, trail and core together),
  shrinking back at once on a combo break, shown live as
  BLOOM 2.00x. Timing and judgements are untouched. BM excludes
  FL; in the other three modes only the 1.00x applies. Deep links
  can preselect it, for example ?mods=BM&play=1. PL: BM 1.00x,
  kursor rosnie z combo 1.00x do 3.00x przy 100, wyklucza FL.
  Tests 138/138.

- 2026-12-28: Adaptive Speed mod. AS used to be missing, so rate
  never reacted to how the play was going. AS now sits beside WD
  in song select at 1.00x: rate follows accuracy, 1.00x before the
  first judgement, then 0.50x at 0 percent, 1.00x at 50 percent
  and 1.50x at 100 percent, shown live as ADAPTIVE 1.25x, imported
  audio and the builtin melody follow, and the performance clock
  integrates the current rate so judgements read the same song
  time. AS excludes DT, NC, HT, DC, WU, WD, AT and CN. Deep links
  can preselect it, for example ?mods=AS&play=1. PL: AS 1.00x,
  tempo podaza za celnoscia 0.50x-1.50x, wyklucza DT NC HT DC WU
  WD AT CN. Tests 137/137.

- 2026-12-28: Wind Down mod. WD used to be missing, so only Wind Up
  could change playback rate during a play. WD now sits beside WU in
  song select at 1.00x: rate ramps linearly from 1.00x at the start
  to 0.50x at the end of the map (0.75x halfway), shown live as
  WIND DOWN 0.75x, imported audio and the builtin melody follow the
  ramp, and the performance clock warps by the exact integral so
  judgements read the same song time. WD excludes DT, NC, HT, DC
  and WU. Deep links can preselect it, for example ?mods=WD&play=1.
  PL: WD 1.00x, tempo maleje liniowo 1.00x do 0.50x przez mape,
  wyklucza DT NC HT DC WU. Tests 136/136.

- 2026-12-28: Wind Up mod. WU used to be missing, so playback rate
  was fixed for the whole play. WU now sits beside AD in song select
  at 1.00x: rate ramps linearly from 1.00x at the start to 1.50x at
  the end of the map (1.25x halfway), shown live as WIND UP 1.25x,
  imported audio and the builtin melody follow the ramp, and the
  performance clock warps by the exact integral so judgements read
  the same song time. WU excludes DT, NC, HT and DC. Deep links can
  preselect it, for example ?mods=WU&play=1. PL: WU 1.00x, tempo
  rosnie liniowo 1.00x do 1.50x przez mape, wyklucza DT NC HT DC.
  Tests 135/135.

- 2026-12-28: Approach Different mod. AD used to be missing, so
  approach circles always shrank linearly from 3x to 1x. AD now
  sits beside 7K in song select at 1.00x: the circle still starts
  at 3x one preempt before the hit and lands exactly on the hit
  circle, but shrinks on a squared curve (1.5x halfway instead of
  2x), fast early and easing in near the hit. AD excludes HD, TC,
  GR, DF and SI; in the other three modes only the 1.00x applies.
  Deep links can preselect it, for example ?mods=AD&play=1. PL: AD
  1.00x, kolo podejscia kurczy sie kwadratowo 3x do 1x, wyklucza
  HD TC GR DF SI. Tests 134/134.

- 2026-12-28: Mania key mods. Column count used to come only
  from the settings selector, so a play could not carry its key
  count as a mod. 4K, 5K, 6K and 7K now sit beside NS in song
  select at 1.00x: the picked count forces that many mania
  columns for the play, overriding settings, and key mods
  exclude each other. Deep links can preselect one, for example
  ?mode=mania&mods=7K&play=1. PL: mody 4K-7K wymuszaja liczbe
  kolumn manii na gre, nadpisuja ustawienia. Tests 133/133.

- 2026-12-28: HUD mods label. Active mods used to be invisible
  during play, so a screenshot could not prove NS or any other mod
  ran. The HUD mode label now appends the active mod ids in
  song-select order (for example Standard - DT NS), and the portrait
  letterbox band shows combo, mode and mods together; nomod stays
  clean with no label. PL: aktywne mody widoczne w HUD i na dolnym
  pasku telefonu, nomod bez etykiety. Tests 132/132.

- 2026-12-28: No Spin mod. NS used to be missing, so spinners
  always needed circling or Spun Out. NS now sits beside CO in
  song select at 0.90x: spinners auto-complete for a 300 at their
  end with no spin bonus, and hand circling earns nothing. NS
  excludes SO; in Mania, Taiko and Catch only the 0.90x
  multiplier applies. Deep links can preselect it, for example
  ?mods=NS&play=1. PL: NS 0.90x, spinner konczy sie sam na 300
  bez bonusu, wyklucza SO. Tests 131/131.

- 2026-12-28: Cover mod. CO used to be missing, so the whole mania
  lane was always readable from the top. CO now sits beside NR in
  song select at 1.00x: in Mania an opaque cover hides the top
  40 percent of the fall area above the judgement line (132 of the
  330 osu!pixels to the line), so notes emerge from under its
  bottom edge, while the judgement line, receptors and HUD stay
  untouched and timing and judgements are nomod. CO excludes FI,
  HD and FL; in the other three modes only the 1.00x multiplier
  applies. Deep links can preselect it, for example
  ?mode=mania&mods=CO&play=1. PL: CO mania 1.00x, nieprzezroczysta
  oslona zakrywa gorna czesc torow (40 procent drogi do linii),
  nuty wychodza spod jej dolnej krawedzi, wyklucza FI HD FL.
  Tests 130/130.
- 2026-12-28: No Release mod. NR used to be missing, so mania
  holds always judged the tail release too. NR now sits beside IN
  in song select at 0.90x: in Mania a hold keeps its body on
  screen but only the head press is judged, releasing early,
  mid-body or past the tail is free, holding through the tail is
  safe, a never-pressed hold misses at the head OK edge and a
  late press gets no tail salvage. NR excludes HO and IN; in the
  other three modes only the 0.90x multiplier applies. Deep links
  can preselect it, for example ?mode=mania&mods=NR&play=1. PL:
  NR mania 0.90x, hold oceniany tylko za glowe, puszczenie
  dowolne, trzymanie przez ogon bezpieczne, wyklucza HO i IN.
  Tests 129/129.
- 2026-12-28: Invert mod. IN used to be missing, so mania notes
  stayed taps unless the chart authored holds. IN now sits beside
  SG in song select at 1.00x: in Mania every note becomes a hold
  filling the gap to the next note in its column, ending half a
  beat before that next head, the last note in a column holds one
  beat, a note with no room stays a tap, and existing holds are
  retimed to the same gap rule. Column, head timing and count are
  untouched; IN excludes HO; in the other three modes only the
  1.00x multiplier applies. Deep links can preselect it, for
  example ?mode=mania&mods=IN&play=1. PL: IN mania 1.00x, nuty
  staja sie holdami wypelniajacymi przerwe do nastepnej nuty
  kolumny minus pol beatu, ostatnia trzyma jeden beat, gesta
  zostaje tapem, wyklucza HO. Tests 127/127.

- 2026-12-28: Alternate and Single Tap mods. AL and SG used to be
  missing, so any key could judge any tap. Both now sit beside SI in
  song select at 1.00x. In Standard every judged tap records its
  input channel (key 1, key 2 or mouse): AL blocks repeating the
  previous judged channel, SG locks the whole play to the first
  judged channel, and a blocked press judges nothing so the correct
  key can still land inside the same hit window. Three channel boxes
  at the bottom centre show green for may-judge and dim red for
  blocked. AL excludes SG and RX, SG excludes RX, AT and CN exclude
  both, AP stacks with both; in the other three modes only the
  1.00x multiplier applies. Deep links can preselect them, for
  example ?mods=AL&play=1. PL: AL wymusza zmiane kanalu (klawisz 1,
  klawisz 2, mysz) przy kazdym ocenianym tapie, SG blokuje gre na
  pierwszy uzyty kanal, pudelka kanalow na dole pokazuja co moze
  oceniac, 1.00x, wykluczenia AL/SG/RX i AT/CN nad oboma.
  Tests 125/125.

- 2026-12-28: Spin In mod. SI used to be missing, so approach circles
  were the only timing read. SI now sits beside BL in song select at
  1.00x: in Standard there are no approach circles, each hit circle
  and slider head appears at 0.30x size rotated -360 degrees and
  spins and grows linearly to full size upright exactly at its hit
  time, so the spin itself carries the timing. Judged radius,
  positions and judgements are nomod; SI excludes HD, TC, GR, DF and
  DP; in the other three modes only the 1.00x multiplier applies.
  Deep links can preselect it, for example ?mods=SI&play=1.
  PL: SI standard 1.00x, bez approach circles, kolka i glowy
  sliderow wiruja od 0.30x i -360 stopni do pelnego rozmiaru
  dokladnie na hit time, wyklucza HD TC GR DF DP. Tests 124/124.

- 2026-12-28: Blinds mod. BL used to be missing, so Flashlight was
  the only way to hide most of the playfield. BL now sits beside SY
  in song select at 1.12x: in Standard shutters cover the playfield
  above and below the cursor, leaving a horizontal lit band centred
  on it, half-height 120 osu!pixels shrinking to 90 at 100x combo
  and 60 at 200x, back to full on a combo break and fully open
  during breaks. BL excludes FL; timing, positions and judgements
  are nomod; in the other three modes only the 1.12x multiplier
  applies. Deep links can preselect it, for example ?mods=BL&play=1.
  PL: BL standard 1.12x, zaluzje nad i pod kursorem zostawiaja
  pas swiatla, polwysokosc 120, 90 od 100x combo, 60 od 200x,
  wyklucza FL. Tests 123/123.

- 2026-12-28: Synesthesia mod. SY used to be missing, so objects
  were always coloured by combo. SY now sits beside CN in song
  select at 1.00x: in Standard every object is coloured by the
  beat snap it lands on, editor style, 1/1 white, 1/2 red, 1/3
  purple, 1/4 blue, 1/6 pink, 1/8 yellow, 1/12 teal, 1/16 grey,
  off-snap dark grey, phase from the last uninherited timing
  point and the coarsest snap within 3 ms wins. It overrides
  skin combo colours, stacks with every other mod, timing and
  judgements are nomod; in the other three modes only the 1.00x
  multiplier applies. Deep links can preselect it, for example
  ?mods=SY&play=1.
  PL: SY standard 1.00x, obiekty kolorowane wg snapu beatu
  1/1 bialy 1/2 czerwony 1/3 fiolet 1/4 niebieski 1/6 rozowy
  1/8 zolty 1/12 turkus 1/16 szary, nadpisuje kolory skina,
  laczy sie ze wszystkimi modami. Tests 122/122.

- 2026-12-28: Cinema mod. CN used to be missing, so watching a
  map play itself meant AT with the full HUD on top. CN now sits
  beside MG in song select at 0.00x: the game aims, clicks, holds
  sliders and spins exactly like Autoplay, manual input is
  ignored and the score stays 0, but the whole HUD (HP, score,
  accuracy, combo) is hidden so the map plays as a film. CN
  replaces AT and excludes RX, AP, SO, WG, RP and MG; in the
  other three modes the HUD hides and the 0.00x multiplier
  applies. Deep links can preselect it, for example
  ?mods=CN&play=1.
  PL: CN 0.00x, gra sama jak AT, HUD ukryty, wynik 0, wyklucza
  AT RX AP SO WG RP MG. Tests 121/121.

- 2026-12-28: Magnetised mod. MG used to be missing, so objects
  never leaned toward the cursor. MG now sits beside RP in song
  select at 1.00x here: in Standard every circle and slider is
  pulled directly toward the cursor within 180 osu!pixels, by
  (1 - d/180) * 24 px capped at d so the centre never overshoots
  past the cursor, moving as one rigid body by its head offset.
  The drawn position is the judged position for taps and slider
  tracking, so a far edge tap pulls the circle into reach,
  autopilot aims at the charted centre where the pull is zero,
  spinners stay centred, and timing, radius and judgements are
  nomod. MG excludes AT and RP; in the other three modes only
  the 1.00x multiplier applies. Deep links can preselect it, for
  example ?mods=MG&play=1.
  PL: MG standard 1.00x, kola i slidery przyciagane do kursora do
  24px w promieniu 180px bez przeskakiwania kursora, pozycja
  rysowana to pozycja trafienia, spinner w centrum, wyklucza AT
  i RP. Tests 120/120.

- 2026-12-28: Repel mod. RP used to be missing, so objects never
  fled the cursor. RP now sits beside DP in song select at 1.00x
  here: in Standard every circle and slider is pushed directly
  away from the cursor within 180 osu!pixels, by
  (1 - d/180) * 24 px, strongest up close and fading to nothing
  at 180 px, moving as one rigid body by its head offset. The
  drawn position is the judged position for taps and slider
  tracking, autopilot aims at the charted centre inside the
  repelled circle so its click lands, spinners stay
  centred, and timing, radius and judgements are nomod. RP
  excludes AT; in the other three modes only the 1.00x multiplier
  applies. Deep links can preselect it, for example ?mods=RP&play=1.
  PL: RP standard 1.00x, kola i slidery uciekaja od kursora do
  24px w promieniu 180px, pozycja rysowana to pozycja trafienia,
  spinner w centrum, wyklucza AT. Tests 119/119.

- 2026-12-28: Depth mod. DP used to be missing, so objects always
  appeared at full size and full opacity. DP now sits beside WG in
  song select at 1.00x here: in Standard every circle and slider
  head is drawn at 0.35x circle size and 0.25 alpha when it
  appears, then scales and fades linearly to full size and full
  alpha exactly at its hit time, approaching from far away beside
  the approach circle, which still shrinks to the full judged
  radius. Unlike Grow and Deflate the judged radius stays nomod
  full size the whole way, only the drawing is distant. Sliders
  gain depth up to their head time, then track nomod. DP excludes
  GR and DF; in the other three modes only the 1.00x multiplier
  applies. Deep links can preselect it, for example ?mods=DP&play=1.
  PL: DP standard 1.00x, obiekty rosna i jasnieja od 0.35x i 0.25
  alfa do pelni na czas trafienia, promien trafienia nomod,
  wyklucza GR DF. Tests 118/118.

- 2026-12-28: Wiggle mod. WG used to be missing, so objects always
  sat still at their charted position. WG now sits beside TC in
  song select at 1.00x here: in Standard every circle and slider
  sways as one rigid body along its own direction, 16 osu!pixels
  either way on a 360 ms period, seeded from charted time and
  position so the same map wiggles the same way every play. The
  drawn position is the judged position for taps and slider
  tracking, autopilot aims at the wiggling centre, spinners stay
  centred, and timing, radius and judgements are nomod. WG
  excludes AT; in the other three modes only the 1.00x multiplier
  applies. Deep links can preselect it, for example ?mods=WG&play=1.
  PL: WG standard 1.00x, kola i slidery kolysza sie jako calosc
  16px w kazda strone co 360 ms, pozycja rysowana to pozycja
  trafienia, spinner w centrum, wyklucza AT. Tests 117/117.

- 2026-12-28: Traceable mod. TC used to be missing, so hit circles
  always showed. TC now sits beside DF in song select at 1.02x:
  in Standard hit circles and slider heads are invisible, numbers
  included, and only their approach circles show, shrinking to
  exactly the judged radius at the hit time, so the ring itself is
  the target. Follow points hide too. Slider bodies, balls, tails
  and spinners stay visible so a slider can still be followed.
  Judged radius, timing and judgements are nomod. TC excludes HD,
  GR and DF; in the other three modes only the 1.02x multiplier
  applies. Deep links can preselect it, for example ?mods=TC&play=1.
  PL: TC standard 1.02x, kola i glowy sliderow niewidoczne, widac
  tylko approach do promienia trafienia, wyklucza HD GR DF.
  Tests 116/116.

- 2026-12-28: Deflate mod. DF used to be missing, so Grow had no
  opposite. DF now sits beside GR in song select at 1.00x here:
  in Standard objects appear at four times their circle size and
  deflate linearly to full size exactly at their hit time, with
  no approach circles, so size itself carries the timing. The
  judged radius is the drawn radius, so an early tap far outside
  the full-size circle still hits the still-large object, while a
  tap at or after the hit time judges at full radius like nomod.
  Sliders deflate up to their head time, then track nomod. DF
  excludes GR, timing and judgements are untouched; in the other
  three modes only the 1.00x multiplier applies. Deep links can
  preselect it, for example ?mods=DF&play=1. PL: DF standard
  1.00x, obiekty maleja od 4.00 do pelnego rozmiaru na czas
  trafienia, bez approach, promien trafienia to promien
  rysowany, wyklucza GR. Tests 115/115.

- 2026-12-28: Grow mod. GR used to be missing, so objects always
  sat at full circle size behind an approach circle. GR now sits
  beside BU in song select at 1.00x here: in Standard objects
  appear at a quarter of their circle size and grow linearly to
  full size exactly at their hit time, with no approach circles,
  so size itself carries the timing. The judged radius is the
  drawn radius, so an early tap on the ring a full-size circle
  would have covered misses the still-small object, while a tap
  at or after the hit time judges at full radius like nomod.
  Sliders grow up to their head time, then track nomod. Timing
  and judgements are untouched, GR stacks with speed and visual
  mods; in the other three modes only the 1.00x multiplier
  applies. Deep links can preselect it, for example
  ?mods=GR&play=1. PL: GR standard 1.00x, obiekty rosna od 0.25
  do pelnego rozmiaru na czas trafienia, bez approach, promien
  trafienia to promien rysowany. Tests 114/114.

- 2026-12-28: Bubbles mod. BU used to be missing, so a judged
  object left only particles at the cursor. BU now sits beside FR
  in song select at 1.00x: in Standard every judged object leaves
  one bubble at its own position, combo colour when hit and black
  when missed, rising and wobbling while it fades over 1200 ms, a
  spinner bubbling from the centre. Timing, score and judgements
  are untouched, BU stacks with speed and visual mods and has no
  conflicts here; in the other three modes only the 1.00x
  multiplier applies. Deep links can preselect it, for example
  ?mods=BU&play=1. PL: BU standard 1.00x, banke w kolorze combo
  przy trafieniu i czarna przy miss, rosnie i znika w 1200 ms,
  czas, score i judgement bez zmian. Tests 113/113.

- 2026-12-28: Freeze Frame mod. FR used to be missing, so objects
  always appeared one preempt window before their own hit time. FR
  now sits beside SV in song select at 1.00x: in Standard every
  object in a combo appears at the same moment, as soon as the
  first object of that combo appears, so the whole combo is on
  screen to memorise while approach circles still arrive per
  object and carry the timing. A combo starts at a number 1 object,
  appear times only move earlier, and timing, positions and
  judgements are untouched. FR stacks with speed and visual mods
  and has no conflicts here; in the other three modes only the
  1.00x multiplier applies. Deep links can preselect mods now, for
  example ?mods=FR&play=1. PL: FR standard 1.00x, cale combo widac
  od pierwszego obiektu, approach per obiekt, czas i judgement bez
  zmian. Tests 112/112.

- 2026-12-28: Score V2 mod. SV used to be missing, so every play
  scored ScoreV1 with no cap. SV now sits beside SW in song select
  at 1.00x in all four modes: the lazer standardised score, capped
  at 1,000,000 before other mod multipliers, split 700,000 combo
  portion and 300,000 accuracy portion. Each combo increment earns
  its combo over the triangular max-combo sum, so a full combo
  earns exactly 700,000, late combo is worth more than early combo
  and a break forfeits the high-combo tail; the accuracy portion is
  300,000 times earned accuracy weight over judgeable objects and
  ends at 300,000 times accuracy. Flat ScoreV1 points (slider
  ticks, spinner spins, taiko drumroll and swell, catch bananas)
  pay nothing under SV, which keeps the cap honest. Other mods
  multiply the capped total, so DT+SV SS is 1,120,000 and RX, AP
  or AT with SV stays 0. PL: SV wszystkie tryby 1.00x, cap
  1,000,000, 700k combo i 300k accuracy, flat punkty nie placa,
  inne mody mnoza cap. Tests 111/111.

- 2026-12-28: Swap mod. SW used to be missing, so a taiko chart
  could not flip its colours the lazer way. SW now sits beside ST
  in song select at 1.00x score: in Taiko every don becomes a kat
  and every kat becomes a don, large notes included, so the colour
  on screen and the key that judges it flip together, while timing,
  note count, large flags and drumroll and swell alternation stay
  untouched. SW stacks with speed and visual mods and has no
  conflicts here; in the other three modes only the 1.00x
  multiplier applies. PL: SW taiko 1.00x, don i kat zamienione
  razem z large, czas, liczba i alternacja drumroll/swell bez
  zmian. Tests 108/108.

- 2026-12-28: Strict Tracking mod. ST used to be missing, so a
  slider dropped mid-body could always be salvaged by re-entering
  the follow circle before the next tick. ST now sits beside BR in
  song select at 1.00x score: in Standard, once a slider head is
  hit, losing tracking at any moment before the tail, by releasing
  or leaving the follow circle, breaks combo at once and every
  remaining tick, repeat and the tail miss even if you re-enter
  held. Perfect tracking plays exactly nomod, a missed head never
  starts the slider so the usual tail salvage still works, and the
  head part already earned keeps the final judgement at least 50.
  ST stacks with speed and visual mods and has no conflicts here;
  in the other three modes only the 1.00x multiplier applies.
  PL: ST 1.00x, po trafieniu glowy slidera utrata trackingu lamie
  combo od razu i reszta tickow, repeatow i tail przepada mimo
  powrotu, perfekcyjny tracking jak nomod, miss glowy dalej
  pozwala uratowac tail. Tests 107/107.

- 2026-12-28: Barrel Roll mod. BR used to be missing, so a Standard
  playfield could not turn on a wheel the lazer way. BR now sits
  beside MU in song select at 1.00x score: in Standard the whole
  playfield, objects, sliders, spinner and follow points, turns one
  full revolution every 10 seconds around the centre, the cursor
  stays in screen space, taps and slider tracking inverse-rotate
  into playfield coordinates so hits land where objects appear,
  and chart timing and judgements are untouched. PL: BR 1.00x,
  cale pole gry obraca sie raz na 10s, kursor w miejscu ekranu,
  trafienia liczone po obrocie odwrotnym. Tests 106/106.

- 2026-12-28: Muted mod. MU used to be missing, so a play could not
  fade the music out the lazer way. MU now sits beside HO in song
  select in all four modes at 1.00x score: music volume fades
  linearly as combo grows and is silent at 100x, hitsounds stay at
  full volume so rhythm comes from your own hits, and a combo break
  restores full music at once. Imported audio and the builtin synth
  both fade, finish restores the setting. PL: MU 1.00x, muzyka
  cichnie z combo, cisza przy 100x, hitsoundy pelne, break przywraca.
  Tests 105/105.

- 2026-12-28: Hold Off mod. HO used to be missing, so a mania chart
  full of long notes could not be played taps only the lazer way.
  HO now sits beside RD in song select at 0.90x score: in Mania
  every hold, native long notes and sliders converted to holds
  alike, becomes a plain tap at its head time, with column, head
  timing and note count untouched. There is no body to hold and no
  tail release to time, the press judges at once, and an unhit note
  misses at the head OK edge instead of the old tail. HO stacks
  with MR, RD, FI and speed mods and has no conflicts here; in the
  other three modes only the 0.90x multiplier applies. PL: HO to
  mania 0.90x, holdy i slider-holdy jako tap na glowie, kolumna,
  czas i liczba bez zmian, bez taila, miss na head OK. Tests 104/104.

- 2026-12-28: Random mod. RD used to be missing, so a mania chart
  could not be shuffled the osu way. RD now sits beside MR in song
  select at 1.00x score: in Mania a seeded column permutation moves
  every original column to one new column for the whole play, with a
  fresh seed each play, so chords stay chords, holds move whole,
  timing is untouched and the shuffle is never identity above 1K.
  RD stacks with MR, FI and speed mods and has no conflicts; in the
  other three modes only the 1.00x multiplier applies. PL: RD to
  mania shuffle kolumn 1.00x, seed co gre, akordy i holdy w calosci,
  czas bez zmian, nigdy identity powyzej 1K. Tests 102/102.

- 2026-12-28: Mirror mod. MR used to be missing, so a mania chart
  could not be flipped the osu way. MR now sits beside AC in song
  select at 1.00x score: in Mania every note flips to the mirrored
  column, leftmost becomes rightmost, the centre column of an odd
  key count maps to itself, holds flip whole and timing is
  untouched. MR stacks with FI, HD and speed mods and has no
  conflicts; in the other three modes only the 1.00x multiplier
  applies. PL: MR to mania lustro 1.00x, kolumny flip L-R, srodek
  przy nieparzystych zostaje, holdy flip w calosci, czas bez zmian.
  Tests 100/100.

- 2026-12-28: Accuracy Challenge mod. AC used to be missing, so a
  play could not be failed for accuracy the lazer way. AC now sits
  beside FI in song select in all four modes at 1.00x score: the
  play fails as soon as 90 percent accuracy is unreachable even
  with every remaining object judged max, so one early 100 never
  instant fails and exactly 90 reachable stays alive. Taiko OK
  earns half, catch bananas and taiko drumrolls and swells never
  enter the count, mania PERFECT and GREAT earn full, EZ extra
  lives absorb an AC failure, and AC replaces NF, SD and PF in
  the mod toggle, with NF winning in `applyMods` so practice
  stays safe. PL: AC fail gdy 90% acc nieosiagalne nawet przy
  perfect reszcie, 1.00x, wyklucza NF, SD i PF, EZ life absorbuje.
  Tests 98/98.

- 2026-12-28: Daycore mod. DC used to be missing, so the pitch
  shifted Half Time variant could not be picked even though its
  mirror Nightcore shipped. DC now sits beside HT in song select
  in all four modes: same 0.75x speed, same effective AR and OD,
  same 0.30 score multiplier, and pitch lowered with the tempo as
  the only difference. Imported audio plays with pitch preservation
  off, the builtin synth melody and bass shift down by the speed
  factor, and pause resume keeps the shift. DC replaces HT, DT and
  NC in the mod toggle and never stacks with them in `applyMods`,
  so speed and score apply once. PL: DC to HT z obnizonym tonem,
  0.75x i 0.30 jak HT, nie laczy sie z HT, DT ani NC. Tests 96/96.

- 2026-12-28: Fade In mod. FI used to be missing, so the mania
  inverse of Hidden could not be picked even though the silver
  grade rule already knew it. FI now sits beside AT in song select
  at 1.00x score, the osu mania multiplier: in Mania a note is
  fully invisible for the top 35 percent of its fall, then fades
  in linearly and is opaque at the judgement line, hold bodies
  fade along their length so the tail stays hidden while the head
  is at the line, and a missed note stays visible falling away.
  FI and HD replace each other in the mod toggle and FI wins in
  `applyMods`, FI stacks with FL and speed mods, an S or SS with
  FI in Mania is silver SH or SSH, and in the other three modes
  only the 1.00x multiplier applies with no silver grade.
  PL: FI to mania odwrotnosc HD 1.00x, nuty niewidzialne u gory,
  fade in do linii, hold fade wzdluz, wyklucza HD, silver SH/SSH
  tylko w manii. Tests 96/96.

- 2026-12-28: Autoplay mod. AT used to be missing, so a map could
  not demo itself the osu way even with RX and AP both shipped. AT
  now sits beside AP in song select at 0.00x score, unranked: in
  Standard the game flies the cursor, clicks each head exactly on
  its time even when a frame lands late, holds sliders along the
  ball and circles spinners at the plain 477 RPM cap, so a coarse
  frame clock still plays a perfect demo with no input at all.
  Manual taps and aim are ignored, AT excludes RX, AP and SO in
  the mod toggle and in `applyMods`, combo, counts and HP play
  out but no score is earned, and in the other three modes only
  the 0.00x multiplier applies. PL: AT to pelne auto 0.00x, gra
  celuje, klika w punkt, trzyma slidery i kreci spinner 477 RPM,
  wejscie gracza ignorowane, wyklucza RX, AP i SO, score 0.
  Tests 95/95.

- 2026-12-28: Autopilot mod. AP used to be missing, so the
  click-only rhythm training play could not be picked at all. AP
  now sits beside RX in song select at 0.00x score, unranked like
  in osu: in Standard the cursor flies itself, arriving on each
  head before its hit window opens, following the slider ball and
  circling the spinner at 477 RPM, while your aim input is ignored
  and click timing is still yours. Holding through a circle never
  clicks it, a released slider is not followed, and no click is
  still a miss. AP excludes RX and SO in the mod toggle and in
  `applyMods`, the wiki incompatibilities. Combo, counts and HP
  play out but no score is earned, in the other three modes only
  the 0.00x multiplier applies. PL: AP to auto-kursor 0.00x,
  klikasz sam w rytm, trzymanie nie klika, slider trzeba trzymac,
  spinner 477 RPM, wyklucza RX i SO, score 0. Tests 94/94.

- 2026-12-28: Relax mod. RX used to be missing, so aim-only play
  could not be picked at all. RX now sits beside SO in song select
  at 0.00x score, unranked like in osu: in Standard the game clicks
  for you the moment your cursor is on a circle or slider head at
  or after its time, hovering early never clicks early, arriving
  late judges by arrival, and aiming elsewhere still misses.
  Sliders need aim only, no hold, spinners are held for you with
  doubled SPM, and manual taps do nothing. Combo, counts and HP
  play out but no score is earned. In Taiko, Catch and Mania only
  the 0.00x multiplier applies for now. PL: RX to auto-klik 0.00x,
  celujesz sam, slider bez trzymania, spinner SPM x2, score 0.
  Tests 93/93.

- 2026-12-28: Spun Out mod. SO used to be missing, so a spinner
  always had to be circled by hand. SO now sits beside PF in song
  select at 0.90x score: Standard spinners spin themselves at the
  wiki rate of 287 RPM with no cursor input read, full spins pay
  the usual 100 and 1100 past the clear, and a short spinner can
  still fall short of 300 the same way. SO is a Standard only mod
  in osu, so in Taiko, Catch and Mania it has no spinner to spin
  and only its multiplier applies. PL: SO to auto spinner 287 RPM,
  0.90x, kursor ignorowany, bonus 100 i 1100 po clearze, tylko
  Standard ma spinner. Tests 92/92.

- 2026-12-28: Flashlight mod. FL used to be missing, so the lit
  circle memorisation play could not be picked at all. FL now sits
  beside HD in song select in all four modes at 1.12x score: the
  playfield is black outside a soft lit circle on the focus point
  (cursor, catcher, taiko hit point, mania centre), the radius
  shrinks at 100x and again at 200x combo, returns to full size
  when the combo breaks and widens during breaks. FL stacks with
  HD like HDFL, and an S or SS with FL is silver SH or SSH through
  the existing silver grade rule. PL: FL to ciemnosc i kolo swiatla
  przy kursorze, 1.12x, mniejsze przy 100x i 200x combo, reset po
  breaku, laczy sie z HD, srebrne SH i SSH. Tests 91/91.

- 2026-12-28: Perfect mod. PF used to be missing, so an SS-or-quit
  play could not be picked at all. PF now sits beside SD in song
  select in all four modes at 1.00x score: any non-max judgement
  empties the HP bar at once, a Standard 100 or 50, a slider tick,
  head or tail miss through the under-300 final, a Taiko OK, a
  Mania judgement under PERFECT and a missed Catch small droplet,
  while caught Catch drops are max for their object and bananas
  never enter accuracy. EZ extra lives absorb PF failures in every
  mode, PF replaces SD and NF in the mod toggle, and NF wins in
  `applyMods` so Practice stays fail free. PL: PF to SS albo fail,
  1.00x, kazdy nie-max failuje, zycia EZ chronia, NF wyklucza PF.
  Tests 90/90.

- 2026-12-28: Sudden Death mod. SD used to be missing, so a play
  could not fail on the first miss the wiki way. SD now sits in
  song select in all four modes at 1.00x score: a missed circle or
  spinner, a missed slider tick or repeat, a taiko or mania MISS and
  a missed catch fruit or large droplet empty the HP bar at once,
  while a missed slider tail, small droplet or banana never does.
  EZ extra lives absorb SD misses in every mode, and SD and NF
  replace each other in the mod toggle, with NF winning in
  `applyMods` so Practice stays fail free. PL: SD to fail na
  pierwszym missie i ticku slidera, 1.00x, ogon slidera i mala
  kropla nie failuja, zycia EZ chronia, NF wyklucza SD.
  Tests 89/89.

- 2026-12-28: Nightcore mod. NC used to be missing, so the pitch
  shifted Double Time variant could not be picked at all. NC now sits
  beside DT in song select in all four modes: same 1.5x speed, same
  effective AR and OD, same 1.12 score multiplier, and pitch raised
  with the tempo as the only difference. Imported audio plays with
  pitch preservation off, the builtin synth melody and bass shift up
  by the speed factor, and previews reset pitch preservation. NC
  replaces DT and HT in the mod toggle and never stacks with them in
  `applyMods`, so speed and score apply once. PL: NC to DT z
  podniesionym tonem, 1.5x i 1.12 jak DT, nie laczy sie z DT ani HT.
  Tests 88/88.

- 2026-12-27: Music Pass songs and cosmetics work in Paw Rhythm.
  Paw Night, Mofumofu Rave and Aurora Anthem are original synth
  charts that unlock from the shared Pawverse save on the same
  device (or the ?unlock= bridge), locked songs stay visible with
  a link to the pass, and finishing a song grants Music Pass XP
  back in Pawverse. Owned Music Pass cosmetics now show in song
  select, equipped wrap, banner, style, skin and trail tint the
  combo colours and cursor trail in game, and the equipped emote
  shows on the results screen. Imported .osk combo colours still
  win over pass tints. All assets original, no osu! assets copied.
  PL: piosenki Music Pass odblokowuja sie z zapisu Pawverse,
  kosmetyki widac w wyborze piosenki, zalozone barwia combo i
  kursor, emotka na ekranie wynikow, XP wraca do Pawverse.

- 2026-12-27: Silver grades exist. An S or SS earned with Hidden
  used to show and store as plain gold S or SS, so an HD play was
  indistinguishable from a nomod one. `silverGrade` in `rhythm.js`
  now marks it silver the wiki way, stored as SH and SSH like the
  osu! API names them, in all four modes, painted silver on the
  results and stats screens, and counted in their own lifetime
  buckets instead of folded into S and SS. Only S and SS have a
  silver variant: an A with HD stays A, a fail stays F. Flashlight
  and Fade In are recognised by the rule but those mods do not ship
  yet, HD is the live path. PL: S i SS z Hidden to srebrne SH i SSH
  we wszystkich trybach, A z HD dalej jest A, statystyki licza
  srebrne osobno. Verified headless at 390x844, tests 83/83.

- 2026-12-27: Grades and Catch accuracy follow the real rules. The
  results screen used to grade Taiko, Catch and Mania by invented
  accuracy bands, so a perfect Taiko play earned only S, no mode
  except Standard could ever earn D, and Catch accuracy weighted a
  caught small droplet as one sixth of a fruit. `taikoGrade`,
  `catchGrade` and `maniaGrade` in `modes.js` now run the stable
  rules: Taiko grades by GREAT proportion (SS at 100 percent, S over
  90 percent GREAT with no misses, A at 80/90, B at 70/80, C over
  60, else D), Catch and Mania grade by pure accuracy bands (Catch
  S over 98, A over 94, B over 90, C over 85; Mania S over 95, A
  over 90, B over 80, C over 70), Catch accuracy is caught over
  total with bananas excluded, and Standard grade cutoffs are strict
  (exactly 90 percent 300s is A, not S). PL: oceny wg prawdziwych
  zasad per tryb, perfekcyjne taiko to SS, D istnieje, catch acc to
  zlapane przez wszystkie, dokladnie 90 procent 300 to A nie S.
  Verified headless at 390x844, tests 82/82.

- 2026-12-27: Taiko notes follow the real miss window lifecycle. A hit
  used to search a fixed 220 ms around any note and eat it as a MISS,
  so tapping 200 ms early destroyed a note that was still hittable,
  unhit notes lingered a fixed 180 ms regardless of OD and could
  swallow the hit meant for the next note in a dense stream, and
  judgement used the raw map OD so EZ, HR and DT changed nothing.
  `taikoNoteHit` and `taikoNoteUpdate` in `modes.js` now run the wiki
  windows on the effective OD: hitting before the MISS window does
  nothing and the note can still be hit on time, the wrong colour or
  the right colour in the miss band inside the window is a MISS, only
  the earliest unfinished object can be judged, and an unhit note
  misses when its MISS edge passes. PL: za wczesne uderzenie w taiko
  nic nie robi i nuta dalej czeka, zly kolor w oknie MISS to MISS,
  nieuderzona nuta znika na krawedzi okna MISS wg OD z modami.
  Verified headless at 390x844, tests 81/81.

- 2026-12-27: Slider tail follows the real lifecycle. The tail used to
  be judged from a stale last-move flag, and the final judgement added
  its own combo on top of the parts, so a missed tail still gained
  combo and a full slider counted one extra. `sliderJudge` and
  `sliderFollowing` in `rhythm.js` now run the wiki rules: head, ticks,
  repeats and tail each give one combo, the whole slider is 300 for
  all parts, 100 for at least half, 50 for at least one, MISS for
  none, tracking is read live at each part's own time (held, inside
  the 2.4x follow circle, releasing or leaving between parts costs
  nothing, re-entering salvages later parts), a tick or repeat miss is
  a slider break, a missed head can still salvage ticks and tail, and
  missing the tail only withholds its combo without breaking it. The
  tail cap and follow circle draw on screen, a broken slider centre line greys out.
  PL: ogon slidera to osobna czesc combo, puszczenie przed ogonem
  traci tylko jego combo i nie lamie combo, tick lamie combo, calosc
  300/100/50/MISS wg czesci. Verified headless at 390x844, tests 78/78.

- 2026-12-27: Mania long notes follow the real lifecycle. A hold used
  to be judged the moment the key came up, so releasing at the head
  farmed a MEH with no re-press, holding through the tail auto-judged
  a perfect release at the end time, and missing the head auto-missed
  the whole note. `maniaNotePress`, `maniaNoteRelease` and
  `maniaNoteUpdate` in `modes.js` now run the wiki rules: releasing
  before the tail early MEH edge breaks the hold and caps it at MEH
  but keeps it alive, re-pressing and holding the tail salvages that
  MEH, never re-pressing misses at the tail, a missed head can still
  salvage MEH on the tail, holding past the tail late OK edge misses,
  and tap notes miss once the late OK edge passes because late MEH
  hits are impossible (an early press inside the MISS window still
  consumes the note, a press before it does nothing). Broken holds
  draw grey with a white tail cap, and the help line says how to
  salvage. PL: dluga nuta w manii: puszczenie przed koncem lamie hold
  i ogranicza do MEH, mozna nacisnac znowu i uratowac MEH na ogonie,
  bez ponownego nacisniecia jest MISS, trzymanie za dlugo tez MISS,
  spoznione MEH nie istnieje. Verified headless at 390x844, tests 77/77.

- 2026-12-27: Spinner rotation follows the real rules. Spin credit
  used to sum absolute angle changes with no speed limit, so wiggling
  back and forth across the centre farmed full spins and the 1100
  bonus, and the full spin that crossed a fractional requirement paid
  1100 instead of 100. `updateSpinnerRotation` in `rhythm.js` now
  tracks signed rotation: reversing unwinds the partial rotation
  before reverse spins count again (progress is not lost), credited
  speed caps at the real 477 RPM maximum, releasing stops the spin
  being read so re-pressing credits no jump, and ScoreV1 pays 100 per
  full spin up to the clear and 1100 per full spin after it. The
  spinner HUD shows current RPM and CLEAR +1100 once cleared.
  PL: spinner liczy obroty w jedna strone, maks. 477 RPM, bonus 1100
  dopiero za pelne obroty po CLEAR, machanie tam i z powrotem daje 0.
  Verified headless at 390x844, tests 75/75.

- 2026-12-27: Catch banana showers and droplets follow the real
  generation rules. Bananas used to fall every 110 ms with none
  guaranteed at the spinner end, and small droplets were sampled every
  90 ms regardless of ticks and repeats, so they could land almost on
  a drop. `bananaShowerTimes` in `modes.js` now puts a banana at the
  spinner start and end and splits the duration into the smallest
  power of two segment count with 50 to 100 ms spacing (250 ms makes
  5 bananas, 800 ms makes 9, 801 ms makes 17), and
  `dropletTimesBetween` only fills gaps over 80 ms between juice
  stream anchors (start fruit, drops, repeat fruit, end fruit),
  subdivided evenly into intervals of at most 100 ms along the slider
  path. Hyperdash can now sit on a drop (large droplet), not only on
  fruit, and catching the target drop ends the hyperdash. Banana x
  placement stays a deterministic seeded approximation and fruit
  stacking on the plate stays simplified. Verified headless at
  360x740 and 740x360, tests 74/74.

- 2026-12-27: Taiko reads the real file now: large notes, drumrolls
  and swells. Taiko conversion used to ignore the beatmap and make
  every third object a kat, with sliders and spinners collapsing into
  one plain note, even though the tutorial promised big notes and
  drumrolls. `taikoNotes` in `modes.js` now follows the format: kat
  from the whistle or clap hitSound bit, large from the finish bit
  (drawn bigger, pays double on one correct hit), a slider becomes a
  drumroll bar with tick dots and a spinner becomes a swell with a
  hit counter. Drumroll and swell hits must alternate don and kat,
  each alternating hit scores a flat 300 without touching combo or
  accuracy, and a cleared swell pays a one time 1100 bonus. The
  builtin and practice maps author whistle and finish bits so their
  Taiko converts have a real pattern. One honest simplification
  stays: large notes do not need both don or both kat keys at once,
  Paw Rhythm has one key per side. Verified headless at 360x740 and
  740x360, tests 71/71.

- 2026-12-27: Practice song after How to play. The tutorial used to
  end at a Start playing button that only closed the card, leaving a
  new player to pick a full song cold. The last tutorial step and the
  main menu now lead into Paw Practice, a 15 second original beatmap
  (gentle circles, one slider, one spinner, AR5 OD2) with its own
  synthesized melody. Practice forces No Fail, never saves a score,
  also sits first in song select, converts to the other three modes,
  and deep links as `?practice=1`. Verified headless at 360x740 and
  740x360.

- 2026-12-27: Approach rings no longer cut at the edge, corner chrome
  respects safe areas (Osaka blockers). The ring used to be clipped to
  the 512x384 playfield and the playfield itself was fitted to the
  full viewport, so edge rings were cut flat. `drawApproach` no longer
  clips, and `playfieldRect` in `ui.js` reserves an osu style margin
  (24 by 52 playfield units) around the playfield for the 3x ring to
  paint into; draw and pointer input share that transform, while the
  editor keeps plain proportion mapping via `editorPoint`. Pause,
  the Import header, the HUD and the SZ badge now use
  `env(safe-area-inset-*)`, so rounded corners and the home indicator
  cannot cut them. Verified headless at 360x740 and 740x360,
  tests 64/64.

- 2026-12-27: Import validates files and reports real errors. A
  truncated or wrong `.osu` used to parse to an empty map and land in
  song select as a playable-looking entry with a silent preview, a
  `.osk` without `skin.ini` claimed success with default colours and
  then had its status overwritten by the blanket success line, one
  broken difficulty sank a whole `.osz`, the set selected its last
  difficulty instead of the first, and an empty `AudioFilename` could
  match a directory entry as the song audio. Now `importFileKind`,
  `parseImportedOsu`, `collectOszMaps`, `findOszAudio` and
  `parseImportedSkin` in `rhythm.js` reject unsupported extensions,
  empty or non-numeric difficulties and missing or empty `skin.ini`
  by file name, keep playable difficulties in archive order, report
  skipped ones and missing audio in the status line, and the file
  input clears itself so re-picking the same file after a failed
  import works. Stored imports are validated per entry on load.
  Verified headless at 360x740 and 740x360, tests 63/63.

- 2026-12-27: Mania multitouch releases only its own column. Any
  pointerup used to release every held column, so lifting one finger
  broke hold notes in other lanes, and a letterbox tap letting go did
  the same. Each finger and each keyboard key is now its own source
  in `createManiaInputTracker` (`modes.js`): a column presses once,
  stays held while any source holds it (two fingers, or finger plus
  key), and releases when the last source lets go. `pointercancel`
  releases the same way, so a lane cannot stick when the browser
  takes the touch over. Verified headless at 360x740 and 740x360,
  tests 57/57.

- 2026-12-27: Letterbox band taps no longer fire hits. On a portrait
  phone the painted title and combo bands are most of the screen, and
  a tap there mapped outside the 512x384 playfield yet still fired a
  taiko hit, clamped into an outer mania column, tapped in Standard,
  or dropped an editor object off-playfield. `insidePlayfield` in
  `ui.js` now gates pointer hits and editor placement to the real
  playfield, edges included. Catch dragging from the band stays
  allowed, so the finger can steer without covering the fruit.
  Verified headless at 360x740, tests 56/56.

- 2026-12-27: Portrait song title no longer squishes, and audio
  unlocks on the first gesture anywhere. The letterbox band title
  used canvas fillText maxWidth, which condenses glyphs sideways and
  crushed the long builtin title at 360px wide; `bandTitleLines` in
  `ui.js` now shrinks the font a little, then wraps long titles onto
  two balanced lines at a readable size, for the top, bottom and side
  bands. Audio: the first pointer, touch or key gesture calls
  `PawAudio.unlock()`, which creates or resumes the context (including
  the iOS interrupted state) and retries on later gestures until it
  is actually running, so music starts even after the startup screen
  auto-dismisses without a tap. Tones are dropped while suspended
  instead of piling onto frozen currentTime and bursting on resume.
  Verified headless at 360x740 and 740x360, tests 55/55.

- 2026-12-27: Letterbox deadspace is painted now, not blank. On a
  portrait phone the 512x384 playfield leaves big top and bottom
  bands, and wide landscape leaves side bands; those bands now carry
  a paw pattern with the song title above and the combo and mode
  below in portrait, and vertical PAW RHYTHM text down the sides in
  landscape (`letterboxBands` in `ui.js`). Bands thinner than 56px
  stay plain so nothing crowds the playfield, and an exact 4:3
  screen is unchanged. Verified headless at 360x740 and 740x360.

- 2026-12-27: Phone gameplay is fullscreen like osu!. The HUD, Pause
  button and help line used to stack above and below the canvas, so
  the letterboxed playfield shrank to a strip on phones, worst in
  landscape, and the SZ badge sat on top of the HUD judgement. HUD
  and a single small Pause button now overlay the canvas corners,
  the playfield gets the full viewport, Retry and Song select moved
  into the pause overlay with the help line, and the SZ badge hides
  while playing. The duplicate HUD judgement is gone, judgements
  already pop on the playfield.

- 2026-12-27: Default skin and animations, osu!lazer style. The lazer
  default Argon skin is drawn in code in ppy/osu (MIT), not shipped as
  images, so Paw Rhythm now paints its default skin procedurally the
  same way (`skin.js`): combo-colour hit circles with white rims and
  numbers, approach circles shrinking 3x to 1x with fade-in, slider
  bodies with white borders, follow circle and reverse arrows, animated
  spinner, cursor with trail, follow points, hit particles, judgement
  pop, miss shake, combo pulse and a 3-2-1 countdown. Gameplay is now
  fullscreen with the top bar hidden and the 512x384 playfield
  letterboxed to the real screen, fixing the squashed portrait layout
  with clipped approach circles. Pointer input inverts that same
  letterbox transform (`clientToPlayfield` in `ui.js`), so clicks and
  taps land where the object is drawn even with side bars on wide
  screens; mapping the full canvas instead made edge hits drift toward
  the centre. New osu!-style stats screen after every
  play: animated grade, score, accuracy, max combo, 300/100/50/miss
  bars, plus lifetime stats on this device (plays, total score, best
  and average accuracy, best combo, top grades), also from the main
  menu and song select Stats buttons, deep link `?ui=stats`. The Legacy
  image skin from ppy/osu-resources is CC BY-NC 4.0 and is not
  redistributed here, imported .osk skins still apply combo colours.

- 2026-12-26: Beatmap browse search no longer hangs on
  "Searching beatmapsets...". The old build fetched only the
  osu.direct mirror with no timeout, and that mirror can take far
  longer than a phone user will wait (Freedom Dive search reported
  stuck on a real phone). Search now tries public mirrors in order,
  hinai, catboy.best, then osu.direct, with an 8 second timeout
  each, falls through on HTTP errors, invalid data and empty
  results, shows which mirror is being tried, and offers Retry
  search if every mirror fails. Download and play uses the same
  mirror cascade with a longer timeout and checks the file really
  is a .osz before importing it locally. Verified live: Freedom
  Dive and Rockefeller Street both return 24 beatmapsets.

- 2026-12-26: Beatmap browsing like the osu! listing. Browse beatmaps
  from the main menu, the top bar or song select, search a title or
  artist (for example Rockefeller Street), filter by mode and status
  (Ranked, Loved, Qualified, Pending, Graveyard), sort by relevance,
  favourites, plays, newest or star rating, preview the song, then
  Download and play drops the set straight into your local library.
  Pressing Enter in the song select search also opens browsing, so a
  title that is not in your library yet is findable. Search uses
  public mirror APIs with timeout and fallback (see the newest News
  entry), debounced and cached, no login bypass, no scraping. The official osu! API search
  needs OAuth credentials and official downloads need a logged in
  session, so every card also links to the official beatmap page and
  a plain Download .osz link. Downloaded sets stay on your device,
  nothing is uploaded or redistributed by this repository.

- 2026-12-26: Paw Rhythm split out of Snake 3D as its own game and
  repository, extracted from the standalone route in snake-3d commit
  `a8005c9`. Catch and Mania added, so all four modes are playable:
  Standard, Taiko, Catch and Mania. Startup animation, main menu with
  music visualizer, song preview from imported beatmap audio, gameplay
  music sync and original synthesized hitsounds added. Browsers block
  audio before a tap, so music starts on the first tap or key press.

## Mode catalog

| Mode | Play | Judgement |
|---|---|---|
| Standard | Tap circles, hold sliders, circle spinners one way on the 512x384 playfield | 300 / 100 / 50 / Miss, hit windows 80-6*OD, 140-8*OD, 200-10*OD ms, spinner max 477 RPM, 100 per full spin, 1100 after CLEAR, slider parts head/tick/repeat/tail, tail miss loses only its combo |
| Taiko | F don, J kat, or tap left and right, large notes, drumrolls and swells alternate | GREAT / OK / MISS, windows 50-3*OD and piecewise OK, large pays double, roll and swell hits 300, swell clear bonus 1100 |
| Catch | Move the catcher, Shift dash at twice walk speed, red hyperfruit grants hyperdash | Fruit 300, large droplet 30 and combo, small droplet 10, banana 1100 |
| Mania | Column keys, hold notes, release at the tail, break caps at MEH and re-press salvages it, 1K to 10K layouts, native key count from CS | PERFECT 320 / GREAT 300 / GOOD 200 / OK 100 / MEH 50 / MISS, windows by OD, no late MEH, fixed convert windows |

First run shows a six-step How to play tutorial (welcome, Standard
including sliders and spinners, Taiko, Catch, Mania, tips) once, then
the main menu How to play button reopens it any time. Skip or finish
marks it seen on this device. The last step offers the 15 second
Practice song (No Fail, score not saved), also on the main menu and
first in song select.

Full flow: startup animation, main menu, song select, gameplay, pause,
results. Menu and preview music plays imported beatmap audio from the
preview point, or original synthesized Paw Rhythm music for builtin maps.
Hitsounds are original synthesized samples for every mode.

Every mode shares song select with search, difficulty carousel, beatmap
panel with AR OD CS HP, mods EZ NF HT DC HR DT NC HD FL SD PF SO RX AP AT FI AC MR RD HO MU BR ST SW SV FR BU GR DF TC WG DP RP MG CN, pause, stats screen with grade,
counts and lifetime totals, local scores per map, mode and mods, settings for offset,
volume, background dim and keybinds, and editor basics with .osu export.

## Browse and download beatmaps

Open `?ui=browse&q=Freedom%20Dive`, `?ui=browse&q=Rockefeller%20Street`
or tap Browse beatmaps.
Cards show cover, title, artist, mapper, status, favourites, plays
and difficulty stars per mode. Preview plays the official public
preview, Download and play fetches the .osz from the mirror, unzips
it locally and adds every difficulty plus its audio to song select.

## Import

- `.osu` single difficulty, any of the four native modes. Selecting a map
  switches to its native mode, and every map can also be played as a
  convert in the other modes.
- `.osz` beatmap set with difficulties and audio, played locally.
- `.osk` skin, combo colours and slider colours applied. Skin images are
  not rendered, see honest gaps in `docs/mechanics.md`.
- Broken files fail loudly at import: unsupported extension, a
  difficulty with no hit objects, a set with no playable difficulty
  or a skin without `skin.ini` names the file and the problem instead
  of adding an empty entry. A set with one broken difficulty imports
  the rest and says what was skipped, and a set whose audio file is
  missing warns that the preview will be silent.

## Controls

- Standard: mouse, touch, Z and X by default, rebindable.
- Taiko: F don and J kat by default, rebindable, tap halves on touch.
- Catch: Left and Right arrows or Z and X, Shift dash, drag on touch.
- Mania: 1K is Space, 2K is F J, 3K adds Space, 4K is D F J K, 5K adds
  Space, 6K is S D F J K L, 7K adds Space, 8K is A S D F J K L
  Semicolon, 9K adds Space. Tap columns on touch. Scroll speed and
  key count (1K to 9K) in Settings, or pick a key mod in song select.

## Develop

Zero build step, plain HTML and ES modules.

```sh
npm test
npm run serve
```

Then open http://localhost:8000/ . Deep links: `?mode=catch&play=1`,
`?mode=mania&play=1`, `?ui=editor`, `?ui=settings`, `?ui=browse&q=Rockefeller%20Street`,
`?results=1`.

## Honest gaps

See `docs/mechanics.md`. In short: no online scores, pp,
storyboard, skin images or hitsound samples, editor is basics only, taiko
large taiko notes pay double on one hit instead of needing both keys, catch banana x placement and mania convert
column generation are simplified, HP passive drain is approximated.

## Licence

MIT, see `LICENSE`. Attribution for studied mechanics in `NOTICE.md`.
