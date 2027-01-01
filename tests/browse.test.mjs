import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {buildSearchUrl,normalizeSet,filterSets,sortSets,searchBeatmaps,
  searchBeatmapsWithSource,fetchWithTimeout,BROWSE_MIRRORS,BROWSE_TIMEOUT_MS,
  statusLabel,downloadUrl,downloadUrls,previewUrl,coverUrl,officialUrl,formatPlays}
  from '../browse.js';

const rockefeller={SetID:2534222,Title:'Rockefeller Street',
  Artist:'Getter Jaani',Creator:'GDBlack',RankedStatus:1,Favourites:154,
  SubmittedDate:'2026-04-05T10:15:08Z',
  ChildrenBeatmaps:[{BeatmapID:5603760,DiffName:'[4K] Showtime',Mode:3,
    DifficultyRating:2.91941,TotalLength:190,Playcount:5536,BPM:130,
    AR:5,OD:8,CS:4,HP:8}]};

test('search url carries query, mode, status and capped amount',()=>{
  const url=buildSearchUrl('Rockefeller Street',{mode:0,status:1,amount:999});
  assert.match(url,/query=Rockefeller\+Street/);
  assert.match(url,/mode=0/);
  assert.match(url,/status=1/);
  assert.match(url,/amount=24/);
  assert.doesNotMatch(buildSearchUrl('x'),/mode=|status=/);
});

test('normalize, filter and sort beatmapsets like the listing',()=>{
  const set=normalizeSet(rockefeller);
  assert.equal(set.title,'Rockefeller Street');
  assert.equal(set.statusLabel,'Ranked');
  assert.equal(set.plays,5536);
  assert.equal(set.maxStars,2.92);
  assert.equal(set.difficulties[0].name,'[4K] Showtime');
  assert.equal(filterSets([set],{mode:3}).length,1);
  assert.equal(filterSets([set],{mode:1}).length,0);
  assert.equal(filterSets([set],{status:4}).length,0);
  const loved=normalizeSet({...rockefeller,SetID:2,RankedStatus:4,Favourites:9});
  assert.deepEqual(sortSets([set,loved],'favourites').map(s=>s.id),[2534222,2]);
  assert.equal(statusLabel(-2),'Graveyard');
  assert.equal(statusLabel(3),'Qualified');
  assert.equal(formatPlays(5536),'5.5k');
});

test('urls point at mirror download, official page, cover and preview',()=>{
  assert.equal(downloadUrl(2534222),
    'https://mirror.hinamizawa.ai/api/v1/hinai/d/2534222');
  assert.deepEqual(downloadUrls(39804),[
    'https://mirror.hinamizawa.ai/api/v1/hinai/d/39804',
    'https://catboy.best/d/39804',
    'https://osu.direct/api/d/39804']);
  assert.equal(BROWSE_MIRRORS.length,3);
  assert.ok(BROWSE_TIMEOUT_MS<=10000,'search timeout must unstick the UI');
  assert.equal(officialUrl(2534222),'https://osu.ppy.sh/beatmapsets/2534222');
  assert.match(previewUrl(2534222),/b\.ppy\.sh\/preview\/2534222\.mp3/);
  assert.match(coverUrl(2534222),/assets\.ppy\.sh\/beatmaps\/2534222/);
});

test('searchBeatmaps parses a Rockefeller Street response',async()=>{
  let seen='';
  const fakeFetch=async url=>{seen=url;return{ok:true,
    json:async()=>[rockefeller]}};
  const results=await searchBeatmaps('Rockefeller Street',{},fakeFetch);
  assert.match(seen,/Rockefeller\+Street/);
  assert.equal(results.length,1);
  assert.equal(results[0].artist,'Getter Jaani');
  assert.deepEqual(await searchBeatmaps('  ',{},fakeFetch),[]);
  await assert.rejects(
    searchBeatmaps('x',{},async()=>({ok:false,status:503,json:async()=>[]})),
    /all beatmap mirrors failed.*HTTP 503/);
});

test('index ships browse search, filters, cards and local download',()=>{
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  for(const id of ['browse','browseSearch','browseMode','browseStatus',
    'browseSort','browseBtn','browseResults','browseStatusLine','menuBrowse'])
    assert.match(html,new RegExp('id="'+id+'"'),id);
  for(const label of ['Browse beatmaps','Download and play','Preview',
    'Rockefeller Street','Freedom Dive','Retry search','hinai',
    'catboy.best','osu.direct','browseRetry'])
    assert.ok(html.includes(label),label);
  assert.doesNotMatch(html,/—/);
  const browse=fs.readFileSync(new URL('../browse.js',import.meta.url),'utf8');
  assert.doesNotMatch(browse,/—/);
});

test('inline module script parses',()=>{
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const script=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
  const tmp=path.join(os.tmpdir(),'paw-rhythm-inline-check.mjs');
  fs.writeFileSync(tmp,script);
  execFileSync(process.execPath,['--check',tmp]);
});

const freedom={SetID:39804,Title:'FREEDOM DiVE',Artist:'xi',
  Creator:'Nakagawa-Kanon',RankedStatus:2,LastUpdate:'2012-06-23 03:19:39',
  ChildrenBeatmaps:[{BeatmapID:126645,DiffName:'Another',Mode:0,
    DifficultyRating:7.01799,TotalLength:258,AR:9,OD:8,CS:4,HP:7}]};

test('a hanging mirror times out and the next mirror answers',async()=>{
  const seen=[];
  const fakeFetch=async url=>{
    seen.push(url);
    if(url.includes('hinamizawa'))return new Promise(()=>{});
    return {ok:true,json:async()=>[freedom]};
  };
  const {sets,source}=await searchBeatmapsWithSource(
    'Freedom Dive',{timeoutMs:20},fakeFetch);
  assert.equal(sets[0].title,'FREEDOM DiVE');
  assert.match(source,/catboy/);
  assert.equal(seen.length,2);
  assert.match(seen[0],/Freedom\+Dive/);
});

test('http errors and empty results fall through mirrors',async()=>{
  let call=0;
  const fakeFetch=async()=>{
    call++;
    if(call===1)return {ok:false,status:403,json:async()=>[]};
    if(call===2)return {ok:true,json:async()=>[]};
    return {ok:true,json:async()=>[rockefeller]};
  };
  const {sets,source}=await searchBeatmapsWithSource(
    'Rockefeller Street',{timeoutMs:1000},fakeFetch);
  assert.equal(sets[0].artist,'Getter Jaani');
  assert.match(source,/osu\.direct/);
  assert.equal(call,3);
});

test('all mirrors failing is a clear error, never a hang',async()=>{
  const fakeFetch=async()=>{throw new TypeError('Failed to fetch')};
  await assert.rejects(
    searchBeatmapsWithSource('Freedom Dive',{timeoutMs:1000},fakeFetch),
    /all beatmap mirrors failed.*hinai.*catboy.*osu\.direct/);
});

test('caller abort stops the cascade instead of trying more mirrors',async()=>{
  const controller=new AbortController();
  let calls=0;
  const fakeFetch=async()=>{calls++;controller.abort();
    return {ok:true,json:async()=>[freedom]}};
  await assert.rejects(
    searchBeatmapsWithSource('Freedom Dive',
      {timeoutMs:1000,signal:controller.signal},fakeFetch),
    err=>err.name==='AbortError');
  assert.equal(calls,1);
});

test('fetchWithTimeout rejects a fetch that ignores abort signals',async()=>{
  await assert.rejects(
    fetchWithTimeout('https://example.invalid/search',
      {timeoutMs:20,fetchFn:()=>new Promise(()=>{})}),
    /timed out after/);
});

test('hinai shaped sets without favourites or plays still normalize',()=>{
  const set=normalizeSet(freedom);
  assert.equal(set.favourites,0);
  assert.equal(set.plays,0);
  assert.equal(set.submitted,'2012-06-23 03:19:39');
  assert.equal(set.downloads.length,3);
});

test('malformed beatmapsets and unsafe IDs fail with named errors',()=>{
  for(const raw of [null,[],{...rockefeller,SetID:0},
    {...rockefeller,SetID:'999999999999999999999'},
    {...rockefeller,ChildrenBeatmaps:{}}])
    assert.throws(()=>normalizeSet(raw),/Invalid beatmapset/);
  assert.throws(()=>normalizeSet({...rockefeller,ChildrenBeatmaps:[
    {BeatmapID:0,Mode:0}]}),/no valid difficulties/);
  for(const id of [0,-1,NaN,Infinity,'nope']){
    assert.throws(()=>downloadUrl(id),/Invalid beatmapset ID/);
    assert.throws(()=>officialUrl(id),/Invalid beatmapset ID/);
  }
});

test('normalization replaces non-finite stats and has stable difficulty order',()=>{
  const set=normalizeSet({...rockefeller,ChildrenBeatmaps:[
    {BeatmapID:8,Mode:0,DifficultyRating:2,TotalLength:NaN,Playcount:Infinity,BPM:'bad'},
    {BeatmapID:9,Mode:0,DifficultyRating:2,TotalLength:40,Playcount:3,BPM:120},
    {BeatmapID:10,Mode:7,DifficultyRating:1},
  ]});
  assert.deepEqual(set.difficulties.map(d=>d.id),[8,9]);
  assert.deepEqual(set.difficulties.map(d=>[d.length,d.plays,d.bpm]),
    [[0,0,0],[40,3,120]]);
  assert.ok(Number.isFinite(set.plays)&&Number.isFinite(set.maxStars));
});

test('search skips malformed entries and reports an explicit validation error if all are broken',async()=>{
  const fakeFetch=async()=>({ok:true,json:async()=>[
    {...rockefeller,SetID:0},rockefeller]});
  const result=await searchBeatmapsWithSource('mixed',{},fakeFetch);
  assert.equal(result.sets.length,1);
  assert.equal(result.invalid.length,1);
  const broken=async()=>({ok:true,json:async()=>[{SetID:'bad'}]});
  await assert.rejects(searchBeatmapsWithSource('broken',{},broken),
    /all beatmap mirrors failed.*invalid beatmap data.*Invalid beatmapset ID/);
});
