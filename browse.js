// Beatmap browsing and local download for Paw Rhythm.
//
// Layout structure studied from the osu! beatmap listing flow in the
// ppy/osu FOSS project (MIT licence): search box, mode and status
// filters, sort, beatmapset cards with cover, title, artist, mapper,
// difficulty stars, plays and favourites, audio preview, then download
// into the local library. All code, names and artwork here are original.
//
// Data sources: public beatmap mirror APIs (no login, no key), tried
// in order with a hard timeout each: hinai, catboy.best, then
// osu.direct. A mirror that hangs, errors or returns nothing for the
// filters falls through to the next one, so search can never sit on
// "Searching..." forever the way a single no-timeout fetch to a slow
// osu.direct did on a real phone (2026-12-26, Freedom Dive). The
// official osu! API v2 beatmapset search needs OAuth credentials,
// and official downloads need a logged in session, so Paw Rhythm never
// bypasses a login and never scrapes pages. One search at a time,
// debounced and cached in the page, amount capped.
// Beatmaps are downloaded by the player into their own browser library
// and played locally. Nothing is redistributed by this repository:
// no beatmaps, music, covers or previews are stored here, cover and
// preview are hotlinked from the official public CDN at runtime, and
// every card links back to the official beatmap page.
export const BROWSE_MIRRORS=[
  {name:'hinai mirror',api:'https://mirror.hinamizawa.ai/api/v1/hinai/search',
   download:'https://mirror.hinamizawa.ai/api/v1/hinai/d/'},
  {name:'catboy.best mirror',api:'https://catboy.best/api/search',
   download:'https://catboy.best/d/'},
  {name:'osu.direct mirror',api:'https://osu.direct/api/search',
   download:'https://osu.direct/api/d/'},
];
export const BROWSE_API=BROWSE_MIRRORS[0].api;
export const BROWSE_DOWNLOAD=BROWSE_MIRRORS[0].download;
export const BROWSE_TIMEOUT_MS=8000;
export const BROWSE_DOWNLOAD_TIMEOUT_MS=45000;
export const BROWSE_MAX_AMOUNT=24;
export const BROWSE_MODES=[
  {id:-1,label:'All modes'},{id:0,label:'Standard'},{id:1,label:'Taiko'},
  {id:2,label:'Catch'},{id:3,label:'Mania'},
];
export const BROWSE_STATUSES=[
  {id:'any',label:'Any status'},{id:1,label:'Ranked'},
  {id:4,label:'Loved'},{id:3,label:'Qualified'},
  {id:0,label:'Pending'},{id:-2,label:'Graveyard'},
];
export const BROWSE_SORTS=[
  {id:'relevance',label:'Relevance'},{id:'favourites',label:'Favourites'},
  {id:'plays',label:'Plays'},{id:'newest',label:'Newest'},
  {id:'stars',label:'Star rating'},
];
export function statusLabel(status){
  return {'-2':'Graveyard','-1':'WIP','0':'Pending','1':'Ranked',
    '2':'Approved','3':'Qualified','4':'Loved'}[status]||'Unknown';
}
export function modeLabel(mode){
  return ['Standard','Taiko','Catch','Mania'][mode]||'Standard';
}
export function buildSearchUrl(query,{mode=-1,status='any',amount=BROWSE_MAX_AMOUNT,apiBase=BROWSE_API}={}){
  const params=new URLSearchParams();
  params.set('query',String(query||'').trim());
  params.set('amount',String(Math.max(1,Math.min(BROWSE_MAX_AMOUNT,amount|0||BROWSE_MAX_AMOUNT))));
  if(Number(mode)>=0)params.set('mode',String(Number(mode)));
  if(status!=='any'&&status!==''&&status!==null&&status!==undefined)
    params.set('status',String(status));
  return String(apiBase||BROWSE_API)+'?'+params.toString();
}
function positiveId(value,label='beatmapset ID'){
  const n=typeof value==='number'?value:Number(value);
  if(!Number.isSafeInteger(n)||n<=0)throw new Error('Invalid '+label);
  return n;
}
function finiteNumber(value,fallback=0){
  if(value===''||value===null||value===undefined)return fallback;
  const n=Number(value);
  return Number.isFinite(n)?n:fallback;
}
function nonnegativeInt(value,fallback=0){
  const n=finiteNumber(value,fallback);
  return n>=0?Math.floor(n):fallback;
}
export function downloadUrls(setId,mirrors=BROWSE_MIRRORS){
  const id=positiveId(setId);
  if(!Array.isArray(mirrors)||mirrors.some(m=>!m||typeof m.download!=='string'))
    throw new Error('Invalid beatmap download mirrors');
  return mirrors.map(m=>m.download+id);
}
export function downloadUrl(setId){return downloadUrls(setId)[0]}
export function previewUrl(setId){return 'https://b.ppy.sh/preview/'+positiveId(setId)+'.mp3'}
export function coverUrl(setId){
  return 'https://assets.ppy.sh/beatmaps/'+positiveId(setId)+'/covers/cover.jpg';
}
export function officialUrl(setId){
  return 'https://osu.ppy.sh/beatmapsets/'+positiveId(setId);
}
export function normalizeSet(raw={}){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))
    throw new Error('Invalid beatmapset: expected an object');
  const id=positiveId(raw.SetID,'beatmapset ID');
  if(raw.ChildrenBeatmaps!==undefined&&!Array.isArray(raw.ChildrenBeatmaps))
    throw new Error('Invalid beatmapset '+id+': difficulties must be a list');
  const diffs=[];
  for(const [index,d] of (raw.ChildrenBeatmaps||[]).entries()){
    if(!d||typeof d!=='object'||Array.isArray(d))continue;
    const mode=Number(d.Mode);
    if(!Number.isSafeInteger(mode)||mode<0||mode>3)continue;
    const diffId=Number(d.BeatmapID);
    if(!Number.isSafeInteger(diffId)||diffId<=0)continue;
    diffs.push({id:diffId,name:typeof d.DiffName==='string'&&d.DiffName.trim()?d.DiffName:'Normal',mode,
      stars:Math.round(Math.max(0,finiteNumber(d.DifficultyRating))*100)/100,
      length:nonnegativeInt(d.TotalLength),plays:nonnegativeInt(d.Playcount??d.PlayCount),bpm:Math.max(0,finiteNumber(d.BPM)),
      ar:finiteNumber(d.AR),od:finiteNumber(d.OD),cs:finiteNumber(d.CS),hp:finiteNumber(d.HP),_index:index});
  }
  diffs.sort((a,b)=>a.stars-b.stars||a._index-b._index);
  diffs.forEach(d=>delete d._index);
  if(!diffs.length)throw new Error('Invalid beatmapset '+id+': no valid difficulties');
  const favourites=nonnegativeInt(raw.Favourites??raw.FavoriteCount);
  const submitted=raw.SubmittedDate||raw.LastUpdate||'';
  return {
    id,title:typeof raw.Title==='string'&&raw.Title.trim()?raw.Title:'Untitled',artist:typeof raw.Artist==='string'&&raw.Artist.trim()?raw.Artist:'Unknown artist',
    creator:raw.Creator||'Unknown mapper',source:raw.Source||'',
    status:raw.RankedStatus,statusLabel:statusLabel(raw.RankedStatus),
    favourites,hasVideo:!!raw.HasVideo,
    submitted:typeof submitted==='string'?submitted:'',updated:typeof raw.LastUpdate==='string'?raw.LastUpdate:'',
    plays:diffs.reduce((sum,d)=>sum+d.plays,0),
    maxStars:diffs.length?Math.max(...diffs.map(d=>d.stars)):0,
    difficulties:diffs,
    cover:coverUrl(raw.SetID),preview:previewUrl(raw.SetID),
    download:downloadUrl(raw.SetID),downloads:downloadUrls(raw.SetID),
    official:officialUrl(raw.SetID),
  };
}
export function filterSets(sets,{mode=-1,status='any'}={}){
  return sets.filter(s=>{
    if(status!=='any'&&Number(s.status)!==Number(status))return false;
    if(Number(mode)>=0&&!s.difficulties.some(d=>d.mode===Number(mode)))return false;
    return true;
  });
}
export function sortSets(sets,sort='relevance'){
  const list=[...sets];
  if(sort==='favourites')list.sort((a,b)=>b.favourites-a.favourites);
  else if(sort==='plays')list.sort((a,b)=>b.plays-a.plays);
  else if(sort==='stars')list.sort((a,b)=>b.maxStars-a.maxStars);
  else if(sort==='newest')
    list.sort((a,b)=>String(b.submitted).localeCompare(String(a.submitted)));
  return list;
}
export async function fetchWithTimeout(url,{signal,timeoutMs=BROWSE_TIMEOUT_MS,
    headers,fetchFn=fetch}={}){
  const controller=new AbortController();
  const onAbort=()=>controller.abort(signal?.reason);
  if(signal?.aborted)onAbort();
  else signal?.addEventListener?.('abort',onAbort,{once:true});
  let timer=null;
  const timeout=new Promise((_,reject)=>{
    timer=setTimeout(()=>{
      controller.abort();
      const err=new Error('timed out after '+Math.round(timeoutMs/1000)+'s');
      err.name='TimeoutError';reject(err);
    },timeoutMs);
  });
  try{
    return await Promise.race([
      fetchFn(url,{headers,signal:controller.signal}),timeout]);
  }finally{
    clearTimeout(timer);
    signal?.removeEventListener?.('abort',onAbort);
  }
}
function abortError(signal){
  const err=new Error('Search cancelled');
  err.name='AbortError';
  if(signal?.reason&&signal.reason.name==='AbortError')return signal.reason;
  return err;
}
export async function searchBeatmapsWithSource(query,options={},fetchFn=fetch){
  const q=String(query||'').trim();
  if(!q)return {sets:[],source:null};
  const mirrors=options.mirrors||(options.apiBase
    ?[{name:'custom mirror',api:options.apiBase,
       download:options.downloadBase||BROWSE_DOWNLOAD}]
    :BROWSE_MIRRORS);
  const failures=[];
  let emptySource=null;
  for(let i=0;i<mirrors.length;i++){
    const mirror=mirrors[i];
    if(options.signal?.aborted)throw abortError(options.signal);
    options.onMirror?.(mirror,i,mirrors.length);
    try{
      const response=await fetchWithTimeout(
        buildSearchUrl(q,{...options,apiBase:mirror.api}),
        {headers:{Accept:'application/json'},signal:options.signal,
         timeoutMs:options.timeoutMs??BROWSE_TIMEOUT_MS,fetchFn});
      if(options.signal?.aborted)throw abortError(options.signal);
      if(!response.ok)throw new Error('HTTP '+response.status);
      let data;
      try{data=await response.json()}
      catch{throw new Error('returned invalid JSON')}
      if(!Array.isArray(data))throw new Error('returned no list');
      const sets=[],invalid=[];
      data.forEach((raw,index)=>{
        try{sets.push(normalizeSet(raw))}
        catch(err){invalid.push('result '+(index+1)+': '+err.message)}
      });
      const validSets=sortSets(filterSets(sets,options),options.sort);
      if(validSets.length)return {sets:validSets,source:mirror.name,invalid};
      if(invalid.length)throw new Error('invalid beatmap data ('+invalid.join('; ')+')');
      emptySource=mirror.name;
    }catch(err){
      if(options.signal?.aborted)throw abortError(options.signal);
      failures.push(mirror.name+' '+err.message);
    }
  }
  if(emptySource)return {sets:[],source:emptySource};
  throw new Error('all beatmap mirrors failed ('+failures.join('; ')+')');
}
export async function searchBeatmaps(query,options={},fetchFn=fetch){
  const {sets}=await searchBeatmapsWithSource(query,options,fetchFn);
  return sets;
}
export function formatPlays(plays){
  const n=Number(plays)||0;
  if(n>=1000000)return (n/1000000).toFixed(1).replace(/\.0$/,'')+'M';
  if(n>=1000)return (n/1000).toFixed(1).replace(/\.0$/,'')+'k';
  return String(n);
}
