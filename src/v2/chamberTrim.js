import {craftBatch} from './planetCraft.js';
import {markMoonDoor} from './moonVeils.js';
import * as T from 'three';

// 사당 안의 막과 난간. 막의 색과 투명도는 퍼즐과 카메라가 계속 바꾸므로 재질은 그대로 두고 무늬만 얹는다.
function curtain(mesh,moon,flow,number){
 const {width,height}=mesh.geometry.parameters,m=mesh.material;
 const size=new T.Vector2(width,height).multiply(new T.Vector2(mesh.scale.x,mesh.scale.y));
 if(number>0)return markMoonDoor(mesh,number,size,flow);
 m.customProgramCacheKey=()=>'veil-'+moon;
 m.onBeforeCompile=shader=>{
   shader.uniforms.phase=flow;shader.uniforms.size={value:size};
   shader.vertexShader='varying vec2 vVeil;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vVeil=uv;');
   shader.fragmentShader='varying vec2 vVeil;uniform vec2 size;uniform float phase;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`{
     vec2 q=(vVeil-.5)*size,far=size*.5-abs(q);float px=fwidth(q.y)+.004;
     float fold=.5+.5*sin(q.x*7.4+.8*sin(q.y*1.3-phase*.7)+.5*sin(q.x*2.1+phase*.4));
     float thread=pow(fold,7.),hem=1.-smoothstep(.0,.42,min(far.x,far.y));
     float r=length(q),ring=1.-smoothstep(.018,.018+px,abs(r-.74)),mark;
     ${moon?'mark=1.-smoothstep(-px,px,max(r-.5,.44-length(q-vec2(.21,.09))));'
           :'mark=1.-smoothstep(-px,px,pow(abs(q.x),.6)+pow(abs(q.y),.6)-.68);'}
     float crest=max(mark,ring);
     vec3 deep=${moon?'vec3(.09,.13,.36)':'outgoingLight*.42'},pale=${moon?'vec3(.66,.93,1.)':'mix(outgoingLight,vec3(1.,.96,.86),.55)'};
     outgoingLight=mix(deep,pale,clamp(.12+.42*thread+.5*hem+crest,0.,1.));
     diffuseColor.a*=clamp(.5+.22*fold+.3*hem+crest,0.,1.15);}
     #include <opaque_fragment>`);
 };
 m.needsUpdate=true;
}
// 다리 난간 기둥마다 작은 달등을 얹는다. 자리는 OpenField가 세운 기둥에서 읽는다.
function caps(room,root,fittings,moon){
 const at=[];
 for(const rail of room.dungeon.surroundings?.rails||[]){
   const {depth,width}=rail.geometry.parameters;if(!rail.visible||width!==.1)continue;
   const n=Math.max(2,Math.round(depth/1.6));
   for(let k=0;k<=n;k++)at.push([rail.position.x,rail.position.y,rail.position.z+depth*(.5-k/n)]);
 }
 if(!at.length)return;
 const detail=craftBatch(fittings,at.map(([x,y,z])=>[moon?'MoonVotive':'GalleryCap',x,y+.055,z]));
 if(detail){root.add(detail);return}
 if(!moon)return;
 const put=(shape,material,y,h)=>{
   const mesh=new T.InstancedMesh(shape,material,at.length),m=new T.Matrix4();
   at.forEach(([x,b,z],i)=>mesh.setMatrixAt(i,m.makeScale(1,h,1).setPosition(x,b+y,z)));
   mesh.name='난간의 달등';root.add(mesh);
 };
 put(new T.CylinderGeometry(.15,.1,.09,6),new T.MeshLambertMaterial({color:0xb98b4a}),.08,1);
 put(new T.OctahedronGeometry(.105),new T.MeshBasicMaterial({color:0x9df1ff}),.27,1.5);
}
export function trim(room,flow,fittings){
 const moon=room.spec.id==='shadow';
 room.scene.traverse(o=>{
   if(o.userData.veil&&o.material.isMeshBasicMaterial&&!o.material.map&&o.geometry.type==='BoxGeometry'){
     const number=moon?room.gates.findIndex(g=>room.dungeon.doors[g.room]?.mesh===o)+1:0;
     curtain(o,moon,flow,number);
   }
 });
 caps(room,room.scene,fittings,moon);
}
