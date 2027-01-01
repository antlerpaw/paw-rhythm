import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {importFileKind,parseImportedOsu,collectOszMaps,findOszAudio,
  parseImportedSkin} from '../rhythm.js';

const osu=(version,objects='256,192,1000,1,0',mode=0)=>`osu file format v14
[General]
AudioFilename: song.mp3
Mode: ${mode}
[Metadata]
Title: Test Song
Version: ${version}
[HitObjects]
${objects}
`;
const entry=(name,text)=>({name,data:new TextEncoder().encode(text)});

test('import kind is by extension, anything else is rejected',()=>{
  assert.equal(importFileKind('set.OSZ'),'osz');
  assert.equal(importFileKind('diff.osu'),'osu');
  assert.equal(importFileKind('skin.osk'),'osk');
  assert.equal(importFileKind('song.mp3'),null);
  assert.equal(importFileKind('archive.zip'),null);
  assert.equal(importFileKind(''),null);
});

test('empty or broken .osu is a named error, not a playable entry',()=>{
  assert.throws(()=>parseImportedOsu('','empty.osu'),
    /empty\.osu: no hit objects/);
  assert.throws(()=>parseImportedOsu(osu('Empty',''),'empty.osu'),
    /no hit objects/);
  assert.throws(()=>parseImportedOsu(osu('Bad','x,y,z,1,0'),'bad.osu'),
    /bad\.osu: hit object with non-numeric/);
  assert.throws(()=>parseImportedOsu(osu('Mode','256,192,1000,1,0',9),'mode.osu'),
    /unsupported mode 9/);
  const ok=parseImportedOsu(osu('Fine'),'fine.osu');
  assert.equal(ok.objects.length,1);
  assert.equal(ok.version,'Fine');
});

test('import rejects malformed slider curves and impossible object coordinates',()=>{
  assert.throws(()=>parseImportedOsu(osu('Outside','513,192,1000,1,0'),'outside.osu'),
    /outside\.osu: hit object with invalid position or time/);
  const badCurve=osu('Curve','256,192,1000,2,0,L|oops:192,1,120');
  assert.throws(()=>parseImportedOsu(badCurve,'curve.osu'),
    /curve\.osu: slider has invalid curve or duration/);
  const badSpinner=osu('Spinner','256,192,1000,8,0,500');
  assert.throws(()=>parseImportedOsu(badSpinner,'spinner.osu'),
    /spinner\.osu: spinner has invalid duration/);
  assert.equal(parseImportedOsu(osu('Boundary','512,384,0,1,0'),'boundary.osu').objects.length,1);
});

test('osz keeps playable difficulties in order and reports skipped ones',()=>{
  const {maps,skipped}=collectOszMaps([
    entry('a [Easy].osu',osu('Easy')),
    entry('broken [Insane].osu',osu('Insane','')),
    entry('b [Hard].osu',osu('Hard')),
    entry('song.mp3','not audio, just bytes'),
  ]);
  assert.deepEqual(maps.map(m=>m.version),['Easy','Hard']);
  assert.equal(skipped.length,1);
  assert.match(skipped[0].error,/broken \[Insane\]\.osu: no hit objects/);
  assert.throws(()=>collectOszMaps([entry('song.mp3','x')]),
    /No \.osu difficulties/);
  assert.throws(()=>collectOszMaps([entry('x.osu',osu('X',''))]),
    /No playable difficulties.*no hit objects/);
});

test('osz audio matches by basename and never picks a directory entry',()=>{
  const entries=[entry('folder/',''),entry('audio/Song.MP3','bytes')];
  assert.equal(findOszAudio(entries,{audioFile:'song.mp3'}).name,
    'audio/Song.MP3');
  assert.equal(findOszAudio(entries,{audioFile:'sub\\song.mp3'}).name,
    'audio/Song.MP3');
  // Empty AudioFilename used to match the empty basename of "folder/".
  assert.equal(findOszAudio(entries,{audioFile:''}),null);
  assert.equal(findOszAudio(entries,{audioFile:'missing.ogg'}),null);
  assert.equal(findOszAudio([entry('song.mp3','')],{audioFile:'song.mp3'}),
    null);
});

test('osk without skin.ini or with an empty one is an error',()=>{
  assert.throws(()=>parseImportedSkin([entry('hitcircle.png','x')]),
    /No skin\.ini/);
  assert.throws(()=>parseImportedSkin([entry('skin.ini','  \n')]),
    /skin\.ini.*is empty/);
  const plain=parseImportedSkin([entry('skin.ini','[General]\nName: Plain\n')]);
  assert.equal(plain.skin.name,'Plain');
  assert.equal(plain.hasColors,false);
  const colored=parseImportedSkin([entry('skin/skin.ini',
    '[General]\nName: Paw\n[Colours]\nCombo1: 255,0,128\nCombo2: 0,255,0\n')]);
  assert.equal(colored.hasColors,true);
  assert.equal(colored.skin.comboColors.length,2);
});

test('index wires import validation and specific status lines',()=>{
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  for(const s of ['importFileKind(f.name)','parseImportedOsu(await f.text(),f.name)',
    'parseImportedSkin(await unzipEntries','collectOszMaps(entries)',
    'findOszAudio(entries,maps[0].map)','maps.unshift(...added)',
    "e.target.value=''",
    'only .osz, .osu and .osk files can be imported',
    'preview will be silent','no combo colors in skin.ini',
    'calc(76px + env(safe-area-inset-right))'])
    assert.ok(html.includes(s),s);
  // The old blanket success line overwrote the skin status.
  assert.ok(!html.includes("'Imported locally, nothing uploaded.'"));
  assert.doesNotMatch(html,/—/);
});
