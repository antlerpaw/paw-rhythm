import test from 'node:test';
import assert from 'node:assert/strict';
import {builtinMap,parseOsu} from '../rhythm.js';
import {catchObjects,catchWidth,catcherScale,catchJudge,catchAccuracy,
  hyperDashModifier,maniaWindows,judgeMania,judgeManiaHold,maniaNotes,
  maniaKeyCount,maniaColumn,maniaAccuracy,maniaKeys,GAME_MODES,
  createManiaInputTracker,taikoNotes,taikoNoteScore,taikoSpecialHit} from '../modes.js';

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
