const fade=(v)=>Math.max(0,Math.min(1,v));
const tau=Math.PI*2;
const clock=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'});

export function easternTime(date){return clock.format(date)+' ET';}

export function swellTrack(origin,p){
 return origin+.23*(p*p*(3-2*p));
}

export function createSkyCues(){
 let strong=0,bright=0,nextDino=0,nextMeteor=12;
 return (t,dt,energy,active)=>{
  if(!active){strong=bright=0;return {};}
  const {volume,drums,keys,bass,treble}=energy;
  const groove=volume.level>.29 && (Math.max(bass.level,keys.level,drums.impulse)>.36);
  const sparkle=treble.level>.15 || (keys.level>.29&&keys.impulse>.26);
  strong=groove?Math.min(2,strong+dt):Math.max(0,strong-dt*1.8);
  bright=sparkle&&volume.level>.25?Math.min(1,bright+dt):Math.max(0,bright-dt*.22);
  const dinosaur=t>=nextDino&&strong>1.15&&(drums.hit>.27||keys.hit>.40);
  const meteors=t>=nextMeteor&&((bright>.19&&treble.hit>.23)||(strong>1.6&&keys.hit>.42));
  if(dinosaur){strong=0;nextDino=t+43;}
  if(meteors){bright=0;nextMeteor=t+29;}
  return {dinosaur,meteors};
 };
}

function oval(g,x,y,rx,ry,color){
 g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,tau);g.fill();
}

const leftRidge=[.3963,.4037,.3988,.3901,.384,.3802,.379,.3778,.379,.3802,.3827,.3852,.3914];
const rightRidge=[.4173,.4074,.3988,.3914,.3852,.3827,.3802,.379,.3778,.379,.3815,.384,.3889];
function ridge(x,lo,hi,samples){
 const p=fade((x-lo)/(hi-lo))*(samples.length-1),i=Math.min(samples.length-2,Math.floor(p));
 return samples[i]+(samples[i+1]-samples[i])*(p-i)+.0018;
}

function dinosaur(g,x,y,s,p,bass,hunter){
 g.save();g.translate(x,y);g.scale(s,Math.abs(s));g.fillStyle='#101f1c';g.strokeStyle='rgba(168,195,153,.53)';g.lineWidth=1;
 const bob=Math.sin(p*8)*(.35+bass*1.5);
 g.translate(0,bob-1);g.beginPath();
 if(hunter){
  g.moveTo(-41,-13);g.quadraticCurveTo(-26,-9,-14,-18);
  g.quadraticCurveTo(-5,-24,8,-19);g.quadraticCurveTo(16,-20,17,-31);
  g.lineTo(21,-35);g.quadraticCurveTo(28,-37,34,-32);g.lineTo(37,-28);
  g.lineTo(26,-28);g.lineTo(32,-25);g.lineTo(22,-24);g.quadraticCurveTo(18,-18,12,-14);
  g.quadraticCurveTo(5,-7,-9,-10);g.quadraticCurveTo(-22,-9,-41,-13);
 }else{
  g.moveTo(-40,-13);g.quadraticCurveTo(-28,-5,-14,-15);
  g.quadraticCurveTo(3,-25,15,-17);g.quadraticCurveTo(21,-21,24,-37);
  g.quadraticCurveTo(28,-49,34,-50);g.quadraticCurveTo(41,-50,41,-45);
  g.quadraticCurveTo(39,-42,34,-44);g.quadraticCurveTo(31,-44,30,-32);
  g.quadraticCurveTo(27,-10,15,-10);g.quadraticCurveTo(0,-4,-10,-10);
  g.quadraticCurveTo(-25,-6,-40,-13);
 }
 g.fill();g.stroke();
 g.strokeStyle='#101f1c';g.lineCap='round';g.lineWidth=hunter?4.5:4;
 (hunter?[-7,3]:[-12,-6,8,14]).forEach((root,i)=>{
  const swing=Math.sin(p*8+i*Math.PI*.72)*(hunter?6:4);
  g.beginPath();g.moveTo(root,-13);g.lineTo(root-2+swing*.45,-6);g.lineTo(root+swing,-bob+1);g.lineTo(root+swing+3,-bob+1);g.stroke();
 });
 if(hunter){g.lineWidth=2;g.beginPath();g.moveTo(15,-19);g.lineTo(17,-14);g.lineTo(20,-16);g.stroke();}
 g.restore();
}

export function createSky(moon,glow){
 let cues=createSkyCues(),start=null,showDino=-100,shower=-100,storm=[],spring=0,velocity=0,halo=0,flow=0;
 const reset=()=>{cues=createSkyCues();start=null;showDino=shower=-100;storm=[];spring=velocity=halo=flow=0;moon.style.removeProperty('transform');};
 function draw(g,w,h,t,dt,d,playing,quality){
  if(start===null)start=t;t-=start;
  const cue=cues(t,dt,d,playing),synth=d.keys.level,drum=d.drums.hit,bass=d.bass.level,air=d.treble.level,vocal=d.vocals.level;
  if(cue.dinosaur)showDino=t;
  if(cue.meteors){
   shower=t;storm=Array.from({length:8},(_,i)=>({x:.30+Math.random()*.68,y:.028+Math.random()*.145,at:i*.235+Math.random()*.12,v:.16+Math.random()*.095,long:.046+Math.random()*.028}));
  }
  flow+=dt*(.23+synth*1.13+vocal*.41);
  halo=Math.max(halo*Math.exp(-dt*4.7),drum*.92,d.keys.hit*.49,d.treble.hit*.35);
  // Closed-form damped spring: stable across a long frame, without hard-clamping the bounce.
  if(drum>.12||d.bass.hit>.22)velocity-=2.2*drum+.59*d.bass.hit;
  velocity=Math.max(-3.8,velocity);
  const old=spring, decay=Math.exp(-dt*5), phase=dt*13, a=(velocity+old*5)/13;
  spring=decay*(old*Math.cos(phase)+a*Math.sin(phase));
  velocity=decay*((13*a-5*old)*Math.cos(phase)-(13*old+5*a)*Math.sin(phase));
  const y=h*(.293+spring*.10-Math.sin(flow*1.15)*bass*.008);
  const U=Math.min(w,h), scale=1+.095*bass+.10*halo;
  if(playing || Math.abs(spring)>.001 || halo>.003){
   moon.style.transform='translate(-50%,-50%) translateY('+Math.round(y-h*.293)+'px) scale('+scale.toFixed(3)+')';
  }else if(moon.style.transform){moon.style.removeProperty('transform');}
  g.save();
  g.globalCompositeOperation='screen';
  const mist=(.50*synth+.30*vocal+.20*air);
  if(playing&&mist>.009){
   // Two moving luminous cloud banks. Let the original cloud texture show through.
   const layers=quality===2?2:3;
   for(let j=0;j<layers;j++){
    const y0=h*(.07+j*.085),height=h*(.061+synth*.056);
    const fill=g.createLinearGradient(0,y0-height,0,y0+height*1.85);
    const tint=j===0?'121,172,255':j===1?'168,100,255':'54,219,215';
    fill.addColorStop(0,'rgba('+tint+',0)');
    fill.addColorStop(.38,'rgba('+tint+','+(mist*(.19+j*.028))+')');
    fill.addColorStop(.67,'rgba('+tint+','+(mist*.10)+')');
    fill.addColorStop(1,'rgba('+tint+',0)');
    g.fillStyle=fill;g.beginPath();
    for(let i=0;i<=24;i++){
     const x=i/24, yy=y0+h*(Math.sin(x*7+flow+j*1.9)*(.022+synth*.039)+Math.sin(x*17+flow*.72+j)*.012);
     if(i===0)g.moveTo(x*w,yy);else g.lineTo(x*w,yy);
    }
    g.lineTo(w,y0+height*1.85);g.lineTo(0,y0+height*1.85);g.closePath();g.fill();
   }
  }
  const moonlight=.14+halo*.33+bass*.15,sx=w*.72,r=U*(.105+halo*.047+bass*.018);
  glow(sx,y,r,'79,155,255',moonlight);
  {
   const edge=U*(.084+halo*.018);
   g.strokeStyle='rgba(164,219,255,'+(.095+halo*.32)+')';g.lineWidth=Math.max(1,U*.0014);
   g.beginPath();g.ellipse(sx,y,edge,edge,0,0,tau);g.stroke();
  }
  for(const e of storm){
   const k=t-shower-e.at;
   if(k<0||k>1.30)continue;
   const x=(e.x-k*e.v)*w, yy=(e.y+k*e.v*.56)*h;
   const length=e.long*w*(.25+.75*fade(k*4)),a=Math.sin(Math.PI*k/1.30);
   const tail=g.createLinearGradient(x,yy,x+length,yy-length*.36);
   tail.addColorStop(0,'rgba(224,251,255,'+(a*.89)+')');tail.addColorStop(.23,'rgba(123,154,255,'+(a*.47)+')');tail.addColorStop(1,'rgba(115,125,255,0)');
   g.strokeStyle=tail;g.lineWidth=.8+U*.0019;g.beginPath();g.moveTo(x,yy);g.lineTo(x+length,yy-length*.36);g.stroke();
   oval(g,x,yy,1.6,1.6,'rgba(240,255,255,'+a+')');
  }
  if(t-shower>3.4)storm=[];
  g.restore();
  const life=(t-showDino)/15;
  if(life>=0&&life<1){
   const morph=fade(6*life)*fade(6*(1-life)),left=.083+.097*life,right=.973-.065*life;
   g.save();g.globalAlpha=morph*.96;
   dinosaur(g,w*left,h*ridge(left,.082,.19,leftRidge),U*.00090,life*13,bass,false);
   // Farther right, a small theropod walks in the opposite direction.
   dinosaur(g,w*right,h*ridge(right,.873,.978,rightRidge),-U*.00077,life*16,bass,true);
   g.restore();
  }
 }
 return {draw,reset};
}
