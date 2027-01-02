// Standalone rhythm web port helpers. Layout and mechanics numbers studied
// from ppy/osu FOSS (MIT) and osu wiki. Original code and assets only.
export const PORT_SETTINGS_KEY='paw-rhythm-settings';
export const PORT_SCORES_KEY='paw-rhythm-scores';
export const PLAYER_DATA_MAX_BYTES=2*1024*1024;
const PORT_DATA_VERSION=1;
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
const SETTINGS_FIELDS=['offsetMs','volume','cursor','key1','key2','donKey','katKey','backgroundDim','maniaKeys','maniaSpeed','musicOn','hitsoundsOn'];
const SCORE_FIELDS=['score','accuracy','grade','maxCombo','date'];
function exactKeys(value,keys,label){
 if(!value||typeof value!=='object'||Array.isArray(value))throw new TypeError(`${label} must be an object`);
 for(const key of Object.keys(value))if(!keys.includes(key))throw new TypeError(`${label} has unknown field: ${key}`);
 for(const key of keys)if(!Object.hasOwn(value,key))throw new TypeError(`${label} is missing field: ${key}`);
}
function validateSettings(value){
 exactKeys(value,SETTINGS_FIELDS,'settings');
 if(!Number.isFinite(value.offsetMs)||value.offsetMs < -500||value.offsetMs>500)throw new TypeError('settings.offsetMs is invalid');
 for(const k of ['volume','backgroundDim'])if(!Number.isFinite(value[k])||value[k]<0||value[k]>1)throw new TypeError(`settings.${k} is invalid`);
 if(!Number.isInteger(value.maniaKeys)||value.maniaKeys<0||value.maniaKeys>10)throw new TypeError('settings.maniaKeys is invalid');
 if(!Number.isInteger(value.maniaSpeed)||value.maniaSpeed<8||value.maniaSpeed>40)throw new TypeError('settings.maniaSpeed is invalid');
 if(value.cursor!=='pure'&&value.cursor!=='snake')throw new TypeError('settings.cursor is invalid');
 for(const k of ['key1','key2','donKey','katKey'])if(typeof value[k]!=='string'||value[k].length<1||value[k].length>32)throw new TypeError(`settings.${k} is invalid`);
 for(const k of ['musicOn','hitsoundsOn'])if(typeof value[k]!=='boolean')throw new TypeError(`settings.${k} is invalid`);
}
function validateScore(value,label){
 exactKeys(value,SCORE_FIELDS,label);
 if(!Number.isFinite(value.score)||value.score<0)throw new TypeError(`${label}.score is invalid`);
 if(!Number.isFinite(value.accuracy)||value.accuracy<0||value.accuracy>100)throw new TypeError(`${label}.accuracy is invalid`);
 if(!Number.isFinite(value.maxCombo)||value.maxCombo<0)throw new TypeError(`${label}.maxCombo is invalid`);
 if(!Number.isFinite(value.date)||value.date<0)throw new TypeError(`${label}.date is invalid`);
 if(typeof value.grade!=='string'||!value.grade.length||value.grade.length>8)throw new TypeError(`${label}.grade is invalid`);
}
function validateFavorites(value){
 if(!Array.isArray(value)||value.length>10000||value.some(key=>typeof key!=='string'||!key.length||key.length>4096))throw new TypeError('favorites is invalid');
}
export function exportPlayerData(settings, scores, favorites){
 const cleanSettings=normalizePortSettings(settings);validateSettings(cleanSettings);
 if(!scores||typeof scores!=='object'||Array.isArray(scores))throw new TypeError('scores must be an object');
 for(const [key,rows] of Object.entries(scores)){
  if(!key||key.length>512||!Array.isArray(rows)||rows.length>100)throw new TypeError(`scores.${key} is invalid`);
  rows.forEach((row,i)=>validateScore(row,`scores.${key}[${i}]`));
 }
 if(favorites!==undefined)validateFavorites(favorites);
 const text=JSON.stringify({format:'paw-rhythm-player-data',version:favorites===undefined?PORT_DATA_VERSION:2,settings:cleanSettings,scores,...(favorites===undefined?{}:{favorites:[...new Set(favorites)]})});
 if(new TextEncoder().encode(text).byteLength>PLAYER_DATA_MAX_BYTES)throw new RangeError('Player data file exceeds size limit');
 return text;
}
export function importPlayerData(text){
 if(typeof text!=='string')throw new TypeError('Player data must be text');
 if(new TextEncoder().encode(text).byteLength>PLAYER_DATA_MAX_BYTES)throw new RangeError('Player data file exceeds size limit');
 let data;try{data=JSON.parse(text)}catch{throw new SyntaxError('Player data is not valid JSON')}
 if(!data||data.format!=='paw-rhythm-player-data'||![PORT_DATA_VERSION,2].includes(data.version))throw new TypeError('Unsupported player data format or version');
 exactKeys(data,data.version===2?['format','version','settings','scores','favorites']:['format','version','settings','scores'],'player data');
 if(data.version===2)validateFavorites(data.favorites);
 validateSettings(data.settings);
 if(!data.scores||typeof data.scores!=='object'||Array.isArray(data.scores))throw new TypeError('scores must be an object');
 const keys=Object.keys(data.scores);if(keys.length>10000)throw new RangeError('Too many score groups');
 for(const key of keys){const rows=data.scores[key];if(!key||key.length>512||!Array.isArray(rows)||rows.length>100)throw new TypeError(`scores.${key} is invalid`);rows.forEach((row,i)=>validateScore(row,`scores.${key}[${i}]`))}
 return{settings:{...data.settings},scores:Object.fromEntries(keys.map(k=>[k,data.scores[k].map(row=>({...row}))])),...(data.version===2?{favorites:[...new Set(data.favorites)]}:{})};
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
