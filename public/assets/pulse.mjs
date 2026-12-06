export function trackAudio(){
 let lastBeat=-99,lastAudioTime=-1,period=0,conf=0,baseline=0,flux=0,prev=0,loud=0;
 return {
  reset(){lastBeat=-99;lastAudioTime=-1;period=0;conf=0;baseline=0;flux=0;prev=0;loud=0},
  sample(time,dt,raw,volume){
    const incoming=Number.isFinite(raw)?Math.max(0,Math.min(1,raw)):0;
    const target=Number.isFinite(volume)?Math.max(0,Math.min(1,volume)):0;
    loud+=(target-loud)*(1-Math.exp(-dt*(target>loud?20:5.5)));
    const rising=Math.max(0,incoming-prev);
    flux=Math.max(rising,flux*Math.exp(-dt*19));
    prev=incoming;
    const gate=Math.max(.18,baseline*1.32+.092);
    const debounce=period&&conf>=2?Math.max(.20,period*.58):.235;
    const isNew=time>lastAudioTime;
    lastAudioTime=time;
    let beat=0;
    if(isNew && incoming>gate && (flux>.063||incoming>baseline+.165) && time-lastBeat>debounce){
      beat=Math.min(1,.34+flux*1.65+incoming*.50);
      const gap=time-lastBeat;
      if(gap>.27&&gap<1.05){
        if(!period||Math.abs(gap-period)<period*.23){period=period?period*.74+gap*.26:gap;conf++}
        else if(Math.abs(gap/2-period)<period*.2)period=period*.9+gap*.05;
        else {conf=Math.max(0,conf-1);if(conf===0)period=gap}
      }
      lastBeat=time;
    }
    baseline+=(incoming-baseline)*(1-Math.exp(-dt*(incoming>baseline?6:4)));
    return {beat,period:conf>=2?period:0,loud};
  }
 };
}
