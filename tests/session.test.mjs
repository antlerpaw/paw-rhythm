import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {recordSessionPlay,sessionStats} from '../ui.js';

test('session counts finished plays and averages their accuracies',()=>{
  let session={plays:0,totalAccuracy:0};
  assert.deepEqual(sessionStats(session),{plays:0,averageAccuracy:0});
  session=recordSessionPlay(session,100);
  session=recordSessionPlay(session,75);
  session=recordSessionPlay(session,0);
  assert.deepEqual(sessionStats(session),{plays:3,averageAccuracy:175/3});
  for(const value of [NaN,Infinity,-1,101]) assert.equal(recordSessionPlay(session,value),session);
  assert.deepEqual(sessionStats({plays:0,totalAccuracy:0}),{plays:0,averageAccuracy:0});
});

test('results screen records and displays session stats',()=>{
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.match(html,/id="sessionGrid"/);
  assert.match(html,/session=recordSessionPlay\(session,acc\)/);
  assert.match(html,/sessionStats\(session\)/);
  assert.match(html,/current\.averageAccuracy\.toFixed\(2\)/);
});
