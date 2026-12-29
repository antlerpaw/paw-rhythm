import test from 'node:test';
import assert from 'node:assert/strict';
import {builtinMap,parseOsu,applyMods,MODS,synesthesiaColor} from '../rhythm.js';
import {catchObjects,catchWidth,catcherScale,catchJudge,catchAccuracy,catchGrade,
  taikoAccuracy,taikoGrade,maniaGrade,
  bananaShowerTimes,dropletTimesBetween,
  hyperDashModifier,maniaWindows,judgeMania,judgeManiaHold,maniaNotes,
  maniaKeyCount,maniaColumn,maniaAccuracy,maniaKeys,GAME_MODES,
  createManiaInputTracker,taikoNotes,taikoNoteScore,taikoSpecialHit,taikoNoteHit,taikoNoteUpdate,
  maniaNotePress,maniaNoteRelease,maniaNoteUpdate,accuracyProgress,mirrorColumn,randomPermutation,scoreV2MaxCombo} from '../modes.js';
import {createScoreV2,scoreV2AddCombo,scoreV2Score} from '../rhythm.js';

test('four game modes catalog',()=>{
  assert.deepEqual(GAME_MODES.map(m=>m.id),['standard','taiko','catch','mania']);
});
test('catch width and scale follow CS formula',()=>{
  assert.equal(catcherScale(5),1);
  assert.ok(Math.abs(catchWidth(5)-85.4)<0.01);
  assert.ok(catchWidth(2)>catchWidth(5)&&catchWidth(5)>catchWidth(8));
});
test('catch conversion makes fruit droplets and bananas',()=>{
  const objs=catchObjects(builtinMap());
  assert.ok(objs.some(o=>o.kind==='fruit'));
  assert.ok(objs.some(o=>o.kind==='droplet'&&o.large));
  assert.ok(objs.some(o=>o.kind==='droplet'&&!o.large));
  assert.ok(objs.some(o=>o.kind==='banana'));
  assert.deepEqual(catchJudge({kind:'fruit'},true),{score:300,combo:1,counts:'n300'});
  assert.deepEqual(catchJudge({kind:'droplet',large:false},false),
    {score:0,combo:0,counts:'dropletMiss'});
  assert.equal(catchJudge({kind:'banana'},true).score,1100);
  assert.equal(catchAccuracy({n300:1,n100:0,n50:0,nMiss:0,dropletMiss:0}),100);
});
test('banana shower splits duration into power of two 50 to 100ms spacing',()=>{
  // start and end bananas always, count is segments plus one
  assert.deepEqual(bananaShowerTimes(1000,1250),
    [1000,1062.5,1125,1187.5,1250]);
  assert.equal(bananaShowerTimes(0,800).length,9);
  assert.equal(bananaShowerTimes(0,800)[1],100);
  // one millisecond longer halves the spacing and doubles the count
  assert.equal(bananaShowerTimes(0,801).length,17);
  assert.ok(Math.abs(bananaShowerTimes(0,801)[1]-50.0625)<1e-9);
  assert.deepEqual(bananaShowerTimes(500,500),[500,500]);
  assert.deepEqual(bananaShowerTimes(0,100),[0,100]);
  const objs=catchObjects(builtinMap());
  const bananas=objs.filter(o=>o.kind==='banana');
  assert.ok(bananas.length>2);
  assert.equal(bananas[bananas.length-1].time,
    Math.max(...builtinMap().objects.map(o=>o.endTime)));
});
test('small droplets only fill anchor gaps over 80ms, evenly',()=>{
  assert.deepEqual(dropletTimesBetween(0,80),[]);
  assert.deepEqual(dropletTimesBetween(0,90),[45]);
  assert.deepEqual(dropletTimesBetween(0,200),[100]);
  assert.deepEqual(dropletTimesBetween(0,250),[250/3,500/3]);
  for(const gap of [81,150,333,1000]){
    const times=[0,...dropletTimesBetween(0,gap),gap];
    for(let i=1;i<times.length;i++)
      assert.ok(times[i]-times[i-1]<=100+1e-9);
  }
  // in a converted stream no small droplet sits on a fruit or drop time
  const objs=catchObjects(builtinMap());
  const anchors=new Set(objs.filter(o=>o.kind==='fruit'
    ||(o.kind==='droplet'&&o.large)).map(o=>Math.round(o.time)));
  for(const o of objs.filter(o=>o.kind==='droplet'&&!o.large))
    assert.ok(!anchors.has(Math.round(o.time)));
});
test('hyperdash can sit on a drop, not only on fruit',()=>{
  // fast slider: its last tick (drop) sits just before the far end
  // fruit, so the drop itself must carry the hyperdash
  const map=parseOsu(`osu file format v14
[General]
Mode: 0
[Metadata]
Title:Hyper
Version:Test
[Difficulty]
HPDrainRate:5
CircleSize:5
OverallDifficulty:5
ApproachRate:5
SliderMultiplier:1.4
SliderTickRate:1
[TimingPoints]
0,100,4,1,0,80,1,0
[HitObjects]
32,192,1000,2,0,L|480:192,1,448
`);
  const objs=catchObjects(map);
  const drop=objs.filter(o=>o.kind==='droplet'&&o.large).at(-1);
  assert.ok(drop,'expected a drop from the slider tick');
  assert.equal(drop.hyper,true);
  assert.ok(drop.hyperModifier>1&&drop.hyperTargetX===480);
});
test('hyperdash only when dash cannot reach',()=>{
  assert.equal(hyperDashModifier(100,0,150,1000,5),1);
  assert.ok(hyperDashModifier(0,0,512,200,5)>1);
});
test('mania windows native and converted',()=>{
  assert.deepEqual(maniaWindows(8),{perfect:16,great:40,good:73,ok:103,meh:127,miss:164});
  assert.equal(maniaWindows(8,true).great,34);
  assert.equal(maniaWindows(3,true).great,47);
  assert.equal(judgeMania(10,8).label,'PERFECT');
  assert.equal(judgeMania(40,8).label,'GREAT');
  assert.equal(judgeMania(500,8).label,'MISS');
});
test('mania hold judgement and break cap',()=>{
  assert.equal(judgeManiaHold(5,5,8).label,'PERFECT');
  assert.equal(judgeManiaHold(5,5,8,false,true).label,'MEH');
  assert.equal(judgeManiaHold(500,500,8).label,'MISS');
});
test('mania late MEH is impossible, early MISS window consumes',()=>{
  // OD8 windows: ok 103, meh 127, miss 164
  assert.equal(judgeMania(103,8).label,'OK');
  assert.equal(judgeMania(110,8).label,'MISS');
  assert.equal(judgeMania(-120,8).label,'MEH');
  assert.equal(judgeMania(-150,8).label,'MISS');
  const tap=()=>({time:1000,endTime:1000,hold:false,done:false,holding:false});
  let n=tap();
  assert.equal(maniaNotePress(n,800,8).action,'none'); // before MISS window
  assert.equal(n.done,false);
  assert.equal(maniaNotePress(n,850,8).judgement.label,'MISS'); // early miss
  n=tap();
  assert.equal(maniaNoteUpdate(n,1103,8).action,'none');
  assert.equal(maniaNoteUpdate(n,1104,8).judgement.label,'MISS');
  assert.equal(maniaNotePress(n,1110,8).action,'none');
});
test('mania long note break, re-press salvage, tail miss rules',()=>{
  const hold=()=>({time:1000,endTime:3000,hold:true,done:false,holding:false,
    headError:null,headMissed:false,broke:false});
  // clean hold and release on the tail
  let n=hold();
  assert.equal(maniaNotePress(n,1005,8).action,'hold');
  assert.equal(maniaNoteUpdate(n,3000,8).action,'none');
  assert.equal(maniaNoteRelease(n,3005,8).judgement.label,'PERFECT');
  // break early, never re-press: no free MEH, misses at the tail
  n=hold();maniaNotePress(n,1000,8);
  assert.equal(maniaNoteRelease(n,1500,8).action,'break');
  assert.equal(n.done,false);
  assert.equal(maniaNoteUpdate(n,3103,8).action,'none');
  assert.equal(maniaNoteUpdate(n,3104,8).judgement.label,'MISS');
  // break early, re-press and hold the tail: capped MEH salvage
  n=hold();maniaNotePress(n,1000,8);maniaNoteRelease(n,1500,8);
  assert.equal(maniaNotePress(n,2500,8).action,'hold');
  assert.equal(maniaNoteRelease(n,3000,8).judgement.label,'MEH');
  // head missed entirely, tail held and released: MEH, not auto-miss
  n=hold();
  assert.equal(maniaNoteUpdate(n,1104,8).action,'head-miss');
  assert.equal(n.done,false);
  assert.equal(maniaNotePress(n,2900,8).action,'hold');
  assert.equal(maniaNoteRelease(n,3000,8).judgement.label,'MEH');
  // holding through the tail past late OK is a miss, not a free tail
  n=hold();maniaNotePress(n,1000,8);
  assert.equal(maniaNoteUpdate(n,3104,8).judgement.label,'MISS');
  assert.equal(maniaNoteRelease(n,3200,8).action,'none');
  // early head press inside MISS window misses head, tail salvages MEH
  n=hold();
  assert.equal(maniaNotePress(n,850,8).action,'hold');
  assert.equal(n.headMissed,true);
  assert.equal(maniaNoteRelease(n,3000,8).judgement.label,'MEH');
  // press before the MISS window does not eat the head
  n=hold();
  assert.equal(maniaNotePress(n,800,8).action,'none');
  assert.equal(n.holding,false);
  assert.equal(maniaNotePress(n,1000,8).action,'hold');
  assert.equal(maniaNoteRelease(n,3000,8).judgement.label,'PERFECT');
});
test('mania notes columns keys and native hold parsing',()=>{
  const map=parseOsu(`osu file format v14
[General]
Mode: 3
[Metadata]
Title:Keys
Version:4K
[Difficulty]
HPDrainRate:5
CircleSize:4
OverallDifficulty:8
ApproachRate:8
[TimingPoints]
0,500,4,1,0,80,1,0
[HitObjects]
64,192,1000,1,0
192,192,1500,128,0,2500:0:0:0:0:
448,192,3000,1,0
`);
  assert.equal(map.mode,3);
  assert.equal(maniaKeyCount(map),4);
  const notes=maniaNotes(map);
  assert.deepEqual(notes.map(n=>n.column),[0,1,3]);
  assert.equal(notes[1].hold,true);
  assert.equal(notes[1].endTime,2500);
  assert.equal(maniaColumn(511,4),3);
  assert.deepEqual(maniaKeys(4),['KeyD','KeyF','KeyJ','KeyK']);
  assert.equal(maniaAccuracy({perfect:1,great:0,good:0,ok:0,meh:0,miss:0}),100);
});
test('converted mania defaults to 4K and skips spinners',()=>{
  const notes=maniaNotes(builtinMap());
  assert.ok(notes.length>0);
  assert.ok(notes.every(n=>n.keys===4&&n.column>=0&&n.column<4));
});

test('mania multitouch release only frees its own column',()=>{
  const t=createManiaInputTracker();
  // two fingers on different lanes: lifting one keeps the other held,
  // so its hold note is not broken by the other finger letting go
  assert.equal(t.press('pointer:1',0),true);
  assert.equal(t.press('pointer:2',2),true);
  assert.equal(t.release('pointer:1'),0);
  assert.equal(t.held(0),false);
  assert.equal(t.held(2),true);
  assert.equal(t.release('pointer:2'),2);
  // two sources on the same lane (finger plus key): one press, and the
  // lane releases only when the last source lets go
  assert.equal(t.press('pointer:3',1),true);
  assert.equal(t.press('key:KeyF',1),false);
  assert.equal(t.release('pointer:3'),null);
  assert.equal(t.held(1),true);
  assert.equal(t.release('key:KeyF'),1);
  // unknown or repeated sources never release a lane they do not hold
  assert.equal(t.release('pointer:99'),null);
  assert.equal(t.press('pointer:4',3),true);
  assert.equal(t.press('pointer:4',0),false);
  assert.equal(t.release('pointer:4'),3);
  assert.equal(t.release('pointer:4'),null);
  // clear drops stale sources so the next play starts unheld
  t.press('pointer:5',0);t.press('key:KeyK',3);t.clear();
  assert.equal(t.held(0),false);
  assert.equal(t.release('pointer:5'),null);
  assert.equal(t.press('pointer:5',0),true);
});

test('taiko native notes read hitSound bits, slider and spinner specials',()=>{
  const map=parseOsu(`osu file format v14
[General]
Mode: 1
[Metadata]
Title:Drum
Version:Oni
[Difficulty]
HPDrainRate:5
CircleSize:5
OverallDifficulty:5
ApproachRate:5
SliderMultiplier:1.4
SliderTickRate:1
[TimingPoints]
0,500,4,1,0,80,1,0
[HitObjects]
256,192,1000,1,0
256,192,1500,1,2
256,192,2000,1,4
256,192,2500,1,12
256,192,3000,2,0,L|356:192,1,280
256,192,6000,8,0,8000
`);
  const notes=taikoNotes(map);
  assert.deepEqual(notes.slice(0,4).map(n=>[n.kind,n.kat,n.large]),
    [['note',false,false],['note',true,false],
     ['note',false,true],['note',true,true]]);
  assert.equal(notes[4].kind,'drumroll');
  assert.ok(notes[4].endTime>notes[4].time&&notes[4].ticks.length>=1);
  assert.deepEqual([notes[5].kind,notes[5].required],['swell',8]);
});
test('taiko convert uses authored builtin bits, not position guessing',()=>{
  const notes=taikoNotes(builtinMap());
  assert.equal(notes[0].large,true);
  assert.equal(notes[2].kat,true);
  assert.ok(notes.some(n=>n.kind==='drumroll'));
  assert.ok(notes.some(n=>n.kind==='swell'));
  assert.ok(notes.filter(n=>n.kind==='note').some(n=>n.kat));
  assert.ok(notes.filter(n=>n.kind==='note').some(n=>!n.kat));
});
test('swap mod flips taiko don and kat, large and specials untouched',()=>{
  const base={hp:5,cs:5,od:5,ar:5,sliderMultiplier:1.4,sliderTickRate:1};
  const sw=applyMods(base,['SW']);
  assert.equal(sw.swap,true);assert.equal(MODS.SW.name,'Swap');
  assert.equal(sw.scoreMultiplier,1,'SW is 1.00x');
  assert.equal(applyMods(base,[]).swap,false);
  const stack=applyMods(base,['SW','DT','HD']);
  assert.deepEqual(stack.mods,['SW','DT','HD']);
  assert.ok(Math.abs(stack.scoreMultiplier-1.12*1.06)<1e-9);
  const map={objects:[
    {kind:'circle',time:1000,hitSound:0},
    {kind:'circle',time:1500,hitSound:2},
    {kind:'circle',time:2000,hitSound:4},
    {kind:'circle',time:2500,hitSound:12},
    {kind:'slider',time:3000,endTime:4000,hitSound:0,ticks:[],repeats:[]},
    {kind:'spinner',time:6000,endTime:8000,hitSound:0}]};
  const plain=taikoNotes(map),swapped=taikoNotes(map,true);
  assert.deepEqual(swapped.slice(0,4).map(n=>[n.kat,n.large]),
    [[true,false],[false,false],[true,true],[false,true]]);
  // timing, count, kinds and large flags identical, only colour flips
  assert.deepEqual(swapped.map(n=>[n.kind,n.time,n.endTime]),
    plain.map(n=>[n.kind,n.time,n.endTime]));
  assert.deepEqual(swapped.map(n=>n.large),plain.map(n=>n.large));
  // the flipped colour is the judged colour: old don key now misses,
  // kat key hits, and a large flipped kat still pays double
  const don=taikoNotes(map,true)[0];
  assert.equal(taikoNoteHit(don,false,1000,5).label,'MISS');
  const don2=taikoNotes(map,true)[0];
  assert.equal(taikoNoteHit(don2,true,1000,5).label,'GREAT');
  assert.equal(taikoNoteScore(300,0,swapped[2].large),600);
  // drumroll and swell keep plain alternation under SW
  const roll=swapped.find(n=>n.kind==='drumroll');
  assert.equal(taikoSpecialHit(roll,true,3100).score,300);
  assert.equal(taikoSpecialHit(roll,true,3200).score,0);
  assert.equal(taikoSpecialHit(roll,false,3300).score,300);
  // builtin convert: every note colour is the flip of plain
  const b=taikoNotes(builtinMap()),bs=taikoNotes(builtinMap(),true);
  assert.equal(bs.length,b.length);
  for(let i=0;i<b.length;i++)
    if(b[i].kind==='note')assert.equal(bs[i].kat,!b[i].kat);
});
test('taiko large pays double, specials need alternating hits',()=>{
  assert.equal(taikoNoteScore(300,0,false),300);
  assert.equal(taikoNoteScore(300,0,true),600);
  const roll={kind:'drumroll',time:1000,endTime:3000,hits:0,lastKat:null,done:false};
  assert.equal(taikoSpecialHit(roll,false,900),null);
  assert.equal(taikoSpecialHit(roll,false,1100).score,300);
  assert.equal(taikoSpecialHit(roll,false,1200).score,0);
  assert.equal(taikoSpecialHit(roll,true,1300).score,300);
  assert.equal(roll.hits,2);
  const swell={kind:'swell',time:0,endTime:1000,required:3,hits:0,
    lastKat:null,done:false,completed:false};
  taikoSpecialHit(swell,false,100);taikoSpecialHit(swell,true,200);
  const clear=taikoSpecialHit(swell,false,300);
  assert.deepEqual([clear.score,clear.completed],[1400,true]);
  assert.equal(taikoSpecialHit(swell,true,400).score,300);
});

test('taiko miss window: early hit does nothing, note still hittable',()=>{
  // OD5 windows: GREAT 35, OK 80, MISS 95
  const n={kind:'note',time:1000,kat:false,large:false,done:false};
  assert.equal(taikoNoteHit(n,false,800,5),null); // 200 early, old code ate it
  assert.equal(n.done,false);
  assert.equal(taikoNoteHit(n,false,1000,5).label,'GREAT');
  assert.equal(n.done,true);
  assert.equal(taikoNoteHit(n,false,1000,5),null);
});
test('taiko miss window: wrong colour and miss band consume, edges exact',()=>{
  const wrong={kind:'note',time:1000,kat:true,done:false};
  assert.deepEqual(taikoNoteHit(wrong,false,1000,5),
    {label:'MISS',great:0,counts:'nMiss',combo:-1});
  const band={kind:'note',time:1000,kat:false,done:false};
  assert.equal(taikoNoteHit(band,false,1095,5).label,'MISS'); // miss edge
  const ok={kind:'note',time:1000,kat:false,done:false};
  assert.deepEqual(taikoNoteHit(ok,false,1080,5),
    {label:'OK',great:150,counts:'n100',combo:1});
  const earlyWrong={kind:'note',time:1000,kat:true,done:false};
  assert.equal(taikoNoteHit(earlyWrong,false,900,5),null); // before window
  assert.equal(taikoNoteHit(earlyWrong,true,1000,5).label,'GREAT');
});
test('taiko unhit note misses at OD miss edge, not fixed 180ms',()=>{
  const hi={kind:'note',time:1000,kat:false,done:false};
  // OD10 miss window 70: at +100 it is already gone, cannot eat next hit
  assert.equal(taikoNoteUpdate(hi,1070,10),null);
  assert.equal(taikoNoteUpdate(hi,1071,10).label,'MISS');
  assert.equal(taikoNoteHit(hi,false,1100,10),null);
  const lo={kind:'note',time:1000,kat:false,done:false};
  // OD0 miss window 135: still hittable as MISS band at +130, gone after
  assert.equal(taikoNoteUpdate(lo,1135,0),null);
  assert.equal(taikoNoteUpdate(lo,1136,0).counts,'nMiss');
  assert.equal(taikoNoteUpdate({kind:'swell',time:0,endTime:9,done:false},99,5),null);
});

test('per-mode grades and catch accuracy follow the stable rules',()=>{
  // taiko: GREAT 1, OK 0.5, perfect play is SS not S, D exists
  assert.equal(taikoAccuracy({n300:3,n100:1,nMiss:0}),87.5);
  assert.equal(taikoGrade({n300:10,n100:0,nMiss:0}),'SS');
  assert.equal(taikoGrade({n300:19,n100:1,nMiss:0}),'S');
  // exactly 90 percent GREAT, no misses: strict cutoff, so A
  assert.equal(taikoGrade({n300:9,n100:1,nMiss:0}),'A');
  // over 90 percent GREAT with a miss is A, never S
  assert.equal(taikoGrade({n300:19,n100:0,nMiss:1}),'A');
  assert.equal(taikoGrade({n300:1,n100:0,nMiss:9}),'D');
  // catch accuracy is caught over total, droplet counts as a full catch
  assert.equal(catchAccuracy({n300:1,n100:1,n50:1,nMiss:0,dropletMiss:0}),100);
  assert.equal(catchAccuracy({n300:1,n100:0,n50:0,nMiss:1,dropletMiss:0}),50);
  assert.equal(catchAccuracy({n300:0,n100:0,n50:9,nMiss:0,dropletMiss:1}),90);
  assert.equal(catchGrade({n300:99,n100:0,n50:0,nMiss:1,dropletMiss:0}),'S');
  assert.equal(catchGrade({n300:98,n100:0,n50:0,nMiss:2,dropletMiss:0}),'A');
  assert.equal(catchGrade({n300:1,n100:0,n50:0,nMiss:9,dropletMiss:0}),'D');
  // mania pure accuracy bands, C floor at over 70, below is D
  assert.equal(maniaGrade({perfect:10,great:0,good:0,ok:0,meh:0,miss:0}),'SS');
  assert.equal(maniaGrade({perfect:0,great:19,good:0,ok:0,meh:0,miss:1}),'A');
  assert.equal(maniaGrade({perfect:0,great:0,good:0,ok:0,meh:0,miss:10}),'D');
});

test('accuracy challenge progress weights per custom mode',()=>{
  // taiko OK earns half, drumroll and swell hits never counted here
  assert.deepEqual(accuracyProgress('taiko',{n300:3,n100:2,nMiss:1}),
    {earned:4,judged:6});
  // catch: caught fruit, drops and droplets earn full, banana absent
  assert.deepEqual(accuracyProgress('catch',
    {n300:2,n100:1,n50:1,nMiss:1,dropletMiss:1}),{earned:4,judged:6});
  // mania PERFECT and GREAT full, GOOD 2/3, OK 1/3, MEH 1/6
  const m=accuracyProgress('mania',
    {perfect:1,great:1,good:3,ok:3,meh:6,miss:2});
  assert.equal(m.earned,6);assert.equal(m.judged,16);
  assert.deepEqual(accuracyProgress('standard',{n300:9}),{earned:0,judged:0});
  assert.deepEqual(accuracyProgress('taiko',{}),{earned:0,judged:0});
});

test('mirror mod flips mania columns, centre and holds included',()=>{
  assert.deepEqual([0,1,2,3].map(c=>mirrorColumn(c,4)),[3,2,1,0]);
  assert.equal(mirrorColumn(3,7),3,'odd centre maps to itself');
  assert.equal(mirrorColumn(0,1),0);
  const map={mode:3,difficulty:{cs:4},objects:[
    {kind:'circle',x:64,time:1000,endTime:1000},
    {kind:'hold',x:192,time:1500,endTime:2500},
    {kind:'circle',x:448,time:3000,endTime:3000},
    {kind:'spinner',x:256,time:4000,endTime:5000}]};
  const plain=maniaNotes(map),mirrored=maniaNotes(map,0,true);
  assert.deepEqual(plain.map(n=>n.column),[0,1,3]);
  assert.deepEqual(mirrored.map(n=>n.column),[3,2,0]);
  // timing, hold span and count untouched, spinner still skipped
  assert.deepEqual(mirrored.map(n=>[n.time,n.endTime,n.hold]),
    plain.map(n=>[n.time,n.endTime,n.hold]));
  // mirroring twice is the identity on every column
  for(const k of[1,4,5,7,10])for(let c=0;c<k;c++)
    assert.equal(mirrorColumn(mirrorColumn(c,k),k),c);
  // builtin convert: mirrored columns are the flip of plain ones
  const b=maniaNotes(builtinMap()),bm=maniaNotes(builtinMap(),0,true);
  assert.deepEqual(bm.map(n=>n.column),b.map(n=>3-n.column));
});

test('random mod shuffles mania columns by seeded permutation',()=>{
  for(const k of[1,4,5,7,10])for(const seed of[0,1,42,2147483646]){
    const p=randomPermutation(k,seed);
    assert.deepEqual([...p].sort((a,b)=>a-b),
      Array.from({length:k},(_,i)=>i),'permutation of columns');
    assert.deepEqual(randomPermutation(k,seed),p,'same seed, same shuffle');
    if(k>1)assert.ok(p.some((c,i)=>c!==i),'never identity above 1K');
  }
  assert.deepEqual(randomPermutation(1,42),[0]);
  // different seeds give different charts on a wide layout
  const seeds=new Set(Array.from({length:20},(_,s)=>
    randomPermutation(7,s+1).join(',')));
  assert.ok(seeds.size>10);
  const map={mode:3,difficulty:{cs:4},objects:[
    {kind:'circle',x:64,time:1000,endTime:1000},
    {kind:'circle',x:448,time:1000,endTime:1000},
    {kind:'hold',x:192,time:1500,endTime:2500},
    {kind:'circle',x:64,time:3000,endTime:3000},
    {kind:'spinner',x:256,time:4000,endTime:5000}]};
  const plain=maniaNotes(map),rd=maniaNotes(map,0,false,42);
  const perm=randomPermutation(4,42);
  // chord at 1000 stays a chord, same column maps consistently
  assert.deepEqual(rd.filter(n=>n.time===1000).map(n=>n.column).sort(),
    [perm[0],perm[3]].sort());
  assert.equal(rd.find(n=>n.time===3000).column,perm[0]);
  assert.equal(rd.find(n=>n.hold).column,perm[1]);
  // timing, hold span and count untouched, spinner still skipped
  assert.deepEqual(rd.map(n=>[n.time,n.endTime,n.hold]),
    plain.map(n=>[n.time,n.endTime,n.hold]));
  // MR then RD composes: flip first, then permute
  const both=maniaNotes(map,0,true,42);
  assert.equal(both.find(n=>n.time===3000).column,perm[3]);
  // builtin convert keeps note count under RD
  assert.equal(maniaNotes(builtinMap(),0,false,7).length,
    maniaNotes(builtinMap()).length);
});

test('hold off mod turns mania holds into head taps',()=>{
  const map={mode:3,difficulty:{cs:4},objects:[
    {kind:'circle',x:64,time:1000,endTime:1000},
    {kind:'hold',x:192,time:1500,endTime:2500},
    {kind:'slider',x:320,time:3000,endTime:4000},
    {kind:'spinner',x:256,time:5000,endTime:6000}]};
  const plain=maniaNotes(map),ho=maniaNotes(map,0,false,null,true);
  assert.equal(plain.filter(n=>n.hold).length,2,'native hold + slider hold');
  assert.equal(ho.length,plain.length,'note count untouched, spinner skipped');
  assert.ok(ho.every(n=>!n.hold&&n.endTime===n.time),'no bodies, no tails');
  assert.deepEqual(ho.map(n=>[n.time,n.column]),
    plain.map(n=>[n.time,n.column]),'head timing and columns untouched');
  // press judges the converted hold at once, release adds nothing
  const tap=ho.find(n=>n.time===1500);
  const r=maniaNotePress(tap,1500,8);
  assert.equal(r.action,'judge');assert.equal(r.judgement.label,'PERFECT');
  assert.deepEqual(maniaNoteRelease(tap,2500,8),{action:'none'});
  // unhit converted hold misses at the head OK edge, not the old tail
  const late=maniaNotes(map,0,false,null,true).find(n=>n.time===3000);
  assert.equal(maniaNoteUpdate(late,3000+maniaWindows(8).ok,8).action,'none');
  const miss=maniaNoteUpdate(late,3000+maniaWindows(8).ok+1,8);
  assert.equal(miss.action,'judge');assert.equal(miss.judgement.label,'MISS');
  // composes with MR flip and RD shuffle, still taps only
  const both=maniaNotes(map,0,true,42,true);
  assert.ok(both.every(n=>!n.hold));
  assert.deepEqual(both.map(n=>n.time),ho.map(n=>n.time));
  // builtin convert: every slider hold becomes a tap, count kept
  const b=maniaNotes(builtinMap(),0,false,null,true);
  assert.equal(b.length,maniaNotes(builtinMap()).length);
  assert.ok(b.every(n=>!n.hold));
});

test('score v2 denominators per custom mode, specials excluded',()=>{
  const map={objects:[
    {kind:'circle',time:1000,hitSound:0},
    {kind:'circle',time:1500,hitSound:2},
    {kind:'slider',time:3000,endTime:4000,hitSound:0,ticks:[],repeats:[]},
    {kind:'spinner',time:6000,endTime:8000,hitSound:0}]};
  // taiko: 2 notes raise combo, drumroll and swell do not
  assert.equal(scoreV2MaxCombo('taiko',taikoNotes(map)),2);
  // catch: fruit and large droplets raise combo, small and banana not
  assert.equal(scoreV2MaxCombo('catch',[
    {kind:'fruit'},{kind:'droplet',large:true},
    {kind:'droplet',large:false},{kind:'banana'}]),2);
  // mania: every note judges once, holds included
  assert.equal(scoreV2MaxCombo('mania',[{hold:false},{hold:true}]),2);
  assert.equal(scoreV2MaxCombo('standard',[]),0);
  // full combo SS through the custom earned weights hits the cap:
  // taiko 2 GREAT of 2 judgeable, combo 1 then 2
  const t=createScoreV2(2,2);
  scoreV2AddCombo(t,1);scoreV2AddCombo(t,2);
  assert.equal(scoreV2Score(t,
    accuracyProgress('taiko',{n300:2,n100:0,nMiss:0}).earned),1000000);
  // taiko OK earns half accuracy weight: 1 GREAT 1 OK = 225,000 acc
  const t2=createScoreV2(2,2);
  scoreV2AddCombo(t2,1);scoreV2AddCombo(t2,2);
  assert.equal(scoreV2Score(t2,
    accuracyProgress('taiko',{n300:1,n100:1,nMiss:0}).earned),925000);
});

test('invert mod turns mania notes into gap holds',()=>{
  const map={mode:3,difficulty:{cs:4},timing:[{time:0,beatLength:500,uninherited:true}],objects:[
    {kind:'circle',x:64,time:1000,endTime:1000},
    {kind:'circle',x:64,time:2000,endTime:2000},
    {kind:'circle',x:64,time:2200,endTime:2200},
    {kind:'hold',x:192,time:1500,endTime:1600},
    {kind:'spinner',x:256,time:5000,endTime:6000}]};
  const inv=maniaNotes(map,0,false,null,false,true);
  assert.equal(inv.length,4,'count kept, spinner skipped');
  const col0=inv.filter(n=>n.column===0);
  assert.deepEqual(col0.map(n=>[n.time,n.endTime,n.hold]),
    [[1000,1750,true],[2000,2000,false],[2200,2700,true]],
    'gap minus half beat, dense stays tap, last holds one beat');
  const other=inv.find(n=>n.column===1);
  assert.deepEqual([other.time,other.endTime,other.hold],[1500,2000,true],
    'existing hold retimed to one beat as last in column');
  // hold lifecycle judges the inverted tap at its new tail
  const n=col0[0];
  assert.equal(maniaNotePress(n,1000,8).action,'hold');
  const r=maniaNoteRelease(n,1750,8);
  assert.equal(r.action,'judge');assert.equal(r.judgement.label,'PERFECT');
  // HO wins over IN inside maniaNotes, MR composes
  assert.ok(maniaNotes(map,0,false,null,true,true).every(n=>!n.hold));
  assert.ok(maniaNotes(map,0,true,null,false,true).some(n=>n.hold));
  const b=maniaNotes(builtinMap(),0,false,null,false,true);
  assert.equal(b.length,maniaNotes(builtinMap()).length);
  assert.ok(b.filter(n=>n.hold).length>maniaNotes(builtinMap()).filter(n=>n.hold).length);
});

test('no release mod judges mania holds by head only',()=>{
  const map={mode:3,difficulty:{cs:4},timing:[{time:0,beatLength:500,uninherited:true}],objects:[
    {kind:'hold',x:64,time:1000,endTime:3000},
    {kind:'circle',x:192,time:1000,endTime:1000}]};
  const nr=maniaNotes(map,0,false,null,false,false,true);
  const hold=nr.find(n=>n.hold),tap=nr.find(n=>!n.hold);
  assert.equal(hold.noRelease,true);assert.equal(tap.noRelease,false);
  // early release right after a perfect head: still PERFECT, no break
  assert.equal(maniaNotePress(hold,1000,8).action,'hold');
  const r=maniaNoteRelease(hold,1100,8);
  assert.equal(r.action,'judge');assert.equal(r.judgement.label,'PERFECT');
  // holding through the tail past the OK edge judges the head, no miss
  const h2=maniaNotes(map,0,false,null,false,false,true).find(n=>n.hold);
  maniaNotePress(h2,1010,8);
  assert.equal(maniaNoteUpdate(h2,3000,8).action,'none');
  const late=maniaNoteUpdate(h2,3000+maniaWindows(8).ok+1,8);
  assert.equal(late.action,'judge');assert.equal(late.judgement.value,320);
  // never pressed misses at the head OK edge, not the tail
  const h3=maniaNotes(map,0,false,null,false,false,true).find(n=>n.hold);
  assert.equal(maniaNoteUpdate(h3,1000+maniaWindows(8).ok,8).action,'none');
  assert.equal(maniaNoteUpdate(h3,1000+maniaWindows(8).ok+1,8).judgement.label,'MISS');
  // late press past head OK has no tail salvage
  const h4=maniaNotes(map,0,false,null,false,false,true).find(n=>n.hold);
  maniaNotePress(h4,1500,8);
  assert.equal(maniaNoteRelease(h4,3000,8).judgement.label,'MISS');
  // without NR the same early release still breaks
  const plain=maniaNotes(map).find(n=>n.hold);
  maniaNotePress(plain,1000,8);
  assert.equal(maniaNoteRelease(plain,1100,8).action,'break');
});

test('synesthesia colours mania taiko catch by beat snap',()=>{
  const map=builtinMap();
  for(const n of taikoNotes(map,false,true))
    assert.equal(n.color,synesthesiaColor(n.time,map.timing));
  for(const n of taikoNotes(map))assert.equal(n.color,null);
  // swap still flips don/kat under the snap colour
  const a=taikoNotes(map,false,true),b=taikoNotes(map,true,true);
  a.forEach((n,i)=>{if(n.kind==='note')assert.notEqual(n.kat,b[i].kat);
    assert.equal(n.color,b[i].color)});
  for(const o of catchObjects(map,true))
    if(o.kind==='banana')assert.equal(o.color,'#ffd23f');
    else assert.equal(o.color,synesthesiaColor(o.time,map.timing));
  for(const n of maniaNotes(map,0,false,null,false,false,false,true))
    assert.equal(n.color,synesthesiaColor(n.time,map.timing));
  // timing and counts untouched
  assert.deepEqual(maniaNotes(map,0,false,null,false,false,false,true)
    .map(n=>[n.time,n.column]),maniaNotes(map).map(n=>[n.time,n.column]));
});

test('rotten fruits catchJudge inverts fruit and droplets, not bananas',()=>{
  // dodged scores exactly like a nomod catch
  assert.deepEqual(catchJudge({kind:'fruit'},false,true),
    {score:300,combo:1,counts:'n300'});
  assert.deepEqual(catchJudge({kind:'droplet',large:true},false,true),
    {score:30,combo:1,counts:'n100'});
  assert.deepEqual(catchJudge({kind:'droplet',large:false},false,true),
    {score:10,combo:0,counts:'n50'});
  // caught misses exactly like a nomod drop, combo break included
  assert.deepEqual(catchJudge({kind:'fruit'},true,true),
    {score:0,combo:-1,counts:'nMiss'});
  assert.deepEqual(catchJudge({kind:'droplet',large:true},true,true),
    {score:0,combo:-1,counts:'nMiss'});
  assert.deepEqual(catchJudge({kind:'droplet',large:false},true,true),
    {score:0,combo:0,counts:'dropletMiss'});
  // bananas stay bonus only either way, never a miss
  assert.deepEqual(catchJudge({kind:'banana'},true,true),
    {score:1100,combo:0,counts:null});
  assert.deepEqual(catchJudge({kind:'banana'},false,true),
    {score:0,combo:0,counts:null});
  // nomod path untouched
  assert.deepEqual(catchJudge({kind:'fruit'},true),
    {score:300,combo:1,counts:'n300'});
  assert.deepEqual(catchJudge({kind:'fruit'},false,false),
    {score:0,combo:-1,counts:'nMiss'});
  // a full dodge run reads as a perfect catch accuracy
  assert.equal(catchAccuracy({n300:3,n100:1,n50:1,nMiss:0,dropletMiss:0}),100);
});

test('simplified rhythm taiko notes resnap and collapse duplicates',()=>{
  const map={timing:[{time:0,beatLength:600,uninherited:true}],objects:[
    {kind:'circle',time:0,hitSound:0},
    {kind:'circle',time:100,hitSound:2},
    {kind:'circle',time:150,hitSound:4},
    {kind:'circle',time:200,hitSound:0},
    {kind:'circle',time:500,hitSound:0},
  ]};
  assert.deepEqual(taikoNotes(map).map(n=>n.time),[0,100,150,200,500]);
  const sr=taikoNotes(map,false,false,true);
  // 100 (1/6) moves to 150 and collapses into the large note there,
  // 200 (1/3) stays, 500 (5/6) moves to 450
  assert.deepEqual(sr.map(n=>n.time),[0,150,200,450]);
  assert.equal(sr[1].large,true,'large flag survives collapse');
});

test('mania 1K and 9K layouts and chart conversion',()=>{
  assert.deepEqual(maniaKeys(1),['Space']);
  assert.deepEqual(maniaKeys(2),['KeyF','KeyJ']);
  assert.deepEqual(maniaKeys(3),['KeyF','Space','KeyJ']);
  assert.deepEqual(maniaKeys(8),
    ['KeyA','KeyS','KeyD','KeyF','KeyJ','KeyK','KeyL','Semicolon']);
  assert.deepEqual(maniaKeys(9),
    ['KeyA','KeyS','KeyD','KeyF','Space','KeyJ','KeyK','KeyL','Semicolon']);
  assert.deepEqual(maniaKeys(10),
    ['KeyA','KeyS','KeyD','KeyF','KeyV','KeyN','KeyJ','KeyK','KeyL','Semicolon']);
  for(let k=1;k<=10;k++){
    assert.equal(maniaKeys(k).length,k,k+'K layout length');
    assert.equal(new Set(maniaKeys(k)).size,k,k+'K keys unique');
  }
  const map={mode:0,difficulty:{cs:4},timing:[],objects:[
    {kind:'circle',x:0,time:1000},{kind:'circle',x:256,time:1500},
    {kind:'circle',x:511,time:2000},
    {kind:'slider',x:511,time:2500,endTime:3000}]};
  const one=maniaNotes(map,1);
  assert.ok(one.every(n=>n.keys===1&&n.column===0),'1K single column');
  const nine=maniaNotes(map,9);
  assert.deepEqual(nine.map(n=>n.column),[0,4,8,8]);
  assert.ok(nine.every(n=>n.keys===9));
  assert.equal(nine[3].hold,true,'9K slider converts to a hold');
  assert.equal(maniaColumn(0,9),0);assert.equal(maniaColumn(511,9),8);
  assert.equal(maniaColumn(511,1),0);
  // Builtin chart converts cleanly at both extremes.
  for(const k of[1,9,10]){
    const notes=maniaNotes(builtinMap(),k);
    assert.ok(notes.length>0);
    assert.ok(notes.every(n=>n.keys===k&&n.column>=0&&n.column<k),
      k+'K builtin columns in range');
  }
});

test('mania dual stages: convert notes judged on both stages',()=>{
  const map={mode:0,difficulty:{cs:4},timing:[{time:0,beatLength:500}],
    objects:[{kind:'circle',x:64,time:1000},{kind:'slider',x:448,time:2000,endTime:2500}]};
  const single=maniaNotes(map,4);
  assert.equal(single.length,2);assert.equal(single[0].keys,4);
  const dual=maniaNotes(map,4,false,null,false,false,false,false,true);
  assert.equal(dual.length,4,'every note on both stages');
  assert.ok(dual.every(n=>n.keys===8));
  assert.deepEqual(dual.map(n=>n.column).sort((a,b)=>a-b),[0,3,4,7]);
  assert.deepEqual(dual.map(n=>n.stage).sort(),[0,0,1,1]);
  assert.equal(dual.filter(n=>n.hold).length,2,'holds duplicated whole');
  // native mania map: DS ignored, wiki convert-only rule
  const native=maniaNotes({...map,mode:3},4,false,null,false,false,false,false,true);
  assert.equal(native.length,2);assert.equal(native[0].keys,4);
  // base capped at 5K so two stages fit the 10K layout
  const capped=maniaNotes(map,9,false,null,false,false,false,false,true);
  assert.equal(capped[0].keys,10);
  assert.ok(capped.every(n=>n.column<10));
  // mirror flips inside each stage, not across stages
  const mir=maniaNotes(map,4,true,null,false,false,false,false,true);
  assert.deepEqual(mir.map(n=>n.column).sort((a,b)=>a-b),[0,3,4,7]);
});

test('mirror mod flips catch fruit horizontally, hyper included',()=>{
  const plain=catchObjects(builtinMap());
  const flipped=catchObjects(builtinMap(),false,true);
  assert.equal(flipped.length,plain.length);
  flipped.forEach((o,i)=>{
    const p=plain[i];
    assert.equal(o.x,512-p.x,'catch object '+i+' flipped');
    assert.equal(o.time,p.time,'timing untouched');
    assert.equal(o.kind,p.kind);
    assert.equal(!!o.hyper,!!p.hyper,'hyperfruit marking unchanged');
    if(o.hyper)assert.equal(o.hyperTargetX,512-p.hyperTargetX);
  });
});
