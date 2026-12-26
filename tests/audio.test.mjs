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
