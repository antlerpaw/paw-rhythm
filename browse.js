// Beatmap browsing and local download for Paw Rhythm.
//
// Layout structure studied from the osu! beatmap listing flow in the
// ppy/osu FOSS project (MIT licence): search box, mode and status
// filters, sort, beatmapset cards with cover, title, artist, mapper,
// difficulty stars, plays and favourites, audio preview, then download
// into the local library. All code, names and artwork here are original.
//
// Data source: the public osu.direct mirror API (no login, no key).
// The official osu! API v2 beatmapset search needs OAuth credentials,
// and official downloads need a logged in session, so Paw Rhythm never
// bypasses a login and never scrapes pages. One search request per
// user search, debounced and cached in the page, amount capped.
// Beatmaps are downloaded by the player into their own browser library
// and played locally. Nothing is redistributed by this repository:
// no beatmaps, music, covers or previews are stored here, cover and
// preview are hotlinked from the official public CDN at runtime, and
// every card links back to the official beatmap page.
export const BROWSE_API='https://osu.direct/api/search';
export const BROWSE_DOWNLOAD='https://osu.direct/api/d/';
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
export function downloadUrl(setId){return BROWSE_DOWNLOAD+Number(setId)}
export function previewUrl(setId){return 'https://b.ppy.sh/preview/'+Number(setId)+'.mp3'}
export function coverUrl(setId){
  return 'https://assets.ppy.sh/beatmaps/'+Number(setId)+'/covers/cover.jpg';
}
export function officialUrl(setId){
  return 'https://osu.ppy.sh/beatmapsets/'+Number(setId);
}
export function normalizeSet(raw={}){
  const diffs=(raw.ChildrenBeatmaps||[]).map(d=>({
    id:d.BeatmapID,name:d.DiffName||'Normal',mode:d.Mode|0,
    stars:Math.round((d.DifficultyRating||0)*100)/100,
    length:d.TotalLength|0,plays:d.Playcount|0,bpm:d.BPM||0,
    ar:d.AR,od:d.OD,cs:d.CS,hp:d.HP,
  })).sort((a,b)=>a.stars-b.stars);
  return {
    id:raw.SetID,title:raw.Title||'Untitled',artist:raw.Artist||'Unknown artist',
    creator:raw.Creator||'Unknown mapper',source:raw.Source||'',
    status:raw.RankedStatus,statusLabel:statusLabel(raw.RankedStatus),
    favourites:raw.Favourites|0,hasVideo:!!raw.HasVideo,
    submitted:raw.SubmittedDate||'',updated:raw.LastUpdate||'',
    plays:diffs.reduce((sum,d)=>sum+d.plays,0),
    maxStars:diffs.length?Math.max(...diffs.map(d=>d.stars)):0,
    difficulties:diffs,
    cover:coverUrl(raw.SetID),preview:previewUrl(raw.SetID),
    download:downloadUrl(raw.SetID),official:officialUrl(raw.SetID),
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
export async function searchBeatmaps(query,options={},fetchFn=fetch){
  const q=String(query||'').trim();
  if(!q)return [];
  const response=await fetchFn(buildSearchUrl(q,options),{
    headers:{Accept:'application/json'},
    signal:options.signal,
  });
  if(!response.ok)throw new Error('Beatmap search failed with HTTP '+response.status);
  const data=await response.json();
  if(!Array.isArray(data))throw new Error('Beatmap search returned no list');
  return sortSets(filterSets(data.map(normalizeSet),options),options.sort);
}
export function formatPlays(plays){
  const n=Number(plays)||0;
  if(n>=1000000)return (n/1000000).toFixed(1).replace(/\.0$/,'')+'M';
  if(n>=1000)return (n/1000).toFixed(1).replace(/\.0$/,'')+'k';
  return String(n);
}
