// Music Pass songs: Pawverse pass rewards playable in Paw Rhythm.
// Both games live on antlerpaw.github.io, so localStorage is shared:
// Pawverse shop.js claims write cosmetics "music:<name>" into the
// "pawverse" save, this module reads them back. Cross-origin hosts get
// the same unlocks via ?unlock=paw-night,mofumofu-rave,aurora-anthem
// (ids only, cosmetic, nothing of value). All songs/charts original synth.
import {finalizeMap} from './rhythm.js';
export const PAWVERSE_SAVE_KEY='pawverse';
export const MUSIC_PASS_SONGS=[
 {id:'paw-night',name:'Paw Night Song',title:'Paw Night',version:'Music Pass T5 Free',
  tier:5,track:'free',bpm:112,step:535,
  melody:[440,0,523.25,0,659.25,0,523.25,0,587.33,0,659.25,0,783.99,0,659.25,0,
          440,0,523.25,0,659.25,0,587.33,0,523.25,0,440,0,392,0,440,0],
  diff:{hp:4,cs:3.5,od:5,ar:7,sliderMultiplier:1.3,sliderTickRate:1}},
 {id:'mofumofu-rave',name:'Mofumofu Rave Song',title:'Mofumofu Rave',version:'Music Pass T2 Premium',
  tier:2,track:'premium',bpm:140,step:429,
  melody:[659.25,783.99,1046.5,783.99,880,1046.5,1318.5,1046.5,
          587.33,739.99,880,739.99,783.99,987.77,1174.7,987.77,
          659.25,783.99,1046.5,783.99,880,1046.5,1318.5,1568,
          1046.5,880,783.99,659.25,587.33,659.25,783.99,880],
  diff:{hp:5,cs:4,od:6.5,ar:8.5,sliderMultiplier:1.5,sliderTickRate:1}},
 {id:'aurora-anthem',name:'Aurora Anthem',title:'Aurora Anthem',version:'Music Pass T9 Premium',
  tier:9,track:'premium',bpm:128,step:469,
  melody:[523.25,659.25,783.99,1046.5,987.77,783.99,659.25,783.99,
          587.33,739.99,880,1174.7,1046.5,880,739.99,880,
          523.25,659.25,783.99,1046.5,1318.5,1046.5,987.77,783.99,
          880,783.99,659.25,587.33,523.25,0,659.25,0],
  diff:{hp:6,cs:4.5,od:7.5,ar:9,sliderMultiplier:1.6,sliderTickRate:1}},
];
export const passSongById=id=>MUSIC_PASS_SONGS.find(s=>s.id===id)||null;
// Unlock check against a Pawverse save object (cosmetics from claimTier,
// claimed tiers as fallback for saves from before cosmetics existed).
export function unlockedPassSongs(save){
  if(!save||typeof save!=='object')return[];
  const cos=Array.isArray(save.cosmetics)?save.cosmetics:[];
  const st=save.passes?.music||{};
  return MUSIC_PASS_SONGS.filter(s=>
    cos.includes('music:'+s.name)||
    (s.track==='free'?(st.claimedFree||[]):(st.claimedPremium||[])).includes(s.tier)
  ).map(s=>s.id);
}
export function readPawverseSave(storage){
  try{return JSON.parse(storage?.getItem(PAWVERSE_SAVE_KEY)||'null')}catch(e){return null}
}
// Music XP back into the Pawverse save so playing Paw Rhythm levels the
// Music Pass (xpSource promise in shop.js). Returns XP granted.
export function grantMusicXp(storage,grade,acc){
  const save=readPawverseSave(storage); if(!save)return 0;
  const xp=grade==='F'?10:40+Math.round((acc||0)/5)+(grade.startsWith('S')?30:0);
  save.xp=(save.xp||0)+xp; save.modeXp=save.modeXp||{};
  save.modeXp.music=(save.modeXp.music||0)+xp;
  try{storage.setItem(PAWVERSE_SAVE_KEY,JSON.stringify(save))}catch(e){return 0}
  return xp;
}
const SPOTS=[[128,110],[256,80],[384,110],[384,240],[256,300],[128,240],
  [110,150],[200,110],[312,110],[402,150],[402,270],[312,320],[200,320],[110,270],
  [180,190],[332,190]];
export function passSongMap(id){
  const s=passSongById(id); if(!s)return null;
  const objects=[];let t=1200;
  s.melody.forEach((f,i)=>{
    if(!f){t+=s.step;return}
    const [x,y]=SPOTS[i%SPOTS.length];
    objects.push({x,y,time:t,type:i%8===0?5:1,kind:'circle',newCombo:i%8===0,
      hitSound:i%8===0?4:i%4===2?2:0});
    t+=s.step;
  });
  objects.push({x:110,y:270,time:t+200,type:6,kind:'slider',newCombo:true,curveType:'B',
    points:[{x:110,y:270},{x:200,y:150},{x:312,y:150},{x:402,y:270}],slides:1,length:420});
  t+=2400;
  objects.push({x:256,y:192,time:t,type:12,kind:'spinner',newCombo:true,endTime:t+3000});
  return finalizeMap({meta:{Artist:'Antler & Paw Labs',Title:s.title+' (original)',
      Version:s.version,Creator:'Antler & Paw Labs'},
    difficulty:s.diff,timing:[{time:0,beatLength:60000/s.bpm,uninherited:true}],
    objects,breaks:[],comboColors:[],audioFile:'',mode:0,audioLeadIn:0,
    stackLeniency:.7,countdown:1,passSong:s.id});
}

// Music Pass cosmetics (all 20 rewards, names mirror Pawverse shop.js).
// Original procedural colours only, no copied assets. Equipped wrap,
// banner, style and skin tint combo colours in game; trail already
// tints the cursor via PawLocker; emote shows on the results screen.
export const MUSIC_COSMETICS=[
 ['Beat Banner','banner','#22d3ee'],['Head Bob Emote','emote','#f0abfc'],
 ['Note Trail','trail','#38bdf8'],['Paw Night Song','song','#818cf8'],
 ['Neon Headphones','style','#22d3ee'],['Combo Banner','banner','#facc15'],
 ['Air Drum Emote','emote','#fb923c'],['Rainbow Beat Trail','trail','#e879f9'],
 ['Laser Visor','style','#f472b6'],['Mofumofu Rave Song','song','#f0abfc'],
 ['DJ Paw Emote','emote','#a78bfa'],['Equalizer Wrap','wrap','#34d399'],
 ['Bass Drop Trail','trail','#8b5cf6'],['SS Banner','banner','#fde68a'],
 ['Encore Emote','emote','#fda4af'],['Aurora Anthem','song','#6ee7b7'],
 ['Neon Beat skin','skin','#22d3ee'],
].map(([name,kind,color])=>({name,kind,color,id:'music:'+name}));
export function musicCosmetics(save){
 if(!save||typeof save!=='object')return[];
 const owned=new Set(Array.isArray(save.cosmetics)?save.cosmetics:[]);
 const loadout=save.loadout&&typeof save.loadout==='object'?save.loadout:{};
 const equipped=new Set(Object.values(loadout));
 if(save.equipped==='neonbeat')equipped.add('music:Neon Beat skin');
 return MUSIC_COSMETICS.filter(c=>owned.has(c.id)||
  (c.name==='Neon Beat skin'&&save.equipped==='neonbeat'))
  .map(c=>({...c,equipped:equipped.has(c.id)}));
}
// Combo palette: equipped cosmetic colours first, then the base skin
// colours, deduped. Imported .osk colours still win in index.html.
export function passComboColors(save,base=[]){
 const tint=musicCosmetics(save).filter(c=>c.equipped&&
  ['wrap','banner','style','skin','trail'].includes(c.kind)).map(c=>c.color);
 return [...new Set([...tint,...base])];
}
export function equippedEmote(save){
 return musicCosmetics(save).find(c=>c.kind==='emote'&&c.equipped)?.name||null;
}
