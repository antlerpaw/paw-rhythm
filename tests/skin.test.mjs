import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {approachState,popScale,makeParticles,particleAt,SKIN,PLAYFIELD,drawApproach} from '../skin.js';
import {lifetimeStats,countBars} from '../ui.js';

test('argon approach circle shrinks 3x to 1x and fades in',()=>{
  assert.equal(approachState(0,1000,1000).scale,3);
  assert.equal(approachState(1000,1000,1000).scale,1);
  assert.equal(approachState(0,1000,1000).alpha,0);
  assert.equal(approachState(600,1000,1000).alpha,1);
});
test('approach ring is not clipped at the playfield edge',()=>{
  const calls=[];
  const ctx={save:()=>calls.push(['save']),restore:()=>calls.push(['restore']),
    beginPath:()=>calls.push(['beginPath']),clip:()=>calls.push(['clip']),
    rect:(...a)=>calls.push(['rect',...a]),arc:(...a)=>calls.push(['arc',...a]),
    stroke:()=>calls.push(['stroke'])};
  // Corner object at spawn scale: ring radius 108 reaches past both edges.
  drawApproach(ctx,8,8,36,'#ff66aa',3,1);
  assert.deepEqual(PLAYFIELD,{width:512,height:384});
  const arcAt=calls.findIndex(c=>c[0]==='arc');
  // Osaka blocker: clipping to 512x384 cut the ring flat at the edge.
  assert.ok(!calls.some(c=>c[0]==='clip'),'ring must not be clipped');
  assert.ok(!calls.some(c=>c[0]==='rect'),'no playfield clip rect');
  assert.equal(calls[arcAt][3],108,'ring radius keeps exact 3x timing cue');
  assert.equal(calls[0][0],'save');
  assert.equal(calls.at(-1)[0],'restore','alpha must not leak to later draws');
});
test('judgement pop and particles animate and fade',()=>{
  assert.ok(popScale(120).scale>1);
  assert.equal(popScale(9999).alpha,0);
  const ps=makeParticles(10,10,'#fff',16,7);
  assert.equal(ps.length,16);
  assert.ok(particleAt(ps[0],100).alpha<1);
  assert.equal(particleAt(ps[0],9999).alpha,0);
  assert.ok(SKIN.comboColors.length>=4);
});
test('stats screen aggregates local scores',()=>{
  const st=lifetimeStats({a:[{score:100,accuracy:98,grade:'S',maxCombo:50}],
    b:[{score:50,accuracy:90,grade:'A',maxCombo:20}]});
  assert.equal(st.plays,2);assert.equal(st.totalScore,150);
  assert.equal(st.bestAccuracy,98);assert.equal(st.maxCombo,50);
  assert.equal(st.grades.S,1);assert.equal(st.averageAccuracy,94);
  // silver grades count in their own buckets, not folded into SS/S
  const silver=lifetimeStats({a:[{score:1,accuracy:100,grade:'SSH',maxCombo:9},
    {score:1,accuracy:99,grade:'SH',maxCombo:9},
    {score:1,accuracy:100,grade:'SS',maxCombo:9}]});
  assert.equal(silver.grades.SSH,1);assert.equal(silver.grades.SH,1);
  assert.equal(silver.grades.SS,1);assert.equal(silver.grades.S,0);
  assert.equal(countBars({n300:3,nMiss:1})[0].percent,75);
});
test('index ships skin, animations and stats screen',()=>{
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  for(const s of ['skin.js','statsScreen','drawHitCircle','drawJudgement',
    'countdown','particles','body.playing'])
    assert.ok(html.includes(s),s);
  assert.doesNotMatch(html,/—/);
});
