import test from 'node:test';
import assert from 'node:assert/strict';
import {boatPose,frameBudget,backingRatio} from '../public/assets/display.mjs';
test('bow always points along motion on both crossings',()=>{
 for(let t=0;t<160;t+=.011){
  const velocity=(boatPose(t+.001).x-boatPose(t-.001).x)/.002;
  const {facing,width}=boatPose(t);
  assert.equal(facing,-Math.sign(velocity));
  assert.ok(width>=.16&&width<=1);
 }
 assert.ok(boatPose(Math.PI/2/.081).width<.17);
});
test('frame budget sheds load and recovers without bouncing',()=>{
 const budget=frameBudget();
 for(let i=0;i<103;i++)assert.equal(budget(16.67),0);
 for(let i=0;i<120;i++)budget(27);
 assert.equal(budget(27),1);
 for(let i=0;i<120;i++)budget(27);
 assert.equal(budget(27),2);
 for(let i=0;i<100;i++)assert.equal(budget(16.67),2);
 for(let i=0;i<1300;i++)budget(16.67);
 assert.equal(budget(1000),0);
});
test('both dimensions are capped even on a 4K display',()=>{
 const ratio=backingRatio(3840,2160,2,1440,820);
 assert.ok(3840*ratio<=1440&&2160*ratio<=820);
 assert.equal(backingRatio(800,600,1,1440,820),1);
});
