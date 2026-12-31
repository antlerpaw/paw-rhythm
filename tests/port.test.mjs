import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {normalizePortSettings,parseStoredJson,addLocalScore,exportOsu,taikoNotes,scoreKey} from '../port.js';
import {normalizeMods} from '../ui.js';
import {parseOsu,builtinMap} from '../rhythm.js';
test('port settings clamp and cursor',()=>{const s=normalizePortSettings({offsetMs:999,volume:2,cursor:'pure'});assert.equal(s.offsetMs,500);assert.equal(s.volume,1);assert.equal(s.cursor,'pure')});
test('settings normalization contains malformed types and non-finite numbers',()=>{
 const s=normalizePortSettings({offsetMs:'Infinity',volume:NaN,backgroundDim:-Infinity,maniaKeys:'bad',maniaSpeed:999,musicOn:'false',hitsoundsOn:false});
 assert.equal(s.offsetMs,0);assert.equal(s.volume,.8);assert.equal(s.backgroundDim,.7);assert.equal(s.maniaKeys,0);assert.equal(s.maniaSpeed,40);assert.equal(s.musicOn,true);assert.equal(s.hitsoundsOn,false);
 assert.ok(Object.values(s).every(v=>typeof v!=='number'||Number.isFinite(v)));
 assert.deepEqual(normalizePortSettings(null),normalizePortSettings([]));
});
test('broken and wrong-shaped stored JSON falls back safely',()=>{
 const storage={getItem:key=>key==='bad'?'{' : key==='array'?'[]':null};
 assert.deepEqual(parseStoredJson(storage,'bad',{safe:true}),{safe:true});
 assert.deepEqual(normalizePortSettings(parseStoredJson(storage,'array',{})).volume,.8);
 assert.deepEqual(parseStoredJson({getItem(){throw Error('blocked')}},'x',7),7);
});
test('deep-link mods discard unknown ids and resolve conflicts consistently',()=>{
 assert.deepEqual([...normalizeMods('DT,NC,HT,wat,10K,4K')],['HT','4K']);
 assert.deepEqual([...normalizeMods({})],[]);
});
test('local scores sorted',()=>{assert.deepEqual(addLocalScore([{score:1}],{score:9}).map(x=>x.score),[9,1])});
test('editor export parses',()=>{const text=exportOsu({objects:[{kind:'circle',x:128,y:96,time:1000},{kind:'slider',x:128,y:192,time:1500},{kind:'spinner',x:256,y:192,time:2500,endTime:4500}]});const m=parseOsu(text);assert.equal(m.objects.length,3);assert.equal(m.objects[1].kind,'slider')});
test('taiko notes and score key',()=>{assert.equal(taikoNotes(builtinMap())[2].kat,true);assert.ok(scoreKey(builtinMap(),['DT']).includes('DT'))});
test('separate game has required screens',()=>{const h=readFileSync(new URL('../index.html',import.meta.url),'utf8');for(const s of ['Song select','Local scores','Editor basics','Settings','Taiko','Catch','Mania','Export .osu'])assert.ok(h.includes(s),s);assert.ok(!h.includes('—'))});
