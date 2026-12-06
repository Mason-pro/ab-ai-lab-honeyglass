// At either end of the crossing the boat eases to a stop, turns through an
// end-on silhouette, and heads back with its bow facing the new direction.
export function boatPose(seconds) {
 const angle=seconds*.081;
 const heading=Math.cos(angle);
 const facing=heading>=0?-1:1; // The unmirrored sprite has its bow on the left.
 const width=.16+.84*Math.min(1,Math.abs(heading)*4);
 return {x:.235+.065*Math.sin(angle),facing,width};
}

export function backingRatio(width,height,deviceRatio,maxWidth,maxHeight) {
 return Math.min(deviceRatio||1,1.25,maxWidth/width,maxHeight/height);
}

export function frameBudget() {
 let elapsed=0,frames=0,slow=0,good=0,tier=0;
 return delta=>{
  if(delta<=0||delta>250){elapsed=frames=slow=good=0;return tier;}
  elapsed+=delta;frames++;
  if(elapsed>=850){
   if(elapsed/frames>23){
    good=0;
    if(++slow>=2){tier=Math.min(2,tier+1);slow=0;}
   }else if(elapsed/frames<19){
    slow=0;
    if(++good>=12){tier=Math.max(0,tier-1);good=0;}
   }else{good=slow=0;}
   elapsed=frames=0;
  }
  return tier;
 };
}
