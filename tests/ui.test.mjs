import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {RHYTHM_MODS,formatScore,formatLength,difficultyStars,songEntry,
  filterSongs,resultRows,toggleMod} from '../ui.js';
import {builtinMap} from '../rhythm.js';

test('osu ui helpers format score, length, stars and results',()=>{
  assert.equal(formatScore(21370),'00021370');
  assert.equal(formatLength(185000),'3:05');
  assert.ok(difficultyStars(builtinMap('Hard'))>difficultyStars(builtinMap('Easy')));
  assert.deepEqual(resultRows({n300:25,n100:2,n50:1,nMiss:3}).map(r=>r.value),
    [25,2,1,3]);
  assert.deepEqual(RHYTHM_MODS.map(m=>m.id),['EZ','NF','HT','HR','DT','HD']);
});

test('builtin difficulties and song select filtering',()=>{
  const entries=['Easy','Normal','Hard'].map((v,i)=>songEntry(builtinMap(v),'builtin',i));
  assert.deepEqual(entries.map(e=>e.version),['Easy','Normal','Hard']);
  assert.ok(entries[2].objects>entries[0].objects);
  assert.equal(filterSongs(entries,'hard').length,1);
  assert.equal(filterSongs(entries,'antler').length,3);
  assert.equal(filterSongs(entries,'nope').length,0);
});

test('mods toggle with osu conflicts',()=>{
  assert.deepEqual([...toggleMod(new Set(['HT']),'DT')],['DT']);
  assert.deepEqual([...toggleMod(new Set(['EZ']),'HR')],['HR']);
  assert.deepEqual([...toggleMod(new Set(['HD']),'HD')],[]);
});

test('index ships song select, four modes, HUD, pause and results',()=>{
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  for(const id of ['select','songs','modes','mods','play','game','score','acc','combo','hp','pauseBtn','results','grade','editor','settings'])
    assert.match(html,new RegExp('id="'+id+'"'),id);
  for(const label of ['Standard','Taiko','Catch','Mania','Local scores','Export .osu'])
    assert.ok(html.includes(label)||label.length<3,label);
  assert.doesNotMatch(html,/—/);
});
