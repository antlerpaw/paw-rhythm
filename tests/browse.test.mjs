import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {buildSearchUrl,normalizeSet,filterSets,sortSets,searchBeatmaps,
  statusLabel,downloadUrl,previewUrl,coverUrl,officialUrl,formatPlays}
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
  assert.equal(downloadUrl(2534222),'https://osu.direct/api/d/2534222');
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
    searchBeatmaps('x',{},{ok:false,status:503,json:async()=>[]}&&
      (async()=>({ok:false,status:503,json:async()=>[]}))),
    /HTTP 503/);
});

test('index ships browse search, filters, cards and local download',()=>{
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  for(const id of ['browse','browseSearch','browseMode','browseStatus',
    'browseSort','browseBtn','browseResults','browseStatusLine','menuBrowse'])
    assert.match(html,new RegExp('id="'+id+'"'),id);
  for(const label of ['Browse beatmaps','Download and play','Preview',
    'Rockefeller Street','osu.direct'])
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
