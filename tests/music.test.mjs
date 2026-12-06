import assert from 'node:assert/strict';
import {createMusicMeter,shorewardDepth,waterPhase,voices} from '../public/assets/music.mjs';
const t=createMusicMeter(),hist=[];
for(let i=0;i<720;i++){
 const sec=i/120,p=sec%.5;
 const state=t.sample(sec,1/120,{drums:p>.06&&p<.12?.11:.004,bass:sec>1.20&&sec<1.67?.14:0,guitar:sec>2.2&&sec<2.65?.115:0,keys:sec>3.3&&sec<3.89?.15:0,vocals:sec>4.3&&sec<5.0?.12:0},1);
 for(const k of voices)if(state[k].hit)hist.push([k,sec]);
}
assert(hist.filter(([k])=>k==='drums').length>=10);
for(const [k,at] of [['bass',1.20],['guitar',2.2],['keys',3.3],['vocals',4.3]]){
 const events=hist.filter(([id])=>k===id);
 assert.equal(events.length,1,k+' should trigger once on sustained note');
 assert(events[0][1]-at<.04,k+' transient should respond within forty ms');
}
assert(hist.every(([id])=>id!=='treble'&&id!=='volume'));
t.reset();
for(let i=0;i<200;i++)assert.equal(t.sample(i/60,1/60,{drums:.014},1).drums.hit,0);
assert(shorewardDepth(60,10,.8)<shorewardDepth(60,10,.2));
const a=waterPhase(80,2,0,1.1), b=waterPhase(80-2/1.1,2,1,1.1);assert(Math.abs(a-b)<.0001);
console.log('PASS: shoreward direction, quiet snare sensitivity, independent instrument onsets, silence floor and sustained envelopes.');
