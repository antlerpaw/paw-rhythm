import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {RHYTHM_MODS,formatScore,formatLength,difficultyStars,songEntry,
  filterSongs,resultRows,toggleMod,hudModsLabel,scoreComparison} from '../ui.js';
import {builtinMap,practiceMap,createRhythmState,rhythmTap,rhythmUpdate,rhythmMove,sliderBallAt} from '../rhythm.js';
import {builtinMelody} from '../audio.js';

test('osu ui helpers format score, length, stars and results',()=>{
  assert.equal(formatScore(21370),'00021370');
  assert.equal(formatLength(185000),'3:05');
  assert.ok(difficultyStars(builtinMap('Hard'))>difficultyStars(builtinMap('Easy')));
  assert.deepEqual(resultRows({n300:25,n100:2,n50:1,nMiss:3}).map(r=>r.value),
    [25,2,1,3]);
  assert.deepEqual(RHYTHM_MODS.map(m=>m.id),['EZ','NF','HT','DC','HR','DT','NC','HD','FL','SD','PF','SO','RX','AP','AT','FI','AC','MR','RD','HO','MU','BR','ST','SW','SV','FR','BU','GR','DF','TC','WG','DP','RP','MG','CN','SY','BL','SI','AL','SG','IN','NR','CO','NP','1K','2K','3K','4K','5K','6K','7K','8K','9K','10K','AD','WU','WD','AS','BM','DA','TD','RF','CL','TP','FF','MF','SR','CS','NS','DS','TR']);
});

test('score comparison reports first play, record, tie, and gap to record',()=>{
  assert.equal(scoreComparison([],{score:123}),'First local score for this setup.');
  const prior=[{score:500},{score:800},{score:700},null,{score:NaN}];
  assert.equal(scoreComparison(prior,{score:900}),'New local best! +100 over your previous best.');
  assert.equal(scoreComparison(prior,{score:800}),'Tied your local best score.');
  assert.equal(scoreComparison(prior,{score:650}),'Local best: 00000800 (150 points ahead).');
  assert.equal(scoreComparison('bad',{score:1}),'First local score for this setup.');
});

test('builtin difficulties and song select filtering',()=>{
  const entries=['Easy','Normal','Hard'].map((v,i)=>songEntry(builtinMap(v),'builtin',i));
  assert.deepEqual(entries.map(e=>e.version),['Easy','Normal','Hard']);
  assert.ok(entries[2].objects>entries[0].objects);
  assert.equal(filterSongs(entries,'hard').length,1);
  assert.equal(filterSongs(entries,'antler').length,3);
  assert.equal(filterSongs(entries,'nope').length,0);
});

test('mods toggle with osu conflicts',()=>{
  assert.deepEqual([...toggleMod(new Set(['HT']),'DT')],['DT']);
  assert.deepEqual([...toggleMod(new Set(['EZ']),'HR')],['HR']);
  assert.deepEqual([...toggleMod(new Set(['HO','IN']),'NR')],['NR']);
  assert.deepEqual([...toggleMod(new Set(['NR']),'HO')],['HO']);
  assert.deepEqual([...toggleMod(new Set(['NR']),'IN')],['IN']);
  // Cover drops Fade In, Hidden and Flashlight, and vice versa;
  // Traceable and other mods stay intact beside it.
  assert.deepEqual([...toggleMod(new Set(['FI','HD','FL','DT']),'CO')],['DT','CO']);
  assert.deepEqual([...toggleMod(new Set(['CO','DT']),'FI')],['DT','FI']);
  assert.deepEqual([...toggleMod(new Set(['CO','DT']),'HD')],['DT','HD']);
  assert.deepEqual([...toggleMod(new Set(['CO','DT']),'FL')],['DT','FL']);
  assert.deepEqual([...toggleMod(new Set(['TC','DT']),'CO')],['TC','DT','CO']);
  assert.deepEqual([...toggleMod(new Set(['CO','DT']),'TC')],['CO','DT','TC']);
  assert.deepEqual([...toggleMod(new Set(['SO','DT']),'NP')],['DT','NP']);
  assert.deepEqual([...toggleMod(new Set(['NP','DT']),'SO')],['DT','SO']);
  // No Scope excludes Bloom both ways, other mods stay.
  assert.deepEqual([...toggleMod(new Set(['BM','DT']),'NS')],['DT','NS']);
  assert.deepEqual([...toggleMod(new Set(['NS','DT']),'BM')],['DT','BM']);
  // Mania key mods exclude each other, other mods stay.
  assert.deepEqual([...toggleMod(new Set(['4K','DT']),'7K')],['DT','7K']);
  assert.deepEqual([...toggleMod(new Set(['7K']),'7K')],[]);
  // The full 1K to 9K set excludes itself, both directions.
  assert.deepEqual([...toggleMod(new Set(['1K','DT']),'9K')],['DT','9K']);
  assert.deepEqual([...toggleMod(new Set(['9K','8K','DT']),'1K')],['DT','1K']);
  assert.deepEqual([...toggleMod(new Set(['2K','DT']),'3K')],['DT','3K']);
  assert.deepEqual([...toggleMod(new Set(['3K','DT']),'8K')],['DT','8K']);
  assert.deepEqual([...toggleMod(new Set(['2K']),'2K')],[]);
  assert.equal(hudModsLabel(['NF','9K']),'NF 9K');
  assert.deepEqual([...toggleMod(new Set(['9K','DT']),'10K')],['DT','10K']);
  assert.deepEqual([...toggleMod(new Set(['10K','DT']),'1K')],['DT','1K']);
  assert.equal(hudModsLabel(['NF','10K']),'NF 10K');
  assert.equal(hudModsLabel(['1K','NF']),'NF 1K');
  // Approach Different drops the approach-circle removers, and vice versa.
  assert.deepEqual([...toggleMod(new Set(['HD','SI','DT']),'AD')],['DT','AD']);
  assert.deepEqual([...toggleMod(new Set(['AD','DT']),'HD')],['DT','HD']);
  assert.deepEqual([...toggleMod(new Set(['AD']),'AD')],[]);
  assert.deepEqual([...toggleMod(new Set(['HD']),'HD')],[]);
  // Nightcore is the pitch shifted DT variant: it replaces DT and HT,
  // and picking DT or HT drops it back off.
  assert.deepEqual([...toggleMod(new Set(['DT']),'NC')],['NC']);
  assert.deepEqual([...toggleMod(new Set(['HT']),'NC')],['NC']);
  assert.deepEqual([...toggleMod(new Set(['NC']),'DT')],['DT']);
  assert.deepEqual([...toggleMod(new Set(['NC']),'HT')],['HT']);
  assert.deepEqual([...toggleMod(new Set(['NC','HD']),'NC')],['HD']);
  // Daycore is the pitch shifted HT variant: it replaces HT, DT and
  // NC, and picking any of them drops it back off.
  assert.deepEqual([...toggleMod(new Set(['HT']),'DC')],['DC']);
  assert.deepEqual([...toggleMod(new Set(['DT']),'DC')],['DC']);
  assert.deepEqual([...toggleMod(new Set(['NC']),'DC')],['DC']);
  assert.deepEqual([...toggleMod(new Set(['DC']),'HT')],['HT']);
  assert.deepEqual([...toggleMod(new Set(['DC']),'DT')],['DT']);
  assert.deepEqual([...toggleMod(new Set(['DC']),'NC')],['NC']);
  assert.deepEqual([...toggleMod(new Set(['DC','HD']),'DC')],['HD']);
  // Sudden Death and No Fail contradict: picking one drops the other.
  assert.deepEqual([...toggleMod(new Set(['NF']),'SD')],['SD']);
  assert.deepEqual([...toggleMod(new Set(['SD']),'NF')],['NF']);
  assert.deepEqual([...toggleMod(new Set(['SD','HD']),'SD')],['HD']);
  // Perfect is the stricter SD variant: it replaces SD and NF, and
  // picking SD or NF drops it back off.
  assert.deepEqual([...toggleMod(new Set(['SD']),'PF')],['PF']);
  assert.deepEqual([...toggleMod(new Set(['NF']),'PF')],['PF']);
  assert.deepEqual([...toggleMod(new Set(['PF']),'SD')],['SD']);
  assert.deepEqual([...toggleMod(new Set(['PF']),'NF')],['NF']);
  assert.deepEqual([...toggleMod(new Set(['PF','HD']),'PF')],['HD']);
  // Flashlight stacks with Hidden (HDFL), no conflict either way.
  assert.deepEqual([...toggleMod(new Set(['HD']),'FL')],['HD','FL']);
  assert.deepEqual([...toggleMod(new Set(['FL']),'HD')],['FL','HD']);
  assert.deepEqual([...toggleMod(new Set(['HD','FL']),'FL')],['HD']);
  // Spun Out stacks with HD and DT (Autopilot is the exception).
  assert.deepEqual([...toggleMod(new Set(['HD','DT']),'SO')],['HD','DT','SO']);
  assert.deepEqual([...toggleMod(new Set(['SO']),'SO')],[]);
  // Autopilot excludes Relax and Spun Out both ways round.
  assert.deepEqual([...toggleMod(new Set(['RX','SO']),'AP')],['AP']);
  assert.deepEqual([...toggleMod(new Set(['AP']),'RX')],['RX']);
  assert.deepEqual([...toggleMod(new Set(['AP']),'SO')],['SO']);
  assert.deepEqual([...toggleMod(new Set(['AP','HD']),'AP')],['HD']);
  // Autoplay excludes Relax, Autopilot and Spun Out both ways round.
  assert.deepEqual([...toggleMod(new Set(['RX','AP','SO']),'AT')],['AT']);
  assert.deepEqual([...toggleMod(new Set(['AT']),'RX')],['RX']);
  assert.deepEqual([...toggleMod(new Set(['AT']),'AP')],['AP']);
  assert.deepEqual([...toggleMod(new Set(['AT']),'SO')],['SO']);
  assert.deepEqual([...toggleMod(new Set(['AT','HD']),'AT')],['HD']);
  // Fade In is the mania inverse of Hidden: they replace each other,
  // and FI stacks with Flashlight and speed mods.
  assert.deepEqual([...toggleMod(new Set(['HD']),'FI')],['FI']);
  assert.deepEqual([...toggleMod(new Set(['FI']),'HD')],['HD']);
  assert.deepEqual([...toggleMod(new Set(['FI','FL','DT']),'FI')],['FL','DT']);
  assert.deepEqual([...toggleMod(new Set(['FL']),'FI')],['FL','FI']);
  // Accuracy Challenge replaces the other fail mods both ways and
  // stacks with speed and visual mods.
  assert.deepEqual([...toggleMod(new Set(['NF','SD']),'AC')],['AC']);
  assert.deepEqual([...toggleMod(new Set(['AC']),'NF')],['NF']);
  assert.deepEqual([...toggleMod(new Set(['AC']),'SD')],['SD']);
  assert.deepEqual([...toggleMod(new Set(['AC']),'PF')],['PF']);
  assert.deepEqual([...toggleMod(new Set(['DT','HD']),'AC')],['DT','HD','AC']);
  assert.deepEqual([...toggleMod(new Set(['AC','HD']),'AC')],['HD']);
  // Mirror stacks with FI, HD and speed, excludes HR both ways
  // (the wiki osu! incompatibility), toggles off.
  assert.deepEqual([...toggleMod(new Set(['FI','DT']),'MR')],['FI','DT','MR']);
  assert.deepEqual([...toggleMod(new Set(['HD']),'MR')],['HD','MR']);
  assert.deepEqual([...toggleMod(new Set(['HR']),'MR')],['MR']);
  assert.deepEqual([...toggleMod(new Set(['MR']),'HR')],['HR']);
  assert.deepEqual([...toggleMod(new Set(['MR','FI']),'MR')],['FI']);
  // Random has no conflicts: stacks with MR, FI and speed, toggles off.
  assert.deepEqual([...toggleMod(new Set(['MR','FI','DT']),'RD')],
    ['MR','FI','DT','RD']);
  assert.deepEqual([...toggleMod(new Set(['RD','MR']),'RD')],['MR']);
  // Hold Off has no conflicts here: stacks with RD, MR, FI, speed.
  assert.deepEqual([...toggleMod(new Set(['RD','MR','FI','DT']),'HO')],
    ['RD','MR','FI','DT','HO']);
  assert.deepEqual([...toggleMod(new Set(['HO','RD']),'HO')],['RD']);
  // Muted has no conflicts: stacks with speed and HD, toggles off.
  assert.deepEqual([...toggleMod(new Set(['DT','HD']),'MU')],['DT','HD','MU']);
  assert.deepEqual([...toggleMod(new Set(['MU','DT']),'MU')],['DT']);
  // Barrel Roll has no conflicts here: stacks, toggles off.
  assert.deepEqual([...toggleMod(new Set(['DT','HD']),'BR')],['DT','HD','BR']);
  assert.deepEqual([...toggleMod(new Set(['BR','DT']),'BR')],['DT']);
  // Strict Tracking has no conflicts here: stacks, toggles off.
  assert.deepEqual([...toggleMod(new Set(['DT','HD']),'ST')],['DT','HD','ST']);
  assert.deepEqual([...toggleMod(new Set(['ST','DT']),'ST')],['DT']);
  // Swap has no conflicts here: stacks, toggles off.
  assert.deepEqual([...toggleMod(new Set(['DT','HD']),'SW')],['DT','HD','SW']);
  assert.deepEqual([...toggleMod(new Set(['SW','DT']),'SW')],['DT']);
  // Score V2 has no conflicts here: stacks, toggles off.
  assert.deepEqual([...toggleMod(new Set(['DT','HD']),'SV')],['DT','HD','SV']);
  assert.deepEqual([...toggleMod(new Set(['SV','DT']),'SV')],['DT']);
  // Freeze Frame has no conflicts here: stacks, toggles off.
  assert.deepEqual([...toggleMod(new Set(['DT','HD']),'FR')],['DT','HD','FR']);
  assert.deepEqual([...toggleMod(new Set(['FR','DT']),'FR')],['DT']);
  // Touch Device excludes AT, CN, AP and BM both ways round, stacks
  // with the rest, toggles off like any hand-picked mod.
  assert.deepEqual([...toggleMod(new Set(['AT','CN','AP','BM','DT']),'TD')],
    ['DT','TD']);
  assert.deepEqual([...toggleMod(new Set(['TD','DT']),'AT')],['DT','AT']);
  assert.deepEqual([...toggleMod(new Set(['TD','DT']),'CN')],['DT','CN']);
  assert.deepEqual([...toggleMod(new Set(['TD','DT']),'AP')],['DT','AP']);
  assert.deepEqual([...toggleMod(new Set(['TD','DT']),'BM')],['DT','BM']);
  assert.deepEqual([...toggleMod(new Set(['TD','HD']),'TD')],['HD']);
  assert.equal(hudModsLabel(['TD','NF']),'NF TD');
  // Bubbles has no conflicts here: stacks, toggles off.
  assert.deepEqual([...toggleMod(new Set(['DT','HD']),'BU')],['DT','HD','BU']);
  assert.deepEqual([...toggleMod(new Set(['BU','DT']),'BU')],['DT']);
  // Grow has no conflicts here: stacks, toggles off.
  assert.deepEqual([...toggleMod(new Set(['DT','HD']),'GR')],['DT','HD','GR']);
  assert.deepEqual([...toggleMod(new Set(['GR','DT']),'GR')],['DT']);
  // Deflate excludes Grow and vice versa (wiki incompatible pair).
  assert.deepEqual([...toggleMod(new Set(['GR','DT']),'DF')],['DT','DF']);
  assert.deepEqual([...toggleMod(new Set(['DF','DT']),'GR')],['DT','GR']);
  assert.deepEqual([...toggleMod(new Set(['DF','DT']),'DF')],['DT']);
  // Traceable excludes Hidden, Grow and Deflate, and vice versa.
  assert.deepEqual([...toggleMod(new Set(['HD','GR','DT']),'TC')],['DT','TC']);
  assert.deepEqual([...toggleMod(new Set(['DF','DT']),'TC')],['DT','TC']);
  assert.deepEqual([...toggleMod(new Set(['TC','DT']),'HD')],['DT','HD']);
  assert.deepEqual([...toggleMod(new Set(['TC','DT']),'GR')],['DT','GR']);
  assert.deepEqual([...toggleMod(new Set(['TC','DT']),'DF')],['DT','DF']);
  assert.deepEqual([...toggleMod(new Set(['TC','DT']),'TC')],['DT']);
  assert.deepEqual([...toggleMod(new Set(['DT','FL']),'TC')],['DT','FL','TC']);
  // Wiggle excludes Autoplay, and vice versa; stacks with HD and DT.
  assert.deepEqual([...toggleMod(new Set(['AT','DT']),'WG')],['DT','WG']);
  assert.deepEqual([...toggleMod(new Set(['WG','DT']),'AT')],['DT','AT']);
  assert.deepEqual([...toggleMod(new Set(['DT','HD']),'WG')],['DT','HD','WG']);
  assert.deepEqual([...toggleMod(new Set(['WG','DT']),'WG')],['DT']);
  // Depth excludes Grow and Deflate, and vice versa; stacks with HD.
  assert.deepEqual([...toggleMod(new Set(['GR','DF','DT']),'DP')],['DT','DP']);
  assert.deepEqual([...toggleMod(new Set(['DP','DT']),'GR')],['DT','GR']);
  assert.deepEqual([...toggleMod(new Set(['DP','DT']),'DF')],['DT','DF']);
  assert.deepEqual([...toggleMod(new Set(['DT','HD']),'DP')],['DT','HD','DP']);
  assert.deepEqual([...toggleMod(new Set(['DP','DT']),'DP')],['DT']);
  // Repel excludes Autoplay, and vice versa; stacks with HD and DT.
  assert.deepEqual([...toggleMod(new Set(['AT','DT']),'RP')],['DT','RP']);
  assert.deepEqual([...toggleMod(new Set(['RP','DT']),'AT')],['DT','AT']);
  assert.deepEqual([...toggleMod(new Set(['DT','HD']),'RP')],['DT','HD','RP']);
  assert.deepEqual([...toggleMod(new Set(['RP','DT']),'RP')],['DT']);
  // Magnetised excludes Autoplay and Repel, and vice versa; stacks with HD and DT.
  assert.deepEqual([...toggleMod(new Set(['AT','DT']),'MG')],['DT','MG']);
  assert.deepEqual([...toggleMod(new Set(['RP','DT']),'MG')],['DT','MG']);
  assert.deepEqual([...toggleMod(new Set(['MG','DT']),'RP')],['DT','RP']);
  assert.deepEqual([...toggleMod(new Set(['MG','DT']),'AT')],['DT','AT']);
  assert.deepEqual([...toggleMod(new Set(['DT','HD']),'MG')],['DT','HD','MG']);
  assert.deepEqual([...toggleMod(new Set(['MG','DT']),'MG')],['DT']);
  // Cinema replaces Autoplay and the assist/motion mods, and vice versa; stacks with HD and DT.
  assert.deepEqual([...toggleMod(new Set(['AT','RX','DT']),'CN')],['DT','CN']);
  assert.deepEqual([...toggleMod(new Set(['WG','RP','MG','DT']),'CN')],['DT','CN']);
  assert.deepEqual([...toggleMod(new Set(['CN','DT']),'AT')],['DT','AT']);
  assert.deepEqual([...toggleMod(new Set(['CN','DT']),'WG')],['DT','WG']);
  assert.deepEqual([...toggleMod(new Set(['DT','HD']),'CN')],['DT','HD','CN']);
  assert.deepEqual([...toggleMod(new Set(['CN','DT']),'CN')],['DT']);
  // Synesthesia stacks with everything, no exclusions.
  assert.deepEqual([...toggleMod(new Set(['HD','DT','CN']),'SY')],['HD','DT','CN','SY']);
  assert.deepEqual([...toggleMod(new Set(['SY','DT']),'SY')],['DT']);
  // Blinds excludes Flashlight, and vice versa; stacks with HD and DT.
  assert.deepEqual([...toggleMod(new Set(['FL','DT']),'BL')],['DT','BL']);
  assert.deepEqual([...toggleMod(new Set(['BL','DT']),'FL')],['DT','FL']);
  assert.deepEqual([...toggleMod(new Set(['DT','HD']),'BL')],['DT','HD','BL']);
  assert.deepEqual([...toggleMod(new Set(['BL','DT']),'BL')],['DT']);
  // Spin In excludes the hide/resize circle mods, and vice versa.
  assert.deepEqual([...toggleMod(new Set(['HD','GR','DT']),'SI')],['DT','SI']);
  assert.deepEqual([...toggleMod(new Set(['SI','DT']),'TC')],['DT','TC']);
  assert.deepEqual([...toggleMod(new Set(['SI','DT']),'SI')],['DT']);
});

test('index ships song select, four modes, HUD, pause and results',()=>{
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  for(const id of ['select','songs','modes','mods','play','game','score','acc','combo','hp','pauseBtn','results','grade','editor','settings'])
    assert.match(html,new RegExp('id="'+id+'"'),id);
  for(const label of ['Standard','Taiko','Catch','Mania','Local scores','Export .osu'])
    assert.ok(html.includes(label)||label.length<3,label);
  assert.doesNotMatch(html,/—/);
});

test('gameplay chrome overlays the canvas instead of shrinking it',()=>{
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  // HUD, pause button and help are overlays, so the letterboxed
  // playfield gets the full phone viewport height in landscape too.
  assert.match(html,/\.hud\{position:absolute;top:0;left:0;right:0/);
  // Pause sits in the bottom-right corner: safe-area insets keep it
  // clear of rounded corners and the home indicator (Osaka blocker),
  // and the Import header plus SZ badge clear the top-right corner.
  assert.match(html,/\.game-controls\{position:absolute;right:max\(12px,env\(safe-area-inset-right\)\);bottom:max\(12px,env\(safe-area-inset-bottom\)\)/);
  assert.match(html,/\.top\{[^}]*padding:calc\(12px \+ env\(safe-area-inset-top\)\) calc\(76px \+ env\(safe-area-inset-right\)\)/);
  assert.match(html,/top:max\(8px,env\(safe-area-inset-top\)\);right:max\(8px,env\(safe-area-inset-right\)\)/);
  assert.match(html,/\.hud\{[^}]*env\(safe-area-inset-top\)/);
  assert.match(html,/body\.playing \.sz-link\{display:none\}/);
  assert.doesNotMatch(html,/#cv\{flex:none;height:calc\(100vw\*\.75\)\}/);
  // Retry and Song select live in the pause overlay, osu style, and
  // leaving the game screen always clears the paused state.
  assert.match(html,/body\.paused \.game-controls\{inset:0/);
  assert.match(html,/classList\.add\('paused'\)/);
  assert.match(html,/classList\.remove\('paused'\)/);
});

import {playfieldRect,clientToPlayfield,playfieldToClient,letterboxBands} from '../ui.js';

test('letterbox deadspace bands are painted, not left blank',()=>{
  // Portrait phone 360x740: margin fit gives a 329x247 playfield,
  // big top/bottom bands.
  const portrait=letterboxBands(360,740);
  assert.deepEqual(portrait.map(b=>b.side),['top','bottom']);
  assert.ok(Math.abs(portrait[0].height-246.57)<.01);
  assert.ok(Math.abs(portrait[1].y-493.43)<.01);
  assert.ok(Math.abs(portrait[1].height-246.57)<.01);
  // Landscape phone 740x360: playfield about 378x283, side bands only.
  const landscape=letterboxBands(740,360);
  assert.deepEqual(landscape.map(b=>b.side),['left','right']);
  assert.ok(Math.abs(landscape[0].width-181.15)<.01);
  assert.ok(Math.abs(landscape[1].x-558.85)<.01);
  // Exact 4:3 and near-4:3 boxes have no band worth painting.
  assert.deepEqual(letterboxBands(512,384),[]);
  assert.deepEqual(letterboxBands(512,400),[]);
  // Bands never overlap the playfield itself.
  for(const [w,h] of [[360,740],[740,360],[1280,640],[400,800]]){
    const box=playfieldRect(w,h);
    for(const b of letterboxBands(w,h))
      assert.ok(b.x+b.width<=box.offsetX||b.x>=box.offsetX+box.width||
        b.y+b.height<=box.offsetY||b.y>=box.offsetY+box.height,
        `${b.side} band overlaps playfield in ${w}x${h}`);
  }
  // draw() actually paints them with title and combo.
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.match(html,/letterboxBands\(c\.width,c\.height\)/);
  assert.match(html,/band\.side==='top'/);
  assert.match(html,/band\.side==='bottom'/);
});

test('letterbox click mapping inverts the draw transform',()=>{
  // Wide landscape canvas 1280x640: playfield is height-bound, side bars.
  const wide={left:0,top:0,width:1280,height:640};
  const box=playfieldRect(wide.width,wide.height);
  // Margin fit: height-bound at 640/(384+104), centred with margin.
  assert.ok(Math.abs(box.height-384*640/488)<1e-9);
  assert.ok(Math.abs(box.width-512*640/488)<1e-9);
  assert.ok(box.offsetX>200&&Math.abs(box.offsetY-(640-box.height)/2)<1e-9);
  // Centre of the canvas is the centre of the playfield.
  assert.ok(Math.abs(clientToPlayfield(640,320,wide).x-256)<1e-9&&Math.abs(clientToPlayfield(640,320,wide).y-192)<1e-9);
  // Visual left/right edges of the playfield map to x=0 and x=512,
  // not to the drifted values the old full-canvas mapping gave
  // (213/1280*512=85 and 1067/1280*512=427).
  assert.ok(Math.abs(clientToPlayfield(box.offsetX,320,wide).x)<1e-9);
  assert.ok(Math.abs(clientToPlayfield(box.offsetX+box.width,320,wide).x-512)<1e-9);
  // A click inside the side bar lands outside the playfield.
  assert.ok(clientToPlayfield(10,320,wide).x<0);
  assert.ok(clientToPlayfield(1270,320,wide).x>512);
  // Tall box: top/bottom bars instead.
  const tall={left:10,top:20,width:400,height:800};
  assert.ok(Math.abs(clientToPlayfield(210,420,tall).x-256)<1e-9&&Math.abs(clientToPlayfield(210,420,tall).y-192)<1e-9);
  assert.ok(clientToPlayfield(210,30,tall).y<0);
  // Exact 4:3 box still reserves the ring margin, so the playfield
  // centre maps to the centre and corners map inside 512x384.
  const centre=clientToPlayfield(256,192,{left:0,top:0,width:512,height:384});
  assert.ok(Math.abs(centre.x-256)<1e-9&&Math.abs(centre.y-192)<1e-9);
  const corner=clientToPlayfield(0,0,{left:0,top:0,width:512,height:384});
  assert.ok(corner.x<0&&corner.y<0,'screen corner is margin, not playfield');
  // Round trip playfield -> client -> playfield at the corners.
  for(const rect of [wide,tall,{left:5,top:7,width:1024,height:500}]){
    for(const [x,y] of [[0,0],[512,384],[416,192],[96,96]]){
      const c=playfieldToClient(x,y,rect);
      const back=clientToPlayfield(c.x,c.y,rect);
      assert.ok(Math.abs(back.x-x)<1e-9&&Math.abs(back.y-y)<1e-9,
        `${x},${y} in ${rect.width}x${rect.height}`);
    }
  }
  // index.html actually uses the letterbox-aware mapping for game and editor.
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.match(html,/clientToPlayfield\(e\.clientX,e\.clientY,\$\('cv'\)\.getBoundingClientRect\(\)\)/);
  assert.doesNotMatch(html,/r\.width\*512/);
  assert.doesNotMatch(html,/innerWidth\/2/);
});

import {bandTitleLines} from '../ui.js';

test('portrait band title wraps instead of squishing at 360px',()=>{
  // Approximate 900-weight system-ui metrics: about 0.58em per char.
  const measure=(text,size)=>text.length*size*.58;
  const title='Antler & Paw Labs - Paw Rhythm Circles (original) [Normal]';
  // Portrait 360x740 top band: 360 wide, 235 tall, base font 30.
  const layout=bandTitleLines(title,360*.92,30,measure,235*.72);
  assert.equal(layout.lines.length,2);
  assert.equal(layout.lines.join(' '),title);
  for(const line of layout.lines)
    assert.ok(measure(line,layout.fontSize)<=360*.92,
      line+' fits without condensing');
  assert.ok(layout.fontSize>=18,'readable size, got '+layout.fontSize);
  assert.ok(layout.lines.length*layout.lineHeight<=235*.72);
  // Short band text stays on one line at full size.
  const combo=bandTitleLines('0x  standard',360*.92,34,measure,235*.72);
  assert.deepEqual(combo.lines,['0x  standard']);
  assert.equal(combo.fontSize,34);
  // Slightly long text shrinks a little instead of wrapping.
  const shrunk=bandTitleLines('PAW RHYTHM PAW RHYTHM',360*.92,30,measure,100);
  assert.equal(shrunk.lines.length,1);
  assert.ok(shrunk.fontSize<30&&shrunk.fontSize>=21);
  // draw() must not condense band text with fillText maxWidth again.
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.match(html,/bandTitleLines\(text,maxWidth,baseSize,measure,maxHeight\)/);
  assert.doesNotMatch(html,/fillText\([^;]*band\.(width|height)\*\.92\)/);
});

import {insidePlayfield} from '../ui.js';

test('letterbox band taps do not fire hits or editor objects',()=>{
  // Portrait 360x740: playfield y about 247..493, bands outside.
  const rect={left:0,top:0,width:360,height:740};
  const band=clientToPlayfield(180,100,rect);
  assert.ok(band.y<0&&!insidePlayfield(band.x,band.y));
  const bottom=clientToPlayfield(180,700,rect);
  assert.ok(bottom.y>384&&!insidePlayfield(bottom.x,bottom.y));
  // Landscape 740x360 side bands map to x outside 0..512, where
  // maniaColumnAt would otherwise clamp into an outer column.
  const land={left:0,top:0,width:740,height:360};
  assert.ok(!insidePlayfield(clientToPlayfield(20,180,land).x,192));
  assert.ok(!insidePlayfield(clientToPlayfield(720,180,land).x,192));
  // Edges themselves are playable, centre too.
  for(const [x,y] of [[0,0],[512,384],[0,384],[512,0],[256,192]])
    assert.ok(insidePlayfield(x,y),x+','+y);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  // Barrel Roll objects can rotate past the edges, so Standard with
  // BR taps outside 512x384 still count; every other mode keeps the guard.
  assert.match(html,/mode!=='catch'&&!\(mode==='standard'&&state\?\.difficulty\.barrelRoll\)&&!insidePlayfield\(target\.x,target\.y\)/);
  assert.match(html,/if\(!insidePlayfield\(x,y\)\)return;/);
});

import {PLAYFIELD_MARGIN,editorPoint} from '../ui.js';

test('playfield margin keeps approach rings on screen',()=>{
  assert.deepEqual(PLAYFIELD_MARGIN,{x:24,y:52});
  // Builtin edge objects sit at y=60 and y=320 with CS4 ring radius
  // 3*(54.4-4.48*4)=109.4 at spawn, so the ring reaches about 49
  // playfield units past the top and bottom edges. The margin fit
  // must leave at least that much room on both phone orientations.
  const overflow=3*(54.4-4.48*4)-60;
  for(const [w,h] of [[360,740],[740,360]]){
    const box=playfieldRect(w,h);
    assert.ok(box.offsetY>=overflow*box.scale-1,
      `${w}x${h} top margin ${box.offsetY} vs ring overflow ${overflow*box.scale}`);
    assert.ok(h-box.offsetY-box.height>=overflow*box.scale-1,
      `${w}x${h} bottom margin`);
    assert.ok(box.offsetX>0&&box.offsetY>0,'margin on every side');
  }
  // draw() and pointer input share playfieldRect, editor does not.
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.match(html,/const box=playfieldRect\(c\.width,c\.height\)/);
  assert.match(html,/editorPoint\(e\.clientX,e\.clientY,\$\('ecv'\)\.getBoundingClientRect\(\)\)/);
  assert.deepEqual(editorPoint(256,192,{left:0,top:0,width:512,height:384}),{x:256,y:192});
  assert.deepEqual(editorPoint(0,0,{left:0,top:0,width:360,height:270}),{x:0,y:0});
  assert.deepEqual(editorPoint(360,270,{left:0,top:0,width:360,height:270}),{x:512,y:384});
});

import {TUTORIAL_KEY,TUTORIAL_STEPS,shouldShowTutorial,tutorialStep} from '../ui.js';

test('first-run tutorial covers all four modes and spinner',()=>{
  assert.deepEqual(TUTORIAL_STEPS.map(s=>s.id),
    ['welcome','standard','taiko','catch','mania','tips']);
  const text=TUTORIAL_STEPS.map(s=>s.title+' '+s.lines.join(' ')).join(' ');
  for(const word of ['Standard','Taiko','Catch','Mania','spinner','slider',
    'don','kat','hyperdash','D F J K','Pause','No Fail'])
    assert.ok(text.toLowerCase().includes(word.toLowerCase()),word);
  for(const step of TUTORIAL_STEPS){
    assert.ok(step.icon&&step.title&&step.lines.length>=3,step.id);
    for(const line of step.lines)assert.ok(line.length>20,line);
  }
  assert.doesNotMatch(text,/—/);
});

test('tutorial shows once, steps clamp, How to play reopens it',()=>{
  assert.equal(shouldShowTutorial(null),true);
  assert.equal(shouldShowTutorial(undefined),true);
  assert.equal(shouldShowTutorial(''),true);
  assert.equal(shouldShowTutorial('1'),false);
  assert.equal(tutorialStep(0).first,true);
  assert.equal(tutorialStep(99).last,true);
  assert.equal(tutorialStep(99).index,TUTORIAL_STEPS.length-1);
  assert.equal(tutorialStep(-5).index,0);
  assert.equal(tutorialStep(2).id,'taiko');
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  for(const id of ['tutorial','tutTitle','tutLines','tutDots','tutSkip','tutBack','tutNext','menuHelp'])
    assert.match(html,new RegExp('id="'+id+'"'),id);
  assert.match(html,/shouldShowTutorial\(localStorage\.getItem\(TUTORIAL_KEY\)\)\)openTutorial\(\)/);
  assert.match(html,/localStorage\.setItem\(TUTORIAL_KEY,'1'\)/);
  assert.match(html,/\$\('menuHelp'\)\.onclick/);
  assert.match(html,/role="dialog" aria-modal="true"/);
  // Overlay, not a stacked screen: fixed inset with safe-area padding,
  // scrollable card so landscape phones cannot clip the actions.
  assert.match(html,/#tutorial\{position:fixed;inset:0/);
  assert.match(html,/\.tut-card\{[^}]*max-height:100%;overflow:auto/);
  assert.match(html,/env\(safe-area-inset-bottom\)/);
  assert.equal(TUTORIAL_KEY,'paw-rhythm-tutorial-seen-v1');
});

test('practice song is short, gentle and teaches every Standard kind',()=>{
  const map=practiceMap();
  assert.equal(map.practice,true);
  assert.equal(map.version,'Practice');
  assert.ok(map.durationMs<=16000,'short: '+map.durationMs);
  assert.ok(map.difficulty.ar<=5&&map.difficulty.od<=3&&map.difficulty.hp<=2);
  assert.deepEqual([...new Set(map.objects.map(o=>o.kind))].sort(),
    ['circle','slider','spinner']);
  const times=map.objects.map(o=>o.time);
  assert.deepEqual(times,[...times].sort((a,b)=>a-b));
  assert.ok(map.objects.every(o=>o.x>=60&&o.x<=452&&o.y>=60&&o.y<=324),
    'objects stay off the playfield edges for phone taps');
  assert.equal(builtinMelody('Practice').length,16);
  assert.notDeepEqual(builtinMelody('Practice'),builtinMelody('Normal'));
  // Playable end to end: tap every circle on time, map finishes.
  const st=createRhythmState(map,{mods:['NF']});
  for(const o of map.objects){
    rhythmUpdate(st,o.time);
    if(o.kind==='circle')rhythmTap(st,o.time,o.x,o.y);
    else if(o.kind==='slider'){
      rhythmTap(st,o.time,o.x,o.y);
      for(let t=o.time;t<=o.endTime;t+=100){
        const b=sliderBallAt(o,t);rhythmMove(st,t,b.x,b.y,true);rhythmUpdate(st,t)}
    }else for(let t=o.time;t<=o.endTime;t+=50){
      const a=(t-o.time)/200*Math.PI;
      rhythmMove(st,t,256+Math.cos(a)*80,192+Math.sin(a)*80,true);
      rhythmUpdate(st,t)}
  }
  rhythmUpdate(st,map.durationMs+1000);
  assert.equal(st.finished,true);
  assert.ok(st.counts.n300>=10,'circles hit: '+JSON.stringify(st.counts));
  assert.equal(st.failed,false);
});

test('How to play and menu lead into practice, score not saved',()=>{
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  for(const id of ['tutPractice','menuPractice'])
    assert.match(html,new RegExp('id="'+id+'"'),id);
  assert.match(html,/songEntry\(practiceMap\(\),'practice',0\)/);
  assert.match(html,/\$\('tutPractice'\)\.onclick=\(\)=>\{closeTutorial\(\);startPractice\(\)\}/);
  assert.match(html,/\$\('menuPractice'\)\.onclick=startPractice/);
  // Practice button only on the last tutorial step.
  assert.match(html,/tutPractice'\)\.classList\.toggle\('hidden',!step\.last\)/);
  // No Fail forced and the score store is skipped for practice runs.
  assert.match(html,/practiceRun=!!map\.practice/);
  assert.match(html,/new Set\(\[\.\.\.mods,'NF'\]\)/);
  assert.match(html,/if\(!practiceRun\)saveScore/);
  assert.match(html,/Practice complete, score not saved/);
  // Deep link can practise a convert mode, menu practice stays Standard.
  assert.match(html,/startPractice\(!!q\.get\('mode'\)\)/);
  assert.ok(TUTORIAL_STEPS.at(-1).lines.some(l=>l.includes('Practice song')));
  // Landscape phones: actions stick to the card bottom so Practice
  // is reachable without scrolling the card first.
  assert.match(html,/\.tut-actions\{margin-top:8px;position:sticky;bottom:-14px/);
});

test('HUD mods label is canonical, deduped and empty for nomod',()=>{
  assert.equal(hudModsLabel([]),'');
  assert.equal(hudModsLabel(['NS']),'NS');
  assert.equal(hudModsLabel(['DT','HD','DT','XX']),'DT HD');
  assert.equal(hudModsLabel(new Set(['CO','NR'])),'NR CO');
});

test('rotten fruits toggle excludes autoplay and cinema both ways',()=>{
  assert.deepEqual([...toggleMod(new Set(['AT']),'RF')],['RF']);
  assert.deepEqual([...toggleMod(new Set(['CN']),'RF')],['RF']);
  assert.deepEqual([...toggleMod(new Set(['RF']),'AT')],['AT']);
  assert.deepEqual([...toggleMod(new Set(['RF']),'CN')],['CN']);
  assert.deepEqual([...toggleMod(new Set(['RF','HD']),'DT')].sort(),
    ['DT','HD','RF'],'stacks with speed and visual mods');
  assert.equal(hudModsLabel(['RF']),'RF');
  assert.equal(hudModsLabel(['HD','RF']),'HD RF');
});

test('classic toggle excludes strict tracking both ways',()=>{
  assert.deepEqual([...toggleMod(new Set(['ST']),'CL')],['CL']);
  assert.deepEqual([...toggleMod(new Set(['CL']),'ST')],['ST']);
  assert.deepEqual([...toggleMod(new Set(['CL','HD']),'DT')].sort(),
    ['CL','DT','HD'],'stacks with speed and visual mods');
  assert.equal(hudModsLabel(['CL']),'CL');
  assert.equal(hudModsLabel(['HD','CL']),'HD CL');
});

test('target practice toggle excludes both ways',()=>{
  for(const m of['SD','DA','RD','AT','CN']){
    assert.deepEqual([...toggleMod(new Set([m]),'TP')],['TP']);
    assert.deepEqual([...toggleMod(new Set(['TP']),m)],[m]);}
  assert.deepEqual([...toggleMod(new Set(['TP','HD']),'DT')].sort(),
    ['DT','HD','TP'],'stacks with speed and visual mods');
  assert.equal(hudModsLabel(['TP']),'TP');
  assert.equal(hudModsLabel(['HD','TP']),'HD TP');
});
