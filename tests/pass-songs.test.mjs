import test from 'node:test';import assert from 'node:assert';import fs from 'node:fs';
import {MUSIC_PASS_SONGS,passSongMap,unlockedPassSongs,grantMusicXp} from '../pass-songs.js';
import {builtinMelody} from '../audio.js';
test('music pass songs: 3 original playable charts + synth melodies',()=>{
 assert.deepEqual(MUSIC_PASS_SONGS.map(s=>s.id),['paw-night','mofumofu-rave','aurora-anthem']);
 for(const s of MUSIC_PASS_SONGS){const m=passSongMap(s.id);
  assert.ok(m.objects.length>=18,s.id);assert.equal(m.passSong,s.id);
  assert.ok(m.objects.some(o=>o.kind==='slider')&&m.objects.some(o=>o.kind==='spinner'));
  assert.ok(builtinMelody(s.version).some(f=>f>0));}
 assert.equal(passSongMap('nope'),null);
});
test('unlock bridge: cosmetics + claimed tiers, locked otherwise',()=>{
 assert.deepEqual(unlockedPassSongs(null),[]);
 assert.deepEqual(unlockedPassSongs({cosmetics:['music:Paw Night Song']}),['paw-night']);
 assert.deepEqual(unlockedPassSongs({passes:{music:{claimedFree:[5],claimedPremium:[2,9]}}}),
  ['paw-night','mofumofu-rave','aurora-anthem']);
 const store={d:{pawverse:JSON.stringify({xp:0,modeXp:{}})},
  getItem(k){return this.d[k]||null},setItem(k,v){this.d[k]=v}};
 assert.ok(grantMusicXp(store,'S',95)>0);
 assert.ok(JSON.parse(store.d.pawverse).modeXp.music>0);
 const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.ok(html.includes('pass-songs.js')&&html.includes('Pawverse Music Pass'));
});
