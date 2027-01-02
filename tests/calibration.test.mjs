import test from 'node:test';
import assert from 'node:assert/strict';
import {calibrationTap,calibrationOffset} from '../calibration.js';
import {normalizePortSettings,parseStoredJson,PORT_SETTINGS_KEY} from '../port.js';
import {builtinMap,createRhythmState,rhythmTap,songTimeMs} from '../rhythm.js';

test('calibration accepts one nearby tap per beat and ignores stray taps',()=>{
 const beats=[1000,1600,2200];
 let taps=calibrationTap(beats,[],1040);
 taps=calibrationTap(beats,taps,1050);
 taps=calibrationTap(beats,taps,1300);
 taps=calibrationTap(beats,taps,1580);
 assert.deepEqual(taps,[{beat:0,delta:40},{beat:1,delta:-20}]);
});
test('median correction has the opposite sign, rejects too few samples and resists outliers',()=>{
 const taps=[30,35,40,45,200].map(delta=>({delta}));
 assert.equal(calibrationOffset(taps),-40);
 assert.equal(calibrationOffset(taps.slice(0,4)),null);
 assert.equal(calibrationOffset([-30,-40,-50,-60,-70].map(delta=>({delta}))),50);
});
test('saved correction shifts the time used by hit judgement',()=>{
 const value=calibrationOffset([80,80,80,80,80].map(delta=>({delta})));
 const storage={getItem:key=>key===PORT_SETTINGS_KEY?JSON.stringify({offsetMs:value}):null};
 const settings=normalizePortSettings(parseStoredJson(storage,PORT_SETTINGS_KEY,{}));
 const map=builtinMap('Normal'),obj=map.objects.find(o=>o.kind==='circle');
 const raw=createRhythmState(map),corrected=createRhythmState(map);
 const late=obj.time+80;
 const rawResult=rhythmTap(raw,late,obj.x,obj.y);
 const correctedResult=rhythmTap(corrected,songTimeMs({audioTime:late/1000,offsetMs:settings.offsetMs}),obj.x,obj.y);
 assert.notEqual(rawResult,correctedResult);
 assert.equal(correctedResult,'300');
});
