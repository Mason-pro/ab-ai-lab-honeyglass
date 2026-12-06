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
varying float vRoll;
float sea(vec2 p) {
  float x=p.x, z=p.y;
  // Positive temporal phase sends wave crests down in depth, toward the observer.
  float swell=z*.82-x*.15+.46*sin(x*.28-z*.08)+uPhase*1.74;
  // Lean the face forward before the crest falls away.
  float roll=sin(swell-.34*sin(swell));
  float shoulder=sin(z*1.37-x*.22+uPhase*2.01+sin(x*.32)*.43);
  float texture=sin(z*2.11+x*.33+uPhase*2.82);
  float unbroken=roll*.227+shoulder*.091+texture*.030;
  float ridge=pow(.5+.5*roll,5.);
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
  return (unbroken*(.78+uDrive*.60)+ridge*(.06+uBass*.47))*swellRamp+clamp(pulse,-.22,.77)*.44;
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
  vRoll=hh;
  // Keep the projection continuous while the normals, texture and foam ride the moving swell.
  // Projecting the full displaced mesh could let neighboring crests occlude each other in hard strips.
  gl_Position=projectionMatrix*viewMatrix*vec4(x,hh*.028,-z,1.);
}`;
const fragment=`
uniform sampler2D uPlate;
uniform vec2 uResolution;
uniform float uPhase,uDrive,uBeat,uBass,uColor,uVocal,uAir,uWash;
uniform float uShore[49];
varying vec3 vWorld;
varying vec3 vNormalSea;
varying float vDepth;
varying float vRoll;
float shoreline(float x){
  float p=clamp(x,0.,.99999)*48.;
  int a=int(floor(p));
  return mix(uShore[a],uShore[a+1],fract(p));
}
vec3 spectrum(float t){return .55+.45*cos(6.2831853*(t+vec3(.00,.26,.54)));}
float grain(vec2 p){
  vec2 j=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  vec4 dotp=vec4(j.x+j.y*57.,j.x+1.+j.y*57.,j.x+(j.y+1.)*57.,j.x+1.+(j.y+1.)*57.);
  vec4 v=fract(sin(dotp)*43758.5453);
  return mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y);
}
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float y=1.-uv.y;
  float edge=(shoreline(uv.x-.007)+2.*shoreline(uv.x)+shoreline(uv.x+.007))*.25;
  if(y>edge+.080||y<.518) discard;
  float t=uPhase, x=vWorld.x, d=vDepth;
  float nearWater=1.-smoothstep(12.,86.,d);
  float longPhase=d*.82-x*.15+.46*sin(x*.28-d*.08)+t*1.74;
  float cross=sin(x*.79+d*1.32+t*1.70), secondary=sin(d*2.08-x*.67+t*2.48+cross*.62);
  float surge=sin(uv.x*11.+t*.91)*.53+sin(uv.x*21.+t*1.24)*.27+sin(uv.x*38.+t*.76)*.20;
  float wetEdge=edge+.005+surge*(.012+uBass*.009)+uBeat*.009+uWash*.025*smoothstep(.49,.90,uv.x);
  float margin=wetEdge-y;
  vec3 n=normalize(vNormalSea+vec3(cross*.021,0.,secondary*.027));
  vec3 V=normalize(cameraPosition-vWorld);
  float fresnel=pow(1.-max(0.,dot(n,V)),3.);
  // Backtrace the visible grain against the shoreward flow. The water now carries
  // its surface detail with it rather than shading a fixed photograph underneath.
  float drift=sin(longPhase-.70)*(.009+uDrive*.010)+sin(d*.44+t*1.18)*.009;
  float flow=nearWater*smoothstep(.008,.075,edge-y)*smoothstep(.526,.595,y);
  float sourceX=uv.x+flow*(n.x*.014+cross*.007-vRoll*.012);
  float sourceY=y-flow*(drift+n.z*.013+vRoll*.046);
  vec3 plate=texture2D(uPlate,vec2(sourceX,1.-sourceY)).rgb;
  vec3 under=texture2D(uPlate,uv).rgb;
  vec2 skyUV=vec2(clamp(uv.x+n.x*.16,0.,1.),min(.965,.58+abs(n.z)*.18+fresnel*.17));
  vec3 sky=texture2D(uPlate,skyUV).rgb;
  vec3 vivid=spectrum(uColor*.70+x*.018+t*.014);
  vec3 dark=mix(vec3(.018,.086,.091),vec3(.025,.159,.148),nearWater);
  vec3 pigment=mix(vec3(.12,.65,.65),vivid,.15+uDrive*.36);
  vec3 color=mix(plate,dark+sky*(.38+fresnel*.44+uVocal*.13),.27+fresnel*.20);
  float glint=pow(max(0.,dot(n,normalize(V+normalize(vec3(.32,.19,-1.))))),26.);
  color+=pigment*glint*(.14+uAir*.32);
  vec2 tex=vec2(x*5.6,d*7.1+t*2.8);
  float lace=grain(tex+vec2(secondary,cross)*.67);
  float lace2=.30+.70*grain(tex*.51+vec2(-t*.36,t*.8));
  float head=smoothstep(.117,.405,vRoll+.08*cross+.05*n.z);
  float froth=head*smoothstep(.29,.79,lace*.67+lace2*.33)*(.25+uDrive*.26+uBeat*.28)*nearWater;
  float rim=exp(-abs(margin-.004)*78.);
  float wash=exp(-abs(margin-.015+(lace-.5)*.014)*38.);
  float edgeFoam=rim*smoothstep(.31,.79,lace)*(.12+uBass*.18+uBeat*.16+uWash*.17);
  color=mix(color,pigment*.43+vec3(.53,.71,.74),clamp(froth+edgeFoam,0.,.82));
  vec3 wet=under*(.81+.05*surge)+pigment*(.10+uBass*.065);
  vec3 coastColor=mix(wet,vec3(.71,.84,.83),edgeFoam*.30+wash*lace*.13);
  color=mix(coastColor,color,smoothstep(-.004,.034,margin));
  float horizon=smoothstep(.526,.604,y);
  float bank=1.-smoothstep(.005,.040,-margin);
  gl_FragColor=vec4(color,horizon*bank*(.90+uDrive*.09));
}`;
const layer=document.getElementById('sea3d');
if(layer){
 let renderer,scene,camera,mesh,unis,shore=[], phase=0, ready=false, initializing=false, failed=false, lastSize='', smoothBeat=0, hue=0, lastCamAspect=0,waterSpeed=.64,waterDrive=0;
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
     unis={uPlate:{value:plate},uShore:{value:Float32Array.from(shore)},uFov:{value:Math.tan(THREE.MathUtils.degToRad(rig.camera.fov/2))},uWidth:{value:innerWidth/innerHeight},uResolution:{value:new THREE.Vector2()},uPhase:{value:0},uBass:{value:0},uDrive:{value:0},uBeat:{value:0},uWash:{value:0},uColor:{value:0},uVocal:{value:0},uAir:{value:0},uPackets:{value:Array.from({length:6},()=>new THREE.Vector4(0,0,0,1))}};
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
   reset(){smoothBeat=0;waterSpeed=.64;waterDrive=0;},
   show(enabled){if(!enabled)layer.hidden=true;else if(!mag.matches)init();},
   frame(dt,energy,hit,packets=[],tier=0){
     if(mag.matches){layer.hidden=true;return false;}
     if(!ready){if(!failed)init();return false;}
     resize(tier);
     waterSpeed+=(.56+energy.bass*.39+energy.volume*.31-waterSpeed)*(1-Math.exp(-dt*2.6));
     waterDrive+=(energy.volume-waterDrive)*(1-Math.exp(-dt*(energy.volume>waterDrive?5:2.4)));
     phase+=dt*waterSpeed;
     smoothBeat=Math.max(smoothBeat*Math.exp(-dt*7.1),hit||0);
     hue=(hue+dt*(.026+energy.keys*.05+energy.guitar*.04))%1;
     for(let i=0;i<6;i++){
       const pack=packets[i];
       if(pack)unis.uPackets.value[i].set(...pack);
       else unis.uPackets.value[i].set(0,0,0,1);
     }
     unis.uPhase.value=phase;unis.uBass.value=energy.bass;unis.uDrive.value=waterDrive;
     unis.uBeat.value=smoothBeat;unis.uWash.value=energy.wash||0;unis.uColor.value=hue;unis.uVocal.value=energy.vocals;unis.uAir.value=energy.treble;
     layer.hidden=false;
     renderer.render(scene,camera);
     return true;
   }
 };
}
