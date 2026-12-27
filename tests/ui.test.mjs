import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {RHYTHM_MODS,formatScore,formatLength,difficultyStars,songEntry,
  filterSongs,resultRows,toggleMod} from '../ui.js';
import {builtinMap} from '../rhythm.js';

test('osu ui helpers format score, length, stars and results',()=>{
  assert.equal(formatScore(21370),'00021370');
  assert.equal(formatLength(185000),'3:05');
  assert.ok(difficultyStars(builtinMap('Hard'))>difficultyStars(builtinMap('Easy')));
  assert.deepEqual(resultRows({n300:25,n100:2,n50:1,nMiss:3}).map(r=>r.value),
    [25,2,1,3]);
  assert.deepEqual(RHYTHM_MODS.map(m=>m.id),['EZ','NF','HT','HR','DT','HD']);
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
  assert.deepEqual([...toggleMod(new Set(['HD']),'HD')],[]);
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
  assert.match(html,/\.game-controls\{position:absolute;right:8px;bottom:8px/);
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
  // Portrait phone 360x740: playfield is 360x270, big top/bottom bands.
  const portrait=letterboxBands(360,740);
  assert.deepEqual(portrait.map(b=>b.side),['top','bottom']);
  assert.equal(portrait[0].height,235);
  assert.equal(portrait[1].y,505);
  assert.equal(portrait[1].height,235);
  // Landscape phone 740x360: playfield 480x360, side bands only.
  const landscape=letterboxBands(740,360);
  assert.deepEqual(landscape.map(b=>b.side),['left','right']);
  assert.equal(landscape[0].width,130);
  assert.equal(landscape[1].x,610);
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
  assert.equal(box.height,640);
  assert.ok(Math.abs(box.width-512*640/384)<1e-9);
  assert.ok(box.offsetX>200&&box.offsetY===0);
  // Centre of the canvas is the centre of the playfield.
  assert.deepEqual(clientToPlayfield(640,320,wide),{x:256,y:192});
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
  assert.deepEqual(clientToPlayfield(210,420,tall),{x:256,y:192});
  assert.ok(clientToPlayfield(210,30,tall).y<0);
  // Exact 4:3 box keeps the old mapping.
  assert.deepEqual(clientToPlayfield(128,96,{left:0,top:0,width:512,height:384}),{x:128,y:96});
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
  // Portrait 360x740: playfield y 235..505, title/combo bands outside.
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
  assert.match(html,/mode!=='catch'&&!insidePlayfield\(target\.x,target\.y\)/);
  assert.match(html,/if\(!insidePlayfield\(x,y\)\)return;/);
});
