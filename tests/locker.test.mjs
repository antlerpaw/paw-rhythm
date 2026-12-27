import test from 'node:test';import assert from 'node:assert';import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('shared locker: badge + Music Pass trail cursor',()=>{
 assert.ok(read('index.html').includes('pawverse/locker.js'));
 assert.ok(read('index.html').includes('data-game="paw-rhythm"'));
 assert.ok(read('skin.js').includes('PawLocker.colors()'));
 assert.ok(read('skin.js').includes('_lc.trail'));});
