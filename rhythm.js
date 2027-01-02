// Paw Rhythm standard mechanics, ported from the osu! ruleset numbers:
// osu! wiki judgement / approach rate / ScoreV1 / file format pages and the
// ppy/osu FOSS source (MIT licence, see docs/mechanics.md). Formulas are
// factual mechanics; no code, assets, beatmaps, skins or music are copied.
// Tap judges timing when the cursor is on a circle, holding follows
// sliders, circling spins spinners. Snake 3D links here, it is not embedded.
// Imported beatmaps and skins are user files, played locally, never uploaded
// or redistributed by the game.

export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lerp=(a,b,t)=>a+(b-a)*t;

// ---- core osu! formulas -------------------------------------------------
// Hit windows (half width, ms): 300 = 80-6*OD, 100 = 140-8*OD, 50 = 200-10*OD
export function hitWindows(od){return{great:80-6*od,ok:140-8*od,meh:200-10*od}}
export function judgeCircle(errorMs,od){
  const w=hitWindows(od),e=Math.abs(errorMs);
  if(e<=w.great)return{great:300,label:'300'};
  if(e<=w.ok)return{great:100,label:'100'};
  if(e<=w.meh)return{great:50,label:'50'};
  return{great:0,label:'MISS'};
}
// osu!taiko windows: GREAT 50-3*OD, OK and MISS piecewise
export function taikoWindows(od){
  return{great:50-3*od,ok:od<=5?120-8*od:110-6*od,miss:od<=5?135-8*od:120-5*od};
}
export function judgeTaiko(errorMs,od){
  const w=taikoWindows(od),e=Math.abs(errorMs);
  if(e<=w.great)return{great:300,label:'GREAT'};
  if(e<=w.ok)return{great:150,label:'OK'};
  return{great:0,label:'MISS'};
}
// Approach rate: preempt (approach circle lifetime) and fade-in time.
// Full opacity is reached at 2/3 of preempt; approach shrinks 3x to 1x.
export function preemptMs(ar){return ar<5?1200+120*(5-ar):1200-150*(ar-5)}
export function fadeInMs(ar){return preemptMs(ar)*2/3}
export function arFromPreempt(ms){return ms>1200?5-(ms-1200)/120:5+(1200-ms)/150}
// Circle size radius in osu!pixels on the 512x384 playfield
export function circleRadius(cs){return 54.4-4.48*cs}
// Slider velocity: scoringDistance = 100 * SliderMultiplier * SV multiplier,
// velocity = scoringDistance / beatLength (osu!pixels per ms)
export function sliderVelocity(sliderMultiplier,svMultiplier,beatLength){
  return 100*sliderMultiplier*svMultiplier/beatLength;
}
export function sliderSpanMs(length,velocity){return length/velocity}
// Spinner: minimum spins per second by OD, required = seconds*sps + 0.5
export function spinnerSpinsPerSecond(od){return od<5?1.5+0.2*od:1.25+0.25*od}
export function spinnerRequired(od,durationMs){
  return durationMs/1000*spinnerSpinsPerSecond(od)+0.5;
}
export function spinnerJudge(spins,required){
  if(spins>=required)return 300;
  if(spins>=required-1)return 100;
  if(spins>=required*0.25)return 50;
  return 0;
}
// Real spinner rotation: 477 RPM is the maximum achievable spin speed,
// changing direction does not lose progress but the partial rotation
// unwinds before reverse rotation starts counting again, and releasing
// stops the spin being read. ScoreV1 pays 100 per full spin up to the
// clear and 1100 per full spin after it, so the full spin that crosses
// a fractional requirement still pays 100 and the next one pays 1100.
// The old code summed absolute angle changes with no speed cap, so
// wiggling back and forth across the centre farmed spins and bonus.
export const SPINNER_MAX_RPM=477;
export function spinnerFullSpinScore(fullSpins,required){
  return fullSpins>Math.ceil(required)?1100:100;
}
// Advance one spinner object by a cursor sample. Returns score gained.
// State lives on the object: spins (full plus partial), fullSpins,
// partialAngle (signed, toward the next full spin), spinRpm.
export function updateSpinnerRotation(o,time,x,y,held,rpmMultiplier=1){
  if(!held||time<o.time||time>o.endTime){
    o.lastAngle=null;o.lastSpinTime=null;o.spinRpm=0;return 0;
  }
  const ang=Math.atan2(y-192,x-256);
  if(o.lastAngle===null||o.lastAngle===undefined
    ||o.lastSpinTime===null||o.lastSpinTime===undefined){
    o.lastAngle=ang;o.lastSpinTime=time;return 0;
  }
  const dt=time-o.lastSpinTime;
  if(dt<=0)return 0;
  let delta=ang-o.lastAngle;
  while(delta>Math.PI)delta-=2*Math.PI;
  while(delta<-Math.PI)delta+=2*Math.PI;
  o.lastAngle=ang;o.lastSpinTime=time;
  const maxDelta=SPINNER_MAX_RPM*rpmMultiplier/60*2*Math.PI*dt/1000;
  delta=clamp(delta,-maxDelta,maxDelta);
  o.spinRpm=Math.abs(delta)/(2*Math.PI)/(dt/60000);
  o.partialAngle=(o.partialAngle||0)+delta;
  let gained=0;
  while(Math.abs(o.partialAngle)>=2*Math.PI-1e-9){
    o.partialAngle-=Math.sign(o.partialAngle)*2*Math.PI;
    o.fullSpins=(o.fullSpins||0)+1;
    gained+=spinnerFullSpinScore(o.fullSpins,o.requiredSpins);
    if(Math.abs(o.partialAngle)<1e-9)o.partialAngle=0;
  }
  o.spins=(o.fullSpins||0)+Math.abs(o.partialAngle)/(2*Math.PI);
  return gained;
}
export function accuracy(counts){
  const total=counts.n300+counts.n100+counts.n50+counts.nMiss;
  if(!total)return 100;
  return (counts.n300*300+counts.n100*100+counts.n50*50)/(total*300)*100;
}
// Stable grade cutoffs are strict: over 90 percent 300s for S (at most
// 1 percent 50s, no misses), so exactly 90 percent 300s with no misses
// is an A, not an S. A is over 80 percent 300s with no misses or over
// 90 percent with misses, B likewise at 70/80, C over 60, else D.
export function gradeFor(counts){
  const acc=accuracy(counts),total=counts.n300+counts.n100+counts.n50+counts.nMiss;
  if(!total)return'D';
  if(acc===100)return'SS';
  const r=counts.n300/total;
  if(counts.nMiss===0&&r>.9&&counts.n50/total<=.01)return'S';
  if((r>.8&&counts.nMiss===0)||r>.9)return'A';
  if((r>.7&&counts.nMiss===0)||r>.8)return'B';
  if(r>.6)return'C';
  return'D';
}
// Silver grades: an S or SS earned with Hidden (or Flashlight, or Fade
// In in mania) is the same grade marked silver, stored as SH / SSH the
// way the osu! API names them. Only S and SS have a silver variant, so
// an A with HD stays a plain A and a fail stays F. FI works in every mode, so
// the caller drops it from the mod list outside mania before asking.
export function silverGrade(grade,mods=[]){
  const set=new Set(mods);
  if((grade==='SS'||grade==='S')&&(set.has('HD')||set.has('FL')||set.has('FI')))
    return grade+'H';
  return grade;
}
export function isSilverGrade(grade){return grade==='SSH'||grade==='SH'}
// ScoreV1: hit value scaled by combo and difficulty multiplier, tick 10,
// repeat and tail 30, spinner spin 100 and 1100 after completion.
export function difficultyMultiplier({hp,cs,od,objectCount,drainSeconds}){
  const density=clamp(objectCount/Math.max(1,drainSeconds)*8,0,16);
  return Math.round((hp+cs+od+density)/38*5);
}
export function scoreV1Hit(hitValue,comboBefore,diffMult,modMult=1){
  return Math.round(hitValue*(1+(Math.max(0,comboBefore-1)*diffMult*modMult)/25));
}
// Score V2 (SV, 1.00x, all modes): the lazer standardised score.
// The total caps at 1,000,000 before other mod multipliers: 700,000
// combo portion plus 300,000 accuracy portion. Each combo increment
// earns comboAfter / (maxCombo*(maxCombo+1)/2) of the combo portion,
// so a full combo earns exactly 700,000, later combo is worth more
// than early combo, and a break forfeits the high-combo tail. The
// accuracy portion is 300,000 * earned / totalJudgeable, where earned
// is accuracy weight in object units (300 = 1, 100 = 1/3, taiko OK =
// 1/2, catch caught = 1, mania PERFECT/GREAT = 1, see
// accuracyProgress), so it ends at 300,000 * accuracy and never goes
// down mid-play. Flat ScoreV1 points (slider ticks, spinner spins,
// taiko drumroll/swell, catch bananas) pay nothing under SV, which
// is what keeps the cap honest. Other mods still multiply the capped
// total, so DT+SV SS is 1,120,000 and RX/AP/AT+SV stays 0.
export const SCORE_V2_MAX=1000000,SCORE_V2_COMBO=700000,
  SCORE_V2_ACCURACY=300000;
export function createScoreV2(maxCombo,totalJudgeable){
  return{maxCombo:Math.max(0,Math.floor(maxCombo)||0),
    totalJudgeable:Math.max(0,Math.floor(totalJudgeable)||0),
    comboPortion:0};
}
export function scoreV2AddCombo(tracker,comboAfter){
  if(!tracker||tracker.maxCombo<1)return 0;
  const gain=SCORE_V2_COMBO*Math.max(0,comboAfter)/
    (tracker.maxCombo*(tracker.maxCombo+1)/2);
  tracker.comboPortion=Math.min(SCORE_V2_COMBO,tracker.comboPortion+gain);
  return gain;
}
export function scoreV2Score(tracker,earned,modMult=1){
  if(!tracker)return 0;
  const acc=tracker.totalJudgeable>0
    ?SCORE_V2_ACCURACY*clamp((earned||0)/tracker.totalJudgeable,0,1):0;
  return Math.round(Math.min(SCORE_V2_MAX,tracker.comboPortion+acc)*
    Math.max(0,modMult));
}

// ---- mods ---------------------------------------------------------------
export const MODS={
  EZ:{name:'Easy',score:.5},NF:{name:'No Fail',score:.5},
  HT:{name:'Half Time',score:.3,speed:.75},
  DC:{name:'Daycore',score:.3,speed:.75,pitchShift:true},
  HR:{name:'Hard Rock',score:1.06},
  DT:{name:'Double Time',score:1.12,speed:1.5},
  NC:{name:'Nightcore',score:1.12,speed:1.5,pitchShift:true},
  HD:{name:'Hidden',score:1.06},FL:{name:'Flashlight',score:1.12},
  SD:{name:'Sudden Death',score:1},
  PF:{name:'Perfect',score:1},SO:{name:'Spun Out',score:.9},
  RX:{name:'Relax',score:0},AP:{name:'Autopilot',score:0},
  AT:{name:'Autoplay',score:0},FI:{name:'Fade In',score:1},
  AC:{name:'Accuracy Challenge',score:1},
  MR:{name:'Mirror',score:1},RD:{name:'Random',score:1},
  HO:{name:'Hold Off',score:.9},MU:{name:'Muted',score:1},
  BR:{name:'Barrel Roll',score:1},ST:{name:'Strict Tracking',score:1},
  SW:{name:'Swap',score:1},SV:{name:'Score V2',score:1},
  FR:{name:'Freeze Frame',score:1},BU:{name:'Bubbles',score:1},
  GR:{name:'Grow',score:1},DF:{name:'Deflate',score:1},
  TC:{name:'Traceable',score:1.02},WG:{name:'Wiggle',score:1},
  DP:{name:'Depth',score:1},RP:{name:'Repel',score:1},
  MG:{name:'Magnetised',score:1},
  CN:{name:'Cinema',score:0},SY:{name:'Synesthesia',score:1},
  BL:{name:'Blinds',score:1.12},SI:{name:'Spin In',score:1},
  AL:{name:'Alternate',score:1},SG:{name:'Single Tap',score:1},
  IN:{name:'Invert',score:1},NR:{name:'No Release',score:.9},
  CO:{name:'Cover',score:1},NP:{name:'No Spin',score:.9},
  '1K':{name:'1 Key',score:1},'2K':{name:'2 Keys',score:1},
  '3K':{name:'3 Keys',score:1},'4K':{name:'4 Keys',score:1},
  '5K':{name:'5 Keys',score:1},'6K':{name:'6 Keys',score:1},
  '7K':{name:'7 Keys',score:1},'8K':{name:'8 Keys',score:1},
  '9K':{name:'9 Keys',score:1},'10K':{name:'10 Keys',score:1},
  AD:{name:'Approach Different',score:1},
  WU:{name:'Wind Up',score:1},
  WD:{name:'Wind Down',score:1},
  AS:{name:'Adaptive Speed',score:1},
  BM:{name:'Bloom',score:1},
  DA:{name:'Difficulty Adjust',score:1},
  TD:{name:'Touch Device',score:1},
  RF:{name:'Rotten Fruits',score:.1},
  CL:{name:'Classic',score:1},
  TP:{name:'Target Practice',score:1},
  FF:{name:'Floating Fruits',score:1},
  MF:{name:'Moving Fast',score:1},
  SR:{name:'Simplified Rhythm',score:.6},
  CS:{name:'Constant Speed',score:1},
  NS:{name:'No Scope',score:1},
  DS:{name:'Dual Stages',score:1},
  TR:{name:'Transform',score:1},
};
// Custom rate (lazer per-mod setting): DT and NC accept a clock
// rate of 1.01x to 2.00x (default 1.50x), HT and DC accept 0.50x
// to 0.99x (default 0.75x), instead of the fixed stable rates.
// The score multiplier moves in 0.1 rate steps the wiki way:
// DT/NC gain 0.02x per step from the 1.12x default band, HT/DC
// gain 0.10x per step from the 0.30x default band (0.50x rate is
// 0.10x score, 0.90x rate is 0.50x score). A missing or broken
// rate keeps the default, never NaN speed.
export function normalizeCustomRate(mods=[],rate=null){
  const set=new Set(mods);
  const fast=set.has('DT')||set.has('NC');
  const slow=set.has('HT')||set.has('DC');
  if(!fast&&!slow)return null;
  const fallback=fast?1.5:.75;
  const r=Number(rate);
  if(rate===null||rate===undefined||!Number.isFinite(r))return fallback;
  return fast?clamp(r,1.01,2):clamp(r,.5,.99);
}
export function customRateScore(mods=[],rate=null){
  const set=new Set(mods);
  const r=normalizeCustomRate(mods,rate);
  if(r===null)return null;
  const band=Math.floor(r*10+1e-9);
  if(set.has('DT')||set.has('NC'))
    return Math.round((1.12+(band-15)*.02)*100)/100;
  return Math.round((.3+(band-7)*.1)*100)/100;
}
export function rateReadout(speed=1){
  return 'RATE '+Number(speed).toFixed(2)+'x';
}
// Effective difficulty after mods, the way osu! applies them: HR/EZ scale
// the difficulty values first, then DT/HT scale time, which moves AR and OD
// through the preempt and hit-window formulas.
export function applyMods(difficulty,mods=[],adjust=null,mirrorAxis=null,rate=null,noScopeHiddenAt=null){
  const set=new Set(mods);
  // Nightcore is the pitch shifted Double Time variant, not a second
  // speed mod stacked on it: NC wins over DT and HT, so speed and the
  // 1.12 score multiplier apply once, with pitchShift as the only
  // difference from DT.
  // Daycore is the pitch shifted Half Time variant, the mirror of
  // Nightcore: DC wins over HT, DT and NC, so the 0.75 speed and
  // 0.30 score multiplier apply once, pitch lowered as the only
  // difference from HT.
  if(set.has('DC')){set.delete('HT');set.delete('DT');set.delete('NC')}
  if(set.has('NC')){set.delete('DT');set.delete('HT');set.delete('DC')}
  // Sudden Death and No Fail contradict each other: NF wins, which
  // also keeps Practice (forced NF) from failing a new player out.
  // Perfect is the stricter Sudden Death variant (SS or quit), so it
  // replaces SD and NF wins over it the same way.
  if(set.has('NF')){set.delete('SD');set.delete('PF');set.delete('AC')}
  // Accuracy Challenge fails the play itself, so it cannot stack
  // with the other fail mods SD and PF either; AC wins over them.
  if(set.has('AC')){set.delete('SD');set.delete('PF')}
  if(set.has('PF'))set.delete('SD')
  // Touch Device is the System mod lazer awards a play made on a
  // touch device, 1.00x, no gameplay change. It cannot stack with
  // the mods that play or aim for you (AT, CN, AP) or with Bloom,
  // whose cursor growth assumes a pointer; the wiki lists all four
  // incompatible. TD wins if a caller passes them together anyway;
  // the live touch award in index.html never adds TD over them.
  if(set.has('TD')){set.delete('AT');set.delete('CN');
    set.delete('AP');set.delete('BM')}
  // Autopilot moves the cursor for you and you click: it cannot stack
  // with Relax (that would be full autoplay) or Spun Out, the wiki
  // incompatibilities. AP wins if a caller passes all three anyway.
  if(set.has('AP')){set.delete('RX');set.delete('SO')}
  // Autoplay is Relax plus Autopilot at once: the game aims, clicks,
  // holds sliders and spins, so it cannot stack with RX, AP or SO.
  // AT wins if a caller passes them together anyway.
  if(set.has('AT')){set.delete('RX');set.delete('AP');set.delete('SO')}
  // Fade In is the inverse of Hidden: notes start invisible and
  // fade in on the way to the judgement line instead of fading out.
  // The two cannot stack; FI wins if a caller passes both anyway.
  if(set.has('FI'))set.delete('HD')
  // Deflate is the opposite of Grow and the wiki lists them
  // incompatible: DF wins if a caller passes both anyway.
  if(set.has('DF'))set.delete('GR')
  // Traceable hides the hit circles themselves and leaves only the
  // approach circles, so it cannot stack with Hidden (which removes
  // approach circles) or Grow/Deflate (which replace them with size
  // change); the wiki lists all three incompatible. TC wins anyway.
  if(set.has('TC')){set.delete('HD');set.delete('GR');set.delete('DF')}
  // Wiggle moves the objects themselves, so Autoplay cannot also
  // drive the play; the wiki lists AT incompatible. WG wins anyway.
  if(set.has('WG'))set.delete('AT')
  // Depth scales and fades objects in from far away, so it cannot
  // stack with the other size mods Grow and Deflate. DP wins anyway.
  if(set.has('DP')){set.delete('GR');set.delete('DF')}
  // Repel pushes objects away from the cursor itself, so Autoplay
  // cannot also drive the play; the wiki lists AT incompatible.
  // RP wins anyway, same as Wiggle.
  if(set.has('RP'))set.delete('AT')
  // Magnetised pulls objects toward the cursor, the exact opposite
  // of Repel, so the two cannot stack and Autoplay cannot drive
  // the play either. MG wins if a caller passes them anyway.
  if(set.has('MG')){set.delete('AT');set.delete('RP')}
  // Cinema is Autoplay as a film: the game plays the map itself
  // and the HUD is hidden, at 0.00x. It replaces AT and cannot
  // stack with the manual-assist mods RX, AP or SO, nor with
  // WG, RP or MG, which all exclude an autoplay-driven cursor.
  // CN wins if a caller passes them together anyway.
  if(set.has('CN')){set.delete('AT');set.delete('RX');set.delete('AP');
    set.delete('SO');set.delete('WG');set.delete('RP');set.delete('MG')}
  // Blinds covers the playfield with shutters above and below the
  // cursor, the same obfuscation family as Flashlight, and the wiki
  // lists the two incompatible. BL wins if a caller passes both.
  if(set.has('BL'))set.delete('FL')
  // Spin In replaces approach circles with the circle itself spinning
  // and scaling in, so it cannot stack with the mods that hide or
  // resize that same circle: HD, TC, GR, DF and DP. SI wins anyway.
  if(set.has('SI')){set.delete('HD');set.delete('TC');set.delete('GR');
    set.delete('DF');set.delete('DP')}
  // Alternate forces every judged tap onto a different input channel
  // (key 1, key 2, mouse) than the previous judged tap; Single Tap is
  // its opposite, locking the whole play to the first channel used.
  // The two cannot stack, and neither can stack with the mods that
  // click for you: AL wins over SG and RX, AT and CN win over both.
  // Autopilot still clicks by hand, so it stacks with both.
  if(set.has('AT')||set.has('CN')){set.delete('AL');set.delete('SG')}
  if(set.has('AL')){set.delete('SG');set.delete('RX')}
  if(set.has('SG'))set.delete('RX');
  // Invert turns mania notes into gap-filling holds; Hold Off does
  // the opposite, so the two cannot stack. IN wins anyway.
  if(set.has('IN'))set.delete('HO');
  // No Release judges mania holds by the head only, so it cannot
  // stack with Hold Off (no holds left) or Invert (holds everywhere
  // whose releases are the point). NR wins if passed together.
  if(set.has('NR')){set.delete('HO');set.delete('IN')}
  // Cover hides the top of the mania lanes behind an opaque cover,
  // the same reading-area family as Fade In, Hidden and Flashlight,
  // and the wiki lists all three incompatible. CO wins anyway.
  if(set.has('CO')){set.delete('FI');set.delete('HD');set.delete('FL')}
  // No Spin auto-completes spinners with no bonus, so it cannot stack
  // with Spun Out, which auto-spins them for bonus. NP wins anyway.
  // NP is a local code: in lazer NS is No Scope, added below.
  if(set.has('NP'))set.delete('SO')
  // Mania key mods (1K to 10K) force the column count for this play,
  // overriding the settings selector; only one count can apply, the
  // last one a caller passes wins if several arrive anyway. In the
  // other three modes only the 1.00x multiplier applies.
  // Approach Different only changes how the approach circle shrinks,
  // so it cannot stack with the mods that remove or replace that
  // circle: HD, TC, GR, DF and SI. AD wins if passed together.
  if(set.has('AD')){set.delete('HD');set.delete('TC');set.delete('GR');
    set.delete('DF');set.delete('SI')}
  // Wind Up ramps playback rate from 1.00x at the first object to
  // 1.50x at the end of the map, so it cannot stack with the fixed
  // speed mods DT, NC, HT and DC. WU wins if passed together.
  if(set.has('WU')){set.delete('DT');set.delete('NC');
    set.delete('HT');set.delete('DC')}
  // Wind Down is the mirror ramp, 1.00x down to 0.50x, so it also
  // cannot stack with DT, NC, HT, DC or WU. WD wins if passed together.
  if(set.has('WD')){set.delete('DT');set.delete('NC');
    set.delete('HT');set.delete('DC');set.delete('WU')}
  // Adaptive Speed lets the rate follow accuracy, so it cannot
  // stack with any fixed or ramped speed mod, nor with the mods
  // that play for you (AT, CN), whose accuracy is not the player's.
  // AS wins if passed together.
  if(set.has('AS')){set.delete('DT');set.delete('NC');
    set.delete('HT');set.delete('DC');set.delete('WU');
    set.delete('WD');set.delete('AT');set.delete('CN')}
  // Bloom grows the cursor itself until it covers the objects under
  // it, the opposite obfuscation to Flashlight shrinking the lit
  // area around it; the wiki lists the two incompatible. BM wins.
  if(set.has('BM'))set.delete('FL')
  // No Scope hides the cursor or catcher as combo grows, the exact
  // opposite of Bloom growing it; the wiki lists Bloom incompatible
  // with No Scope. NS wins if a caller passes both anyway.
  if(set.has('NS'))set.delete('BM')
  // Difficulty Adjust replaces the map difficulty values with the
  // player's own AR, OD, CS and HP, so it cannot stack with HR or
  // EZ, which scale those same values. DA wins if passed together.
  // Only finite adjust values apply, each clamped to 0-10; a missing
  // or broken value keeps the map value, never NaN difficulty.
  if(set.has('DA')){set.delete('HR');set.delete('EZ')}
  // Rotten Fruits inverts Catch judgement: dodging fruit scores and
  // catching it misses, so a cursor driven for you cannot play it;
  // the wiki lists Autoplay and Cinema incompatible. RF wins if a
  // caller passes them together anyway.
  if(set.has('RF')){set.delete('AT');set.delete('CN')}
  // Classic is the stable behaviour bundle, 1.00x: the wiki lists
  // only Strict Tracking incompatible (ST is a lazer-only tracking
  // rule classic play never had). CL wins if passed together anyway.
  if(set.has('CL'))set.delete('ST')
  // Target Practice judges Standard circles by aim distance, so the
  // wiki incompatibilities SD, DA and RD apply, and a cursor driven
  // for you (AT, CN) would centre every target. TP wins anyway.
  if(set.has('TP')){set.delete('SD');set.delete('DA');set.delete('RD');
    set.delete('AT');set.delete('CN')}
  // Moving Fast inverts Catch dash: dashing is the default and
  // holding dash slows to walk speed, so a cursor driven for you
  // (AT, CN) or mouse-follow Relax cannot play it; the wiki lists
  // all three incompatible. MF wins if passed together anyway.
  if(set.has('MF')){set.delete('AT');set.delete('CN');set.delete('RX')}
  // Transform slides every Standard object in from a rotating
  // direction, so it cannot stack with the other object-motion
  // mods WG, MG, RP, FR and DP; the wiki lists all five. TR wins.
  if(set.has('TR')){set.delete('WG');set.delete('MG');set.delete('RP');
    set.delete('FR');set.delete('DP')}
  // Mirror flips Standard objects and Catch fruit horizontally
  // (mania columns already flipped), 1.00x. In osu! the wiki lists
  // Hard Rock incompatible, since HR already flips the playfield;
  // MR wins if a caller passes both anyway.
  if(set.has('MR'))set.delete('HR')
  const keyMods=[...mods].filter(k=>
    ['1K','2K','3K','4K','5K','6K','7K','8K','9K','10K'].includes(k));
  keyMods.slice(0,-1).forEach(k=>set.delete(k));
  let{hp,cs,od,ar}=difficulty;
  if(set.has('DA')&&adjust){
    if(Number.isFinite(adjust.hp))hp=clamp(adjust.hp,0,10);
    if(Number.isFinite(adjust.cs))cs=clamp(adjust.cs,0,10);
    if(Number.isFinite(adjust.od))od=clamp(adjust.od,0,10);
    if(Number.isFinite(adjust.ar))ar=clamp(adjust.ar,0,10);
  }
  if(set.has('HR')){cs=Math.min(10,cs*1.3);ar=Math.min(10,ar*1.4);
    od=Math.min(10,od*1.4);hp=Math.min(10,hp*1.4)}
  if(set.has('EZ')){cs/=2;ar/=2;od/=2;hp/=2}
  const speed=normalizeCustomRate([...set],rate)??1;
  if(speed!==1){
    ar=clamp(arFromPreempt(preemptMs(ar)/speed),0,11);
    od=clamp((80-hitWindows(od).great/speed)/6,0,11);
  }
  let scoreMultiplier=1;
  const rateScore=customRateScore([...set],rate);
  for(const m of set)if(MODS[m])scoreMultiplier*=
    rateScore!==null&&['DT','NC','HT','DC'].includes(m)
      ?rateScore:MODS[m].score;
  return{...difficulty,hp,cs,od,ar,speed,scoreMultiplier,
    mods:[...set],noFail:set.has('NF'),hidden:set.has('HD'),
    nightcore:set.has('NC'),daycore:set.has('DC'),
    pitchShift:set.has('NC')||set.has('DC'),
    suddenDeath:set.has('SD'),perfect:set.has('PF'),
    flashlight:set.has('FL'),spunOut:set.has('SO'),relax:set.has('RX'),
    autopilot:set.has('AP'),autoplay:set.has('AT')||set.has('CN'),cinema:set.has('CN'),fadeIn:set.has('FI'),
    accuracyChallenge:set.has('AC'),mirror:set.has('MR'),
    mirrorAxis:normalizeMirrorAxis(mirrorAxis),
    random:set.has('RD'),holdOff:set.has('HO'),muted:set.has('MU'),
    barrelRoll:set.has('BR'),strictTracking:set.has('ST'),
    swap:set.has('SW'),scoreV2:set.has('SV'),freezeFrame:set.has('FR'),
    bubbles:set.has('BU'),grow:set.has('GR'),deflate:set.has('DF'),
    traceable:set.has('TC'),wiggle:set.has('WG'),depth:set.has('DP'),
    repel:set.has('RP'),magnetised:set.has('MG'),synesthesia:set.has('SY'),
    blinds:set.has('BL'),spinIn:set.has('SI'),
    alternate:set.has('AL'),singleTap:set.has('SG'),invert:set.has('IN'),
    noRelease:set.has('NR'),cover:set.has('CO'),noSpin:set.has('NP'),
    maniaKeys:keyMods.length?parseInt(keyMods[keyMods.length-1],10):0,
    approachDifferent:set.has('AD'),windUp:set.has('WU'),windDown:set.has('WD'),
    adaptiveSpeed:set.has('AS'),bloom:set.has('BM'),
    difficultyAdjust:set.has('DA'),touchDevice:set.has('TD'),
    rottenFruits:set.has('RF'),classic:set.has('CL'),
    targetPractice:set.has('TP'),floatingFruits:set.has('FF'),
    movingFast:set.has('MF'),simplifiedRhythm:set.has('SR'),
    constantSpeed:set.has('CS'),noScope:set.has('NS'),
    noScopeHiddenAt:normalizeNoScopeHiddenAt(noScopeHiddenAt),
    dualStages:set.has('DS'),transform:set.has('TR'),
    rateAdjust:rateScore!==null};
}

// Flashlight: only a lit circle around the focus point stays visible,
// the rest of the playfield is black with a soft edge. The circle
// shrinks at 100x and again at 200x combo and returns to full size
// when the combo breaks; during a break it widens to near full screen.
export function flashlightRadius(combo=0,inBreak=false){
  if(inBreak)return 340;
  return combo>=200?95:combo>=100?130:175;
}
// Live readout drawn at the top of the playfield in every mode, like
// HIDDEN and BLOOM: the name plus the current lit radius, so the
// combo tiers and the break widening are visible as they happen.
export function flashlightReadout(combo=0,inBreak=false){
  return 'FLASHLIGHT '+flashlightRadius(combo,inBreak);
}
// Blinds (BL, 1.12x, ranked in lazer): shutters cover the playfield
// above and below the focus point in every mode (cursor, taiko hit
// point, catcher, mania judgement line), leaving a horizontal lit
// band centred on it. The band half-height is 120 osu!pixels,
// shrinks to 90 at 100x combo and 60 at 200x like Flashlight, returns
// to full when the combo breaks and opens to the whole 384 tall
// playfield (half-height 192) during a break. Timing, positions and
// judgements are untouched; incompatible with FL, see applyMods.
export function blindsHalfHeight(combo=0,inBreak=false){
  if(inBreak)return 192;
  const c=Number.isFinite(combo)?Math.max(0,combo):0;
  return c>=200?60:c>=100?90:120;
}
// Live readout at the playfield top in every mode, like FLASHLIGHT:
// the name plus the current band half-height, so the combo tiers
// and the break opening are visible as they happen.
export function blindsReadout(combo=0,inBreak=false){
  return 'BLINDS '+blindsHalfHeight(combo,inBreak);
}
// Bloom (BM, 1.00x, every mode): the focus point blooms as combo
// grows, 1.00x at 0 combo rising linearly to 3.00x at 100 combo and
// staying there, so a long combo hides what is under it. Standard
// scales the drawn cursor (ring, trail and core); taiko blooms a
// disc over the hit point, catch scales the drawn catcher plate
// and body, and mania blooms a disc over each receptor on the
// judgement line. A combo break shrinks it back at once; timing,
// positions and judgements are untouched (the catch width and the
// mania columns judge nomod, only the drawing grows).
// Incompatible with FL, see applyMods.
export const BLOOM_MAX_SCALE=3;
export function bloomScale(combo=0){
  const c=Number.isFinite(combo)?Math.max(0,combo):0;
  return 1+(BLOOM_MAX_SCALE-1)*Math.min(1,c/100);
}
// Live readout at the playfield top in every mode, like BLINDS:
// the name plus the current bloom scale, so the growth and the
// combo-break shrink are visible as they happen.
export function bloomReadout(combo=0){
  return 'BLOOM '+bloomScale(combo).toFixed(2)+'x';
}
// No Scope (NS, 1.00x, Standard and Catch in lazer): the cursor or
// catcher fades out progressively as combo grows and is fully hidden
// at the hidden-at combo (lazer customisation 0 to 50, default 10).
// Breaking combo restores full visibility at once because combo is
// back to 0, and visibility is temporarily restored during breaks.
// Judgement, positions and timing never move, only the drawing
// fades. In Taiko and Mania only the 1.00x multiplier and the
// readout apply. Incompatible with Bloom, see applyMods.
export const NO_SCOPE_HIDDEN_AT=10;
export const NO_SCOPE_HIDDEN_AT_MAX=50;
// Hidden-at customisation (lazer per-mod setting): the player picks
// the combo at which the cursor or catcher is fully hidden, 0 (hidden
// from the first object) to 50, default 10, whole combo steps. A
// missing or broken value keeps the default, never NaN alpha.
export function normalizeNoScopeHiddenAt(value=null){
  if(value===null||value===undefined||value==='')return NO_SCOPE_HIDDEN_AT;
  const v=Number(value);
  if(!Number.isFinite(v))return NO_SCOPE_HIDDEN_AT;
  return clamp(Math.round(v),0,NO_SCOPE_HIDDEN_AT_MAX);
}
export function noScopeAlpha(combo=0,hiddenAt=NO_SCOPE_HIDDEN_AT,inBreak=false){
  if(inBreak)return 1;
  const c=Number.isFinite(combo)?Math.max(0,combo):0;
  const h=normalizeNoScopeHiddenAt(hiddenAt);
  if(h===0)return 0;
  return 1-Math.min(1,c/h);
}
// Live readout at the playfield top in every mode, like BLOOM: the
// name, the current cursor visibility percent and the chosen
// hidden-at combo, so the fade, the combo-break restore, the break
// restore and the customisation itself are visible as they happen.
export function noScopeReadout(combo=0,inBreak=false,hiddenAt=NO_SCOPE_HIDDEN_AT){
  const h=normalizeNoScopeHiddenAt(hiddenAt);
  return 'NO SCOPE '+Math.round(noScopeAlpha(combo,h,inBreak)*100)+'% @'+h;
}
// Touch Device (TD, 1.00x, System, every mode): lazer awards it
// automatically when a play is made on a touch device, so the score
// records how it was played; timing, positions and judgements are
// untouched. A touch pointerdown during a play adds TD to that
// play's active mods (HUD label plus TOUCH DEVICE readout); mouse,
// pen and keys never award it, and it never lands over AT, CN, AP
// or BM, the wiki incompatibilities. Picking TD by hand in song
// select works too. Returns a new mods array, unchanged when the
// award does not apply or TD is already there.
export const TOUCH_DEVICE_EXCLUDES=['AT','CN','AP','BM'];
export function withTouchDevice(mods=[],pointerType){
  const list=[...mods];
  if(pointerType!=='touch'||list.includes('TD')
    ||TOUCH_DEVICE_EXCLUDES.some(m=>list.includes(m)))return list;
  return [...list,'TD'];
}
// Live readout at the playfield top in every mode, like BLOOM: the
// name alone, TD has no value to show, it only marks the play.
export function touchDeviceReadout(){
  return 'TOUCH DEVICE';
}
// Rotten Fruits (RF, 0.10x, Catch only, unranked in lazer): the fruit
// has gone bad, so judgement inverts - dodging an object scores,
// combo and accuracy exactly like catching it nomod, and catching it
// is a miss that breaks combo and drains HP. Fruit and droplets draw
// in an off-brown tint, hyperfruit still flashes red and a dodged
// hyperfruit still grants its hyperdash. Bananas stay bonus only,
// caught for 1100, dodged for nothing, never a miss either way. In
// the other three modes only the 0.10x multiplier applies. The
// inversion itself lives in catchJudge in modes.js; incompatible
// with AT and CN, see applyMods.
export function rottenFruitsReadout(){
  return 'ROTTEN FRUITS';
}
// Classic (CL, 1.00x, every mode, ranked in lazer): stable behaviour.
// Honest scope for this engine: nomod here already is classic for the
// slider head (only the MEH window is needed, head accuracy never
// counts, the whole slider is judged once by parts hit), for the
// slider tail (no leniency, tracking is read at the end time) and
// for spinners (100 per full spin, 1100 bonus after the clear), so
// CL keeps those and does not fake a second copy of them. What CL
// really changes in Standard is the note lock and the head display:
// while a slider is still sliding no later object accepts a tap at
// all, where nomod lets the next head be hit mid-slider, and a hit
// slider head shows no 300/100/50 judgement burst, only its combo,
// the one judgement appearing at the slider end like stable. In the
// other three modes only the 1.00x multiplier and the readout apply.
// Incompatible with ST, see applyMods.
export function classicReadout(){
  return 'CLASSIC';
}
// Target Practice (TP, 1.00x, Standard): hit circles are targets and
// the judgement reads aim distance from the centre in three rings
// instead of tap timing: inner third 300, middle third 100, outer
// third 50. The tap still has to land inside the MEH timing window
// and inside the circle, so a wild early tap never scores. Sliders
// and spinners keep nomod judgement; in the other three modes only
// the 1.00x multiplier and the readout apply. Incompatible with SD,
// DA, RD, AT and CN, see applyMods.
export function targetPracticeJudge(dist,radius){
  if(!(radius>0)||dist>radius)return{label:'MISS',great:0};
  if(dist<=radius/3)return{label:'300',great:300};
  if(dist<=radius*2/3)return{label:'100',great:100};
  return{label:'50',great:50};
}
export function targetPracticeReadout(){
  return 'TARGET PRACTICE';
}
// Floating Fruits (FF, 1.00x, Catch only, unranked in lazer): the
// fruit floats on the way down, bobbing above and below its nomod
// fall line in a sine whose phase comes from its x position, so
// neighbouring fruit bob out of step. Judgement uses the floated
// position, not the nomod line: an object is caught or missed when
// its floated centre reaches the plate, which shifts the judged
// moment by the bob converted through the fall speed (at most about
// 85ms at the default preempt). Amplitude stays under the fall
// speed so the floated centre still moves down monotonically and
// every object judges exactly once. Bananas and droplets float too.
// In the other three modes only the 1.00x multiplier and the
// readout apply. No incompatible mods.
export const FLOATING_FRUITS_AMPLITUDE=24;
export function floatingFruitsOffset(tMs,x=0){
  return FLOATING_FRUITS_AMPLITUDE*Math.sin(tMs/220+x/64);
}
// Judged moment shift in ms for a floated object: positive when the
// bob holds it above the plate past its nomod time, negative when
// the bob dips it onto the plate early. plateY and preemptMs are
// the catch fall geometry (340px over the preempt window).
export function floatingFruitsShiftMs(tMs,x,preempt,plateY=340){
  return -floatingFruitsOffset(tMs,x)*preempt/plateY;
}
export function floatingFruitsReadout(){
  return 'FLOATING FRUITS';
}
// Moving Fast (MF, 1.00x, Catch only, unranked in lazer): dashing
// by default, slow down. The catcher moves at dash speed (twice
// walk speed) with no input held, and holding the dash key or
// pointer slows it to walk speed for fine placement, the exact
// inverse of nomod. Hyperdash still multiplies on top. In the
// other three modes only the 1.00x multiplier and the readout
// apply. Incompatible with AT, CN and RX.
export function movingFastDash(dashHeld,movingFast){
  return movingFast?!dashHeld:!!dashHeld;
}
export function movingFastReadout(dashing){
  return 'MOVING FAST '+(dashing?'DASH':'WALK');
}
// Simplified Rhythm (SR, 0.60x, taiko only, unranked in lazer):
// tricky rhythms become simpler ones. Lazer defaults convert 1/6
// patterns to 1/4 (1/3 to 1/2 and 1/8 to 1/4 are opt-in and off),
// so a taiko note snapped to a pure 1/6 or 5/6 of its beat moves
// to the nearest 1/4 snap (1/4 or 3/4). Notes on 1/3 and 2/3 stay,
// because that conversion is off by default, and every other snap
// is untouched. No incompatible mods. In the other three modes
// only the 0.60x multiplier and the readout apply.
export function simplifiedRhythmTime(time,timing=[]){
  let tp=null;
  for(const t of timing||[]){
    if(t.uninherited&&t.beatLength>0&&t.time<=time)tp=t;
    else if(t.time>time)break;
  }
  if(!tp)tp=(timing||[]).find(t=>t.uninherited&&t.beatLength>0);
  const beat=tp?tp.beatLength:500,origin=tp?tp.time:0;
  const phase=((time-origin)%beat+beat)%beat;
  for(const k of[1,5]){
    if(Math.abs(phase-beat*k/6)<=4)
      return Math.round(time-phase+beat*(k===1?1:3)/4);
  }
  return time;
}
export function simplifiedRhythmReadout(){
  return 'SIMPLIFIED RHYTHM';
}
// Constant Speed (CS, 1.00x, mania only): mania scroll normally
// follows the map slider velocity, so a 2.0x SV section scrolls
// notes twice as fast and a 0.5x section half as fast, the way
// lazer scrolls mania. CS pins the scroll to a constant speed by
// ignoring SV. maniaScrollMs is the signed scroll distance, in
// milliseconds of fall time, from song time `from` to a note at
// `to`: piecewise integral of SV over the interval (SV from the
// inherited timing points, reset to 1 by a red line), or the plain
// time gap under CS. Judgement times never move, only drawing.
// No incompatible mods. Other modes: only 1.00x and the readout.
export function maniaScrollMs(from,to,timing=[],constantSpeed=false){
  if(constantSpeed||!timing||!timing.length)return to-from;
  const lo=Math.min(from,to),hi=Math.max(from,to);
  const cuts=[lo,...timing.map(tp=>tp.time).filter(x=>x>lo&&x<hi),hi]
    .sort((a,b)=>a-b);
  let total=0;
  for(let i=0;i+1<cuts.length;i++){
    const sv=timingAt({timing},cuts[i]).sv;
    total+=(cuts[i+1]-cuts[i])*Math.min(10,Math.max(.1,sv));
  }
  return to>=from?total:-total;
}
export function constantSpeedReadout(){
  return 'CONSTANT SPEED';
}
// Dual Stages (DS, 1.00x, mania converts only): a second stage
// beside the first, every converted note judged on both stages,
// so a 4K convert plays as 4K+4K. Native mania maps keep one
// stage, the wiki convert-only rule. No incompatible mods.
// Other modes: only 1.00x and the readout.
export function dualStagesReadout(baseKeys=4){
  const k=Math.min(5,Math.max(1,Math.round(baseKeys)||4));
  return 'DUAL STAGES '+k+'K+'+k+'K';
}
// Fade In (every mode, 1.00x): a note is fully invisible for the top
// 35 percent of its fall toward the judgement line, then fades in
// linearly and is fully opaque at the line, so reading time is cut
// without hiding the receptor or the moment of the hit itself. Past
// the line a missed note stays opaque while it falls away.
export function fadeInAlpha(y,lineY){
  if(!(lineY>0))return 1;
  return clamp((y-lineY*.35)/(lineY*.65),0,1);
}
// Fade In outside Mania: Standard objects, taiko beats and catch
// fruit stay invisible while more than 65 percent of the approach
// window is left (the mania top 35 percent of the fall), then fade
// in linearly and are fully opaque at the hit moment, staying
// opaque past it. Timing and judgements are nomod; FI wins over
// HD and CO excludes FI, see applyMods.
export function fadeInWindowAlpha(timeLeftMs,windowMs){
  if(!Number.isFinite(timeLeftMs)||!(windowMs>0))return 1;
  return clamp((.65-timeLeftMs/windowMs)/.65,0,1);
}
// Hidden outside Standard (HD, 1.06x): mania keys, taiko beats and
// catch fruit fade out on the way in, the same curve Standard uses:
// fully opaque when the object appears (timeLeft = window), fading
// linearly to invisible at 40 percent of the window left, and staying
// invisible through the hit moment, so the last stretch is read from
// memory. Timing and judgements are nomod; FI wins over HD, see
// applyMods, and CO already excludes HD in song select.
export function hiddenAlpha(timeLeftMs,windowMs){
  if(!Number.isFinite(timeLeftMs)||!(windowMs>0))return 1;
  return clamp(1-(windowMs-timeLeftMs)/(windowMs*.6),0,1);
}
// Cover (CO, mania only, 1.00x, ranked in lazer): an opaque cover
// hides the top 40 percent of the fall area above the judgement
// line, so notes emerge from under its bottom edge instead of being
// readable from the top of the lanes. The judgement line, receptors
// and HUD sit below the cover and stay untouched; timing and
// judgements are nomod. Incompatible with FI, HD and FL, see
// applyMods. In the other three modes only the 1.00x multiplier
// applies.
export const COVER_FRACTION=.4;
export function coverHeight(lineY){
  if(!(lineY>0)||!Number.isFinite(lineY))return 0;
  return lineY*COVER_FRACTION;
}
export function coverRect(left,width,lineY){
  const w=Number.isFinite(width)&&width>0?width:0;
  return {x:Number.isFinite(left)?left:0,y:0,width:w,
    height:coverHeight(lineY)};
}
// Muted (1.00x, all modes): music volume fades linearly as combo
// grows and is silent at 100x, hitsounds stay at full volume so the
// player keeps the rhythm from their own hits. A combo break (0x)
// restores full music at once; negative or non-finite combo is 0x.
export function mutedMusicFactor(combo=0){
  const c=Number.isFinite(combo)?Math.max(0,combo):0;
  return clamp(1-c/100,0,1);
}
// Barrel Roll (1.00x, every mode, unranked in lazer): the whole
// playfield sits on a wheel and turns one full revolution every
// 10 seconds of song time around the playfield centre, objects,
// sliders, spinner and follow points together, and in taiko,
// catch and mania the lane, fruit, catcher and columns turn the
// same way. The cursor stays in screen space, so a screen point
// is inverse-rotated into playfield coordinates for taps, slider
// tracking, catcher target, mania column and taiko side, and the
// logical cursor is rotated back out for drawing. Keys judge as
// nomod. Timing, positions in the chart and judgements are
// untouched; only where things appear moves.
export const BARREL_ROLL_PERIOD_MS=10000;
export function barrelRollAngle(timeMs=0){
  if(!Number.isFinite(timeMs))return 0;
  const f=((timeMs%BARREL_ROLL_PERIOD_MS)+BARREL_ROLL_PERIOD_MS)
    %BARREL_ROLL_PERIOD_MS/BARREL_ROLL_PERIOD_MS;
  return f*Math.PI*2;
}
export function barrelRollPoint(point,angle){
  const dx=point.x-256,dy=point.y-192;
  const c=Math.cos(angle),s=Math.sin(angle);
  return{x:256+dx*c-dy*s,y:192+dx*s+dy*c};
}
// Live readout at the playfield top in every mode, like SYNESTHESIA:
// the name plus the current wheel angle in whole degrees, so the
// turn is readable even at the upright moment.
export function barrelRollReadout(timeMs=0){
  return 'BARREL ROLL '+Math.round(barrelRollAngle(timeMs)*180/Math.PI)%360;
}
// Accuracy Challenge (1.00x): fail as soon as the target accuracy
// is unreachable even if every remaining object is judged max, the
// lazer maximum achievable mode. earned and judged are in object
// units (a 100 earns 1/3), total is every judgeable object. One
// early 100 on a long map never instant fails; the play ends only
// when perfect rest still lands under the target. Exactly at the
// target is still alive.
export const ACCURACY_CHALLENGE_MIN=90;
export function accuracyChallenge(earned,judged,total,
    min=ACCURACY_CHALLENGE_MIN){
  if(!(total>0))return{maxAchievable:100,failed:false};
  const maxAchievable=(earned+Math.max(0,total-judged))/total*100;
  return{maxAchievable,failed:judged>0&&maxAchievable<min-1e-9};
}
// Freeze Frame (FR, 1.00x, Standard only, unranked in lazer): every
// object in a combo appears at the same moment, as soon as the first
// object of that combo would appear (its hit time minus preempt), so
// the whole combo is on screen to memorise while approach circles
// still arrive per object and carry the timing. A combo starts at a
// number 1 object (newCombo or the first object as fallback); a
// spinner is its own combo start when numbered 1, like any object.
// Timing, positions and judgements are untouched; only the appear
// time moves earlier, never later than nomod.
export function freezeFrameAppearTimes(objects=[],preempt=0){
  const out=[];let comboStart=null;
  objects.forEach((o,i)=>{
    if(i===0||o.number===1||(o.number==null&&o.newCombo))
      comboStart=o.time;
    out.push(comboStart-preempt);
  });
  return out;
}
// Bubbles (BU, 1.00x, every mode, unranked in lazer): every
// judged object leaves one bubble at its own position, combo colour
// when hit and black when missed, so a play reads back as a trail of
// coloured and black bubbles. The bubble rises and wobbles while it
// fades over 1200 ms; timing, score and judgements are untouched.
// A spinner bubbles from the playfield centre. In the other three
// modes only the 1.00x multiplier applies.
export const BUBBLE_LIFE_MS=1200;
export function bubbleSpawn(x,y,color,hit){
  return{x,y,color:hit?(color||'#ff66aa'):'#000000',hit:!!hit};
}
export function bubbleAt(bubble,ageMs){
  const f=clamp(ageMs/BUBBLE_LIFE_MS,0,1);
  return{x:bubble.x+Math.sin(f*Math.PI*3)*10,y:bubble.y-90*f,
    r:10+16*f,alpha:.75*(1-f),color:bubble.color,hit:bubble.hit,
    alive:ageMs<BUBBLE_LIFE_MS};
}
// Grow (GR, 1.00x here, Standard only, unranked in lazer): hit
// objects start at a quarter of their circle size when they appear
// and grow linearly to full size exactly at their hit time, with no
// approach circles, so size itself carries the timing. The judged
// radius is the drawn radius: an early tap on the ring a full-size
// circle would have covered misses the still-small object, a tap at
// or after the hit time judges at full radius like nomod. Sliders
// grow the same way up to their head time, then track nomod. Timing
// and judgements are untouched; other modes only get 1.00x.
export const GROW_START_SCALE=.25;
export function growScale(time,objectTime,preempt){
  if(!(preempt>0))return 1;
  const f=clamp(1-(objectTime-time)/preempt,0,1);
  return GROW_START_SCALE+(1-GROW_START_SCALE)*f;
}
// Deflate (DF, 1.00x here, Standard only, unranked in lazer): the
// opposite of Grow. Hit objects appear at four times their circle
// size and deflate linearly to full size exactly at their hit time,
// with no approach circles, so size itself carries the timing. The
// judged radius is the drawn radius: an early tap far outside the
// full-size circle still hits the still-large object, a tap at or
// after the hit time judges at full radius like nomod. Sliders
// deflate the same way up to their head time, then track nomod.
// Timing and judgements are untouched; other modes only get 1.00x.
export const DEFLATE_START_SCALE=4;
export function deflateScale(time,objectTime,preempt){
  if(!(preempt>0))return 1;
  const f=clamp(1-(objectTime-time)/preempt,0,1);
  return DEFLATE_START_SCALE+(1-DEFLATE_START_SCALE)*f;
}
// Traceable (TC, 1.02x, Standard only, ranked in lazer): hit circles
// and slider heads are invisible, numbers included, and only their
// approach circles show, shrinking to exactly the judged radius at
// the hit time, so the approach ring itself is the target to trace.
// Follow points hide too, they would give positions away. Slider
// bodies, balls, tails and spinners stay visible so a slider can
// still be followed once started. Judged radius, timing and
// judgements are nomod; other modes only get the 1.02x multiplier.
// Incompatible with HD, GR and DF, see applyMods.
export function traceableCircleAlpha(traceable,fade=1){
  return traceable?0:fade;
}
// Wiggle (WG, 1.00x here, Standard only, unranked in lazer): hit
// objects just will not stay still. Each circle and slider sways as
// one rigid body along its own direction, 16 osu!pixels either way
// on a 360 ms period, direction and phase seeded from the charted
// time and position so the same map wiggles the same way every
// play. The drawn position is the judged position: taps, slider
// tracking and the autopilot cursor all read the offset, while
// timing, radius and judgements stay nomod. Spinners stay centred.
// Incompatible with AT; other modes only get the 1.00x multiplier.
export const WIGGLE_AMPLITUDE=16,WIGGLE_PERIOD_MS=360;
export function wiggleOffset(time,o){
  if(!o||o.kind==='spinner'||!Number.isFinite(time))return{x:0,y:0};
  const seed=((o.time*31+(o.x||0)*17+(o.y||0)*13)%360+360)%360;
  const dir=seed*Math.PI/180;
  const s=Math.sin(2*Math.PI*(time-o.time)/WIGGLE_PERIOD_MS+dir)
    *WIGGLE_AMPLITUDE;
  return{x:Math.cos(dir)*s,y:Math.sin(dir)*s};
}
export function wigglePos(time,o,wiggle=true){
  const off=wiggle?wiggleOffset(time,o):{x:0,y:0};
  return{x:o.x+off.x,y:o.y+off.y};
}
// Depth (DP, 1.00x here, Standard only, unranked in lazer): hit
// objects approach from far away. A circle or slider head is drawn
// at 0.35x circle size and 0.25 alpha when it appears, then scales
// and fades linearly to full size and full alpha exactly at its hit
// time, so depth itself carries the timing beside the approach
// circle, which still shrinks to the full judged radius. Unlike
// Grow and Deflate the judged radius stays nomod full size the
// whole way: only the drawing is distant, never the target.
// Sliders gain depth up to their head time, then track nomod.
// Timing and judgements are untouched; other modes only get 1.00x.
// Incompatible with GR and DF, see applyMods.
export const DEPTH_START_SCALE=.35,DEPTH_START_ALPHA=.25;
export function depthState(time,objectTime,preempt){
  if(!(preempt>0))return{scale:1,alpha:1};
  const f=clamp(1-(objectTime-time)/preempt,0,1);
  return{scale:DEPTH_START_SCALE+(1-DEPTH_START_SCALE)*f,
    alpha:DEPTH_START_ALPHA+(1-DEPTH_START_ALPHA)*f};
}

// Repel (RP, 1.00x here, Standard only, unranked in lazer): hit
// objects flee the cursor. Within 180 osu!pixels of the charted
// centre an object is pushed directly away from the cursor by
// (1 - d/180) * 24 px, so the push is strongest up close, 24 px
// with the cursor dead on the centre (deterministically +x there,
// since away has no direction), and fades to nothing at 180 px.
// The judged centre is therefore never closer than 24 px to the
// cursor, inside the 36.48 px CS4 radius, so a tap on the charted
// centre hits while an edge tap can be pushed out of the circle.
// A circle or slider moves as one rigid body by its head offset.
// The drawn position is the judged position: taps and slider
// tracking read the same offset the drawing used, so the target
// is the repelled centre, never the charted one. The autopilot
// cursor aims at the charted centre: chasing the repelled centre
// would push it further away, while the charted centre sits
// inside the repelled circle, so its click lands.
// Spinners stay centred; timing, radius and judgements are nomod.
// Incompatible with AT; other modes only get the 1.00x multiplier.
export const REPEL_RADIUS=180,REPEL_MAX_PUSH=24;
export function repelOffset(o,cursor){
  if(!o||o.kind==='spinner'||!cursor
    ||!Number.isFinite(o.x)||!Number.isFinite(o.y)
    ||!Number.isFinite(cursor.x)||!Number.isFinite(cursor.y))
    return{x:0,y:0};
  const dx=o.x-cursor.x,dy=o.y-cursor.y,d=Math.hypot(dx,dy);
  if(d>=REPEL_RADIUS)return{x:0,y:0};
  const push=(1-d/REPEL_RADIUS)*REPEL_MAX_PUSH;
  if(d===0)return{x:push,y:0};
  return{x:dx/d*push,y:dy/d*push};
}
export function repelPos(o,cursor,repel=true){
  const off=repel?repelOffset(o,cursor):{x:0,y:0};
  return{x:o.x+off.x,y:o.y+off.y};
}
// Magnetised (MG, 1.00x here, Standard only, unranked in lazer):
// hit objects are drawn to the cursor, the mirror of Repel. Within
// 180 osu!pixels of the charted centre an object is pulled directly
// toward the cursor by (1 - d/180) * 24 px, capped at d itself so
// the centre never overshoots past the cursor and a cursor dead on
// the centre pulls nothing. A far edge tap 50 px off centre pulls
// the judged centre about 17 px toward the tap, inside the CS4
// radius, where nomod would miss. A circle or slider moves as one
// rigid body by its head offset. The drawn position is the judged
// position: taps and slider tracking read the same offset the
// drawing used. The autopilot cursor aims at the charted centre,
// where the pull is zero, so its click lands dead on. Spinners
// stay centred; timing, radius and judgements are nomod.
// Incompatible with AT and RP; other modes only get 1.00x.
export const MAGNETISED_RADIUS=180,MAGNETISED_MAX_PULL=24;
export function magnetisedOffset(o,cursor){
  if(!o||o.kind==='spinner'||!cursor
    ||!Number.isFinite(o.x)||!Number.isFinite(o.y)
    ||!Number.isFinite(cursor.x)||!Number.isFinite(cursor.y))
    return{x:0,y:0};
  const dx=cursor.x-o.x,dy=cursor.y-o.y,d=Math.hypot(dx,dy);
  if(d===0||d>=MAGNETISED_RADIUS)return{x:0,y:0};
  const pull=Math.min(d,(1-d/MAGNETISED_RADIUS)*MAGNETISED_MAX_PULL);
  return{x:dx/d*pull,y:dy/d*pull};
}
export function magnetisedPos(o,cursor,magnetised=true){
  const off=magnetised?magnetisedOffset(o,cursor):{x:0,y:0};
  return{x:o.x+off.x,y:o.y+off.y};
}
// Transform (TR, 1.00x, Standard only, unranked in lazer):
// "Everything rotates. EVERYTHING." Each object appears offset
// from its charted centre by (preempt - fadeIn) / 2 osu!pixels
// (preempt/6 here, fadeIn being 2/3 of preempt) in direction
// theta, then eases InOutSine onto the centre exactly at its hit
// time, the lazer MoveTo over the preempt. Theta starts at 0 and
// advances by fadeIn/1000 radians per object in chart order
// (assigned as transformTheta in createRhythmState), so the entry
// direction rotates object by object. A slider moves as one rigid
// body by its head offset, spinners stay centred. The drawn
// position is the judged position, like Wiggle. Timing, radius
// and judgements are nomod; other modes only the 1.00x multiplier
// and readout. Incompatible with WG, MG, RP, FR, DP, see applyMods.
export function transformOffset(time,o,preempt){
  if(!o||o.kind==='spinner'||!(preempt>0)||!Number.isFinite(time))
    return{x:0,y:0};
  const f=clamp((time-(o.time-preempt))/preempt,0,1);
  const remain=1-(1-Math.cos(Math.PI*f))/2;
  const dist=preempt/6*remain,theta=o.transformTheta||0;
  return{x:Math.cos(theta)*dist,y:Math.sin(theta)*dist};
}
export function transformPos(time,o,preempt,transform=true){
  const off=transform?transformOffset(time,o,preempt):{x:0,y:0};
  return{x:o.x+off.x,y:o.y+off.y};
}
// Live readout at the playfield top in every mode, like BLOOM:
// the name plus the next object's entry direction in degrees, so
// the rotation is visible as it advances object by object.
// Mirror (MR, 1.00x): Standard objects flip on the chosen axis,
// the lazer Reflection customisation: horizontal (x becomes
// 512 - x, the default), vertical (y becomes 384 - y) or both.
// Catch fruit and Mania columns always flip horizontally, the
// wiki rule, axis choice is Standard only. Sliders flip whole,
// curve, ticks and tail included, so the drawn position is the
// judged position; timing, radius and judgements are nomod.
// Taiko only gets the 1.00x multiplier and this readout.
// Incompatible with HR, see applyMods.
export function normalizeMirrorAxis(axis){
  const a=String(axis||'').toLowerCase();
  if(a==='v'||a==='vertical')return 'vertical';
  if(a==='b'||a==='both'||a==='hv'||a==='vh')return 'both';
  return 'horizontal';
}
export function mirrorReadout(axis){
  const a=normalizeMirrorAxis(axis);
  return a==='vertical'?'MIRROR V':a==='both'?'MIRROR H+V':'MIRROR';
}
export function transformReadout(theta=0){
  const deg=((theta*180/Math.PI)%360+360)%360;
  return 'TRANSFORM '+Math.round(deg)+'deg';
}
// Combined drawn offset for an object: Wiggle sway plus Repel push
// or Magnetised pull, each gated by its own mod, so WG stacks with
// either as one rigid shift and every reader (drawing, taps,
// tracking, autopilot, bursts) agrees on where the object is.
function objectOffset(time,o,d,cursor){
  const w=d.wiggle?wiggleOffset(time,o):{x:0,y:0};
  const r=d.repel?repelOffset(o,cursor)
    :d.magnetised?magnetisedOffset(o,cursor):{x:0,y:0};
  const tr=d.transform?transformOffset(time,o,preemptMs(d.ar)):{x:0,y:0};
  return{x:w.x+r.x+tr.x,y:w.y+r.y+tr.y};
}
function objectPos(time,o,d,cursor){
  const off=objectOffset(time,o,d,cursor);
  return{x:o.x+off.x,y:o.y+off.y};
}
// Spun Out: spinners spin themselves at a fixed 287 RPM (the wiki rate,
// slower than the 477 RPM manual cap), no cursor input read. Full spins
// pay the usual 100, and 1100 once past the clear, so a long spinner
// still earns its bonus and a short one can still fall short of 300.
export const SPUN_OUT_RPM=287;
export function updateSpunOut(o,time){
  const from=Math.max(o.time,o.autoSpinLast??o.time);
  const to=Math.min(time,o.endTime);
  if(to<=from)return 0;
  o.autoSpinLast=to;o.spinRpm=SPUN_OUT_RPM;
  o.spins=(o.spins||0)+SPUN_OUT_RPM/60*(to-from)/1000;
  let gained=0;
  while((o.fullSpins||0)<Math.floor(o.spins)){
    o.fullSpins=(o.fullSpins||0)+1;
    gained+=spinnerFullSpinScore(o.fullSpins,o.requiredSpins);
  }
  return gained;
}

// ---- slider curve geometry ----------------------------------------------
// Real osu! slider paths: B bezier (duplicate anchor = red anchor splitting
// segments), C catmull-rom, P perfect circle arc through 3 points, L linear.
// The path is sampled and arc-length parameterised, then trimmed or extended
// to the declared pixel length, exactly like the game does.
function bezierPoint(pts,t){
  const p=pts.map(q=>({...q}));
  for(let n=p.length-1;n>0;n--)
    for(let i=0;i<n;i++){p[i].x=lerp(p[i].x,p[i+1].x,t);p[i].y=lerp(p[i].y,p[i+1].y,t)}
  return p[0];
}
function catmullPoint(p0,p1,p2,p3,t){
  const t2=t*t,t3=t2*t;
  const f=(a,b,c,d)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);
  return{x:f(p0.x,p1.x,p2.x,p3.x),y:f(p0.y,p1.y,p2.y,p3.y)};
}
function perfectArcPoints(pts){
  if(pts.length!==3)return null;
  const[a,b,c]=pts;
  const d=2*(a.x*(b.y-c.y)+b.x*(c.y-a.y)+c.x*(a.y-b.y));
  if(Math.abs(d)<1e-6)return null;
  const ux=((a.x*a.x+a.y*a.y)*(b.y-c.y)+(b.x*b.x+b.y*b.y)*(c.y-a.y)
    +(c.x*c.x+c.y*c.y)*(a.y-b.y))/d;
  const uy=((a.x*a.x+a.y*a.y)*(c.x-b.x)+(b.x*b.x+b.y*b.y)*(a.x-c.x)
    +(c.x*c.x+c.y*c.y)*(b.x-a.x))/d;
  const r=Math.hypot(a.x-ux,a.y-uy);
  let a0=Math.atan2(a.y-uy,a.x-ux),a1=Math.atan2(b.y-uy,b.x-ux),
      a2=Math.atan2(c.y-uy,c.x-ux);
  // walk from a through b to c in whichever direction passes b
  const norm=x=>((x%(2*Math.PI))+2*Math.PI)%(2*Math.PI);
  let sweep=norm(a2-a0),mid=norm(a1-a0);
  if(mid>sweep){sweep=-(2*Math.PI-sweep)}
  const steps=Math.max(16,Math.ceil(Math.abs(sweep)*r/4)),out=[];
  for(let i=0;i<=steps;i++){const ang=a0+sweep*i/steps;
    out.push({x:ux+Math.cos(ang)*r,y:uy+Math.sin(ang)*r})}
  return out;
}
export function sliderCurvePoints(points,curveType,length){
  let raw=[];
  if(curveType==='P')raw=perfectArcPoints(points)||[];
  if(!raw.length&&curveType==='B'){
    // split into bezier segments at duplicate (red) anchors
    const segments=[[]];
    for(const p of points){
      const seg=segments[segments.length-1];
      if(seg.length&&seg[seg.length-1].x===p.x&&seg[seg.length-1].y===p.y){
        segments.push([{...p}]);continue;
      }
      seg.push(p);
    }
    for(const seg of segments){
      if(seg.length<2){raw.push({...seg[0]});continue}
      const steps=Math.max(16,seg.length*16);
      for(let i=raw.length?1:0;i<=steps;i++)raw.push(bezierPoint(seg,i/steps));
    }
  }else if(!raw.length&&curveType==='C'){
    const pts=[points[0],...points,points[points.length-1]];
    for(let i=1;i<pts.length-2;i++)
      for(let j=i===1?0:1;j<=24;j++)
        raw.push(catmullPoint(pts[i-1],pts[i],pts[i+1],pts[i+2],j/24));
  }else if(!raw.length){
    raw=points.map(p=>({...p}));
  }
  if(raw.length<2)raw=[{...points[0]},{...points[0]}];
  // arc-length table, trimmed/extended to the declared length
  const cum=[0];
  for(let i=1;i<raw.length;i++)
    cum.push(cum[i-1]+Math.hypot(raw[i].x-raw[i-1].x,raw[i].y-raw[i-1].y));
  const total=cum[cum.length-1];
  const target=length>0?length:total;
  const at=dist=>{
    if(dist<=0)return{...raw[0]};
    if(dist>=total){
      const a=raw[raw.length-2],b=raw[raw.length-1];
      const seg=Math.max(1e-6,Math.hypot(b.x-a.x,b.y-a.y));
      const extra=dist-total;
      return{x:b.x+(b.x-a.x)/seg*extra,y:b.y+(b.y-a.y)/seg*extra};
    }
    let lo=0,hi=cum.length-1;
    while(lo<hi){const mid=(lo+hi)>>1;if(cum[mid]<dist)lo=mid+1;else hi=mid}
    const i=Math.max(1,lo),seg=Math.max(1e-6,cum[i]-cum[i-1]);
    const t=(dist-cum[i-1])/seg;
    return{x:lerp(raw[i-1].x,raw[i].x,t),y:lerp(raw[i-1].y,raw[i].y,t)};
  };
  const samples=[],step=4;
  for(let d=0;d<target;d+=step)samples.push(at(d));
  samples.push(at(target));
  return{points:samples,length:target,rawLength:total,at};
}
export function sliderPointAt(o,frac){
  const curve=o.curve||(o.curve=sliderCurvePoints(o.points,o.curveType,o.length));
  return curve.at(clamp(frac,0,1)*curve.length);
}
export function sliderBallAt(o,time){
  const span=clamp((time-o.time)/o.spanMs,0,o.slides);
  const idx=Math.min(o.slides-1,Math.floor(span));
  let frac=span-idx;if(idx%2===1)frac=1-frac;
  const p=sliderPointAt(o,frac);
  return{x:p.x,y:p.y,frac,span:idx};
}
// Follow points between two objects, spaced like osu! (every 32px of travel,
// fading in over the gap). Used by the 3D stage as small chevron dots.
// Slider parts (head, ticks, repeats, tail) each give one combo and the
// whole slider is judged by the share hit: all 300, at least half 100,
// at least one part 50, none MISS. The head only needs the MEH window.
// Missing a tick or repeat is a slider break (combo lost, no MISS);
// missing the tail only withholds its combo, it never breaks combo.
export function sliderJudge(partsHit,partsTotal){
  if(partsTotal>0&&partsHit>=partsTotal)return 300;
  if(partsTotal>0&&partsHit*2>=partsTotal)return 100;
  return partsHit>0?50:0;
}
// Tracking at a part's own time: held, cursor inside the follow circle
// (2.4x hit circle radius) around where the ball is at that time. Being
// outside or released between parts costs nothing by itself.
export function sliderFollowing(o,time,x,y,held,cs){
  if(!held)return false;
  const ball=sliderBallAt(o,time);
  return Math.hypot(x-ball.x,y-ball.y)<=circleRadius(cs)*2.4;
}
export function followPointsBetween(a,b){
  const from=a.kind==='slider'?sliderPointAt(a,a.slides%2?1:0):a;
  const dist=Math.hypot(b.x-from.x,b.y-from.y);
  const count=Math.floor(dist/32);
  const out=[];
  for(let i=1;i<=count;i++){
    const t=i/(count+1);
    out.push({x:lerp(from.x,b.x,t),y:lerp(from.y,b.y,t),
      time:lerp(a.endTime,b.time,t)});
  }
  return out;
}

const COMBO_COLORS=['#FF5D8F','#4FC3F7','#69F0AE','#FFD23F','#B388FF','#FF8A65'];
export{COMBO_COLORS};

// ---- .osu parser ---------------------------------------------------------
export function parseOsu(text){
  const map={meta:{},difficulty:{hp:5,cs:4,od:5,ar:null,sliderMultiplier:1.4,sliderTickRate:1},
    timing:[],objects:[],breaks:[],comboColors:[],audioFile:'',mode:0,
    audioLeadIn:0,previewTime:-1,stackLeniency:.7,countdown:1};
  let section='';
  for(const raw of String(text).split(/\r?\n/)){
    const line=raw.trim();
    if(!line||line.startsWith('//'))continue;
    if(line.startsWith('[')){section=line.slice(1,-1);continue}
    if(section==='General'||section==='Metadata'||section==='Editor'){
      const i=line.indexOf(':');if(i<0)continue;
      const k=line.slice(0,i).trim(),v=line.slice(i+1).trim();
      map.meta[k]=v;
      if(k==='AudioFilename')map.audioFile=v;
      if(k==='Mode')map.mode=+v||0;
      if(k==='AudioLeadIn')map.audioLeadIn=+v||0;
      if(k==='PreviewTime')map.previewTime=+v;
      if(k==='StackLeniency')map.stackLeniency=parseFloat(v);
      if(k==='Countdown')map.countdown=+v;
    }else if(section==='Difficulty'){
      const i=line.indexOf(':');if(i<0)continue;
      const k=line.slice(0,i).trim(),v=parseFloat(line.slice(i+1));
      if(k==='HPDrainRate')map.difficulty.hp=v;
      if(k==='CircleSize')map.difficulty.cs=v;
      if(k==='OverallDifficulty')map.difficulty.od=v;
      if(k==='ApproachRate')map.difficulty.ar=v;
      if(k==='SliderMultiplier')map.difficulty.sliderMultiplier=v;
      if(k==='SliderTickRate')map.difficulty.sliderTickRate=v;
    }else if(section==='Colours'){
      const m=line.match(/^Combo(\d+)\s*:\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
      if(m)map.comboColors[+m[1]-1]='#'+[m[2],m[3],m[4]]
        .map(n=>clamp(+n,0,255).toString(16).padStart(2,'0')).join('');
    }else if(section==='Events'){
      const p=line.split(',');
      if(p[0]==='2'&&p.length>=3)map.breaks.push({start:+p[1],end:+p[2]});
    }else if(section==='TimingPoints'){
      const p=line.split(',').map(Number);
      if(p.length>=2&&isFinite(p[0]))map.timing.push({time:p[0],beatLength:p[1],
        meter:p[2]||4,sampleSet:p[3]||0,sampleIndex:p[4]||0,volume:p[5]||100,
        uninherited:p.length>6?p[6]===1:p[1]>0,kiai:!!(p[7]&1)});
    }else if(section==='HitObjects'){
      const p=line.split(',');
      if(p.length<5)continue;
      const[x,y,time,type]=[+p[0],+p[1],+p[2],+p[3]];
      const obj={x,y,time,type,newCombo:!!(type&4),comboSkip:(type>>4)&7,
        hitSound:+p[4]||0,
        kind:(type&128)?'hold':(type&2)?'slider':(type&8)?'spinner':'circle'};
      if(obj.kind==='slider'){
        const curve=(p[5]||'L').split('|');
        obj.curveType=curve[0];
        obj.points=[{x,y},...curve.slice(1).map(s=>{const[a,b]=s.split(':');
          return{x:+a,y:+b}})];
        obj.slides=Math.max(1,+p[6]||1);
        obj.length=+p[7]||0;
        obj.edgeSounds=(p[8]||'').split('|').map(Number);
      }
      if(obj.kind==='spinner')obj.endTime=+p[5]||time+1000;
      if(obj.kind==='hold')obj.endTime=parseInt(p[5])||time+500;
      map.objects.push(obj);
    }
  }
  if(map.difficulty.ar===null||!isFinite(map.difficulty.ar))
    map.difficulty.ar=map.difficulty.od; // old maps: AR defaults to OD
  map.comboColors=map.comboColors.filter(Boolean);
  map.objects.sort((a,b)=>a.time-b.time);
  map.timing.sort((a,b)=>a.time-b.time);
  finalizeMap(map);
  return map;
}

export function timingAt(map,time){
  let beatLength=500,sv=1,kiai=false;
  for(const tp of map.timing){
    if(tp.time>time)break;
    if(tp.uninherited&&tp.beatLength>0){beatLength=tp.beatLength;sv=1}
    else if(tp.beatLength<0)sv=100/-tp.beatLength;
    kiai=tp.kiai;
  }
  return{beatLength,sv,kiai};
}
export function isBreak(map,time){
  return map.breaks.some(b=>time>=b.start&&time<=b.end);
}
// Lead-in before song time 0: AudioLeadIn, and enough room for the
// countdown (3 beats, scaled by the Countdown setting) before object one.
export function leadInMs(map){
  if(!map.objects.length)return 1000;
  const first=map.objects[0].time;
  const beat=timingAt(map,first).beatLength;
  const countdownBeats=map.countdown===0?0:map.countdown===2?8:map.countdown===3?2:4;
  return Math.max(map.audioLeadIn||0,Math.max(0,countdownBeats*beat-first),600);
}

// Stacking: objects landing on (nearly) the same spot within one preempt
// window offset up-left by stackHeight * 6.4 * scale, scale from CS.
export function stackOffset(cs){return-3.2*(1-.7*(cs-5)/5)} // -6.4 * scale, scale=(1-.7*(CS-5)/5)/2
export function applyStacking(map){
  const pre=preemptMs(map.difficulty.ar)*(map.stackLeniency??.7);
  const off=stackOffset(map.difficulty.cs);
  const objs=map.objects;
  for(const o of objs){o.stackHeight=0;o.baseX=o.x;o.baseY=o.y}
  for(let i=objs.length-1;i>=0;i--){
    const o=objs[i];
    if(o.kind==='spinner')continue;
    for(let j=i+1;j<objs.length;j++){
      const n=objs[j];
      if(n.time-o.endTime>pre)break;
      if(n.kind==='spinner')continue;
      const end=o.kind==='slider'?sliderPointAt(o,o.slides%2?1:0):o;
      if(Math.hypot(n.baseX-end.x,n.baseY-end.y)<3){
        o.stackHeight=n.stackHeight+1;break;
      }
    }
  }
  for(const o of objs){
    if(!o.stackHeight)continue;
    const dx=off*o.stackHeight,dy=off*o.stackHeight;
    o.x+=dx;o.y+=dy;
    if(o.points)o.points=o.points.map(p=>({x:p.x+dx,y:p.y+dy}));
    delete o.curve;
  }
}

export function finalizeMap(map){
  const d=map.difficulty;
  const colors=map.comboColors&&map.comboColors.length?map.comboColors:COMBO_COLORS;
  let combo=0,color=-1;
  for(const o of map.objects){
    if(o.newCombo||combo===0){combo=1;color=(color+1+(o.comboSkip||0))%colors.length}
    else combo++;
    o.number=combo;
    o.comboColorIndex=color;
    o.color=colors[color];
    if(o.kind==='slider'){
      const{beatLength,sv}=timingAt(map,o.time);
      o.velocity=sliderVelocity(d.sliderMultiplier,sv,beatLength);
      o.spanMs=sliderSpanMs(o.length,o.velocity);
      o.endTime=o.time+o.spanMs*o.slides;
      o.curve=sliderCurvePoints(o.points,o.curveType,o.length);
      o.ticks=[];
      const tickMs=beatLength/d.sliderTickRate;
      for(let s=0;s<o.slides;s++)
        for(let t=tickMs;t<o.spanMs-36;t+=tickMs){
          const frac=t/o.spanMs;
          o.ticks.push({time:o.time+s*o.spanMs+t,span:s,frac,
            pos:sliderPointAt(o,s%2?1-frac:frac)});
        }
      o.repeats=[];for(let s=1;s<o.slides;s++)o.repeats.push(o.time+s*o.spanMs);
      o.endPos=sliderPointAt(o,o.slides%2?1:0);
    }
    if(o.kind==='spinner')o.requiredSpins=spinnerRequired(d.od,o.endTime-o.time);
    if(!o.endTime)o.endTime=o.time;
  }
  // combo index per object (for skin colours), counted in order
  let ci=-1;
  for(const o of map.objects){if(o.number===1)ci++;o.comboIndex=ci}
  applyStacking(map);
  map.durationMs=map.objects.length?Math.max(...map.objects.map(o=>o.endTime))+1000:0;
  map.title=[map.meta.Artist,map.meta.Title].filter(Boolean).join(' - ')||'Imported beatmap';
  map.version=map.meta.Version||'';
  return map;
}

// Our own built-in test map: 120 BPM, AR8 OD6 CS4, numbered combos, a stack,
// a bezier slider with ticks and a repeat, a perfect-arc slider, a spinner,
// and a short break. Original pattern and music.
export function builtinMap(version='Normal'){
  const objects=[];let t=1000;
  const easy=version==='Easy',hard=version==='Hard';
  const spots=[[128,110],[256,80],[384,110],[384,240],[256,300],[128,240],
    [110,150],[200,110],[312,110],[402,150],[402,270],[312,320],[200,320],[110,270]];
  spots.forEach(([x,y],i)=>{
    if(easy&&i%2===1)return;
    objects.push({x,y,time:t,type:i%7===0?5:1,kind:'circle',newCombo:i%7===0,
      hitSound:i%7===0?4:i%3===2?2:0});
    t+=easy?750:hard?400:500;
    if(hard&&i<spots.length-1){const[nx,ny]=spots[i+1];
      objects.push({x:(x+nx)/2,y:(y+ny)/2,time:t,type:1,kind:'circle',newCombo:false,hitSound:2});t+=400}
  });
  // a stack of three on one spot, like real maps love to do
  for(let i=0;i<3;i++){objects.push({x:256,y:192,time:t,type:i===0?5:1,
    kind:'circle',newCombo:i===0,hitSound:i===0?4:i===2?2:0});t+=250}
  t+=250;
  objects.push({x:110,y:270,time:t,type:6,kind:'slider',newCombo:true,curveType:'B',
    points:[{x:110,y:270},{x:200,y:150},{x:312,y:150},{x:402,y:270}],slides:2,length:420});
  t+=3200;
  objects.push({x:110,y:120,time:t,type:6,kind:'slider',newCombo:true,curveType:'P',
    points:[{x:110,y:120},{x:256,y:60},{x:402,y:120}],slides:1,length:340});
  t+=1500;
  [[402,120],[256,90],[110,120],[110,260],[256,310],[402,260]].forEach(([x,y],i)=>{
    objects.push({x,y,time:t,type:i===0?5:1,kind:'circle',newCombo:i===0,
      hitSound:i===0?4:i%3===2?8:0});t+=500;
  });
  objects.push({x:256,y:192,time:t+500,type:12,kind:'spinner',newCombo:true,endTime:t+3500});
  const map={meta:{Artist:'Antler & Paw Labs',Title:'Paw Rhythm Circles (original)',Version:version,Creator:'Antler & Paw Labs'},
    difficulty:easy?{hp:3,cs:3,od:3,ar:5,sliderMultiplier:1.2,sliderTickRate:1}
      :hard?{hp:6,cs:4.5,od:7,ar:9,sliderMultiplier:1.6,sliderTickRate:1}
      :{hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1},
    timing:[{time:0,beatLength:500,uninherited:true}],objects,breaks:[],
    comboColors:[],audioFile:'',mode:0,audioLeadIn:0,stackLeniency:.7,countdown:1};
  return finalizeMap(map);
}

// Short tutorial practice song: 15 seconds, gentle spacing, one of each
// Standard object kind, so How to play can hand straight into playing.
// Converts to Taiko, Catch and Mania like every builtin map. The
// practice flag lets the UI force No Fail and skip saving the score.
export function practiceMap(){
  const spots=[[128,140],[256,110],[384,140],[384,250],[256,280],[128,250]];
  const objects=spots.map(([x,y],i)=>({x,y,time:1500+i*750,type:i===0?5:1,
    kind:'circle',newCombo:i===0,hitSound:i===0?4:i%3===2?2:0}));
  objects.push({x:110,y:270,time:6250,type:6,kind:'slider',newCombo:true,
    curveType:'L',points:[{x:110,y:270},{x:256,y:150},{x:402,y:270}],
    slides:1,length:300});
  [[160,150],[256,120],[352,150],[256,240]].forEach(([x,y],i)=>
    objects.push({x,y,time:8500+i*750,type:i===0?5:1,kind:'circle',
      newCombo:i===0,hitSound:i===0?4:i===2?2:0}));
  objects.push({x:256,y:192,time:11750,type:12,kind:'spinner',
    newCombo:true,endTime:14000});
  const map={meta:{Artist:'Antler & Paw Labs',Title:'Paw Practice (original)',
      Version:'Practice',Creator:'Antler & Paw Labs'},
    difficulty:{hp:2,cs:3,od:2,ar:5,sliderMultiplier:1,sliderTickRate:1},
    timing:[{time:0,beatLength:500,uninherited:true}],objects,breaks:[],
    comboColors:[],audioFile:'',mode:0,audioLeadIn:0,stackLeniency:.7,
    countdown:1,practice:true};
  return finalizeMap(map);
}

// Autopilot: the cursor moves itself, you only click in time. It
// travels from the previous object to the next head, arriving before
// the hit window opens so an early click still lands on the circle,
// follows the slider ball while sliding, and circles the spinner at
// the 477 RPM cap. Aim input is ignored, timing is still yours.
export const AUTOPILOT_SPINNER_RPM=477;
export function autopilotCursor(st,time){
  const sliding=st.objects.find(o=>o.state==='sliding');
  if(sliding){const b=sliderBallAt(sliding,Math.min(time,sliding.endTime));
    const d=st.difficulty;
    if(!d.wiggle&&!d.transform)return{x:b.x,y:b.y};
    const w=d.wiggle?wiggleOffset(time,sliding)
      :transformOffset(time,sliding,preemptMs(d.ar));
    // Repel/Magnetised: follow the charted ball, not the shifted one, same
    // as circles below: chasing the push only pushes it further.
    return{x:b.x+w.x,y:b.y+w.y}}
  const next=st.objects.find(o=>o.state==='pending');
  if(!next){
    const last=st.objects[st.objects.length-1];
    if(!last)return{x:256,y:192};
    return last.kind==='slider'?{x:last.endPos.x,y:last.endPos.y}
      :{x:last.x??256,y:last.y??192};
  }
  if(next.kind==='spinner'&&time>=next.time&&time<=next.endTime){
    const a=-Math.PI/2-(time-next.time)/1000*AUTOPILOT_SPINNER_RPM/60*2*Math.PI;
    return{x:256+80*Math.cos(a),y:192+80*Math.sin(a)};
  }
  let target=next.kind==='spinner'?{x:256,y:192}
    :st.difficulty.transform
      ?transformPos(time,next,preemptMs(st.difficulty.ar))
      :wigglePos(time,next,st.difficulty.wiggle);
  // Repel/Magnetised: aim at the charted centre. Under RP it sits
  // inside the repelled circle (24 px push, 36.48 px CS4 radius);
  // under MG the pull there is zero. Either way the AP click lands.
  const arrive=next.kind==='spinner'?next.time
    :next.time-hitWindows(st.difficulty.od).meh;
  if(time>=arrive)return target;
  const idx=st.objects.indexOf(next),prev=idx>0?st.objects[idx-1]:null;
  const from=!prev?{x:256,y:192}
    :prev.kind==='slider'?{x:prev.endPos.x,y:prev.endPos.y}
    :prev.kind==='spinner'?{x:256,y:192}:{x:prev.x,y:prev.y};
  const fromTime=prev?(prev.endTime??prev.time):Math.min(0,arrive-1000);
  if(arrive<=fromTime)return target;
  const t=clamp((time-fromTime)/(arrive-fromTime),0,1);
  return{x:lerp(from.x,target.x,t),y:lerp(from.y,target.y,t)};
}

// ---- play state ----------------------------------------------------------
// HP model (0-100 scale): passive drain while objects are active, gains on
// hits, big loss on miss, no drain in breaks or countdown, fail at zero
// unless No Fail. Rates scale with the map HP difficulty value.
export function hpDrainPerSecond(hp){return .8+hp*.55}
export function hpGain(value){return value===300?3:value===100?1.1:.2}
export function hpMissLoss(hp){
  return hp<=5?3+1.9*hp:12.5+1.5*(hp-5);
}
export function hpTickMissLoss(hp){
  return hp<=5?2+1.1*hp:7.5+1.3*(hp-5);
}

// Synesthesia (SY, 1.00x, every mode, unranked in lazer):
// objects are coloured by the beat snap they land on, editor style,
// instead of by combo: 1/1 white, 1/2 red, 1/3 purple, 1/4 blue,
// 1/6 pink, 1/8 yellow, 1/12 teal, 1/16 grey, anything else dark
// grey. Phase is measured from the last uninherited timing point;
// the coarsest snap that fits within 3 ms wins, so a 1/2 note is
// red, never blue. Timing and judgements are untouched; mania, taiko
// and catch take the same colours in modes.js.
export const SYNESTHESIA_COLORS={1:'#ffffff',2:'#ff4444',3:'#aa55ff',
  4:'#4488ff',6:'#ff77cc',8:'#ffee44',12:'#33ddcc',16:'#999999'};
export function synesthesiaColor(time,timing=[]){
  let tp=null;
  for(const t of timing||[]){
    if(t.uninherited&&t.beatLength>0&&t.time<=time)tp=t;
    else if(t.time>time)break;
  }
  if(!tp)tp=(timing||[]).find(t=>t.uninherited&&t.beatLength>0);
  const beat=tp?tp.beatLength:500,origin=tp?tp.time:0;
  const phase=((time-origin)%beat+beat)%beat;
  for(const d of [1,2,3,4,6,8,12,16]){
    const step=beat/d,k=Math.round(phase/step);
    if(Math.abs(phase-k*step)<=3||Math.abs(phase-beat)<=3&&d===1)
      return SYNESTHESIA_COLORS[d];
  }
  return '#555555';
}
export function createRhythmState(map,options={}){
  const difficulty=applyMods(map.difficulty,options.mods||[],options.difficultyAdjust||null,options.mirrorAxis||null,options.rate??null,options.noScopeHiddenAt??null);
  const objects=map.objects.map(o=>{
    const c={...o,state:'pending',partsHit:0,tickIdx:0,spins:0,fullSpins:0,
      partialAngle:0,spinRpm:0,lastAngle:null,lastSpinTime:null,
      following:false,headHit:false,tailHit:false,broken:false,repeatIdx:0,
      strictBroken:false};
    if(o.points)c.points=o.points.map(p=>({...p}));
    if(o.ticks)c.ticks=o.ticks.map(t=>({...t}));
    if(o.repeats)c.repeats=[...o.repeats];
    if(o.kind==='slider'){
      c.curve=sliderCurvePoints(c.points,c.curveType,c.length);
      c.partsTotal=2+(c.ticks?c.ticks.length:0)+(c.repeats?c.repeats.length:0);
      c.endPos=sliderPointAt(c,c.slides%2?1:0);
    }else c.partsTotal=1;
    if(o.kind==='spinner')
      c.requiredSpins=spinnerRequired(difficulty.od,o.endTime-o.time);
    return c;
  });
  if(difficulty.mirror){ // Mirror flips on the chosen axis
    const fx=difficulty.mirrorAxis!=='vertical';
    const fy=difficulty.mirrorAxis!=='horizontal';
    const flip=q=>({x:fx?512-q.x:q.x,y:fy?384-q.y:q.y});
    for(const o of objects){
      const f=flip(o);o.x=f.x;o.y=f.y;
      if(o.points)o.points=o.points.map(flip);
      if(o.ticks)for(const t of o.ticks)if(t.pos)t.pos=flip(t.pos);
      if(o.kind==='slider'){o.curve=sliderCurvePoints(o.points,o.curveType,o.length);
        o.endPos=sliderPointAt(o,o.slides%2?1:0)}
    }
  }
  if(difficulty.mods.includes('HR')){ // Hard Rock flips the playfield vertically
    for(const o of objects){
      o.y=384-o.y;
      if(o.points)o.points=o.points.map(q=>({x:q.x,y:384-q.y}));
      if(o.ticks)for(const t of o.ticks)if(t.pos)t.pos={x:t.pos.x,y:384-t.pos.y};
      if(o.kind==='slider'){o.curve=sliderCurvePoints(o.points,o.curveType,o.length);
        o.endPos=sliderPointAt(o,o.slides%2?1:0)}
    }
  }
  if(options.skinColors&&options.skinColors.length)
    for(const o of objects)
      o.color=options.skinColors[o.comboIndex%options.skinColors.length];
  if(difficulty.synesthesia)
    for(const o of objects)o.color=synesthesiaColor(o.time,map.timing);
  // SV denominators: every combo increment the chart can give
  // (slider head, ticks, repeats, tail each count, like combo itself)
  // and every judgeable object for the accuracy portion.
  // FR appear times: whole combo visible from its first object.
  const pre=preemptMs(difficulty.ar);
  const appear=difficulty.freezeFrame
    ?freezeFrameAppearTimes(objects,pre)
    :objects.map(o=>o.time-pre);
  objects.forEach((o,i)=>{o.appearAt=appear[i]});
  // TR entry direction rotates by fadeIn/1000 rad per object.
  if(difficulty.transform)objects.forEach((o,i)=>{
    o.transformTheta=i*fadeInMs(difficulty.ar)/1000});
  const scoreV2=difficulty.scoreV2?createScoreV2(
    objects.reduce((s,o)=>s+o.partsTotal,0),objects.length):null;
  return{map,objects,difficulty,mods:difficulty.mods,scoreV2,
    speed:difficulty.speed,scoreMultiplier:difficulty.scoreMultiplier,
    combo:0,maxCombo:0,score:0,counts:{n300:0,n100:0,n50:0,nMiss:0},
    timingHistogram:createTimingHistogram(),
    hp:100,failed:false,lives:difficulty.mods.includes('EZ')?2:0,judge:'',judgeAt:-9999,bursts:[],cursor:{x:256,y:192},
    held:false,finished:false,lastTime:null,startedAt:null,
    lastKeyChannel:null,singleTapChannel:null,heldKeyChannel:null,
    leadIn:leadInMs(map),
    diffMult:difficultyMultiplier({hp:difficulty.hp,cs:difficulty.cs,
      od:difficulty.od,objectCount:map.objects.length,
      drainSeconds:map.durationMs/1000})};
}
// 10ms signed timing bins, centered on zero. Early is negative; late is positive.
export function createTimingHistogram(binSize=10,maxMs=150){
  const bins=Math.ceil(maxMs/binSize);
  return{binSize,maxMs,early:Array(bins).fill(0),onTime:0,late:Array(bins).fill(0)};
}
export function recordTiming(histogram,errorMs){
  if(!histogram||!Number.isFinite(errorMs))return histogram;
  if(Math.abs(errorMs)<histogram.binSize/2){histogram.onTime++;return histogram}
  const side=errorMs<0?histogram.early:histogram.late;
  const index=Math.min(side.length-1,Math.floor((Math.abs(errorMs)-histogram.binSize/2)/histogram.binSize));
  side[index]++;
  return histogram;
}
// Relax, Autopilot and Autoplay are unranked at 0.00x: combo, counts and HP
// still play out, but no score of any kind is earned, flat tick and
// spin points too.
function addScore(st,points){
  // Under SV flat points pay nothing; comboUp/award recompute instead.
  if(st.scoreV2)return;
  if(!st.difficulty.relax&&!st.difficulty.autopilot&&!st.difficulty.autoplay)st.score+=points}
function refreshScoreV2(st){
  if(!st.scoreV2)return;
  const c=st.counts;
  st.score=scoreV2Score(st.scoreV2,
    (c.n300*300+c.n100*100+c.n50*50)/300,st.scoreMultiplier);
}
function award(st,value,time,opts={}){
  if(value===300)st.counts.n300++;else if(value===100)st.counts.n100++;
  else if(value===50)st.counts.n50++;else st.counts.nMiss++;
  if(value>0){
    if(st.scoreV2){
      if(opts.combo!==false)scoreV2AddCombo(st.scoreV2,st.combo+1);
    }else if(!st.difficulty.relax&&!st.difficulty.autopilot&&!st.difficulty.autoplay)
      st.score+=scoreV1Hit(value,st.combo,st.diffMult,st.scoreMultiplier);
    // a slider final judgement adds no combo of its own: head, ticks,
    // repeats and tail already gave theirs, a missed tail gives none
    if(opts.combo!==false){st.combo++;st.maxCombo=Math.max(st.maxCombo,st.combo)}
    st.hp=clamp(st.hp+hpGain(value),0,100);
  }else{
    st.combo=0;
    // Sudden Death: a miss empties the bar at once (an EZ extra life
    // can still revive). A slider final MISS is only a sliderbreak
    // when its ticks were collected, so it opts out via opts.
    st.hp=st.difficulty.suddenDeath&&opts.suddenDeath!==false?0
      :clamp(st.hp-hpMissLoss(st.difficulty.hp),0,100);
  }
  // Perfect: SS or quit, any judgement under 300 empties the bar,
  // slider final included (a tail miss alone judges under 300 here).
  // EZ extra lives can still revive, same as Sudden Death.
  if(st.difficulty.perfect&&value<300)st.hp=0;
  // Accuracy Challenge: 90 percent must stay reachable with a
  // perfect rest of the map, else the bar empties at once. EZ
  // extra lives absorb it through checkFail, NF already dropped AC.
  if(st.difficulty.accuracyChallenge){
    const c=st.counts,earned=(c.n300*300+c.n100*100+c.n50*50)/300;
    if(accuracyChallenge(earned,c.n300+c.n100+c.n50+c.nMiss,
      st.objects.length).failed)st.hp=0;
  }
  refreshScoreV2(st);
  st.judge=value?String(value):'MISS';st.judgeAt=time;
  const bo=opts.object;
  const boPos=bo&&bo.kind!=='spinner'
    ?objectPos(time,bo,st.difficulty,st.cursor):null;
  st.bursts.push({label:st.judge,at:time,
    x:bo?(bo.kind==='spinner'?256:boPos.x):256,
    y:bo?(bo.kind==='spinner'?192:boPos.y):192,
    color:bo?.color,hit:value>0});
  checkFail(st);
}
export function checkFail(st){
  if(st.hp>0||st.difficulty.noFail)return;
  if(st.lives>0){st.lives--;st.hp=80;st.judge='LIFE';return}
  st.failed=true;
}
function comboUp(st){st.combo++;st.maxCombo=Math.max(st.maxCombo,st.combo);
  if(st.scoreV2){scoreV2AddCombo(st.scoreV2,st.combo);refreshScoreV2(st)}}
// Missing a slider tick or repeat is a combo break, and under Sudden
// Death or Perfect it fails the play; missing the tail only fails
// Perfect, through the under-300 slider final judgement in award.
function sliderPartMiss(st,o){
  o.broken=true;st.combo=0;
  st.hp=st.difficulty.suddenDeath||st.difficulty.perfect?0
    :clamp(st.hp-hpTickMissLoss(st.difficulty.hp),0,100);
  checkFail(st);
}
// Strict Tracking (1.00x, Standard only, unranked in lazer): once a
// slider head is hit, follow precisely or the rest is lost. Losing
// tracking at any sampled moment between head time and tail, by
// releasing or leaving the follow circle, breaks combo at once and
// every remaining tick, repeat and the tail miss even if the cursor
// re-enters held, where nomod play would salvage those parts. A
// missed head never starts the slider, so ST does not apply and the
// usual salvage still works; perfect tracking plays exactly nomod.
// The head part already earned stays, so the final judgement is at
// least 50, never a full MISS from ST alone. In the other three
// modes there is no slider to track and only the 1.00x applies.
function strictTrackingCheck(st,o,time,following){
  if(!st.difficulty.strictTracking||!o.headHit||o.strictBroken)return;
  if(time<o.time||time>o.endTime||following)return;
  o.strictBroken=true;o.broken=true;o.following=false;st.combo=0;
  st.judge='BREAK';st.judgeAt=time;
  st.bursts.push({label:'BREAK',at:time});
}

// The earliest object that can still be judged: osu! notelock means you
// cannot hit a later circle before the earlier one is resolved.
export function nextObject(st){
  return st.objects.find(o=>o.state==='pending'||o.state==='sliding')||null;
}
// Tap in playfield coordinates (the cursor position). Judges only
// the earliest pending circle or slider head, only inside its hit window,
// only when the head is inside the circle.
// Alternate (AL, 1.00x, Standard only) and Single Tap (SG, 1.00x,
// Standard only) police which input channel may judge a tap. Channels
// are 'k1', 'k2' and 'mouse'; a null channel (autoplay, relax, tests)
// is never blocked and never recorded. Only judged taps record their
// channel: a blocked press changes nothing, so the correct key can
// still land inside the same hit window. AL blocks repeating the
// previous judged channel, SG blocks every channel except the first
// judged one. In the other three modes only the 1.00x applies.
export function keyChannelAllowed(st,key){
  if(!key)return true;
  const d=st.difficulty;
  if(d.alternate)return st.lastKeyChannel!==key;
  if(d.singleTap)return !st.singleTapChannel||st.singleTapChannel===key;
  return true;
}
export function rhythmTap(st,time,x,y,auto=false,key=null){
  // Autopilot: your click timing counts, your aim does not, the
  // cursor is wherever the autopilot has flown it.
  if(st.difficulty.autopilot||st.difficulty.autoplay){
    const c=autopilotCursor(st,time);x=c.x;y=c.y}
  st.cursor={x,y};
  // Relax and Autoplay click for you: a manual tap does nothing.
  if((st.difficulty.relax||st.difficulty.autoplay)&&!auto)return'';
  if(st.failed||st.finished)return'';
  const d=st.difficulty,r=circleRadius(d.cs),w=hitWindows(d.od);
  const o=st.objects.find(q=>q.state==='pending');
  if(!o)return'';
  // Classic note lock: an unresolved slider locks every later
  // object, so a tap on the next head mid-slider is ignored whole,
  // not judged early and not a miss. Nomod has no such lock once
  // the slider head is resolved.
  if(d.classic&&st.objects.some(q=>q.state==='sliding'))return'';
  if(o.kind==='spinner')
    return time>=o.time&&time<=o.endTime?'SPIN':'';
  if(time<o.time-w.meh||time>o.time+w.meh)return'';
  const judgedR=d.grow?r*growScale(time,o.time,preemptMs(d.ar))
    :d.deflate?r*deflateScale(time,o.time,preemptMs(d.ar)):r;
  const centre=objectPos(time,o,d,{x,y});
  if(Math.hypot(x-centre.x,y-centre.y)>judgedR)return'';
  if(!keyChannelAllowed(st,key))return'';
  if(key){st.lastKeyChannel=key;
    if(d.singleTap&&!st.singleTapChannel)st.singleTapChannel=key}
  const j=d.targetPractice&&o.kind==='circle'
    ?targetPracticeJudge(Math.hypot(x-centre.x,y-centre.y),judgedR)
    :judgeCircle(time-o.time,d.od);
  if(j.great>0)recordTiming(st.timingHistogram,time-o.time);
  if(o.kind==='circle'){o.state='done';award(st,j.great,time,{object:o});return j.label}
  o.state='sliding';o.headHit=j.great>0;st.held=true;
  const off=objectOffset(time,o,d,{x,y});
  o.following=sliderFollowing(o,time,x-off.x,y-off.y,true,d.cs);
  if(o.headHit){o.partsHit++;comboUp(st);
    st.hp=clamp(st.hp+1.5,0,100)}
  else st.combo=0;
  // Classic: the head earns combo only, no judgement burst; the
  // slider's one judgement lands at its end. The label still
  // returns so the hitsound plays.
  if(!d.classic){st.judge=j.label;st.judgeAt=time;
    st.bursts.push({label:j.label,at:time})}
  return j.label;
}
// Held input (pointer down, Z/X held, touch drag): the head arriving on a
// circle while held clicks it, which is how a held cursor plays.
// Slider following and spinner coiling also read the held state here.
export function rhythmMove(st,time,x,y,held,key=null){
  if(st.difficulty.autopilot||st.difficulty.autoplay){
    const c=autopilotCursor(st,time);x=c.x;y=c.y}
  st.cursor={x,y};st.held=!!held||st.difficulty.autoplay;
  if(held&&key)st.heldKeyChannel=key;if(!held)st.heldKeyChannel=null;
  if(st.failed)return;
  const d=st.difficulty,r=circleRadius(d.cs);
  if((held&&!d.autopilot)||d.relax){
    const o=st.objects.find(q=>q.state==='pending');
    // Relax auto-clicks the moment the cursor is on the object at or
    // after its time, no button held; hovering early never clicks
    // early, and arriving late still judges by the arrival time.
    const from=d.relax?o?.time:o&&o.time-hitWindows(d.od).great;
    if(o&&(o.kind==='circle'||o.kind==='slider')
      &&time>=from&&time<=o.time+hitWindows(d.od).meh
      &&Math.hypot(x-objectPos(time,o,d,{x,y}).x,
        y-objectPos(time,o,d,{x,y}).y)<=r){
      rhythmTap(st,time,x,y,d.relax,d.relax?null:(key||st.heldKeyChannel));
    }
  }
  for(const o of st.objects){
    if(o.state==='sliding'){
      const off=objectOffset(time,o,d,{x,y});
      o.following=sliderFollowing(o,time,x-off.x,y-off.y,
        held||d.relax||d.autoplay,d.cs);
      strictTrackingCheck(st,o,time,o.following&&!o.strictBroken);
      if(o.strictBroken)o.following=false;
    }
    if(o.kind==='spinner'&&o.state==='pending'&&!st.difficulty.spunOut&&!st.difficulty.noSpin)
      // Relax holds the spinner for you and doubles its SPM; Autoplay
      // holds its own circling cursor at the plain 477 RPM cap.
      addScore(st,updateSpinnerRotation(o,time,x,y,
        held||d.relax||d.autoplay,d.relax?2:1));
  }
}
export function rhythmUpdate(st,time){
  const d=st.difficulty,w=hitWindows(d.od);
  if(d.autopilot||d.autoplay)st.cursor=autopilotCursor(st,time);
  // passive HP drain, capped step so a stalled frame cannot insta-fail
  if(st.lastTime!==null&&!st.failed&&!st.finished){
    const dt=clamp(time-st.lastTime,0,100);
    const active=st.objects.some(o=>o.state!=='done'&&time>=o.time-preemptMs(d.ar));
    if(active&&!isBreak(st.map,time)&&time>=0)
      st.hp=clamp(st.hp-hpDrainPerSecond(d.hp)*dt/1000,0,100);
    if(active)checkFail(st);
  }
  st.lastTime=time;
  for(const o of st.objects){
    // Relax: cursor already on the object when its time arrives is a
    // click at that time, even if this frame lands past the window.
    if(d.relax&&o.state==='pending'&&(o.kind==='circle'||o.kind==='slider')
      &&time>=o.time&&Math.hypot(st.cursor.x-objectPos(o.time,o,d,st.cursor).x,
        st.cursor.y-objectPos(o.time,o,d,st.cursor).y)<=circleRadius(d.cs))
      rhythmTap(st,o.time,st.cursor.x,st.cursor.y,true);
    // Autoplay clicks each head exactly on its time, even when this
    // frame lands past the window, so a demo play is a perfect play.
    if(d.autoplay&&o.state==='pending'&&(o.kind==='circle'||o.kind==='slider')
      &&time>=o.time)
      rhythmTap(st,o.time,o.x,o.y,true);
    if(o.state==='pending'&&o.kind==='circle'&&time>o.time+w.meh){
      o.state='done';award(st,0,time,{object:o});
    }
    if(o.state==='pending'&&o.kind==='slider'&&time>o.time+w.meh){
      // head missed: a break, not a MISS, ticks and tail can still salvage
      // under Sudden Death, but Perfect cannot reach SS any more
      o.state='sliding';o.headHit=false;o.broken=true;st.combo=0;
      st.judge='MISS';st.judgeAt=time;
      if(d.perfect){st.hp=0;checkFail(st)}
    }
    if(o.state==='sliding'){
      // tracking is read live from cursor and held state at each part's
      // own time, never from a stale last move: holding still follows,
      // releasing or leaving the follow circle before a part misses it,
      // and re-entering held before the next part salvages that part
      const tracking=t=>{if(o.strictBroken)return false;
        const c=d.autopilot||d.autoplay
          ?autopilotCursor(st,t):st.cursor;
        const off=objectOffset(t,o,d,c);
        return sliderFollowing(o,t,c.x-off.x,c.y-off.y,
          st.held||d.relax||d.autoplay,d.cs)};
      o.following=tracking(Math.min(time,o.endTime));
      strictTrackingCheck(st,o,Math.min(time,o.endTime),o.following);
      if(o.strictBroken)o.following=false;
      while(o.tickIdx<(o.ticks||[]).length&&time>=o.ticks[o.tickIdx].time){
        const tickHit=tracking(o.ticks[o.tickIdx].time);
        strictTrackingCheck(st,o,o.ticks[o.tickIdx].time,tickHit);
        if(tickHit){o.partsHit++;addScore(st,10);comboUp(st);
          st.hp=clamp(st.hp+1.5,0,100)}
        else sliderPartMiss(st,o);
        o.tickIdx++;
      }
      while(o.repeatIdx<(o.repeats||[]).length&&time>=o.repeats[o.repeatIdx]){
        const repeatHit=tracking(o.repeats[o.repeatIdx]);
        strictTrackingCheck(st,o,o.repeats[o.repeatIdx],repeatHit);
        if(repeatHit){o.partsHit++;addScore(st,30);comboUp(st);
          st.hp=clamp(st.hp+2,0,100)}
        else sliderPartMiss(st,o);
        o.repeatIdx++;
      }
      if(time>=o.endTime){
        // the tail is its own part: held inside the follow circle at the
        // end time pays 30 and one combo, missing it pays nothing and
        // does not break combo, then the whole slider is judged by parts
        o.tailHit=tracking(o.endTime);
        strictTrackingCheck(st,o,o.endTime,o.tailHit);
        o.following=o.tailHit;
        if(o.tailHit){o.partsHit++;addScore(st,30);comboUp(st);
          st.hp=clamp(st.hp+2,0,100)}
        o.state='done';
        award(st,sliderJudge(o.partsHit,o.partsTotal),time,
          {combo:false,suddenDeath:false,object:o});
      }
    }
    if(o.kind==='spinner'&&o.state==='pending'&&d.spunOut)
      addScore(st,updateSpunOut(o,time));
    // Autoplay spinner: step its circling cursor in small slices so a
    // long frame still credits the full 477 RPM rotation, not one jump.
    if(o.kind==='spinner'&&o.state==='pending'&&d.autoplay&&!d.noSpin
      &&time>=o.time){
      const end=Math.min(time,o.endTime);
      let t=Math.max(o.time,o.lastSpinTime??o.time);
      while(t<end){t=Math.min(end,t+10);const c=autopilotCursor(st,t);
        addScore(st,updateSpinnerRotation(o,t,c.x,c.y,true))}}
    if(o.kind==='spinner'&&o.state==='pending'&&time>=o.endTime){
      o.state='done';award(st,d.noSpin?300:spinnerJudge(o.spins,o.requiredSpins),time,{object:o});
    }
  }
  st.bursts=st.bursts.filter(b=>time-b.at<700);
  st.finished=st.objects.every(o=>o.state==='done');
  return st;
}
// Song clock: imported audio is the source of truth when it is playing
// (its currentTime already includes playbackRate for DT/HT), otherwise a
// performance clock offset by the lead-in. offsetMs is the user offset.
export function songTimeMs({audioTime=null,performanceNow=0,startAt=0,offsetMs=0}={}){
  if(audioTime!==null&&isFinite(audioTime))return audioTime*1000+offsetMs;
  return performanceNow-startAt+offsetMs;
}
export function rhythmPhase(st,time){
  if(st.failed)return'failed';
  if(st.finished)return'finished';
  if(time<0)return'countdown';
  if(isBreak(st.map,time))return'break';
  return'playing';
}

// ---- .osz / .osk zip import (user files only, local) ---------------------
export async function unzipEntries(buffer){
  const view=new DataView(buffer),bytes=new Uint8Array(buffer);
  let eocd=-1;
  for(let i=bytes.length-22;i>=0;i--)
    if(view.getUint32(i,true)===0x06054b50){eocd=i;break}
  if(eocd<0)throw new Error('Not a zip archive (.osz/.osk)');
  const count=view.getUint16(eocd+10,true);
  let off=view.getUint32(eocd+16,true);
  const entries=[];
  for(let n=0;n<count;n++){
    if(view.getUint32(off,true)!==0x02014b50)break;
    const method=view.getUint16(off+10,true);
    const compSize=view.getUint32(off+20,true);
    const nameLen=view.getUint16(off+28,true);
    const extraLen=view.getUint16(off+30,true);
    const commentLen=view.getUint16(off+32,true);
    const localOff=view.getUint32(off+42,true);
    const name=new TextDecoder().decode(bytes.slice(off+46,off+46+nameLen));
    const lNameLen=view.getUint16(localOff+26,true);
    const lExtraLen=view.getUint16(localOff+28,true);
    const dataStart=localOff+30+lNameLen+lExtraLen;
    const comp=bytes.slice(dataStart,dataStart+compSize);
    entries.push({name,method,comp});
    off+=46+nameLen+extraLen+commentLen;
  }
  for(const e of entries){
    if(e.method===0)e.data=e.comp;
    else if(e.method===8){
      const stream=new Blob([e.comp]).stream()
        .pipeThrough(new DecompressionStream('deflate-raw'));
      e.data=new Uint8Array(await new Response(stream).arrayBuffer());
    }else e.data=new Uint8Array();
    delete e.comp;
  }
  return entries;
}
export function parseSkinIni(text){
  const skin={name:'Imported skin',comboColors:[],cursorColor:null,
    sliderBorder:null,sliderTrackOverride:null};
  const rgb=v=>{
    const[r,g,b]=v.split(',').map(Number);
    return[r,g,b].every(isFinite)
      ?'#'+[r,g,b].map(n=>clamp(n,0,255).toString(16).padStart(2,'0')).join('')
      :null;
  };
  for(const raw of String(text).split(/\r?\n/)){
    const line=raw.trim(),i=line.indexOf(':');
    if(i<0)continue;
    const k=line.slice(0,i).trim(),v=line.slice(i+1).trim();
    if(k==='Name')skin.name=v;
    if(/^Combo\d+$/.test(k)){const c=rgb(v);if(c)skin.comboColors.push(c)}
    if(k==='SliderBorder')skin.sliderBorder=rgb(v);
    if(k==='SliderTrackOverride')skin.sliderTrackOverride=rgb(v);
  }
  return skin;
}
// ---- import validation ---------------------------------------------------
// parseOsu never throws: a truncated or wrong file parses to an empty
// map, which used to land in song select as a playable-looking entry
// with no objects, a silent preview and a play that instantly finishes.
// Validation turns that into a named error at import time instead.
export function importFileKind(name){
  const n=String(name||'').toLowerCase();
  if(n.endsWith('.osu'))return'osu';
  if(n.endsWith('.osz'))return'osz';
  if(n.endsWith('.osk'))return'osk';
  return null;
}
export function validateImportedMap(map,label='beatmap'){
  if(!Number.isInteger(map?.mode)||map.mode<0||map.mode>3)
    throw new Error(label+': unsupported mode '+(map?.mode??'missing'));
  const objects=map.objects||[];
  if(!objects.length)
    throw new Error(label+': no hit objects, not a playable difficulty');
  const nonNumeric=objects.find(o=>![o.x,o.y,o.time].every(Number.isFinite));
  if(nonNumeric)throw new Error(label+': hit object with non-numeric position or time');
  const outside=objects.find(o=>o.x<0||o.x>512||o.y<0||o.y>384||o.time<0);
  if(outside)throw new Error(label+': hit object with invalid position or time');
  for(const o of objects){
    if(o.kind==='slider'&&(!Array.isArray(o.points)||o.points.length<2
      ||o.points.some(p=>![p?.x,p?.y].every(Number.isFinite)
        ||p.x<0||p.x>512||p.y<0||p.y>384)
      ||!Number.isInteger(o.slides)||o.slides<1
      ||!Number.isFinite(o.length)||o.length<=0
      ||!Number.isFinite(o.endTime)||o.endTime<=o.time))
      throw new Error(label+': slider has invalid curve or duration');
    if((o.kind==='spinner'||o.kind==='hold')
      &&(!Number.isFinite(o.endTime)||o.endTime<=o.time))
      throw new Error(label+': '+o.kind+' has invalid duration');
  }
  return map;
}
export function parseImportedOsu(text,label='beatmap'){
  return validateImportedMap(parseOsu(text),label);
}
// One broken difficulty must not sink the whole set: playable maps are
// kept in archive order, broken ones are reported by name so the status
// line can say what was skipped and why.
export function collectOszMaps(entries){
  const files=(entries||[]).filter(x=>x.name.toLowerCase().endsWith('.osu'));
  if(!files.length)throw new Error('No .osu difficulties in this set');
  const maps=[],skipped=[];
  for(const f of files){
    try{maps.push(parseImportedOsu(new TextDecoder().decode(f.data),f.name))}
    catch(err){skipped.push({name:f.name,error:err.message})}
  }
  if(!maps.length)
    throw new Error('No playable difficulties in this set ('+skipped[0].error+')');
  return{maps,skipped};
}
// Audio lookup by basename. An empty AudioFilename must match nothing:
// a directory entry like "folder/" has an empty basename too and used
// to be picked as the song audio.
export function findOszAudio(entries,map){
  const wanted=(map?.audioFile||'').split(/[\\/]/).pop().toLowerCase();
  if(!wanted)return null;
  return (entries||[]).find(x=>
    x.name.split('/').pop().toLowerCase()===wanted&&x.data?.length)||null;
}
export function parseImportedSkin(entries){
  const ini=(entries||[]).find(x=>x.name.toLowerCase().endsWith('skin.ini'));
  if(!ini)throw new Error('No skin.ini in this .osk, not a skin file');
  const text=new TextDecoder().decode(ini.data);
  if(!text.trim())throw new Error('skin.ini in this .osk is empty');
  const skin=parseSkinIni(text);
  return{skin,hasColors:skin.comboColors.length>0};
}
export function beatmapsetId(input){
  const s=String(input||'').trim();
  const m=s.match(/beatmapsets\/(\d+)/)||s.match(/^(\d+)$/);
  return m?m[1]:null;
}

// Spin In (SI, 1.00x, Standard only): no approach circles. Each hit
// circle and slider head spins in instead: it appears at 0.30x size
// rotated -360 degrees and eases linearly to full size upright exactly
// at its hit time, so the spin itself carries the timing read. At or
// after hit time it is upright full size like nomod. Judged radius,
// positions and judgements are nomod; excludes HD TC GR DF DP, see
// applyMods. In the other three modes only the 1.00x multiplier applies.
export const SPIN_IN_START_SCALE=.3;
export function spinInState(time,hitTime,preempt){
  const raw=(hitTime-time)/Math.max(1,preempt);
  const frac=Number.isFinite(raw)?clamp(raw,0,1):0;
  return {scale:1-(1-SPIN_IN_START_SCALE)*frac,
    angle:-2*Math.PI*frac,frac};
}

// Approach Different (AD, 1.00x, Standard only): the approach circle
// still starts at 3x the hit circle one preempt before the hit and
// lands exactly on it at hit time, but it shrinks on a squared curve
// instead of linearly: fast at first, then easing in slowly, so the
// timing read near the hit is finer and early reading is harder.
// Judged radius, positions and judgements are nomod; excludes the
// mods that remove or replace the approach circle (HD TC GR DF SI),
// see applyMods. In the other three modes only the 1.00x applies.
export function approachDifferentScale(time,hitTime,preempt){
  const raw=(hitTime-time)/Math.max(1,preempt);
  const frac=Number.isFinite(raw)?clamp(raw,0,1):0;
  return 1+2*frac*frac;
}

// Wind Up (WU, 1.00x, all modes): playback rate ramps linearly with
// song progress from 1.00x at time 0 to 1.50x at the map duration,
// then holds 1.50x. It excludes the fixed speed mods (DT NC HT DC),
// see applyMods. Imported audio follows via playbackRate; the
// performance clock warps by the exact integral of the rate curve,
// song = 2D(exp(real/2D)-1), so objects, judgements and the rate
// readout all read the same song time. Lead-in (negative real time)
// stays 1.00x so the countdown is untouched.
export const WIND_UP_END_RATE=1.5;
export function windUpRate(time,durationMs){
  if(!Number.isFinite(time)||!(durationMs>0))return 1;
  return 1+(WIND_UP_END_RATE-1)*clamp(time/durationMs,0,1);
}
export function windUpSongTime(realMs,durationMs){
  if(!Number.isFinite(realMs)||!(durationMs>0)||realMs<=0)return realMs;
  return 2*durationMs*(Math.exp(realMs/(2*durationMs))-1);
}

// Wind Down (WD, 1.00x, all modes): mirror of Wind Up. Rate ramps
// linearly with song progress from 1.00x at time 0 to 0.50x at the
// map duration, then holds 0.50x. Excludes DT NC HT DC and WU, see
// applyMods. Clock warp is the exact integral of the rate curve,
// song = 2D(1-exp(-real/2D)), so the map takes 2D ln 2 real ms.
// Lead-in (negative real time) stays 1.00x.
export const WIND_DOWN_END_RATE=.5;
export function windDownRate(time,durationMs){
  if(!Number.isFinite(time)||!(durationMs>0))return 1;
  return 1-(1-WIND_DOWN_END_RATE)*clamp(time/durationMs,0,1);
}
export function windDownSongTime(realMs,durationMs){
  if(!Number.isFinite(realMs)||!(durationMs>0)||realMs<=0)return realMs;
  return 2*durationMs*(1-Math.exp(-realMs/(2*durationMs)));
}

// Adaptive Speed (AS, 1.00x, all modes): playback rate follows the
// player's accuracy instead of the map clock. Before the first
// judgement the rate is 1.00x; after that it is 0.50x at 0 percent
// accuracy, 1.00x at 50 percent and 1.50x at 100 percent, linear in
// between, so a clean play speeds up and a struggling play slows
// down. Excludes DT NC HT DC WU WD AT CN, see applyMods. The clock
// has no closed form because accuracy changes mid-play, so a tracker
// integrates real elapsed time at the current rate; lead-in stays
// 1.00x and a backwards real clock never rewinds song time.
export const ADAPTIVE_MIN_RATE=.5,ADAPTIVE_MAX_RATE=1.5;
export function adaptiveSpeedRate(accPercent,judged){
  if(!(judged>0)||!Number.isFinite(accPercent))return 1;
  return clamp(ADAPTIVE_MIN_RATE+
    (ADAPTIVE_MAX_RATE-ADAPTIVE_MIN_RATE)*clamp(accPercent,0,100)/100,
    ADAPTIVE_MIN_RATE,ADAPTIVE_MAX_RATE);
}
export function createAdaptiveSpeed(){
  return{songMs:0,lastRealMs:0,rate:1};
}
export function adaptiveSpeedUpdate(tracker,realMs,accPercent,judged){
  if(!tracker||!Number.isFinite(realMs))return realMs;
  if(realMs<=0){tracker.songMs=0;tracker.lastRealMs=0;tracker.rate=1;
    return realMs}
  tracker.rate=adaptiveSpeedRate(accPercent,judged);
  tracker.songMs+=Math.max(0,realMs-tracker.lastRealMs)*tracker.rate;
  tracker.lastRealMs=Math.max(tracker.lastRealMs,realMs);
  return tracker.songMs;
}
