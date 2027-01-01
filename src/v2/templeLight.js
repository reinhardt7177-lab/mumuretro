import * as T from 'three';
import {palette} from './paint.js';
import {meadow} from './meadow.js';
import {dapple} from './sunbreak.js';
import {chamberArt} from './chamberArt.js';
import {reflectedLight,glaze} from './chamberGlaze.js';
import {trim} from './chamberTrim.js';
import {moonRecords} from './moonRecords.js';
import {paintInstruments} from './moonInstruments.js';

// 사당의 재질과 빛을 해안과 같은 것으로 바꾼다.
// 퍼즐은 자기 재질의 색과 투명도를 계속 바꾸므로, 새 재질은 값을 베끼지 않고 원래 재질을 그때그때 읽는다.
const read=['color','emissive','emissiveIntensity','map','alphaMap','opacity','transparent','visible','alphaTest','side',
 'depthWrite','depthTest','blending','vertexColors','fog','polygonOffset','polygonOffsetFactor','polygonOffsetUnits','shadowSide','version'];
// 1.0의 돌은 톤매핑을 거칠 것을 셈해 어둡게 칠해 두었다. 여기서는 한 번에 밝히고 사당의 빛깔을 얹는다.
// 아주 밝은 색(빛·구슬·표지)은 거의 그대로 남는다.
const near={value:new T.Vector2()};
// 쌓은 돌. 무늬 없는 넓은 벽과 바닥에 줄눈, 돌마다 다른 밝기, 눈높이 위의 띠 무늬를 그린다.
// 반듯한 면에만 그리므로 기울어진 바위에는 붙지 않는다. 멀어지면 줄눈부터 사라져 어른거리지 않는다.
const masonry=`
varying vec3 vStone;uniform vec3 band;uniform float wave;
float chance(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 stonework(vec3 c){
 vec3 w=vStone,a=abs(normalize(cross(dFdx(w),dFdy(w))));
 if(max(a.x,max(a.y,a.z))<.985)return c;
 bool ground=a.y>.9;float px=max(length(dFdx(w)),length(dFdy(w)));
 vec2 q=ground?w.xz:vec2(a.x>a.z?w.z:w.x,w.y),size=ground?vec2(1.3):vec2(1.7,.85);
 float row=floor(q.y/size.y);if(!ground)q.x+=size.x*(mod(row,2.)*.5+.16*chance(vec2(row,3.)));
 vec2 cell=floor(q/size),f=(fract(q/size)-.5)*size,edge=size*.5-abs(f);float e=min(edge.x,edge.y),seen=1.-smoothstep(.06,.3,px);
 c*=1.+(chance(cell)-.5)*.2;
 c*=1.+seen*.13*(1.-smoothstep(.03,.1,size.y*.5-f.y))-seen*.1*(1.-smoothstep(.03,.13,size.y*.5+f.y));
 c*=1.-seen*.42*(1.-smoothstep(.016,.032+px,e));
 if(ground)return c;
 float y=w.y-2.72,soft=.012+px;c*=mix(.8,1.,smoothstep(.02,.75,w.y));
 float inside=1.-smoothstep(.2,.2+soft,abs(y)),rim=smoothstep(.19,.19+soft,abs(y))*(1.-smoothstep(.25,.25+soft,abs(y)));
 float u=a.x>a.z?w.z:w.x,cut=wave>.5?abs(y-.07*sin(u*5.2)):abs(abs(fract(u/.8)-.5)*.8+abs(y)*1.6-.26);
 c=mix(c,band*(.62+.6*(1.-smoothstep(.028,.028+soft,cut))),inside);
 return mix(c,vec3(.86,.62,.27),rim*.85);
}
`;
// 시간의 사당을 둘러싼 바위. 아래가 오래된 층이라는 이 사당의 물음이 먼 풍경에서도 보인다.
const layered=`
varying vec3 vStone;
vec3 stonework(vec3 c){
 vec3 w=vStone;float y=w.y+1.1*sin(w.x*.07+w.z*.05)+.5*sin(w.z*.19-w.x*.11),t=y/2.6,k=floor(t),f=fract(t);
 float a=fract(sin(k*12.9898)*43758.5453),b=fract(sin((k+1.)*12.9898)*43758.5453),m=mix(a,b,smoothstep(.86,1.,f));
 c*=mix(vec3(.74,.68,.7),vec3(1.12,1.04,.92),m);
 return c*(1.-.2*smoothstep(.8,.9,f)*(1.-smoothstep(.93,1.,f)));
}
`;
// 넓고 반듯하고 무늬 없는 회색 돌만 고른다. 퍼즐이 색을 바꾸는 판이나 놋쇠, 비치는 것은 건드리지 않는다.
const box=new T.Box3(),span=new T.Vector3();
function bareStone(o,m){
 if(m.name)return m.name==='Balance wall ashlar';
 if(o.isInstancedMesh||m.map||m.transparent||m.vertexColors||!m.color)return false;
 const {r,g,b}=m.color;if(Math.max(r,g,b)-Math.min(r,g,b)>.16)return false;
 const d=box.setFromObject(o).getSize(span).toArray().sort((a,b)=>b-a);return d[0]>=3.9&&d[1]>=3.5;
}
// 지나온 문짝은 카메라 앞에서 통째로 비운다. 앞면만 비우면 옆면이 부서진 판자처럼 남는다.
const gateway=/threshold (?!edge)|^Portal|portal/i;
const grade=(mood,stone,whole,surface)=>shader=>{
 if(stone){
   shader.uniforms.band={value:mood.band};shader.uniforms.wave={value:mood.wave?1:0};
   shader.vertexShader='varying vec3 vStone;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vStone=(modelMatrix*vec4(transformed,1.)).xyz;');
 }
 shader.uniforms.nearWall=near;
 if(mood.edge)shader.uniforms.leftCourt=mood.edge;
 shader.uniforms.phase=mood.flow;
 shader.uniforms.wash={value:mood.wash};shader.uniforms.lift={value:mood.lift};
 shader.fragmentShader=(mood.edge?'uniform vec2 leftCourt;\n':'')+'uniform vec3 wash;uniform float lift,phase;uniform vec2 nearWall;\n'+(stone==='cliff'?layered:stone?masonry:'')+shader.fragmentShader
 // 카메라와 주인공 사이에 낀 벽과 기둥은 성글게 비워 앞을 보여 준다. 바닥은 남긴다.
 .replace('#include <opaque_fragment>',`{float rise=nearWall.y-dot(vViewPosition,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);
  float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  bool across=${!!whole}||length(fwidth(normal))<.002&&(abs(normal.z)>.35||dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz)>.8);
  // Side columns and rails should stay opaque unless they cross the actor.
  float centre=abs(vViewPosition.x)-.12*vViewPosition.z;
  bool between=${!!whole}||centre<1.08+.24*grain||vViewPosition.z<1.24;
  ${mood.edge?`
  if(leftCourt.y>grain&&rise>.08&&cameraPosition.z-dot(vViewPosition,(viewMatrix*vec4(0.,0.,1.,0.)).xyz)>leftCourt.x-.8)discard;`:''}
  if(rise>.2&&between&&vViewPosition.z<nearWall.x-1.6*grain&&(across||length(vViewPosition.xy)<1.1))discard;}
  ${glaze(surface)}
  #include <opaque_fragment>`)
 .replace('#include <color_fragment>',`#include <color_fragment>
  {float g=dot(diffuseColor.rgb,vec3(.3,.59,.11)),k=pow(max(g,.004),lift)/max(g,.004);
   vec3 c=diffuseColor.rgb*k;
   float span=max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b),grey=1.-smoothstep(.08,.42,span);
   diffuseColor.rgb=mix(c,c*wash,grey);${stone?'diffuseColor.rgb=stonework(diffuseColor.rgb);':''}}`);
};
function painted(source,mood,stone){
 const kept=stone?mood.walls:mood.twins,whole=gateway.test(source.name),kind=stone||(whole?'gate':'stone');let twin=kept.get(source);
 if(!twin){
   twin=new T.MeshLambertMaterial();
   for(const key of read)if(key in source)Object.defineProperty(twin,key,{get:()=>source[key],set(){}});
   const surface=reflectedLight(mood.id,source.name);
   twin.onBeforeCompile=grade(mood,stone,whole,surface);twin.customProgramCacheKey=()=>'temple-'+kind+'-'+surface+(mood.edge?'-passed':'');
   twin.name=source.name;twin.userData={outlineParameters:{visible:false}};Object.defineProperty(twin,'twinOf',{value:source}); // 저장 코드가 원래 재질을 찾는다
   kept.set(source,twin);
 }
 return twin;
}
const repaint=(m,mood,o)=>m?.isMeshToonMaterial||m?.isMeshStandardMaterial||m?.isMeshPhongMaterial?painted(m,mood,mood.layers&&/^Surround/.test(m.name)?'cliff':mood.band&&bareStone(o,m)?'masonry':''):m;

// 사당마다 하늘빛만 다르다. dusk는 해안의 저녁 하늘과 같은 값이다.
const moods={
 balance:{dusk:0,sun:0xffebbd,key:2.2,sky:0xd7edff,ground:0xffd6bb,fill:2,stone:0xfff0d2,lift:.42,band:0x2b8f8c,bloom:[0xffc32d,0xfff4d9]},
 shadow:{dusk:1,sun:0xb9b2ff,key:.55,sky:0x8f8fe0,ground:0x51407c,fill:.95,stone:0xe2dcff,lift:.64,band:0x2f4fb0,bloom:[0xb48cff,0xe9e3ff,0x8ff2e4]},
 sift:{dusk:.12,sun:0xffdf9e,key:2.35,sky:0xe4eeff,ground:0xffcf9b,fill:1.45,stone:0xffeccb,lift:.62,bloom:[0xffc32d,0xff8551,0xfff4d9]},
 water:{dusk:0,sun:0xffefc8,key:2.2,sky:0xcdefff,ground:0xcfe8d4,fill:1.6,stone:0xfff3da,lift:.47,band:0x2f86a8,wave:true,bloom:[0xfff4d9]},
 fire:{dusk:.62,sun:0xffcf9f,key:2,sky:0xd8bde0,ground:0xff8246,fill:1.27,stone:0xffd5ba,lift:.68,haze:0xf09b79,bloom:[0xff8551]},
 strata:{dusk:.4,sun:0xffdcb0,key:1.9,sky:0xcbd2ff,ground:0xe8bfa4,fill:1.5,stone:0xffe6c4,lift:.52,band:0x9a6a48,wave:true,layers:true,bloom:[0xffdf42,0xfffaf0,0xff8551]}
};
const day=new T.Color(0xaedcfa),evening=new T.Color(0x876bc9);
// 다리 양옆의 빈 절벽은 뜰이 된다. 해안과 같은 풀과 나무가 자란다.
function garden(room,art,landscape){
 const {scene,dungeon}=room,rects=dungeon.rects,wide=Math.max(...rects.map(r=>r.x1-r.x0)),beds=[];
 for(const r of rects){
   if(r.kind!=='corridor'||r.x1-r.x0>wide*.55||!dungeon.open||/apron|approach/.test(r.id))continue;
   for(const s of [-1,1])beds.push({s,x0:r.x1+.35,x1:wide/2+1.6,z0:r.z0+.5,z1:r.z1-.5});
 }
 if(!beds.length)return null;
 const root=new T.Group();root.name='사당 뜰';scene.add(root);
 const moon=room.spec.id==='shadow';
 const {put,finish}=palette(root),top=-.72;
 const planted=landscape?.getObjectByName('shadow_Wisteria')||landscape?.getObjectByName(room.spec.id+'_Orchard');
 const edging=landscape?.getObjectByName('shadow_Rill')?.isMesh;
 const margin=edging?1.09:.4;
 const woods=planted?null:art?.grove(root);
 let seed=7;const random=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(const b of beds){
   const x=b.s*(b.x0+b.x1)/2,z=(b.z0+b.z1)/2,w=b.x1-b.x0,d=b.z1-b.z0;
   put('box',moon?0x32685c:0x7f9a3f,x,top-.55,z,w,1.1,d);put('rock',0x8a7358,x,top-2.2,z,w*1.15,3.4,d*1.12,0,.1);
   put('box',0xd9c9a2,b.s*(b.x1+.1),top-.12,z,.34,.5,d+.3);
   if(d>4.5)woods?.add(room.spec.id==='strata'?1:0,b.s*(b.x1-1.2),top-.1,b.z0+d*(.25+.5*random()),2.7+random()*1.1,true);
   for(let i=0;i<d*2.4;i++){
     const px=b.s*(b.x0+.3+random()*(w-.8)),pz=b.z0+margin+random()*(d-2*margin),h=.2+random()*.24,size=.13+random()*.08;
     const tone=room.mood.bloom[Math.floor(random()*room.mood.bloom.length)];
     put('blade',0x5f8a2c,px,top+h*.45,pz,.03,h,.03);put('bud',tone,px,top+h,pz,size,size*.6,size,random()*.5,i);put('bud',0xf6a21c,px,top+h+size*.26,pz,size*.4,size*.3,size*.4);
   }
 }
 finish();woods?.finish();
 const area=beds.map(b=>(b.x1-b.x0)*(b.z1-b.z0)),all=area.reduce((a,b)=>a+b);
 return meadow(root,{moon,count:Math.min(5200,all*34),height:()=>top,bare:()=>false,root(rand){
   let pick=rand()*all,i=0;while(i<beds.length-1&&(pick-=area[i])>0)i++;
   const b=beds[i],inset=edging?.94:.1;
   return [b.s*(b.x0+.1+rand()*(b.x1-b.x0-.3)),b.z0+inset+rand()*(b.z1-b.z0-2*inset)];
 }});
}
export function dress(room,{sky,art,actor,ornaments,fittings,landscape}){
 // A shared source material can appear under moonlight and firelight
 // during the same trip. Cache its colour controls within each room.
 const {scene}=room,mood={...moods[room.spec.id],id:room.spec.id,flow:{value:0},twins:new WeakMap(),walls:new WeakMap()},suns=[];
 room.mood=mood;mood.wash=new T.Color(mood.stone);if(mood.band)mood.band=new T.Color(mood.band);scene.updateMatrixWorld(true);
 if(room.shadowBoards)mood.edge={value:new T.Vector2()};
 const drop=[];
 scene.traverse(o=>{
   if(o.userData.sky||o.userData.skyFill)drop.push(o);
   if(o.isHemisphereLight){o.color.set(mood.sky);o.groundColor.set(mood.ground);o.intensity=mood.fill}
   if(o.isDirectionalLight&&o.castShadow)suns.push(o);
   else if(o.isPointLight||o.isSpotLight)o.intensity*=.45;
 });
 for(const o of drop)o.removeFromParent();
 // Keep the number of lights constant across reveal, restore and pickup.
 // Changing NUM_POINT_LIGHTS at the last seal relinks every lit material.
 const reward=room.prize?.group;
 const beacon=reward?.children.find(o=>o.isPointLight);
 const power=beacon?.intensity;
 if(beacon){
   scene.add(beacon);
   beacon.position.copy(reward.position);
   beacon.intensity=reward.visible?power:0;
 }
 const dome=new T.Mesh(sky.geometry,sky.material);dome.renderOrder=-100;dome.frustumCulled=false;dome.scale.copy(sky.scale);dome.userData.sky=true;
 scene.add(dome);
 scene.background=scene.fog=null;scene.environment=null;
 scene.fog=new T.FogExp2(mood.haze??day.clone().lerp(evening,mood.dusk),mood.haze?.0102:.0062);
 for(const sun of suns){
   sun.color.set(mood.sun);sun.intensity=mood.key;
   sun.userData.from=sun.position.clone().sub(sun.target.position).normalize().multiplyScalar(60);
   sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.035;sun.shadow.bias=-.00019;
   Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:2,far:130});sun.shadow.camera.updateProjectionMatrix();
 }
 const paint=()=>scene.traverse(o=>{
   if(!o.isMesh||o.isSkinnedMesh)return;
   o.material=Array.isArray(o.material)?o.material.map(m=>repaint(m,mood,o)):repaint(o.material,mood,o);
 });
 paint();
 const sway=garden(room,art,landscape);
 if(art&&mood.dusk<.9)dapple(scene,art);
 const details=chamberArt(room,actor,ornaments,landscape?.getObjectByName('shadow_Rill')?.isMesh);
 trim(room,mood.flow,fittings);
 if(['shadow','sift','strata'].includes(mood.id)){
   const limits=new Map([['바람고개 풀밭',26],['MoonCress',26],['Oats',26],['Craft/MoonVotive',35],['Craft/GalleryCap',35]]);
   scene.traverse(o=>{
     const range=limits.get(o.name);
     if(o.isInstancedMesh&&range){o.userData.bed=true;o.userData.sightLimit=range}
   });
 }
 const updateInstruments=paintInstruments(room);
 const updateRecords=moonRecords(room);
 let clock=0;
 return {twilight:mood.dusk,suns,update(at,dt,camera){
   updateInstruments?.(at);
   updateRecords?.(at,camera,dt);
   if(room.homeArch)room.homeArch.visible=camera.position.z<17.68;
   near.value.set(camera.position.distanceTo(at)-1.1,camera.position.y-at.y);
   if(beacon){
     beacon.position.copy(reward.position);
     beacon.intensity=reward.visible?power:0;
   }
   clock+=dt;sway?.(clock,at);details(at,dt);
   dome.position.copy(at);
   // 그림자는 주인공 둘레만 또렷하게 그린다. 4유닛씩 끊어 옮겨 가장자리가 떨리지 않는다.
   const x=Math.round(at.x/4)*4,z=Math.round(at.z/4)*4;
   for(const sun of suns)if(sun.target.position.x!==x||sun.target.position.z!==z){
     sun.target.position.set(x,0,z);sun.position.copy(sun.target.position).add(sun.userData.from);sun.target.updateMatrixWorld();
   }
 },paint};
}
