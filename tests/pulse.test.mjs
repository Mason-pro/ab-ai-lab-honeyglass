import assert from 'node:assert/strict';
import {trackAudio} from '../public/assets/pulse.mjs';
const go=(rate,bpm)=>{
 const probe=trackAudio(), hits=[], interval=60/bpm;
 let pr;
 for(let i=0;i<rate*10;i++){
  const t=i/rate,phase=t%interval,a=t<.15?0:phase<.075?.78:.04;
  const p=probe.sample(t,1/rate,a,a*.55);
  if(p.beat)hits.push(t);
  pr=p;
 }
 assert(hits.length>13&&hits.length<26,`duplicate or missed onset: ${hits.length}`);
 assert(Math.abs(pr.period-interval)<.035,`wrong period: ${pr.period}`);
 for(let i=2;i<hits.length;i++)assert(Math.abs(hits[i]-hits[i-1]-interval)<=2/rate);
 probe.reset();
 for(let i=0;i<rate*2;i++)assert.equal(probe.sample(i/rate,1/rate,0,0).beat,0);
};
go(60,120);go(30,90);go(90,140);
const meter=trackAudio();
let peak=0;for(let i=0;i<40;i++)peak=meter.sample(i/60,1/60,0,i<30?.9:0).loud;
assert(peak>.15&&peak<.65,'volume should decay instead of snapping off');
console.log('PASS: transient cadence at 90/120/140 BPM; silence; rendered volume decay.');
