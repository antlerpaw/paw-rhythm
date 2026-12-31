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
export function scoreKey(map,mods=[],mode='standard'){return [mode,map?.title||'map',map?.version||'Normal',[...mods].sort().join('')].join('|')}
export function addLocalScore(list,entry,limit=10){return [...(list||[]),entry].sort((a,b)=>b.score-a.score).slice(0,limit)}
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
