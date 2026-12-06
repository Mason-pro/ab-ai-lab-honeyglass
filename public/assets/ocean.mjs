import {backingRatio} from './display.mjs';
import * as THREE from './vendor/three.module.min.js';
import {trackAudio} from './pulse.mjs';
import {createMusicMeter} from './music.mjs';

const vertex=`
uniform float uPhase,uBass,uDrive,uBeat,uWidth,uFov;
uniform vec4 uPackets[6];
varying vec3 vWorld;
varying vec3 vNormalSea;
varying float vDepth;
// Long, broken lines of open water swell. The phase advances toward the shore.
float outerSwell(float x,float d,float t){
  return d*.27-x*.075+t*1.22+.43*sin(x*.105+d*.036);
}
float sea(vec2 p) {
  float x=p.x, z=p.y;
  // Positive temporal phase sends wave crests down in depth, toward the observer.
  float a=sin(z*.80-x*.16+.38*sin(x*.43)+uPhase*1.83);
  float c=sin(z*1.43-x*.25+uPhase*2.19);
  float d=sin(z*2.37+x*.33+uPhase*3.12);
  float e=sin(z*3.9+x*1.55+uPhase*3.73);
  float unbroken=(a*.265+c*.116+d*.052+e*.016);
  float ridge=pow(.5+.5*sin(z*.78-x*.17+uPhase*1.78),5.);
  float swellRamp=1./(1.+max(0.,z)*.015);
  float depth=z+11.;
  float screenX=.5+x/(2.*depth*uFov*uWidth);
  float pulse=0.;
  for(int i=0;i<6;i++){
    vec4 f=uPackets[i];
    if(f.y<.001) continue;
    float delta=(depth-f.x)/(1.18+f.x*.018);
    float profile=exp(-delta*delta*1.9)-.23*exp(-(delta-1.05)*(delta-1.05)*1.25);
    float across=(screenX-f.z)/max(.001,f.w);
    pulse+=profile*f.y*exp(-across*across*1.40);
  }
  float offshore=smoothstep(15.,31.,depth)*(1.-smoothstep(105.,173.,depth));
  float broad=outerSwell(x,depth,uPhase);
  float rollers=sin(broad-.26*sin(broad))*.33
    +sin(depth*.415+x*.059+uPhase*1.45)*.093;
  return rollers*offshore*(.70+uBass*.45)+(unbroken*(.73+uDrive*.76)+ridge*(.08+uBass*.61))*swellRamp+clamp(pulse,-.27,.90)*.63;
}
void main(){
  float depth=1.25+pow(uv.y,2.55)*198.;
  float x=(uv.x-.5)*2.*depth*uFov*uWidth*1.17;
  float z=depth-11.;
  float hh=sea(vec2(x,z));
  const float d=.11;
  float dhx=(sea(vec2(x+d,z))-hh)/d;
  float dhz=(sea(vec2(x,z+d))-hh)/d;
  vWorld=vec3(x,hh,-z);
  vNormalSea=normalize(vec3(-dhx,1.,dhz));
  vDepth=depth;
  // Keep the original displacement in the surf; compress only offshore
  // where foreshortened geometry would otherwise produce hard seams.
  float projection=mix(1.,.21,smoothstep(15.,40.,depth));
  gl_Position=projectionMatrix*viewMatrix*vec4(x,hh*projection,-z,1.);
}`;
const fragment=`
uniform sampler2D uPlate;
uniform vec2 uResolution;
uniform float uPhase,uDrive,uBeat,uBass,uColor,uVocal,uAir;
uniform float uShore[49];
varying vec3 vWorld;
varying vec3 vNormalSea;
varying float vDepth;
float outerSwell(float x,float d,float t){
  return d*.27-x*.075+t*1.22+.43*sin(x*.105+d*.036);
}
float shoreline(float x){
  float p=clamp(x,0.,.99999)*48.;
  int a=int(floor(p));
  return mix(uShore[a],uShore[a+1],fract(p));
}
vec3 spectrum(float t){return .56+.44*cos(6.2831853*(t+vec3(.00,.26,.54)));}
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float y=1.-uv.y;
  float edge=shoreline(uv.x);
  if(y>edge+.014||y<.518) discard;
  float margin=edge-y;
  float t=uPhase;
  vec3 n=normalize(vNormalSea);
  float rip1=sin(vWorld.x*1.28+vDepth*2.1+t*2.4+1.8*sin(vWorld.x*.64+vDepth*.62));
  float rip2=sin(vWorld.x*2.25-vDepth*3.7-t*2.9+1.1*sin(vWorld.x*1.04-vDepth*.32));
  float waves=rip1*.29+rip2*.16;
  n=normalize(n+vec3(waves*.032,0.,sin(vWorld.x*5.5+vDepth*5.-t*2.9)*.018));
  vec3 V=normalize(cameraPosition-vWorld);
  float fresnel=pow(1.-max(0.,dot(n,V)),4.);
  vec2 warp=vec2(n.x*.013,n.z*.012)*(1.+uBass*1.3)*(1.-smoothstep(36.,118.,vDepth));
  vec2 texuv=clamp(uv+warp,vec2(.002),vec2(.998));
  vec3 plate=texture2D(uPlate,texuv).rgb;
  vec2 skyUV=vec2(clamp(uv.x+n.x*.22,0.,1.),min(.96,.53+abs(n.z)*.20+fresnel*.12));
  vec3 sky=texture2D(uPlate,skyUV).rgb;
  vec3 depthColor=mix(vec3(.014,.043,.036),vec3(.025,.15,.128),clamp((n.y-.5)*.8,0.,1.));
  vec3 vivid=spectrum(uColor+vDepth*.043+vWorld.x*.079+t*.029);
  vec3 teal=mix(vec3(.09,.60,.53),vivid,.26+uDrive*.32);
  vec3 moon=normalize(vec3(.32,.19,-1.));
  float glint=pow(max(0.,dot(n,normalize(V+moon))),36.);
  float ridge=vWorld.y*(.95+uDrive*.38)+abs(n.z)*.21+.040*waves;
  float cap=smoothstep(.28,.58,ridge)*(1.-smoothstep(27.,105.,vDepth));
  float c1=sin(vWorld.x*3.3+vDepth*6.9 + 2.9*sin(vWorld.x*.84+vDepth*2.2+t*1.1));
  float c2=sin(vWorld.x*5.5-vDepth*8.6+t*2.2+1.7*sin(vWorld.x*1.81));
  float foamGrain=.71+.29*smoothstep(-.65,.6,c1*.68+c2*.32);
  float foam=cap*foamGrain*(.32+uBeat*.31+uDrive*.45);
  float shore=exp(-abs(margin-(.006+uBass*.009))*90.)*smoothstep(.004,.012,margin);
  float glass=(.5+.5*sin(vWorld.x*14.+vDepth*13.+t*2.7+sin(vWorld.x*21.-t*3.3)))*shore;
  vec3 color=mix(depthColor,sky, .13+fresnel*.33+uVocal*.09);
  color+=teal*(glint*(.23+uAir*.37)+foam*.56);
  color+=vec3(.31,.71,.71)*foam*.34;
  color+=mix(vec3(.12,.50,.72),vivid,.47)*glass*(.13+uDrive*.22);
  color=mix(plate,color,.71);
  float lip=1.-smoothstep(-.011,.016,-margin);
  float horizon=smoothstep(.518,.571,y);
  // Carry a little moonlight over the rising face and shade the trough.
  // Feather the ripples into the distance so they don't look like stripes.
  float broad=outerSwell(vWorld.x,vDepth,t);
  float spread=smoothstep(14.,27.,vDepth)*(1.-smoothstep(83.,141.,vDepth));
  float broken=.53+.47*sin(vWorld.x*.34+vDepth*.09+sin(vWorld.x*.11)*1.7);
  float reflected=pow(clamp(.5+.5*sin(broad+.42),0.,1.),4.);
  color=color*(1.-spread*(.13+.08*cos(broad)));
  color+=vec3(.20,.42,.48)*reflected*spread*(.27+.34*broken+uAir*.18+uBass*.12);
  float alpha=lip*horizon*(.76+uDrive*.17);
  gl_FragColor=vec4(color,alpha);
}`;
const layer=document.getElementById('sea3d');
if(layer){
 let renderer,scene,camera,mesh,unis,shore=[], phase=0, ready=false, initializing=false, failed=false, lastSize='', smoothBeat=0, hue=0, lastCamAspect=0;
 const textureUrl=new URL('./lagoon-night.jpg',import.meta.url).href;
 const dataUrl=new URL('./ocean-rig.json',import.meta.url).href;
 const mag=window.matchMedia('(prefers-reduced-motion: reduce)');
 const seaLimits=[[1440,820],[1080,615],[800,455]];
 function resize(tier=0){
   const w=innerWidth,h=innerHeight,a=w/h,ratio=backingRatio(w,h,devicePixelRatio,...seaLimits[tier]);
   const sizeKey=w+'x'+h+'@'+ratio;
   if(!renderer||lastSize===sizeKey)return;
   lastSize=sizeKey;
   renderer.setPixelRatio(ratio);
   renderer.setSize(w,h,false);
   // The fragment shader never draws above the horizon; avoid shading that half.
   renderer.setScissor(0,0,w,Math.ceil(h*.50));
   renderer.setScissorTest(true);
   renderer.getDrawingBufferSize(unis.uResolution.value);
   if(a!==lastCamAspect){camera.aspect=a;camera.updateProjectionMatrix();unis.uWidth.value=a;lastCamAspect=a;}
 }
 async function init(){
   if(initializing||failed||ready)return;
   initializing=true;
   try{
     const rr=await fetch(dataUrl);if(!rr.ok)throw new Error('Coastline data unavailable');const rig=await rr.json();
     if(rig.shore?.length!==49)throw new Error('Invalid coastline');
     renderer=new THREE.WebGLRenderer({canvas:layer,alpha:true,antialias:false,powerPreference:'high-performance',precision:'highp'});
     renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.LinearSRGBColorSpace;
     scene=new THREE.Scene();
     camera=new THREE.PerspectiveCamera(rig.camera.fov,innerWidth/innerHeight,.7,250);
     camera.position.fromArray(rig.camera.position);camera.lookAt(new THREE.Vector3().fromArray(rig.camera.target));
     const plate=await new THREE.TextureLoader().loadAsync(textureUrl);
     plate.colorSpace=THREE.NoColorSpace;plate.minFilter=THREE.LinearFilter;plate.magFilter=THREE.LinearFilter;plate.generateMipmaps=false;
     const weights=[1,2,4,6,4,2,1];
     shore=rig.shore.map((_,i)=>weights.reduce((acc,k,j)=>acc+k*rig.shore[Math.max(0,Math.min(48,i+j-3))],0)/20);
     unis={uPlate:{value:plate},uShore:{value:Float32Array.from(shore)},uFov:{value:Math.tan(THREE.MathUtils.degToRad(rig.camera.fov/2))},uWidth:{value:innerWidth/innerHeight},uResolution:{value:new THREE.Vector2()},uPhase:{value:0},uBass:{value:0},uDrive:{value:0},uBeat:{value:0},uColor:{value:0},uVocal:{value:0},uAir:{value:0},uPackets:{value:Array.from({length:6},()=>new THREE.Vector4(0,0,0,1))}};
     const geometry=new THREE.PlaneGeometry(2,2,100,78);
     const mat=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:unis,transparent:true,depthWrite:true,side:THREE.DoubleSide,forceSinglePass:true,toneMapped:false});
     let shaderOK=true;renderer.debug.onShaderError=()=>{shaderOK=false;console.warn('Honeyglass shader unavailable; using the 2D fallback.')};
     mesh=new THREE.Mesh(geometry,mat);mesh.frustumCulled=false;scene.add(mesh);
     resize();renderer.compile(scene,camera);renderer.render(scene,camera);
     if(!shaderOK)throw new Error('GPU shader unsupported');
     ready=true;layer.dataset.renderer='threejs';
   }catch(error){failed=true;ready=false;layer.hidden=true;layer.dataset.renderer='fallback';console.info('Honeyglass 2D fallback:',error.message)}
   finally{initializing=false;}
 }
 layer.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;failed=true;layer.hidden=true;layer.dataset.renderer='fallback'});
 layer.addEventListener('webglcontextrestored',()=>{renderer?.dispose();mesh?.geometry.dispose();mesh?.material.dispose();unis?.uPlate.value.dispose();renderer=null;failed=false;lastSize='';init()});
 window.HoneyglassOcean={
   init, trackAudio, createMusicMeter,
   coast(x){
      if(!ready)return NaN;
      const p=Math.max(0,Math.min(.99999,x))*48;
      const a=Math.floor(p);
      return shore[a]+(shore[a+1]-shore[a])*(p-a);
   },
   reset(){smoothBeat=0;},
   show(enabled){if(!enabled)layer.hidden=true;else if(!mag.matches)init();},
   frame(dt,energy,hit,packets=[],tier=0){
     if(mag.matches){layer.hidden=true;return false;}
     if(!ready){if(!failed)init();return false;}
     resize(tier);
     phase=(phase+dt*(.78+energy.bass*.42+energy.volume*.33))%30000;
     smoothBeat=Math.max(smoothBeat*Math.exp(-dt*7.1),hit||0);
     hue=(hue+dt*(.026+energy.keys*.05+energy.guitar*.04))%1;
     for(let i=0;i<6;i++){
       const pack=packets[i];
       if(pack)unis.uPackets.value[i].set(...pack);
       else unis.uPackets.value[i].set(0,0,0,1);
     }
     unis.uPhase.value=phase;unis.uBass.value=energy.bass;unis.uDrive.value=energy.volume;
     unis.uBeat.value=smoothBeat;unis.uColor.value=hue;unis.uVocal.value=energy.vocals;unis.uAir.value=energy.treble;
     layer.hidden=false;
     renderer.render(scene,camera);
     return true;
   }
 };
}
