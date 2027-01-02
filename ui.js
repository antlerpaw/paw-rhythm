// Rhythm song select, HUD and results layout helpers.
// Layout structure studied from the ppy/osu FOSS client (MIT licence):
// beatmap information panel, difficulty carousel on the right, mods along
// the bottom, score and accuracy top right, health top left, combo bottom
// left, and a results panel with grade, counts and accuracy. All artwork,
// names and code here are original to Paw Rhythm. No osu! assets, skins,
// beatmaps, music or branding are copied or redistributed.
export const RHYTHM_MODS=[
  {id:'EZ',label:'Easy'},{id:'NF',label:'No Fail'},
  {id:'HT',label:'Half Time'},{id:'DC',label:'Daycore'},{id:'HR',label:'Hard Rock'},
  {id:'DT',label:'Double Time'},{id:'NC',label:'Nightcore'},{id:'HD',label:'Hidden'},{id:'FL',label:'Flashlight'},
  {id:'SD',label:'Sudden Death'},{id:'PF',label:'Perfect'},{id:'SO',label:'Spun Out'},
  {id:'RX',label:'Relax'},{id:'AP',label:'Autopilot'},
  {id:'AT',label:'Autoplay'},{id:'FI',label:'Fade In'},
  {id:'AC',label:'Accuracy Challenge'},{id:'MR',label:'Mirror'},
  {id:'RD',label:'Random'},{id:'HO',label:'Hold Off'},
  {id:'MU',label:'Muted'},{id:'BR',label:'Barrel Roll'},
  {id:'ST',label:'Strict Tracking'},{id:'SW',label:'Swap'},
  {id:'SV',label:'Score V2'},
  {id:'FR',label:'Freeze Frame'},
  {id:'BU',label:'Bubbles'},
  {id:'GR',label:'Grow'},
  {id:'DF',label:'Deflate'},
  {id:'TC',label:'Traceable'},
  {id:'WG',label:'Wiggle'},
  {id:'DP',label:'Depth'},
  {id:'RP',label:'Repel'},
  {id:'MG',label:'Magnetised'},
  {id:'CN',label:'Cinema'},
  {id:'SY',label:'Synesthesia'},
  {id:'BL',label:'Blinds'},
  {id:'SI',label:'Spin In'},
  {id:'AL',label:'Alternate'},{id:'SG',label:'Single Tap'},
  {id:'IN',label:'Invert'},{id:'NR',label:'No Release'},
  {id:'CO',label:'Cover'},{id:'NP',label:'No Spin'},
  {id:'1K',label:'1 Key'},{id:'2K',label:'2 Keys'},
  {id:'3K',label:'3 Keys'},{id:'4K',label:'4 Keys'},
  {id:'5K',label:'5 Keys'},{id:'6K',label:'6 Keys'},
  {id:'7K',label:'7 Keys'},{id:'8K',label:'8 Keys'},
  {id:'9K',label:'9 Keys'},{id:'10K',label:'10 Keys'},
  {id:'AD',label:'Approach Different'},
  {id:'WU',label:'Wind Up'},
  {id:'WD',label:'Wind Down'},
  {id:'AS',label:'Adaptive Speed'},
  {id:'BM',label:'Bloom'},
  {id:'DA',label:'Difficulty Adjust'},
  {id:'TD',label:'Touch Device'},
  {id:'RF',label:'Rotten Fruits'},
  {id:'CL',label:'Classic'},
  {id:'TP',label:'Target Practice'},
  {id:'FF',label:'Floating Fruits'},
  {id:'MF',label:'Moving Fast'},
  {id:'SR',label:'Simplified Rhythm'},
  {id:'CS',label:'Constant Speed'},
  {id:'NS',label:'No Scope'},
  {id:'DS',label:'Dual Stages'},
  {id:'TR',label:'Transform'},
];
// Active mods as a short HUD label in song-select order, so a play
// screenshot proves which mods ran (NS, DT HD, ...). Unknown ids and
// duplicates drop out; no mods means an empty label, never "NM" noise.
export function hudModsLabel(mods=[]){
  const set=new Set(mods);
  return RHYTHM_MODS.filter(m=>set.has(m.id)).map(m=>m.id).join(' ');
}
export function formatScore(score){
  return String(Math.max(0,Math.floor(score||0))).padStart(8,'0');
}
export function formatLength(ms){
  const s=Math.max(0,Math.round((ms||0)/1000));
  return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
}
export function difficultyStars(map){
  const d=map.difficulty||{};
  const density=(map.objects?.length||0)/Math.max(1,(map.durationMs||1000)/1000);
  const stars=.8+(d.ar||5)*.22+(d.od||5)*.18+(d.cs||4)*.12+density*.35;
  return Math.round(Math.min(10,Math.max(.5,stars))*100)/100;
}
export function songEntry(map,source='builtin',index=0){
  return {map,source,index,title:map.title||'Imported beatmap',
    version:map.version||'Normal',artist:map.meta?.Artist||'',
    creator:map.meta?.Creator||'Antler & Paw Labs',
    objects:map.objects?.length||0,length:formatLength(map.durationMs),
    stars:difficultyStars(map)};
}
export function filterSongs(entries,query=''){
  const q=String(query).trim().toLowerCase();
  if(!q)return [...entries];
  return entries.filter(e=>[e.title,e.version,e.artist,e.creator]
    .join(' ').toLowerCase().includes(q));
}
export function carouselOffset(index,selected){
  return index-selected;
}
export function resultRows(counts={}){
  return [
    {label:'300',value:counts.n300||0,className:'hit300'},
    {label:'100',value:counts.n100||0,className:'hit100'},
    {label:'50',value:counts.n50||0,className:'hit50'},
    {label:'Miss',value:counts.nMiss||0,className:'hitmiss'},
  ];
}
export function toggleMod(mods,mod){
  if(!RHYTHM_MODS.some(m=>m.id===mod))return normalizeMods(mods);
  const next=new Set(mods);
  if(next.has(mod))next.delete(mod);
  else{
    if(mod==='DT'){next.delete('HT');next.delete('NC');next.delete('DC')}
    if(mod==='NC'){next.delete('HT');next.delete('DT');next.delete('DC')}
    if(mod==='HT'){next.delete('DT');next.delete('NC');next.delete('DC')}
    if(mod==='DC'){next.delete('HT');next.delete('DT');next.delete('NC')}
    if(mod==='SD'){next.delete('NF');next.delete('PF');next.delete('AC')}
    if(mod==='PF'){next.delete('NF');next.delete('SD');next.delete('AC')}
    if(mod==='NF'){next.delete('SD');next.delete('PF');next.delete('AC')}
    if(mod==='AC'){next.delete('NF');next.delete('SD');next.delete('PF')}
    if(mod==='AP'){next.delete('RX');next.delete('SO');next.delete('AT');next.delete('CN');next.delete('TD')}
    if(mod==='RX'){next.delete('AP');next.delete('AT');next.delete('CN')}
    if(mod==='SO'){next.delete('AP');next.delete('AT');next.delete('CN')}
    if(mod==='AT'){next.delete('RX');next.delete('AP');next.delete('SO');next.delete('WG');next.delete('RP');next.delete('MG');next.delete('CN');next.delete('TD');next.delete('RF')}
    if(mod==='FI'){next.delete('HD');next.delete('CO')}
    if(mod==='HD'){next.delete('FI');next.delete('TC');next.delete('CO')}
    if(mod==='HR'){next.delete('EZ');next.delete('DA')}
    if(mod==='EZ'){next.delete('HR');next.delete('DA')}
    if(mod==='DA'){next.delete('HR');next.delete('EZ')}
    if(mod==='DF'){next.delete('GR');next.delete('TC');next.delete('DP')}
    if(mod==='GR'){next.delete('DF');next.delete('TC');next.delete('DP')}
    if(mod==='TC'){next.delete('HD');next.delete('GR');next.delete('DF')}
    if(mod==='WG'){next.delete('AT');next.delete('CN')}
    if(mod==='DP'){next.delete('GR');next.delete('DF')}
    if(mod==='RP'){next.delete('AT');next.delete('MG');next.delete('CN')}
    if(mod==='MG'){next.delete('AT');next.delete('RP');next.delete('CN')}
    if(mod==='CN'){next.delete('AT');next.delete('RX');next.delete('AP');next.delete('SO');next.delete('WG');next.delete('RP');next.delete('MG');next.delete('TD');next.delete('RF')}
    if(mod==='RF'){next.delete('AT');next.delete('CN')}
    if(mod==='MF'){next.delete('AT');next.delete('CN');next.delete('RX')}
    if(['AT','CN','RX'].includes(mod))next.delete('MF');
    if(mod==='CL')next.delete('ST');
    if(mod==='ST')next.delete('CL');
    if(mod==='TP'){next.delete('SD');next.delete('DA');next.delete('RD');next.delete('AT');next.delete('CN')}
    if(['SD','DA','RD','AT','CN'].includes(mod))next.delete('TP');
    if(mod==='BL')next.delete('FL');
    if(mod==='FL'){next.delete('BL');next.delete('CO');next.delete('BM')}
    if(mod==='BM'){next.delete('FL');next.delete('TD')}
    if(mod==='TD'){next.delete('AT');next.delete('CN');next.delete('AP');next.delete('BM')}
    if(mod==='SI'){next.delete('HD');next.delete('TC');next.delete('GR');next.delete('DF');next.delete('DP')}
    if(['HD','TC','GR','DF','DP'].includes(mod))next.delete('SI');
    if(mod==='AL'){next.delete('SG');next.delete('RX');next.delete('AT');next.delete('CN')}
    if(mod==='SG'){next.delete('AL');next.delete('RX');next.delete('AT');next.delete('CN')}
    if(mod==='RX'||mod==='AT'||mod==='CN'){next.delete('AL');next.delete('SG')}
    if(mod==='IN'){next.delete('HO');next.delete('NR')}
    if(mod==='HO'){next.delete('IN');next.delete('NR')}
    if(mod==='NR'){next.delete('HO');next.delete('IN')}
    if(mod==='CO'){next.delete('FI');next.delete('HD');next.delete('FL')}
    if(mod==='NP')next.delete('SO');
    if(mod==='SO')next.delete('NP');
    if(mod==='TR'){next.delete('WG');next.delete('MG');next.delete('RP');next.delete('FR');next.delete('DP')}
    if(['WG','MG','RP','FR','DP'].includes(mod))next.delete('TR');
    if(mod==='MR')next.delete('HR');
    if(mod==='HR')next.delete('MR');
    if(mod==='NS')next.delete('BM');
    if(mod==='BM')next.delete('NS');
    if(mod==='AD'){next.delete('HD');next.delete('TC');next.delete('GR');next.delete('DF');next.delete('SI')}
    if(['HD','TC','GR','DF','SI'].includes(mod))next.delete('AD');
    if(mod==='WU'){next.delete('DT');next.delete('NC');next.delete('HT');next.delete('DC');next.delete('WD')}
    if(mod==='WD'){next.delete('DT');next.delete('NC');next.delete('HT');next.delete('DC');next.delete('WU')}
    if(['DT','NC','HT','DC'].includes(mod)){next.delete('WU');next.delete('WD');next.delete('AS')}
    if(mod==='AS'){next.delete('DT');next.delete('NC');next.delete('HT');next.delete('DC');next.delete('WU');next.delete('WD');next.delete('AT');next.delete('CN')}
    if(['WU','WD','AT','CN'].includes(mod))next.delete('AS');
    if(['1K','2K','3K','4K','5K','6K','7K','8K','9K','10K'].includes(mod))
      ['1K','2K','3K','4K','5K','6K','7K','8K','9K','10K']
        .forEach(k=>{if(k!==mod)next.delete(k)});
    next.add(mod);
  }
  return next;
}
// Deep links and persisted selections use the same conflict rules as the UI.
export function normalizeMods(mods=[]){
  const known=Array.isArray(mods)?mods:mods instanceof Set?[...mods]:typeof mods==='string'?mods.split(','):[];
  let out=new Set();
  for(const id of known)if(typeof id==='string'&&RHYTHM_MODS.some(m=>m.id===id))out=toggleMod(out,id);
  return out;
}
// Stats screen aggregation over the local score store
// ({key: [{score,accuracy,grade,maxCombo,date}]}), osu! profile style:
// plays, total score, best accuracy, max combo, grade distribution.
// Silver SSH and SH count in their own buckets, like the API grade
// counts, not folded into SS and S.
export function lifetimeStats(all={}){
  const scores=Object.values(all).flat().filter(Boolean);
  const grades={SS:0,SSH:0,S:0,SH:0,A:0,B:0,C:0,D:0,F:0};
  let totalScore=0,bestAccuracy=0,maxCombo=0,accSum=0;
  for(const s of scores){
    totalScore+=s.score||0;accSum+=s.accuracy||0;
    bestAccuracy=Math.max(bestAccuracy,s.accuracy||0);
    maxCombo=Math.max(maxCombo,s.maxCombo||0);
    if(s.grade in grades)grades[s.grade]++;
  }
  return {plays:scores.length,totalScore,bestAccuracy,maxCombo,grades,
    averageAccuracy:scores.length?accSum/scores.length:0,
    maps:Object.keys(all).filter(k=>(all[k]||[]).length).length};
}
export function countBars(counts={}){
  const rows=resultRows(counts);
  const total=rows.reduce((a,r)=>a+r.value,0)||1;
  return rows.map(r=>({...r,percent:Math.round(r.value/total*1000)/10}));
}
// Compare a just-finished play against the existing local leaderboard for
// the same map/mode/mod setup. The result is plain text so the caller can
// add it to the existing results summary without opening another overlay.
export function scoreComparison(previous=[],current={}){
  const rows=(Array.isArray(previous)?previous:[])
    .filter(s=>s&&Number.isFinite(s.score)&&s.score>=0)
    .sort((a,b)=>b.score-a.score);
  if(!rows.length)return 'First local score for this setup.';
  const best=rows[0].score;
  if(current.score>best)return `New local best! +${current.score-best} over your previous best.`;
  if(current.score===best)return 'Tied your local best score.';
  const gap=best-current.score;
  return `Local best: ${formatScore(best)} (${gap} points ahead).`;
}
// Letterboxed 512x384 playfield geometry, with an osu style margin
// around it: osu! centres the 512x384 playfield in a 640x480 screen,
// leaving room for approach rings, which spawn at 3x circle radius and
// reach past the playfield edge for edge objects. Fitting 512x384 to
// the full viewport cut those rings flat at the screen edge (Osaka
// blocker), so the fit reserves PLAYFIELD_MARGIN playfield units on
// each side and the ring paints into the margin and letterbox bands.
// Pointer input inverts this same transform; mapping the full canvas
// rect onto 512x384 makes edge hits drift toward the centre.
export const PLAYFIELD_MARGIN={x:24,y:52};
export function playfieldRect(width,height){
  const scale=Math.min(width/(512+2*PLAYFIELD_MARGIN.x),
    height/(384+2*PLAYFIELD_MARGIN.y));
  return {scale,width:512*scale,height:384*scale,
    offsetX:(width-512*scale)/2,offsetY:(height-384*scale)/2};
}
// Deadspace bands around the letterboxed playfield, thick enough to be
// worth painting (song title, combo, paw pattern) instead of leaving a
// blank strip. Portrait phones get top/bottom bands, wide landscape
// windows get side bands, an exact 4:3 box gets none. Bands thinner
// than minBand stay plain background so text never crowds the playfield.
export function letterboxBands(width,height,minBand=56){
  const box=playfieldRect(width,height),bands=[];
  if(box.offsetY>=minBand){
    bands.push({side:'top',x:0,y:0,width,height:box.offsetY});
    bands.push({side:'bottom',x:0,y:box.offsetY+box.height,width,
      height:height-box.offsetY-box.height});
  }
  if(box.offsetX>=minBand){
    bands.push({side:'left',x:0,y:0,width:box.offsetX,height});
    bands.push({side:'right',x:box.offsetX+box.width,y:0,
      width:width-box.offsetX-box.width,height});
  }
  return bands;
}
export function clientToPlayfield(clientX,clientY,rect){
  const box=playfieldRect(rect.width,rect.height);
  return {x:(clientX-rect.left-box.offsetX)/box.scale,
    y:(clientY-rect.top-box.offsetY)/box.scale};
}
// A tap in a letterbox band maps outside 512x384. Bands are painted
// decoration (title/combo), so such a tap must not fire a taiko hit,
// clamp into an outer mania column, tap a standard circle, or drop an
// editor object off-playfield. Catch dragging stays allowed: steering
// from the portrait bottom band keeps the finger off the fruit.
export function insidePlayfield(x,y){
  return x>=0&&x<=512&&y>=0&&y<=384;
}
// The editor canvas paints the full 512x384 with no margin, unlike
// gameplay, so its clicks map by plain proportion, not playfieldRect.
export function editorPoint(clientX,clientY,rect){
  return {x:(clientX-rect.left)/rect.width*512,
    y:(clientY-rect.top)/rect.height*384};
}
export function playfieldToClient(x,y,rect){
  const box=playfieldRect(rect.width,rect.height);
  return {x:rect.left+box.offsetX+x*box.scale,
    y:rect.top+box.offsetY+y*box.scale};
}

// Fit band text without condensing it. Canvas fillText maxWidth squeezes
// glyphs horizontally, which turned the long song title in the portrait
// top band into unreadable condensed text at 360px wide. Instead shrink
// the font a little for one line, and wrap long titles onto two balanced
// lines at a readable size. measure(text,size) returns the drawn width.
export function bandTitleLines(text,maxWidth,baseSize,measure,maxHeight=Infinity){
  const clean=String(text||'').trim();
  if(!clean)return{lines:[],fontSize:baseSize,lineHeight:baseSize*1.15};
  const floor=Math.max(10,baseSize*.45);
  let size=baseSize;
  while(size>Math.max(floor,baseSize*.7)&&measure(clean,size)>maxWidth)size-=1;
  if(measure(clean,size)<=maxWidth&&size*1.15<=maxHeight)
    return{lines:[clean],fontSize:size,lineHeight:size*1.15};
  const words=clean.split(/\s+/);
  let best=null;
  for(let i=1;i<words.length;i++){
    const lines=[words.slice(0,i).join(' '),words.slice(i).join(' ')];
    const widest=Math.max(measure(lines[0],baseSize),measure(lines[1],baseSize));
    if(!best||widest<best.widest)best={lines,widest};
  }
  const lines=best?best.lines:[clean];
  size=baseSize;
  while(size>floor&&(Math.max(...lines.map(l=>measure(l,size)))>maxWidth||
    lines.length*size*1.15>maxHeight))size-=1;
  return{lines,fontSize:size,lineHeight:size*1.15};
}

// First-run tutorial. Spinner gameplay already exists end to end
// (required spins, circling input, judgement, drawSpinner); what a new
// player never got was any explanation before the first song, only a
// one-line hint hidden in the pause overlay. Steps live here as data so
// tests can pin coverage of all four modes, index.html only renders.
export const TUTORIAL_KEY='paw-rhythm-tutorial-seen-v1';
export const TUTORIAL_STEPS=[
  {id:'welcome',icon:'🐾',title:'Welcome to Paw Rhythm',lines:[
    'Hit objects in time with the music. Closer to the beat means a better judgement, 300 is best.',
    'Misses break your combo and drain HP. Empty HP fails the song unless No Fail is on.',
    'Four modes share the same songs: Standard, Taiko, Catch and Mania. Pick one in song select.']},
  {id:'standard',icon:'◎',title:'Standard: circles, sliders, spinners',lines:[
    'Aim at a circle and tap, click, or press Z / X as the approach ring closes onto it.',
    'Sliders: press on the head, follow the ball inside the green follow circle, catch repeat arrows and hold to the tail cap. Missing a tick breaks combo, missing the tail only loses its combo.',
    'Spinners: hold and circle the centre one way until CLEAR, max 477 RPM. Extra full spins after CLEAR pay 1100, wiggling back and forth pays nothing.']},
  {id:'taiko',icon:'🥁',title:'Taiko: don and kat',lines:[
    'Red notes are don, hit with F or tap the left half of the screen.',
    'Blue notes are kat, hit with J or tap the right half.',
    'Big notes and drumrolls reward alternating hits, keep the rhythm steady.']},
  {id:'catch',icon:'🧺',title:'Catch: fruit and hyperdash',lines:[
    'Move the catcher with Left / Right, Z / X, or drag on touch.',
    'Catch fruit and droplets, missed fruit breaks combo.',
    'Hold Shift to dash. A red hyperfruit gives hyperdash to reach the next fruit.']},
  {id:'mania',icon:'🎹',title:'Mania: columns and holds',lines:[
    'Press the column keys as notes reach the line. 4K uses D F J K.',
    'Hold long notes down and release at the tail.',
    'On touch, tap the columns. Key count and scroll speed live in Settings.']},
  {id:'tips',icon:'★',title:'Tips before you play',lines:[
    'Pause any time with the Pause button or Esc. The pause screen repeats the mode controls.',
    'Mods like Easy, Half Time and No Fail are in song select if a map is too hard.',
    'Import .osz beatmaps or browse beatmaps from the menu. Everything stays on your device.',
    'Finish here with the Practice song: 15 seconds, No Fail, score not saved. It also sits in song select and the main menu.']},
];
export function shouldShowTutorial(storedValue){
  return storedValue!=='1';
}
export function tutorialStep(index){
  const i=Math.min(TUTORIAL_STEPS.length-1,Math.max(0,Math.floor(index)||0));
  return {...TUTORIAL_STEPS[i],index:i,total:TUTORIAL_STEPS.length,
    first:i===0,last:i===TUTORIAL_STEPS.length-1};
}

// A session lasts until the page is reloaded. Each finished play counts once.
export function recordSessionPlay(session, accuracy){
  if(!Number.isFinite(accuracy)||accuracy<0||accuracy>100) return session;
  return {plays:session.plays+1,totalAccuracy:session.totalAccuracy+accuracy};
}
export function sessionStats(session){
  return {plays:session.plays,averageAccuracy:session.plays?session.totalAccuracy/session.plays:0};
}
