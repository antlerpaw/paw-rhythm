import test from 'node:test';
import assert from 'node:assert/strict';
import {builtinMap,parseOsu} from '../rhythm.js';
import {catchObjects,catchWidth,catcherScale,catchJudge,catchAccuracy,
  hyperDashModifier,maniaWindows,judgeMania,judgeManiaHold,maniaNotes,
  maniaKeyCount,maniaColumn,maniaAccuracy,maniaKeys,GAME_MODES,
  createManiaInputTracker} from '../modes.js';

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
