import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {approachState,popScale,makeParticles,particleAt,SKIN} from '../skin.js';
import {lifetimeStats,countBars} from '../ui.js';

test('argon approach circle shrinks 3x to 1x and fades in',()=>{
  assert.equal(approachState(0,1000,1000).scale,3);
  assert.equal(approachState(1000,1000,1000).scale,1);
  assert.equal(approachState(0,1000,1000).alpha,0);
  assert.equal(approachState(600,1000,1000).alpha,1);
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
  assert.equal(countBars({n300:3,nMiss:1})[0].percent,75);
});
test('index ships skin, animations and stats screen',()=>{
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  for(const s of ['skin.js','statsScreen','drawHitCircle','drawJudgement',
    'countdown','particles','body.playing'])
    assert.ok(html.includes(s),s);
  assert.doesNotMatch(html,/—/);
});
