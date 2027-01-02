import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {normalizePortSettings,parseStoredJson,normalizeDeepLinkOptions,serializeDeepLinkOptions,addLocalScore,exportOsu,taikoNotes,scoreKey,exportPlayerData,importPlayerData,PLAYER_DATA_MAX_BYTES} from '../port.js';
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
test('deep-link option parser rejects numeric prefixes, clamps bounds, and keeps finite settings',()=>{
 const saved={da:{ar:12,od:'4.5',cs:NaN,hp:-2},rate:'1.7junk',ns:'Infinity',mr:'vertical'};
 const o=normalizeDeepLinkOptions(new URLSearchParams('da=2oops,11,-3,7&rate=1.8oops&ns=999&mr=invalid'),saved);
 assert.deepEqual(o.da,{ar:10,od:10,cs:0,hp:7});
 assert.equal(o.rate,null);assert.equal(o.ns,50);assert.equal(o.mr,'vertical');
 assert.ok([...Object.values(o.da),o.ns].every(Number.isFinite));
 const parsed=normalizeDeepLinkOptions(new URLSearchParams('rate=3&ns=-4&mr=v'),{});
 assert.equal(parsed.rate,2);assert.equal(parsed.ns,0);assert.equal(parsed.mr,'v');
});
test('deep-link settings serialize and round-trip without losing supported values',()=>{
 const source={mods:['DT','HD'],da:{ar:9.5,od:8,cs:4,hp:5},rate:1.8,ns:25,mr:'both'};
 const query=serializeDeepLinkOptions(source);
 assert.deepEqual(normalizeDeepLinkOptions(new URLSearchParams(query)),{...source,mods:'DT,HD'});
 assert.equal(serializeDeepLinkOptions({rate:NaN,ns:Infinity,mr:'bad'}),'');
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.ok(html.includes('id="shareSetupBtn"'),'game exposes setup sharing');
 assert.ok(html.includes('serializeDeepLinkOptions({mods:[...mods]'),'share button uses current game settings');
});
test('local leaderboard drops malformed rows, ranks deterministically, and clamps limits',()=>{
 const good=(score,accuracy=90,maxCombo=4,date=10)=>({score,accuracy,grade:'A',maxCombo,date});
 const rows=[good(5),null,{score:99},good(9,80),good(9,95,2),good(9,95,8)];
 assert.deepEqual(addLocalScore(rows,good(9,95,8,20)).map(x=>[x.score,x.accuracy,x.maxCombo,x.date]),[
  [9,95,8,10],[9,95,8,20],[9,95,2,10],[9,80,4,10],[5,90,4,10]
 ]);
 assert.deepEqual(addLocalScore(rows,good(1),2).map(x=>x.score),[9,9]);
 assert.deepEqual(addLocalScore(rows,good(1),NaN),addLocalScore(rows,good(1),10));
 assert.deepEqual(addLocalScore(rows,good(1),-3),[]);
 assert.deepEqual(addLocalScore('broken',good(1)).map(x=>x.score),[1]);
});
test('local leaderboard rejects NaN, infinities, and out-of-domain fields',()=>{
 const good={score:10,accuracy:99.5,grade:'SS',maxCombo:12,date:1};
 for(const field of ['score','accuracy','maxCombo','date'])for(const value of [NaN,Infinity,-Infinity])
  assert.deepEqual(addLocalScore([{...good,[field]:value}],good),[good],`${field} ${value}`);
 for(const row of [{...good,score:-1},{...good,accuracy:100.1},{...good,accuracy:-.1},
  {...good,maxCombo:-1},{...good,date:-1},{...good,grade:''},{...good,grade:'TOO-LONG-GRADE'},[],false])
  assert.deepEqual(addLocalScore([row],good),[good]);
 assert.deepEqual(addLocalScore([good],{...good,score:NaN}),[good]);
});
test('editor export parses',()=>{const text=exportOsu({objects:[{kind:'circle',x:128,y:96,time:1000},{kind:'slider',x:128,y:192,time:1500},{kind:'spinner',x:256,y:192,time:2500,endTime:4500}]});const m=parseOsu(text);assert.equal(m.objects.length,3);assert.equal(m.objects[1].kind,'slider')});
test('taiko notes and score key',()=>{assert.equal(taikoNotes(builtinMap())[2].kat,true);assert.ok(scoreKey(builtinMap(),['DT']).includes('DT'))});
test('player data JSON round-trips settings and score history',()=>{
 const settings=normalizePortSettings({offsetMs:-12,volume:.41,cursor:'snake',key1:'KeyA',key2:'KeyS',donKey:'KeyD',katKey:'KeyF',backgroundDim:.2,maniaKeys:7,maniaSpeed:31,musicOn:false,hitsoundsOn:true});
 const scores={'standard|Example|Hard|HD':[{score:12345,accuracy:98.25,grade:'S',maxCombo:42,date:1700000000000}]};
 assert.deepEqual(importPlayerData(exportPlayerData(settings,scores)),{settings,scores});
});
test('player data backs up favourites and keeps older backups compatible',()=>{
 const settings=normalizePortSettings({}),scores={};
 const favorite='["imported","Song","Artist","Mapper","Hard",0]';
 const backup=exportPlayerData(settings,scores,[favorite,favorite]);
 assert.equal(JSON.parse(backup).version,2);
 assert.deepEqual(importPlayerData(backup),{settings,scores,favorites:[favorite]});
 assert.deepEqual(importPlayerData(exportPlayerData(settings,scores,[])).favorites,[]);
 assert.equal(Object.hasOwn(importPlayerData(exportPlayerData(settings,scores)),'favorites'),false);
 const invalid=JSON.parse(backup);
 for(const value of [null,[42],[''],['x'.repeat(4097)],Array(10001).fill('x')]){
  assert.throws(()=>importPlayerData(JSON.stringify({...invalid,favorites:value})),/favorites is invalid/);
  assert.throws(()=>exportPlayerData(settings,scores,value),/favorites is invalid/);
 }
 assert.throws(()=>importPlayerData(JSON.stringify({...invalid,favorites:undefined})),/missing field/);
});
test('player data importer explicitly rejects broken JSON, unknown fields, and invalid scores',()=>{
 assert.throws(()=>importPlayerData('{'),SyntaxError);
 const base=JSON.parse(exportPlayerData(normalizePortSettings({}),{}));
 assert.throws(()=>importPlayerData(JSON.stringify({...base,extra:true})),/unknown field/);
 assert.throws(()=>importPlayerData(JSON.stringify({...base,settings:{...base.settings,extra:true}})),/unknown field/);
 for(const score of [NaN,-1]){
  const bad={...base,scores:{x:[{score,accuracy:90,grade:'A',maxCombo:3,date:1}]}};
  assert.throws(()=>importPlayerData(JSON.stringify(bad)),/score is invalid/);
 }
 const badAcc={...base,scores:{x:[{score:1,accuracy:-.1,grade:'A',maxCombo:3,date:1}]}};
 assert.throws(()=>importPlayerData(JSON.stringify(badAcc)),/accuracy is invalid/);
});
test('player data import and export enforce the file size limit',()=>{
 assert.throws(()=>importPlayerData(' '.repeat(PLAYER_DATA_MAX_BYTES+1)),/size limit/);
 assert.throws(()=>exportPlayerData(normalizePortSettings({}),{x:Array.from({length:100},(_,i)=>({score:1,accuracy:90,grade:'A',maxCombo:1,date:i,extra:'x'.repeat(30000)}))}),/unknown field/);
 const valid=exportPlayerData(normalizePortSettings({}),{x:[{score:1,accuracy:90,grade:'A',maxCombo:1,date:1}]});
 assert.ok(new TextEncoder().encode(valid).byteLength<PLAYER_DATA_MAX_BYTES);
});
test('separate game has required screens',()=>{const h=readFileSync(new URL('../index.html',import.meta.url),'utf8');for(const s of ['Song select','Local scores','Editor basics','Settings','Taiko','Catch','Mania','Export .osu'])assert.ok(h.includes(s),s);assert.ok(!h.includes('—'))});
