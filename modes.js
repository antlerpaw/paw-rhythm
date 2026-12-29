// Catch and mania mechanics for Paw Rhythm.
// Numbers studied from the osu! wiki and ppy/osu FOSS (MIT licence).
// Original code and assets only. No branding, beatmaps, skins or music copied.
import {clamp,sliderBallAt,taikoWindows,judgeTaiko,timingAt,synesthesiaColor,simplifiedRhythmTime} from './rhythm.js';

// ---- taiko ---------------------------------------------------------------
// Native taiko objects in the .osu format: a circle is don, kat when the
// whistle (2) or clap (8) hitSound bit is set, and a large note when the
// finish (4) bit is set. A slider is a drumroll and a spinner is a swell
// (denden). Converted maps follow the same hitSound rule, so the builtin
// maps author whistle and finish bits to give Taiko a real pattern
// instead of the old every-third-note guess that ignored the file.
// Swap (taiko only, 1.00x): every don becomes a kat and every kat
// becomes a don, large notes included, so the colour on screen and
// the key that judges it flip together. Timing, count, large flag
// and drumroll/swell alternation are untouched; specials have no
// fixed colour to swap. In the other three modes only the 1.00x
// multiplier applies.
// Synesthesia (every mode, 1.00x): notes, fruit and mania keys take
// the beat-snap colour Standard already used (1/1 white, 1/2 red,
// 1/4 blue, ...), instead of don/kat, combo or lane colours. Taiko
// keeps a don/kat core dot so the key to hit stays readable, catch
// bananas stay yellow and hyperfruit still flashes red over it.
// Timing and judgements are untouched.
// Simplified Rhythm (taiko only, 0.60x): notes on a pure 1/6 snap
// move to the nearest 1/4 snap (see simplifiedRhythmTime), so a
// 1/6 pattern reads as 1/4. If the move lands on a note already
// there the two collapse into one, keeping the large flag, since
// taiko cannot judge two notes at the same moment. Drumrolls and
// swells keep their times.
export function taikoNotes(map,swap=false,synesthesia=false,simplified=false){
  const out=[];
  for(const o of map.objects||[]){
    const bits=o.hitSound||0;
    if(o.kind==='slider'){
      const ticks=[o.time,...(o.ticks||[]).map(t=>t.time),
        ...(o.repeats||[])].filter(t=>t<o.endTime).sort((a,b)=>a-b);
      out.push({kind:'drumroll',time:o.time,endTime:o.endTime,
        large:!!(bits&4),ticks,hits:0,lastKat:null,done:false,
        color:synesthesia?synesthesiaColor(o.time,map.timing):null});
    }else if(o.kind==='spinner'){
      out.push({kind:'swell',time:o.time,endTime:o.endTime,
        required:Math.max(3,Math.ceil((o.endTime-o.time)/250)),
        hits:0,lastKat:null,done:false,completed:false,
        color:synesthesia?synesthesiaColor(o.time,map.timing):null});
    }else{
      const time=simplified?simplifiedRhythmTime(o.time,map.timing):o.time;
      out.push({kind:'note',time,endTime:time,
        kat:!!(bits&10)!==!!swap,large:!!(bits&4),done:false,
        color:synesthesia?synesthesiaColor(o.time,map.timing):null});
    }
  }
  out.sort((a,b)=>a.time-b.time);
  if(!simplified)return out;
  const deduped=[];
  for(const n of out){
    const prev=deduped[deduped.length-1];
    if(n.kind==='note'&&prev&&prev.kind==='note'&&prev.time===n.time){
      prev.large=prev.large||n.large;continue;
    }
    deduped.push(n);
  }
  return deduped;
}
// Large notes pay double on a single correct hit. Hitting both don or
// both kat keys at once, the way the original rewards large notes, is
// not modelled: Paw Rhythm has one don and one kat key.
export function taikoNoteScore(great,combo,large){
  return Math.round(great*(1+combo/20))*(large?2:1);
}
// Taiko note lifecycle, the real miss window: a hit only consumes the
// note inside the MISS window for the effective OD (mods included).
// Hitting earlier does nothing and the note can still be hit on time,
// instead of the old fixed 220 ms search eating it as a MISS. Inside
// the window the wrong colour, or the right colour outside the OK
// edge, is a MISS. An unhit note misses when the MISS edge passes,
// not at a fixed 180 ms, so high OD notes cannot linger and swallow
// the hit meant for the next note in a dense stream.
export function taikoNoteHit(note,kat,time,od){
  if(!note||note.done||note.kind!=='note')return null;
  const error=time-note.time;
  if(Math.abs(error)>taikoWindows(od).miss)return null;
  note.done=true;
  const j=note.kat===kat?judgeTaiko(error,od):{great:0,label:'MISS'};
  return{label:j.label,great:j.great,
    counts:j.label==='GREAT'?'n300':j.label==='OK'?'n100':'nMiss',
    combo:j.great>0?1:-1};
}
export function taikoNoteUpdate(note,time,od){
  if(!note||note.done||note.kind!=='note')return null;
  if(time<=note.time+taikoWindows(od).miss)return null;
  note.done=true;
  return{label:'MISS',great:0,counts:'nMiss',combo:-1};
}
// Drumroll and swell hits must alternate don and kat. Each alternating
// hit inside the object scores a flat 300 and never touches combo or
// accuracy counts. A swell that reaches its required hits pays a one
// time 1100 bonus and completes. Same-side repeats and hits outside
// the object score nothing and are not penalised.
export function taikoSpecialHit(note,kat,time){
  if(!note||note.done||(note.kind!=='drumroll'&&note.kind!=='swell'))
    return null;
  if(time<note.time||time>note.endTime)return null;
  if(note.lastKat===kat)return{score:0,hits:note.hits,alternating:false};
  note.lastKat=kat;note.hits++;
  let score=300,completed=false;
  if(note.kind==='swell'&&!note.completed&&note.hits>=note.required){
    note.completed=true;completed=true;score+=1100;
  }
  return{score,hits:note.hits,alternating:true,completed};
}

// Taiko accuracy counts GREAT as 1 and OK as 0.5 over all judged notes;
// drumroll and swell hits never enter it. Grades follow the stable
// proportion rule like Standard, without the 50s clause: SS at 100
// percent, S over 90 percent GREAT with no misses, A over 80 percent
// GREAT with no misses or over 90 percent with misses, B at 70/80,
// C over 60, else D. The old finish screen graded Taiko by raw
// accuracy bands, so a perfect play earned only S and D never existed.
export function taikoAccuracy(counts){
  const total=counts.n300+counts.n100+counts.nMiss;
  if(!total)return 100;
  return (counts.n300+counts.n100*.5)/total*100;
}
export function taikoGrade(counts){
  const total=counts.n300+counts.n100+counts.nMiss;
  if(!total)return'D';
  if(taikoAccuracy(counts)===100)return'SS';
  const r=counts.n300/total;
  if(counts.nMiss===0&&r>.9)return'S';
  if((r>.8&&counts.nMiss===0)||r>.9)return'A';
  if((r>.7&&counts.nMiss===0)||r>.8)return'B';
  if(r>.6)return'C';
  return'D';
}

// ---- catch ---------------------------------------------------------------
// Catcher base size 106.75, allowed catch range 0.8, scale from CS:
// (1 - 0.7 * (CS - 5) / 5). Walk speed 0.5 px/ms, dash 1.0 px/ms.
export function catcherScale(cs){return 1-.7*(cs-5)/5}
export function catchWidth(cs){return 106.75*catcherScale(cs)*.8}
export const CATCH_WALK_SPEED=.5;
export const CATCH_DASH_SPEED=1;
// Hyperfruit: next object unreachable even dashing, accounting for plate.
export function hyperDashModifier(fromX,fromTime,toX,toTime,cs){
  const dist=Math.abs(toX-fromX)-catchWidth(cs)/2;
  if(dist<=0)return 1;
  const dt=Math.max(1,toTime-fromTime-1000/60);
  const velocity=dist/dt;
  return velocity>CATCH_DASH_SPEED?velocity/CATCH_DASH_SPEED:1;
}
// Banana shower timing, the real generation rule: a banana at the
// spinner start and at its end, with the duration split into the
// smallest power of two segment count that puts the spacing in the
// 50 to 100 ms band. So 250 ms makes 5 bananas 62.5 ms apart, 800 ms
// makes 9 at exactly 100 ms, and 801 ms jumps to 17 at about 50 ms.
// A zero length spinner still makes its start and end bananas.
export function bananaShowerTimes(start,end){
  const duration=Math.max(0,end-start);
  let segments=1;
  while(duration/segments>100)segments*=2;
  const times=[];
  for(let i=0;i<=segments;i++)times.push(start+duration*i/segments);
  return times;
}
// Small droplet timing inside a juice stream: droplets only fill gaps
// over 80 ms between consecutive fruits or large droplets (drops), and
// the gap is subdivided into evenly spaced intervals of at most
// 100 ms with a droplet at each interior point. The old fixed 90 ms
// sampling ignored the tick and repeat anchors, so droplets could land
// almost on top of a drop and long tick gaps were filled unevenly.
export function dropletTimesBetween(start,end){
  const gap=end-start;
  if(gap<=80)return[];
  const segments=Math.max(2,Math.ceil(gap/100));
  const times=[];
  for(let i=1;i<segments;i++)times.push(start+gap*i/segments);
  return times;
}
// Convert a parsed map to catch objects. Circles become fruit, sliders
// become juice streams (fruit, large droplets at ticks and repeats, small
// droplets along the path, fruit at the end), spinners become banana
// showers. Native catch maps use the same object types in the file.
// Mirror (catch, 1.00x): every fruit, droplet and banana flips
// horizontally, x becomes 512 - x, before hyperfruit marking, so
// distances and hyperdash are unchanged and the drawn fruit is
// the judged fruit. Timing and judgements are nomod.
export function catchObjects(map,synesthesia=false,mirror=false){
  const out=[];
  for(const o of map.objects||[]){
    if(o.kind==='circle'||o.kind==='hold'){
      out.push({kind:'fruit',x:o.x,time:o.time,color:o.color,newCombo:o.newCombo});
    }else if(o.kind==='slider'){
      out.push({kind:'fruit',x:o.x,time:o.time,color:o.color,newCombo:o.newCombo});
      for(const tick of o.ticks||[])
        out.push({kind:'droplet',large:true,x:tick.pos.x,time:tick.time,color:o.color});
      for(const repeat of o.repeats||[]){
        const p=sliderBallAt(o,repeat);
        out.push({kind:'fruit',x:p.x,time:repeat,color:o.color});
      }
      const end=o.endPos||sliderBallAt(o,o.endTime);
      out.push({kind:'fruit',x:end.x,time:o.endTime,color:o.color});
      // small droplets fill only the gaps between the stream anchors
      // (start fruit, drops, repeat fruit, end fruit), following the
      // slider ball path at their own time
      const anchors=[o.time,...(o.ticks||[]).map(t=>t.time),
        ...(o.repeats||[]),o.endTime].sort((a,b)=>a-b);
      for(let i=0;i<anchors.length-1;i++)
        for(const t of dropletTimesBetween(anchors[i],anchors[i+1])){
          const p=sliderBallAt(o,t);
          out.push({kind:'droplet',large:false,x:p.x,time:t,color:o.color});
        }
    }else if(o.kind==='spinner'){
      // deterministic banana placement, seeded by start time; the
      // timing itself follows bananaShowerTimes above
      let seed=Math.floor(o.time)||1;
      const rand=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
      for(const t of bananaShowerTimes(o.time,o.endTime))
        out.push({kind:'banana',x:40+rand()*432,time:t,color:'#ffd23f'});
    }
  }
  out.sort((a,b)=>a.time-b.time);
  if(mirror)for(const o of out)o.x=512-o.x;
  if(synesthesia)for(const o of out)if(o.kind!=='banana')
    o.color=synesthesiaColor(o.time,map.timing);
  // Mark hyperfruit: a fruit or a drop (large droplet) whose next
  // fruit or drop is unreachable at dash speed from its position.
  // Drops can carry hyperdash too, not only fruit.
  const cs=map.difficulty?.cs??4;
  const targets=out.filter(o=>o.kind==='fruit'||(o.kind==='droplet'&&o.large));
  for(let i=0;i<targets.length-1;i++){
    const a=targets[i],b=targets[i+1];
    const mod=hyperDashModifier(a.x,a.time,b.x,b.time,cs);
    if(mod>1){a.hyper=true;a.hyperModifier=mod;a.hyperTargetX=b.x}
  }
  return out;
}
// Rotten Fruits (RF): pass rotten=true and judgement inverts for
// fruit and droplets - dodged scores like a catch, caught misses
// like a drop. Bananas never invert, they stay bonus only.
export function catchJudge(obj,caught,rotten=false){
  if(obj.kind==='banana')return{score:caught?1100:0,combo:0,counts:null};
  const hit=rotten?!caught:caught;
  if(obj.kind==='droplet'&&!obj.large)
    return{score:hit?10:0,combo:0,counts:hit?'n50':'dropletMiss'};
  if(obj.kind==='droplet'&&obj.large)
    return{score:hit?30:0,combo:hit?1:-1,counts:hit?'n100':'nMiss'};
  return{score:hit?300:0,combo:hit?1:-1,counts:hit?'n300':'nMiss'};
}
// Catch accuracy is a plain catch rate: caught fruit, drops and small
// droplets over all of them, bananas excluded (they never enter these
// counts). The old weighted 300/100/50 formula counted a caught small
// droplet as one sixth of a fruit, so catching everything except
// fruit timing still read far below the real accuracy. Grades are
// pure accuracy bands: SS 100, S over 98, A over 94, B over 90,
// C over 85, else D, and an S is possible with misses.
export function catchAccuracy(counts){
  const caught=counts.n300+counts.n100+counts.n50;
  const total=caught+counts.nMiss+(counts.dropletMiss||0);
  if(!total)return 100;
  return caught/total*100;
}
export function catchGrade(counts){
  const acc=catchAccuracy(counts);
  if(acc===100)return'SS';
  if(acc>98)return'S';
  if(acc>94)return'A';
  if(acc>90)return'B';
  if(acc>85)return'C';
  return'D';
}

// ---- mania ---------------------------------------------------------------
// Native mania windows by OD, converted maps use the fixed convert set.
export function maniaWindows(od,converted=false){
  if(converted)return{perfect:16,great:od>4?34:47,good:od>4?67:77,ok:97,meh:121,miss:158};
  return{perfect:16,great:64-3*od,good:97-3*od,ok:127-3*od,meh:151-3*od,miss:188-3*od};
}
export function judgeMania(errorMs,od,converted=false){
  const w=maniaWindows(od,converted),signed=Math.round(errorMs),e=Math.abs(signed);
  // Late MEH hits are impossible: a note not hit by the late OK edge
  // is already a miss, however close to the MEH window it lands.
  // Early hits keep the full MEH window, and an early hit inside the
  // wider MISS window consumes the note as a miss.
  if(signed>w.ok)return{label:'MISS',value:0,counts:'miss'};
  if(e<=w.perfect)return{label:'PERFECT',value:320,counts:'perfect'};
  if(e<=w.great)return{label:'GREAT',value:300,counts:'great'};
  if(e<=w.good)return{label:'GOOD',value:200,counts:'good'};
  if(e<=w.ok)return{label:'OK',value:100,counts:'ok'};
  if(e<=w.meh)return{label:'MEH',value:50,counts:'meh'};
  return{label:'MISS',value:0,counts:'miss'};
}
// Hold note: one judgement from head error and tail release error.
// Releasing during the body caps the judgement at MEH. A missed head
// (null error) can still salvage MEH by holding the tail, and a tail
// released after the late OK edge is a miss, late MEH is impossible.
export function judgeManiaHold(headErrorMs,tailErrorMs,od,converted=false,broke=false){
  const w=maniaWindows(od,converted);
  if(tailErrorMs>w.ok)return{label:'MISS',value:0,counts:'miss'};
  if(headErrorMs===null||headErrorMs===undefined)
    return{label:'MEH',value:50,counts:'meh'};
  const head=Math.abs(headErrorMs),combined=head+Math.abs(tailErrorMs);
  const tiers=[
    ['PERFECT',320,'perfect',w.perfect*1.2,w.perfect*2.4],
    ['GREAT',300,'great',w.great*1.1,w.great*2.2],
    ['GOOD',200,'good',w.good,w.good*2],
    ['OK',100,'ok',w.ok,w.ok*2],
    ['MEH',50,'meh',w.meh,w.meh*2],
  ];
  for(const[label,value,counts,headMax,combinedMax]of tiers){
    if(head<=headMax&&combined<=combinedMax){
      if(broke&&value>50)return{label:'MEH',value:50,counts:'meh'};
      return{label,value,counts};
    }
  }
  // Anything else that held the tail window is MEH, not a miss: the
  // only hold miss is not having the key pressed for the tail.
  return{label:'MEH',value:50,counts:'meh'};
}
// Long note lifecycle, the real rules. The old code judged a hold the
// moment the key came up (MEH even if never re-pressed, so releasing
// at the head farmed MEH), auto-judged a perfect tail at endTime if
// still holding (never releasing was free), and auto-missed the whole
// note when the head window passed (no salvage). Now:
// - press before the early MISS window does nothing and is not eaten
// - an early press inside the MISS window but outside MEH misses the
//   head, the body can still be held for a capped MEH
// - releasing before the tail early MEH edge breaks the hold and
//   caps it at MEH, but the note stays alive: re-press and hold the
//   tail to salvage MEH, never re-press and it misses at the tail
// - missing the head entirely also only caps at MEH if the tail is
//   held and released in its window
// - holding through the tail past the late OK edge, or never having
//   the key down in the tail window, is a MISS
// - tap notes miss once the late OK edge passes, late MEH is
//   impossible, an early MISS-window press consumes the note
// Each returns {action, judgement?}: 'none', 'hold' (head or salvage
// press now holding), 'break', 'head-miss', or 'judge' with the final
// judgement, exactly once, when the note is done.
const MANIA_MISS={label:'MISS',value:0,counts:'miss'};
export function maniaNotePress(note,time,od,converted=false){
  if(!note||note.done||note.holding)return{action:'none'};
  const w=maniaWindows(od,converted),e=time-note.time;
  if(!note.hold){
    if(e<-w.miss||e>w.ok)return{action:'none'};
    note.done=true;
    return{action:'judge',judgement:judgeMania(e,od,converted)};
  }
  if(note.noRelease){
    // No Release: only the head is judged. A press inside the head
    // window records its error; an early MISS-window press or a late
    // press past the OK edge misses the head for good, there is no
    // tail salvage because the tail is never judged.
    if(e<-w.miss)return{action:'none'};
    note.holding=true;
    if(e>w.ok||e<-w.meh){note.headMissed=true;note.broke=true}
    else note.headError=e;
    return{action:'hold'};
  }
  if(time>note.endTime+w.ok)return{action:'none'};
  const headOpen=note.headError===null&&!note.headMissed&&!note.broke;
  if(headOpen&&e<-w.miss)return{action:'none'};
  note.holding=true;
  if(headOpen){
    if(e>w.ok||e<-w.meh){note.headMissed=true;note.broke=true}
    else note.headError=e;
  }else if(note.headError===null){
    note.headMissed=true;note.broke=true;
  }
  return{action:'hold'};
}
export function maniaNoteRelease(note,time,od,converted=false){
  if(!note||note.done||!note.holding)return{action:'none'};
  note.holding=false;
  if(!note.hold)return{action:'none'};
  if(note.noRelease){
    // Release timing is free under No Release: letting go at the
    // head, mid-body or past the tail all judge the head alone.
    note.done=true;
    return{action:'judge',judgement:note.headError===null
      ?{...MANIA_MISS}:judgeMania(note.headError,od,converted)};
  }
  const w=maniaWindows(od,converted),tailError=time-note.endTime;
  if(tailError<-w.meh){note.broke=true;return{action:'break'}}
  note.done=true;
  return{action:'judge',
    judgement:judgeManiaHold(note.headError,tailError,od,converted,note.broke)};
}
export function maniaNoteUpdate(note,time,od,converted=false){
  if(!note||note.done)return{action:'none'};
  const w=maniaWindows(od,converted);
  if(!note.hold){
    if(time>note.time+w.ok){note.done=true;
      return{action:'judge',judgement:{...MANIA_MISS}}}
    return{action:'none'};
  }
  if(note.noRelease){
    // Never pressed: misses at the head OK edge like a tap. Pressed
    // and still holding past the tail OK edge: the head judges
    // itself, holding through is not a miss under No Release.
    if(note.headError===null&&!note.holding&&time>note.time+w.ok){
      note.done=true;return{action:'judge',judgement:{...MANIA_MISS}}}
    if(time>note.endTime+w.ok){note.done=true;note.holding=false;
      return{action:'judge',judgement:note.headError===null
        ?{...MANIA_MISS}:judgeMania(note.headError,od,converted)}}
    return{action:'none'};
  }
  if(time>note.endTime+w.ok){
    note.done=true;note.holding=false;
    return{action:'judge',judgement:{...MANIA_MISS}};
  }
  if(note.headError===null&&!note.headMissed&&!note.holding
      &&time>note.time+w.ok){
    note.headMissed=true;note.broke=true;
    return{action:'head-miss'};
  }
  return{action:'none'};
}
export function maniaKeyCount(map,override=0){
  if(override>0)return clamp(Math.round(override),1,10);
  if(map.mode===3)return clamp(Math.round(map.difficulty?.cs||4),1,18);
  return 4; // converted maps default to 4K in Paw Rhythm, see docs gaps
}
export function maniaColumn(x,keys){return clamp(Math.floor(x/512*keys),0,keys-1)}
// Mirror (mania only, 1.00x): every note flips to the mirrored
// column, leftmost becomes rightmost. The centre column of an odd
// key count maps to itself, holds flip whole, timing untouched.
export function mirrorColumn(column,keys){
  return clamp(keys-1-column,0,keys-1);
}
// Random (mania only, 1.00x): columns are shuffled by a seeded
// permutation, so every original column lands on one new column for
// the whole play. Chords stay chords, holds move whole and timing is
// untouched; only the pattern reading changes. Same seed, same chart,
// so a shuffle is reproducible in tests. A shuffle that would leave
// every column in place rotates by one instead, 1K excepted.
export function randomPermutation(keys,seed=0){
  const n=clamp(Math.round(keys)||1,1,18);
  const perm=Array.from({length:n},(_,i)=>i);
  let s=(Math.floor(Math.abs(seed||0))>>>0)||0x9e3779b9;
  const next=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296};
  for(let i=n-1;i>0;i--){const j=Math.floor(next()*(i+1));
    [perm[i],perm[j]]=[perm[j],perm[i]]}
  if(n>1&&perm.every((c,i)=>c===i))perm.push(perm.shift());
  return perm;
}
// Hold Off (mania only, 0.90x): every hold note, native long notes
// and sliders converted to holds alike, becomes a plain tap note at
// its head time. Column, head timing and note count are untouched;
// there is no body to hold and no tail release to time, so the press
// judges it at once and an unhit note misses at the head OK edge,
// not at the old tail. Stacks with MR, RD, FI and speed mods.
// Invert (mania only, 1.00x): hold the keys to the beat. Every note
// becomes a hold filling the gap to the next note in its column,
// ending half a beat before that next head so the release and the
// next press stay separate; the last note in a column holds one
// beat. A note with no room (next head within half a beat) stays a
// tap. Existing holds are retimed to the same gap rule. Column,
// head timing and count are untouched; incompatible with HO.
// No Release (mania only, 0.90x): hold notes keep their body on
// screen but only the head press is judged, release timing is free
// and holding through the tail is safe. Incompatible with HO and IN.
export function maniaNotes(map,override=0,mirror=false,randomSeed=null,holdOff=false,invert=false,noRelease=false,synesthesia=false,dualStages=false){
  // Dual Stages: converts only, base capped at 5K so two stages
  // stay inside the 10K layout; native mania maps ignore DS.
  const dual=!!dualStages&&map.mode!==3;
  const baseKeys=dual?Math.min(5,maniaKeyCount(map,override))
    :maniaKeyCount(map,override);
  const keys=dual?baseKeys*2:baseKeys;
  const perm=randomSeed===null||randomSeed===undefined?null
    :randomPermutation(baseKeys,randomSeed);
  const notes=[];
  for(const o of map.objects||[]){
    if(o.kind==='spinner')continue; // spinners do not convert to mania notes
    const hold=!holdOff&&(o.kind==='hold'||o.kind==='slider');
    let column=maniaColumn(o.x,baseKeys);
    if(mirror)column=mirrorColumn(column,baseKeys);
    if(perm)column=perm[column];
    for(let stage=0;stage<(dual?2:1);stage++)
      notes.push({time:o.time,endTime:hold?o.endTime:o.time,
        column:column+stage*baseKeys,stage,hold,keys,
        color:synesthesia?synesthesiaColor(o.time,map.timing):o.color,
        done:false,holding:false,headError:null,headMissed:false,broke:false,
        noRelease:!!noRelease&&hold});
  }
  notes.sort((a,b)=>a.time-b.time||a.column-b.column);
  if(invert&&!holdOff){
    const byColumn=new Map();
    for(const n of notes){
      if(!byColumn.has(n.column))byColumn.set(n.column,[]);
      byColumn.get(n.column).push(n);
    }
    for(const col of byColumn.values())for(let i=0;i<col.length;i++){
      const n=col[i],beat=timingAt(map,n.time).beatLength||500;
      const end=i+1<col.length?col[i+1].time-beat/2:n.time+beat;
      if(end>n.time){n.hold=true;n.endTime=end}
      else{n.hold=false;n.endTime=n.time}
    }
  }
  return notes;
}
export function maniaAccuracy(counts){
  const total=(counts.perfect||0)+(counts.great||0)+(counts.good||0)
    +(counts.ok||0)+(counts.meh||0)+(counts.miss||0);
  if(!total)return 100;
  const weighted=((counts.perfect||0)+(counts.great||0))*300
    +(counts.good||0)*200+(counts.ok||0)*100+(counts.meh||0)*50;
  return weighted/(total*300)*100;
}
// Mania grades are pure accuracy bands like Catch, with wider cuts:
// SS 100, S over 95, A over 90, B over 80, C over 70, else D. The
// old finish screen stopped at C, so a 40 percent play graded C.
export function maniaGrade(counts){
  const acc=maniaAccuracy(counts);
  if(acc===100)return'SS';
  if(acc>95)return'S';
  if(acc>90)return'A';
  if(acc>80)return'B';
  if(acc>70)return'C';
  return'D';
}
export const MANIA_KEY_LAYOUTS={
  1:['Space'],2:['KeyF','KeyJ'],3:['KeyF','Space','KeyJ'],
  4:['KeyD','KeyF','KeyJ','KeyK'],5:['KeyD','KeyF','Space','KeyJ','KeyK'],
  6:['KeyS','KeyD','KeyF','KeyJ','KeyK','KeyL'],
  7:['KeyS','KeyD','KeyF','Space','KeyJ','KeyK','KeyL'],
  8:['KeyA','KeyS','KeyD','KeyF','KeyJ','KeyK','KeyL','Semicolon'],
  9:['KeyA','KeyS','KeyD','KeyF','Space','KeyJ','KeyK','KeyL','Semicolon'],
  10:['KeyA','KeyS','KeyD','KeyF','KeyV','KeyN','KeyJ','KeyK','KeyL','Semicolon'],
};
export function maniaKeys(keys){
  return MANIA_KEY_LAYOUTS[clamp(keys,1,10)]||MANIA_KEY_LAYOUTS[4];
}
// Per-source mania input tracking. Each finger (pointerId) and each
// keyboard key is its own source, so lifting one finger only releases
// its own column, and a column held by two sources (two fingers, or a
// finger plus a key) stays held until the last source lets go. Without
// this, any pointerup released every column and broke hold notes in
// other lanes on multitouch.
// press(source,column) -> true only when the column was not held yet,
// so the caller fires exactly one press judgement per column hold.
// release(source) -> the column to release, or null when that source
// was unknown or another source still holds the same column.
export function createManiaInputTracker(){
  const bySource=new Map(),holders=new Map();
  return{
    press(source,column){
      if(bySource.has(source))return false;
      bySource.set(source,column);
      const count=(holders.get(column)||0)+1;
      holders.set(column,count);
      return count===1;
    },
    release(source){
      if(!bySource.has(source))return null;
      const column=bySource.get(source);
      bySource.delete(source);
      const count=(holders.get(column)||1)-1;
      if(count>0){holders.set(column,count);return null}
      holders.delete(column);
      return column;
    },
    held(column){return holders.has(column)},
    clear(){bySource.clear();holders.clear()},
  };
}
// Accuracy Challenge progress for the custom modes, in object
// units like rhythm.js accuracyChallenge expects: earned is the
// accuracy weight collected so far, judged how many judgeable
// objects are resolved. Taiko OK earns half, catch bananas never
// enter, mania PERFECT and GREAT both earn full like its accuracy.
export function accuracyProgress(mode,counts={}){
  const c=counts;
  if(mode==='taiko')return{earned:(c.n300||0)+(c.n100||0)*.5,
    judged:(c.n300||0)+(c.n100||0)+(c.nMiss||0)};
  if(mode==='catch'){const caught=(c.n300||0)+(c.n100||0)+(c.n50||0);
    return{earned:caught,judged:caught+(c.nMiss||0)+(c.dropletMiss||0)}}
  if(mode==='mania')return{
    earned:(c.perfect||0)+(c.great||0)+(c.good||0)*2/3+(c.ok||0)/3+(c.meh||0)/6,
    judged:(c.perfect||0)+(c.great||0)+(c.good||0)+(c.ok||0)+(c.meh||0)+(c.miss||0)};
  return{earned:0,judged:0};
}
// Score V2 combo denominator for the custom modes: exactly the
// objects that can raise combo. Taiko drumroll/swell and catch small
// droplets and bananas never raise combo, so they never enter it;
// catch fruit and large droplets and every mania note (holds judge
// once) do. Pair with accuracyProgress earned over the judgeable
// count for the accuracy portion.
export function scoreV2MaxCombo(mode,notes=[]){
  if(mode==='taiko')return notes.filter(n=>n.kind==='note').length;
  if(mode==='catch')return notes.filter(n=>n.kind==='fruit'||
    (n.kind==='droplet'&&n.large)).length;
  if(mode==='mania')return notes.length;
  return 0;
}
export const GAME_MODES=[
  {id:'standard',label:'Standard',nativeMode:0},
  {id:'taiko',label:'Taiko',nativeMode:1},
  {id:'catch',label:'Catch',nativeMode:2},
  {id:'mania',label:'Mania',nativeMode:3},
];
