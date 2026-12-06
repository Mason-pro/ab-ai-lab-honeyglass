import test from 'node:test';
import assert from 'node:assert/strict';
import {createClapMeter,percBand,makeLeap,leapAt} from '../public/assets/fish.mjs';

test('wide clap launches once; kick, held sound, and narrow hat do not',()=>{
 const hit=createClapMeter(),dt=1/60,clap={mid:.32,high:.4,bass:.18,spread:.65},kick={mid:.09,high:.04,bass:.79,spread:.16};
 const hat={mid:.037,high:.4,bass:.02,spread:.06},quiet={mid:0,high:0,bass:0,spread:0};
 for(let i=0;i<12;i++)assert.equal(hit(i*dt,dt,kick),0);
 for(let i=12;i<24;i++)assert.equal(hit(i*dt,dt,hat),0);
 assert.ok(hit(.41,dt,clap)>.5);
 for(let i=25;i<90;i++)assert.equal(hit(i*dt,dt,clap),0);
 for(let i=90;i<120;i++)assert.equal(hit(i*dt,dt,quiet),0);
 assert.ok(hit(2.01,dt,clap)>.5);
});
test('single hot bin is not a broadband response',()=>{
 const f=new Uint8Array(32);f[10]=240;
 assert.ok(percBand(f,100,600,1850).spread<.1);
 f.fill(128,6,18);assert.ok(percBand(f,100,600,1850).spread>.8);
});
test('fish follows a launch-to-landing arc and stays inside water',()=>{
 for(let i=0;i<6;i++){
  const coast=()=>.74,e=makeLeap(i,0,.8,coast);
  assert.equal(leapAt(e,0).x,e.x0);
  const top=leapAt(e,e.span/2),land=leapAt(e,e.span);
  assert.ok(top.y<e.y0-.09&&land.y<coast(land.x));
  assert.ok(leapAt(e,0).pitch<0&&land.pitch>0);
  assert.ok(Math.abs(land.y-e.y1)<1e-9&&Math.abs(land.x-e.x1)<1e-9);
 }
});
test('bright claps select a cooler, higher-frequency hue than lower snares',async()=>{
 const {fishHue}=await import('../public/assets/fish.mjs');
 const low=fishHue({mid:.50,high:.22}),high=fishHue({mid:.22,high:.53});
 assert.ok(high-low>115);
 assert.notEqual(fishHue({mid:.45,high:.45},0),fishHue({mid:.45,high:.45},1));
});
