import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {hitWindows,judgeCircle,taikoWindows,judgeTaiko,preemptMs,circleRadius,
  sliderVelocity,spinnerRequired,spinnerJudge,accuracy,parseOsu,builtinMap,practiceMap,sliderJudge,sliderFollowing,
  createRhythmState,rhythmTap,rhythmMove,rhythmUpdate,recordTiming,beatmapsetId,parseSkinIni,
  applyMods,sliderCurvePoints,sliderPointAt,stackOffset,gradeFor,silverGrade,isSilverGrade,songTimeMs,
  leadInMs,isBreak,hpMissLoss,sliderBallAt,updateSpinnerRotation,
  spinnerFullSpinScore,flashlightRadius,flashlightReadout,fadeInAlpha,mutedMusicFactor,barrelRollAngle,barrelRollPoint,barrelRollReadout,BARREL_ROLL_PERIOD_MS,accuracyChallenge,ACCURACY_CHALLENGE_MIN,createScoreV2,scoreV2AddCombo,scoreV2Score,SCORE_V2_MAX,freezeFrameAppearTimes,bubbleSpawn,bubbleAt,BUBBLE_LIFE_MS,growScale,GROW_START_SCALE,deflateScale,DEFLATE_START_SCALE,traceableCircleAlpha,wiggleOffset,wigglePos,WIGGLE_AMPLITUDE,WIGGLE_PERIOD_MS,depthState,DEPTH_START_SCALE,DEPTH_START_ALPHA,repelOffset,repelPos,REPEL_RADIUS,REPEL_MAX_PUSH,magnetisedOffset,magnetisedPos,MAGNETISED_RADIUS,MAGNETISED_MAX_PULL,updateSpunOut,SPUN_OUT_RPM,autopilotCursor,AUTOPILOT_SPINNER_RPM,MODS,synesthesiaColor,SYNESTHESIA_COLORS,blindsHalfHeight,blindsReadout,coverHeight,coverRect,COVER_FRACTION,spinInState,SPIN_IN_START_SCALE,keyChannelAllowed,approachDifferentScale,windUpRate,windUpSongTime,WIND_UP_END_RATE,windDownRate,windDownSongTime,WIND_DOWN_END_RATE,adaptiveSpeedRate,createAdaptiveSpeed,adaptiveSpeedUpdate,ADAPTIVE_MIN_RATE,ADAPTIVE_MAX_RATE,bloomScale,bloomReadout,BLOOM_MAX_SCALE,withTouchDevice,touchDeviceReadout,TOUCH_DEVICE_EXCLUDES,rottenFruitsReadout,classicReadout,targetPracticeJudge,targetPracticeReadout,floatingFruitsOffset,floatingFruitsShiftMs,floatingFruitsReadout,FLOATING_FRUITS_AMPLITUDE,movingFastDash,movingFastReadout,simplifiedRhythmTime,simplifiedRhythmReadout,maniaScrollMs,constantSpeedReadout,noScopeAlpha,noScopeReadout,NO_SCOPE_HIDDEN_AT,normalizeNoScopeHiddenAt,NO_SCOPE_HIDDEN_AT_MAX,dualStagesReadout,transformOffset,transformPos,transformReadout,mirrorReadout,normalizeMirrorAxis,normalizeCustomRate,customRateScore,rateReadout,hiddenAlpha,fadeInWindowAlpha} from '../rhythm.js';

test('osu hit windows and judgements are the wiki formulas',()=>{
  assert.deepEqual(hitWindows(6),{great:44,ok:92,meh:140});
  assert.deepEqual(hitWindows(10),{great:20,ok:60,meh:100});
  assert.equal(judgeCircle(44,6).great,300);
  assert.equal(judgeCircle(45,6).great,100);
  assert.equal(judgeCircle(140,6).great,50);
  assert.equal(judgeCircle(141,6).great,0);
  assert.deepEqual(taikoWindows(5),{great:35,ok:80,miss:95});
  assert.equal(judgeTaiko(35,5).great,300);
  assert.equal(judgeTaiko(80,5).great,150);
});
test('timing histogram separates early and late hits into 10ms buckets',()=>{
  const st=createRhythmState(practiceMap());
  const first=st.objects[0];
  rhythmTap(st,first.time-10,first.x,first.y);
  const second=st.objects.find(o=>o.state==='pending');
  rhythmTap(st,second.time+20,second.x,second.y);
  assert.equal(st.timingHistogram.early[0],1);
  assert.equal(st.timingHistogram.late[1],1);
  assert.equal(st.timingHistogram.onTime,0);
  recordTiming(st.timingHistogram,0);
  assert.equal(st.timingHistogram.onTime,1);
});
test('approach rate, circle size, slider velocity, spinner numbers',()=>{
  assert.equal(preemptMs(0),1800);assert.equal(preemptMs(5),1200);
  assert.equal(preemptMs(8),750);assert.equal(preemptMs(10),450);
  assert.ok(Math.abs(circleRadius(4)-36.48)<1e-9);
  assert.equal(sliderVelocity(1.4,1,500),0.28);
  assert.equal(spinnerRequired(6,3000),3*2.75+0.5);
  assert.equal(spinnerJudge(9,8.75),300);
  assert.equal(spinnerJudge(8,8.75),100);
  assert.equal(accuracy({n300:1,n100:1,n50:1,nMiss:1}),37.5);
});
test('builtin map has numbered combos, slider ticks and spinner',()=>{
  const map=builtinMap();
  assert.equal(map.objects.filter(o=>o.kind==='circle').length,23);
  const slider=map.objects.find(o=>o.kind==='slider');
  assert.ok(slider.ticks.length>=2&&slider.repeats.length===1);
  assert.ok(map.objects.some(o=>o.kind==='spinner'&&o.requiredSpins>5));
  assert.deepEqual(map.objects.slice(0,3).map(o=>o.number),[1,2,3]);
});
test('snake head tap judges timing and position, miss breaks combo',()=>{
  const st=createRhythmState(builtinMap());
  const first=st.objects[0];
  assert.equal(rhythmTap(st,first.time,first.x,first.y),'300');
  assert.equal(st.combo,1);
  rhythmUpdate(st,st.objects[1].time+1000);
  assert.ok(st.counts.nMiss>=1);
});
test('osu parser reads difficulty, timing, slider and spinner',()=>{
  const map=parseOsu(`osu file format v14
[General]
AudioFilename: song.mp3
Mode: 0
[Metadata]
Artist: Test Artist
Title: Test Song
Version: Hard
[Difficulty]
HPDrainRate:6
CircleSize:4
OverallDifficulty:8
ApproachRate:9
SliderMultiplier:1.6
SliderTickRate:2
[TimingPoints]
0,400,4,1,0,100,1,0
4000,-50,4,1,0,100,0,0
[HitObjects]
256,192,1000,5,0,0:0:0:0:
100,100,2000,6,0,B|200:100|300:200,2,300
256,192,5000,12,0,8000
`);
  assert.equal(map.title,'Test Artist - Test Song');
  assert.equal(map.difficulty.od,8);
  assert.equal(map.objects.length,3);
  const slider=map.objects[1];
  assert.equal(slider.kind,'slider');assert.ok(slider.endTime>slider.time);
  assert.ok(slider.ticks.length>0);
  assert.equal(map.objects[2].kind,'spinner');
});
test('beatmapset id, skin ini, import ui guards',()=>{
  assert.equal(beatmapsetId('https://osu.ppy.sh/beatmapsets/123456#osu/789'),'123456');
  assert.equal(beatmapsetId('42'),'42');
  assert.equal(beatmapsetId('nope'),null);
  const skin=parseSkinIni('[General]\nName: My Skin\n[Colours]\nCombo1: 255,0,128\n');
  assert.equal(skin.name,'My Skin');assert.deepEqual(skin.comboColors,['#ff0080']);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.match(html,/Song select/);
  assert.match(html,/nothing is uploaded/);
  const docs=fs.readFileSync(new URL('../docs/mechanics.md',import.meta.url),'utf8');
  assert.match(docs,/80-6\*OD/);assert.match(docs,/Honest gaps/);
});

test('slider curves: bezier, perfect arc, catmull and arc length',()=>{
  const bez=sliderCurvePoints([{x:0,y:0},{x:100,y:0},{x:100,y:100}],'B',200);
  const mid=bez.at(100);
  assert.ok(mid.x>40&&mid.x<90&&mid.y>10&&mid.y<60,'bezier bends, not polyline');
  const arc=sliderCurvePoints([{x:0,y:100},{x:100,y:0},{x:200,y:100}],'P',314);
  const top=arc.at(157);
  assert.ok(Math.abs(top.x-100)<6&&top.y<12,'perfect arc passes the top point');
  const cat=sliderCurvePoints([{x:0,y:0},{x:100,y:80},{x:200,y:0},{x:300,y:80}],'C',340);
  assert.ok(cat.points.length>40);
  const lin=sliderCurvePoints([{x:0,y:0},{x:300,y:0}],'L',300);
  assert.deepEqual(lin.at(150),{x:150,y:0});
  // declared length trims the path
  const trimmed=sliderCurvePoints([{x:0,y:0},{x:300,y:0}],'L',120);
  assert.equal(trimmed.at(120).x,120);
});
test('stacking offsets earlier objects up-left',()=>{
  const map=parseOsu(`osu file format v14
[Difficulty]
HPDrainRate:5
CircleSize:4
OverallDifficulty:5
ApproachRate:8
[TimingPoints]
0,500,4,1,0,100,1,0
[HitObjects]
256,192,1000,5,0
256,192,1250,1,0
256,192,1500,1,0
100,100,3000,1,0
`);
  assert.equal(map.objects[2].stackHeight,0);
  assert.equal(map.objects[1].stackHeight,1);
  assert.equal(map.objects[0].stackHeight,2);
  assert.ok(map.objects[0].x<256&&map.objects[0].y<192);
  assert.ok(Math.abs(stackOffset(4)+3.2*1.14)<1e-9);
});
test('mods change difficulty, speed and score like osu',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const dt=applyMods(base,['DT']);
  assert.equal(dt.speed,1.5);assert.ok(dt.ar>9.5&&dt.od>8);
  assert.ok(Math.abs(dt.scoreMultiplier-1.12)<1e-9);
  const hr=applyMods(base,['HR']);
  assert.ok(Math.abs(hr.cs-5.2)<1e-9&&Math.abs(hr.ar-10)<1e-9);
  const ez=applyMods(base,['EZ','NF']);
  assert.equal(ez.cs,2);assert.equal(ez.noFail,true);
  const ht=applyMods(base,['HT']);
  assert.equal(ht.speed,.75);assert.ok(ht.ar<8);
  // Nightcore: DT speed, AR, OD and 1.12 score, pitch shift is the
  // only difference, and it never stacks with DT or HT.
  const nc=applyMods(base,['NC']);
  assert.equal(nc.speed,1.5);assert.equal(nc.ar,dt.ar);assert.equal(nc.od,dt.od);
  assert.ok(Math.abs(nc.scoreMultiplier-1.12)<1e-9);
  assert.equal(nc.nightcore,true);assert.equal(nc.pitchShift,true);
  assert.equal(dt.pitchShift,false);assert.equal(ht.pitchShift,false);
  for(const stacked of [['DT','NC'],['HT','NC'],['NC','DT']]){
    const both=applyMods(base,stacked);
    assert.equal(both.speed,1.5,stacked.join('+'));
    assert.ok(Math.abs(both.scoreMultiplier-1.12)<1e-9,stacked.join('+'));
    assert.deepEqual(both.mods,['NC'],stacked.join('+'));
  }
  // Daycore: HT speed, AR, OD and 0.30 score, pitch shift is the
  // only difference, and it never stacks with HT, DT or NC.
  const dc=applyMods(base,['DC']);
  assert.equal(dc.speed,.75);assert.equal(dc.ar,ht.ar);assert.equal(dc.od,ht.od);
  assert.ok(Math.abs(dc.scoreMultiplier-.3)<1e-9);
  assert.equal(dc.daycore,true);assert.equal(dc.pitchShift,true);
  assert.equal(MODS.DC.name,'Daycore');
  for(const stacked of [['HT','DC'],['DT','DC'],['NC','DC'],['DC','HT']]){
    const both=applyMods(base,stacked);
    assert.equal(both.speed,.75,stacked.join('+'));
    assert.ok(Math.abs(both.scoreMultiplier-.3)<1e-9,stacked.join('+'));
    assert.deepEqual(both.mods,['DC'],stacked.join('+'));
  }
  const st=createRhythmState(builtinMap(),{mods:['HR']});
  assert.equal(st.objects[0].y,384-110,'HR flips the playfield');
  const ezState=createRhythmState(builtinMap(),{mods:['EZ']});
  assert.equal(ezState.lives,2);
});
test('parser reads breaks, colours, lead-in and inherited timing',()=>{
  const map=parseOsu(`osu file format v14
[General]
AudioFilename: song.mp3
AudioLeadIn: 1200
StackLeniency: 0.7
Countdown: 1
[Metadata]
Artist: A
Title: T
Version: Hard
[Difficulty]
HPDrainRate:6
CircleSize:4
OverallDifficulty:8
ApproachRate:9
SliderMultiplier:1.6
SliderTickRate:2
[Colours]
Combo1: 255,0,128
Combo2: 0,255,128
[Events]
2,5000,8000
[TimingPoints]
0,400,4,1,0,100,1,1
4000,-50,4,1,0,100,0,0
[HitObjects]
256,192,1000,5,0
100,100,2000,6,0,P|200:40|300:100,1,300
256,192,9000,12,0,12000
`);
  assert.equal(map.audioLeadIn,1200);
  assert.deepEqual(map.comboColors,['#ff0080','#00ff80']);
  assert.equal(map.objects[0].color,'#ff0080');
  assert.ok(isBreak(map,6000)&&!isBreak(map,4000));
  assert.ok(leadInMs(map)>=1200);
  assert.equal(map.timing[0].kiai,true);
  assert.equal(map.timing[1].uninherited,false);
  const slider=map.objects[1];
  assert.equal(slider.curveType,'P');
  assert.ok(sliderPointAt(slider,.5).y<100,'arc slider bows upward');
});
test('hp, fail, grade and audio clock',()=>{
  assert.equal(hpMissLoss(5),12.5);
  assert.equal(gradeFor({n300:10,n100:0,n50:0,nMiss:0}),'SS');
  // strict cutoffs: exactly 90 percent 300s no misses is A, not S
  assert.equal(gradeFor({n300:9,n100:1,n50:0,nMiss:0}),'A');
  assert.equal(gradeFor({n300:19,n100:1,n50:0,nMiss:0}),'S');
  // over 90 percent 300s with a miss is A, 2 percent 50s blocks S
  assert.equal(gradeFor({n300:19,n100:0,n50:0,nMiss:1}),'A');
  assert.equal(gradeFor({n300:96,n100:2,n50:2,nMiss:0}),'A');
  assert.equal(gradeFor({n300:6,n100:4,n50:0,nMiss:0}),'D');
  assert.equal(songTimeMs({audioTime:2.5}),2500);
  assert.equal(songTimeMs({performanceNow:3000,startAt:1000}),2000);
  const st=createRhythmState(builtinMap());
  st.hp=5;
  rhythmUpdate(st,st.objects[0].time+10000);
  assert.ok(st.counts.nMiss>0);
  const nf=createRhythmState(builtinMap(),{mods:['NF']});
  nf.hp=1;rhythmUpdate(nf,nf.objects[0].time+10000);
  assert.equal(nf.failed,false);
});
test('held head clicks circles and follows sliders, notelock holds',()=>{
  const st=createRhythmState(builtinMap());
  const first=st.objects[0];
  // tapping the second circle first does nothing, notelock
  assert.equal(rhythmTap(st,first.time,st.objects[1].x,st.objects[1].y),'');
  rhythmMove(st,first.time,first.x,first.y,true);
  assert.equal(st.counts.n300,1);
  const slider=st.objects.find(o=>o.kind==='slider');
  rhythmUpdate(st,slider.time-200);st.hp=100;st.failed=false; // earlier objects miss out
  rhythmTap(st,slider.time,slider.x,slider.y);
  assert.equal(slider.state,'sliding');
  for(let t=slider.time;t<=slider.endTime;t+=50){
    const ball=sliderBallAt(slider,t);
    rhythmMove(st,t,ball.x,ball.y,true);
    rhythmUpdate(st,t);
  }
  assert.ok(slider.state==='done');
});

test('spinner rotation: direction, 477 RPM cap, clear bonus boundary',()=>{
  const mk=()=>({kind:'spinner',time:0,endTime:10000,requiredSpins:2.5,
    spins:0,fullSpins:0,partialAngle:0,spinRpm:0,lastAngle:null,lastSpinTime:null});
  const at=(o,t,deg,held=true)=>updateSpinnerRotation(o,t,
    256+80*Math.cos(deg*Math.PI/180),192+80*Math.sin(deg*Math.PI/180),held);
  // steady circling one way: 90 degrees every 40 ms is 375 RPM, under cap
  const o=mk();let gained=0;
  for(let i=0;i<=16;i++)gained+=at(o,i*40,i*90);
  assert.equal(o.fullSpins,4);
  // full spins 1,2,3 pay 100 (3rd crosses the 2.5 clear), 4th pays 1100
  assert.equal(gained,1400);
  assert.equal(spinnerFullSpinScore(3,2.5),100);
  assert.equal(spinnerFullSpinScore(4,2.5),1100);
  assert.equal(spinnerFullSpinScore(3,3),100);
  assert.equal(spinnerFullSpinScore(4,3),1100);
  // wiggling back and forth across the centre farms nothing
  const w=mk();let wiggle=0;
  for(let i=0;i<40;i++)wiggle+=at(w,i*40,i%2?170:-10);
  assert.equal(wiggle,0);assert.equal(w.fullSpins,0);assert.ok(w.spins<0.51);
  // reversing unwinds the partial rotation first, progress is not lost
  const r=mk();
  for(let i=0;i<=6;i++)at(r,i*40,i*90); // 1.5 spins clockwise
  assert.equal(r.fullSpins,1);assert.ok(Math.abs(r.spins-1.5)<1e-9);
  for(let i=1;i<=2;i++)at(r,240+i*40,540-i*90); // reverse half a turn
  assert.ok(Math.abs(r.spins-1)<1e-9);
  for(let i=1;i<=4;i++)at(r,320+i*40,360-i*90); // reverse a full turn
  assert.equal(r.fullSpins,2);assert.ok(Math.abs(r.spins-2)<1e-9);
  // teleporting around the circle is capped at 477 RPM of credit
  const fast=mk();at(fast,0,0);
  at(fast,10,180);
  assert.ok(fast.spinRpm<=477+1e-9);
  assert.ok(fast.spins<=477/60*0.01+1e-9);
  // releasing stops reading: re-pressing elsewhere credits no jump
  const rel=mk();at(rel,0,0);at(rel,40,90);
  const before=rel.spins;
  at(rel,80,180,false);at(rel,120,270);
  assert.equal(rel.spins,before);
  at(rel,160,0);
  assert.ok(rel.spins>before);
});

test('slider tail lifecycle: parts, break, tail miss keeps combo',()=>{
  assert.equal(sliderJudge(4,4),300);assert.equal(sliderJudge(2,4),100);
  assert.equal(sliderJudge(1,4),50);assert.equal(sliderJudge(0,4),0);
  const mk=()=>{
    const st=createRhythmState(practiceMap(),{mods:['NF']});
    const slider=st.objects.find(o=>o.kind==='slider');
    rhythmUpdate(st,slider.time-200); // earlier circles miss out
    st.combo=0;st.maxCombo=0;
    return{st,slider};
  };
  const follow=(st,slider,from,to,held=true)=>{
    for(let t=from;t<=to;t+=25){
      const ball=sliderBallAt(slider,Math.min(t,slider.endTime));
      rhythmMove(st,t,ball.x,ball.y,held);rhythmUpdate(st,t);
    }
  };
  // full follow: combo is exactly the part count, final judgement adds none
  {const{st,slider}=mk();
   rhythmTap(st,slider.time,slider.x,slider.y);
   follow(st,slider,slider.time,slider.endTime+25);
   assert.equal(slider.state,'done');assert.equal(slider.tailHit,true);
   assert.equal(slider.partsHit,slider.partsTotal);
   assert.equal(st.combo,slider.partsTotal);
   assert.equal(st.counts.n300,1);}
  // release before the tail: tail part lost, judgement drops, combo kept
  {const{st,slider}=mk();
   rhythmTap(st,slider.time,slider.x,slider.y);
   follow(st,slider,slider.time,slider.endTime-100);
   const before=st.combo;
   follow(st,slider,slider.endTime-75,slider.endTime+25,false);
   assert.equal(slider.tailHit,false);
   assert.equal(slider.partsHit,slider.partsTotal-1);
   assert.equal(st.combo,before,'tail miss must not break or add combo');
   assert.equal(st.counts.n100,1);}
  // cursor at the tail but not held is not tracking
  {const{st,slider}=mk();
   assert.equal(sliderFollowing(slider,slider.endTime,
     slider.endPos.x,slider.endPos.y,false,st.difficulty.cs),false);
   assert.equal(sliderFollowing(slider,slider.endTime,
     slider.endPos.x,slider.endPos.y,true,st.difficulty.cs),true);}
  // head and ticks missed, tail held: salvage 50, combo only from tail
  {const{st,slider}=mk();
   rhythmUpdate(st,slider.time+1000);
   assert.equal(slider.broken,true);assert.equal(slider.headHit,false);
   follow(st,slider,slider.endTime-100,slider.endTime+25);
   assert.equal(slider.tailHit,true);assert.equal(slider.partsHit,1);
   assert.equal(st.combo,1);assert.equal(st.counts.n50,1);}
  // nothing hit at all: MISS, no combo
  {const{st,slider}=mk();
   rhythmUpdate(st,slider.endTime+25);
   assert.equal(slider.partsHit,0);assert.equal(st.combo,0);
   assert.ok(st.counts.nMiss>=1);}
  // tick break then re-follow: later parts and tail rebuild combo
  {const{st,slider}=mk();
   rhythmTap(st,slider.time,slider.x,slider.y);
   const tick=slider.ticks[0];
   rhythmMove(st,tick.time,0,0,true);rhythmUpdate(st,tick.time);
   assert.equal(slider.broken,true);assert.equal(st.combo,0);
   follow(st,slider,tick.time+25,slider.endTime+25);
   assert.equal(slider.tailHit,true);
   assert.ok(st.combo>=1,'tail rebuilds combo after a break');}
});

test('silver grades: HD turns SS and S into SSH and SH, nothing else',()=>{
  // wiki: silver S and SS only with Hidden, Flashlight or Fade In,
  // same thresholds, marked silver. No silver A, fail stays F.
  assert.equal(silverGrade('SS',['HD']),'SSH');
  assert.equal(silverGrade('S',['HD','DT']),'SH');
  assert.equal(silverGrade('SS',['FL']),'SSH');
  assert.equal(silverGrade('S',['FI']),'SH');
  assert.equal(silverGrade('SS',[]),'SS');
  assert.equal(silverGrade('S',['HR','DT']),'S');
  assert.equal(silverGrade('A',['HD']),'A');
  assert.equal(silverGrade('D',['HD']),'D');
  assert.equal(silverGrade('F',['HD']),'F');
  assert.equal(silverGrade('SS'),'SS');
  assert.ok(isSilverGrade('SSH')&&isSilverGrade('SH'));
  assert.ok(!isSilverGrade('SS')&&!isSilverGrade('S')&&!isSilverGrade('A'));
  // finish() applies it once for all four modes and the stats screen
  // paints it silver, stored grade included
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes("grade=silverGrade(grade,[...mods].filter(m=>m!=='FI'||mode==='mania'))"));
  assert.match(html,/\.stats-grade\.silver,#grade\.silver\{color:#e8edf2/);
  assert.match(html,/classList\.toggle\('silver',isSilverGrade\(grade\)\)/);
});

test('sudden death: miss fails, tick fails, tail miss does not',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const sd=applyMods(base,['SD']);
  assert.equal(sd.suddenDeath,true);assert.equal(sd.speed,1);
  assert.ok(Math.abs(sd.scoreMultiplier-1)<1e-9,'SD is 1.00x');
  // No Fail wins over SD, so Practice (forced NF) never sudden-fails
  const nf=applyMods(base,['SD','NF']);
  assert.equal(nf.suddenDeath,false);assert.deepEqual(nf.mods,['NF']);
  // one missed circle fails at full HP, later objects stay unjudged
  const st=createRhythmState(practiceMap(),{mods:['SD']});
  rhythmUpdate(st,st.objects[0].time+250);
  assert.equal(st.failed,true);assert.equal(st.hp,0);
  assert.equal(st.counts.nMiss,1);
  // EZ extra lives absorb SD misses, then the play really fails
  const ez=createRhythmState(practiceMap(),{mods:['EZ','SD']});
  for(let i=0;i<3;i++){
    rhythmUpdate(ez,ez.objects[i].time+250);
    if(i<2){assert.equal(ez.failed,false);assert.equal(ez.lives,1-i)}
  }
  assert.equal(ez.failed,true);assert.equal(ez.lives,0);
  // slider tick miss fails SD, tail miss alone does not
  const mk=()=>{
    const s=createRhythmState(practiceMap(),{mods:['SD']});
    const slider=s.objects.find(o=>o.kind==='slider');
    for(const o of s.objects)if(o.time<slider.time)o.state='done';
    rhythmTap(s,slider.time,slider.x,slider.y);
    return{s,slider};
  };
  {const{s,slider}=mk();const tick=slider.ticks[0];
   rhythmMove(s,tick.time,0,0,true);rhythmUpdate(s,tick.time);
   assert.equal(s.failed,true,'tick miss fails SD');}
  {const{s,slider}=mk();
   for(let t=slider.time;t<=slider.endTime-100;t+=25){
     const ball=sliderBallAt(slider,t);
     rhythmMove(s,t,ball.x,ball.y,true);rhythmUpdate(s,t);
   }
   rhythmMove(s,slider.endTime+25,0,0,false);
   rhythmUpdate(s,slider.endTime+25);
   assert.equal(slider.tailHit,false);
   assert.equal(s.failed,false,'tail miss never fails SD');}
  // custom modes share the rule through customAward in index.html
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('custom.diff.suddenDeath'));
});

test('perfect: SS or quit, non-300 fails, EZ lives absorb',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const pf=applyMods(base,['PF']);
  assert.equal(pf.perfect,true);assert.equal(pf.suddenDeath,false);
  assert.ok(Math.abs(pf.scoreMultiplier-1)<1e-9,'PF is 1.00x');
  // PF replaces SD, NF wins over PF so Practice never perfect-fails
  assert.deepEqual(applyMods(base,['SD','PF']).mods,['PF']);
  const nf=applyMods(base,['PF','NF']);
  assert.equal(nf.perfect,false);assert.deepEqual(nf.mods,['NF']);
  // a 300 keeps playing, a 100 fails at once (SD would not)
  {const st=createRhythmState(practiceMap(),{mods:['PF']});
   const o=st.objects[0];
   assert.equal(rhythmTap(st,o.time,o.x,o.y),'300');
   assert.equal(st.failed,false);}
  {const st=createRhythmState(practiceMap(),{mods:['PF']});
   const o=st.objects[0];
   assert.equal(rhythmTap(st,o.time+100,o.x,o.y),'100');
   assert.equal(st.failed,true);assert.equal(st.hp,0);}
  // EZ extra lives absorb PF failures, then the play really fails
  const ez=createRhythmState(practiceMap(),{mods:['EZ','PF']});
  for(let i=0;i<3;i++){
    rhythmUpdate(ez,ez.objects[i].time+250);
    if(i<2){assert.equal(ez.failed,false);assert.equal(ez.lives,1-i)}
  }
  assert.equal(ez.failed,true);assert.equal(ez.lives,0);
  // slider tick miss and head miss fail PF, tail miss alone also
  // fails PF through the under-300 final judgement (SD spares it)
  const mk=()=>{
    const s=createRhythmState(practiceMap(),{mods:['PF']});
    const slider=s.objects.find(o=>o.kind==='slider');
    for(const o of s.objects)if(o.time<slider.time)o.state='done';
    return{s,slider};
  };
  {const{s,slider}=mk();rhythmTap(s,slider.time,slider.x,slider.y);
   const tick=slider.ticks[0];
   rhythmMove(s,tick.time,0,0,true);rhythmUpdate(s,tick.time);
   assert.equal(s.failed,true,'tick miss fails PF');}
  {const{s,slider}=mk();rhythmUpdate(s,slider.time+250);
   assert.equal(s.failed,true,'head miss fails PF');}
  {const{s,slider}=mk();rhythmTap(s,slider.time,slider.x,slider.y);
   for(let t=slider.time;t<=slider.endTime-100;t+=25){
     const ball=sliderBallAt(slider,t);
     rhythmMove(s,t,ball.x,ball.y,true);rhythmUpdate(s,t);
   }
   rhythmMove(s,slider.endTime+25,0,0,false);
   rhythmUpdate(s,slider.endTime+25);
   assert.equal(slider.tailHit,false);
   assert.equal(s.failed,true,'tail miss fails PF');}
  // custom modes share the rule through customAward in index.html
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('custom.diff.perfect'));
});

test('flashlight: 1.12x, radius shrinks at 100x and 200x, silver',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const fl=applyMods(base,['FL']);
  assert.equal(fl.flashlight,true);
  assert.ok(Math.abs(fl.scoreMultiplier-1.12)<1e-9,'FL is 1.12x');
  assert.equal(MODS.FL.name,'Flashlight');
  // HDFL stacks: 1.06 * 1.12, both flags on
  const hdfl=applyMods(base,['HD','FL']);
  assert.equal(hdfl.hidden,true);assert.equal(hdfl.flashlight,true);
  assert.ok(Math.abs(hdfl.scoreMultiplier-1.06*1.12)<1e-9);
  assert.equal(applyMods(base,[]).flashlight,false);
  // radius tiers, combo break (combo 0) resets, break widens
  assert.equal(flashlightRadius(0),175);
  assert.equal(flashlightRadius(99),175);
  assert.equal(flashlightRadius(100),130);
  assert.equal(flashlightRadius(199),130);
  assert.equal(flashlightRadius(200),95);
  assert.equal(flashlightRadius(999),95);
  assert.equal(flashlightRadius(0,true),340);
  assert.equal(flashlightRadius(500,true),340);
  // S and SS with FL are silver, A stays A
  assert.equal(silverGrade('SS',['FL']),'SSH');
  assert.equal(silverGrade('S',['HD','FL']),'SH');
  assert.equal(silverGrade('A',['FL']),'A');
  // state carries the flag and the overlay ships in index.html
  const st=createRhythmState(practiceMap(),{mods:['FL']});
  assert.equal(st.difficulty.flashlight,true);
  assert.ok(Math.abs(st.scoreMultiplier-1.12)<1e-9);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('flashlightRadius(comboFl,inBreak)'));
  assert.ok(html.includes('flDiff.flashlight'));
  // live readout in every mode: name plus current radius, tiers and
  // break widening, lowest priority behind DA/HD/BM/AS/WU/WD
  assert.equal(flashlightReadout(0),'FLASHLIGHT 175');
  assert.equal(flashlightReadout(99),'FLASHLIGHT 175');
  assert.equal(flashlightReadout(100),'FLASHLIGHT 130');
  assert.equal(flashlightReadout(200),'FLASHLIGHT 95');
  assert.equal(flashlightReadout(0,true),'FLASHLIGHT 340');
  assert.equal(flashlightReadout(500,true),'FLASHLIGHT 340');
  assert.ok(html.includes('flText=flashlightReadout(comboFl,inBreak)'),
    'readout uses the same combo and break state as the overlay');
  assert.ok(html.includes('||flDiff.flashlight'),
    'readout block opens for flashlight in every mode');
  const order=["'DA AR'","'HIDDEN'",'bloomReadout(',"'ADAPTIVE '",
    "'WIND DOWN '",':flText'].map(s=>html.indexOf(s));
  assert.ok(order.every(i=>i>=0),'all readouts present');
  assert.deepEqual(order,[...order].sort((a,b)=>a-b),
    'DA, HD, BM, AS and WU/WD keep priority over FLASHLIGHT');
});

test('spun out: 0.90x, spinner auto spins at 287 RPM, no input',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const so=applyMods(base,['SO']);
  assert.equal(so.spunOut,true);
  assert.ok(Math.abs(so.scoreMultiplier-.9)<1e-9,'SO is 0.90x');
  assert.equal(MODS.SO.name,'Spun Out');
  assert.equal(SPUN_OUT_RPM,287);
  assert.equal(applyMods(base,[]).spunOut,false);
  // stacks: HD + SO = 1.06 * 0.90
  assert.ok(Math.abs(applyMods(base,['HD','SO']).scoreMultiplier-1.06*.9)<1e-9);
  // practice spinner runs 3s: 287/60*3 = 14.35 spins, clears, 300,
  // full spins pay 100 up to the clear and 1100 after it
  const st=createRhythmState(practiceMap(),{mods:['SO','NF']});
  const spin=st.objects.find(o=>o.kind==='spinner');
  rhythmUpdate(st,spin.time+1000);
  assert.ok(Math.abs(spin.spins-287/60)<1e-9,'one second at 287 RPM');
  assert.equal(spin.spinRpm,287);
  const scoreMid=st.score;
  assert.ok(scoreMid>0,'auto full spins pay score');
  // manual circling adds nothing under SO
  for(let i=0;i<20;i++)
    rhythmMove(st,spin.time+1100+i*10,256+80*Math.cos(i),192+80*Math.sin(i),true);
  assert.ok(Math.abs(spin.spins-287/60)<1e-9,'cursor ignored');
  rhythmUpdate(st,spin.endTime);
  assert.equal(spin.state,'done');
  assert.ok(spin.spins>=spin.requiredSpins,'auto spin clears');
  assert.equal(st.counts.n300>=1,true);
  assert.equal(st.judge,'300');
  // one jump straight to the end gives the same spins (frame rate free)
  const st2=createRhythmState(practiceMap(),{mods:['SO','NF']});
  const spin2=st2.objects.find(o=>o.kind==='spinner');
  rhythmUpdate(st2,spin2.endTime);
  assert.ok(Math.abs(spin2.spins-spin.spins)<1e-9);
  assert.equal(st2.score,st.score);
  // without SO an untouched spinner still misses
  const st3=createRhythmState(practiceMap(),{mods:['NF']});
  const spin3=st3.objects.find(o=>o.kind==='spinner');
  rhythmUpdate(st3,spin3.endTime);
  assert.equal(spin3.spins,0);assert.equal(st3.judge,'MISS');
  // helper is a no-op before the spinner starts
  assert.equal(updateSpunOut({time:5000,endTime:8000,spins:0,fullSpins:0,requiredSpins:5},4000),0);
});

test('no spin: 0.90x, spinner auto-completes 300, no bonus, excludes SO',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const ns=applyMods(base,['NP']);
  assert.equal(ns.noSpin,true);assert.equal(MODS.NP.name,'No Spin');
  assert.ok(Math.abs(ns.scoreMultiplier-.9)<1e-9,'NP is 0.90x');
  assert.equal(applyMods(base,[]).noSpin,false);
  const both=applyMods(base,['NP','SO']);
  assert.equal(both.noSpin,true);assert.equal(both.spunOut,false);
  // no input at all: still 300 at the end, zero spins, no spin bonus
  const st=createRhythmState(practiceMap(),{mods:['NP','NF']});
  const spin=st.objects.find(o=>o.kind==='spinner');
  const before=st.score;
  rhythmUpdate(st,spin.endTime);
  assert.equal(spin.state,'done');assert.equal(spin.spins||0,0);
  assert.equal(st.judge,'300');assert.ok(st.counts.n300>=1);
  assert.equal(st.score-before,300,'award only, no spin bonus');
  // circling by hand under NP earns nothing either
  const st2=createRhythmState(practiceMap(),{mods:['NP','NF']});
  const spin2=st2.objects.find(o=>o.kind==='spinner');
  for(let i=0;i<60;i++)
    rhythmMove(st2,spin2.time+10+i*10,256+10*Math.cos(i),192+10*Math.sin(i),true);
  assert.equal(spin2.spins||0,0);
  rhythmUpdate(st2,spin2.endTime);
  assert.equal(st2.judge,'300');assert.equal(spin2.spins||0,0);
});

test('relax: 0.00x, game clicks, aim still required, spinner SPM x2',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const rx=applyMods(base,['RX']);
  assert.equal(rx.relax,true);assert.equal(MODS.RX.name,'Relax');
  assert.equal(rx.scoreMultiplier,0,'RX is 0.00x unranked');
  assert.equal(applyMods(base,['HD','RX']).scoreMultiplier,0);
  assert.equal(applyMods(base,[]).relax,false);
  // hover the first circle, never press: auto click at its time, 300,
  // combo counts but score stays 0
  const st=createRhythmState(practiceMap(),{mods:['RX','NF']});
  const first=st.objects[0];
  rhythmMove(st,first.time-500,first.x,first.y,false);
  assert.equal(first.state,'pending','hovering early never clicks early');
  assert.equal(rhythmTap(st,first.time,first.x,first.y),'','manual tap ignored');
  rhythmUpdate(st,first.time+10);
  assert.equal(first.state,'done');assert.equal(st.counts.n300,1);
  assert.equal(st.combo,1);assert.equal(st.score,0);
  // aim is still yours: cursor elsewhere at the time is a miss
  const st2=createRhythmState(practiceMap(),{mods:['RX','NF']});
  rhythmMove(st2,0,0,0,false);
  rhythmUpdate(st2,st2.objects[0].time+200);
  assert.equal(st2.counts.nMiss,1);assert.equal(st2.score,0);
  // arriving late inside the window clicks on arrival, judged late
  const st3=createRhythmState(practiceMap(),{mods:['RX','NF']});
  const o3=st3.objects[0],w=hitWindows(st3.difficulty.od);
  rhythmMove(st3,o3.time+w.meh-10,o3.x,o3.y,false);
  assert.equal(o3.state,'done');assert.equal(st3.counts.n50,1);
  // slider: head auto clicks and tracking needs aim only, no hold
  const st4=createRhythmState(practiceMap(),{mods:['RX','NF']});
  const slider=st4.objects.find(o=>o.kind==='slider');
  for(const o of st4.objects.filter(q=>q.time<slider.time)){
    rhythmMove(st4,o.time,o.x,o.y,false);rhythmUpdate(st4,o.time)}
  rhythmMove(st4,slider.time,slider.x,slider.y,false);
  assert.equal(slider.state,'sliding');assert.equal(slider.headHit,true);
  for(let t=slider.time;t<=slider.endTime;t+=50){
    const b=sliderBallAt(slider,t);rhythmMove(st4,t,b.x,b.y,false);rhythmUpdate(st4,t)}
  assert.equal(slider.state,'done');assert.equal(slider.tailHit,true);
  assert.equal(st4.counts.nMiss,0);assert.equal(st4.score,0);
  // spinner: no hold needed and SPM is doubled past the 477 cap
  const st5=createRhythmState(practiceMap(),{mods:['RX','NF']});
  const spin=st5.objects.find(o=>o.kind==='spinner');
  for(let i=0;i<=100;i++){const a=i*.9;
    rhythmMove(st5,spin.time+i*10,256+80*Math.cos(a),192+80*Math.sin(a),false)}
  assert.ok(spin.spins>10,'fast circling unheld: '+spin.spins);
  assert.ok(spin.spinRpm>477,'SPM doubled past cap: '+spin.spinRpm);
  assert.equal(st5.score,0);
});

test('autopilot: 0.00x, cursor flies itself, click timing still yours',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const ap=applyMods(base,['AP']);
  assert.equal(ap.autopilot,true);assert.equal(MODS.AP.name,'Autopilot');
  assert.equal(ap.scoreMultiplier,0,'AP is 0.00x unranked');
  assert.equal(applyMods(base,['HD','AP']).scoreMultiplier,0);
  assert.equal(applyMods(base,[]).autopilot,false);
  // wiki incompatibilities: AP never stacks with RX or SO
  const both=applyMods(base,['AP','RX','SO']);
  assert.equal(both.relax,false);assert.equal(both.spunOut,false);
  assert.deepEqual(both.mods,['AP']);
  assert.equal(AUTOPILOT_SPINNER_RPM,477);
  // cursor is on the first head before its window opens, aim ignored:
  // a click at the corner at the right time still judges 300, score 0
  const st=createRhythmState(practiceMap(),{mods:['AP','NF']});
  const first=st.objects[0],w=hitWindows(st.difficulty.od);
  const c=autopilotCursor(st,first.time-w.meh);
  assert.ok(Math.hypot(c.x-first.x,c.y-first.y)<1e-9,'arrived by window open');
  const mid=autopilotCursor(st,first.time-1000);
  assert.ok(Math.hypot(mid.x-first.x,mid.y-first.y)>10,'still travelling early');
  assert.equal(rhythmTap(st,first.time,0,0),'300');
  assert.equal(st.combo,1);assert.equal(st.score,0);
  // no click, no hit: holding through never auto clicks under AP
  const st2=createRhythmState(practiceMap(),{mods:['AP','NF']});
  for(let t=0;t<=st2.objects[0].time+300;t+=50){
    rhythmMove(st2,t,0,0,true);rhythmUpdate(st2,t)}
  assert.equal(st2.counts.nMiss,1);assert.equal(st2.counts.n300,0);
  // early click outside the window does nothing, on-time click lands
  const st3=createRhythmState(practiceMap(),{mods:['AP','NF']});
  const o3=st3.objects[0];
  assert.equal(rhythmTap(st3,o3.time-1000,256,192),'');
  assert.equal(o3.state,'pending');
  assert.equal(rhythmTap(st3,o3.time+hitWindows(st3.difficulty.od).meh-10,0,384),'50');
  // slider: click the head, keep holding, cursor follows the ball
  const st4=createRhythmState(practiceMap(),{mods:['AP','NF']});
  const slider=st4.objects.find(o=>o.kind==='slider');
  for(const o of st4.objects.filter(q=>q.time<slider.time)){
    rhythmTap(st4,o.time,0,0);rhythmUpdate(st4,o.time)}
  assert.equal(rhythmTap(st4,slider.time,512,384),'300');
  assert.equal(slider.state,'sliding');
  for(let t=slider.time;t<=slider.endTime;t+=50){
    rhythmMove(st4,t,0,0,true);rhythmUpdate(st4,t)}
  assert.equal(slider.state,'done');assert.equal(slider.tailHit,true);
  assert.equal(st4.counts.nMiss,0);assert.equal(st4.score,0);
  // released slider is not followed for you
  const st5=createRhythmState(practiceMap(),{mods:['AP','NF']});
  const slider5=st5.objects.find(o=>o.kind==='slider');
  for(const o of st5.objects.filter(q=>q.time<slider5.time)){
    rhythmTap(st5,o.time,0,0);rhythmUpdate(st5,o.time)}
  rhythmTap(st5,slider5.time,0,0);
  for(let t=slider5.time;t<=slider5.endTime;t+=50){
    rhythmMove(st5,t,0,0,false);rhythmUpdate(st5,t)}
  assert.equal(slider5.tailHit,false);
  // spinner: cursor circles itself at 477 RPM, holding clears it
  const st6=createRhythmState(practiceMap(),{mods:['AP','NF']});
  const spin=st6.objects.find(o=>o.kind==='spinner');
  for(const o of st6.objects.filter(q=>q.time<spin.time)){
    if(o.kind==='slider'){rhythmTap(st6,o.time,0,0);
      for(let t=o.time;t<=o.endTime;t+=50){rhythmMove(st6,t,0,0,true);rhythmUpdate(st6,t)}}
    else{rhythmTap(st6,o.time,0,0);rhythmUpdate(st6,o.time)}}
  for(let t=spin.time;t<=spin.endTime;t+=10){
    rhythmMove(st6,t,0,0,true);rhythmUpdate(st6,t)}
  assert.equal(spin.state,'done');
  assert.ok(spin.spins>=spin.requiredSpins,'auto circle clears: '+spin.spins);
  assert.equal(st6.score,0);
  // index draws the autopilot cursor and zeroes custom mode score
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('state.difficulty.autopilot||state.difficulty.autoplay)cursor={...state.cursor}'));
  assert.ok(html.includes('custom.diff.relax||custom.diff.autopilot'));
});

test('autoplay: 0.00x, game aims clicks holds and spins, perfect demo',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const at=applyMods(base,['AT']);
  assert.equal(at.autoplay,true);assert.equal(MODS.AT.name,'Autoplay');
  assert.equal(at.scoreMultiplier,0,'AT is 0.00x unranked');
  assert.equal(applyMods(base,['HD','AT']).scoreMultiplier,0);
  assert.equal(applyMods(base,[]).autoplay,false);
  // AT is RX plus AP at once, so it never stacks with RX, AP or SO
  const all=applyMods(base,['AT','RX','AP','SO']);
  assert.deepEqual(all.mods,['AT']);
  assert.equal(all.relax,false);assert.equal(all.autopilot,false);
  assert.equal(all.spunOut,false);
  // no input at all: a coarse frame clock still plays the whole
  // practice map perfectly, slider tail and spinner included
  const st=createRhythmState(practiceMap(),{mods:['AT','NF']});
  assert.equal(rhythmTap(st,st.objects[0].time,0,0),'','manual tap ignored');
  for(let t=0;t<=15000;t+=250)rhythmUpdate(st,t);
  assert.equal(st.finished,true);
  assert.equal(st.counts.nMiss,0);assert.equal(st.counts.n100,0);
  assert.equal(st.counts.n50,0);
  assert.ok(st.counts.n300>=st.objects.length,'all max: '+JSON.stringify(st.counts));
  const slider=st.objects.find(o=>o.kind==='slider');
  assert.equal(slider.headHit,true);assert.equal(slider.tailHit,true);
  const spin=st.objects.find(o=>o.kind==='spinner');
  assert.ok(spin.spins>=spin.requiredSpins,'auto spin clears: '+spin.spins);
  assert.ok(spin.spinRpm<=477,'plain cap, no RX doubling: '+spin.spinRpm);
  assert.equal(st.score,0,'combo plays out, score stays 0');
  assert.ok(st.maxCombo>0);
  // aim input is ignored too: cursor stays on the autopilot path
  const st2=createRhythmState(practiceMap(),{mods:['AT','NF']});
  const first=st2.objects[0];
  rhythmMove(st2,first.time,0,384,false);
  assert.ok(Math.hypot(st2.cursor.x-first.x,st2.cursor.y-first.y)<1e-9);
  rhythmUpdate(st2,first.time);
  assert.equal(first.state,'done');assert.equal(st2.counts.n300,1);
  // index draws the autoplay cursor and zeroes custom mode score
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('custom.diff.autopilot||custom.diff.autoplay'));
});

test('fade in: 1.00x mania mod, notes invisible up top, opaque at line',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const fi=applyMods(base,['FI']);
  assert.equal(fi.fadeIn,true);assert.equal(MODS.FI.name,'Fade In');
  assert.equal(fi.scoreMultiplier,1,'FI is 1.00x like in osu mania');
  assert.equal(applyMods(base,['FI','DT']).scoreMultiplier,1.12);
  assert.equal(applyMods(base,[]).fadeIn,false);
  // FI is the inverse of HD, so they never stack; FI wins in applyMods
  const both=applyMods(base,['HD','FI']);
  assert.deepEqual(both.mods,['FI']);assert.equal(both.hidden,false);
  // alpha curve on the mania lane: invisible for the top 35 percent
  // of the fall, half faded midway through the fade band, opaque at
  // the judgement line and past it
  const line=330;
  assert.equal(fadeInAlpha(0,line),0);
  assert.equal(fadeInAlpha(line*.35,line),0);
  assert.ok(Math.abs(fadeInAlpha(line*.675,line)-.5)<1e-9);
  assert.equal(fadeInAlpha(line,line),1);
  assert.equal(fadeInAlpha(line+40,line),1,'missed note stays visible');
  assert.ok(fadeInAlpha(line*.5,line)<fadeInAlpha(line*.8,line),
    'alpha only grows on the way down');
  assert.equal(fadeInAlpha(10,0),1,'degenerate line never hides notes');
  // silver S/SS with FI, the mania rule that was waiting for this mod
  assert.equal(silverGrade('SS',['FI']),'SSH');
  assert.equal(silverGrade('S',['FI']),'SH');
  assert.equal(silverGrade('A',['FI']),'A');
  // index draws mania notes with the fade, slices hold bodies so the
  // tail stays faded, and only silvers FI grades in mania
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('custom.diff.fadeIn'));
  assert.ok(html.includes('x.globalAlpha=alphaFn(y,lineY)'));
  assert.ok(html.includes('fi?fadeInAlpha:'),'FI still drives alphaFn');
  assert.ok(html.includes('x.globalAlpha=alphaFn(sy+4,lineY)'));
  assert.ok(html.includes("m!=='FI'||mode==='mania'"));
});

test('accuracy challenge: 1.00x, fails only when 90 percent unreachable',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const ac=applyMods(base,['AC']);
  assert.equal(ac.accuracyChallenge,true);
  assert.equal(MODS.AC.name,'Accuracy Challenge');
  assert.equal(ac.scoreMultiplier,1,'AC is 1.00x');
  assert.equal(applyMods(base,['AC','DT']).scoreMultiplier,1.12);
  assert.equal(applyMods(base,[]).accuracyChallenge,false);
  // fail mods never stack: NF wins over AC (practice stays safe),
  // AC wins over SD and PF
  assert.deepEqual(applyMods(base,['NF','AC']).mods,['NF']);
  assert.deepEqual(applyMods(base,['AC','SD','PF']).mods,['AC']);
  assert.equal(ACCURACY_CHALLENGE_MIN,90);
  // maximum achievable: one early 100 on a 30 object map is alive,
  // exactly 90 reachable is alive, under 90 reachable fails
  assert.equal(accuracyChallenge(1/3,1,30).failed,false);
  assert.equal(accuracyChallenge(8,9,10).failed,false,'exactly 90 reachable');
  assert.equal(accuracyChallenge(7,9,10).failed,true,'80 max reachable');
  assert.equal(accuracyChallenge(0,0,10).failed,false,'nothing judged yet');
  assert.equal(accuracyChallenge(0,1,0).failed,false,'empty map never fails');
  // Standard play: first miss on Normal (26 objects) stays alive,
  // third miss makes 90 unreachable and fails the play at once
  const st=createRhythmState(builtinMap('Normal'),{mods:['AC']});
  assert.equal(st.objects.length,26);
  for(let i=0;i<3;i++){
    const o=st.objects[i];
    rhythmUpdate(st,o.time+hitWindows(st.difficulty.od).meh+1);
    if(i<2)assert.equal(st.failed,false,'miss '+(i+1)+' still reachable');
  }
  assert.equal(st.counts.nMiss,3);assert.equal(st.failed,true);
  // EZ extra life absorbs the AC failure once, then it bites again
  const ez=createRhythmState(builtinMap('Normal'),{mods:['AC','EZ']});
  for(let i=0;i<3;i++){
    const o=ez.objects[i];
    rhythmUpdate(ez,o.time+hitWindows(ez.difficulty.od).meh+1);
  }
  assert.equal(ez.failed,false);assert.equal(ez.lives,1);assert.equal(ez.hp,80);
  // NF drops AC, so practice style plays never AC-fail
  const nf=createRhythmState(builtinMap('Normal'),{mods:['AC','NF']});
  assert.equal(nf.difficulty.accuracyChallenge,false);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('custom.diff.accuracyChallenge'));
  assert.ok(html.includes('accuracyProgress(mode,custom.counts)'));
  assert.ok(html.includes('custom.judgeable'));
});

test('mirror mod: 1.00x mania flag, stacks, index wires the flip',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const mr=applyMods(base,['MR']);
  assert.equal(mr.mirror,true);
  assert.equal(MODS.MR.name,'Mirror');
  assert.equal(mr.scoreMultiplier,1,'MR is 1.00x');
  assert.equal(applyMods(base,[]).mirror,false);
  // stacks with speed and mania visual mods, score still multiplies once
  const stack=applyMods(base,['MR','DT','FI']);
  assert.deepEqual(stack.mods,['MR','DT','FI']);
  assert.equal(stack.scoreMultiplier,1.12);
  assert.equal(stack.mirror,true);assert.equal(stack.fadeIn,true);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('maniaNotes(map,diff.maniaKeys||settings.maniaKeys,diff.mirror,'));
});

test('random mod: 1.00x mania flag, stacks, index seeds each play',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const rd=applyMods(base,['RD']);
  assert.equal(rd.random,true);
  assert.equal(MODS.RD.name,'Random');
  assert.equal(rd.scoreMultiplier,1,'RD is 1.00x');
  assert.equal(applyMods(base,[]).random,false);
  const stack=applyMods(base,['RD','MR','DT','FI']);
  assert.deepEqual(stack.mods,['RD','MR','DT','FI']);
  assert.equal(stack.scoreMultiplier,1.12);
  assert.equal(stack.random,true);assert.equal(stack.mirror,true);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('diff.random?Math.floor(Math.random()*2147483647):null'));
});

test('hold off mod: 0.90x mania flag, stacks, index wires the taps',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const ho=applyMods(base,['HO']);
  assert.equal(ho.holdOff,true);
  assert.equal(MODS.HO.name,'Hold Off');
  assert.equal(ho.scoreMultiplier,.9,'HO is 0.90x');
  assert.equal(applyMods(base,[]).holdOff,false);
  const stack=applyMods(base,['HO','RD','MR','DT','FI']);
  assert.deepEqual(stack.mods,['HO','RD','MR','DT','FI']);
  assert.ok(Math.abs(stack.scoreMultiplier-.9*1.12)<1e-9);
  assert.equal(stack.holdOff,true);assert.equal(stack.random,true);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('diff.holdOff'));
});

test('muted mod: 1.00x, music fades to silent at 100x, break restores',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const mu=applyMods(base,['MU']);
  assert.equal(mu.muted,true);assert.equal(MODS.MU.name,'Muted');
  assert.equal(mu.scoreMultiplier,1,'MU is 1.00x');
  assert.equal(applyMods(base,[]).muted,false);
  assert.equal(mutedMusicFactor(0),1);
  assert.equal(mutedMusicFactor(50),.5);
  assert.equal(mutedMusicFactor(100),0);
  assert.equal(mutedMusicFactor(250),0,'past 100x stays silent');
  assert.equal(mutedMusicFactor(-5),1);
  assert.equal(mutedMusicFactor(NaN),1);
  const stack=applyMods(base,['MU','DT','HD']);
  assert.deepEqual(stack.mods,['MU','DT','HD']);
  assert.ok(Math.abs(stack.scoreMultiplier-1.12*1.06)<1e-9);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('mutedMusicFactor(combo)'));
  assert.ok(html.includes('pawAudio.setVolumes(v,settings.volume)'),
    'hitsound volume untouched');
});

test('barrel roll mod: 1.00x, playfield turns, input inverse-rotates',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const br=applyMods(base,['BR']);
  assert.equal(br.barrelRoll,true);assert.equal(MODS.BR.name,'Barrel Roll');
  assert.equal(br.scoreMultiplier,1,'BR is 1.00x');
  assert.equal(applyMods(base,[]).barrelRoll,false);
  assert.equal(barrelRollAngle(0),0);
  assert.ok(Math.abs(barrelRollAngle(BARREL_ROLL_PERIOD_MS/4)-Math.PI/2)<1e-12,
    'quarter turn at 2.5s');
  assert.ok(Math.abs(barrelRollAngle(BARREL_ROLL_PERIOD_MS))<1e-12,'wraps');
  assert.ok(Math.abs(barrelRollAngle(-BARREL_ROLL_PERIOD_MS/4)-Math.PI*1.5)<1e-12,
    'lead-in time wraps positive');
  assert.equal(barrelRollAngle(NaN),0);
  // centre is the axle, a point right of centre goes below it at 90 deg
  assert.deepEqual(barrelRollPoint({x:256,y:192},1.3),{x:256,y:192});
  const turned=barrelRollPoint({x:356,y:192},Math.PI/2);
  assert.ok(Math.abs(turned.x-256)<1e-9&&Math.abs(turned.y-292)<1e-9);
  // screen to playfield and back is identity, so taps land on objects
  const p={x:100,y:60},a=barrelRollAngle(3700);
  const back=barrelRollPoint(barrelRollPoint(p,a),-a);
  assert.ok(Math.abs(back.x-p.x)<1e-9&&Math.abs(back.y-p.y)<1e-9);
  const stack=applyMods(base,['BR','DT','HD']);
  assert.deepEqual(stack.mods,['BR','DT','HD']);
  assert.ok(Math.abs(stack.scoreMultiplier-1.12*1.06)<1e-9);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('x.rotate(rollAngle)'),'objects draw rotated');
  assert.ok(html.includes('barrelRollPoint(target,-barrelRollAngle(t))'),
    'cursor inverse-rotated for tracking');
  assert.ok(html.includes('barrelRollPoint(target,-barrelRollAngle(now()))'),
    'tap inverse-rotated');
  assert.ok(html.includes('drawCursor(x,cursorScreen.x,cursorScreen.y'),
    'cursor drawn in screen space');
  // every mode turns now, not Standard only
  assert.equal(barrelRollReadout(0),'BARREL ROLL 0');
  assert.equal(barrelRollReadout(BARREL_ROLL_PERIOD_MS/4),'BARREL ROLL 90');
  assert.equal(barrelRollReadout(BARREL_ROLL_PERIOD_MS),'BARREL ROLL 0');
  assert.ok(html.includes("rollAngle&&mode!=='standard'"),
    'taiko catch mania draw rotated');
  assert.ok(html.includes('barrelRollReadout(t2)'),'live readout');
  assert.ok(html.includes('maniaColumnAt(rollPt.x)'),
    'mania column inverse-rotated');
  assert.ok(html.includes('hitTaiko(rollPt.x>256)'),
    'taiko side inverse-rotated');
  assert.ok(html.includes('custom.catcherTarget=rollPt.x'),
    'catcher target inverse-rotated');
});

test('strict tracking mod: drop loses the rest, perfect and head miss play nomod',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const stMod=applyMods(base,['ST']);
  assert.equal(stMod.strictTracking,true);
  assert.equal(MODS.ST.name,'Strict Tracking');
  assert.equal(stMod.scoreMultiplier,1,'ST is 1.00x');
  assert.equal(applyMods(base,[]).strictTracking,false);
  const stack=applyMods(base,['ST','DT','HD']);
  assert.deepEqual(stack.mods,['ST','DT','HD']);
  assert.ok(Math.abs(stack.scoreMultiplier-1.12*1.06)<1e-9);
  const mk=(mods)=>{const st=createRhythmState(practiceMap(),{mods});
    const slider=st.objects.find(o=>o.kind==='slider');
    rhythmUpdate(st,slider.time-200);st.combo=0;st.maxCombo=0;
    return{st,slider}};
  const follow=(st,slider,from,to,held=true)=>{
    for(let t=from;t<=to;t+=25){
      const ball=sliderBallAt(slider,Math.min(t,slider.endTime));
      rhythmMove(st,t,ball.x,ball.y,held);rhythmUpdate(st,t)}};
  // perfect tracking: exactly nomod, every part and combo kept
  {const{st,slider}=mk(['NF','ST']);
   rhythmTap(st,slider.time,slider.x,slider.y);
   follow(st,slider,slider.time,slider.endTime+25);
   assert.equal(slider.strictBroken,false);
   assert.equal(slider.partsHit,slider.partsTotal);
   assert.equal(slider.tailHit,true);
   assert.equal(st.combo,slider.partsTotal);assert.equal(st.counts.n300,1)}
  // leave the follow circle once, then re-enter held and follow the
  // ball to the tail: combo breaks at the drop and no later part,
  // tick, repeat or tail, can be salvaged. Head part stays, so 50.
  {const{st,slider}=mk(['NF','ST']);
   rhythmTap(st,slider.time,slider.x,slider.y);
   assert.equal(st.combo,1);
   rhythmMove(st,slider.time+25,0,0,true);
   assert.equal(slider.strictBroken,true);assert.equal(slider.broken,true);
   assert.equal(st.combo,0,'combo breaks at the drop, not at a tick');
   assert.equal(st.judge,'BREAK');
   follow(st,slider,slider.time+50,slider.endTime+25);
   assert.equal(slider.state,'done');assert.equal(slider.tailHit,false);
   assert.equal(slider.partsHit,1,'only the head part survives');
   assert.equal(st.combo,0);assert.equal(st.counts.n50,1)}
  // releasing on the ball is losing tracking too
  {const{st,slider}=mk(['NF','ST']);
   rhythmTap(st,slider.time,slider.x,slider.y);
   const ball=sliderBallAt(slider,slider.time+25);
   rhythmMove(st,slider.time+25,ball.x,ball.y,false);
   assert.equal(slider.strictBroken,true);assert.equal(st.combo,0)}
  // same drop without ST salvages the tail and rebuilds combo
  {const{st,slider}=mk(['NF']);
   rhythmTap(st,slider.time,slider.x,slider.y);
   rhythmMove(st,slider.time+25,0,0,true);
   follow(st,slider,slider.time+50,slider.endTime+25);
   assert.equal(slider.tailHit,true);assert.ok(st.combo>=1)}
  // a missed head never starts the slider: ST stays out of the way
  // and the tail salvage still works
  {const{st,slider}=mk(['NF','ST']);
   rhythmUpdate(st,slider.time+1000);
   assert.equal(slider.headHit,false);assert.equal(slider.strictBroken,false);
   follow(st,slider,slider.endTime-100,slider.endTime+25);
   assert.equal(slider.tailHit,true);assert.equal(slider.partsHit,1);
   assert.equal(st.combo,1)}
});

test('score v2 mod caps at 1,000,000 split 700k combo 300k accuracy',()=>{
  const base={hp:5,cs:5,od:5,ar:5,sliderMultiplier:1.4,sliderTickRate:1};
  const sv=applyMods(base,['SV']);
  assert.equal(sv.scoreV2,true);assert.equal(MODS.SV.name,'Score V2');
  assert.equal(sv.scoreMultiplier,1,'SV is 1.00x');
  assert.equal(applyMods(base,[]).scoreV2,false);
  // full combo SS on 10 judgeable, max combo 10: exactly the cap
  const fc=createScoreV2(10,10);
  for(let c=1;c<=10;c++)scoreV2AddCombo(fc,c);
  assert.equal(scoreV2Score(fc,10),SCORE_V2_MAX);
  assert.equal(scoreV2Score(fc,10),1000000);
  // other mods multiply the capped total, unranked mods zero it
  assert.equal(scoreV2Score(fc,10,applyMods(base,['SV','DT']).scoreMultiplier),1120000);
  assert.equal(scoreV2Score(fc,10,applyMods(base,['SV','RX']).scoreMultiplier),0);
  // accuracy portion alone: half the weight earns 150,000 of 300,000
  assert.equal(scoreV2Score(createScoreV2(10,10),5),150000);
  // a break forfeits the high-combo tail: 1,2,3,miss,1,2,3,4,5,6,7
  // earns less combo portion than the same 10 hits unbroken, and
  // later combo is worth more than early combo
  const broken=createScoreV2(10,10);
  for(const c of [1,2,3,1,2,3,4,5,6,7])scoreV2AddCombo(broken,c);
  assert.ok(broken.comboPortion<700000);
  assert.ok(scoreV2Score(broken,9)<scoreV2Score(fc,10));
  const early=createScoreV2(10,10),late=createScoreV2(10,10);
  assert.ok(scoreV2AddCombo(late,10)>scoreV2AddCombo(early,1));
  // never over cap even if combo increments overrun the denominator
  const over=createScoreV2(2,2);
  for(let c=1;c<=9;c++)scoreV2AddCombo(over,c);
  assert.equal(scoreV2Score(over,99),1000000);
});
test('score v2 wired into standard play, flat points pay nothing',()=>{
  const st=createRhythmState(builtinMap(),{mods:['SV']});
  assert.ok(st.scoreV2.maxCombo>st.objects.length,
    'slider parts count toward max combo');
  assert.equal(st.scoreV2.totalJudgeable,st.objects.length);
  const first=st.objects[0];
  assert.equal(rhythmTap(st,first.time,first.x,first.y),'300');
  const m=st.scoreV2.maxCombo;
  const want=Math.round(700000/(m*(m+1)/2)+300000/st.objects.length);
  assert.equal(st.score,want);
  assert.ok(st.score>0&&st.score<1000000);
  // nomod same tap pays ScoreV1 instead, a different number
  const plain=createRhythmState(builtinMap());
  rhythmTap(plain,first.time,first.x,first.y);
  assert.notEqual(plain.score,st.score);
  assert.equal(plain.scoreV2,null);
});

test('freeze frame: whole combo appears with its first object, 1.00x',()=>{
  const base={hp:5,cs:5,od:5,ar:5,sliderMultiplier:1.4,sliderTickRate:1};
  const fr=applyMods(base,['FR']);
  assert.equal(fr.freezeFrame,true);assert.equal(MODS.FR.name,'Freeze Frame');
  assert.equal(fr.scoreMultiplier,1,'FR is 1.00x');
  assert.equal(applyMods(base,[]).freezeFrame,false);
  assert.ok(Math.abs(applyMods(base,['HD','FR']).scoreMultiplier-1.06)<1e-9);
  // combo 1,2,3 then new combo 1,2: one appear time per combo,
  // first object time minus preempt, never later than nomod
  const objs=[{time:1000,number:1},{time:1500,number:2},
    {time:2000,number:3},{time:4000,number:1},{time:4500,number:2}];
  assert.deepEqual(freezeFrameAppearTimes(objs,600),
    [400,400,400,3400,3400]);
  assert.deepEqual(freezeFrameAppearTimes([],600),[]);
  // unnumbered fallback: newCombo flags start a combo
  assert.deepEqual(freezeFrameAppearTimes(
    [{time:1000,newCombo:true},{time:2000},{time:3000,newCombo:true}],500),
    [500,500,2500]);
  // wired into state: late combo objects appear early, first object
  // and nomod appear times are unchanged, timing untouched
  const st=createRhythmState(builtinMap(),{mods:['FR']});
  const plain=createRhythmState(builtinMap());
  const pre=preemptMs(st.difficulty.ar);
  assert.equal(st.objects[0].appearAt,st.objects[0].time-pre);
  assert.equal(plain.objects[1].appearAt,plain.objects[1].time-pre);
  assert.ok(st.objects[1].appearAt<plain.objects[1].appearAt,
    'second object of combo 1 is visible from combo start');
  assert.equal(st.objects[1].time,plain.objects[1].time);
  for(let i=0;i<st.objects.length;i++)
    assert.ok(st.objects[i].appearAt<=plain.objects[i].appearAt);
  // index draws from appearAt and gates approach to own preempt
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('o.appearAt??o.time-pre'));
  assert.ok(html.includes('t>=o.time-pre)drawApproach'));
});

test('bubbles: combo colour on hit, black on miss, 1.00x',()=>{
  const base={hp:5,cs:5,od:5,ar:5,sliderMultiplier:1.4,sliderTickRate:1};
  const bu=applyMods(base,['BU']);
  assert.equal(bu.bubbles,true);assert.equal(MODS.BU.name,'Bubbles');
  assert.equal(bu.scoreMultiplier,1,'BU is 1.00x');
  assert.equal(applyMods(base,[]).bubbles,false);
  assert.ok(Math.abs(applyMods(base,['HD','BU']).scoreMultiplier-1.06)<1e-9);
  // hit keeps combo colour, miss is black, position is the object
  assert.deepEqual(bubbleSpawn(100,80,'#55ccff',true),
    {x:100,y:80,color:'#55ccff',hit:true});
  assert.deepEqual(bubbleSpawn(100,80,'#55ccff',false),
    {x:100,y:80,color:'#000000',hit:false});
  // rises, grows, fades, dies at the lifetime
  const b=bubbleSpawn(256,300,'#ff66aa',true);
  const start=bubbleAt(b,0),mid=bubbleAt(b,BUBBLE_LIFE_MS/2);
  assert.equal(start.y,300);assert.ok(mid.y<start.y);
  assert.ok(mid.r>start.r);assert.ok(mid.alpha<start.alpha);
  assert.equal(bubbleAt(b,BUBBLE_LIFE_MS).alive,false);
  assert.equal(bubbleAt(b,BUBBLE_LIFE_MS-1).alive,true);
  // wired: a hit burst carries object position, colour and hit flag,
  // a missed circle bursts black at its own position
  const st=createRhythmState(builtinMap(),{mods:['BU']});
  const first=st.objects[0];
  assert.equal(rhythmTap(st,first.time,first.x,first.y),'300');
  let burst=st.bursts.at(-1);
  assert.equal(burst.hit,true);assert.equal(burst.x,first.x);
  assert.equal(burst.y,first.y);assert.equal(burst.color,first.color);
  const second=st.objects[1];
  rhythmUpdate(st,second.time+1000);
  burst=st.bursts.find(q=>q.label==='MISS'&&q.x===second.x);
  assert.ok(burst,'miss burst at second object');
  assert.equal(burst.hit,false);
  assert.equal(bubbleSpawn(burst.x,burst.y,burst.color,burst.hit).color,
    '#000000');
  // index spawns and draws bubbles only under BU
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('state.difficulty.bubbles'));
  assert.ok(html.includes('bubbleSpawn(b.x,b.y,b.color,b.hit)'));
});

test('grow: quarter size at appear, full at hit time, judged radius is drawn radius, 1.00x',()=>{
  const base={hp:5,cs:5,od:5,ar:5,sliderMultiplier:1.4,sliderTickRate:1};
  const gr=applyMods(base,['GR']);
  assert.equal(gr.grow,true);assert.equal(MODS.GR.name,'Grow');
  assert.equal(gr.scoreMultiplier,1,'GR is 1.00x here');
  assert.equal(applyMods(base,[]).grow,false);
  // scale: 0.25 at appear, 0.625 halfway, 1 at and after hit time
  assert.equal(growScale(0,1200,1200),GROW_START_SCALE);
  assert.equal(growScale(600,1200,1200),.625);
  assert.equal(growScale(1200,1200,1200),1);
  assert.equal(growScale(1500,1200,1200),1);
  assert.equal(growScale(0,1200,0),1);
  // early edge tap: inside full radius, outside drawn radius, no hit;
  // same offset at hit time hits, centre tap early still judges
  const st=createRhythmState(builtinMap(),{mods:['GR']});
  const first=st.objects[0],r=circleRadius(st.difficulty.cs);
  const early=first.time-hitWindows(st.difficulty.od).meh+1;
  assert.equal(rhythmTap(st,early,first.x+r*.95,first.y),'');
  assert.equal(first.state,'pending');
  assert.equal(rhythmTap(st,first.time,first.x+r*.95,first.y),'300');
  const st2=createRhythmState(builtinMap(),{mods:['GR']});
  const f2=st2.objects[0];
  assert.notEqual(rhythmTap(st2,f2.time-hitWindows(st2.difficulty.od).meh+1,f2.x,f2.y),'');
  // index draws scaled objects and no approach circles under GR
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('growScale(t,o.time,pre)'));
  assert.ok(html.includes('!state.difficulty.grow&&!state.difficulty.deflate&&t<o.time'));
});

test('deflate: 4x at appear, full at hit time, judged radius is drawn radius, excludes grow, 1.00x',()=>{
  const base={hp:5,cs:5,od:5,ar:5,sliderMultiplier:1.4,sliderTickRate:1};
  const df=applyMods(base,['DF']);
  assert.equal(df.deflate,true);assert.equal(MODS.DF.name,'Deflate');
  assert.equal(df.scoreMultiplier,1,'DF is 1.00x here');
  assert.equal(applyMods(base,[]).deflate,false);
  assert.equal(applyMods(base,['GR','DF']).grow,false,'DF wins over GR');
  assert.equal(deflateScale(0,1200,1200),DEFLATE_START_SCALE);
  assert.equal(deflateScale(600,1200,1200),2.5);
  assert.equal(deflateScale(1200,1200,1200),1);
  assert.equal(deflateScale(1500,1200,1200),1);
  assert.equal(deflateScale(0,1200,0),1);
  // early far tap: outside full radius, inside drawn radius, hits;
  // same offset at hit time is outside and does not judge
  const st=createRhythmState(builtinMap(),{mods:['DF']});
  const first=st.objects[0],r=circleRadius(st.difficulty.cs);
  const early=first.time-hitWindows(st.difficulty.od).meh+1;
  assert.notEqual(rhythmTap(st,early,first.x+r*1.5,first.y),'');
  const st2=createRhythmState(builtinMap(),{mods:['DF']});
  const f2=st2.objects[0];
  assert.equal(rhythmTap(st2,f2.time,f2.x+r*1.5,f2.y),'');
  assert.equal(f2.state,'pending');
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('deflateScale(t,o.time,pre)'));
  assert.ok(html.includes('!state.difficulty.deflate&&t<o.time'));
});

test('traceable: circles invisible, approach only, judged radius nomod, excludes HD GR DF, 1.02x',()=>{
  const base={hp:5,cs:5,od:5,ar:5,sliderMultiplier:1.4,sliderTickRate:1};
  const tc=applyMods(base,['TC']);
  assert.equal(tc.traceable,true);assert.equal(MODS.TC.name,'Traceable');
  assert.equal(tc.scoreMultiplier,1.02,'TC is 1.02x');
  assert.equal(applyMods(base,[]).traceable,false);
  for(const m of ['HD','GR','DF']){
    const d=applyMods(base,[m,'TC']);
    assert.equal(d.traceable,true,'TC wins over '+m);
    assert.equal(d.mods.includes(m),false,m+' dropped by TC');
  }
  assert.equal(applyMods(base,['TC','DT']).scoreMultiplier,1.02*1.12);
  assert.equal(traceableCircleAlpha(true,.8),0);
  assert.equal(traceableCircleAlpha(false,.8),.8);
  // judged radius is the approach ring final radius = nomod radius:
  // centre tap at hit time is a 300, just outside the ring no judge
  const st=createRhythmState(builtinMap(),{mods:['TC']});
  const first=st.objects[0];
  assert.equal(rhythmTap(st,first.time,first.x,first.y),'300');
  const st2=createRhythmState(builtinMap(),{mods:['TC']});
  const f2=st2.objects[0],r=circleRadius(st2.difficulty.cs);
  assert.equal(rhythmTap(st2,f2.time,f2.x+r+1,f2.y),'');
  assert.equal(f2.state,'pending');
  assert.notEqual(rhythmTap(st2,f2.time,f2.x+r-1,f2.y),'');
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('traceableCircleAlpha(state.difficulty.traceable,fade*dep.alpha)'));
  assert.ok(html.includes('state.difficulty.traceable?[]'));
  // approach circles still drawn under TC: no traceable gate on them
  assert.ok(!html.includes('!state.difficulty.traceable&&t<o.time'));
});

test('wiggle: objects sway rigidly, drawn position is judged, excludes autoplay, 1.00x',()=>{
  const base={hp:5,cs:5,od:5,ar:5,sliderMultiplier:1.4,sliderTickRate:1};
  const wg=applyMods(base,['WG']);
  assert.equal(wg.wiggle,true);assert.equal(MODS.WG.name,'Wiggle');
  assert.equal(wg.scoreMultiplier,1,'WG is 1.00x here');
  assert.equal(applyMods(base,[]).wiggle,false);
  assert.ok(Math.abs(applyMods(base,['HD','WG']).scoreMultiplier-1.06)<1e-9);
  const noAt=applyMods(base,['AT','WG']);
  assert.equal(noAt.wiggle,true);assert.equal(noAt.autoplay,false,'WG wins over AT');
  assert.equal(noAt.mods.includes('AT'),false);
  // bounded, periodic, deterministic, actually moves, spinner centred
  const st=createRhythmState(builtinMap(),{mods:['WG']});
  const first=st.objects[0];
  for(let dt=-720;dt<=720;dt+=37){
    const off=wiggleOffset(first.time+dt,first);
    assert.ok(Math.hypot(off.x,off.y)<=WIGGLE_AMPLITUDE+1e-9);
  }
  const a=wiggleOffset(first.time,first);
  const b=wiggleOffset(first.time+WIGGLE_PERIOD_MS,first);
  assert.ok(Math.abs(a.x-b.x)<1e-9&&Math.abs(a.y-b.y)<1e-9,'period repeats');
  assert.deepEqual(wiggleOffset(first.time,first),a,'same map, same wiggle');
  const c=wiggleOffset(first.time+180,first);
  assert.ok(Math.hypot(c.x-a.x,c.y-a.y)>1,'object moves over time');
  assert.deepEqual(wiggleOffset(5000,{kind:'spinner',time:4000,x:256,y:192}),
    {x:0,y:0});
  assert.deepEqual(wigglePos(first.time,first,false),{x:first.x,y:first.y});
  // judged centre is the drawn wiggle centre, not the charted centre:
  // tap on the wiggle centre at hit time is a 300, just past its edge
  // along the offset direction does not judge at all
  const centre=wigglePos(first.time,first);
  assert.ok(Math.hypot(centre.x-first.x,centre.y-first.y)>5,'centre moved');
  assert.equal(rhythmTap(st,first.time,centre.x,centre.y),'300');
  const st2=createRhythmState(builtinMap(),{mods:['WG']});
  const f2=st2.objects[0],r=circleRadius(st2.difficulty.cs);
  const c2=wigglePos(f2.time,f2),off=wiggleOffset(f2.time,f2);
  const m=Math.hypot(off.x,off.y);
  assert.equal(rhythmTap(st2,f2.time,c2.x+off.x/m*(r+1),
    c2.y+off.y/m*(r+1)),'');
  assert.equal(f2.state,'pending');
  // autopilot aims at the wiggling centre and follows the wiggling ball
  const st3=createRhythmState(builtinMap(),{mods:['AP','WG']});
  const f3=st3.objects[0];
  assert.deepEqual(autopilotCursor(st3,f3.time),wigglePos(f3.time,f3));
  const slider=st3.objects.find(o=>o.kind==='slider');
  slider.state='sliding';
  const ball=sliderBallAt(slider,slider.time+500);
  const soff=wiggleOffset(slider.time+500,slider);
  assert.deepEqual(autopilotCursor(st3,slider.time+500),
    {x:ball.x+soff.x,y:ball.y+soff.y});
  // index draws circles, sliders and approach at the wiggle offset
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('wiggleOffset(t,o)'));
  assert.ok(html.includes('o.x+wo.x,o.y+wo.y'));
  assert.ok(html.includes('p.x+wo.x'));
});

test('depth: objects scale and fade in from far, judged radius nomod, excludes grow/deflate, 1.00x',()=>{
  const base={hp:5,cs:5,od:5,ar:5,sliderMultiplier:1.4,sliderTickRate:1};
  const dp=applyMods(base,['DP']);
  assert.equal(dp.depth,true);assert.equal(MODS.DP.name,'Depth');
  assert.equal(dp.scoreMultiplier,1,'DP is 1.00x here');
  assert.equal(applyMods(base,[]).depth,false);
  assert.ok(Math.abs(applyMods(base,['HD','DP']).scoreMultiplier-1.06)<1e-9);
  const noSize=applyMods(base,['GR','DF','DP']);
  assert.equal(noSize.depth,true);assert.equal(noSize.grow,false);
  assert.equal(noSize.deflate,false,'DP wins over GR and DF');
  // distant at appear, full exactly at hit time, clamped after
  const pre=1200,t0=5000;
  assert.deepEqual(depthState(t0-pre,t0,pre),
    {scale:DEPTH_START_SCALE,alpha:DEPTH_START_ALPHA});
  assert.deepEqual(depthState(t0,t0,pre),{scale:1,alpha:1});
  assert.deepEqual(depthState(t0+400,t0,pre),{scale:1,alpha:1});
  const mid=depthState(t0-pre/2,t0,pre);
  assert.ok(mid.scale>DEPTH_START_SCALE&&mid.scale<1);
  assert.ok(mid.alpha>DEPTH_START_ALPHA&&mid.alpha<1);
  assert.deepEqual(depthState(t0,t0,0),{scale:1,alpha:1});
  // judged radius is nomod full size even while drawn small: a tap
  // near the edge of the full circle at hit time still judges 300
  const st=createRhythmState(builtinMap(),{mods:['DP']});
  const first=st.objects[0],r=circleRadius(st.difficulty.cs);
  assert.equal(rhythmTap(st,first.time,first.x+r-1,first.y),'300');
  // index draws depth scale and alpha, approach circle ungated
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('depthState(t,o.time,pre)'));
  assert.ok(html.includes('fade*dep.alpha'));
  assert.ok(!html.includes('!state.difficulty.depth&&t<o.time'));
});

test('repel: objects flee the cursor, drawn position is judged, excludes autoplay, 1.00x',()=>{
  const base={hp:5,cs:5,od:5,ar:5,sliderMultiplier:1.4,sliderTickRate:1};
  const rp=applyMods(base,['RP']);
  assert.equal(rp.repel,true);assert.equal(MODS.RP.name,'Repel');
  assert.equal(rp.scoreMultiplier,1,'RP is 1.00x here');
  assert.equal(applyMods(base,[]).repel,false);
  assert.ok(Math.abs(applyMods(base,['HD','RP']).scoreMultiplier-1.06)<1e-9);
  const noAt=applyMods(base,['AT','RP']);
  assert.equal(noAt.repel,true);assert.equal(noAt.autoplay,false,'RP wins over AT');
  assert.equal(noAt.mods.includes('AT'),false);
  // pure helper: no cursor, far cursor and spinner never move
  const o={kind:'circle',x:200,y:192};
  assert.deepEqual(repelOffset(o,null),{x:0,y:0});
  assert.deepEqual(repelOffset(o,{x:NaN,y:192}),{x:0,y:0});
  assert.deepEqual(repelOffset(o,{x:200-REPEL_RADIUS,y:192}),{x:0,y:0});
  assert.deepEqual(repelOffset(o,{x:-200,y:192}),{x:0,y:0});
  assert.deepEqual(repelOffset({kind:'spinner',x:256,y:192},{x:256,y:192}),
    {x:0,y:0},'spinner stays centred');
  // dead on the centre pushes the full 24 px, deterministically +x
  assert.deepEqual(repelOffset(o,{x:200,y:192}),{x:REPEL_MAX_PUSH,y:0});
  // halfway into the radius pushes half as hard, directly away
  assert.deepEqual(repelOffset(o,{x:110,y:192}),{x:12,y:0});
  assert.deepEqual(repelOffset(o,{x:200,y:282}),{x:0,y:-12});
  const diag=repelOffset(o,{x:200-54,y:192-72}); // d=90, away is (0.6,0.8)
  assert.ok(Math.abs(diag.x-7.2)<1e-9&&Math.abs(diag.y-9.6)<1e-9);
  assert.deepEqual(repelPos(o,{x:200,y:192},false),{x:200,y:192});
  // judged centre is the repelled centre, 24 px off at closest,
  // inside the 36.48 px CS4 radius: a tap on the charted centre
  // of the builtin map (CS4) hits
  const st=createRhythmState(builtinMap(),{mods:['RP']});
  const first=st.objects[0];
  assert.equal(rhythmTap(st,first.time,first.x,first.y),'300');
  // but an edge tap still gets pushed out: 30 px off-centre on
  // the far side pushes the judged centre 20 px the other way,
  // 50 px from the tap, past the radius, so nothing judges
  const stm=createRhythmState(builtinMap(),{mods:['RP']});
  const fm=stm.objects[0];
  assert.equal(rhythmTap(stm,fm.time,fm.x+30,fm.y),'');
  assert.equal(fm.state,'pending');
  // autopilot aims at the charted centre, inside the repelled
  // circle, so its click lands, and follows the charted ball
  const st2=createRhythmState(builtinMap(),{mods:['AP','RP']});
  const f2=st2.objects[0],aim=autopilotCursor(st2,f2.time);
  assert.deepEqual(aim,{x:f2.x,y:f2.y},
    'AP aims at the charted centre');
  assert.equal(rhythmTap(st2,f2.time,0,0),'300',
    'AP+RP click lands');
  const slider=st2.objects.find(q=>q.kind==='slider');
  slider.state='sliding';
  const sc=autopilotCursor(st2,slider.time+500);
  const ball=sliderBallAt(slider,slider.time+500);
  assert.deepEqual(sc,{x:ball.x,y:ball.y},
    'AP follows the charted ball');
  // index draws circles, sliders and follow points at the repel offset
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('repelOffset(o,cursor)'));
  assert.ok(html.includes('repelOffset(a,cursor)'));
});

test('magnetised: objects are pulled to the cursor, drawn position is judged, excludes autoplay and repel, 1.00x',()=>{
  const base={hp:5,cs:5,od:5,ar:5,sliderMultiplier:1.4,sliderTickRate:1};
  const mg=applyMods(base,['MG']);
  assert.equal(mg.magnetised,true);assert.equal(MODS.MG.name,'Magnetised');
  assert.equal(mg.scoreMultiplier,1,'MG is 1.00x here');
  assert.equal(applyMods(base,[]).magnetised,false);
  assert.ok(Math.abs(applyMods(base,['HD','MG']).scoreMultiplier-1.06)<1e-9);
  const noAt=applyMods(base,['AT','MG']);
  assert.equal(noAt.magnetised,true);assert.equal(noAt.autoplay,false,'MG wins over AT');
  const noRp=applyMods(base,['RP','MG']);
  assert.equal(noRp.magnetised,true);assert.equal(noRp.repel,false,'MG wins over RP');
  assert.equal(noRp.mods.includes('RP'),false);
  // pure helper: no cursor, far cursor, dead centre and spinner never move
  const o={kind:'circle',x:200,y:192};
  assert.deepEqual(magnetisedOffset(o,null),{x:0,y:0});
  assert.deepEqual(magnetisedOffset(o,{x:NaN,y:192}),{x:0,y:0});
  assert.deepEqual(magnetisedOffset(o,{x:200,y:192}),{x:0,y:0},'dead centre pulls nothing');
  assert.deepEqual(magnetisedOffset(o,{x:200-MAGNETISED_RADIUS,y:192}),{x:0,y:0});
  assert.deepEqual(magnetisedOffset(o,{x:-200,y:192}),{x:0,y:0});
  assert.deepEqual(magnetisedOffset({kind:'spinner',x:256,y:192},{x:300,y:192}),
    {x:0,y:0},'spinner stays centred');
  // halfway into the radius pulls half as hard, directly toward
  assert.deepEqual(magnetisedOffset(o,{x:290,y:192}),{x:12,y:0});
  assert.deepEqual(magnetisedOffset(o,{x:200,y:102}),{x:0,y:-12});
  const diag=magnetisedOffset(o,{x:200+54,y:192+72}); // d=90, toward is (0.6,0.8)
  assert.ok(Math.abs(diag.x-7.2)<1e-9&&Math.abs(diag.y-9.6)<1e-9);
  // pull is capped at d: 10 px away the centre lands on the cursor, never past
  assert.deepEqual(magnetisedOffset(o,{x:210,y:192}),{x:10,y:0});
  assert.deepEqual(magnetisedPos(o,{x:290,y:192},false),{x:200,y:192});
  assert.deepEqual(magnetisedPos(o,{x:290,y:192}),{x:212,y:192});
  // judged centre is the pulled centre: a tap 50 px off centre on
  // the builtin map (CS4, 36.48 px radius) misses nomod but pulls
  // the centre about 17 px toward the tap and lands
  const st=createRhythmState(builtinMap(),{mods:['MG']});
  const first=st.objects[0];
  assert.equal(rhythmTap(st,first.time,first.x+50,first.y),'300');
  const stn=createRhythmState(builtinMap(),{});
  const fn=stn.objects[0];
  assert.equal(rhythmTap(stn,fn.time,fn.x+50,fn.y),'','nomod same tap misses');
  // autopilot aims at the charted centre, where the pull is zero
  const st2=createRhythmState(builtinMap(),{mods:['AP','MG']});
  const f2=st2.objects[0],aim=autopilotCursor(st2,f2.time);
  assert.deepEqual(aim,{x:f2.x,y:f2.y},'AP aims at the charted centre');
  assert.equal(rhythmTap(st2,f2.time,0,0),'300','AP+MG click lands');
  const slider=st2.objects.find(q=>q.kind==='slider');
  slider.state='sliding';
  const sc=autopilotCursor(st2,slider.time+500);
  const ball=sliderBallAt(slider,slider.time+500);
  assert.deepEqual(sc,{x:ball.x,y:ball.y},'AP follows the charted ball');
  // index draws circles, sliders and follow points at the magnetised offset
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('magnetisedOffset(o,cursor)'));
  assert.ok(html.includes('magnetisedOffset(a,cursor)'));
});

test('cinema: autoplay film, HUD hidden, 0.00x, excludes AT RX AP SO WG RP MG',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const cn=applyMods(base,['CN']);
  assert.equal(cn.cinema,true);assert.equal(MODS.CN.name,'Cinema');
  assert.equal(cn.autoplay,true,'CN drives the play like AT');
  assert.equal(cn.scoreMultiplier,0,'CN is 0.00x unranked');
  assert.equal(applyMods(base,['HD','DT','CN']).scoreMultiplier,0);
  assert.equal(applyMods(base,[]).cinema,false);
  assert.equal(applyMods(base,['AT']).cinema,false,'AT keeps its HUD');
  const all=applyMods(base,['CN','AT','RX','AP','SO','WG','RP','MG']);
  assert.deepEqual(all.mods,['CN'],'CN wins over assist/motion mods');
  // the film plays itself perfectly with no input, score stays 0
  const st=createRhythmState(practiceMap(),{mods:['CN','NF']});
  assert.equal(rhythmTap(st,st.objects[0].time,0,0),'','manual tap ignored');
  for(let t=0;t<=15000;t+=250)rhythmUpdate(st,t);
  assert.equal(st.finished,true);
  assert.equal(st.counts.nMiss,0);assert.equal(st.score,0);
  assert.ok(st.counts.n300>=st.objects.length,'all max: '+JSON.stringify(st.counts));
  // index hides the HUD only under CN
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('id="hud"'));
  assert.ok(html.includes("$('hud').classList.toggle('hidden',!!diff.cinema)"));
  assert.ok(html.includes("band.side==='bottom'&&!(mode==='standard'?state?.difficulty?.cinema:custom?.diff?.cinema)"),'canvas combo band hidden too');
});

test('synesthesia: objects coloured by beat snap, 1.00x, stacks with all',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const sy=applyMods(base,['SY']);
  assert.equal(sy.synesthesia,true);assert.equal(MODS.SY.name,'Synesthesia');
  assert.equal(sy.scoreMultiplier,1);
  assert.equal(applyMods(base,['HD','DT','SY']).scoreMultiplier,1.12*1.06);
  assert.equal(applyMods(base,[]).synesthesia,false);
  const timing=[{time:0,beatLength:500,uninherited:true}];
  assert.equal(synesthesiaColor(0,timing),SYNESTHESIA_COLORS[1],'1/1 white');
  assert.equal(synesthesiaColor(500,timing),SYNESTHESIA_COLORS[1]);
  assert.equal(synesthesiaColor(250,timing),SYNESTHESIA_COLORS[2],'1/2 red, not blue');
  assert.equal(synesthesiaColor(500/3,timing),SYNESTHESIA_COLORS[3],'1/3 purple');
  assert.equal(synesthesiaColor(125,timing),SYNESTHESIA_COLORS[4],'1/4 blue');
  assert.equal(synesthesiaColor(500/6,timing),SYNESTHESIA_COLORS[6],'1/6 pink');
  assert.equal(synesthesiaColor(62.5,timing),SYNESTHESIA_COLORS[8],'1/8 yellow');
  assert.equal(synesthesiaColor(500/12,timing),SYNESTHESIA_COLORS[12],'1/12 teal');
  assert.equal(synesthesiaColor(31.25,timing),SYNESTHESIA_COLORS[16],'1/16 grey');
  assert.equal(synesthesiaColor(100,timing),'#555555','off-snap dark grey');
  assert.equal(synesthesiaColor(1000,[{time:1000,beatLength:400,uninherited:true}]),SYNESTHESIA_COLORS[1],'phase from timing point');
  assert.equal(synesthesiaColor(1200,[{time:1000,beatLength:400,uninherited:true}]),SYNESTHESIA_COLORS[2]);
  // state recolours every object, overriding skin colours; nomod keeps combo colours
  const st=createRhythmState(practiceMap(),{mods:['SY'],skinColors:['#123456']});
  for(const o of st.objects)assert.equal(o.color,synesthesiaColor(o.time,st.map.timing));
  const plain=createRhythmState(practiceMap(),{});
  assert.notDeepEqual(plain.objects.map(o=>o.color),st.objects.map(o=>o.color));
});

test('blinds: shutters leave a band on the cursor, 1.12x, excludes FL',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const bl=applyMods(base,['BL']);
  assert.equal(bl.blinds,true);assert.equal(MODS.BL.name,'Blinds');
  assert.equal(bl.scoreMultiplier,1.12);
  assert.equal(applyMods(base,[]).blinds,false);
  assert.equal(applyMods(base,['BL','FL']).flashlight,false,'BL wins over FL');
  assert.equal(applyMods(base,['BL','HD','DT']).scoreMultiplier,1.12*1.06*1.12);
  assert.equal(blindsHalfHeight(0),120);
  assert.equal(blindsHalfHeight(99),120);
  assert.equal(blindsHalfHeight(100),90);
  assert.equal(blindsHalfHeight(199),90);
  assert.equal(blindsHalfHeight(200),60);
  assert.equal(blindsHalfHeight(999),60);
  assert.equal(blindsHalfHeight(0,true),192,'break opens fully');
  assert.equal(blindsHalfHeight(500,true),192);
  assert.equal(blindsHalfHeight(NaN),120);
  // live readout in every mode: name plus current half-height
  assert.equal(blindsReadout(0),'BLINDS 120');
  assert.equal(blindsReadout(100),'BLINDS 90');
  assert.equal(blindsReadout(200),'BLINDS 60');
  assert.equal(blindsReadout(0,true),'BLINDS 192');
  // index draws the shutters under BL in every mode, focus per mode
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('if(flDiff.blinds)'));
  assert.ok(html.includes("mode==='catch'?340"));
  assert.ok(html.includes(":mode==='taiko'?195:330"));
  assert.ok(html.includes('blindsHalfHeight(comboBl,inBreakBl)'));
  assert.ok(html.includes('blText=blindsReadout(comboBl,inBreakBl)'));
  assert.ok(html.includes('||flDiff.blinds||flDiff.flashlight'));
  assert.ok(html.includes(':blText?blText:flText'),
    'BLINDS readout sits above FLASHLIGHT, below DA/HD/BM/AS/WU/WD');
});

test('spin in: circles spin and scale in, no approach, 1.00x, excludes HD TC GR DF DP',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const si=applyMods(base,['SI']);
  assert.equal(si.spinIn,true);assert.equal(MODS.SI.name,'Spin In');
  assert.equal(si.scoreMultiplier,1);
  assert.equal(applyMods(base,[]).spinIn,false);
  for(const m of ['HD','TC','GR','DF','DP'])
    assert.equal(applyMods(base,['SI',m]).mods.includes(m),false,'SI wins over '+m);
  assert.equal(applyMods(base,['SI','DT','FL']).scoreMultiplier,1.12*1.12);
  const at=spinInState(0,1000,1000);
  assert.ok(Math.abs(at.scale-SPIN_IN_START_SCALE)<1e-9);assert.equal(at.angle,-2*Math.PI);
  const mid=spinInState(500,1000,1000);
  assert.ok(Math.abs(mid.scale-.65)<1e-9);assert.ok(Math.abs(mid.angle+Math.PI)<1e-9);
  const hit=spinInState(1000,1000,1000);
  assert.equal(hit.scale,1);assert.ok(hit.angle===0);
  assert.deepEqual(spinInState(1500,1000,1000),hit,'after hit stays nomod');
  assert.equal(spinInState(NaN,1000,1000).scale,1);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('spinInState(t,o.time,pre)'));
  assert.ok(html.includes('!state.difficulty.spinIn&&!state.difficulty.grow'));
});

test('alternate and single tap police the judged key channel, 1.00x',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const al=applyMods(base,['AL']);
  assert.equal(al.alternate,true);assert.equal(MODS.AL.name,'Alternate');
  assert.equal(al.scoreMultiplier,1);
  const sg=applyMods(base,['SG']);
  assert.equal(sg.singleTap,true);assert.equal(MODS.SG.name,'Single Tap');
  assert.equal(sg.scoreMultiplier,1);
  assert.equal(applyMods(base,[]).alternate,false);
  assert.equal(applyMods(base,[]).singleTap,false);
  // AL wins over SG and RX, AT and CN win over both, AP stacks
  assert.deepEqual(applyMods(base,['AL','SG','RX']).mods,['AL']);
  assert.deepEqual(applyMods(base,['SG','RX']).mods,['SG']);
  assert.equal(applyMods(base,['AL','AT']).alternate,false);
  assert.equal(applyMods(base,['SG','CN']).singleTap,false);
  assert.deepEqual(applyMods(base,['AL','AP']).mods.sort(),['AL','AP']);
  assert.equal(applyMods(base,['AL','DT','HD']).scoreMultiplier,1.12*1.06);
  // AL: same channel twice blocked, blocked press records nothing,
  // the other key still lands in the same window, mouse is a channel
  const st=createRhythmState(builtinMap(),{mods:['AL']});
  const [a,b]=st.objects;
  assert.equal(keyChannelAllowed(st,'k1'),true);
  assert.equal(rhythmTap(st,a.time,a.x,a.y,false,'k1'),'300');
  assert.equal(keyChannelAllowed(st,'k1'),false);
  assert.equal(keyChannelAllowed(st,'k2'),true);
  assert.equal(rhythmTap(st,b.time,b.x,b.y,false,'k1'),'','repeat blocked');
  assert.equal(b.state,'pending','blocked press judges nothing');
  assert.equal(rhythmTap(st,b.time,b.x,b.y,false,'mouse'),'300');
  assert.equal(st.lastKeyChannel,'mouse');
  // null channel (auto, tests) is never blocked nor recorded
  assert.equal(keyChannelAllowed(st,null),true);
  // SG: first judged channel locks the play, others blocked
  const st2=createRhythmState(builtinMap(),{mods:['SG']});
  const [c,d]=st2.objects;
  assert.equal(rhythmTap(st2,c.time,c.x,c.y,false,'k2'),'300');
  assert.equal(st2.singleTapChannel,'k2');
  assert.equal(rhythmTap(st2,d.time,d.x,d.y,false,'k1'),'','locked out');
  assert.equal(rhythmTap(st2,d.time,d.x,d.y,false,'mouse'),'','mouse locked out');
  assert.equal(rhythmTap(st2,d.time,d.x,d.y,false,'k2'),'300');
  // index passes real channels and draws the indicator
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes("rhythmTap(state,now(),tapAt.x,tapAt.y,false,'mouse')"));
  assert.ok(html.includes("heldKey=e.code===settings.key1?'k1':'k2'"));
  assert.ok(html.includes('state.difficulty.alternate||state.difficulty.singleTap'));
});

test('invert mod: 1.00x mania flag, excludes HO, index wires holds',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const inv=applyMods(base,['IN']);
  assert.equal(inv.invert,true);assert.equal(MODS.IN.name,'Invert');
  assert.equal(inv.scoreMultiplier,1,'IN is 1.00x');
  assert.equal(applyMods(base,[]).invert,false);
  const both=applyMods(base,['IN','HO']);
  assert.equal(both.invert,true);assert.equal(both.holdOff,false,'IN wins over HO');
  assert.equal(both.scoreMultiplier,1);
  const stack=applyMods(base,['IN','RD','MR','DT','FI']);
  assert.deepEqual(stack.mods,['IN','RD','MR','DT','FI']);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('diff.holdOff,diff.invert'));
});

test('no release mod: 0.90x mania flag, excludes HO and IN, index wires it',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const nr=applyMods(base,['NR']);
  assert.equal(nr.noRelease,true);assert.equal(MODS.NR.name,'No Release');
  assert.equal(nr.scoreMultiplier,.9,'NR is 0.90x');
  assert.equal(applyMods(base,[]).noRelease,false);
  const both=applyMods(base,['NR','HO','IN']);
  assert.equal(both.noRelease,true);
  assert.equal(both.holdOff,false,'NR wins over HO');
  assert.equal(both.invert,false,'NR wins over IN');
  assert.equal(both.scoreMultiplier,.9);
  const stack=applyMods(base,['NR','RD','MR','DT','FI']);
  assert.deepEqual(stack.mods,['NR','RD','MR','DT','FI']);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('diff.invert,diff.noRelease'));
});

test('cover mod: 1.00x mania cover top 40 percent, excludes FI HD FL',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const co=applyMods(base,['CO']);
  assert.equal(co.cover,true);assert.equal(MODS.CO.name,'Cover');
  assert.equal(co.scoreMultiplier,1,'CO is 1.00x');
  assert.equal(applyMods(base,[]).cover,false);
  const both=applyMods(base,['CO','FI','HD','FL']);
  assert.equal(both.cover,true);
  assert.equal(both.fadeIn,false,'CO wins over FI');
  assert.equal(both.hidden,false,'CO wins over HD');
  assert.equal(both.flashlight,false,'CO wins over FL');
  assert.equal(both.scoreMultiplier,1);
  const stack=applyMods(base,['CO','RD','MR','DT','TC']);
  assert.deepEqual(stack.mods,['CO','RD','MR','DT','TC']);
  // fixed coverage: top 40 percent of the fall area above the line
  assert.equal(COVER_FRACTION,.4);
  assert.equal(coverHeight(330),132);
  assert.equal(coverHeight(0),0);
  assert.equal(coverHeight(NaN),0);
  assert.deepEqual(coverRect(46,420,330),{x:46,y:0,width:420,height:132});
  assert.deepEqual(coverRect(46,0,330),{x:46,y:0,width:0,height:132});
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('coverRect(left,laneW*keys,lineY)'));
  assert.ok(html.includes('custom.diff.cover'));
});

test('mania key mods force column count at 1.00x, highest wins',()=>{
  const base={hp:5,cs:4,od:5,ar:5};
  assert.equal(applyMods(base,[]).maniaKeys,0,'no key mod: settings decide');
  assert.equal(applyMods(base,['4K']).maniaKeys,4);
  assert.equal(applyMods(base,['7K']).maniaKeys,7);
  const both=applyMods(base,['4K','6K','DT']);
  assert.equal(both.maniaKeys,6,'highest count wins');
  assert.deepEqual(both.mods,['6K','DT']);
  assert.equal(applyMods(base,['5K']).scoreMultiplier,1);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('diff.maniaKeys||settings.maniaKeys'),
    'key mod overrides the settings selector in play');
});

test('approach different shrinks squared at 1.00x, excludes circle removers',()=>{
  assert.equal(approachDifferentScale(0,1000,1000),3,'starts 3x like nomod');
  assert.equal(approachDifferentScale(500,1000,1000),1.5,'halfway 1.5x, nomod 2x');
  assert.equal(approachDifferentScale(1000,1000,1000),1,'lands on circle at hit');
  assert.equal(approachDifferentScale(1500,1000,1000),1,'after hit stays 1x');
  assert.equal(approachDifferentScale(NaN,1000,1000),1);
  const base={hp:5,cs:4,od:5,ar:5};
  const ad=applyMods(base,['AD','HD','TC','GR','DF','SI','DT']);
  assert.equal(ad.approachDifferent,true);
  assert.deepEqual(ad.mods,['AD','DT'],'AD wins over HD TC GR DF SI');
  assert.equal(applyMods(base,['AD']).scoreMultiplier,1);
  assert.equal(applyMods(base,[]).approachDifferent,false);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('approachDifferentScale(t,o.time,pre)'),
    'approach circles use the squared curve in play');
});

test('wind up ramps 1.00x to 1.50x, excludes fixed speed mods',()=>{
  assert.equal(WIND_UP_END_RATE,1.5);
  assert.equal(windUpRate(0,20000),1);
  assert.equal(windUpRate(10000,20000),1.25);
  assert.equal(windUpRate(20000,20000),1.5);
  assert.equal(windUpRate(99999,20000),1.5,'holds end rate');
  assert.equal(windUpRate(-500,20000),1,'lead-in untouched');
  assert.equal(windUpRate(NaN,20000),1);
  assert.equal(windUpRate(5000,0),1);
  // Clock warp is the integral of the rate curve: derivative at
  // song time t equals windUpRate(t), and the map ends early.
  assert.equal(windUpSongTime(-900,20000),-900,'countdown 1.00x');
  assert.equal(windUpSongTime(0,20000),0);
  const endReal=2*20000*Math.log(1.5);
  assert.ok(Math.abs(windUpSongTime(endReal,20000)-20000)<1e-6,
    'song ends at 2D ln 1.5 real ms, about 81 percent');
  const mid=windUpSongTime(5000,20000);
  const deriv=(windUpSongTime(5001,20000)-windUpSongTime(4999,20000))/2;
  assert.ok(Math.abs(deriv-windUpRate(mid,20000))<.001);
  const base={hp:5,cs:4,od:5,ar:5};
  const wu=applyMods(base,['WU','DT','NC','HT','DC','HD']);
  assert.equal(wu.windUp,true);
  assert.deepEqual(wu.mods,['WU','HD'],'WU wins over DT NC HT DC');
  assert.equal(wu.speed,1,'no fixed speed under WU');
  assert.equal(applyMods(base,['WU']).scoreMultiplier,1);
  assert.equal(applyMods(base,[]).windUp,false);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('windUpSongTime(real,map.durationMs)'),
    'performance clock warps in play');
  assert.ok(html.includes('audio.playbackRate=rate'),
    'imported audio follows the ramp');
  assert.ok(html.includes('pawAudio.setRate(rate)'),
    'builtin melody follows the ramp');
});

test('wind down ramps 1.00x to 0.50x, excludes fixed speed mods and WU',()=>{
  assert.equal(WIND_DOWN_END_RATE,.5);
  assert.equal(windDownRate(0,20000),1);
  assert.equal(windDownRate(10000,20000),.75);
  assert.equal(windDownRate(20000,20000),.5);
  assert.equal(windDownRate(99999,20000),.5,'holds end rate');
  assert.equal(windDownRate(-500,20000),1,'lead-in untouched');
  assert.equal(windDownRate(NaN,20000),1);
  assert.equal(windDownRate(5000,0),1);
  assert.equal(windDownSongTime(-900,20000),-900,'countdown 1.00x');
  assert.equal(windDownSongTime(0,20000),0);
  const endReal=2*20000*Math.log(2);
  assert.ok(Math.abs(windDownSongTime(endReal,20000)-20000)<1e-6,
    'song ends at 2D ln 2 real ms, about 139 percent');
  const mid=windDownSongTime(5000,20000);
  const deriv=(windDownSongTime(5001,20000)-windDownSongTime(4999,20000))/2;
  assert.ok(Math.abs(deriv-windDownRate(mid,20000))<.001);
  const base={hp:5,cs:4,od:5,ar:5};
  const wd=applyMods(base,['WD','DT','NC','HT','DC','HD']);
  assert.equal(wd.windDown,true);
  assert.deepEqual(wd.mods,['WD','HD'],'WD wins over DT NC HT DC');
  assert.equal(wd.speed,1,'no fixed speed under WD');
  assert.equal(applyMods(base,['WD']).scoreMultiplier,1);
  assert.equal(applyMods(base,[]).windDown,false);
  assert.deepEqual(applyMods(base,['WU','WD']).mods,['WD'],'WD wins over WU');
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('windDownSongTime(real,map.durationMs)'),
    'performance clock warps in play');
  assert.ok(html.includes("'WIND DOWN '"),'live readout in play');
});

test('adaptive speed rate follows accuracy, clock integrates it',()=>{
  assert.equal(ADAPTIVE_MIN_RATE,.5);assert.equal(ADAPTIVE_MAX_RATE,1.5);
  assert.equal(adaptiveSpeedRate(100,0),1,'before first judgement');
  assert.equal(adaptiveSpeedRate(0,5),.5);
  assert.equal(adaptiveSpeedRate(50,5),1);
  assert.equal(adaptiveSpeedRate(100,5),1.5);
  assert.equal(adaptiveSpeedRate(75,5),1.25);
  assert.equal(adaptiveSpeedRate(999,5),1.5,'clamped');
  assert.equal(adaptiveSpeedRate(NaN,5),1);
  const tr=createAdaptiveSpeed();
  assert.equal(adaptiveSpeedUpdate(tr,-900,100,0),-900,'countdown 1.00x');
  assert.equal(adaptiveSpeedUpdate(tr,1000,100,0),1000,'no judgements yet');
  assert.equal(adaptiveSpeedUpdate(tr,2000,100,10),2500,'1.50x at 100%');
  assert.equal(tr.rate,1.5);
  assert.equal(adaptiveSpeedUpdate(tr,3000,0,20),3000,'0.50x at 0%');
  assert.equal(adaptiveSpeedUpdate(tr,2500,0,20),3000,'never rewinds');
  const base={hp:5,cs:4,od:5,ar:5};
  const as=applyMods(base,['AS','DT','NC','HT','DC','WU','WD','AT','CN','HD']);
  assert.equal(as.adaptiveSpeed,true);
  assert.deepEqual(as.mods,['AS','HD'],'AS wins over speed and autoplay mods');
  assert.equal(as.speed,1);assert.equal(as.autoplay,false);
  assert.equal(applyMods(base,['AS']).scoreMultiplier,1);
  assert.equal(applyMods(base,[]).adaptiveSpeed,false);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('adaptiveSpeedUpdate(adaptive,real'),
    'performance clock integrates adaptive rate');
  assert.ok(html.includes("'ADAPTIVE '"),'live readout in play');
});

test('bloom grows with combo to 3x in every mode, excludes flashlight',()=>{
  assert.equal(BLOOM_MAX_SCALE,3);
  assert.equal(bloomScale(0),1);assert.equal(bloomScale(50),2);
  assert.equal(bloomScale(100),3);assert.equal(bloomScale(999),3,'capped');
  assert.equal(bloomScale(-5),1);assert.equal(bloomScale(NaN),1);
  const base={hp:5,cs:4,od:5,ar:5};
  const bm=applyMods(base,['BM','FL','HD']);
  assert.equal(bm.bloom,true);assert.equal(bm.flashlight,false);
  assert.deepEqual(bm.mods,['BM','HD'],'BM wins over FL');
  assert.equal(applyMods(base,['BM']).scoreMultiplier,1);
  assert.equal(applyMods(base,[]).bloom,false);
  // live readout in every mode: name plus current scale
  assert.equal(bloomReadout(0),'BLOOM 1.00x');
  assert.equal(bloomReadout(50),'BLOOM 2.00x');
  assert.equal(bloomReadout(100),'BLOOM 3.00x');
  assert.equal(bloomReadout(999),'BLOOM 3.00x','capped');
  assert.equal(bloomReadout(NaN),'BLOOM 1.00x');
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('bloomScale(state.combo)'),'cursor scales in play');
  assert.ok(html.includes('arc(90,195,42*bs,0,7)'),
    'taiko hit point blooms after the beats');
  assert.ok(html.includes('ellipse(custom.catcherX,plateY+14,w/2*cbs,14*cbs,0,0,7)'),
    'catch drawn catcher blooms, judged width untouched');
  assert.ok(html.includes('arc(left+i*laneW+laneW/2,lineY,laneW/2*bs,0,7)'),
    'mania receptors bloom on the judgement line');
  assert.equal((html.match(/bloomScale\(custom\.combo\)/g)||[]).length,3,
    'taiko, catch and mania all read the custom combo');
  assert.ok(html.includes("||(mode==='standard'?state.difficulty:custom.diff).bloom"),
    'readout block opens for bloom in every mode');
  assert.ok(html.includes("bloomReadout(mode==='standard'?state.combo:custom.combo)"),
    'readout uses the playing mode combo');
  const skin=fs.readFileSync(new URL('../skin.js',import.meta.url),'utf8');
  assert.ok(skin.includes('pressed=false,scale=1'),'drawCursor takes scale');
});

test('touch device system mod awarded by touch, excludes at cn ap bm',()=>{
  const base={hp:5,cs:4,od:5,ar:5};
  const td=applyMods(base,['TD','AT','CN','AP','BM','HD']);
  assert.equal(td.touchDevice,true);
  assert.deepEqual(td.mods,['TD','HD'],'TD wins over AT CN AP BM');
  assert.equal(td.autoplay,false);assert.equal(td.autopilot,false);
  assert.equal(td.cinema,false);assert.equal(td.bloom,false);
  assert.equal(applyMods(base,['TD']).scoreMultiplier,1);
  assert.equal(applyMods(base,[]).touchDevice,false);
  assert.equal(MODS.TD.name,'Touch Device');assert.equal(MODS.TD.score,1);
  assert.deepEqual(TOUCH_DEVICE_EXCLUDES,['AT','CN','AP','BM']);
  // the live award: touch adds TD once, mouse pen and keys never do
  assert.deepEqual(withTouchDevice([],'touch'),['TD']);
  assert.deepEqual(withTouchDevice(['NF','HD'],'touch'),['NF','HD','TD']);
  assert.deepEqual(withTouchDevice(['TD'],'touch'),['TD'],'once only');
  assert.deepEqual(withTouchDevice([],'mouse'),[],'mouse never awards');
  assert.deepEqual(withTouchDevice([],'pen'),[],'pen never awards');
  assert.deepEqual(withTouchDevice(['NF'],undefined),['NF'],'keys never');
  for(const m of['AT','CN','AP','BM'])
    assert.deepEqual(withTouchDevice([m],'touch'),[m],
      'touch never awards TD over '+m);
  const before=['NF'];
  assert.deepEqual(withTouchDevice(before,'touch'),['NF','TD']);
  assert.deepEqual(before,['NF'],'input array untouched');
  assert.equal(touchDeviceReadout(),'TOUCH DEVICE');
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('awardTouchDevice(e.pointerType)'),
    'canvas pointerdown awards by pointer type');
  assert.ok(html.includes('withTouchDevice(activeMods,pointerType)'),
    'award goes through the tested helper');
  assert.ok(html.includes("d.touchDevice=true"),
    'both mode diffs flip so the readout opens mid-play');
  assert.ok(html.includes('hudModsLabel(activeMods)'),
    'HUD label re-renders with TD');
  assert.ok(html.includes("||(mode==='standard'?state.difficulty:custom.diff).touchDevice"),
    'readout block opens for TD in every mode');
  assert.ok(html.includes('diff2.touchDevice?touchDeviceReadout()'),
    'TOUCH DEVICE readout in play');
  const ui=fs.readFileSync(new URL('../ui.js',import.meta.url),'utf8');
  assert.ok(ui.includes("{id:'TD',label:'Touch Device'}"),
    'hand-pickable in song select');
});

test('difficulty adjust overrides ar od cs hp, excludes hr ez',()=>{
  const base={hp:5,cs:4,od:5,ar:5};
  const da=applyMods(base,['DA','HR','EZ'],{ar:9.5,od:8,cs:3,hp:2});
  assert.equal(da.difficultyAdjust,true);
  assert.deepEqual([da.ar,da.od,da.cs,da.hp],[9.5,8,3,2]);
  assert.deepEqual(da.mods,['DA'],'DA wins over HR and EZ');
  assert.equal(da.scoreMultiplier,1);
  const clamp=applyMods(base,['DA'],{ar:99,od:-1,cs:NaN});
  assert.deepEqual([clamp.ar,clamp.od,clamp.cs,clamp.hp],[10,0,4,5],
    'clamped 0-10, broken or missing keeps map value');
  assert.equal(applyMods(base,[],{ar:9}).ar,5,'no DA, no override');
  assert.equal(applyMods(base,[]).difficultyAdjust,false);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes("difficultyAdjust:daAdjust"),'play uses sliders');
  assert.ok(html.includes("'DA AR'"),'live readout in play');
  assert.ok(html.includes("r.type='range'"),'sliders in song select');
  const ui=fs.readFileSync(new URL('../ui.js',import.meta.url),'utf8');
  assert.ok(ui.includes("{id:'DA',label:'Difficulty Adjust'}"));
});

test('hidden fades mania taiko catch objects out before the hit',()=>{
  assert.equal(hiddenAlpha(1000,1000),1,'opaque when it appears');
  assert.equal(hiddenAlpha(700,1000),.5,'half faded mid window');
  assert.equal(hiddenAlpha(400,1000),0,'invisible at 40 percent left');
  assert.equal(hiddenAlpha(0,1000),0,'invisible at the hit moment');
  assert.equal(hiddenAlpha(-200,1000),0,'stays invisible past it');
  assert.equal(hiddenAlpha(500,0),1,'broken window never hides');
  assert.equal(hiddenAlpha(NaN,1000),1);
  const base={hp:5,cs:4,od:5,ar:5};
  assert.equal(applyMods(base,['HD']).hidden,true);
  assert.equal(applyMods(base,['HD']).scoreMultiplier,1.06);
  assert.equal(applyMods(base,['HD','FI']).hidden,false,'FI wins');
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('hiddenAlpha(n.time-t,1286)'),'taiko fades');
  assert.ok(html.includes('hiddenAlpha(n.time-t,pre)'),'catch fades');
  assert.ok(html.includes('hiddenAlpha((lineY-yy)/lineY*fallMs,fallMs)'),
    'mania fades');
  assert.ok(html.includes("'HIDDEN'"),'live readout in play');
});

test('fade in fades standard taiko catch objects in before the hit',()=>{
  assert.equal(fadeInWindowAlpha(1000,1000),0,'invisible when it appears');
  assert.equal(fadeInWindowAlpha(650,1000),0,'invisible top 35 percent');
  assert.ok(Math.abs(fadeInWindowAlpha(325,1000)-.5)<1e-9,'half faded');
  assert.equal(fadeInWindowAlpha(0,1000),1,'opaque at the hit moment');
  assert.equal(fadeInWindowAlpha(-200,1000),1,'stays opaque past it');
  assert.equal(fadeInWindowAlpha(500,0),1,'broken window never hides');
  assert.equal(fadeInWindowAlpha(NaN,1000),1);
  const base={hp:5,cs:4,od:5,ar:5};
  assert.equal(applyMods(base,['FI']).fadeIn,true);
  assert.equal(applyMods(base,['FI']).scoreMultiplier,1);
  assert.equal(applyMods(base,['FI','HD']).hidden,false,'FI wins');
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('fadeInWindowAlpha(n.time-t,1286)'),'taiko fades in');
  assert.ok(html.includes('fadeInWindowAlpha(n.time-t,pre)'),'catch fades in');
  assert.ok(html.includes('fadeInWindowAlpha(o.time-t,pre)'),'standard fades in');
  assert.ok(html.includes("'FADE IN'"),'live readout in play');
});

test('rotten fruits inverts catch judgement at 0.10x, excludes at cn',()=>{
  const base={hp:5,cs:4,od:5,ar:5};
  const rf=applyMods(base,['RF']);
  assert.equal(rf.rottenFruits,true);
  assert.equal(rf.scoreMultiplier,.1);
  assert.equal(MODS.RF.name,'Rotten Fruits');
  assert.equal(applyMods(base,[]).rottenFruits,false);
  assert.ok(Math.abs(applyMods(base,['RF','HD']).scoreMultiplier-.106)<1e-9,
    'stacks with visual mods');
  assert.deepEqual(applyMods(base,['RF','AT','CN']).mods,['RF'],
    'RF wins over AT and CN in applyMods');
  assert.equal(rottenFruitsReadout(),'ROTTEN FRUITS');
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('catchJudge(n,caught,rotten)'),
    'catch loop judges through the inverted helper');
  assert.ok(html.includes("const judgedHit=n.kind==='banana'?caught:rotten?!caught:caught"),
    'dodge is the judged hit, banana unchanged');
  assert.ok(html.includes('if(n.hyper&&judgedHit)'),
    'dodged hyperfruit still grants hyperdash');
  assert.ok(html.includes("'#8a6d3b'"),'off-brown fruit tint');
  assert.ok(html.includes("||(mode==='catch'&&custom.diff.rottenFruits)"),
    'readout block opens for RF in catch');
  assert.ok(html.includes("diff2.rottenFruits&&mode==='catch'?rottenFruitsReadout()"),
    'ROTTEN FRUITS readout in play');
  const ui=fs.readFileSync(new URL('../ui.js',import.meta.url),'utf8');
  assert.ok(ui.includes("{id:'RF',label:'Rotten Fruits'}"),
    'hand-pickable in song select');
});

test('classic note lock, head combo only, 1.00x, excludes st',()=>{
  const base={hp:5,cs:4,od:5,ar:5};
  const cl=applyMods(base,['CL']);
  assert.equal(cl.classic,true);assert.equal(cl.scoreMultiplier,1);
  assert.equal(MODS.CL.name,'Classic');
  assert.equal(applyMods(base,[]).classic,false);
  assert.deepEqual(applyMods(base,['CL','ST']).mods,['CL'],
    'CL wins over ST in applyMods');
  assert.equal(classicReadout(),'CLASSIC');
  // a circle timed inside the practice slider span (6250-7750)
  const mk=mods=>{const map=practiceMap();
    const circle=map.objects.find(o=>o.kind==='circle'&&o.time>8000);
    circle.time=7000;circle.endTime=7000;
    const st=createRhythmState(map,{mods});
    rhythmUpdate(st,6050); // earlier circles miss out
    st.combo=0;st.maxCombo=0;st.judge='';
    st.counts={n300:0,n100:0,n50:0,nMiss:0};
    return{st,slider:st.objects.find(o=>o.kind==='slider'),
      circle:st.objects.find(o=>o.time===7000)}};
  // nomod: the next circle can be hit while the slider still slides,
  // and the head shows its timing judgement
  {const{st,slider,circle}=mk(['NF']);
   assert.equal(rhythmTap(st,slider.time,slider.x,slider.y),'300');
   assert.equal(st.judge,'300','nomod head burst shows');
   assert.equal(rhythmTap(st,7000,circle.x,circle.y),'300',
     'nomod hits mid-slider');
   assert.equal(circle.state,'done')}
  // classic: head late inside MEH still earns combo, no judgement
  // burst and no accuracy count, and the mid-slider circle is locked
  {const{st,slider,circle}=mk(['CL','NF']);
   rhythmTap(st,slider.time+150,slider.x,slider.y);
   assert.equal(slider.headHit,true,'MEH window is enough, classic');
   assert.equal(st.combo,1,'head combo only');
   assert.equal(st.judge,'','no head judgement burst under CL');
   assert.deepEqual(st.counts,{n300:0,n100:0,n50:0,nMiss:0},
     'head accuracy never counts under CL');
   const combo=st.combo;
   assert.equal(rhythmTap(st,7000,circle.x,circle.y),'',
     'note lock ignores the tap whole');
   assert.equal(circle.state,'pending');assert.equal(st.combo,combo);
   // after the slider resolves the lock lifts; the circle window
   // has passed by then, so it misses in update like stable
   rhythmUpdate(st,slider.endTime+25);
   assert.equal(slider.state,'done');
   assert.equal(circle.state,'done');
   assert.ok(st.counts.nMiss>=1,'locked circle misses after unlock')}
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes("||(mode==='standard'?state.difficulty:custom.diff).classic"),
    'readout block opens for CL');
  assert.ok(html.includes('diff2.classic?classicReadout()'),
    'CLASSIC readout in play');
  const ui=fs.readFileSync(new URL('../ui.js',import.meta.url),'utf8');
  assert.ok(ui.includes("{id:'CL',label:'Classic'}"),
    'hand-pickable in song select');
});

test('target practice judges aim rings not timing, 1.00x, excludes',()=>{
  const base={hp:5,cs:4,od:5,ar:5};
  const tp=applyMods(base,['TP']);
  assert.equal(tp.targetPractice,true);assert.equal(tp.scoreMultiplier,1);
  assert.equal(MODS.TP.name,'Target Practice');
  assert.equal(applyMods(base,[]).targetPractice,false);
  for(const m of['SD','DA','RD','AT','CN'])
    assert.deepEqual(applyMods(base,['TP',m]).mods,['TP'],'TP wins over '+m);
  assert.equal(targetPracticeReadout(),'TARGET PRACTICE');
  assert.equal(targetPracticeJudge(0,30).label,'300');
  assert.equal(targetPracticeJudge(10,30).label,'300','inner third edge');
  assert.equal(targetPracticeJudge(15,30).label,'100');
  assert.equal(targetPracticeJudge(20,30).label,'100','middle third edge');
  assert.equal(targetPracticeJudge(29,30).label,'50');
  assert.equal(targetPracticeJudge(31,30).label,'MISS');
  // late inside MEH but dead centre: nomod 50, TP 300; on time but
  // outer ring: nomod 300, TP 50
  const mk=mods=>{const st=createRhythmState(practiceMap(),{mods});
    const c=st.objects.find(o=>o.kind==='circle');return{st,c}};
  {const{st,c}=mk(['NF']);
   assert.equal(rhythmTap(st,c.time+140,c.x,c.y),'50','nomod timing')}
  {const{st,c}=mk(['TP','NF']);
   assert.equal(rhythmTap(st,c.time+140,c.x,c.y),'300','TP centre late')}
  {const{st,c}=mk(['TP','NF']);const r=circleRadius(st.difficulty.cs);
   assert.equal(rhythmTap(st,c.time,c.x+r*.9,c.y),'50','TP outer ring')}
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('diff2.targetPractice?targetPracticeReadout()'),
    'TARGET PRACTICE readout in play');
  assert.ok(html.includes('state.difficulty.targetPractice'),
    'target rings drawn on circles');
  const ui=fs.readFileSync(new URL('../ui.js',import.meta.url),'utf8');
  assert.ok(ui.includes("{id:'TP',label:'Target Practice'}"),
    'hand-pickable in song select');
});

test('floating fruits bob shifts catch judgement, 1.00x, no excludes',()=>{
  const base={hp:5,cs:4,od:5,ar:5};
  const ff=applyMods(base,['FF']);
  assert.equal(ff.floatingFruits,true);assert.equal(ff.scoreMultiplier,1);
  assert.equal(MODS.FF.name,'Floating Fruits');
  assert.equal(applyMods(base,[]).floatingFruits,false);
  for(const m of['RF','AT','CN','HD','DT'])
    assert.ok(applyMods(base,['FF',m]).mods.includes('FF'),'FF stacks '+m);
  assert.equal(floatingFruitsReadout(),'FLOATING FRUITS');
  // bob is bounded, crosses zero and alternates sign over a period
  let max=0,min=0;
  for(let t=0;t<3000;t+=10){const o=floatingFruitsOffset(t,128);
    max=Math.max(max,o);min=Math.min(min,o)}
  assert.ok(max<=FLOATING_FRUITS_AMPLITUDE&&max>20,'bob up '+max);
  assert.ok(min>=-FLOATING_FRUITS_AMPLITUDE&&min<-20,'bob down '+min);
  assert.notEqual(Math.sign(floatingFruitsOffset(0,0)),
    Math.sign(floatingFruitsOffset(400,0)),'sign alternates');
  // neighbouring x bob out of phase
  assert.notEqual(floatingFruitsOffset(1000,0).toFixed(3),
    floatingFruitsOffset(1000,256).toFixed(3));
  // floated centre still falls monotonically: fall speed beats bob
  const pre=1200,plate=340;let prev=-1e9;
  for(let t=0;t<=pre;t+=5){
    const y=plate-(pre-t)/pre*plate+floatingFruitsOffset(t,200);
    assert.ok(y>prev,'monotonic at '+t);prev=y}
  // shift: bob above plate (negative offset) judges late, dip early
  assert.ok(floatingFruitsShiftMs(1000,0,pre)>0,'held above, late');
  assert.ok(floatingFruitsShiftMs(0,0,pre)===0,'zero bob, on time');
  assert.ok(Math.abs(floatingFruitsShiftMs(346,0,pre))
    <=FLOATING_FRUITS_AMPLITUDE*pre/plate+1,'shift bounded');
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('diff2.floatingFruits?floatingFruitsReadout()'),
    'FLOATING FRUITS readout in play');
  assert.ok(html.includes('floatingFruitsShiftMs(t,n.x,ffPre)'),
    'catch judgement uses floated position');
  assert.ok(html.includes('floatingFruitsOffset(t,n.x)'),
    'fruit drawn at floated position');
  const ui=fs.readFileSync(new URL('../ui.js',import.meta.url),'utf8');
  assert.ok(ui.includes("{id:'FF',label:'Floating Fruits'}"),
    'hand-pickable in song select');
});

test('moving fast dashes by default, dash held walks, 1.00x, excludes',()=>{
  const base={hp:5,cs:4,od:5,ar:5};
  const mf=applyMods(base,['MF']);
  assert.equal(mf.movingFast,true);assert.equal(mf.scoreMultiplier,1);
  assert.equal(MODS.MF.name,'Moving Fast');
  assert.equal(applyMods(base,[]).movingFast,false);
  // nomod: dash only while held; MF inverts both states
  assert.equal(movingFastDash(false,false),false);
  assert.equal(movingFastDash(true,false),true);
  assert.equal(movingFastDash(false,true),true,'dash by default');
  assert.equal(movingFastDash(true,true),false,'held dash slows');
  assert.equal(movingFastReadout(true),'MOVING FAST DASH');
  assert.equal(movingFastReadout(false),'MOVING FAST WALK');
  for(const m of['AT','CN','RX']){
    const both=applyMods(base,['MF',m]);
    assert.ok(both.mods.includes('MF')&&!both.mods.includes(m),'MF wins '+m);
  }
  for(const m of['FF','RF','NF','HD'])
    assert.ok(applyMods(base,['MF',m]).mods.includes('MF'),'MF stacks '+m);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes("movingFastDash(held||custom.keys.has('dash'),custom.diff.movingFast)"),
    'catch speed uses inverted dash');
  assert.ok(html.includes('diff2.movingFast?movingFastReadout('),
    'MOVING FAST readout in play');
  const ui=fs.readFileSync(new URL('../ui.js',import.meta.url),'utf8');
  assert.ok(ui.includes("{id:'MF',label:'Moving Fast'}"),
    'hand-pickable in song select');
  assert.ok(ui.includes("if(['AT','CN','RX'].includes(mod))next.delete('MF')"),
    'toggleMod excludes both ways');
});

test('simplified rhythm 1/6 to 1/4, 0.60x, no excludes',()=>{
  const base={hp:5,cs:4,od:5,ar:5};
  const sr=applyMods(base,['SR']);
  assert.equal(sr.simplifiedRhythm,true);assert.equal(sr.scoreMultiplier,.6);
  assert.equal(MODS.SR.name,'Simplified Rhythm');
  assert.equal(applyMods(base,[]).simplifiedRhythm,false);
  const timing=[{time:0,beatLength:600,uninherited:true}];
  assert.equal(simplifiedRhythmTime(100,timing),150,'1/6 to 1/4');
  assert.equal(simplifiedRhythmTime(500,timing),450,'5/6 to 3/4');
  assert.equal(simplifiedRhythmTime(200,timing),200,'1/3 stays, conversion off');
  assert.equal(simplifiedRhythmTime(400,timing),400,'2/3 stays');
  assert.equal(simplifiedRhythmTime(150,timing),150,'1/4 stays');
  assert.equal(simplifiedRhythmTime(700,timing),750,'next beat 1/6 to 1/4');
  assert.equal(simplifiedRhythmReadout(),'SIMPLIFIED RHYTHM');
  for(const m of['AT','CN','SW','NF','HD'])
    assert.ok(applyMods(base,['SR',m]).mods.includes('SR'),'SR stacks '+m);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('diff.simplifiedRhythm)'),'taiko notes get SR');
  assert.ok(html.includes('diff2.simplifiedRhythm?simplifiedRhythmReadout()'),
    'SIMPLIFIED RHYTHM readout in play');
  const ui=fs.readFileSync(new URL('../ui.js',import.meta.url),'utf8');
  assert.ok(ui.includes("{id:'SR',label:'Simplified Rhythm'}"),
    'hand-pickable in song select');
});

test('constant speed pins mania scroll, SV scrolls nomod, 1.00x',()=>{
  const base={hp:5,cs:4,od:5,ar:5};
  const cs=applyMods(base,['CS']);
  assert.equal(cs.constantSpeed,true);assert.equal(cs.scoreMultiplier,1);
  assert.equal(MODS.CS.name,'Constant Speed');
  assert.equal(applyMods(base,[]).constantSpeed,false);
  // SV 2.0 from 1000, SV 0.5 from 2000, red line resets at 3000
  const timing=[{time:0,beatLength:500,uninherited:true},
    {time:1000,beatLength:-50},{time:2000,beatLength:-200},
    {time:3000,beatLength:500,uninherited:true}];
  assert.equal(maniaScrollMs(0,1000,timing),1000,'SV 1 section');
  assert.equal(maniaScrollMs(1000,2000,timing),2000,'SV 2 scrolls double');
  assert.equal(maniaScrollMs(2000,3000,timing),500,'SV 0.5 scrolls half');
  assert.equal(maniaScrollMs(3000,4000,timing),1000,'red line resets SV');
  assert.equal(maniaScrollMs(500,2500,timing),500+2000+250,'piecewise');
  assert.equal(maniaScrollMs(2500,500,timing),-2750,'signed backwards');
  assert.equal(maniaScrollMs(500,2500,timing,true),2000,'CS ignores SV');
  assert.equal(maniaScrollMs(0,1000,[]),1000,'no timing plain gap');
  assert.equal(constantSpeedReadout(),'CONSTANT SPEED');
  for(const m of['AT','CN','HD','FI','CO'])
    assert.ok(applyMods(base,['CS',m]).mods.includes('CS'),'CS stacks '+m);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('maniaScrollMs(t,n.time,map.timing,custom.diff.constantSpeed)'),
    'mania notes scroll through CS');
  assert.ok(html.includes('diff2.constantSpeed?constantSpeedReadout()'),
    'CONSTANT SPEED readout in play');
  const ui=fs.readFileSync(new URL('../ui.js',import.meta.url),'utf8');
  assert.ok(ui.includes("{id:'CS',label:'Constant Speed'}"),
    'hand-pickable in song select');
});

test('mania key mods 1K to 9K force columns at 1.00x, last wins',()=>{
  const base={hp:5,cs:4,od:5,ar:5};
  for(const k of['1K','2K','3K','8K','9K']){
    assert.equal(MODS[k].score,1,k+' score');
    const d=applyMods(base,[k]);
    assert.equal(d.maniaKeys,+k[0],k+' columns');
    assert.equal(d.scoreMultiplier,1,k+' multiplier');
    assert.deepEqual(d.mods,[k]);
  }
  assert.equal(MODS['1K'].name,'1 Key');
  assert.equal(MODS['9K'].name,'9 Keys');
  assert.equal(applyMods(base,[]).maniaKeys,0,'no key mod, settings decide');
  // Several passed anyway: the last one wins, the rest drop out,
  // in either order, and other mods stay.
  const a=applyMods(base,['1K','9K']);
  assert.equal(a.maniaKeys,9);assert.deepEqual(a.mods,['9K']);
  const b=applyMods(base,['9K','NF','1K']);
  assert.equal(b.maniaKeys,1);assert.deepEqual(b.mods,['NF','1K']);
  assert.equal(b.scoreMultiplier,.5,'NF still applies beside 1K');
  const c=applyMods(base,['2K','3K','8K']);
  assert.equal(c.maniaKeys,8);assert.deepEqual(c.mods,['8K']);
  const ui=fs.readFileSync(new URL('../ui.js',import.meta.url),'utf8');
  for(const k of['1K','2K','3K','8K','9K'])
    assert.ok(ui.includes("{id:'"+k+"'"),k+' hand-pickable in song select');
});

test('no scope: NS 1.00x cursor fades to hidden at 10 combo, excludes BM',()=>{
  const base={hp:5,cs:4,od:6,ar:8,sliderMultiplier:1.4,sliderTickRate:1};
  const ns=applyMods(base,['NS']);
  assert.equal(ns.noScope,true);assert.equal(MODS.NS.name,'No Scope');
  assert.equal(ns.scoreMultiplier,1,'NS is 1.00x');
  assert.equal(applyMods(base,[]).noScope,false);
  // NS is not No Spin any more: spinners still need spinning
  assert.equal(ns.noSpin,false);
  // Bloom incompatible both ways, NS wins in applyMods
  const both=applyMods(base,['NS','BM']);
  assert.equal(both.noScope,true);assert.equal(both.bloom,false);
  assert.equal(applyMods(base,['BM','NS']).bloom,false);
  // fade curve: full at 0, half at 5, hidden at 10 and beyond
  assert.equal(NO_SCOPE_HIDDEN_AT,10);
  assert.equal(noScopeAlpha(0),1);assert.equal(noScopeAlpha(5),.5);
  assert.equal(noScopeAlpha(10),0);assert.equal(noScopeAlpha(99),0);
  assert.equal(noScopeAlpha(-3),1);assert.equal(noScopeAlpha(NaN),1);
  // customisation range 0-50, break restores visibility
  assert.equal(noScopeAlpha(0,0),0,'hidden-at 0 hides at once');
  assert.equal(noScopeAlpha(25,50),.5);
  assert.equal(noScopeAlpha(99,10,true),1,'break restores');
  assert.equal(noScopeReadout(0),'NO SCOPE 100% @10');
  assert.equal(noScopeReadout(5),'NO SCOPE 50% @10');
  assert.equal(noScopeReadout(10),'NO SCOPE 0% @10');
  // wired into the live drawing: standard cursor and catch catcher
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('noScopeAlpha(state.combo'),'cursor fades in play');
  assert.ok(html.includes('noScopeAlpha(custom.combo,custom.diff.noScopeHiddenAt)'),'catcher fades in play');
  assert.ok(html.includes('noScopeReadout('),'live readout drawn');
});

test('mania 10K mod forces ten columns at 1.00x, last key mod wins',()=>{
  const base={hp:5,cs:4,od:5,ar:5};
  assert.equal(MODS['10K'].name,'10 Keys');assert.equal(MODS['10K'].score,1);
  const d=applyMods(base,['10K']);
  assert.equal(d.maniaKeys,10,'10K parses as ten, not 1');
  assert.equal(d.scoreMultiplier,1);assert.deepEqual(d.mods,['10K']);
  const a=applyMods(base,['9K','10K']);
  assert.equal(a.maniaKeys,10);assert.deepEqual(a.mods,['10K']);
  const b=applyMods(base,['10K','NF','4K']);
  assert.equal(b.maniaKeys,4);assert.deepEqual(b.mods,['NF','4K']);
  assert.equal(b.scoreMultiplier,.5,'NF still applies beside key mods');
  const ui=fs.readFileSync(new URL('../ui.js',import.meta.url),'utf8');
  assert.ok(ui.includes("{id:'10K',label:'10 Keys'}"),'hand-pickable in song select');
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('<option value="10">10K</option>'),'settings selector offers 10K');
});

test('dual stages: DS 1.00x readout, convert doubles, native ignored',()=>{
  const base={hp:5,cs:4,od:5,ar:5};
  assert.equal(MODS.DS.name,'Dual Stages');assert.equal(MODS.DS.score,1);
  const d=applyMods(base,['DS']);
  assert.equal(d.dualStages,true);assert.equal(d.scoreMultiplier,1);
  assert.equal(applyMods(base,[]).dualStages,false);
  assert.equal(dualStagesReadout(4),'DUAL STAGES 4K+4K');
  assert.equal(dualStagesReadout(9),'DUAL STAGES 5K+5K');
  assert.equal(dualStagesReadout(0),'DUAL STAGES 4K+4K');
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('diff.dualStages'),'wired into maniaNotes');
  assert.ok(html.includes('dualStagesReadout('),'live readout drawn');
  const ui=fs.readFileSync(new URL('../ui.js',import.meta.url),'utf8');
  assert.ok(ui.includes("{id:'DS',label:'Dual Stages'}"),'song select');
});

test('transform: TR 1.00x rotating entry, ease to centre, exclusions',()=>{
  const base={hp:5,cs:4,od:5,ar:5};
  assert.equal(MODS.TR.name,'Transform');assert.equal(MODS.TR.score,1);
  const d=applyMods(base,['TR','WG','MG','RP','FR','DP']);
  assert.equal(d.transform,true);assert.equal(d.scoreMultiplier,1);
  assert.deepEqual(d.mods,['TR'],'TR wins over WG MG RP FR DP');
  assert.equal(applyMods(base,[]).transform,false);
  // preempt 1200 at AR5: appear offset preempt/6=200 in theta dir,
  // half eased at midpoint, exactly centred at hit time and after
  const o={x:256,y:192,time:2000,kind:'circle',transformTheta:0};
  assert.deepEqual(transformOffset(800,o,1200),{x:200,y:0});
  assert.ok(Math.abs(transformOffset(1400,o,1200).x-100)<1e-9);
  assert.deepEqual(transformOffset(2000,o,1200),{x:0,y:0});
  assert.deepEqual(transformOffset(2600,o,1200),{x:0,y:0});
  const down={...o,transformTheta:Math.PI/2};
  assert.ok(Math.abs(transformOffset(800,down,1200).y-200)<1e-9);
  assert.deepEqual(transformPos(2000,o,1200),{x:256,y:192});
  assert.deepEqual(transformOffset(800,{...o,kind:'spinner'},1200),{x:0,y:0});
  assert.equal(transformReadout(0),'TRANSFORM 0deg');
  assert.equal(transformReadout(Math.PI/2),'TRANSFORM 90deg');
  // theta advances fadeIn/1000 rad per object: AR8 preempt 750,
  // fadeIn 500, so object 2 sits at 1.0 rad
  const st=createRhythmState(builtinMap(),{mods:['TR']});
  assert.equal(st.objects[0].transformTheta,0);
  assert.ok(Math.abs(st.objects[2].transformTheta-1)<1e-9);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('transformOffset(t,o,pre)'),'drawn offset wired');
  assert.ok(html.includes('transformReadout('),'live readout drawn');
  const ui=fs.readFileSync(new URL('../ui.js',import.meta.url),'utf8');
  assert.ok(ui.includes("{id:'TR',label:'Transform'}"),'song select');
});

test('mirror: MR flips Standard objects and sliders, excludes HR',()=>{
  const base={hp:5,cs:4,od:5,ar:5};
  assert.equal(MODS.MR.score,1);
  const d=applyMods(base,['MR','HR']);
  assert.equal(d.mirror,true);
  assert.deepEqual(d.mods,['MR'],'MR wins over HR');
  assert.equal(mirrorReadout(),'MIRROR');
  const plain=createRhythmState(builtinMap(),{mods:[]});
  const flipped=createRhythmState(builtinMap(),{mods:['MR']});
  assert.equal(flipped.objects.length,plain.objects.length);
  flipped.objects.forEach((o,i)=>{
    const p=plain.objects[i];
    assert.equal(o.x,512-p.x,'object '+i+' x flipped');
    assert.equal(o.y,p.y,'object '+i+' y untouched');
    assert.equal(o.time,p.time,'timing untouched');
    if(o.kind==='slider'){
      assert.deepEqual(o.points.map(q=>q.x),p.points.map(q=>512-q.x));
      assert.ok(Math.abs(o.endPos.x-(512-p.endPos.x))<1e-9,'slider tail flipped');
      assert.ok(Math.abs(o.endPos.y-p.endPos.y)<1e-9);
    }
  });
  // flipping twice is the identity, centre objects map to themselves
  const centre=flipped.objects.find(o=>o.x===256);
  if(centre)assert.equal(512-centre.x,256);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('catchObjects(map,diff.synesthesia,diff.mirror)'),
    'catch flip wired');
  assert.ok(html.includes('mirrorReadout(mode'),'live readout drawn');
  const ui=fs.readFileSync(new URL('../ui.js',import.meta.url),'utf8');
  assert.ok(ui.includes("{id:'MR',label:'Mirror'}"),'song select');
});

test('mirror axis: lazer Reflection H/V/both, Standard only',()=>{
  assert.equal(normalizeMirrorAxis(),'horizontal');
  assert.equal(normalizeMirrorAxis('v'),'vertical');
  assert.equal(normalizeMirrorAxis('BOTH'),'both');
  assert.equal(normalizeMirrorAxis('junk'),'horizontal');
  assert.equal(mirrorReadout(),'MIRROR');
  assert.equal(mirrorReadout('vertical'),'MIRROR V');
  assert.equal(mirrorReadout('both'),'MIRROR H+V');
  const base={hp:5,cs:4,od:5,ar:5};
  assert.equal(applyMods(base,['MR'],null,'v').mirrorAxis,'vertical');
  assert.equal(applyMods(base,['MR']).mirrorAxis,'horizontal');
  const plain=createRhythmState(builtinMap(),{mods:[]});
  for(const[axis,fx,fy]of[['vertical',false,true],['both',true,true]]){
    const st=createRhythmState(builtinMap(),{mods:['MR'],mirrorAxis:axis});
    st.objects.forEach((o,i)=>{
      const q=plain.objects[i];
      assert.equal(o.x,fx?512-q.x:q.x,axis+' x '+i);
      assert.equal(o.y,fy?384-q.y:q.y,axis+' y '+i);
      assert.equal(o.time,q.time,'timing untouched');
      if(o.kind==='slider'){
        assert.deepEqual(o.points.map(r=>r.y),q.points.map(r=>fy?384-r.y:r.y));
        assert.ok(Math.abs(o.endPos.y-(fy?384-q.endPos.y:q.endPos.y))<1e-9,
          axis+' slider tail');
      }
    });
  }
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('normalizeDeepLinkOptions(new URLSearchParams(location.search)'),'deep link axis uses strict shared parser');
  assert.ok(html.includes('Mirror axis: '),'song select selector');
  assert.ok(html.includes('mirrorAxis:mrAxis'),'state wired');
});

test('custom rate: lazer DT/NC 1.01-2.00 and HT/DC 0.50-0.99',()=>{
  assert.equal(normalizeCustomRate(['DT']),1.5);
  assert.equal(normalizeCustomRate(['NC'],1.8),1.8);
  assert.equal(normalizeCustomRate(['DT'],3),2);
  assert.equal(normalizeCustomRate(['DT'],.5),1.01);
  assert.equal(normalizeCustomRate(['HT']),.75);
  assert.equal(normalizeCustomRate(['DC'],.6),.6);
  assert.equal(normalizeCustomRate(['HT'],2),.99);
  assert.equal(normalizeCustomRate(['HT'],'junk'),.75);
  assert.equal(normalizeCustomRate(['HD'],1.8),null);
  assert.equal(customRateScore(['DT']),1.12);
  assert.equal(customRateScore(['DT'],2),1.22);
  assert.equal(customRateScore(['DT'],1.01),1.02);
  assert.equal(customRateScore(['HT']),.3);
  assert.equal(customRateScore(['HT'],.5),.1);
  assert.equal(customRateScore(['HT'],.99),.5);
  assert.equal(rateReadout(1.8),'RATE 1.80x');
  const base={hp:5,cs:4,od:5,ar:5};
  const dt18=applyMods(base,['DT'],null,null,1.8);
  assert.equal(dt18.speed,1.8);assert.equal(dt18.rateAdjust,true);
  assert.ok(Math.abs(dt18.scoreMultiplier-1.18)<1e-9);
  assert.ok(dt18.ar>applyMods(base,['DT']).ar,'faster rate, higher AR');
  assert.ok(dt18.od>applyMods(base,['DT']).od,'faster rate, higher OD');
  const ht06=applyMods(base,['HT','NF'],null,null,.6);
  assert.equal(ht06.speed,.6);
  assert.ok(Math.abs(ht06.scoreMultiplier-.5*.2)<1e-9);
  // Wind Up deletes DT, so a stray rate cannot leak into it.
  const wu=applyMods(base,['WU','DT'],null,null,1.8);
  assert.equal(wu.speed,1);assert.equal(wu.rateAdjust,false);
  const st=createRhythmState(builtinMap(),{mods:['DT'],rate:1.8});
  assert.equal(st.speed,1.8);
  assert.equal(createRhythmState(builtinMap(),{mods:['DT']}).speed,1.5);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('normalizeDeepLinkOptions(new URLSearchParams(location.search)'),'deep link rate uses strict shared parser');
  assert.ok(html.includes('Custom rate: '),'song select slider');
  assert.ok(html.includes('rate:rateVal'),'state wired');
  assert.ok(html.includes('rateReadout(diff2.speed)'),'live readout');
});

test('no scope hidden-at: lazer customisation 0-50, default 10',()=>{
  assert.equal(NO_SCOPE_HIDDEN_AT_MAX,50);
  assert.equal(normalizeNoScopeHiddenAt(),10);
  assert.equal(normalizeNoScopeHiddenAt(null),10);
  assert.equal(normalizeNoScopeHiddenAt(''),10);
  assert.equal(normalizeNoScopeHiddenAt('junk'),10);
  assert.equal(normalizeNoScopeHiddenAt(0),0,'hidden from the start');
  assert.equal(normalizeNoScopeHiddenAt(25),25);
  assert.equal(normalizeNoScopeHiddenAt('25'),25,'deep link string');
  assert.equal(normalizeNoScopeHiddenAt(50),50);
  assert.equal(normalizeNoScopeHiddenAt(99),50,'clamped to lazer max');
  assert.equal(normalizeNoScopeHiddenAt(-4),0,'clamped to lazer min');
  assert.equal(normalizeNoScopeHiddenAt(24.6),25,'whole combo steps');
  // the chosen value drives the fade, not the old fixed 10
  assert.equal(noScopeAlpha(10,25),.6);
  assert.equal(noScopeAlpha(25,25),0);
  assert.equal(noScopeAlpha(0,0),0);
  assert.equal(noScopeAlpha(99,25,true),1,'break still restores');
  assert.equal(noScopeReadout(10,false,25),'NO SCOPE 60% @25');
  assert.equal(noScopeReadout(0,false,0),'NO SCOPE 0% @0');
  const base={hp:5,cs:4,od:5,ar:5};
  const ns25=applyMods(base,['NS'],null,null,null,25);
  assert.equal(ns25.noScope,true);assert.equal(ns25.noScopeHiddenAt,25);
  assert.equal(ns25.scoreMultiplier,1,'customisation keeps 1.00x');
  assert.equal(applyMods(base,['NS']).noScopeHiddenAt,10,'default');
  assert.equal(applyMods(base,['NS'],null,null,null,99).noScopeHiddenAt,50);
  // a stray hidden-at never turns NS on by itself
  assert.equal(applyMods(base,[],null,null,null,25).noScope,false);
  const st=createRhythmState(builtinMap(),{mods:['NS'],noScopeHiddenAt:25});
  assert.equal(st.difficulty.noScopeHiddenAt,25,'state wired');
  assert.equal(createRhythmState(builtinMap(),{mods:['NS']})
    .difficulty.noScopeHiddenAt,10);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('normalizeDeepLinkOptions(new URLSearchParams(location.search)'),'deep link hidden-at uses strict shared parser');
  assert.ok(html.includes('No Scope hidden at: '),'song select slider');
  assert.ok(html.includes('noScopeHiddenAt:nsHiddenAt'),'state wired in play');
  assert.ok(html.includes('state.difficulty.noScopeHiddenAt'),
    'standard cursor uses chosen value');
  assert.ok(html.includes('custom.diff.noScopeHiddenAt'),
    'catch catcher and readout use chosen value');
});
