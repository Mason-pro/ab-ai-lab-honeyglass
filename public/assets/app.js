import {createFishShow,percBand} from './fish.mjs';
import {createSky,easternTime,swellTrack} from './sky.mjs';
import {boatPose,backingRatio,frameBudget} from './display.mjs';

const $=s=>document.getElementById(s), ui=$('controls'), canvas=$('fx'), g=canvas.getContext('2d');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const et=$('etClock');
function refreshClock(){const now=new Date();et.dateTime=now.toISOString();et.textContent=easternTime(now);}
refreshClock();setInterval(refreshClock,5000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshClock();});
const sky=createSky($('partyMoon'),glow), fishShow=createFishShow();
function clapMeter(ac){const meter=ac.createAnalyser();meter.fftSize=1024;meter.smoothingTimeConstant=.15;return meter;}
const Audio=window.AudioContext||window.webkitAudioContext;
let ctx, analyser, bins, clapAnalyser, clapBins, stream, audio, url, loop, raf, hide, generation=0, mode=false, step=0, nextBeat=0;
let trees=[],current='', w=0,h=0,dpr=1,quality=0,sampleBudget=frameBudget(),boatStart=null,reducedDrawn=false;
const fxLimits=[[1600,900],[1250,704],[960,540]];
function size(){
 w=innerWidth;h=innerHeight;dpr=backingRatio(w,h,devicePixelRatio,...fxLimits[quality]);
 canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));
 g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);reducedDrawn=false;
}
addEventListener('resize',size); size();
function reveal(){ui.classList.add('reveal');clearTimeout(hide);hide=setTimeout(()=>ui.classList.remove('reveal'),4300)}
function status(s){$('status').textContent=s}
function stopSource(){
  generation++; stopStems(); clearInterval(loop);loop=null;
  stream?.getTracks().forEach(t=>t.stop()); stream=null;
  if(audio){audio.pause();audio.removeAttribute('src');audio.load();audio=null}
  if(url){URL.revokeObjectURL(url);url=null}
  if(ctx){ctx.close().catch(()=>{});ctx=null}
  analyser=null;bins=null;clapAnalyser=null;clapBins=null;fishShow.reset();current='';$('file').value='';
}
async function startGraph(){
  if(!Audio)throw Error('This browser does not support audio visualization.');
  const ac=new Audio();ctx=ac;analyser=ac.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=.50;
  bins=new Uint8Array(analyser.frequencyBinCount);clapAnalyser=clapMeter(ac);clapBins=new Uint8Array(clapAnalyser.frequencyBinCount);analyser.connect(clapAnalyser);await ac.resume();return ac;
}
function active(label){current=label;ui.classList.remove('setup');status(label);reveal()}
const coast=x=>{
 const rig=window.HoneyglassOcean?.coast(x);
 return Number.isFinite(rig)?rig:.96-.30*x+.018*Math.sin(x*17)+.008*Math.sin(x*43);
};
const catalog={
 birch:{bark:'#daccab',tip:'#e9dfa9',leaf:[75,102],spread:.66,fork:.67,branches:6,lean:-.14},
 cedar:{bark:'#56332b',tip:'#ba8550',leaf:[144,171],spread:.63,fork:.69,branches:8,lean:.05},
 mangrove:{bark:'#714332',tip:'#c9834a',leaf:[83,132],spread:1.07,fork:.63,branches:5,lean:.24},
 willow:{bark:'#594135',tip:'#d2ae67',leaf:[67,115],spread:.83,fork:.72,branches:6,lean:-.19}
};
let woodCount=0;
function randomizer(n){return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}}
function newTree(t,force,instrument){
 const bank=[.09,.76,.23,.90,.53,.37,.64,.13,.83,.44,.29,.97];
 const idx=woodCount++;
 const k=instrument==='guitar'?['mangrove','willow'][idx%2]:['birch','cedar'][(idx+Math.floor(idx/3))%2];
 const x=bank[idx%bank.length];
 trees.push({x,y:Math.min(.965,coast(x)+.07),t,height:rnd(.13,.23)*(1+force*.18),kind:k,part:instrument,shape:idx*911+197,pulse:0,last:t});
 if(trees.length>12)trees.shift();
}
function drawTree(tree,t,dt,energy){
 const style=catalog[tree.kind], U=Math.min(w,h), age=t-tree.t;
 tree.pulse=clamp(tree.pulse+dt*(.27+energy*.98));
 const grow=tree.pulse, alive=1-clamp((age-16)/6);
 if(!alive||grow<=.01)return;
 const rng=randomizer(tree.shape);
 const x=tree.x*w,y=tree.y*h, H=U*tree.height;
 g.save();g.globalAlpha=alive;g.lineCap='round';g.lineJoin='round';
 g.fillStyle='rgba(30,14,11,.3)';g.beginPath();g.ellipse(x,y+1,H*.35,H*.062,0,0,tau);g.fill();
 const fract=(p,start,end)=>clamp((p-start)/(end-start));
 const leaf=(x,y,angle,sz,f,hue)=>{
  if(f<=0)return;g.save();g.translate(x,y);g.rotate(angle);g.scale(f,f);
  g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(sz*.42,-sz*.43,sz,0);g.quadraticCurveTo(sz*.37,sz*.47,0,0);
  g.fillStyle='hsla('+hue+',53%,'+(31+rng()*29+energy*8)+'%,.96)';g.fill();
  if(sz>4){g.beginPath();g.moveTo(0,0);g.lineTo(sz*.80,0);g.strokeStyle='#dfe7a75e';g.lineWidth=.48;g.stroke()}
  g.restore();
 };
 function branch(ax,ay,ang,L,d,at){
  const pitch=(rng()-.44)*L*.33, sway=Math.sin(t*.78+tree.shape+d*.7)*L*.1;
  const show=fract(grow,at,Math.min(1,at+(d===0?.50:.22)));
  const bx=ax+Math.cos(ang)*L,by=ay+Math.sin(ang)*L;
  const lx=ax+(bx-ax)*.5+pitch+sway,ly=ay+(by-ay)*.6;
  if(show>0){
   const q=show,cx=ax+(lx-ax)*q,cy=ay+(ly-ay)*q,ex=(1-q)*(1-q)*ax+2*(1-q)*q*lx+q*q*bx,ey=(1-q)*(1-q)*ay+2*(1-q)*q*ly+q*q*by;
   g.beginPath();g.moveTo(ax,ay);g.quadraticCurveTo(cx,cy,ex,ey);
   g.strokeStyle=d<2?style.bark:style.tip;g.lineWidth=Math.max(.65,H*.065*Math.pow(.47,d));g.stroke();
   if(d<2){g.strokeStyle=style.tip;g.lineWidth*=.36;g.stroke()}
  }
  if(d<2){
   const count=d===0?style.branches:(tree.kind==='cedar'?4:3);
   for(let i=0;i<count;i++){
    const p=(d===0?.32:.35)+i/(count-1)*(d===0?.63:.62);
    const side=i%2?1:-1,start=at+(d===0?.18:.16)+p*.25;const length=L*style.fork*(1-.53*p)*(.66+rng()*.38);
    const angle=ang+side*(style.spread+(rng()-.5)*.5)+(tree.kind==='willow'&&d===1?side*.55:0);
    const px=(1-p)*(1-p)*ax+2*p*(1-p)*lx+p*p*bx,py=(1-p)*(1-p)*ay+2*p*(1-p)*ly+p*p*by;
    branch(px,py,angle,length,d+1,start);
   }
  }else{
   const needles=tree.kind==='cedar', count=needles?15:9;
   for(let i=0;i<count;i++){
    const q=.20+.79*i/(count-1), xx=ax+(bx-ax)*q, yy=ay+(by-ay)*q;
    const A=ang+(i%2?1:-1)*(.52+rng()*.63)+(tree.kind==='willow'?.31:0);
    const S=H*(needles?.049:tree.kind==='mangrove'?.104:.077)*(.53+rng()*.55);
    const hue=style.leaf[0]+rng()*(style.leaf[1]-style.leaf[0]);const v=fract(grow,Math.min(.95,at+.10+q*.09),1);
    leaf(xx,yy,A,S,v,hue);
   }
  }
 }
 if(tree.kind==='mangrove'){
  g.strokeStyle='#9c6447';g.lineWidth=H*.028;
  for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(x,y-H*.26*grow);g.quadraticCurveTo(x+i*H*.062,y-H*.12*grow,x+i*H*.106*grow,y+H*.042*grow);g.stroke();}
 }
 branch(x,y,-Math.PI*.5+style.lean,H,0,0);
 g.restore();
}

let wavePulse=null,rmsData=null,activeContext=null;
let lastFrame=0, slow={drums:0,bass:0,keys:0,guitar:0,vocals:0,volume:0,treble:0}, baselines={}, cooldowns={}, breakers=[], honey=[], shorePhase=0;
const tau=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),rnd=(a,b)=>a+Math.random()*(b-a);
function oceanReset(){
 lastFrame=0;clearMusic();wavePulse?.reset();window.HoneyglassOcean?.reset();cooldowns={};baselines={};Object.keys(slow).forEach(k=>slow[k]=0);
 breakers=[];trees=[];honey=[];shorePhase=0;woodCount=0;sky.reset();fishShow.reset();
}
function spectrum(a,b){
 if(!analyser||!bins)return 0;
 let sum=0,peak=0,n=0;const hz=ctx.sampleRate/analyser.fftSize;
 for(let i=Math.max(1,Math.ceil(a/hz));i<Math.min(bins.length,Math.ceil(b/hz));i++){
  const v=bins[i]/255;sum+=v*v;peak=Math.max(peak,v);n++;
 }
 return .66*Math.sqrt(sum/Math.max(1,n))+.34*peak;
}
function pop(t,key,raw,level,dt,gap){
 const prev=baselines[key]||0;
 baselines[key]=prev+(raw-prev)*(1-Math.exp(-dt*(raw>prev?4:7)));
 if(raw<level||raw-prev<.095||t-(cooldowns[key]??-50)<gap)return false;
 cooldowns[key]=t;return true;
}
function glow(x,y,r,col,a){
 const c=g.createRadialGradient(x,y,0,x,y,r);
 c.addColorStop(0,'rgba('+col+','+a+')');c.addColorStop(.35,'rgba('+col+','+(a*.45)+')');c.addColorStop(1,'rgba('+col+',0)');
 g.fillStyle=c;g.fillRect(x-r,y-r,r*2,r*2);
}
let orchestra=null,lastInstrumentTime=null,stageEnergy={},waves=[],shoreGlints=[],notes=[],singer=0,paletteFlow=0,stagePhase=0;
let stageSens=1;
const ease=(a,b,t)=>a+(b-a)*t;
function clearMusic(){
 orchestra?.reset();lastInstrumentTime=null;stageEnergy={};
 waves=[];shoreGlints=[];notes=[];singer=0;paletteFlow=0;stagePhase=0;
}
function musicFrame(t,dt,m,stemMode){
 const api=window.HoneyglassOcean;
 if(!orchestra&&api?.createMusicMeter)orchestra=api.createMusicMeter();
 const audioClock=ctx?.currentTime??t;
 if(ctx!==lastInstrumentTime){orchestra?.reset();lastInstrumentTime=ctx}
 if(!orchestra)return Object.fromEntries(Object.keys(m).map(key=>[key,{level:clamp(m[key]*stageSens),hit:pop(t,key,m[key],.22/stageSens,dt,key==='drums'?.21:.28)?.55:0,impulse:0}]));
 return orchestra.sample(audioClock,dt,m,stageSens);
}
function newSwell(t,force,period){
 // Same world-space packet is shared by the Three.js mesh, the visible lip, and spray.
 const x=.44+.28*(.5+.5*Math.sin(stagePhase*4.3+t*.328));
 const edge=coast(swellTrack(x,1));
 const end=clamp(4.15/Math.max(.11,edge-.5),8.8,30);
 const start=Math.min(103,end*(3.7+force*.6));
 waves.push({x,y:edge,t,force,span:.23+force*.24,start,end,duration:clamp(period?period*2.15:1.74-force*.55,.86,2.25),landed:false,phase:t*1.7});
 if(waves.length>8)waves.shift();
}
function front(wave,t,x){
 const k=clamp((t-wave.t)/wave.duration), d=ease(wave.start,wave.end,k);
 const progression=clamp((1/d-1/wave.start)/(1/wave.end-1/wave.start));
 const shore=coast(x);
 return {k,d,progression,x:swellTrack(wave.x,progression),y:ease(.525+(shore-.525)*.085,shore-.004,progression)};
}
function lightBreak(e,t,x){
 for(let i=0;i<3;i++)shoreGlints.push({t:t+i*.039,x:clamp(x+(i-1)*.045),a:e.force*(.40+i*.11)});
}
function seaPacketUniforms(t){
 return waves.filter(e=>!e.landed).slice(-6).map(e=>{
  const p=front(e,t,e.x);
  return [p.d,e.force*Math.sin((.15+.85*p.k)*2.58),p.x,e.span];
 });
}
function drawMovingSurf(t,U,gpu){
 if(!gpu){
  // The spacing opens as water moves toward the camera, even without WebGL.
  for(let j=0;j<10;j++){
   const depth=1-((stagePhase*.29+j/10)%1);
   const approach=(Math.exp((1-depth)*3.4)-1)/(Math.exp(3.4)-1);
   g.beginPath();
   for(let i=0;i<=48;i++){
    const x=i/48,edge=coast(x),y=.522+(edge-.527)*approach+Math.sin(x*14+stagePhase*1.9+j*.43)*.011*approach;
    if(i===0)g.moveTo(0,y*h);else g.lineTo(w*x,y*h);
   }
   g.lineWidth=1.15+approach*2.7;
   g.strokeStyle='rgba(135,226,255,'+(.07+approach*.18+stageEnergy.bass.level*.12)+')';g.stroke();
  }
 }
 waves=waves.filter(e=>t-e.t<e.duration+.91);
 for(const e of waves){
  const b=front(e,t,e.x),a=clamp(1-(t-e.t-e.duration)*1.4);
  if(!e.landed&&b.k>=.95){e.landed=true;lightBreak(e,t,b.x)}
  const x0=clamp(b.x-e.span),x1=clamp(b.x+e.span), p=b.progression;
  const scale=(.0025+.026*p*p)*(.48+e.force*.89);
  const points=[];
  const segments=quality===2?36:52;
  for(let i=0;i<=segments;i++){
   const k=i/segments,x=ease(x0,x1,k),f=front(e,t,x);
   const cross=(Math.sin(k*13+e.phase)*.56+Math.sin(k*38+e.phase*.8)*.26+Math.sin(k*75+e.phase*1.8)*.18);
   const shore=coast(x),y=Math.min(shore+.005,f.y+cross*scale*Math.sin(k*Math.PI));
   points.push([x*w,y*h,k,cross]);
  }
  g.beginPath();
  for(const [x,y] of points)g.lineTo(x,y);
  for(let i=points.length-1;i>=0;i--){
   const [x,y,k,c]=points[i], lip=(.009+e.force*.019)*(p*p)*h*Math.sin(k*Math.PI);
   g.lineTo(x,y-lip*(.62+c*.23));
  }
  g.closePath();
  const surf=g.createLinearGradient(x0*w,0,x1*w,0);
  surf.addColorStop(0,'rgba(23,153,234,0)');surf.addColorStop(.38,'rgba(74,183,245,'+(a*(.06+p*.28))+')');
  surf.addColorStop(.62,'rgba(142,239,248,'+(a*(.04+p*.37))+')');surf.addColorStop(1,'rgba(23,153,234,0)');
  g.fillStyle=surf;g.fill();
  // The near lip frays into pieces instead of reading like a drawn neon line.
  const wash=t-e.t-e.duration+.09;
  if(wash>0&&wash<.77){
   const run=1-Math.exp(-wash*6.4), linger=Math.pow(1-wash/.77,1.42);
   for(let j=0;j<3;j++){
    const stretch=(.022+e.force*.080)*run*(1-j*.24);
    g.beginPath();
    for(let i=0;i<=25;i++){
     const k=i/25, px=ease(x0,x1,k),pulse=Math.sin(Math.PI*k);
     const y=coast(px)+stretch*(.22+.78*pulse)+.005*Math.sin(i*.91+e.phase+j)*pulse;
     const x=px+stretch*.49*pulse;
     if(i===0)g.moveTo(x*w,y*h);else g.lineTo(x*w,y*h);
    }
    g.lineWidth=U*(j===0?.0023:.0011);
    g.strokeStyle='rgba(195,242,248,'+(linger*e.force*(.48-j*.105))+')';g.stroke();
   }
  }
  g.lineCap='round';g.lineWidth=U*(.0006+p*p*(.0022+e.force*.0019));
  for(let j=2;j<points.length-2;j+=2){
   const [x,y,k,c]=points[j],[nx,ny]=points[j+2];
   const vary=.20+.80*clamp(.60+c*.41+.28*Math.sin(j*2.3+e.phase-t*7.2));
   const alpha=a*clamp((p-.17)*1.38)*Math.sin(k*Math.PI)*vary;
   if(alpha<.03)continue;
   g.strokeStyle='rgba(203,249,255,'+alpha+')';g.beginPath();g.moveTo(x,y);g.lineTo(nx,ny);g.stroke();
  }
 }
}
function drawInstrumentWorld(t,dt,U){
 const d=stageEnergy,synth=d.keys.level, guitar=d.guitar.level, v=d.vocals.level,air=d.treble.level,bass=d.bass.level;
 stagePhase+=dt*(.74+d.volume.level*.72+bass*.53);
 paletteFlow=(paletteFlow+dt*(.028+synth*.10+guitar*.07))%1;
 singer+=(v-singer)*(1-Math.exp(-dt*(v>singer?11:2.3)));
 if(d.guitar.hit)notes.push({t,x:.15+(t*.177%.70),a:d.guitar.hit,kind:'guitar'});
 if(d.keys.hit)notes.push({t,x:.20+(t*.113%.59),a:d.keys.hit,kind:'keys'});
 notes=notes.filter(n=>t-n.t<2.5).slice(-24);
 // Sustained recorded voices bend translucent aurora bands; the band expands and recedes with the lead.
 if(singer>.006){
  for(let j=0;j<4;j++){
   const a=g.createLinearGradient(0,0,w,0);
   a.addColorStop(0,'rgba(98,107,255,0)');
   a.addColorStop(.39,'hsla('+(262+30*singer+j*9)+',96%,71%,'+(.08+singer*.27)+')');
   a.addColorStop(.74,'hsla('+(195+j*11)+',98%,68%,'+(singer*.32)+')');
   a.addColorStop(1,'rgba(152,66,245,0)');
   g.beginPath();
   for(let i=0;i<=52;i++){
    const x=i/52,y=.34+j*.024-singer*.051+Math.sin(x*7.6+stagePhase*.31+j*.38)*(.020+singer*.062)+Math.sin(x*17-t*.22+j*.70)*.020;
    i?g.lineTo(x*w,y*h):g.moveTo(0,y*h);
   }
   g.lineWidth=U*(.003+j*.0018+singer*.019);
   g.strokeStyle=a;g.stroke();
  }
 }
 if(d.bass.level>.014){
  const breadth=U*(.16+bass*.25);
  glow(w*(.52+.08*Math.sin(stagePhase*.63)),h*.79,breadth,'83,85,244',bass*.51);
  glow(w*(.66+.12*Math.sin(stagePhase*.41)),h*.87,U*.16,'245,139,57',bass*.26);
 }
 for(const n of notes){
  const age=t-n.t,f=1-clamp(age/(n.kind==='keys'?2.4:1.8));if(f<=0)continue;
  if(n.kind==='guitar'){
   // Plucked strings shed thin concentric rings into the shallows.
   const y=coast(n.x)-.052-.038*age;
   g.strokeStyle='hsla('+(180+n.a*47)+',96%,75%,'+(f*n.a*.76)+')';g.lineWidth=U*.00145;
   for(let j=0;j<3;j++){
    const radius=U*(.006+age*.10+j*.010);
    g.beginPath();g.ellipse(n.x*w,y*h,radius,radius*.27,0,.1,tau-.27);g.stroke();
   }
  }else{
   // Harmonic blooms open like refracted glass anemones; higher energy produces more petals.
   const y=coast(n.x)-.062, R=U*(.028+age*.065)*n.a;
   for(let j=0;j<6;j++){
    const th=t*.46+n.t+j*tau/6,x=n.x*w+R*.76*Math.cos(th), yy=y*h+R*.35*Math.sin(th);
    glow(x,yy,R*.69,j%2?'172,142,155':'103,197,183',f*n.a*.45);
    g.beginPath();g.ellipse(x,yy,R*.63,R*.23,th*.42,0,tau);
    g.strokeStyle='hsla('+((paletteFlow*330+j*38+180)%360)+',100%,77%,'+(f*n.a*.51)+')';g.lineWidth=.9;g.stroke();
   }
  }
 }
 if(air>.012){
  const a=clamp(air*.66+d.treble.impulse*.30), x=w*.72,y=h*.292;
  glow(x,y,U*.22,'111,185,255',a*.66);
  const lens=g.createLinearGradient(w*.12,0,w,0);
  lens.addColorStop(0,'rgba(255,180,241,0)');lens.addColorStop(.68,'rgba(175,228,255,'+(a*.74)+')');lens.addColorStop(1,'rgba(255,180,241,0)');
  g.fillStyle=lens;g.fillRect(w*.12,y,w*.88,1+a*1.8);
 }
}
function paintParadeBoat(g,phase){
 // Distant reconstruction from the owner's reference: low sportfish hull, stepped lighted tower,
 // tall starboard aerial, warm Santa, cyan trim and a rainbow hull string.
 g.globalCompositeOperation='source-over';g.globalAlpha=.99;
 g.fillStyle='#10172c';g.strokeStyle='#45598a';g.lineWidth=1.4;
 g.beginPath();g.moveTo(-74,-6);g.quadraticCurveTo(-25,-16,24,-11);g.quadraticCurveTo(53,-10,75,1);g.lineTo(62,11);g.quadraticCurveTo(28,16,-53,10);g.quadraticCurveTo(-67,4,-74,-6);g.fill();g.stroke();
 g.fillStyle='#18213a';
 g.beginPath();g.moveTo(-26,-12);g.lineTo(-19,-30);g.lineTo(38,-30);g.lineTo(53,-13);g.closePath();g.fill();
 const frame=[[-24,-31],[5,-67],[24,-68],[43,-32],[-24,-31]];
 g.strokeStyle='#7784ac';g.lineWidth=1.6;g.beginPath();frame.forEach(([xx,yy],i)=>i?g.lineTo(xx,yy):g.moveTo(xx,yy));g.stroke();
 g.beginPath();g.moveTo(-7,-53);g.lineTo(30,-55);g.moveTo(1,-47);g.lineTo(9,-68);g.moveTo(55,-4);g.quadraticCurveTo(65,-45,72,-100);g.stroke();
 g.globalCompositeOperation='screen';
 const garland=(xa,ya,xb,yb,count,colors,size)=>{
  for(let i=0;i<count;i++){const f=i/(count-1),xx=ease(xa,xb,f),yy=ease(ya,yb,f)+Math.sin(f*Math.PI)*(xa< -60?-3:1),color=colors[i%colors.length];
   g.shadowColor=color;g.shadowBlur=10;g.fillStyle=color;g.globalAlpha=.80+.19*Math.sin(phase+i*1.1)**2;
   g.beginPath();g.arc(xx,yy,size,0,tau);g.fill();
  }
 };
 garland(-72,-6,72,0,44,['#59e9ff','#ed63ee','#ffba61','#6aff9a','#b078ff'],1.23);
 garland(-25,-31,44,-31,20,['#66dfff','#b5f8ff','#497dff'],1.25);
 garland(5,-68,24,-68,8,['#66dfff','#b5f8ff'],1.3);
 garland(56,-4,72,-100,26,['#5db1ff','#ad89fc','#4fe8ff'],.98);
 g.shadowBlur=0;g.globalAlpha=.95;
 g.fillStyle='#ef586a';g.beginPath();g.ellipse(-37,-22,6.1,12,-.10,0,tau);g.fill();
 g.fillStyle='#ffe4bd';g.beginPath();g.arc(-37,-29,4.55,0,tau);g.fill();
 g.fillStyle='#ec5061';g.beginPath();g.moveTo(-43,-30);g.lineTo(-37,-41);g.lineTo(-32,-30);g.closePath();g.fill();
 g.fillStyle='#e8fff3';g.fillRect(-44,-31,13,2);g.fillRect(-42,-17,9,2);
 for(let j=0;j<5;j++){
  const yy=-72-j*3.5,gx=13-j*.5,ww=9-j*1.5;
  g.strokeStyle=j%2?'#7bfddf':'#a0c6ff';g.lineWidth=1.8;g.beginPath();g.moveTo(gx-ww/2,yy);g.lineTo(gx+ww/2,yy);g.stroke();
 }
}
let boatArt;
function drawParadeBoat(t,bass,air){
 if(!boatArt){
  // Bake the expensive individual bulb shadows once. Cross-fade two light patterns.
  boatArt=[0,1.3].map(phase=>{
   const sprite=document.createElement('canvas');sprite.width=352;sprite.height=304;
   const brush=sprite.getContext('2d');brush.setTransform(2,0,0,2,176,254);
   paintParadeBoat(brush,phase);return sprite;
  });
 }
 const {x,facing,width}=boatPose(t);
 const y=h*(.545+.0038*Math.sin(stagePhase*1.64)+bass*.0037);
 const scale=Math.min(w,h)*.00112;
 g.save();g.translate(x*w,y);g.rotate(.036*Math.sin(stagePhase*.98));g.scale(scale*facing,scale);
 const flicker=(.5+.5*Math.sin(t*2.35))*(.15+air*.35);
 g.drawImage(boatArt[0],-88*width,-127,176*width,152);
 g.globalAlpha=flicker;g.drawImage(boatArt[1],-88*width,-127,176*width,152);g.globalAlpha=1;
 g.scale(width,1);
 for(let i=0;i<22;i++){
  const xx=-66+i*6.1+Math.sin(t*1.9+i)*2,yy=14+(i%4)*1.4;
  g.strokeStyle=['rgba(72,164,238,.26)','rgba(230,88,218,.24)','rgba(116,225,157,.23)'][i%3];
  g.lineWidth=1.1;g.beginPath();g.moveTo(xx,yy);g.lineTo(xx+4+1.6*Math.sin(t*2.2+i),yy+3+(i%3)*4);g.stroke();
 }
 g.restore();
}

function draw(ms){
 if(!mode)return;
 const t=ms*.001,elapsed=lastFrame?(t-lastFrame)*1000:0,dt=clamp(elapsed/1000,.001,.065);lastFrame=t;
 if(boatStart===null)boatStart=t;
 if(reduce.matches){
  window.HoneyglassOcean?.show(false);
  if(!reducedDrawn){sky.reset();g.clearRect(0,0,w,h);drawParadeBoat(0,0,0);reducedDrawn=true;}
  raf=requestAnimationFrame(draw);return;
 }
 reducedDrawn=false;
 const nextQuality=sampleBudget(elapsed);
 if(nextQuality!==quality){quality=nextQuality;size();}
 if(analyser)analyser.getByteFrequencyData(bins);
 const k=spectrum(43,115), d=spectrum(115,235), lowMid=spectrum(235,840), mid=spectrum(840,2500), high=spectrum(2800,8500);
 const m=stemReady?meterStems():{drums:Math.max(k*.88,d*.73,high*.74),bass:k,keys:lowMid,guitar:mid,vocals:(lowMid+mid)*.43};
 let rms=0;
 if(analyser&&typeof analyser.getFloatTimeDomainData==='function'){
  if(!rmsData||rmsData.length!==analyser.fftSize)rmsData=new Float32Array(analyser.fftSize);
  analyser.getFloatTimeDomainData(rmsData);
  let sum=0;for(let i=0;i<rmsData.length;i++)sum+=rmsData[i]*rmsData[i];
  rms=Math.sqrt(sum/rmsData.length);
 }
 m.volume=clamp(Math.max(1-Math.exp(-9*rms),k*.35,lowMid*.31,high*.22));
 m.treble=high;
 if(ctx!==activeContext){activeContext=ctx;wavePulse?.reset();}
 if(!wavePulse&&window.HoneyglassOcean?.trackAudio)wavePulse=window.HoneyglassOcean.trackAudio();
 const pulse=wavePulse?.sample(ctx?.currentTime??t,dt,stemReady?m.drums:Math.max(k,m.drums*.82),m.volume);
 if(pulse)m.volume=pulse.loud;
 for(const key of Object.keys(slow))slow[key]+=(m[key]-slow[key])*(1-Math.exp(-dt*(m[key]>slow[key]?16:4.5)));
 g.clearRect(0,0,w,h);
 const U=Math.min(w,h), playing=!!analyser;
 stageEnergy=musicFrame(t,dt,m,stemReady);
 const drums=stageEnergy.drums,bass=stageEnergy.bass,volume=stageEnergy.volume;
 const strike=playing?drums.hit:0;
 // Immediate drum accents stay in time; the associated swell travels in from offshore.
 if(strike>.23){
  const intensity=clamp(.18+volume.level*.25+bass.level*.26+strike*.48);
  newSwell(t,intensity,pulse?.period);
  const e=waves.at(-1);
  shoreGlints.push({x:e.x,t,a:strike*.43});
 }
 if(bass.hit>.40&&t-(cooldowns.softWave??-99)>.64&&!waves.some(e=>t-e.t<.22)){
  newSwell(t,.22+bass.hit*.54,pulse?.period);cooldowns.softWave=t;
 }
 if(playing&&volume.level>.17&&t-(cooldowns.ambient??-99)>3.30-volume.level&& !waves.some(e=>t-e.t<1.12)){
  newSwell(t,.15+volume.level*.33+bass.level*.34);cooldowns.ambient=t;
 }
 const levels=Object.fromEntries(Object.entries(stageEnergy).map(([k,v])=>[k,v.level]));
 const gpu=window.HoneyglassOcean?.frame(dt,levels,strike,seaPacketUniforms(t),quality)??false;
 g.globalCompositeOperation='screen';
 drawInstrumentWorld(t,dt,U);
 sky.draw(g,w,h,t,dt,stageEnergy,playing,quality);
 drawMovingSurf(t,U,gpu);
 shoreGlints=shoreGlints.filter(p=>t-p.t<1.48).slice(-28);
 for(const p of shoreGlints){
  const a=t-p.t;if(a<0)continue;
  const y=coast(p.x)+.014+a*.016, r=(.010+a*.065)*U, f=Math.pow(1-a/1.48,2);
  g.save();g.translate(p.x*w,y*h);g.scale(1,.17);glow(0,0,r,'255,181,82',p.a*f*.82);g.restore();
 }
 // A few strong sustained chords still grow reeds; ordinary notes have their own faster visuals.
 for(const k of ['keys','guitar'])if(stemReady&&stageEnergy[k].hit>.79&&stageEnergy[k].level>.36&&t-(cooldowns['reed'+k]??-99)>6.5){
   newTree(t,stageEnergy[k].hit,k);cooldowns['reed'+k]=t;
 }
 g.globalCompositeOperation='source-over';
 if(clapAnalyser&&(!stemReady||stemMeters.drums?.clap)){
  const drum=stemReady?stemMeters.drums:null,meter=drum?.clap??clapAnalyser,frequency=drum?.bins??clapBins;
  meter.getByteFrequencyData(frequency);
  const hz=ctx.sampleRate/meter.fftSize;
  const mid=percBand(frequency,hz,730,2450),high=percBand(frequency,hz,2550,7800);
  const bass=percBand(frequency,hz,45,170).power;
  fishShow.sample(ctx.currentTime,t,dt,{mid:mid.power,high:high.power,bass,spread:Math.min(mid.spread,high.spread)},stageSens,coast);
 }
 fishShow.draw(g,t,w,h,quality);
 trees=trees.filter(q=>t-q.t<22);
 for(const tree of trees)drawTree(tree,t,dt,stageEnergy[tree.part].level);
 drawParadeBoat(t-boatStart,stageEnergy.bass.level,stageEnergy.treble.level);
 raf=requestAnimationFrame(draw);
}

function toggle(){
  mode=!mode;document.body.classList.toggle('party',mode);$('party').setAttribute('aria-pressed',String(mode));$('party').textContent=mode?'Back to Lab':'Party Mode';
  for(const id of ['mic','track','demo','stems','sensitivityWrap','status','fx','partyMoon'])$(id).hidden=!mode;
  ui.classList.toggle('setup',mode);reveal();
  if(mode){boatStart=null;reducedDrawn=false;window.HoneyglassOcean?.show(true);oceanReset();status('Choose a source. True instrument tracking uses synchronized stems.');raf=requestAnimationFrame(draw)}
  else{window.HoneyglassOcean?.show(false);cancelAnimationFrame(raf);stopSource();oceanReset();document.documentElement.style.removeProperty('--pulse')}
}
async function select(kind,file){
  stopSource(); const token=generation;ui.classList.add('setup');status(kind==='mic'?'Allow microphone access in your browser…':'Starting audio…');
  try{
    const ac=await startGraph();if(token!==generation)return;
    if(kind==='mic'){
      if(!navigator.mediaDevices?.getUserMedia)throw Error('Mic unavailable here. Open the downloaded HTML in Chrome or Edge, or play an audio file.');
      const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
      if(token!==generation){s.getTracks().forEach(t=>t.stop());return}
      stream=s;ac.createMediaStreamSource(s).connect(analyser);
      s.getAudioTracks()[0].addEventListener('ended',()=>{if(token===generation){stopSource();status('Microphone disconnected. Choose an audio source.');ui.classList.add('setup')}});
      active('Room mic • frequency mode');
    }else{
      const output=ac.createGain();output.gain.value=kind==='demo'?.39:.95;analyser.connect(output).connect(ac.destination);
      if(kind==='track'){
        audio=document.createElement('audio');url=URL.createObjectURL(file);audio.src=url;audio.loop=true;
        ac.createMediaElementSource(audio).connect(analyser);await audio.play(); if(token!==generation)return;active('Full mix • frequency mode');
      }else{
        step=0;nextBeat=ac.currentTime+.04;
        const clapNoise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.12),ac.sampleRate);
        const samples=clapNoise.getChannelData(0);
        for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*Math.exp(-i/(ac.sampleRate*.046));
        const clap=(at)=>{
         const source=ac.createBufferSource(), band=ac.createBiquadFilter(), gain=ac.createGain();
         source.buffer=clapNoise;band.type='highpass';band.frequency.value=850;
         gain.gain.value=.32;source.connect(band).connect(gain).connect(analyser);source.start(at);
        };
        const note=(f,at,d,vol,type)=>{const osc=ac.createOscillator(), env=ac.createGain();osc.type=type;osc.frequency.value=f;env.gain.setValueAtTime(.001,at);env.gain.exponentialRampToValueAtTime(vol,at+.018);env.gain.exponentialRampToValueAtTime(.001,at+d);osc.connect(env).connect(analyser);osc.start(at);osc.stop(at+d+.02)};
        const schedule=()=>{if(token!==generation)return;while(nextBeat<ac.currentTime+.15){const bar=Math.floor(step/16)%4,s=step++%16,bass=[55,65.41,49,43.65][bar];
          if(s%2===0){note(bass,nextBeat,.20,.53,'sine');note(1700+s*34,nextBeat,.055,.10,'triangle')}
          if(s%4===2){note(190,nextBeat,.10,.18,'triangle');clap(nextBeat);}
          if(s%4!==0)note(bass*4*(s===7?1.5:1),nextBeat,.19,.18,'triangle');
          if(s===6||s===14)for(const pitch of [4,6,9.51])note(bass*pitch,nextBeat,.37,.14,'triangle');
          if(s===15)for(const pitch of [8,12,15.98])note(bass*pitch,nextBeat,.32,.14,'sawtooth'); nextBeat+=.25;}};
        schedule();loop=setInterval(schedule,55);active('Built-in synth playing');
      }
    }
  }catch(e){if(token!==generation)return;stopSource();status(kind==='mic'&&e.name==='NotAllowedError'?'Microphone not allowed. Allow it in your browser, or play an audio file.':e.message||'Audio could not start.');ui.classList.add('setup')}
}
async function fullscreen(){
  try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();}
  catch{} reveal();
}
$('party').onclick=toggle;$('full').onclick=fullscreen;$('mic').onclick=()=>select('mic');$('demo').onclick=()=>select('demo');
$('file').onchange=e=>{const f=e.target.files[0];if(f)select('track',f)};
addEventListener('pointermove',reveal,{passive:true});reveal();
addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,textarea'))return;
 const key=e.key.toLowerCase();if(key==='p'){e.preventDefault();toggle()}else if(key==='f'){e.preventDefault();fullscreen()}});
addEventListener('pagehide',()=>{if(mode){mode=false;cancelAnimationFrame(raf);stopSource()}});

const stemSlots=[
 {id:'drums', label:'Drums', detail:'Breaking waves and clap-triggered fish'},
 {id:'bass',label:'Bass',detail:'Swell and honey backwash'},
 {id:'keys',label:'Keys / synth',detail:'Moving sky color and glass blooms'},
 {id:'guitar',label:'Guitar / other',detail:'Tide rings and shoreline reeds'},
 {id:'vocals',label:'Vocals',detail:'Cloud ribbons and moonlight'}
];
let stemMeters={}, stemReady=false, stemPlayers=[];
const sd=$('stemDialog');
for(const slot of stemSlots){
 if(!sd)break;
 const label=document.createElement('label');const title=document.createElement('span');title.textContent=slot.label;
 const desc=document.createElement('small');desc.textContent=slot.detail;
 const input=document.createElement('input');input.type='file';input.accept='audio/*,.wav,.mp3,.flac,.m4a,.ogg';input.id='stem-'+slot.id;
 label.append(title,desc,input);$('stemFields').append(label);
}
function stopStems(){
 for(const p of stemPlayers){p.onended=null;try{p.stop()}catch{}}
 stemPlayers=[];stemReady=false;stemMeters={};
}
async function playStems(){
 const files=stemSlots.map(s=>[s,$('stem-'+s.id).files[0]]).filter(x=>x[1]);
 if(!files.length){$('stemHelp').textContent='Choose at least one stem to start.';return}
 sd.close(); stopSource();oceanReset();
 const token=generation;status('Decoding stems locally…');ui.classList.add('setup');
 try{
  const ac=await startGraph();if(token!==generation)return;
  const loaded=[];
  for(const [s,f] of files){
   if(f.size>70*1024*1024)throw Error(s.label+' is over 70 MB. Export a shorter or compressed stem and retry.');
   if(token!==generation)return;
   let b;
   try{b=await ac.decodeAudioData(await f.arrayBuffer())}catch{throw Error('Could not decode '+f.name+'. Try WAV or MP3.')}
   if(token!==generation)return;
   loaded.push([s,b]);
  }
  const mix=ac.createGain();mix.gain.value=loaded.length>2?.78:.9;
  mix.connect(analyser);analyser.connect(ac.createDynamicsCompressor()).connect(ac.destination);
  const when=ac.currentTime+.12;let longest=null,longestDuration=0;
  for(const [s,b] of loaded){
   const player=ac.createBufferSource();player.buffer=b;const meter=ac.createAnalyser();
   meter.fftSize=1024;meter.smoothingTimeConstant=.4;player.connect(meter).connect(mix);
   const clap=s.id==='drums'?clapMeter(ac):null;
   if(clap)meter.connect(clap);
   stemMeters[s.id]={meter,time:new Float32Array(meter.fftSize),peak:0,clap,bins:clap?new Uint8Array(clap.frequencyBinCount):null};
   stemPlayers.push(player);
   if(b.duration>longestDuration){longestDuration=b.duration;longest=player}
  }
  stemReady=true;
  for(const player of stemPlayers)player.start(when);
  longest.onended=()=>{if(token===generation){stopSource();status('Stems finished. Open Stems to replay.');ui.classList.add('setup');}};
  active('Synced stems · '+loaded.map(([s])=>s.label).join(' / '));
 }catch(e){if(token!==generation)return;stopSource();status(e.message||'The stems could not be played.');ui.classList.add('setup');}
}
function meterStems(){
 const out={};
 for(const slot of stemSlots){
  const id=slot.id,a=stemMeters[id];if(!a){out[id]=0;continue}
  a.meter.getFloatTimeDomainData(a.time);
  let energy=0,max=0;for(const v of a.time){energy+=v*v;max=Math.max(max,Math.abs(v))}
  const rms=Math.sqrt(energy/a.time.length);
  a.peak=Math.max(.045,Math.max(rms,a.peak*.991));
  out[id]=clamp((rms/a.peak)*.81+max*.23);
 }
 return out;
}
$('sensitivity').addEventListener('input',e=>{stageSens=Number(e.target.value);$('sensitivityValue').textContent=stageSens.toFixed(2)+'×'});
$('stems').onclick=()=>{$('stemHelp').textContent='Choose exports from the same song, all starting at the same timestamp. Files stay on this device.';sd.showModal();};
$('stemPlay').onclick=playStems;
$('stemClose').onclick=()=>sd.close();

