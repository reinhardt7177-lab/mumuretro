import * as T from 'three';
import {palette} from './paint.js';
import {meadow} from './meadow.js';
import {dapple} from './sunbreak.js';

// 사당의 재질과 빛을 해안과 같은 것으로 바꾼다.
// 퍼즐은 자기 재질의 색과 투명도를 계속 바꾸므로, 새 재질은 값을 베끼지 않고 원래 재질을 그때그때 읽는다.
const read=['color','emissive','emissiveIntensity','map','alphaMap','opacity','transparent','visible','alphaTest','side',
 'depthWrite','depthTest','blending','vertexColors','fog','polygonOffset','polygonOffsetFactor','polygonOffsetUnits','shadowSide','version'];
// 1.0의 돌은 톤매핑을 거칠 것을 셈해 어둡게 칠해 두었다. 여기서는 한 번에 밝히고 사당의 빛깔을 얹는다.
// 아주 밝은 색(빛·구슬·표지)은 거의 그대로 남는다.
const twins=new WeakMap();
const near={value:new T.Vector2()};
const grade=mood=>shader=>{
 shader.uniforms.nearWall=near;
 shader.uniforms.wash={value:mood.wash};shader.uniforms.lift={value:mood.lift};
 shader.fragmentShader='uniform vec3 wash;uniform float lift;uniform vec2 nearWall;\n'+shader.fragmentShader
 // 카메라와 주인공 사이에 낀 벽과 기둥은 성글게 비워 앞을 보여 준다. 바닥은 남긴다.
 .replace('#include <opaque_fragment>',`{float rise=nearWall.y-dot(vViewPosition,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);
  float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  bool across=abs(normal.z)>.35&&length(fwidth(normal))<.002;
  if(rise>.2&&vViewPosition.z<nearWall.x-1.6*grain&&(across||length(vViewPosition.xy)<1.1))discard;}
  #include <opaque_fragment>`)
 .replace('#include <color_fragment>',`#include <color_fragment>
  {float g=dot(diffuseColor.rgb,vec3(.3,.59,.11)),k=pow(max(g,.004),lift)/max(g,.004);
   vec3 c=diffuseColor.rgb*k;
   float span=max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b),grey=1.-smoothstep(.08,.42,span);
   diffuseColor.rgb=mix(c,c*wash,grey);}`);
};
function painted(source,mood){
 let twin=twins.get(source);
 if(!twin){
   twin=new T.MeshLambertMaterial();
   for(const key of read)if(key in source)Object.defineProperty(twin,key,{get:()=>source[key],set(){}});
   twin.onBeforeCompile=grade(mood);twin.customProgramCacheKey=()=>'temple-stone';
   twin.name=source.name;twin.userData={outlineParameters:{visible:false}};Object.defineProperty(twin,'twinOf',{value:source}); // 저장 코드가 원래 재질을 찾는다
   twins.set(source,twin);
 }
 return twin;
}
const repaint=(m,mood)=>m?.isMeshToonMaterial||m?.isMeshStandardMaterial||m?.isMeshPhongMaterial?painted(m,mood):m;

// 사당마다 하늘빛만 다르다. dusk는 해안의 저녁 하늘과 같은 값이다.
const moods={
 balance:{dusk:0,sun:0xffebbd,key:2.2,sky:0xd7edff,ground:0xffd6bb,fill:2,stone:0xfff0d2,lift:.42,bloom:[0xffc32d,0xfff4d9]},
 shadow:{dusk:1,sun:0xb9b2ff,key:.55,sky:0x8f8fe0,ground:0x51407c,fill:.95,stone:0xe2dcff,lift:.64,bloom:[0xb48cff,0xe9e3ff,0x8ff2e4]},
 sift:{dusk:.12,sun:0xffdf9e,key:2.35,sky:0xe4eeff,ground:0xffcf9b,fill:1.45,stone:0xffeccb,lift:.62,bloom:[0xffc32d,0xff8551,0xfff4d9]},
 water:{dusk:0,sun:0xffefc8,key:2.2,sky:0xcdefff,ground:0xcfe8d4,fill:1.6,stone:0xfff3da,lift:.47,bloom:[0xfff4d9]},
 fire:{dusk:.4,sun:0xffcf9f,key:2.3,sky:0xf0d8ea,ground:0xffb48a,fill:1.75,stone:0xffe4c8,lift:.42,bloom:[0xff8551]},
 strata:{dusk:.4,sun:0xffdcb0,key:1.9,sky:0xcbd2ff,ground:0xe8bfa4,fill:1.5,stone:0xffe6c4,lift:.52,bloom:[0xffdf42,0xfffaf0,0xff8551]}
};
const day=new T.Color(0xaedcfa),evening=new T.Color(0x876bc9);
// 다리 양옆의 빈 절벽은 뜰이 된다. 해안과 같은 풀과 나무가 자란다.
function garden(room,art){
 const {scene,dungeon}=room,rects=dungeon.rects,wide=Math.max(...rects.map(r=>r.x1-r.x0)),beds=[];
 for(const r of rects){
   if(r.kind!=='corridor'||r.x1-r.x0>wide*.55||!dungeon.open||/apron|approach/.test(r.id))continue;
   for(const s of [-1,1])beds.push({s,x0:r.x1+.35,x1:wide/2+1.6,z0:r.z0+.5,z1:r.z1-.5});
 }
 if(!beds.length)return null;
 const root=new T.Group();root.name='사당 뜰';scene.add(root);
 const {put,finish}=palette(root),top=-.72,woods=art?.grove(root);
 let seed=7;const random=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(const b of beds){
   const x=b.s*(b.x0+b.x1)/2,z=(b.z0+b.z1)/2,w=b.x1-b.x0,d=b.z1-b.z0;
   put('box',0x7f9a3f,x,top-.55,z,w,1.1,d);put('rock',0x8a7358,x,top-2.2,z,w*1.15,3.4,d*1.12,0,.1);
   put('box',0xd9c9a2,b.s*(b.x1+.1),top-.12,z,.34,.5,d+.3);
   if(d>4.5)woods?.add(room.spec.id==='strata'?1:0,b.s*(b.x1-1.2),top-.1,b.z0+d*(.25+.5*random()),2.7+random()*1.1,true);
   for(let i=0;i<d*2.4;i++){
     const px=b.s*(b.x0+.3+random()*(w-.8)),pz=b.z0+.4+random()*(d-.8),h=.2+random()*.24,size=.13+random()*.08;
     const tone=room.mood.bloom[Math.floor(random()*room.mood.bloom.length)];
     put('blade',0x5f8a2c,px,top+h*.45,pz,.03,h,.03);put('bud',tone,px,top+h,pz,size,size*.6,size,random()*.5,i);put('bud',0xf6a21c,px,top+h+size*.26,pz,size*.4,size*.3,size*.4);
   }
 }
 finish();woods?.finish();
 const area=beds.map(b=>(b.x1-b.x0)*(b.z1-b.z0)),all=area.reduce((a,b)=>a+b);
 return meadow(root,{count:Math.min(5200,all*34),height:()=>top,bare:()=>false,root(rand){
   let pick=rand()*all,i=0;while(i<beds.length-1&&(pick-=area[i])>0)i++;
   const b=beds[i];return [b.s*(b.x0+.1+rand()*(b.x1-b.x0-.3)),b.z0+rand()*(b.z1-b.z0)];
 }});
}
export function dress(room,{sky,art}){
 const {scene}=room,mood=moods[room.spec.id],suns=[];room.mood=mood;mood.wash=new T.Color(mood.stone);
 const drop=[];
 scene.traverse(o=>{
   if(o.userData.sky||o.userData.skyFill)drop.push(o);
   if(o.isHemisphereLight){o.color.set(mood.sky);o.groundColor.set(mood.ground);o.intensity=mood.fill}
   if(o.isDirectionalLight&&o.castShadow)suns.push(o);
   else if(o.isPointLight||o.isSpotLight)o.intensity*=.45;
 });
 for(const o of drop)o.removeFromParent();
 const dome=new T.Mesh(sky.geometry,sky.material);dome.renderOrder=-100;dome.frustumCulled=false;dome.scale.copy(sky.scale);dome.userData.sky=true;
 scene.add(dome);
 scene.background=scene.fog=null;scene.environment=null;
 scene.fog=new T.FogExp2(day.clone().lerp(evening,mood.dusk),.0062);
 for(const sun of suns){
   sun.color.set(mood.sun);sun.intensity=mood.key;
   sun.userData.from=sun.position.clone().sub(sun.target.position).normalize().multiplyScalar(60);
   sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.035;sun.shadow.bias=-.00019;
   Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:2,far:130});sun.shadow.camera.updateProjectionMatrix();
 }
 const paint=()=>scene.traverse(o=>{
   if(!o.isMesh||o.isSkinnedMesh)return;
   o.material=Array.isArray(o.material)?o.material.map(m=>repaint(m,mood)):repaint(o.material,mood);
 });
 paint();
 const sway=garden(room,art);
 if(art&&mood.dusk<.9)dapple(scene,art);
 let clock=0;
 return {twilight:mood.dusk,suns,update(at,dt,camera){
   near.value.set(camera.position.distanceTo(at)-1.1,camera.position.y-at.y);
   clock+=dt;sway?.(clock,at);
   dome.position.copy(at);
   // 그림자는 주인공 둘레만 또렷하게 그린다. 4유닛씩 끊어 옮겨 가장자리가 떨리지 않는다.
   const x=Math.round(at.x/4)*4,z=Math.round(at.z/4)*4;
   for(const sun of suns)if(sun.target.position.x!==x||sun.target.position.z!==z){
     sun.target.position.set(x,0,z);sun.position.copy(sun.target.position).add(sun.userData.from);sun.target.updateMatrixWorld();
   }
 },paint};
}
