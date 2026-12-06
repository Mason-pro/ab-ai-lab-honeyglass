import test from 'node:test';
import assert from 'node:assert/strict';
import {createSkyCues,easternTime,swellTrack} from '../public/assets/sky.mjs';
test('ET clock handles both winter and daylight saving',()=>{
 assert.equal(easternTime(new Date('2026-12-06T13:05:00Z')),'8:05 AM ET');
 assert.equal(easternTime(new Date('2026-07-06T13:05:00Z')),'9:05 AM ET');
});
test('swell drifts continuously toward the right beach',()=>{
 for(let i=0;i<100;i++)assert.ok(swellTrack(.71,(i+1)/100)>swellTrack(.71,i/100));
 assert.equal(swellTrack(.44,0),.44);
 assert.ok(swellTrack(.72,1)>.94);
});
test('sky surprises require lively audio and have separate cooldowns',()=>{
 const loud={volume:{level:.8},drums:{hit:.9,impulse:.7},keys:{level:.6,hit:.7,impulse:.7},bass:{level:.5},treble:{level:.6,hit:.65}};
 const quiet=Object.fromEntries(Object.entries(loud).map(([k])=>[k,{level:0,hit:0,impulse:0}]));
 const sample=createSkyCues(), d=[], m=[];
 for(let i=0;i<4800;i++){
  const t=i/60, cue=sample(t,1/60,t<5?quiet:loud,t>3);
  if(cue.dinosaur)d.push(t);
  if(cue.meteors)m.push(t);
 }
 assert.equal(d.length,2);assert.ok(d[0]>6&&d[0]<8&&d[1]-d[0]>=43);
 assert.equal(m.length,3);assert.ok(m[0]>=12&&m[1]-m[0]>=29);
});
