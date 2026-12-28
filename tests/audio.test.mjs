import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {previewStartMs,builtinMelody,hitsoundSpec,hitsoundForBits} from '../audio.js';

test('preview starts at map preview point',()=>{
  assert.equal(previewStartMs({previewTime:42000,objects:[{time:1000}]}),42000);
  assert.equal(previewStartMs({previewTime:-1,objects:[{time:3000}]}),2500);
  assert.equal(previewStartMs({}),0);
});
test('builtin music is original synth melody per difficulty',()=>{
  assert.equal(builtinMelody('Normal').length,16);
  assert.notDeepEqual(builtinMelody('Easy'),builtinMelody('Hard'));
  assert.ok(builtinMelody('Hard').every(f=>f===0||f>100));
});
test('hitsounds cover all modes and hitSound bits',()=>{
  for(const kind of ['normal','whistle','finish','clap','don','kat','fruit',
    'droplet','banana','key','miss','combobreak'])
    assert.ok(hitsoundSpec(kind).freq>0,kind);
  assert.equal(hitsoundForBits(2),'whistle');
  assert.equal(hitsoundForBits(4),'finish');
  assert.equal(hitsoundForBits(8),'clap');
  assert.equal(hitsoundForBits(0),'normal');
});
test('full flow screens ship in index',()=>{
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  for(const s of ['id="startup"','startup-ring','id="menu"','menuLogo',
    'visualizer','nowPlaying','menuPlay','previewBtn','Preview music',
    'Music and previews','Hitsounds','Main menu'])
    assert.ok(html.includes(s),s);
  assert.doesNotMatch(html,/—/);
});

import {PawAudio} from '../audio.js';

test('audio unlocks on first gesture and resumes interrupted context',async()=>{
  let resumes=0,oscillators=0;
  class FakeAudioContext{
    constructor(){this.state='suspended';this.currentTime=0;this.destination={}}
    createGain(){return{connect(){},gain:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}}}}
    createOscillator(){oscillators++;return{connect(){},start(){},stop(){},
      frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}}}}
    resume(){resumes++;return Promise.resolve().then(()=>{this.state='running'})}
  }
  globalThis.AudioContext=FakeAudioContext;
  try{
    const audio=new PawAudio();
    // Tones scheduled while suspended would burst on resume, so the
    // first hitsound before unlock creates the context, asks for a
    // resume, and schedules nothing until running.
    audio.ctx=new FakeAudioContext();audio.musicGain=audio.ctx.createGain();
    audio.hitGain=audio.ctx.createGain();
    audio.tone(880,660,.07,'sine',.5,audio.hitGain);
    assert.equal(oscillators,0);
    assert.equal(await audio.unlock(),true);
    assert.equal(audio.ctx.state,'running');
    assert.ok(resumes>=1);
    audio.hitsound('normal');
    assert.equal(oscillators,1);
    // iOS interrupted state also resumes through ensure().
    audio.ctx.state='interrupted';
    const before=resumes;
    assert.equal(audio.ensure(),true);
    assert.equal(resumes,before+1);
    await Promise.resolve();
    assert.equal(audio.ctx.state,'running');
  }finally{delete globalThis.AudioContext}
  // index wires the unlock to the first pointer, touch or key gesture
  // and retries until the context is actually running.
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.match(html,/\['pointerdown','touchend','keydown'\]/);
  assert.match(html,/pawAudio\.unlock\(\)/);
  assert.match(html,/audioUnlocked=ok/);
});
test('nightcore and daycore pitch shift builtin music, DT and HT speed alone do not',async()=>{
  const {PawAudio}=await import('../audio.js');
  const firstFreq=(speed,pitchShift)=>{
    const a=new PawAudio(),freqs=[];
    a.ensure=()=>true;a.tone=f=>freqs.push(f);
    a.startBuiltin('Normal',speed,pitchShift);a.stopBuiltin();
    return freqs[0];
  };
  const base=builtinMelody('Normal')[0];
  assert.equal(firstFreq(1.5,false),base,'DT keeps pitch');
  assert.equal(firstFreq(1.5,true),base*1.5,'NC raises pitch with tempo');
  assert.equal(firstFreq(.75,false),base,'HT keeps pitch');
  assert.equal(firstFreq(.75,true),base*.75,'DC lowers pitch with tempo');
  assert.equal(firstFreq(1,false),base);
});
