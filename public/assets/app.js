
const $=s=>document.getElementById(s), ui=$('controls'), canvas=$('fx'), g=canvas.getContext('2d');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const Audio=window.AudioContext||window.webkitAudioContext;
let ctx, analyser, bins, stream, audio, url, loop, raf, hide, generation=0, mode=false, step=0, nextBeat=0;
let trees=[],current='', w=0,h=0,dpr=1;
function size(){dpr=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;canvas.width=w*dpr;canvas.height=h*dpr;g.setTransform(dpr,0,0,dpr,0,0)}
addEventListener('resize',size); size();
function reveal(){ui.classList.add('reveal');clearTimeout(hide);hide=setTimeout(()=>ui.classList.remove('reveal'),4300)}
function status(s){$('status').textContent=s}
function stopSource(){
  generation++; stopStems(); clearInterval(loop);loop=null;
  stream?.getTracks().forEach(t=>t.stop()); stream=null;
  if(audio){audio.pause();audio.removeAttribute('src');audio.load();audio=null}
  if(url){URL.revokeObjectURL(url);url=null}
  if(ctx){ctx.close().catch(()=>{});ctx=null}
  analyser=null;bins=null;current='';$('file').value='';
}
async function startGraph(){
  if(!Audio)throw Error('This browser does not support audio visualization.');
  const ac=new Audio();ctx=ac;analyser=ac.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=.50;
  bins=new Uint8Array(analyser.frequencyBinCount);await ac.resume();return ac;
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
let lastFrame=0, slow={drums:0,bass:0,keys:0,guitar:0,vocals:0,volume:0,treble:0}, baselines={}, cooldowns={}, beads=[], breakers=[], honey=[], shorePhase=0;
const tau=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),rnd=(a,b)=>a+Math.random()*(b-a);
function oceanReset(){
 lastFrame=0;wavePulse?.reset();window.HoneyglassOcean?.reset();cooldowns={};baselines={};Object.keys(slow).forEach(k=>slow[k]=0);
 beads=[];breakers=[];trees=[];honey=[];shorePhase=0;woodCount=0;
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
function rupture(b,t){
 const n=Math.round(23+b.force*67);
 for(let i=0;i<n;i++){
  const x=clamp(b.x+rnd(-.10,.10),.01,.99),y=coast(x);
  beads.push({x,y,vx:rnd(-.08,.13),vy:-rnd(.05,.24)*(.56+b.force*.74),t,ttl:rnd(.38,1.4),radius:rnd(.55,2.25),gold:i%6===0});
 }
 for(let j=0;j<5;j++){const x=clamp(b.x+rnd(-.10,.10));honey.push({x,t:t+rnd(0,.15),a:rnd(.35,1)*b.force});}
 if(beads.length>390)beads.splice(0,beads.length-390);
}
function wave(t,force,period){
 const x=rnd(.16,.94);breakers.push({x,t,force,span:rnd(.18,.38),duration:period?clamp(period*1.8,.54,1.65):1.60-force*.70,hit:false,phase:rnd(0,tau)});
}
function draw(ms){
 if(!mode)return;
 const t=ms*.001,dt=clamp(t-lastFrame,.001,.065);lastFrame=t;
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
 if(reduce.matches){window.HoneyglassOcean?.show(false);raf=requestAnimationFrame(draw);return;}
 const U=Math.min(w,h),v=slow.volume,b=slow.bass, playing=!!analyser;
 const strike=playing?(pulse?.beat??(pop(t,'drums',m.drums,.24,dt,.24)?.62:0)):0;
 const gpu=window.HoneyglassOcean?.frame(dt,slow,strike)??false;
 if(strike>0)wave(t,clamp(.14+v*.36+b*.40+strike*.30),pulse?.period);
 const interval=3.2-v*.92-b*.47;
 shorePhase+=dt*(.19+v*.43+b*.54);
 if(playing && v>.15 && t-(cooldowns.ambient??-99)>interval && (!strike&&!pulse?.period) &&
    !breakers.some(a=>t-a.t<1.0)){wave(t,clamp(.12+v*.40+b*.41));cooldowns.ambient=t;}
 if(playing&&pop(t,'keys',m.keys,.239,dt,1.08))newTree(t,m.keys,'keys');
 if(playing&&pop(t,'guitar',m.guitar,.245,dt,1.22))newTree(t,m.guitar,'guitar');
 g.globalCompositeOperation='screen';
 glow(w*.72,h*.292,U*.25,'103,201,255',.14+slow.vocals*.54);
 glow(w*.37,h*.36,U*.42,'192,68,240',.06+slow.vocals*.23);
 if(slow.vocals>.06){
  for(let j=0;j<4;j++){
   const a=g.createLinearGradient(0,0,w,0);a.addColorStop(0,'#0000');a.addColorStop(.52,'rgba(211,118,255,'+slow.vocals*.27+')');a.addColorStop(1,'#0000');
   g.beginPath();
   for(let i=0;i<=60;i++){const x=i/60;const y=h*(.22+j*.037+Math.sin(x*8+shorePhase*.64+j*.37)*.050+Math.sin(x*16-t*.41)*.02);
    i?g.lineTo(x*w,y):g.moveTo(0,y)}
   g.strokeStyle=a;g.lineWidth=U*(.010+j*.006);g.stroke();
  }
 }
 if(slow.treble>.13){
  const fl=clamp((slow.treble-.13)*1.7);
  const x=w*.72,y=h*.292;const a=g.createLinearGradient(w*.15,0,w,0);a.addColorStop(0,'#0000');a.addColorStop(.66,'rgba(123,221,255,'+fl*.66+')');a.addColorStop(1,'#0000');
  g.fillStyle=a;g.fillRect(w*.15,y,w*.85,1+fl*2);
  for(let i=0;i<4;i++)glow(x-w*(.13+i*.09),y+h*(.055+i*.050),U*(.009+i*.012),'161,95,255',fl*(.26-i*.033));
 }
 if(!gpu)for(let row=0;row<9;row++){
  const p=(shorePhase*.65+row/9)%1;
  g.beginPath();
  for(let i=0;i<=64;i++){
   const x=i/64,shore=coast(x), y=.52+(shore-.54)*p+Math.sin(x*21+shorePhase*2+row*.8)*.008*(.45+p+b);
   i?g.lineTo(x*w,y*h):g.moveTo(0,y*h)
  }
  const a=g.createLinearGradient(0,0,w,0);a.addColorStop(0,'#0000');a.addColorStop(.35,'rgba(63,187,255,'+(.09+b*.20)*p+')');a.addColorStop(.77,'rgba(102,237,255,'+(.10+b*.25)*p+')');a.addColorStop(1,'#0000');
  g.strokeStyle=a;g.lineWidth=1+p*(1+b*3);g.stroke();
 }
 breakers=breakers.filter(e=>t-e.t<e.duration+1.05);
 for(const e of breakers){
  const phase=(t-e.t)/e.duration,run=Math.min(1,phase);
  if(phase>.95&&!e.hit){e.hit=true;rupture(e,t)}
  const alpha=clamp(.20+phase*1.7)*(1-clamp((phase-1)*1.5))*.78;
  const x0=clamp(e.x-e.span),x1=clamp(e.x+e.span);
  const line=g.createLinearGradient(x0*w,0,x1*w,0);line.addColorStop(0,'#afefff00');line.addColorStop(.44,'rgba(109,234,252,'+alpha+')');line.addColorStop(.65,'rgba(247,255,253,'+alpha+')');line.addColorStop(1,'#afefff00');
  const points=[];
  for(let i=0;i<=64;i++){const k=i/64,x=x0+(x1-x0)*k,edge=coast(x),offshore=Math.max(.540,edge-.235);
   const y=offshore+(edge-offshore)*run+(Math.sin(k*8+e.phase)*.017+Math.sin(k*39+e.phase)*.004)*(e.force+.32)*Math.sin(k*Math.PI);
   points.push([x*w,y*h]);}
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y);for(let i=points.length-1;i>=0;i--)g.lineTo(points[i][0],points[i][1]-h*(.006+e.force*.040)*Math.sin(i/64*Math.PI));g.closePath();
  g.fillStyle='rgba(25,144,194,'+(alpha*.24)+')';g.fill();
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.lineWidth=.75+alpha*(1.1+e.force*4.6);g.strokeStyle=line;g.stroke();
  if(phase>1){const retreat=clamp((phase-1)*1.63);g.beginPath();for(const [x,y] of points)g.lineTo(x,y+h*.037*Math.sin(retreat*Math.PI));g.strokeStyle='rgba(255,193,84,'+alpha*.42+')';g.lineWidth=1;g.stroke();}
 }
 honey=honey.filter(p=>t-p.t<2.1);
 for(const p of honey){
  const life=t-p.t;if(life<0)continue;const y=coast(p.x)+.015+life*.013, r=(.012+life*.039)*U;
  g.save();g.translate(p.x*w,y*h);g.scale(1,.24);glow(0,0,r,'255,166,45',p.a*(1-life/2.1)*.72);g.restore();
 }
 beads=beads.filter(p=>t-p.t<p.ttl);
 for(const p of beads){
  const a=t-p.t, x=(p.x+p.vx*a)*w,y=(p.y+p.vy*a+.31*a*a)*h,alpha=(1-a/p.ttl)*.9;
  g.beginPath();g.moveTo(x,y);g.lineTo(x-p.vx*w*.024,y-(p.vy+.62*a)*h*.024);
  g.strokeStyle='rgba('+(p.gold?'255,197,93':'174,248,255')+','+alpha+')';g.lineWidth=p.radius;g.stroke();
 }
 g.globalCompositeOperation='source-over';
 trees=trees.filter(q=>t-q.t<22);
 for(const tree of trees)drawTree(tree,t,dt,slow[tree.part]);
 raf=requestAnimationFrame(draw);
}

function toggle(){
  mode=!mode;document.body.classList.toggle('party',mode);$('party').setAttribute('aria-pressed',String(mode));$('party').textContent=mode?'Back to Lab':'Party Mode';
  for(const id of ['mic','track','demo','stems','status','fx'])$(id).hidden=!mode;
  ui.classList.toggle('setup',mode);reveal();
  if(mode){window.HoneyglassOcean?.show(true);oceanReset();status('Choose a source. True instrument tracking uses synchronized stems.');raf=requestAnimationFrame(draw)}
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
        const note=(f,at,d,vol,type)=>{const osc=ac.createOscillator(), env=ac.createGain();osc.type=type;osc.frequency.value=f;env.gain.setValueAtTime(.001,at);env.gain.exponentialRampToValueAtTime(vol,at+.018);env.gain.exponentialRampToValueAtTime(.001,at+d);osc.connect(env).connect(analyser);osc.start(at);osc.stop(at+d+.02)};
        const schedule=()=>{if(token!==generation)return;while(nextBeat<ac.currentTime+.15){const bar=Math.floor(step/16)%4,s=step++%16,bass=[55,65.41,49,43.65][bar];
          if(s%2===0){note(bass,nextBeat,.20,.53,'sine');note(1700+s*34,nextBeat,.055,.10,'triangle')}
          if(s%4===2)note(190,nextBeat,.10,.18,'triangle');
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
 {id:'drums', label:'Drums', detail:'Foam, spray, breakers'},
 {id:'bass',label:'Bass',detail:'Swell and honey backwash'},
 {id:'keys',label:'Keys / synth',detail:'Birch and cedar'},
 {id:'guitar',label:'Guitar / other',detail:'Mangrove and willow'},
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
   stemMeters[s.id]={meter,time:new Float32Array(meter.fftSize),peak:0};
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
  a.peak=Math.max(.10,Math.max(rms,a.peak*.994));
  out[id]=clamp((rms/a.peak)*.81+max*.23);
 }
 return out;
}
$('stems').onclick=()=>{$('stemHelp').textContent='Choose exports from the same song, all starting at the same timestamp. Files stay on this device.';sd.showModal();};
$('stemPlay').onclick=playStems;
$('stemClose').onclick=()=>sd.close();

