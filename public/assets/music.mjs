const lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const dtc=(speed,dt)=>1-Math.exp(-speed*dt);
export const voices=Object.freeze(['drums','bass','keys','guitar','vocals','treble','volume']);
const thresholds={drums:.040,bass:.034,keys:.028,guitar:.032,vocals:.028,treble:.025,volume:.041};
const minGap={drums:.16,bass:.23,keys:.27,guitar:.15,vocals:.46,treble:.12,volume:.23};
export function createMusicMeter(){
 let lanes, lastSample;
 function reset(){
  lastSample=-1;
  lanes=Object.fromEntries(voices.map(k=>[k,{fast:0,slow:0,peak:thresholds[k]*4,body:0,last:-99,gate:0}]));
 }
 reset();
 return {reset,sample(clock,step,raw,sensitivity=1){
  const dt=lim(step,.001,.09),s=lim(sensitivity,.45,2.3);
  if(clock<lastSample)reset();
  const fresh=clock>lastSample;
  lastSample=clock;
  const output={};
  for(const key of voices){
   const v=lanes[key], prev=v.fast, floor=thresholds[key], x=lim(raw[key]||0);
   v.fast+=(x-v.fast)*dtc(x>v.fast?43:22,dt);
   v.peak=Math.max(floor*3,v.fast,v.peak*Math.exp(-dt*.50));
   const prominence=(v.fast-v.slow)/Math.max(.12,v.peak);
   // Quiet tracks get useful contrast without amplifying room noise to full power.
   const signal=lim((v.fast-floor*.90)*s/(.24+v.peak*.66));
   const attack=key==='vocals'?9:key==='drums'?34:23,release=key==='vocals'?2.65:key==='bass'?4.7:6.4;
   v.body+=(signal-v.body)*dtc(signal>v.body?attack:release,dt);
   const threshold=Math.max(floor/s,v.slow*1.16+floor*.40/s);
   const attackShape=(v.fast-prev)>floor*.045/s;
   const fire=fresh&&clock-v.last>=minGap[key]&&v.fast>threshold&&attackShape&&prominence>.15/s;
   const hit=fire?lim(.20+prominence*.76+signal*.38):0;
   if(fire)v.last=clock;
   v.gate=Math.max(hit,v.gate*Math.exp(-dt*(key==='vocals'?2.8:7.5)));
   v.slow+=(v.fast-v.slow)*dtc(v.fast>v.slow?4.2:6.5,dt);
   output[key]={level:v.body,hit,impulse:v.gate};
  }
  return output;
 }};
}
export function shorewardDepth(start,end,age){
 return start+(end-start)*lim(age);
}
export function waterPhase(depth,speed,time,wavenumber=1){
 // Phase +speed*time means a crest's depth falls, toward the camera.
 return wavenumber*depth+speed*time;
}
