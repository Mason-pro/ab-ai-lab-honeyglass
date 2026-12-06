const unit=v=>Math.max(0,Math.min(1,v)), tau=2*Math.PI;
const spots=[[.44,.59,1],[.64,.625,-1],[.75,.59,1],[.50,.665,-1],[.56,.61,1],[.80,.605,-1]];
const fade=(t,s)=>Math.exp(-t*s);

export function percBand(bins,hz,min,max){
 let sum=0,occupied=0,n=0;
 for(let i=Math.max(1,Math.ceil(min/hz));i<Math.min(bins.length,Math.ceil(max/hz));i++){
  const v=bins[i]/255;sum+=v*v;n++;if(v>.15)occupied++;
 }
 return n?{power:Math.sqrt(sum/n),spread:occupied/n}:{power:0,spread:0};
}

export function createClapMeter(){
 let midBase=0,highBase=0,prior=0,last=-99,armed=true;
 return (time,dt,{mid,high,bass,spread},sensitivity=1)=>{
  const floor=.065/Math.sqrt(sensitivity);
  const mf=Math.max(0,mid-midBase),hf=Math.max(0,high-highBase);
  const novelty=Math.sqrt(mf*hf);
  const level=Math.sqrt(mid*high);
  const broadband=spread>.15&&high>floor&&mid>floor;
  const attack=novelty-prior;
  midBase+=(mid-midBase)*(1-fade(dt,mid>midBase?8:17));
  highBase+=(high-highBase)*(1-fade(dt,high>highBase?8:17));
  prior=novelty;
  if(novelty<floor*.63)armed=true;
  if(!armed||time-last<.29||!broadband||novelty<floor*.71||attack<floor*.13||level<bass*.30)return 0;
  armed=false;last=time;
  return unit(.33+novelty*2.8+level*.72);
 };
}

export function fishHue({mid,high},position=0){
 // The spectral balance of the impact sets the color at launch.
 const brightness=high/Math.max(.001,mid+high);
 return 159+unit((brightness-.27)/.43)*170+(position%3-1)*9;
}

export function makeLeap(index,time,power,coast,hue=187){
 const [spot,depth,direction]=spots[index%spots.length];
 const range=.052+power*.027, x0=spot-range*direction/2,x1=spot+range*direction/2;
 const y0=Math.min(depth,coast(x0)-.035),y1=Math.min(depth+.005,coast(x1)-.035);
 return {index,time,power,direction,hue,x0,x1,y0,y1,span:.53+power*.25,apex:.054+.076*power};
}

export function leapAt(e,age,aspect=1){
 const p=unit(age/e.span);
 const y=e.y0+(e.y1-e.y0)*p-e.apex*4*p*(1-p);
 const pitch=Math.atan2(e.y1-e.y0-e.apex*4*(1-2*p),Math.abs(e.x1-e.x0)*aspect);
 return {p,x:e.x0+(e.x1-e.x0)*p,y,pitch};
}

function splash(g,x,y,U,age,strength,count){
 if(age<0||age>=.76)return;
 const p=age/.76,l=1-p;
 for(let j=0;j<2;j++){
  const r=U*(.007+p*(.062-j*.015))*strength;
  g.strokeStyle='rgba(191,245,255,'+(.71*l*l*strength)+')';
  g.lineWidth=Math.max(.65,U*.0016*l);g.beginPath();g.ellipse(x,y+j*U*.003,r,r*.26,0,0,tau);g.stroke();
 }
 if(age>.49)return;
 g.beginPath();
 for(let i=0;i<count;i++){
  const f=i/Math.max(1,count-1)*2-1;
  const dx=f*(.083+(i%4)*.016)*age*U*strength;
  const dy=(-(.14+.18*(1-Math.abs(f))+(i%3)*.028)*age+age*age*.61)*U*strength;
  if(dy>=0)continue;
  g.moveTo(x+dx,y+dy);
  g.lineTo(x+dx-dx*.11,y+dy+U*(.002+(i%3)*.0012));
 }
 g.lineWidth=Math.max(.65,U*.0019*(1-age/.49));g.lineCap='round';
 g.strokeStyle='rgba(210,250,255,'+((1-age/.49)*.84*strength)+')';g.stroke();
}

function fish(g,e,v,t,w,h,U){
 const px=v.x*w,py=v.y*h,s=U*(.020+e.power*.016);
 // The silhouette points along the ballistic path: nose up at launch, down at entry.
 g.save();g.translate(px,py);g.scale(e.direction,1);g.rotate(v.pitch);g.scale(s,s);
 const flick=Math.sin(t*35)*.14;
 const h0=e.hue+16*Math.sin(v.p*Math.PI*1.5), shimmer=(.5+.5*Math.sin(t*16+e.index*2))*e.power;
 const ink=(sat,lit,shift=0)=>'hsl('+((h0+shift+360)%360)+','+sat+'%,'+lit+'%)';
 g.fillStyle=ink(55,57,-9);g.strokeStyle=ink(70,73);g.lineWidth=.045;
 g.beginPath();g.moveTo(-.63,-.04);g.quadraticCurveTo(-.96,-.25+flick,-1.27,-.52+flick);
 g.quadraticCurveTo(-1.17,-.14,-.99,0);g.quadraticCurveTo(-1.14,.14,-1.28,.41+flick);
 g.quadraticCurveTo(-.93,.25,-.63,.05);g.closePath();g.fill();g.stroke();
 const sheen=g.createLinearGradient(0,-.38,0,.33);
 sheen.addColorStop(0,ink(51,29,12));sheen.addColorStop(.42,ink(76,59+shimmer*16));sheen.addColorStop(.68,ink(77,85,-19));sheen.addColorStop(1,ink(58,60,-10));
 g.fillStyle=sheen;g.strokeStyle=ink(54,29);g.lineWidth=.048;
 g.beginPath();g.moveTo(-.76,-.045);g.quadraticCurveTo(-.39,-.36,.13,-.35);
 g.quadraticCurveTo(.52,-.33,.81,-.10);g.quadraticCurveTo(.91,-.03,.77,.072);
 g.quadraticCurveTo(.37,.33,-.06,.25);g.quadraticCurveTo(-.46,.20,-.76,.045);
 g.closePath();g.fill();g.stroke();
 g.fillStyle=ink(59,50,20);g.beginPath();g.moveTo(-.38,-.281);g.quadraticCurveTo(-.26,-.54,.02,-.48);g.lineTo(.16,-.33);g.closePath();g.fill();
 g.fillStyle=ink(55,53,-22);g.beginPath();g.moveTo(.32,.075);g.quadraticCurveTo(.08,.064,-.15,.33);g.quadraticCurveTo(.14,.32,.32,.075);g.fill();
 g.strokeStyle='rgba(229,255,245,.77)';g.lineWidth=.036;g.beginPath();g.moveTo(-.62,.018);g.quadraticCurveTo(.07,-.12,.52,-.07);g.stroke();
 g.fillStyle='#122b41';g.beginPath();g.arc(.58,-.146,.056,0,tau);g.fill();
 g.fillStyle='#e3ffff';g.beginPath();g.arc(.595,-.159,.018,0,tau);g.fill();
 g.restore();
}

export function createFishShow(){
 let meter=createClapMeter(),index=0,events=[];
 return {
  reset(){meter=createClapMeter();index=0;events=[];},
  sample(clock,t,dt,bands,sensitivity,coast){
   const strike=meter(clock,dt,bands,sensitivity);
   if(strike)events.push(makeLeap(index,t,strike,coast,fishHue(bands,index++)));
  },
  draw(g,t,w,h,quality){
   const U=Math.min(w,h);
   events=events.filter(e=>t-e.time<e.span+.76);
   for(const e of events){
    const age=t-e.time;
    splash(g,e.x0*w,e.y0*h,U,age,e.power*.73,quality===2?6:10);
    if(age<e.span){
     const v=leapAt(e,age,w/h);
     g.save();g.globalAlpha=unit(v.p*16)*unit((1-v.p)*16);fish(g,e,v,t,w,h,U);g.restore();
    }
    splash(g,e.x1*w,e.y1*h,U,age-e.span,e.power,quality===2?9:15);
   }
  }
 };
}
