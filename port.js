// Standalone rhythm web port helpers. Layout and mechanics numbers studied
// from ppy/osu FOSS (MIT) and osu wiki. Original code and assets only.
export const PORT_SETTINGS_KEY='paw-rhythm-settings';
export const PORT_SCORES_KEY='paw-rhythm-scores';
export function defaultPortSettings(){return{offsetMs:0,volume:.8,cursor:'pure',key1:'KeyZ',key2:'KeyX',donKey:'KeyF',katKey:'KeyJ',backgroundDim:.7}}
export function parseStoredJson(storage,key,fallback){
 try{const value=storage?.getItem(key);return value==null||value===''?fallback:JSON.parse(value)}catch{return fallback}
}
function finiteInRange(value,fallback,min,max){
 const n=typeof value==='number'||typeof value==='string'&&value.trim()!==''?Number(value):NaN;
 return Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;
}
export function normalizePortSettings(raw={}){const d=defaultPortSettings();if(!raw||typeof raw!=='object'||Array.isArray(raw))raw={};return{...d,...raw,
 offsetMs:finiteInRange(raw.offsetMs,d.offsetMs,-500,500),
 volume:finiteInRange(raw.volume,d.volume,0,1),
 backgroundDim:finiteInRange(raw.backgroundDim,d.backgroundDim,0,1),
 maniaKeys:finiteInRange(raw.maniaKeys,0,0,10),maniaSpeed:finiteInRange(raw.maniaSpeed,20,8,40),
 musicOn:typeof raw.musicOn==='boolean'?raw.musicOn:true,hitsoundsOn:typeof raw.hitsoundsOn==='boolean'?raw.hitsoundsOn:true,
 cursor:raw.cursor==='snake'?'snake':'pure'}}
// Parse and serialize the game-facing shareable select options in one place.
// Numeric fields require a complete finite number; parseFloat's prefix
// acceptance made values like "1.7oops" silently look valid.
export function normalizeDeepLinkOptions(params, saved={}){
 const get=(key)=>params instanceof URLSearchParams?params.get(key):null;
 const numeric=(value)=>value!==null&&value.trim()!==''&&Number.isFinite(Number(value))?Number(value):null;
 const finiteSaved=(value)=>value!==null&&value!==undefined&&String(value).trim()!==''&&Number.isFinite(Number(value))?Number(value):null;
 const da={ar:9,od:8,cs:4,hp:5};
 if(saved.da&&typeof saved.da==='object')for(const k of Object.keys(da)){
  const n=finiteSaved(saved.da[k]);if(n!==null)da[k]=Math.max(0,Math.min(10,n));
 }
 const daParam=get('da');
 if(daParam!==null){const parts=daParam.split(',');for(let i=0;i<4;i++){
  const n=numeric(parts[i]??null);if(n!==null)da[['ar','od','cs','hp'][i]]=Math.max(0,Math.min(10,n));
 }}
 const rate=numeric(get('rate'))??finiteSaved(saved.rate);
 const ns=numeric(get('ns'))??finiteSaved(saved.ns);
 const mr=get('mr');
 return{mods:get('mods')??saved.mods??'',da,rate:rate===null?null:Math.max(.5,Math.min(2,rate)),
  ns:ns===null?10:Math.max(0,Math.min(50,Math.round(ns))),
  mr:['h','v','both','horizontal','vertical'].includes(mr)?mr:(['h','v','both','horizontal','vertical'].includes(saved.mr)?saved.mr:'horizontal')};
}
export function serializeDeepLinkOptions(options={}){
 const p=new URLSearchParams();
 if(options.mods)p.set('mods',Array.isArray(options.mods)?options.mods.join(','):String(options.mods));
 const da=options.da;
 if(da&&['ar','od','cs','hp'].every(k=>Number.isFinite(Number(da[k]))))p.set('da',['ar','od','cs','hp'].map(k=>String(Math.max(0,Math.min(10,Number(da[k]))))).join(','));
 if(Number.isFinite(Number(options.rate))&&options.rate!==null)p.set('rate',String(Math.max(.5,Math.min(2,Number(options.rate)))));
 if(Number.isFinite(Number(options.ns))&&options.ns!==null)p.set('ns',String(Math.max(0,Math.min(50,Math.round(Number(options.ns))))));
 if(['h','v','both','horizontal','vertical'].includes(options.mr))p.set('mr',options.mr);
 return p.toString();
}
export function scoreKey(map,mods=[],mode='standard'){return [mode,map?.title||'map',map?.version||'Normal',[...mods].sort().join('')].join('|')}
// Keep the local leaderboard usable even when old or manually edited storage
// contains malformed rows. Scores are ranked only when every displayed field
// is finite and within its gameplay domain.
export function addLocalScore(list,entry,limit=10){
 const cap=typeof limit==='number'&&Number.isFinite(limit)?Math.max(0,Math.min(100,Math.floor(limit))):10;
 const valid=(row)=>row&&typeof row==='object'&&!Array.isArray(row)
  &&typeof row.score==='number'&&Number.isFinite(row.score)&&row.score>=0
  &&typeof row.accuracy==='number'&&Number.isFinite(row.accuracy)&&row.accuracy>=0&&row.accuracy<=100
  &&typeof row.grade==='string'&&row.grade.length>0&&row.grade.length<=8
  &&typeof row.maxCombo==='number'&&Number.isFinite(row.maxCombo)&&row.maxCombo>=0
  &&typeof row.date==='number'&&Number.isFinite(row.date)&&row.date>=0;
 if(!cap)return[];
 const rows=Array.isArray(list)?list.filter(valid):[];
 if(valid(entry))rows.push(entry);
 return rows.sort((a,b)=>b.score-a.score||b.accuracy-a.accuracy||b.maxCombo-a.maxCombo||a.date-b.date).slice(0,cap);
}
export function editorObject(kind,x,y,time,endTime){return{kind,x:Math.round(x),y:Math.round(y),time:Math.round(time),endTime:endTime?Math.round(endTime):undefined}}
export function exportOsu({title='Paw Rhythm Edit',artist='Antler and Paw Labs',creator='cwel',version='Normal',bpm=120,objects=[],mode=0}={}){
 const beat=Math.round(60000/bpm);const lines=['osu file format v14','','[General]','AudioFilename: ',`Mode: ${mode}`,'','[Metadata]',
 `Title:${title}`,`Artist:${artist}`,`Creator:${creator}`,`Version:${version}`,'','[Difficulty]','HPDrainRate:5','CircleSize:4','OverallDifficulty:6','ApproachRate:8','SliderMultiplier:1.4','SliderTickRate:1','','[TimingPoints]',`0,${beat},4,1,0,80,1,0`,'','[HitObjects]'];
 for(const o of [...objects].sort((a,b)=>a.time-b.time)){
  if(o.kind==='slider')lines.push(`${o.x},${o.y},${o.time},2,0,L|${Math.min(512,o.x+120)}:${o.y},1,120`);
  else if(o.kind==='spinner')lines.push(`256,192,${o.time},8,0,${o.endTime||o.time+2000}`);
  else lines.push(`${o.x},${o.y},${o.time},1,0`);
 }
 return lines.join('\n')+'\n';
}
export {taikoNotes} from './modes.js';
